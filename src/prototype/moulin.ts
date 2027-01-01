import { ExtrudeGeometry, type MeshLambertMaterial, Shape, SphereGeometry, TorusGeometry } from 'three'
import { surface } from './berges-3d.ts'
import { atelier } from './jouets.ts'

// Le moulin regarde la rivière. La roue est centrée au-dessus du courant,
// en avant de la façade : seule la traverse fixe la rattache à la maison.
export function moulin(verre: MeshLambertMaterial) {
  const { bloc, pose, cyl, groupe } = atelier()
  const fenetres = atelier(verre)
  const creme = 0xffe6ad, bois = 0x7d432d, miel = 0xe9933e, toit = 0xc33834
  const ardoise = 0x394857, vert = 0x137f79, vitre = 0x82d5e5
  bloc(0, -0.6, -2, 46, 11, 33, 0x92725e, 1.8)
  bloc(0, 17.8, -2, 42, 28, 29, creme, 1.4)
  const pignon = new Shape().moveTo(-21, 31).lineTo(0, 46).lineTo(21, 31).closePath()
  pose(new ExtrudeGeometry(pignon, { depth: 29, bevelEnabled: false }), 0, 0, -16.5, creme)
  for (const s of [-1, 1]) {
    bloc(20 * s, 17, -2, 2.4, 28, 30, bois)
    for (const z of [-14, -4, 6])
      bloc(22.8 * s, 2.6, z, 1, 3.1, 8.5, 0xbd9577, 0.5)
    for (const x of [13, 19])
      bloc(x * s, 0.6, 14.3, 5.5, 3.5, 1.2, 0xb1896a)
    // Une jardinière de chaque côté de la roue.
    bloc(17 * s, 8, 14.8, 7.8, 3.1, 4.5, 0xb65129)
    bloc(17 * s, 10, 14.8, 7.5, 2.4, 4.1, 0x639f3e, 1.2)
    for (let i = -1; i < 2; i++)
      pose(new SphereGeometry(1.33, 8, 5), 17 * s + 2.5 * i, 11.6 - Math.abs(i), 15.6, i ? 0xf45c77 : 0xffc72b)
    bloc(11.6 * s, 39.5, -2, 30, 5, 37, toit, 1.4, -0.57 * s)
    for (let z = -18; z < 17; z += 5)
      bloc(11.6 * s, 40.3, z, 29, 4.2, 1.3, 0xef6041, 0.6, -0.57 * s)
    // Volets sur les deux pignons, colombages sur les côtés.
    for (const x of [-12, 12]) {
      const z = -2 + 14.8 * s
      bloc(x, 24.7, z, 9.2, 10.1, 1.2, bois)
      fenetres.bloc(x, 24.7, z + s, 7.3, 8.5, 1.1, vitre)
      bloc(x, 24.7, z + 1.6 * s, 1, 8.5, 0.6, creme)
      for (const cote of [-1, 1]) bloc(x + cote * 6.1, 24.7, z, 3.2, 9.4, 1.8, vert)
    }
    for (const z of [-8, 4]) {
      bloc(21 * s, 12, z, 2, 10, 9, bois)
      fenetres.bloc(22 * s, 12, z, 1, 8, 7, vitre)
      bloc(22.7 * s, 12, z, 0.7, 8, 1, creme)
      for (const k of [-1, 1]) bloc(21 * s, 25, z + 3 * k, 1.7, 10, 1.8, bois)
    }
    bloc(11.8 * s, 11.5, 12.7, 19, 2.4, 2.5, bois, 0.6, s * 0.63)
    cyl(0, 36, -2 + s * 14.6, 4, 1.8, bois, 'z')
    fenetres.cyl(0, 36, -2 + s * 15.6, 2.7, 0.9, vitre, 'z')
  }
  for (const y of [19, 30]) bloc(0, y, -2, 43, 2.2, 30.3, bois)
  cyl(0, 47.7, -2, 2.25, 38, 0xea5735, 'z')
  bloc(-12, 42, -10, 6.5, 16, 7, 0xb45435)
  bloc(-12, 50.8, -10, 8, 3, 8.5, ardoise, 1)
  bloc(0, 9.3, -17.5, 10, 18.5, 2.7, vert)
  cyl(3, 9, -19, 0.9, 1, miel, 'z')
  const axe = surface + 13.5
  cyl(0, axe, 21, 2.1, 19, ardoise, 'z')
  const objet = groupe().add(fenetres.groupe())
  objet.name = 'moulin'

  // Les deux jantes, les rayons et les douze aubes tournent d’un seul bloc.
  for (const z of [20.5, 27.5]) {
    pose(new TorusGeometry(12, 1.4, 7, 36), 0, axe, z, bois)
    pose(new TorusGeometry(11, 0.6, 6, 36), 0, axe, z, miel)
    for (let i = 0; i < 4; i++) bloc(0, axe, z, 24, 1.9, 1.8, 0xc36b30, 0.55, i * Math.PI / 4)
    cyl(0, axe, z, 3.6, 3.1, miel, 'z')
  }
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    bloc(13.4 * Math.cos(a), axe + 13.4 * Math.sin(a), 24, 3.8, 1.6, 8.8, miel, 0.45, a)
  }
  cyl(0, axe, 29.5, 2.8, 1.8, toit, 'z')
  cyl(0, axe, 30.5, 1.1, 0.7, 0xffcc48, 'z')
  const roue = groupe(0, axe)
  roue.name = 'roue à aubes'
  // Un peu d’écume en aval, au ras de la surface.
  for (const [x, z, r] of [[4, 21, 1.8], [5, 25, 2.4], [8, 27, 1.4], [10, 22, 1.2]])
    pose(new SphereGeometry(r, 8, 5).scale(1.45, 0.8, 1), x, 0, z, 0xe3ffff)
  const remous = groupe()
  objet.add(roue, remous)
  function animer(t: number) {
    roue.rotation.z = t * 0.68
    remous.position.y = surface + 0.52 * Math.cos(12 * roue.rotation.z)
  }
  return { objet, animer }
}
