import { monde, surTrajet, voieActive, type Rail, type Reseau, type Trajet } from './reseau.ts'

type Troncon = { rail: Rail; trajet: Trajet; inverse: boolean }
const retourner = (t: Troncon) => ({ ...t, inverse: !t.inverse })

// Une traversée garde son identité : c'est ce qui permet de parcourir les deux axes du huit.
export function parcours(depart: Rail, reseau: Reseau, centrerSurRail = true) {
  const origine = { rail: depart, trajet: voieActive(depart), inverse: false }
  // À la sortie d'un aiguillage, la suite peut rejoindre une boucle qui ne
  // repasse jamais par le départ. Une visite est orientée et propre à un exemplaire.
  function suivre(debut: Troncon) {
    const chemin = [debut]
    let t = debut
    while (true) {
      const port = t.inverse ? t.trajet.de : t.trajet.vers
      const bout = reseau.tous.find((p) => p.rail === t.rail && p.nom === port.nom)!
      const entree = reseau.liens.get(bout)
      if (!entree) return { chemin, cycle: -1 }
      const trajet = voieActive(entree.rail, entree.nom)
      t = { rail: entree.rail, trajet, inverse: trajet.vers.nom === entree.nom }
      const cycle = chemin.findIndex(
        (v) => v.rail === t.rail && v.trajet === t.trajet && v.inverse === t.inverse,
      )
      if (cycle >= 0) return { chemin, cycle }
      chemin.push(t)
    }
  }
  const avant = suivre(origine)
  const arriere = avant.cycle === 0 ? [] : suivre(retourner(origine)).chemin.slice(1).reverse().map(retourner)
  const troncons = [...arriere, ...avant.chemin]
  const somme = (items: Troncon[]) => items.reduce((l, t) => l + t.trajet.longueur, 0)
  const longueur = somme(troncons)
  const tour = avant.cycle < 0 ? 0 : somme(avant.chemin.slice(avant.cycle))
  const max = longueur - 24
  const deuxDroites = depart.piece.famille === 'droite' && avant.chemin[1]?.rail.piece === depart.piece
  let position = somme(arriere) + origine.trajet.longueur / 2
  // Par défaut, montrer le convoi entier sur la ligne droite ou dégager le croisement du huit.
  if (!centrerSurRail && deuxDroites) position += origine.trajet.longueur / 2 + 35
  if (!centrerSurRail && tour && depart.piece.famille === 'croisement') position += tour / 3
  let sens = 1
  function lire(distance: number) {
    // Ne boucler que la partie répétée, indépendamment pour chaque véhicule :
    // le wagon peut encore être sur la bretelle quand la locomotive a fini son tour.
    let reste = distance
    if (tour && distance >= longueur) reste = longueur - tour + ((distance - longueur) % tour)
    // Sur une boucle fermée, on peut reculer de plusieurs tours. Si le départ
    // est une bretelle, conserver la distance parcourue pour la retrouver au retour.
    if (avant.cycle === 0 && distance < 0) reste = ((distance % tour) + tour) % tour
    for (const { rail, trajet, inverse } of troncons) {
      if (reste <= trajet.longueur) {
        const t = reste / trajet.longueur
        const pose = monde(rail, surTrajet(trajet, inverse ? 1 - t : t))
        if (inverse) {
          pose.cap += 180
          if (pose.pente) pose.pente = -pose.pente
        }
        return pose
      }
      reste -= trajet.longueur
    }
    return monde(depart, surTrajet(origine.trajet, 0))
  }
  // La rame peut changer sans recréer le parcours : conserver sa position et son sens.
  // Sur une ligne trop courte, retirer les véhicules de queue plutôt que les empiler.
  function avancer(delta: number, reculs: readonly number[] = [0, 70]) {
    const presents = reculs.filter((r) => r === 0 || longueur >= r + 94)
    const min = presents.length === 1 ? 24 : presents[presents.length - 1] + 29
    if (avant.cycle !== 0) position = Math.max(position, min)
    if (!tour) position = Math.min(max, position)
    position += delta * sens
    if (!tour && position > max) {
      position = max
      sens = -1
    } else if (avant.cycle !== 0 && position < min) {
      position = min
      sens = 1
    }
    return presents.map((recul) => lire(position - recul))
  }
  avancer.inverser = () => { sens *= -1 }
  avancer.recule = () => sens < 0
  return avancer
}
