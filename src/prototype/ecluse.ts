import * as T from 'three'
import { fabrique, lisse } from './atelier-rive.ts'
import { halo } from './eclairage.ts'
import { atelier } from './jouets.ts'
const pi = Math.PI
function enScene(parent: T.Group, nom: string, objet: T.Group, x: number, y: number, z: number) {
  parent.add(objet)
  objet.name = nom
  objet.position.set(x, y, z)
  return objet
}
// Le niveau du canal est fixe. Les vantaux s’effacent le long des quais.
export function ecluse(vitres: T.MeshLambertMaterial) {
  const { oeuf, bloc, cyl, trait, groupe, pose } = fabrique()
  const creme = 0xffecd0,
    blanc = 0xfff8de,
    rouge = 0xe74632,
    grenat = 0xaf3122,
    bleu = 0x184665,
    teal = 0x0e7f84,
    menthe = 0x2daba3,
    ciel = 0x9be5ee,
    gris = 0x637b87,
    or = 0xffb324,
    ocre = 0xc67c3c
  const scene = new T.Group()
  scene.name = 'écluse'
  const fenetres = atelier(vitres)
  const guichet = new T.Group()
  bloc(0, 1.05, 0, 30, 2.4, 22, gris, 1.05)
  bloc(0, 2.18, 0, 30, 1, 22, creme, 0.5)
  bloc(0, 9.3, -1, 24, 13.8, 16, creme, 1.37)
  bloc(0, 5, -1, 24.3, 4.7, 16.3, menthe, 1.13)
  bloc(0, 7.36, -1, 24.7, 0.74, 16.5, bleu, 0.2)
  bloc(0, 16.55, -1, 27.7, 2.3, 19.5, grenat, 1)
  for (const s of [-1, 1]) {
    const a = pi * 0.102
    pose(new T.BoxGeometry(28, 1.8, 10.64).rotateX(s * a), 0, 18.96, -1 + s * 4.85, rouge)
    for (let k = -5; k <= 5; k++)
      pose(
        new T.CylinderGeometry(0.56, 0.56, 10.71, 10).rotateX(pi / 2 + s * a),
        k * 2.52,
        19.62,
        -1 + s * 4.85,
        0xf75b34,
      )
    for (const x of [-10.87, 10.87]) bloc(x, 11.38, -1 + s * 7.5, 1.4, 8.48, 1.34, teal, 0.29)
    for (const x of [-4.54, 4.54]) {
      bloc(x, 11.6, -1 + s * 8.01, 8.25, 7, 0.6, bleu, 0.23)
      fenetres.bloc(x, 11.61, -1 + s * 8.44, 7.02, 5.87, 0.5, ciel, 0.22)
      bloc(x, 11.63, -1 + s * 8.8, 0.57, 6.32, 0.37, blanc, 0.11)
      bloc(x, 10.12, -1 + s * 8.82, 7.14, 0.41, 0.42, creme, 0.11)
    }
    bloc(s * 12.01, 11.36, -0.9, 0.63, 7.02, 9.6, bleu, 0.3)
    fenetres.bloc(s * 12.39, 11.36, -0.9, 0.45, 5.89, 8.36, ciel, 0.13)
    bloc(s * 12.64, 11.36, -0.9, 0.36, 6.67, 0.67, blanc, 0.16)
  }
  cyl(0, 21.1, -1, 0.89, 28.7, rouge, 'x')
  cyl(7.5, 21, -4, 1.96, 9, teal, 'y')
  cyl(7.5, 25.64, -4, 2.53, 1.9, bleu, 'y')
  // petite ancre au fronton
  bloc(0, 5.03, 7.35, 6.7, 4.8, 1.04, bleu, 0.67)
  pose(new T.TorusGeometry(0.64, 0.21, 6, 12), 0, 6.21, 8.11, blanc)
  trait(
    [
      [0, 5.74, 8.14],
      [0, 3.54, 8.14],
    ],
    0.21,
    blanc,
  )
  trait(
    [
      [-1.42, 4.48, 8.14],
      [0, 3.75, 8.14],
      [1.42, 4.48, 8.14],
    ],
    0.21,
    blanc,
  )
  for (const x of [-14.45, 14.45]) {
    oeuf(x, 4.62, -3, 3.8, 3.61, 4.3, 0x458941)
    oeuf(x + 2, 4.83, 1.6, 2.63, 2.72, 3.12, 0x7ec347)
    oeuf(x - 2, 4.48, 2.48, 2.96, 2.36, 3.22, 0x9cbe3a)
  }
  guichet.add(groupe(), fenetres.groupe())
  enScene(scene, 'poste', guichet, 1, 0, -38.5)
  const vantaux: T.Group[] = [],
    roues: T.Group[] = [],
    feux: { vert: boolean; verre: T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>; l: T.Sprite; c: number }[] = []
  for (const s of [-1, 1]) {
    const z = s * 20.17
    bloc(0, -2.8, z + s * 3, 11.3, 12.74, 6.8, gris, 0.52)
    bloc(0, 3.63, z + s * 3, 12.7, 1.94, 7.67, creme, 0.4)
    for (const x of [-4, 4]) bloc(x, 2.75, z + s * 0.03, 1.51, 7.4, 1.24, bleu, 0.19)
    cyl(0, 1, z, 1.56, 13.8, bleu, 'y')
    cyl(0, 7.98, z, 1.92, 1.4, or, 'y')
    cyl(0, 9.65, z, 1.21, 2.44, teal, 'y')
    cyl(0, 11.2, z, 1.06, 1.43, or, 'y')
    for (let i = 0; i < 4; i++) bloc(2.84, 4.84 + i * 0.833, z + s * 3.86, 3.47, 0.73, 3.43, i % 2 ? bleu : teal, 0.21)
    for (let i = 0; i < 5; i++) {
      cyl(4.1, 5.7 + i * 1.72, z + s * 4.1, 0.69, 1.78, i % 2 ? creme : rouge, 'y')
    }
    bloc(4.1, 16.83, z + s * 4.1, 4.24, 6.98, 2.2, bleu, 0.79)
    bloc(4.1, 20.54, z + s * 4.1, 4.96, 0.79, 3.72, teal, 0.46)
    for (const [hi, c] of [
      [15.48, 0x5cf886],
      [18.24, 0xff4333],
    ]) {
      cyl(4.1, hi, z + s * 4.1 + 1.22, 1.42, 0.84, 0x0b2538, 'z')
      const verre = new T.Mesh(new T.SphereGeometry(1.11, 12, 10), new T.MeshBasicMaterial({ color: c }))
      verre.name = hi < 17 ? 'feu vert' : 'feu rouge'
      verre.position.set(4.1, hi, z + s * 4.1 + 1.79)
      const l = halo(10, c)
      l.position.copy(verre.position)
      l.position.z += 0.47
      scene.add(l, verre)
      feux.push({ vert: hi < 17, verre, l, c })
    }
    enScene(scene, 'culée' + s, groupe(), 0, 0, 0)
    pose(new T.TorusGeometry(3.12, 0.54, 8, 22).rotateX(pi / 2), 0, 0, 0, rouge)
    for (let i = 0; i < 3; i++)
      pose(new T.CylinderGeometry(0.25, 0.25, 6.05, 8).rotateZ(pi / 2).rotateY((i * pi) / 3), 0, 0, 0, rouge)
    cyl(2.9, 0.92, 0, 0.4, 1.52, or, 'y')
    roues.push(enScene(scene, 'volant' + s, groupe(), 0, 10.95, z))
    for (let i = 0; i < 7; i++) bloc(0, -1.92, (i + 0.5) * 2.89, 2.42, 10.2, 2.78, i % 2 ? menthe : teal, 0.23)
    for (const x of [-1.22, 1.22]) {
      for (let i = 0; i < 5; i++) bloc(x, -1.8, 0.48 + i * 4.8, 0.52, 10.3, 1.07, bleu, 0.14)
      for (let i = 0; i < 2; i++)
        pose(new T.BoxGeometry(0.47, 0.86, 11.91).rotateX((i ? 1 : -1) * 0.605), x, -1.61, 5.1 + i * 9.67, bleu)
    }
    bloc(0, 3.7, 10.08, 3.35, 1.96, 20.31, bleu, 0.29)
    bloc(0, 4.74, 10.08, 3.82, 0.71, 20.4, ocre, 0.16)
    for (let i = 0; i < 6; i++) bloc(0, 3.56, 1.72 + i * 3.33, 3.44, 1.39, 3.33, i % 2 ? blanc : rouge, 0.13)
    for (const zz of [2.28, 7.51, 12.88, 18.13]) {
      cyl(0.32, 7.12, zz, 0.42, 4.93, bleu, 'y')
      cyl(0.32, 9.98, zz, 0.59, 0.79, or, 'y')
    }
    cyl(0.32, 9.32, 10.2, 0.43, 18.25, teal, 'z')
    cyl(0.32, 7.3, 10.2, 0.27, 18.25, bleu, 'z')
    const vantail = enScene(scene, 'vantail' + s, groupe(), 0, 0, z)
    // Laisser un joint entre les deux battants, y compris au niveau des coiffes.
    vantail.scale.z = -s * 0.988
    vantaux.push(vantail)
  }
  function animer(secondes: number) {
    const t = secondes % 5.7
    const a = lisse((t - 0.35) / 1.52) * (1 - lisse((t - 3.57) / 1.62))
    let i = 0
    for (const s of [-1, 1]) {
      vantaux[i].rotation.y = s * (0.084 + 1.423 * a)
      roues[i].rotation.y = -s * (6.4 * a)
      i++
    }
    for (const { vert, verre, c, l } of feux) {
      const vif = (t > 1.92 && t < 3.285) === vert
      verre.material.color.setHex(vif ? c : vert ? 0x2f535b : 0x5f3945)
      l.visible = vif
    }
  }
  return { objet: scene, animer }
}
