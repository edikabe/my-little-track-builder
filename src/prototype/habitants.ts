import { Vector3 } from 'three'
import { visites, type Visite } from './destinations.ts'
import { jalonner, pas } from './deplacements.ts'
import type { Barrieres } from './passage.ts'
import type { Itineraire } from './chemins.ts'
import { chemin, stationnement } from './trajets-ville.ts'
import type { Voirie } from './souterrains.ts'

export const maximum = 12
type Motif = 'pain' | 'train' | 'travail' | 'visite'
export type Habitant = { quartierCalme?: boolean; voiture: boolean; visites: Visite[]; partage?: Motif[] }

// Aux embranchements, réserver une seule fois la plus longue portion libre.
// Deux jouets de rayon 11 mm, plus un pas pour l’interpolation entre jalons.
export function portionLibre(jalons: Vector3[], occupe: (p: Vector3) => boolean) {
  let debut = 0, fin = 0, longueur = 0
  for (let i = 0; i < jalons.length; i++) {
    if (occupe(jalons[i])) debut = i + 1
    else if (i - debut + 1 > longueur) {
      fin = i + 1
      longueur = fin - debut
    }
  }
  return jalons.slice(fin - longueur, fin)
}

// L’implantation est rejouée à chaque aperçu de voie. Indexer localement les
// jalons déjà pris pour ne pas comparer toutes les paires de rues du plateau.
function reservations() {
  const marge = 22 + pas
  const cases = new Map<number, { point: Vector3; habitant: Habitant }[]>()
  const cle = (p: Vector3) => Math.floor(p.x / marge) + 65536 * Math.floor(p.z / marge)
  function reserver(jalons: Vector3[], habitant: Habitant) {
    for (const point of jalons) {
      const k = cle(point)
      if (!cases.has(k)) cases.set(k, [])
      cases.get(k)!.push({ point, habitant })
    }
  }
  function occupe(p: Vector3, sauf?: Habitant) {
    const k = cle(p)
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const voisins = cases.get(k + i + j * 65536)
      if (voisins?.some((q) => q.habitant !== sauf && p.distanceToSquared(q.point) < marge ** 2)) return true
    }
    return false
  }
  return { reserver, occupe }
}

