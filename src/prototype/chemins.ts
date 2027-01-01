import { emprise, type Architecture } from './architecture.ts'
import { emprises, reculRue, type Emplacement } from './implantation.ts'
import { demiRoute } from './passage.ts'
import { monde, rad, surTrajet, type Rail } from './reseau.ts'
import type { Univers } from './univers.ts'
import { voirie } from './voirie.ts'

export type Sol = { x: number; z: number }
export type Itineraire = { points: Sol[] } & (
  | { route: true; liaison?: 'passage' | 'tunnel'; rail?: Rail; piste?: never }
  | { route: false; piste?: true; liaison?: never; lieu?: Batiment['genre']; logement?: string; detour?: { rue: Sol[]; via: Sol[] } }
)
export type Batiment = Sol & { genre: 'maison' | 'halte' | 'gare'; bati?: Architecture; logement?: string; angle: number; taille: number }
type Entree = { seuil: Sol; sorties: Sol[]; passage?: Rail; lieu?: Batiment['genre']; logement?: string }

// Un seul accès par bâtiment. Décaler l’allée et, si la façade est bloquée,
// essayer l’autre côté du bâtiment (sauf le quai d’une halte).
export function chemins(
  rails: Rail[], batiments: Batiment[], reserves: Emplacement[], univers: Univers,
  plantations: Emplacement[] = [], echelle = 1,
): Itineraire[] {
  if (!batiments.some((b) => b.genre !== 'gare')) return []
  const obstacles = emprises(rails, false, echelle).concat(reserves)
  const grille = voirie([...obstacles, ...batiments, ...plantations])
  if (!grille) return []
  const { indice, position, accessible, libre, reserver, tracer } = grille
  const marge = 15
  const entrees: Entree[][] = []
  function disque(p: Emplacement, prix: number) {
    const rayon = p.rayon + marge
    reserver(p, rayon, (dx, dz) => dx * dx + dz * dz < rayon ** 2, prix)
  }
  for (const p of obstacles) disque(p, 0)
  // Les végétaux s'effacent si le seul passage possible va sous leurs branches.
  for (const p of plantations) disque(p, 3)
  function desservir(
    p: Sol, angle: number, l: number, h: number, porte: number, faces: number[],
    acces: Pick<Entree, 'passage' | 'lieu' | 'logement'>,
  ) {
    const c = Math.cos(angle), s = Math.sin(angle)
    reserver(p, Math.hypot(l + marge, h + marge), (dx, dz) =>
      Math.abs(c * dx - s * dz) < l + marge && Math.abs(s * dx + c * dz) < h + marge)
    const choix: Entree[] = []
    for (const face of faces) {
      function point(d: number, x = porte) {
        return { x: p.x + c * x + s * d * face, z: p.z - s * x + c * d * face }
      }
      const sorties = [0, -10, 10, -20, 20, -30, 30].map((x) => point(h + reculRue, porte + x))
      const entree = { seuil: point(h - 2), sorties, ...acces }
      if (acces.passage) entrees.push([entree])
      else choix.push(entree)
    }
    if (choix.length) entrees.push(choix)
  }
  for (const rail of rails) {
    if (!rail.passage) continue
    const p = monde(rail, surTrajet(rail.piece.trajets[0], 0.5))
    // La rampe est solidaire de la pièce de voie, pas de la rue qui la dessert.
    desservir({ x: p.x / echelle, z: -p.y / echelle }, Math.PI / 2 - rail.cap * rad,
      29 / echelle, demiRoute / echelle, 0, [-1, 1], { passage: rail })
  }
  for (const b of batiments) {
    const t = b.taille, acces = { lieu: b.genre, logement: b.logement }
    if (b.genre === 'gare') desservir(b, b.angle, 46 * t, 25 * t, 0, [1, -1], acces)
    else if (b.genre === 'halte') desservir(b, b.angle, 38, 20, -10, [-1], acces)
    else if (b.bati) {
      const { demiLargeur } = emprise(b.bati)
      desservir(b, b.angle, demiLargeur * t, (b.bati.p / 2 + 4) * t, 0, [1, -1], acces)
    } else desservir(b, b.angle, 26.5 * t, 21 * t, 0, [1, -1], acces)
  }

  const departs: number[] = []
  const rues: Itineraire[] = []
  const rives = new Map<Rail, { depart: number; seuil: Sol }>()
  const passages: [number, number][] = []
  for (const choix of entrees) {
    for (const { sorties, seuil, passage, lieu, logement } of choix) {
      const candidats = sorties.map(indice)
      const i = candidats.find(accessible) ?? candidats.find(libre)
      if (i === undefined) continue
      const k = departs.push(i) - 1
      const points = [seuil, position(i)]
      rues.push(passage ? { points, route: true } : { points, route: false, lieu, logement })
      if (passage) {
        const a = rives.get(passage)
        if (a !== undefined) {
          passages.push([a.depart, k])
          rues.push({ points: [a.seuil, seuil], route: true, liaison: 'passage', rail: passage })
        } else rives.set(passage, { depart: k, seuil })
      }
      break
    }
  }
  if (departs.length > 1) rues.push(...tracer(departs, passages, univers === 'ville'))
  return rues
}
