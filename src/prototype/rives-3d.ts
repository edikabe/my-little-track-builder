import { BoxGeometry, Group, IcosahedronGeometry, Mesh, type MeshLambertMaterial, SphereGeometry, TorusGeometry } from 'three'
import { halo } from './eclairage.ts'
import { atelier } from './jouets.ts'

// Le tablier se soulève de quatre unités seulement. Les petites lattes
// et la main courante suivent le même cintre.
export function passerelle(ville: boolean, verre: MeshLambertMaterial) {
  const { pose, cyl, groupe } = atelier()
  const lanternes = atelier(verre)
  const lueurs = new Group()
  const bois = ville ? 0x167378 : 0xb64c2e
  const bord = ville ? 0x18485b : 0x813828
  const or = 0xffbd3c
  const hauteur = (x: number) => 4.65 - 4.1 * (x / 28) ** 2
  for (let i = 0; i < 14; i++) {
    const x = 4 * i - 26
    const a = Math.atan((hauteur(x + 2) - hauteur(x - 2)) / 4)
    function latte(y: number, z: number, l: number, h: number, p: number, teinte: number) {
      pose(new BoxGeometry(l / Math.cos(a), h, p).rotateZ(a), x, hauteur(x) + y, z, teinte)
    }
    latte(0, 0, 3.92, 1.6, 14, i % 2 ? 0xf6be74 : 0xffd692)
    for (const s of [-1, 1]) {
      latte(-1, 6.7 * s, 4.4, 2.4, 1.7, bord)
      latte(0.7, 6.7 * s, 4.2, 1.3, 1.8, bois)
      latte(7.7, 6.7 * s, 4.4, 1.25, 1.55, bois)
      latte(4.5, 6.7 * s, 4.2, 0.6, 0.8, bord)
      cyl(x, hauteur(x) + 4, 6.7 * s, 0.42, 7.7, bois, 'y')
    }
  }
  for (const x of [-27.5, -12, 12, 27.5]) for (const s of [-1, 1]) {
    const y = hauteur(x)
    cyl(x, y + 3.8, 6.7 * s, 1.1, 11, bord, 'y')
    cyl(x, y + 8.7, 6.7 * s, 1.3, 0.85, or, 'y')
    if (Math.abs(x) === 12) {
      lanternes.cyl(x, y + 11, 6.7 * s, 1.65, 3.4, 0xffedb2, 'y', 1.36)
      cyl(x, y + 13.3, 6.7 * s, 0.4, 1.5, bord, 'y', 2.2)
      const reflet = halo(17, 0xffc548)
      reflet.position.set(x, y + 11, s * 6.7)
      lueurs.add(reflet)
    } else pose(new SphereGeometry(1.25, 10, 6), x, y + 10, s * 6.7, or)
  }
  const pont = groupe().add(lanternes.groupe(), lueurs)
  pont.name = 'passerelle'
  lueurs.visible = false
  return { pont: ombres(pont), lueurs }
}

function ombres(g: Group) {
  g.traverse((o) => {
    if (o instanceof Mesh) o.receiveShadow = o.castShadow = true
  })
  return g
}