// Réserver des voyages entiers, pas des morceaux de rue. Une voiture ne
// se retrouve donc jamais à faire demi-tour devant un carrefour occupé.
export function habitants(plan: Voirie, traces: Itineraire[] = [], barrieres?: Barrieres) {
  const choix = visites(plan, traces, barrieres)
  const surface = choix.filter((v) => !v.tunnel && !v.passage)
  const retenus: Habitant[] = []
  const { occupe, reserver } = reservations()
  const proteges = reservations()
  function essayer(v: Visite, voiture: boolean, habitant?: Habitant) {
    const { point } = v.domicile
    if (!habitant && occupe(new Vector3(point.x, 0.15, point.z))) return false
    const jalons = jalonner(chemin(undefined, v, voiture), true)
    if (jalons.length < 7 || jalons.some((p) => occupe(p, habitant))) return false
    const h: Habitant = habitant ?? { voiture, visites: [] }
    h.visites.push(v)
    if (!habitant) retenus.push(h)
    reserver(jalons, h)
    if (h.visites[0].passage) proteges.reserver(jalons, h)
    return true
  }
  // Un seul conducteur pour chaque traversée, avec une adresse de chaque côté.
  // Mieux vaut une chaussée vide qu'une voiture qui rebrousse chemin à la rampe.
  const cyclables = new Set(surface.filter((v) => v.piste).map((v) => v.domicile))
  // Si les deux tunnels convergent vers la gare, privilégier un seul
  // service de livraison pour laisser la piste aux deux-roues.
  const gareCommune = plan.passages.length === 2 && plan.passages.every((t) =>
    choix.some((v) => v.tunnel === t && v.domicile.lieu === 'gare')) &&
    (cyclables.size <= 2 || plan.passages.some((t) => !choix.some((v) => v.tunnel === t && !v.piste &&
      v.domicile.lieu !== 'gare' && v.but.lieu !== 'gare')))
  const distance = (v: Visite) => {
    if (v.tunnel && gareCommune && v.domicile.lieu === 'gare') return v.distance - 1500
    return v.distance + (v.domicile.lieu === 'maison' ? 0 : 1500)
  }
  const passages = new Set(choix.flatMap((v) => v.passage ? [v.passage] : []))
  for (const liaison of [...passages, ...plan.passages]) {
    if (retenus.length >= maximum) break
    const candidats = choix.filter((v) => v.tunnel === liaison || v.passage === liaison)
      .sort((a, b) => distance(a) - distance(b))
    if (candidats.some((v) => !v.piste && essayer(v, true))) continue
    // Deux trémies peuvent donner sur la même maison. Un seul conducteur
    // les emprunte à des moments différents, plutôt que garer deux autos là.
    const partage = candidats.some((v) => {
      const voisin = retenus.find((h) => h.visites.length === 1 && h.visites[0].domicile === v.domicile)
      return v.tunnel && voisin && essayer(v, true, voisin)
    })
    if (!partage) candidats.some((v) => v.piste && essayer(v, true))
  }
  // Une course supplémentaire en voiture ne doit pas condamner le départ
  // du cycliste qui pourrait habiter à cette adresse.
  function completer(h: Habitant) {
    const [v] = h.visites
    if (h.visites.length > 1 || v.domicile.lieu !== 'maison') return
    const autres = surface.filter((a) => a !== v && a.domicile === v.domicile)
    // Préférer un commerce sur le chemin du travail ou une autre branche.
    autres.sort((a, b) => Number(a.but.lieu === v.but.lieu) - Number(b.but.lieu === v.but.lieu) || a.distance - b.distance)
    autres.some((a) => (!h.voiture || !cyclables.has(a.but)) && essayer(a, h.voiture, h))
  }
  function ordonner(voiture: boolean) {
    const score = (v: Visite) => Math.abs(v.distance - (voiture ? 285 : 220))
      + (v.but.lieu === 'maison' ? 100 : 0) + (v.piste === voiture ? 650 : 0)
    return surface.slice().sort((a, b) => score(a) - score(b)).values()
  }
  const velos = ordonner(false), autos = ordonner(true)
  function attribuer(voiture: boolean) {
    const candidats = voiture ? autos : velos
    for (let c = candidats.next(); !c.done; c = candidats.next()) {
      if (!c.value.piste && (c.value.domicile === cycliste || c.value.but === cycliste)) continue
      if (essayer(c.value, voiture)) return true
    }
    return false
  }
  // Si les livraisons par tunnel occupent la gare, garder le départ
  // cyclable le plus proche pour les créneaux partagés.
  const cycliste = surface.filter((v) => v.piste && v.but.lieu === 'gare' &&
    retenus.some((h) => h.visites.some((t) => t.tunnel && t.but === v.but)))
    .sort((a, b) => a.distance - b.distance)[0]?.domicile
  let voiture = !surface.some((v) => v.piste) && !retenus.length
  while (retenus.length < maximum) {
    if (!attribuer(voiture) && !attribuer(!voiture)) break
    voiture = retenus.filter((h) => !h.voiture).length >= retenus.length / 2
  }
  // Donner d'abord une première sortie à chaque foyer. Les logements encore
  // libres peuvent ensuite partager la voirie à des horaires différents.
  for (const h of retenus) completer(h)
  if (retenus.length >= maximum) return retenus
  const equipees = new Set(retenus.filter((h) => !h.voiture)
    .flatMap((h) => h.visites.flatMap((v) => v.rues.map((r) => r.via))))
  const boutiques = new Set(retenus.flatMap((h) => h.visites.slice(1).map((v) => v.but)))
  const travail = new Set(retenus.map((h) => h.visites[0].but))
  const foyers = new Set(retenus.map((h) => h.visites[0].domicile))
  const invites = new Map<Visite['domicile'], Habitant>()
  // Réserver une place aux visites entre voisins avant une seconde course.
  const priorite = (v: Visite) => Math.abs(v.distance - 430)
    - (foyers.has(v.but) ? 1100 : 0)
    - (v.rues.some((r) => r.via && !equipees.has(r.via)) ? 850 : 0)
  for (const v of surface.sort((a, b) => priorite(a) - priorite(b))) {
    const existant = invites.get(v.domicile)
    if (existant ? existant.visites.length >= 2 : retenus.length >= maximum) continue
    if (foyers.has(v.domicile) || v.distance > 1050 || boutiques.has(v.domicile) || travail.has(v.domicile)) continue
    if (v.but.lieu === 'maison' && !travail.has(v.but) && !boutiques.has(v.but) && !foyers.has(v.but)) continue
    const parking = stationnement(v.domicile, false)
    const place = new Vector3(parking.x, 0.15, parking.z)
    if (!existant && occupe(place)) continue
    const jalons = jalonner(chemin(undefined, v, false), true)
    // Un feu rouge peut modifier l'horaire : ne jamais partager ce corridor.
    if (jalons.length < 7 || jalons.some((p) => proteges.occupe(p, existant))) continue
    const motif: Motif = v.but.lieu !== 'maison' ? 'train' : boutiques.has(v.but) ? 'pain' :
      foyers.has(v.but) ? 'visite' : 'travail'
    const h: Habitant = existant ?? { voiture: false, visites: [], partage: [] }
    h.visites.push(v)
    h.partage!.push(motif)
    if (!existant) {
      retenus.push(h)
      invites.set(v.domicile, h)
      proteges.reserver([place], h)
    }
    reserver(jalons, h)
  }
  // Avec peu de départs, éviter que les longues pauses de tous les
  // voisins ne laissent les voies désertes entre deux visites.
  if (retenus.length < 5) for (const h of retenus) h.quartierCalme = true
  return retenus
}
