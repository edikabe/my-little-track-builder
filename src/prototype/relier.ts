import { accoles, bouts, memePoint, options, pas, ponts, poses, rad, type Bout, type Rail, type Reseau } from './reseau.ts'
import { obstacle } from './rails.ts'
import { candidats } from './pose.ts'

// Pas d'aiguillage ni de croisement : un raccord ne doit pas créer de nouveaux bouts libres.
const simples = ['droite', 'longue', 'courte', 'virage', 'pont'] as const
const courbes = ['grand', 'quart', 'epingle', 'chicane'] as const
export const famillesLiaison = [...simples, ...courbes, 'tunnel', 'viaduc', 'suspendu'] as const
export type Stock = ReadonlyMap<string, number>
export type Resultat = { ajouts: Rail[]; erreur?: string }
// Les plats supplémentaires se construisent avec des droites. Seule la grande
// arche change le dégagement, notamment pour franchir une diagonale à 45°.
const grandesArches = ponts.filter((p) => {
  const { a, arche, b } = p.trajets[0].pont!.reglage
  return arche > 0 && !a && !b
})
const maxPieces = 18,
  maxEtapes = 2400

type Piste = { bout: Bout; ajouts: Rail[]; cout: number; score: number }

// File par score décroissant : retirer la meilleure piste avec pop().
function inserer(file: Piste[], p: Piste) {
  let a = 0,
    b = file.length
  while (a < b) {
    const i = (a + b) >>> 1
    if (file[i].score > p.score) a = i + 1
    else b = i
  }
  file.splice(a, 0, p)
}
const angle = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)
function estimation(p: Bout, cible: Bout) {
  const dx = cible.x - p.x,
    dy = cible.y - p.y
  const cap = Math.atan2(dx, dy) / rad
  // Guider la recherche vers la bonne direction d'arrivée, pas seulement la position.
  const virages = (angle(cap, p.cap) + angle(cap + 180, cible.cap)) / 45
  return Math.max(Math.hypot(dx, dy) * 1.2, virages * 115)
}
function cle(p: Bout) {
  return `${Math.round(p.x / pas)},${Math.round(p.y / pas)},${((p.cap % 360) + 360) % 360},${+p.tenon}`
}

function restants(stock: Stock, rails: Rail[]) {
  const disponibles = new Map(stock)
  for (const { piece } of rails) disponibles.set(piece.id, Math.max(0, (disponibles.get(piece.id) ?? 0) - 1))
  return disponibles
}

// Recherche guidée et bornée. Une piste n'est jamais ajoutée au réseau réel.
// Céder la main régulièrement permet d'annuler même sur une tablette lente.
export async function relier(
  rails: Rail[],
  reseau: Reseau,
  debut: Bout,
  cible: Bout,
  stock?: Stock,
  signal?: AbortSignal,
): Promise<Resultat> {
  if (debut === cible || !reseau.libres.includes(debut) || !reseau.libres.includes(cible))
    return { ajouts: [], erreur: 'Choisis deux bouts libres différents.' }
  const resultat = await chercher(rails, reseau, debut, cible, stock, signal)
  // Depuis l’extérieur, les détours peuvent épuiser la file avant de trouver
  // la sortie d’une boucle. Repartir du côté contraint avec le même stock.
  if (!resultat.limite || signal?.aborted) return resultat
  const inverse = await chercher(rails, reseau, cible, debut, stock, signal)
  return inverse.ajouts.length || signal?.aborted ? inverse : resultat
}