// Amarrée le long d’un quai : une timonerie, des hublots et des défenses.
export function peniche(verre: MeshLambertMaterial) {
  const { bloc, cyl, pose, groupe } = atelier()
  const vitres = atelier(verre)
  const coque = 0x184363, creme = 0xfff0cc, rouge = 0xe94a39
  bloc(0, 0.6, 0, 40, 4.8, 13, coque, 2.4)
  bloc(0, 2.65, 0, 39.5, 1, 13.2, rouge)
  bloc(0, 3.2, 0, 39, 0.75, 12.5, 0xe7a85e)
  bloc(2.5, 5.2, 0, 18, 4.6, 10.6, creme, 1)
  bloc(2.5, 7.6, 0, 19, 1.4, 11.6, 0x299e98)
  bloc(-10.5, 6, 0, 8, 6, 10.2, creme, 1)
  vitres.bloc(-10.5, 8.3, 0, 7.8, 3, 10.4, 0x75c7e4)
  bloc(-10.5, 10.2, 0, 9.5, 1.4, 11.5, rouge)
  cyl(-4, 9, 0, 1.2, 4, coque, 'y')
  cyl(-4, 11, 0, 1.45, 1, rouge, 'y')
  for (const s of [-1, 1]) {
    for (const x of [-3, 2.5, 8]) {
      cyl(x, 5.4, s * 5.35, 1.4, 0.3, 0xffae21, 'z')
      vitres.cyl(x, 5.4, s * 5.55, 1.02, 0.3, coque, 'z')
    }
    for (const x of [-14, 14])
      pose(new TorusGeometry(1.5, 0.6, 6, 12), x, 2.35, s * 6.7, 0x25354b)
  }
  const bateau = groupe().add(vitres.groupe())
  bateau.name = 'péniche'
  return ombres(bateau)
}

// Une seule géométrie par motif, quel que soit le nombre de méandres.
export function motifs() {
  const { bloc, pose, cyl, groupe } = atelier()
  for (const s of [-1, 0, 1]) {
    const hauteur = s === 0 ? 9 : 6
    const z = s === 1 ? 1 : 0
    cyl(s * 2, hauteur / 2 - 1, z, 0.32, hauteur + 2, 0x628637, 'y')
    cyl(s * 2, hauteur, z, 0.72, 3.5, 0x984f2b, 'y')
    for (const k of [-1, 1])
      pose(new IcosahedronGeometry(1, 1).scale(0.7, 3.8, 0.7).rotateZ(k * 0.48),
        s * 2 - k * 1.25, 1, z + k * 0.68, k > 0 ? 0xa5cc41 : 0x54a543)
  }
  const roseaux = groupe()
  for (const [x, z, r, teinte] of [[-3, 0, 4, 0x83989d], [2, -2, 5, 0x667888], [4, 2, 3, 0xb2b9ae]])
    pose(new IcosahedronGeometry(1, 0).scale(r, r * 1.25, r).rotateY(x), x, 0, z, teinte)
  const galets = groupe()
  for (const [x, z, r] of [[-2, -1, 2.7], [1, 0, 2], [4, -1, 1.3], [6.8, -0.5, 0.85]])
    pose(new IcosahedronGeometry(1, 1).scale(r, r * 0.52, r), x, 0, z, 0xe7ffff)
  const mousse = groupe()
  for (const [x, z, r] of [[-3, 0, 3.5], [2, -2, 2.4], [3, 2.5, 3]]) {
    cyl(x, 0.22, z, r, 0.55, 0x3baa74, 'y')
    if (x < 0) {
      for (const s of [-1, 1])
        pose(new SphereGeometry(1.27, 8, 6), x + 0.9 * s, 1, z, 0xff8dad)
      pose(new SphereGeometry(1.15, 8, 6), x, 1.5, z, 0xfff0cc)
    }
  }
  const nenuphars = groupe()
  bloc(0, 0.55, 0, 4, 1.8, 3.6, 0x365268)
  cyl(0, 2.1, 0, 1.15, 2, 0x214061, 'y')
  cyl(0, 3.2, 0, 1.9, 0.9, 0xffba39, 'y')
  const borne = groupe()
  const bouee = new TorusGeometry(2.4, 0.84, 7, 24)
  pose(bouee, 0, -2.35, 0, 0xf15a39)
  for (let i = 0; i < 4; i++)
    pose(new TorusGeometry(2.4, 0.92, 7, 6, 0.46).rotateZ(i * Math.PI / 2 - 0.23), 0, -2.35, 0, 0xfffadd)
  return { roseaux, galets, mousse, nenuphars, borne, bouee: groupe() }
}
