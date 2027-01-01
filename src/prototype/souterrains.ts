import type { Itineraire, Sol } from './chemins.ts'

export type Niveau = Sol & { y: number }
export type Souterrain = { points: Niveau[]; entree: number; sortie: number }
const distance = (a: Sol, b: Sol) => Math.hypot(a.x - b.x, a.z - b.z)
export const longueurMinimale = 24
const profondeur = 16
const approche = 145

// Distance au segment, y compris au milieu d’une longue allée de porte.
export function distanceRue(p: Sol, a: Sol, b: Sol) {
  const x = b.x - a.x, z = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)))
  return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t)
}

// De la rive vers le quartier. Laisser aux autres voitures la suite de la
// rue si elle est longue. Échantillonner aussi les grandes lignes droites.
function rive(rue: Itineraire, origine: Sol, rues: Itineraire[]) {
  const voie = distance(rue.points[0], origine) === 0 ? rue.points : rue.points.slice().reverse()
  const ligne: Sol[] = [origine]
  const abscisses = [0]
  let longueur = 0
  let i = 1
  for (; i < voie.length; i++) {
    const a = voie[i - 1], b = voie[i], d = distance(a, b)
    const n = Math.ceil(d / 5)
    for (let j = 1; j <= n; j++) {
      ligne.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n })
      abscisses.push(longueur + d * j / n)
    }
    longueur += d
    if (longueur >= approche && i < voie.length - 1 && distance(b, voie.at(-1)!) > 45) break
  }
  const reste = voie.slice(i)
  // Finir sur le plat avant un carrefour ou une porte, même s’ils
  // longent la rampe en diagonale. Les pistes seront posées ensuite.
  // Dans une petite boucle, laisser au moins 15 mm de plat pour tourner.
  // Un carrefour impose toujours sa propre marge.
  const plat = longueur < 56 ? 15 : 24
  let rampe = 0
  for (const [j, p] of ligne.entries()) {
    if (abscisses[j] > 65 || abscisses[j] > longueur - plat) break
    if (rues.some((r) => r !== rue && !r.liaison && !r.piste &&
      r.points.some((a, k) => k && distanceRue(p, r.points[k - 1], a) < (r.route ? 26 : 20)))) break
    rampe = abscisses[j]
  }
  if (rampe < 24) return
  const points = ligne.map((p, i) => {
    // Pied et sommet arrondis ; la voiture est déjà sous le tapis avant le rail.
    const t = Math.min(1, abscisses[i] / rampe)
    return { ...p, y: -profondeur * (1 - t * t * (3 - 2 * t)) }
  })
  return { points, reste }
}

// Le sol, la chaussée et les roues doivent employer exactement la même coupe.
// Seul un tunnel raccordé à deux rues carrossables reçoit de la circulation.
// Ni les allées de porte, ni les pistes, ni les passages à barrières n'en font partie.
export function souterrains(rues: Itineraire[]) {
  const passages: Souterrain[] = []
  const disponibles = new Set(rues.filter((r) => r.route && !r.liaison && r.points.length > 1))
  const surface = rues.filter((r) => !r.route)
  function acces(p: Sol) {
    const voisins = [...disponibles].filter((r) =>
      distance(r.points[0], p) === 0 || distance(r.points.at(-1)!, p) === 0)
    if (voisins.length === 1) return voisins[0]
  }
  for (const rue of rues) {
    if (rue.liaison !== 'tunnel' || rue.points.length !== 2) continue
    const [a, b] = rue.points
    const debut = acces(a), fin = acces(b)
    if (!debut || !fin || debut === fin || distance(a, b) < longueurMinimale) continue
    const gauche = rive(debut, a, rues), droite = rive(fin, b, rues)
    if (!gauche || !droite) continue
    const entree = gauche.points.length - 1
    const points = [...gauche.points.reverse(), ...droite.points]
    passages.push({ points, entree, sortie: entree + 1 })
    disponibles.delete(debut)
    disponibles.delete(fin)
    for (const r of [gauche, droite]) {
      if (r.reste.length > 1) disponibles.add({ route: true, points: r.reste })
    }
  }
  return { surface: [...surface, ...disponibles], passages }
}

export type Voirie = ReturnType<typeof souterrains>
