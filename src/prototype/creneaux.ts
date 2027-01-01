import { Vector3 } from 'three'
import type { journee } from './journee.ts'

type Mobile = ReturnType<typeof journee>
type Sortie = { trajet: Vector3[]; choix: number; duree: number }
type Depart = { depart: number; sortie: Sortie }

// Au plus 1/8 s du contrôle le plus proche à 4 Hz. Avec 43 et 27 mm/s
// maximum, 10 mm de marge protègent les 22 mm, même entre deux contrôles.
// Ne jamais prévoir à l'avance la position d'une voiture soumise aux feux.
const cadence = 4, duree = 150, taille = cadence * duree, marge = 32
function positions(m: Mobile, debut: number, n: number, choix = 0) {
  return Array.from({ length: n }, (_, i) => {
    const p = new Vector3()
    m.prevoir(debut + i / cadence, p, choix)
    return p
  })
}

// Préférer les moments où le quartier est calme. Comparer à chaque seconde
// partir et attendre, en tenant compte des départs possibles après le retour.
function reserver(sorties: Sortie[], autres: Vector3[][], charge: number[]) {
  const gain = new Float64Array(duree + 1)
  const choix = new Map<number, Sortie>()
  const prochain = (s: Sortie) => Math.ceil(s.duree) + 4
  for (let t = duree - 1; t >= 0; t--) {
    gain[t] = gain[t + 1]
    const j = t * cadence
    for (const sortie of sorties) {
      const { trajet } = sortie
      if (j + trajet.length > taille) continue
      let score = gain[t + prochain(sortie)] ?? 0
      for (let i = 1; i < trajet.length; i += cadence) {
        if (trajet[i].distanceToSquared(trajet[i - 1]) < 0.1) continue
        const n = charge[j + i]
        score += n ? 1 / n : 4
      }
      if (score <= gain[t]) continue
      if (autres.some((points) => trajet.some((p, i) => p.distanceToSquared(points[i + j]) < marge ** 2))) continue
      gain[t] = score
      choix.set(t, sortie)
    }
  }
  const departs: Depart[] = []
  const occupe = Array<Vector3>(taille).fill(sorties[0].trajet[0])
  for (let t = 0; t < duree;) {
    const sortie = choix.get(t)
    if (!sortie) { t++; continue }
    departs.push({ depart: t, sortie })
    for (const [i, p] of sortie.trajet.entries()) {
      const j = t * cadence + i
      occupe[j] = p
      if (i && p.distanceToSquared(sortie.trajet[i - 1]) > 0.1) charge[j]++
    }
    t += prochain(sortie)
  }
  autres.push(occupe)
  return departs
}

// Un bloc inclut toujours l'aller, la visite et le retour. Chaque place à
// domicile reste libre en permanence, même quand aucun départ n'est possible.
export function creneaux(mobiles: Mobile[]) {
  const libres = mobiles.filter((m) => !m.partage && !m.passage)
  const partages = mobiles.flatMap((m) => {
    if (!m.partage) return []
    const sorties = m.partage.map((duree, choix) => ({
      choix, duree, trajet: positions(m, 0, Math.ceil(duree * cadence) + 1, choix),
    }))
    return [{ m, sorties, departs: [] as Depart[] }]
  })
  let bloc = -1
  return (secondes: number) => {
    if (!partages.length) return
    const date = Math.floor(secondes / duree)
    if (date !== bloc) {
      bloc = date
      const autres = libres.map((m) => positions(m, bloc * duree, taille))
      const charge = Array<number>(taille).fill(0)
      for (const points of autres) for (let i = 1; i < taille; i++) {
        if (points[i].y >= 0 && points[i].distanceToSquared(points[i - 1]) > 0.1) charge[i]++
      }
      for (const h of partages) h.departs = reserver(h.sorties, autres, charge)
    }
    const t = secondes - bloc * duree
    for (const { m, departs, sorties } of partages) {
      const actif = departs.find(({ depart, sortie }) => t >= depart && t < depart + sortie.duree)
      if (actif) m.avancer(t - actif.depart, actif.sortie.choix)
      else m.avancer(sorties[0].duree)
    }
  }
}
