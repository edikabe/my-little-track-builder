import { Vector3, type Group } from 'three'
import type { Sol } from './chemins.ts'
import type { Adresse, Passage, Rue, Visite } from './destinations.ts'
import { jalonner, panorama, type Loisirs } from './deplacements.ts'
import { profil } from './gamme.ts'

// Le conducteur finit à pied. La voiture se gare dans l'allée, pas dans la
// façade ni au milieu de la chaussée. Le vélo peut approcher un peu plus.
export function stationnement({ seuil, point }: Adresse, voiture: boolean) {
  const dx = point.x - seuil.x, dz = point.z - seuil.z
  const t = Math.min(0.85, (voiture ? 14 : 11) / Math.hypot(dx, dz))
  return { x: seuil.x + t * dx, z: seuil.z + t * dz }
}

function rampe(rue: Rue, { echelle }: Passage) {
  const [a, b] = rue.points, d = Math.hypot(a.x - b.x, a.z - b.z)
  const n = Math.ceil(d * echelle / 4)
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, x = Math.abs(t - 0.5) * d * echelle
    const pente = Math.min(1, Math.max(0, (x - profil.largeur / 2) / 40))
    const y = (profil.hauteur * (1 - pente) + 2 * pente) / echelle
    return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), y }
  })
}

// Les visites partent du même domicile. Ôter leur tronc commun permet de
// quitter directement la boulangerie pour le travail sans repasser chez soi.
export function chemin(de: Visite | undefined, vers: Visite | undefined, voiture: boolean) {
  const a = de?.rues ?? [], b = vers?.rues ?? []
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  function points(r: Rue): Sol[] {
    if (r.passage) return rampe(r, r.passage)
    return !voiture && r.via ? r.via : r.points
  }
  const debut = de?.but ?? vers!.domicile, fin = vers?.but ?? de!.domicile
  return [stationnement(debut, voiture), ...a.slice(i).flatMap(points).reverse(),
    ...b.slice(i).flatMap(points), stationnement(fin, voiture)]
}

const cap = (a: Vector3, b: Vector3) => Math.atan2(a.z - b.z, b.x - a.x)
const ecart = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))
const position = (p: Sol) => new Vector3(p.x, 0.15, p.z)

// Le temps de chaque intervalle inclut le freinage aux deux extrémités. Sur
// les rails l'allure est en mm réels, indépendante de l'échelle du village.
function parcoursVille(points: Vector3[], vitesse: number, passage?: Passage, loisirs?: Loisirs) {
  const temps = [0], fin = points.length - 1
  let feu: number | undefined
  const centre = passage && position(passage.centre)
  const caps: number[] = [], pentes: number[] = []
  for (let i = 0; i <= fin; i++) {
    const p = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(fin, i + 1)]
    const portee = p.y < 0 ? 3 : 1
    let angle = cap(points[Math.max(0, i - portee)], points[Math.min(fin, i + portee)])
    // Sortie de la place en marche arrière. Braquer pendant la manoeuvre,
    // sans faire pivoter le véhicule garé pendant l'absence du conducteur.
    if (i < 5) {
      const stationne = cap(points[1], points[0])
      angle = stationne + ecart(angle - stationne) * i / 5
    }
    caps.push(angle)
    pentes.push(Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)))
    if (i === fin) break
    let allure = vitesse * Math.min(1, Math.sqrt(Math.min(i + 1, fin - i) / 6))
    if (passage && centre) {
      const distance = Math.hypot(p.x - centre.x, p.z - centre.z) * passage.echelle
      // Le premier jalon dans la zone est encore à plus de 67 mm du rail.
      if (distance <= 78) feu ??= temps[i]
      if (feu !== undefined && distance < 92) allure = 238 / passage.echelle
    }
    temps.push(temps[i] + p.distanceTo(b) / allure)
  }
  const arret = loisirs && panorama(points, loisirs)
  const pause = arret ? 6 : 0
  const entreeTunnel = temps[Math.max(0, points.findIndex((p) => p.y < -13) - 24)]
  function situer(point: Vector3, t: number, objet?: Group) {
    const repos = arret && t >= temps[arret.i] && t < temps[arret.i] + pause
    if (arret && t > temps[arret.i]) t = Math.max(temps[arret.i], t - pause)
    let i = 0, j = fin
    while (j > i + 1) {
      const m = (i + j) >>> 1
      if (temps[m] <= t) i = m
      else j = m
    }
    const f = Math.max(0, Math.min(1, (t - temps[i]) / (temps[j] - temps[i])))
    point.lerpVectors(points[i], points[j], f)
    if (objet) objet.rotation.set(0, caps[i] + ecart(caps[j] - caps[i]) * f,
      pentes[i] + (pentes[j] - pentes[i]) * f, 'YXZ')
    return repos ? arret.lieu : undefined
  }
  function placer(objet: Group, t: number) { return situer(objet.position, t, objet) }
  return { duree: temps[fin] + pause, feu, placer, situer, entreeTunnel }
}

export function relier(de: Visite | undefined, vers: Visite | undefined, voiture: boolean, vitesse: number, loisirs?: Loisirs) {
  const points = jalonner(chemin(de, vers, voiture), true)
  return parcoursVille(points, vitesse, de?.passage ?? vers?.passage, !de ? loisirs : undefined)
}
