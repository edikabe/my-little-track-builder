import type { Itineraire, Sol } from './chemins.ts'
import { amarrage, largeurRive, pasCoupe, type AnimationRive, type CoursEau } from './cours-eau.ts'
import { libre, type Emplacement } from './implantation.ts'
import { distanceRue } from './souterrains.ts'

// Réserver le mouvement entier, pas seulement la pose au repos.
// Le poste peut être sur l’une ou l’autre rive ; les portes restent dans le canal.
export function animationRive(eau: CoursEau, gare: Sol, obstacles: Emplacement[], rues: Itineraire[]) {
  const { univers, coupes, normale, site, peche, passerelle } = eau
  if (univers !== 'ville' && univers !== 'montagne') return
  const ville = univers === 'ville'
  const bateau = amarrage(eau)
  const axe = Math.atan2(normale.x, normale.z)
  const rayon = ville ? 32 : 27
  const cible = site ?? (bateau >= 0 ? coupes[bateau] : gare)
  const marge = ville ? 3 : 2
  function disponible(p: Emplacement) {
    if (!libre(obstacles, p.x, p.z, p.rayon + 3)) return false
    if (site && Math.hypot(site.x - p.x, site.z - p.z) < site.rayon + p.rayon + 3) return false
    return !rues.some(({ points }) => points.some((q, i) =>
      i > 0 && distanceRue(p, points[i - 1], q) < p.rayon + 22))
  }
  let choix: AnimationRive | undefined, meilleur = Infinity
  for (let i = marge; i < coupes.length - marge; i++) {
    if ([peche, passerelle].some(k => k >= 0 && Math.abs(i - k) * pasCoupe < rayon + 14)) continue
    // Le bateau dépasse de 20 de part et d’autre de son centre, les portes
    // rabattues de 22 au maximum. Le poste ne déborde pas sur l’eau.
    if (bateau >= 0 && Math.abs(i - bateau) * pasCoupe < 46) continue
    const p = coupes[i]
    if (!p.degage || coupes.slice(i - marge, i + marge + 1).some(q => !q.degage)) continue
    // Le héron regarde vers le centre, perpendiculairement aux coupes.
    // Le bout du bec et le rond d’eau doivent tenir entre les deux berges.
    const d = p.rayon - largeurRive + 1
    if (!ville && d + p.rayon - largeurRive < 24) continue
    for (const sens of [1, -1]) {
      const angle = axe + (sens < 0 ? Math.PI : 0)
      const dx = sens * normale.x, dz = sens * normale.z
      if (!ville) {
        // La gerbe s’élargit jusqu’à six unités : garder le disque entier
        // dans le lit réel, y compris sur les deux coupes voisines.
        const horsLit = coupes.slice(i - 1, i + 2).some(q => {
          const decalage = (q.x - p.x) * dx + (q.z - p.z) * dz
          return Math.abs(17.6 - d - decalage) + 6 > q.rayon - largeurRive
        })
        if (horsLit) continue
      }
      const x = ville ? p.x : p.x - dx * d, z = ville ? p.z : p.z - dz * d
      const score = Math.hypot(x - cible.x, z - cible.z) - 8 * Math.cos(angle - 0.4)
      if (score >= meilleur || !disponible({ x, z, rayon })) continue
      if (ville) {
        const poste = { x: x - dx * 38.5 + dz, z: z - dz * 38.5 - dx, rayon: 22 }
        if (!disponible(poste)) continue
        choix = { genre: 'écluse', indice: i, x, z, angle, rayon, poste }
      } else {
        choix = { genre: 'héron', indice: i, x, z, angle: angle - Math.PI / 2, rayon }
      }
      meilleur = score
    }
  }
  return choix
}
