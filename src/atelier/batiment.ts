import { ExtrudeGeometry, Shape, type MeshLambertMaterial } from 'three'
import { atelier } from '../prototype/jouets.ts'
import type { Architecture } from '../prototype/architecture.ts'
// Enduit, couverture, menuiseries : les accents restent plus francs que les murs.
const palettes = [
  [0xf6e6c6, 0xb86550, 0x337976],
  [0xa8c6b6, 0x455b70, 0x995344],
  [0xe8a68e, 0x745351, 0x335d69],
  [0xefce89, 0x496e70, 0x9e4735],
  [0xb1ced8, 0x646079, 0x386565],
  [0xdec7bb, 0x825667, 0x435467],
]
const bois = 0x875039,
  creme = 0xffefd1,
  vitre = 0x6294a8
export function batiment(
  { forme, l, p, n, pignon, teinte }: Architecture,
  verre?: MeshLambertMaterial,
) {
  const vitres = atelier(verre),
    kit = atelier(),
    { bloc, cyl } = kit
  const [mur, toit, accent] = palettes[teinte]
  const alpin = ['refuge', 'chalet', 'auberge', 'grange'].includes(forme)
  const balcon = forme === 'chalet' || forme === 'auberge' || forme === 'résidence'
  const facade = alpin ? [0xc58b57, 0xe1b27b, 0xb77550, 0xd59861, 0xa56446, 0xe8c08f][teinte] : mur
  const haut = n * 22 + 2
  bloc(0, 1, 0, l + 7, 2, p + 8, 0xd9bc95, 1)
  let largeur = l
  for (let e = 0; e < n; e++) {
    const y = 13 + 22 * e
    if ((forme === 'terrasse' && e >= n - 2) || (forme === 'tour' && e === n - 1)) largeur -= 9
    bloc(0, y, 0, largeur, 22.2, p, facade, 1)
    const baies = largeur > 59 ? 5 : 3
    for (let i = 0; i < baies; i++) {
      const x = ((i - (baies - 1) / 2) * largeur) / baies
      for (const s of [-1, 1]) {
        if (!e && !x) continue
        bloc(x, y, (s * p) / 2, 9, 12, 1.6, alpin ? bois : creme)
        vitres.bloc(x, y, s * (p / 2 + 1), 7, 10, 1, vitre)
        if (pignon) bloc(x, y, s * (p / 2 + 1.6), 0.8, 10, 1, creme)
        if (!e && s === 1 && pignon && i === 0) {
          bloc(x, y - 6, p / 2 + 2, 10, 3, 4, bois)
          for (const a of [-3, 0, 3])
            cyl(x + a, y - 4, p / 2 + 3, 1.5, 2, a ? 0xde6553 : 0xf9be39, 'y')
        }
      }
    }
    for (const s of [-1, 1])
      for (const z of [-8, 8]) {
        bloc((s * largeur) / 2, y, z, 2, 12, 10, alpin ? bois : creme)
        vitres.bloc(s * (largeur / 2 + 1), y, z, 1, 10, 8, vitre)
      }
    if (e && balcon) {
      bloc(0, y - 10, p / 2 + 3, l + 2, 2, 8, alpin ? bois : creme)
      bloc(0, y - 4, p / 2 + 6, l, 1.5, 2, alpin ? bois : accent)
      for (let x = -l / 2 + 2; x < l / 2; x += 4)
        bloc(x, y - 7, p / 2 + 6, 1, 6, 1, alpin ? bois : accent)
    }
    if (!pignon) bloc(0, y + 10, 0, largeur + 4, 2, p + 4, creme)
  }
  // L’allée peut arriver par la façade ou par la porte du jardin.
  for (const s of [-1, 1]) {
    bloc(0, 11, (s * p) / 2, 9, 18, 3, accent, 1)
    vitres.bloc(0, 15, s * (p / 2 + 1.5), 6, 5, 1, vitre)
    cyl(2.6, 10, s * (p / 2 + 1.7), 0.85, 1, 0xffcb58, 'z')
  }
  if (pignon) {
    const triangle = new Shape()
      .moveTo(-l / 2, 0)
      .lineTo(0, pignon)
      .lineTo(l / 2, 0)
      .closePath()
    kit.pose(
      new ExtrudeGeometry(triangle, { depth: p, bevelEnabled: false }),
      0,
      haut - 0.6,
      -p / 2,
      alpin ? bois : facade,
    )
    const pente = Math.atan2(pignon, l / 2)
    for (const s of [-1, 1])
      bloc(
        (s * l) / 4,
        haut + pignon / 2,
        0,
        Math.hypot(l / 2, pignon) + 7,
        4,
        p + 8,
        alpin && forme !== 'grange' && teinte % 2 ? 0xfaf5e9 : toit,
        1,
        -s * pente,
      )
    cyl(0, haut + 5, p / 2, 3, 2, creme, 'z')
    cyl(0, haut + 5, p / 2 + 1, 2, 1, accent, 'z')
    bloc(l * 0.27, haut + pignon * 0.65, -6, 5, pignon, 6, bois)
    bloc(l * 0.27, haut + pignon * 1.15, -6, 7, 2, 8, creme)
  } else {
    bloc(0, haut + 1, 0, largeur + 4, 3, p + 4, toit, 1)
    if (forme === 'villa') {
      bloc(-l / 5, haut + 7, -4, l * 0.54, 12, p * 0.65, mur, 1)
      vitres.bloc(-l / 5, haut + 7, p * 0.325 - 4, l * 0.42, 7, 2, vitre)
      bloc(-l / 5, haut + 14, -4, l * 0.6, 3, p * 0.72, toit)
    } else if (forme === 'boutique') {
      for (let i = -4; i <= 4; i++) bloc(i * 5, 22, p / 2 + 3, 5, 4, 10, i % 2 ? creme : accent, 1)
    } else {
      bloc(0, haut + 5, -6, 14, 6, 12, creme)
      bloc(0, haut + 8, -6, 16, 2, 14, accent)
    }
  }
  return kit.groupe().add(vitres.groupe())
}
