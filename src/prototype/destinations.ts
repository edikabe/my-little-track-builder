import type { Batiment, Itineraire, Sol } from './chemins.ts'
import { demiRoute, type Barrieres } from './passage.ts'
import type { Souterrain, Voirie } from './souterrains.ts'

export type Adresse = { lieu: Batiment['genre']; logement?: string; seuil: Sol; point: Sol }
export type Passage = { centre: Sol; echelle: number; libre: () => boolean }
export type Rue = { points: Sol[]; via?: Sol[]; tunnel?: Souterrain; passage?: Passage }
type Carrefour = { adresse?: Adresse; rues: Rue[] }
export type Visite = {
  domicile: Adresse
  but: Adresse
  rues: Rue[]
  distance: number
  tunnel?: Souterrain
  passage?: Passage
  piste: boolean
}

const cle = (p: Sol) => `${p.x}:${p.z}`
const longueur = (points: Sol[]) => points.reduce((d, p, i) =>
  i ? d + Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) : d, 0)

// La voirie découpe ses rues aux embranchements et aux débouchés des allées.
// Ne jamais souder deux voisins à vol d’oiseau, ni traverser à plat une liaison.
export function visites(plan: Voirie, traces: Itineraire[] = [], barrieres?: Barrieres) {
  const reseau = new Map<string, Carrefour>()
  function carrefour(p: Sol) {
    const k = cle(p)
    if (!reseau.has(k)) reseau.set(k, { rues: [] })
    return reseau.get(k)!
  }
  function relier({ points, via, tunnel, passage }: Rue) {
    if (points.length < 2) return
    carrefour(points[0]).rues.push({ points, via, tunnel, passage })
    carrefour(points.at(-1)!).rues.push({ points: points.slice().reverse(), via: via?.slice().reverse(), tunnel, passage })
  }
  const pistes = new Map<Sol[], Sol[]>()
  for (const r of plan.surface) if (!r.route) {
    if (r.detour) pistes.set(r.detour.rue, r.detour.via)
    const point = r.points.at(-1)
    if (point && r.lieu) carrefour(point).adresse = { lieu: r.lieu, logement: r.logement, point, seuil: r.points[0] }
  }
  for (const r of plan.surface) if (r.route && !r.liaison) relier({ points: r.points, via: pistes.get(r.points) })
  for (const tunnel of plan.passages) relier({ points: tunnel.points, tunnel })
  // Un aperçu ou un passage non équipé de feux ne crée jamais de traversée.
  for (const r of traces) {
    if (r.liaison !== 'passage' || !r.rail) continue
    const libre = barrieres?.get(r.rail)
    if (!libre) continue
    const [a, b] = r.points, longueur = Math.hypot(a.x - b.x, a.z - b.z)
    const centre = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }
    // Les seuils de chemins.ts sont à deux unités de décor du bout de la route.
    const echelle = 2 * demiRoute / (longueur + 4)
    relier({ points: [a, b], passage: { centre, echelle, libre } })
  }

  const resultat: Visite[] = []
  for (const maison of reseau.values()) {
    if (!maison.adresse) continue
    const vus = new Set([maison])
    const file: { ici: Carrefour; trajet: Rue[]; distance: number }[] = [{ ici: maison, trajet: [], distance: 0 }]
    for (const { ici, trajet, distance } of file) {
      for (const rue of ici.rues) {
        const suite = carrefour(rue.points.at(-1)!)
        if (vus.has(suite) || ((rue.tunnel || rue.passage) && trajet.some((r) => r.tunnel || r.passage))) continue
        vus.add(suite)
        const chemin = [...trajet, rue], d = distance + longueur(rue.points)
        const tunnel = chemin.find((r) => r.tunnel)?.tunnel, passage = chemin.find((r) => r.passage)?.passage
        if (suite.adresse && d >= 60 && (maison.adresse.lieu === 'maison' || tunnel || passage)) resultat.push({
          domicile: maison.adresse, but: suite.adresse, rues: chemin, distance: d,
          tunnel, passage, piste: chemin.some((r) => r.via),
        })
        if (d < 1000 && chemin.length < 10) file.push({ ici: suite, trajet: chemin, distance: d })
      }
    }
  }
  return resultat
}
