import { MathUtils } from 'three'
import type { Sol } from './chemins.ts'

// Positions déjà calculées pour le rendu, en mm sur le plateau. Un wagon
// masqué sur une voie courte conserve sa dernière position : l’ignorer.
export type Position = Sol & { y?: number }
export type Convoi = readonly { position: Position; visible: boolean }[]

// Le troupeau entend aussi le train derrière lui. Angle zéro vers +Z.
// Pour les gestes des promeneurs, voir la prévision dans rencontres.ts.
export function attention(portee: number, retard: number) {
  const regard = { intensite: 0, cote: 0, temps: 0 }
  let debut: number | undefined
  let precedent = 0, progression = 0
  function suivre(secondes: number, ici: Sol, angle: number, convoi?: Convoi) {
    let total = 0, cote = 0
    if (convoi) {
      const s = Math.sin(angle), c = Math.cos(angle)
      for (const wagon of convoi) {
        if (!wagon.visible) continue
        const x = wagon.position.x - ici.x, z = wagon.position.z - ici.z
        const d2 = x * x + z * z
        if (d2 >= portee ** 2) continue
        // Fondre les directions des voitures au lieu de sauter brusquement
        // de l’une à l’autre quand la plus proche change en plein virage.
        const poids = (1 - d2 / portee ** 2) ** 2
        cote += poids * (x * c - z * s) / Math.max(1, Math.sqrt(d2))
        total += poids
      }
    }
    // Repartir du geste en cours si le train revient avant que la tête
    // soit redescendue. Même durée quelle que soit la cadence d’écran.
    const dt = Math.max(0, secondes - precedent)
    precedent = secondes
    if (total && debut === undefined) {
      debut = secondes
      regard.cote = cote / total
    }
    regard.temps = Math.max(0, secondes - (debut ?? secondes) - retard)
    if (total) {
      progression = Math.min(1, progression + Math.min(dt, regard.temps) / 0.32)
      regard.cote += MathUtils.clamp(cote / total - regard.cote, -5 * dt, 5 * dt)
    } else {
      progression = Math.max(0, progression - dt / 0.5)
      if (!progression) debut = undefined
    }
    regard.intensite = MathUtils.smoothstep(progression, 0, 1)
    return regard
  }
  suivre.oublier = () => {
    debut = undefined
    progression = 0
  }
  return suivre
}
