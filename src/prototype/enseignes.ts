import type { Group } from 'three'
import { atelier } from './jouets.ts'
import type { Adresse } from './destinations.ts'

// Petites enseignes en bois à côté de la porte. L’auvent rayé et le pain
// distinguent la boulangerie de l'atelier à roue dentée, y compris de dos.
function enseigne(pain: boolean) {
  const { bloc, cyl, groupe } = atelier()
  const bois = 0x77412c, creme = 0xfff0cc, couleur = pain ? 0xdf4237 : 0x197c93
  for (const x of [-5, 5]) bloc(x, 8, 0, 1.4, 16, 1.5, bois)
  bloc(0, 13, 0, 14, 9.5, 1.6, couleur, 1)
  for (let i = -3; i <= 3; i++) bloc(i * 2.2, 18, 0, 2.2, 2.2, 6, i % 2 ? couleur : creme)
  for (const s of [-1, 1]) {
    if (pain) {
      bloc(0, 13, s, 11, 3.8, 1.8, 0xffb534, 1, 0.3)
      for (const x of [-2.7, 0, 2.7]) bloc(x, 13 + 0.3 * x, s * 2, 0.9, 2.2, 0.4, creme, 0.2, -0.5)
    } else {
      for (let i = 0; i < 4; i++) bloc(0, 13, s, 7.6, 1.4, 0.8, creme, 0.2, i * Math.PI / 4)
      cyl(0, 13, s, 2.9, 1.3, creme, 'z')
      cyl(0, 13, 1.7 * s, 1.3, 0.4, couleur, 'z')
    }
  }
  return groupe()
}

export function enseignes() {
  let boutique: Group | undefined, atelier: Group | undefined
  return ({ point, seuil }: Adresse, pain: boolean) => {
    const objet = (pain ? boutique ??= enseigne(true) : atelier ??= enseigne(false)).clone()
    const angle = Math.atan2(point.x - seuil.x, point.z - seuil.z)
    objet.position.set(seuil.x + 15 * Math.cos(angle) + 5 * Math.sin(angle), 0,
      seuil.z - 15 * Math.sin(angle) + 5 * Math.cos(angle))
    objet.rotation.y = angle
    objet.name = pain ? 'boulangerie' : 'atelier'
    return objet
  }
}
