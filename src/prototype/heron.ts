import * as T from 'three'
import { fabrique, lisse } from './atelier-rive.ts'
import { surface } from './berges-3d.ts'

const pi = Math.PI
export function heron() {
  const { oeuf, trait, groupe, pose } = fabrique()
  const ivoire = 0xfffaeb,
    bleu = 0x5b80a1,
    encre = 0x1e374e,
    ardoise = 0x384f6a,
    azur = 0x88afc6,
    ambre = 0xffac20,
    ocre = 0xed7928
  const patte = new T.Group()
  const h = 10.7
  for (const s of [-1, 1]) {
    const x = s * 1.25,
      z = s * 1.38
    trait(
      [
        [x, -0.9, z],
        [x - 0.5, 2.4, z],
        [x - 0.96, 4.6, z],
        [x, 8, z],
        [x, 10.3, z],
      ],
      0.46,
      ambre,
    )
    oeuf(x - 0.96, 4.6, z, 0.74, 0.82, 0.71, ocre)
    oeuf(x, 9.3, z, 1.3, 1.8, 1.14, ardoise)
    for (const i of [-1, 0, 1]) oeuf(x + 0.98, 0.29, z + 0.47 * i, 1.75, 0.34, 0.32, ocre, -0.08, -i * 0.45)
    oeuf(x - 0.44, 0.17, z, 0.85, 0.39, 0.39, ocre)
  }
  patte.add(groupe())
  const corps = new T.Group()
  patte.add(corps)
  corps.position.y = h
  // queue et bavette
  for (const s of [-1, 1]) oeuf(-6.3, 2, s * 1.16, 4.8, 1.18, 1.23, ardoise, 0.25, s * 0.18)
  oeuf(-1, 2.1, 0, 7.45, 4.94, 4.86, azur, 0.11)
  oeuf(1.7, 1.3, 0, 5.1, 4.3, 4.42, ivoire, 0.27)
  // cou en S
  trait(
    [
      [3.5, 2, 0],
      [5.35, 4.45, 0],
      [4.54, 6.83, 0],
      [3.57, 9.5, 0],
      [5.27, 12.25, 0],
      [8.8, 13.8, 0],
    ],
    2.04,
    ivoire,
  )
  oeuf(4.22, 2.6, 0, 2.93, 4, 3.47, ivoire, -0.42)
  for (const s of [-1, 1]) {
    oeuf(4.98, 1.63, s * 2.88, 0.5, 1.22, 0.58, bleu, -0.28)
    oeuf(5.43, 3.96, s * 2.32, 0.44, 1, 0.48, ardoise, -0.39)
  }
  // huppe
  for (const s of [-1, 1]) {
    oeuf(3.19, 16.3, s * 0.93, 5.45, 0.71, 0.64, encre, 0.06, s * 0.11)
    oeuf(4.2, 17.1, s * 0.61, 4.46, 0.65, 0.59, ardoise, -0.22, s * 0.05)
  }
  oeuf(8.35, 13.98, 0, 4.96, 4.06, 4.19, ivoire, 0.05)
  oeuf(7.21, 16.65, 0, 3.65, 1.35, 3.14, encre, -0.02)
  oeuf(9.03, 17.28, 0, 2.68, 0.99, 1.98, ivoire, -0.21)
  for (const s of [-1, 1]) {
    oeuf(7.24, 15.47, s * 3.13, 3.37, 1.34, 0.88, encre, -0.14)
    oeuf(9.72, 14.93, s * 3.74, 1.77, 1.87, 0.76, 0xffcb38)
    oeuf(9.99, 14.92, s * 4.25, 1.22, 1.44, 0.68, 0x183048)
    oeuf(10.27, 15.65, s * 4.78, 0.41, 0.45, 0.24, 0xffffff)
    oeuf(8.6, 12.48, s * 3.84, 0.93, 0.46, 0.38, 0xffbd99)
  }
  // bec effilé
  pose(
    new T.CylinderGeometry(0.13, 1.61, 11.44, 12).rotateZ(-pi / 2 - 0.138).scale(1, 0.83, 1.16),
    16.72,
    12.69,
    0,
    ambre,
  )
  pose(new T.CylinderGeometry(0.08, 1.34, 11.2, 12).rotateZ(-pi / 2 - 0.06).scale(1, 0.58, 1.08), 16.64, 12.0, 0, ocre)
  for (const s of [-1, 1]) oeuf(13.45, 13.65, s * 1.12, 0.66, 0.23, 0.22, 0xae5626, -0.21)
  corps.add(groupe())
  const ailes: T.Group[] = []
  for (const s of [-1, 1]) {
    oeuf(-3.52, 2.35, s * 3.64, 5.91, 3.27, 1.42, bleu, 0.08)
    for (let i = 0; i < 3; i++)
      oeuf(
        -5.65 + i * 1.2,
        2.77 - i * 1.29,
        s * (4.41 - i * 0.19),
        3.7,
        1.13,
        1.01,
        i === 0 ? ardoise : bleu,
        0.15 + i * 0.13,
      )
    oeuf(-2.31, 3.37, s * 4.1, 4.93, 2.83, 1.34, azur, 0.03)
    for (let i = 0; i < 3; i++) oeuf(-4.75 + 1.51 * i, 2.33 + 0.14 * i, s * 5.15, 1.7, 0.74, 0.39, 0xb7d4da, 0.72)
    const aile = groupe(1, 3)
    ailes.push(aile)
    corps.add(aile)
  }
  const pierre = 0x788f98
  pose(new T.DodecahedronGeometry(1).rotateY(0.6).scale(5.4, 4.5, 4.27), 0, -3.84, 0.05, pierre)
  patte.add(groupe())
  patte.name = 'héron'
  corps.name = 'corps du héron'
  const eau = new T.Group()
  for (let i = 0; i < 8; i++) {
    const a = (pi * i) / 4
    oeuf(3.6 * Math.cos(a), 0.8 + (i % 3) * 0.65, 3.65 * Math.sin(a), 0.36, 0.91, 0.36, 0xc3eeff)
  }
  const gouttes = groupe()
  pose(new T.TorusGeometry(3, 0.19, 7, 32).rotateX(-pi / 2), 0, 0, 0, 0xebffff)
  const cercle = groupe()
  eau.add(gouttes, cercle)
  patte.add(eau)
  eau.position.set(17.6, surface - 0.45, 0)
  function animer(t: number) {
    const u = (t % 4.8) / 4.8
    const prep = lisse((u - 0.04) / 0.27) * (1 - lisse((u - 0.39) / 0.27))
    const pic = lisse((u - 0.317) / 0.075) * (1 - lisse((u - 0.408) / 0.116))
    corps.rotation.z = -0.036 + 0.038 * Math.cos(2 * pi * u) - 0.153 * prep - 1.1 * pic
    corps.rotation.y = 0.097 * Math.sin(2 * pi * u) * (1 - pic)
    for (const [i, a] of ailes.entries()) a.rotation.y = (i === 0 ? -1 : 1) * (0.33 * pic + 0.07 * prep)
    const v = (u - 0.376) / 0.213
    eau.visible = v > 0 && v < 1
    if (eau.visible) {
      cercle.scale.setScalar(0.32 + 1.56 * v)
      cercle.position.y = -0.99 * v ** 6
      gouttes.scale.set(0.4 + 0.9 * v, Math.max(0.001, Math.sin(v * pi * 1.5)), 0.4 + 0.9 * v)
      gouttes.position.y = 20 * v * (0.75 - v)
      gouttes.visible = v < 0.75
    }
  }
  return { objet: patte, animer }
}
