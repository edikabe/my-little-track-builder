import { hasard } from './generateur/hasard.ts'
import { monde, surTrajet, type Rail } from './reseau.ts'
import { univers, type Univers } from './univers.ts'

// Seuls les rails posés comptent. Additionner leurs empreintes plutôt que de
// dépendre de l’ordre de pose, des aiguilles, du survol ou d’un état à sauver.
export function bassin(rails: Rail[]) {
  let graine = 0
  for (const rail of rails) {
    const { x, y } = monde(rail, surTrajet(rail.piece.trajets[0], 0.5))
    const g = Math.imul(Math.round(x), 0x9e3779b1) + Math.imul(Math.round(y), 0x85ebca77)
    graine += Math.imul(g ^ (g >>> 16), 0x7feb352d)
  }
  const tirer = hasard(graine)
  const riviere = tirer(0, 99) < 85
  const angle = tirer(0, 359) * Math.PI / 180
  const distance = tirer(85, 360)
  const mare = { x: distance * Math.cos(angle), z: distance * Math.sin(angle), rayon: 64 * 0.97 }
  return { graine, riviere, mare }
}

export function reliefDuLit(graine: number, monde: Univers) {
  const tirer = hasard(graine ^ Math.imul(univers.indexOf(monde) + 1, 0x9e3779b1))
  const cote = tirer(0, 1) ? 1 : -1
  return {
    ecart: cote * (tirer(0, 5) ? tirer(95, 250) : tirer(0, 90)),
    direction: tirer(-3, 4),
    phase: tirer(0, 628) / 100,
    periode: tirer(44, 78),
    largeur: tirer(-4, 5),
    variation: tirer(75, 135) / 100,
    tirer,
  }
}
