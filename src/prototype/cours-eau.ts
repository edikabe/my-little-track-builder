import { bassin, reliefDuLit } from './bassin.ts'
import { ramifier } from './affluents.ts'
import type { Sol } from './chemins.ts'
import { emprises, libre, type Emplacement } from './implantation.ts'
import { bouts, monde, profil, surTrajet, type Rail } from './reseau.ts'
import type { Voirie } from './souterrains.ts'
import type { Univers } from './univers.ts'

// Une coupe tous les 8 mm du décor. Les deux rives sont mesurées sur le
// même axe, même dans un méandre : le contour ne peut pas se replier.
type Coupe = Emplacement & { degage: boolean }
export type Tablier = { points: Sol[]; rayon: number; rail: boolean }
export type Site = Emplacement & { genre: 'moulin' | 'cascade'; indice: number; angle: number }
export type AnimationRive = Emplacement & { angle: number; indice: number } & (
  { genre: 'héron' } | { genre: 'écluse'; poste: Emplacement }
)
export type Lit = { coupes: Coupe[]; normale: Sol }
export type Affluent = Lit & { indice: number; cote: number }
export type CoursEau = Lit & {
  univers: Univers; affluents: Affluent[]; ponts: Tablier[]
  peche: number; passerelle: number; site?: Site; animation?: AnimationRive
}

export function toutesLesCoupes(eau: CoursEau) {
  return eau.coupes.concat(...eau.affluents.map(a => a.coupes))
}

export const pasCoupe = 8
export const largeurRive = 6
// Réserver le même amarrage pour la planification et pour la péniche 3D.
export function amarrage({ univers, coupes, peche, passerelle }: CoursEau) {
  if (univers !== 'ville') return -1
  return coupes.findIndex((q, i) => q.degage && i >= 3 && i < coupes.length - 3 &&
    Math.abs(i - peche) > 5 && Math.abs(i - passerelle) > 5 &&
    coupes.slice(i - 3, i + 4).every((p) => p.degage))
}

const demiLongueurMax = 560
export const coupesMax = 2 * Math.ceil(demiLongueurMax / pasCoupe) + 1
const profils = {
  ville:      { rayon: 27, detour: 0, variation: 0 },
  village:    { rayon: 21, detour: 23, variation: 3 },
  campagne:   { rayon: 26, detour: 38, variation: 5 },
  montagne:   { rayon: 19, detour: 19, variation: 3 },
  peripherie: { rayon: 28, detour: 14, variation: 8 },
}

const margeBerge = 6
const rayonMax = 41
const empriseMax = rayonMax + margeBerge
const distance2 = (p: Sol, q: Sol) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2
const cellule = (n: number) => Math.floor(n / 64)

