import type { Affluent, CoursEau } from './cours-eau.ts'
import { melanger, type Hasard } from './generateur/hasard.ts'
import { libre } from './implantation.ts'

export const longueurMax = 32
export const nombreMax = 2

// Remonter de la rivière vers la source. Une confluence remplace quatre
// intervalles de berge, loin des accessoires. Ces petits bras ne franchissent
// pas de route ni de rail : on raccourcit le ruisseau avant le premier obstacle.
export function ramifier(
  eau: CoursEau, occupation: (x: number, z: number, rayon: number) => number, tirer: Hasard, pas: number,
) {
  if (eau.univers === 'ville') return
  const { normale, coupes, affluents } = eau
  const nombre = tirer(0, nombreMax)
  if (!nombre) return
  const indices = Array.from({ length: coupes.length - 10 }, (_, i) => i + 5)
  for (const indice of melanger(indices, tirer)) {
    if ([eau.peche, eau.passerelle].some(i => i >= 0 && Math.abs(i - indice) < 7)) continue
    if (affluents.some(a => Math.abs(a.indice - indice) < 12)) continue
    const bouche = coupes.slice(indice - 2, indice + 3)
    if (bouche.some(p => !p.degage)) continue
    const p = coupes[indice]
    for (const cote of melanger([-1, 1], tirer)) {
      const x = normale.x * cote, z = normale.z * cote
      // Une rive localement douce permet de rejoindre les deux bords sans
      // repli du contour ni triangle de terre au milieu de l’embouchure.
      if (bouche.some(q => Math.abs((q.x - p.x) * x + (q.z - p.z) * z + q.rayon - p.rayon) > 5)) continue
      const bras: Affluent = { indice, cote, normale: { x: -z, z: x }, coupes: [] }
      const longueur = tirer(16, longueurMax), pente = tirer(-65, 65) / 100, phase = tirer(0, 628) / 100
      for (let j = 0; j < longueur; j++) {
        const d = p.rayon + 12 + j * pas
        const t = j / longueur
        const detour = (1 - Math.exp(-j / 3)) * (j * pas * pente + 15 * (Math.sin(j / 4 + phase) - Math.sin(phase)))
        const rayon = 15 - 4 * t + 1.5 * Math.sin(j / 3)
        const q = { x: p.x + x * d - z * detour, z: p.z + z * d + x * detour, rayon, degage: true }
        if (occupation(q.x, q.z, rayon) !== 0 || affluents.some(a => !libre(a.coupes, q.x, q.z, rayon + 5))) break
        if (j > 0 && !libre(coupes, q.x, q.z, rayon + 2)) break
        bras.coupes.push(q)
      }
      if (bras.coupes.length < 12) continue
      affluents.push(bras)
      if (affluents.length === nombre) return
      break
    }
  }
}
