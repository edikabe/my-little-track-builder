import { MathUtils } from 'three'
import type { Promeneur } from './promenades.ts'

// Projeter le bâtiment le plus proche dans la clairière déjà sécurisée.
// La famille dispose du même point d’arrivée, décalé de 26 pour le petit.
export function abri(p: Promeneur, batiments: { x: number; z: number }[]) {
  const chemin = p.chemin
  if (!chemin || !batiments.length) return undefined
  const distance = (b: { x: number; z: number }) => Math.hypot(b.x - p.x, b.z - p.z)
  const cible = batiments.reduce((a, b) => distance(a) <= distance(b) ? a : b)
  const dx = cible.x - p.x, dz = cible.z - p.z
  const c = Math.cos(p.angle), s = Math.sin(p.angle)
  return {
    distance: MathUtils.clamp(dx * c - dz * s, chemin.debut, chemin.fin),
    recul: MathUtils.clamp(-dx * s - dz * c, 0, chemin.profondeur - (chemin.famille ? 26 : 0)),
  }
}