// Tracé après la voirie : jamais de changement d’itinéraire pour faire
// passer l’eau. Les trémies, passages à niveau et aperçus restent au sec.
// Une voie simple ou une rue de surface peut devenir un pont au ras du sol.
function terrain(rails: Rail[], apercu: Rail[], fixes: Emplacement[], voirie: Voirie, echelle: number) {
  const axes: Tablier[] = []
  const cases = new Map<number, (Emplacement & { axe?: Tablier })[]>()
  function reserver(p: Sol, rayon: number, axe?: Tablier) {
    const zone = { x: p.x, z: p.z, rayon, axe }
    const marge = rayon + empriseMax
    for (let x = cellule(p.x - marge); x <= cellule(p.x + marge); x++)
      for (let z = cellule(p.z - marge); z <= cellule(p.z + marge); z++) {
        const k = x + z * 65536
        if (!cases.has(k)) cases.set(k, [])
        cases.get(k)!.push(zone)
      }
  }
  function franchir(points: Sol[], rayon: number, rail: boolean) {
    const axe = { points, rayon, rail }
    axes.push(axe)
    for (const p of points) reserver(p, rayon + 2, axe)
  }
  function echantillonner(points: Sol[]) {
    const ligne = [points[0]]
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const n = Math.ceil(Math.sqrt(distance2(a, b)) / pasCoupe)
      for (let j = 1; j <= n; j++)
        ligne.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n })
    }
    return ligne
  }
  for (const p of fixes) reserver(p, p.rayon)
  for (const p of emprises(apercu, true, echelle)) reserver(p, p.rayon)
  // Ne pas faire finir un rail à mi-pont, sans appui sous son tenon.
  const extremites = new Map<string, Sol>()
  for (const rail of rails) {
    for (const p of bouts(rail)) {
      const k = Math.round(p.x * 1000) + ':' + Math.round(p.y * 1000)
      if (!extremites.delete(k)) extremites.set(k, { x: p.x / echelle, z: -p.y / echelle })
    }
    if (rail.passage || !['courte', 'droite', 'longue', 'virage'].includes(rail.piece.famille)) {
      for (const p of emprises([rail], true, echelle)) reserver(p, p.rayon)
      continue
    }
    const t = rail.piece.trajets[0]
    const n = Math.ceil(t.longueur / (pasCoupe * echelle))
    const points = Array.from({ length: n + 1 }, (_, i) => {
      const p = monde(rail, surTrajet(t, i / n))
      return { x: p.x / echelle, z: -p.y / echelle }
    })
    franchir(points, profil.largeur / (2 * echelle) + 2, true)
  }
  for (const p of extremites.values()) reserver(p, 25 / echelle)
  for (const { points, entree, sortie } of voirie.passages) {
    // Le plafond d’un tunnel relie directement ses deux portails. Protéger
    // toute sa longueur, pas seulement les rampes d’accès.
    for (const p of echantillonner([points[entree], points[sortie]])) reserver(p, 17)
    for (const p of points) if (p.y < 0) reserver(p, 22)
    for (const rive of [points.slice(0, entree), points.slice(sortie + 1)]) {
      const plat = rive.filter((p) => p.y === 0)
      if (plat.length > 1) franchir(plat, 12, false)
    }
  }
  for (const { points, route, piste } of voirie.surface) {
    if (points.length > 1) franchir(echantillonner(points), route ? 12 : piste ? 6.5 : 5.5, false)
  }
  // −1 : interdit ; 0 : libre ; 1 : sous un tablier ou à côté ;
  // 2 : rencontre de l’axe d’un rail, pas seulement de son bas-côté.
  function occupation(x: number, z: number, rayon: number) {
    const zones = cases.get(cellule(x) + cellule(z) * 65536)
    let niveau = 0
    if (zones) for (const q of zones) {
      const d = (q.x - x) ** 2 + (q.z - z) ** 2
      if (d >= (q.rayon + rayon + margeBerge) ** 2) continue
      if (!q.axe) return -1
      niveau = Math.max(niveau, q.axe.rail && d < pasCoupe ** 2 ? 2 : 1)
    }
    return niveau
  }
  return { axes, occupation }
}

// La fenêtre reste bornée même si deux tronçons sont très éloignés.
// Centrer sur le circuit, ou sur le tronçon le plus proche de son centre.
function fenetre(rails: Rail[], echelle: number) {
  const centres = rails.map((r) => {
    const p = monde(r, surTrajet(r.piece.trajets[0], 0.5))
    return { x: p.x / echelle, z: -p.y / echelle }
  })
  const xs = centres.map((p) => p.x), zs = centres.map((p) => p.z)
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2
  const centre = { x, z }
  const proche = centres.reduce((a, b) => distance2(a, centre) <= distance2(b, centre) ? a : b)
  const cible = distance2(proche, centre) < 280 ** 2 ? centre : proche
  const rayon = Math.min(demiLongueurMax, 260 + Math.max(Math.max(...xs) - x, Math.max(...zs) - z))
  return { cible, rayon }
}

