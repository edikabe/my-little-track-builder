import { dimensions } from './rails.ts'
import type { Rail, Reseau } from './reseau.ts'

const cm = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 })
const m2 = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })

export function encombrement(rails: Rail[], reseau: Reseau) {
  const taille = dimensions(rails, reseau.libres)
  if (!taille) return ''
  const { largeur, profondeur } = taille
  const aire = largeur * profondeur / 1_000_000
  const surface = aire < 0.01 ? '< 0,01' : m2.format(aire)
  return `${cm.format(largeur / 10)} × ${cm.format(profondeur / 10)} cm · ${surface} m²`
}