async function chercher(
  rails: Rail[], reseau: Reseau, debut: Bout, cible: Bout, stock?: Stock, signal?: AbortSignal,
): Promise<Resultat & { limite?: boolean }> {
  const disponibles = stock && restants(stock, rails)
  const pontsEnBoite = disponibles && ponts.filter((p) => (disponibles.get(p.id) ?? 0) > 0)
  // Les ouvrages spéciaux sont un choix du joueur. Sans stock, les grandes
  // courbes peuvent fermer directement un trou sans multiplier toute la recherche.
  const premierPas = [...simples, ...courbes]
  const file: Piste[] = [{ bout: debut, ajouts: [], cout: 0, score: 0 }]
  const visites = new Map<string, number>()
  let pause = performance.now(),
    etapes = 0
  while (file.length && etapes < maxEtapes) {
    if (performance.now() - pause > 12) {
      await new Promise((resolve) => setTimeout(resolve, 0))
      pause = performance.now()
    }
    if (signal?.aborted) return { ajouts: [], erreur: 'Recherche annulée.' }
    const { bout, ajouts, cout } = file.pop()!
    const utilise = disponibles ? ajouts.map((r) => r.piece.id) : []
    const id = cle(bout) + (disponibles ? ':' + utilise.sort().join(',') : '')
    if ((visites.get(id) ?? Infinity) <= cout) continue
    if (ajouts.length) {
      // Vérifier aussi les collisions avec la portion de voie déjà proposée.
      const dernier = ajouts[ajouts.length - 1]
      if (obstacle(dernier, rails.concat(ajouts.slice(0, -1)), reseau)) continue
      if (accoles(bout, cible)) return { ajouts }
    }
    if (ajouts.length >= maxPieces) continue
    visites.set(id, cout)
    etapes++
    const familles = disponibles ? famillesLiaison : ajouts.length ? simples : premierPas
    for (const famille of familles) {
      const choix = famille === 'pont' && pontsEnBoite
        ? poses(pontsEnBoite, bout, [], true)
        : options(famille, bout, disponibles ? [] : [cible], !!disponibles)
      if (famille === 'pont' && !disponibles) choix.push(...poses(grandesArches, bout, [cible]))
      // Sans inventaire, n'ajouter que le meilleur pont reliant directement
      // les deux bouts. Ne pas multiplier les 2 400 étapes par les variantes.
      if (famille === 'pont' && !ajouts.length && !disponibles && angle(bout.cap, cible.cap) === 180) {
        const direct = candidats('pont', rails, reseau, bout).find((p) =>
          !p.erreur && p.relie && bouts(p.rail).some((b) => accoles(b, cible)),
        )
        if (direct && !choix.some((r) => r.piece === direct.rail.piece)) choix.push(direct.rail)
      }
      for (const rail of choix) {
        const ref = rail.piece.id
        if (disponibles && utilise.filter((i) => i === ref).length >= (disponibles.get(ref) ?? 0)) continue
        const [a, b] = bouts(rail)
        const sortie = accoles(a, bout) ? b : a
        const arrive = accoles(sortie, cible)
        if (!disponibles && !arrive && courbes.some((f) => f === famille)) continue
        if (
          !arrive &&
          (reseau.tous.some((p) => memePoint(sortie, p)) ||
            ajouts.some((r) => bouts(r).some((p) => memePoint(sortie, p))))
        )
          continue
        // Préférer un raccord court, peu de pièces et une voie au sol si possible.
        const total =
          cout +
          rail.piece.trajets[0].longueur +
          25 +
          (rail.piece.trajets[0].pont ? 220 : famille === 'courte' ? 2 : 0)
        inserer(file, {
          bout: sortie,
          ajouts: [...ajouts, rail],
          cout: total,
          score: total + (arrive ? 0 : estimation(sortie, cible)),
        })
      }
    }
  }
  if (etapes >= maxEtapes) return { ajouts: [], limite: true, erreur: 'Recherche limitée. Rapproche les deux bouts.' }
  const erreur = disponibles
    ? 'Aucun tracé trouvé avec les pièces restantes.'
    : etapes === 1
      ? 'Pas de passage au départ. Dégage le raccord.'
      : `Pas de passage trouvé en ${maxPieces} pièces ou moins.`
  return { ajouts: [], erreur }
}

// Examiner une seule arrivée à la fois, sans réserver le stock d’un tracé pour le suivant.
// Livrer chaque résultat dès qu’il est prêt : on peut déjà choisir sans attendre les autres.
export async function* chercherArrivees(
  rails: Rail[],
  reseau: Reseau,
  debut: Bout,
  stock?: Stock,
  signal?: AbortSignal,
) {
  const distance = (b: Bout) => Math.hypot(b.x - debut.x, b.y - debut.y)
  const autres = reseau.libres.filter((b) => b !== debut).sort((a, b) => distance(a) - distance(b))
  for (const cible of autres) {
    await new Promise((resolve) => setTimeout(resolve, 0))
    if (signal?.aborted) return
    const resultat = await relier(rails, reseau, debut, cible, stock, signal)
    if (signal?.aborted) return
    yield { cible, resultat }
  }
}