export function coursEau(
  rails: Rail[], apercu: Rail[], fixes: Emplacement[], voirie: Voirie, univers: Univers, echelle: number,
  vallee = bassin(rails),
): CoursEau | undefined {
  if (!rails.length || !vallee.riviere) return
  const relief = reliefDuLit(vallee.graine, univers)
  const { cible, rayon } = fenetre(rails, echelle)
  const sol = terrain(rails, apercu, fixes, voirie, echelle)
  const forme = profils[univers]
  // Le canal garde le gabarit de l’écluse. Ailleurs, varier à la fois
  // le débit d’un circuit à l’autre et les resserrements dans un même lit.
  const largeur = forme.rayon + (univers === 'ville' ? 0 : relief.largeur)
  const n = Math.ceil(rayon / pasCoupe)
  let meilleur = -Infinity
  let retenu: CoursEau | undefined

  // Privilégier un long bief visible depuis le train, avec au moins une
  // berge libre. Une traversée courte vaut mieux qu’une rue dans le lit.
  // Réutiliser les coupes d’essai entre les directions et les décalages :
  // pas de dizaines de milliers de points à allouer à chaque aperçu.
  const ligne = Array.from({ length: 2 * n + 1 }, (_, i) => ({
    a: (i - n) * pasCoupe, b: 0, rayon: 0, proximite: 0, degage: false,
  }))
  for (let ecart = -300; ecart <= 300; ecart += 12) {
    for (const p of ligne) {
      const phase = p.a / relief.periode + ecart / 91 + relief.phase
      p.b = ecart + forme.detour * (Math.sin(phase) + 0.22 * Math.sin(2.3 * phase))
      const onde = 0.75 * Math.sin(1.7 * phase + 1) + 0.4 * Math.cos(0.7 * phase)
      p.rayon = Math.min(rayonMax, Math.max(16, largeur + forme.variation * relief.variation * onde))
      p.proximite = 1 / (1 + (p.a * p.a + (p.b - relief.ecart) ** 2) / 145 ** 2) ** 2
    }
    for (let direction = -3; direction <= 4; direction++) {
      const angle = direction * Math.PI / 8, c = Math.cos(angle), s = Math.sin(angle)
      let debut = 0, score = 0, libres = 0, couvert = 0, pont = 0, proche = 0, traverse = 0
      for (let i = 0; i <= ligne.length; i++) {
        const p = ligne[i]
        const occupation = p ? sol.occupation(cible.x + p.a * c - p.b * s, cible.z + p.a * s + p.b * c, p.rayon) : -1
        if (occupation < 0) {
          // Favoriser le côté tiré pour cette vallée, un vrai pont et, sur
          // le canal, assez de quai pour la péniche et les portes de l’écluse.
          if (univers === 'ville') score += 4 * Math.min(libres, 48)
          score += proche * (direction === relief.direction ? 86 : 48) + pont * 22
          if (i - debut >= 20 && libres >= 9 && score > meilleur) {
            meilleur = score
            const coupes = ligne.slice(debut, i).map(({ a, b, rayon, degage }) => ({
              x: cible.x + a * c - b * s, z: cible.z + a * s + b * c, rayon, degage,
            }))
            retenu = { univers, coupes, normale: { x: -s, z: c }, affluents: [], ponts: [], peche: -1, passerelle: -1 }
          }
          debut = i + 1
          score = libres = couvert = pont = proche = traverse = 0
          continue
        }
        p.degage = occupation === 0
        score += (0.28 + 3 * p.proximite) * (p.degage ? 1 : 0.48)
        if (p.degage) {
          couvert = 0
          libres++
          if (i >= debut + 2 && ligne[i - 1].degage && ligne[i - 2].degage) {
            proche = Math.max(proche, p.proximite)
            pont = Math.max(pont, traverse)
          }
        } else {
          if (occupation === 2 && libres >= 3) traverse = Math.max(traverse, 0.5 + p.proximite)
          if (++couvert > 8) score -= 1.5
        }
      }
    }
  }
  if (!retenu) return
  const { coupes } = retenu
  for (const axe of sol.axes) {
    if (axe.points.some((p) => !libre(coupes, p.x, p.z, axe.rayon + 5))) retenu.ponts.push(axe)
  }
  // Garder les accessoires à l’écart de la circulation, y compris les
  // deux culées de la passerelle et le seau du pêcheur.
  function choisir(exclu = -100) {
    let choix = -1, distance = Infinity
    for (let i = 2; i < coupes.length - 2; i++) {
      if (Math.abs(i - exclu) < 7 || !coupes[i - 1].degage || !coupes[i].degage || !coupes[i + 1].degage) continue
      const d = distance2(coupes[i], cible)
      if (d < distance) { choix = i; distance = d }
    }
    return choix
  }
  retenu.peche = choisir()
  if (univers === 'ville' || univers === 'village') retenu.passerelle = choisir(retenu.peche)
  ramifier(retenu, sol.occupation, relief.tirer, pasCoupe)
  return retenu
}
