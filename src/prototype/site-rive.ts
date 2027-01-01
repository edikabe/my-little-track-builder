import type { Itineraire, Sol } from './chemins.ts'
import { largeurRive, pasCoupe, type CoursEau, type Site } from './cours-eau.ts'
import { libre, type Emplacement } from './implantation.ts'
import { distanceRue } from './souterrains.ts'

// La façade regarde l’eau (+Z local). Le socle mord sur la berge, mais
// les pales et le pied de la chute doivent rester dans le vrai lit bleu,
// même à l’intérieur d’un méandre. Interpoler les deux coupes voisines.
function bordeEau({ coupes, normale }: CoursEau, site: Site) {
  const c = Math.cos(site.angle), s = Math.sin(site.angle)
  const p = coupes[site.indice]
  function duBonCote(x: number, z: number, dansLeLit: boolean) {
    const dx = site.x + x * c + z * s - p.x, dz = site.z - x * s + z * c - p.z
    const u = site.indice + (dx * normale.z - dz * normale.x) / pasCoupe
    const i = Math.floor(u), a = coupes[i], b = coupes[i + 1]
    if (!a || !b) return false
    const t = u - i
    const rx = p.x + dx - a.x - t * (b.x - a.x), rz = p.z + dz - a.z - t * (b.z - a.z)
    const marge = a.rayon + t * (b.rayon - a.rayon) - largeurRive - Math.abs(rx * normale.x + rz * normale.z)
    return dansLeLit ? marge > 1 : marge < -1
  }
  for (const x of [-12, -6, 0, 6, 12]) {
    if (!duBonCote(x, 3, false) || !duBonCote(x, 20, true) || !duBonCote(x, 29, true)) return false
  }
  return true
}

// Essayer les deux bords sans déplacer ni le lit, ni un bâtiment, ni une
// culture. Une grande allée ou une liaison peut traverser le disque sans
// qu’aucun de ses sommets ne s’y trouve : vérifier les segments entiers.
export function siteDeRive(eau: CoursEau, gare: Sol, obstacles: Emplacement[], rues: Itineraire[]) {
  const { univers, coupes, normale, peche, passerelle } = eau
  if (univers !== 'campagne' && univers !== 'village' && univers !== 'montagne') return
  const genre = univers === 'montagne' ? 'cascade' : 'moulin'
  const rayon = 35
  // Le pêcheur, le saut du poisson et la passerelle tiennent dans une
  // bande de 14 de part et d’autre de leur coupe, quelle que soit la rive.
  function occupe(x: number, z: number, indice: number) {
    const p = coupes[indice]
    return p && Math.abs((x - p.x) * normale.z - (z - p.z) * normale.x) < rayon + 14
  }
  let choix: Site | undefined, meilleur = Infinity
  for (let i = 3; i < coupes.length - 3; i++) {
    const p = coupes[i], a = coupes[i - 2], b = coupes[i + 2]
    if (!p.degage || !a.degage || !b.degage) continue
    for (const cote of [1, -1]) {
      const dr = cote * (b.rayon - a.rayon)
      const dx = b.x - a.x - normale.x * dr, dz = b.z - a.z - normale.z * dr
      const angle = Math.atan2(-cote * dz, cote * dx)
      const rive = cote * (p.rayon - largeurRive)
      const x = p.x - normale.x * rive - 14 * Math.sin(angle)
      const z = p.z - normale.z * rive - 14 * Math.cos(angle)
      if (occupe(x, z, peche) || occupe(x, z, passerelle)) continue
      // Près de la gare, de préférence visible depuis la vue initiale.
      const score = Math.hypot(x - gare.x, z - gare.z) - 90 * Math.cos(angle - 0.4)
      if (score >= meilleur || !libre(obstacles, x, z, rayon + 4)) continue
      const site: Site = { genre, x, z, rayon, angle, indice: i }
      if (!bordeEau(eau, site)) continue
      if (rues.some(({ points }) => points.some((q, k) =>
        k > 0 && distanceRue(site, points[k - 1], q) < rayon + 22))) continue
      meilleur = score
      choix = site
    }
  }
  return choix
}
