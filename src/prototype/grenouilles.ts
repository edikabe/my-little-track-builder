import { CylinderGeometry, Group, TorusGeometry } from 'three'
import { fabrique, lisse } from './atelier-rive.ts'

function grenouille(vert: number, ventre: number) {
  const { oeuf, groupe, trait } = fabrique()
  oeuf(0, 1.65, -0.55, 2.85, 2.2, 3.03, vert)
  oeuf(0, 1.49, 0.84, 2.46, 1.68, 2.1, ventre)
  oeuf(0, 3.32, 0.94, 3.48, 1.97, 2.64, vert)
  for (const s of [-1, 1]) {
    oeuf(1.95 * s, 4.87, 1.29, 1.35, 1.51, 1.37, vert)
    oeuf(1.95 * s, 5.08, 1.88, 1.17, 1.26, 1.12, 0xfffceb)
    oeuf(1.88 * s, 5.19, 2.52, 0.83, 0.94, 0.81, 0x173544)
    oeuf(1.88 * s - 0.19, 5.66, 3.13, 0.27, 0.29, 0.26, 0xffffff)
    oeuf(2.27 * s, 3.39, 2.83, 0.56, 0.27, 0.25, 0xff9879)
    oeuf(1.6 * s, 0.98, 1.84, 0.6, 1.37, 0.64, vert, s * 0.21)
    for (let i = -1; i <= 1; i++) oeuf(s * 1.83 + i * 0.44, 0.2, 2.32, 0.29, 0.23, 0.69, ventre, 0, i * 0.32)
  }
  trait(
    [
      [-1.07, 3.38, 3.47],
      [0, 3.09, 3.55],
      [1.07, 3.38, 3.47],
    ],
    0.112,
    0x214837,
  )
  const corps = groupe()
  for (const s of [-1, 1]) {
    oeuf(2.55 * s, 1.26, -1.34, 1.29, 1.42, 2.21, vert)
    oeuf(2.81 * s, 0.32, -0.53, 1.01, 0.42, 1.87, ventre)
  }
  const pattes = groupe(0, 1.6)
  corps.add(pattes)
  return { corps, pattes }
}

// Chaque grenouille a ses deux feuilles, à l’écart de l’ellipse des canetons.
export function grenouilles(parent: Group) {
  const { pose, groupe } = fabrique()
  const couples = [
    [-41, 2, -29, 15],
    [25, -23, 37, -9],
  ]
  const sauts = couples.map(([x, z, finX, finZ], i) => {
    const { corps, pattes } = grenouille(i ? 0x72bc35 : 0x42b747, i ? 0xffe682 : 0xc9f780)
    corps.name = 'grenouille'
    const feuilles = [0, 1].map((k) => {
      // Découpe en V tournée vers le bord, loin des pattes.
      const debut = (i ? 2.2 : -1.5) + k * 0.65
      const angle = 2 * Math.PI - 0.42
      pose(new CylinderGeometry(5.9, 5.3, 0.86, 28, 1, false, debut, angle), 0, 0, 0, k ? 0x289759 : 0x2cab63)
      pose(new CylinderGeometry(5.55, 5.55, 0.18, 28, 1, false, debut, angle), 0, 0.41, 0, k ? 0x77ca48 : 0x8bd44e)
      const feuille = groupe()
      feuille.name = 'feuille'
      feuille.position.set(k ? finX : x, 1.1, k ? finZ : z)
      parent.add(feuille)
      return feuille
    })
    pose(new TorusGeometry(6.1, 0.16, 5, 32).rotateX(-Math.PI / 2), 0, 0, 0, 0xd4fffa)
    const onde = groupe()
    onde.name = 'onde'
    parent.add(corps, onde)
    const cap = Math.atan2(finX - x, finZ - z)
    return (t: number) => {
      // Tourner sur la feuille avant chaque bond, puis amortir la réception.
      const phase = (t + i * 0.76) % 6.2
      const retour = phase >= 3.1
      const temps = phase % 3.1
      const u = Math.max(0, Math.min(1, (temps - 1.08) / 0.75))
      const saut = 4 * u * (1 - u),
        f = retour ? 1 - u : u
      const v = Math.max(0, Math.min(1, (temps - 1.83) / 0.8))
      const appui = Math.sin(Math.PI * v) * Math.exp(-3 * v)
      const accroupi = lisse((temps - 0.77) / 0.25) * (1 - lisse((temps - 1.02) / 0.18))
      const cible = feuilles[retour ? 0 : 1]
      cible.position.y = 1.1 - 0.73 * appui
      feuilles[retour ? 1 : 0].position.y = 1.1
      corps.position.set(x + f * (finX - x), 1.6 + 10.7 * saut - 0.73 * appui, z + f * (finZ - z))
      const direction = cap + (retour ? Math.PI : 0)
      corps.rotation.set((u - 0.5) * saut * 1.5, direction + Math.PI * lisse((temps - 2.27) / 0.74), 0, 'YXZ')
      corps.scale.y = 1 - 0.28 * accroupi - 0.41 * appui
      pattes.rotation.x = -0.7 * saut
      onde.visible = v > 0 && v < 1
      onde.position.set(cible.position.x, 0.85 - 0.3 * v ** 4, cible.position.z)
      onde.scale.setScalar(1 + v * 0.49)
    }
  })
  return (t: number) => {
    for (const sauter of sauts) sauter(t)
  }
}
