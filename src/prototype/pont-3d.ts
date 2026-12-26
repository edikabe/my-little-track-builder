import * as THREE from 'three'
import { profil } from './gamme.ts'
import { sousArche, profilDesRampes, type Pont } from './pont.ts'

type XY = [number, number]
type XYZ = [number, number, number]

// Une seule peau fermée : les flancs descendent au sol de part et d'autre
// de la voûte. Ni volume rapporté ni cloison entre les rampes et les appuis.
export function blocPont(pont: Pont, contour: XY[]) {
  const { emprise, plat, ouverture } = pont
  const { hauteur: h, rainures: g } = profil
  const bord = profil.largeur / 2
  const interieur = (g.entraxe - g.largeurOuverture) / 2
  const exterieur = interieur + g.largeurOuverture
  const fond = h - g.profondeur
  const bois: number[] = [],
    ombre: number[] = []
  function face(points: XY[], placer: (a: number, b: number) => XYZ, inverse = false, couleur = ombre) {
    const triangles = THREE.ShapeUtils.triangulateShape(
      points.map(([a, b]) => new THREE.Vector2(a, b)),
      [],
    )
    for (const [a, b, c] of triangles) {
      for (const i of inverse ? [a, c, b] : [a, b, c]) couleur.push(...placer(...points[i]))
    }
  }
  function bande(a: XYZ[], b: XYZ[], couleur = ombre) {
    for (let i = 1; i < a.length; i++)
      couleur.push(...a[i - 1], ...b[i - 1], ...b[i], ...a[i - 1], ...b[i], ...a[i])
  }

  // La section rainurée suit la trajectoire, jusqu'au chanfrein des deux bords.
  const pente = profilDesRampes(pont)
  const dessus = [{ y: 0, z: 0 }, ...pente, { y: emprise, z: 0 }]
  const ligne = (x: number, z: number, points = dessus): XYZ[] => points.map((p) => [x, p.y, p.z + z])
  bande(ligne(-interieur, h, pente), ligne(interieur, h, pente), bois)
  const profilBord: XY[] = [
    [interieur, h],
    [interieur, fond],
    [exterieur, fond],
    [exterieur, h],
    [bord - 0.6, h],
    [bord, h - 0.6],
  ]
  const voute: XY[] = Array.from({ length: 41 }, (_, i) => {
    const offset = (-Math.cos((i * Math.PI) / 40) * ouverture) / 2
    return [emprise / 2 + offset, sousArche(offset)]
  })
  const dessous: XY[] = [[plat, 0], [voute[0][0], 0], ...voute, [voute.at(-1)![0], 0], [emprise - plat, 0]]
  const base = (x: number): XYZ[] => dessous.map(([y, z]) => [x, y, z])
  bande(base(bord), base(-bord))
  const flanc: XY[] = dessus.map(({ y, z }) => [y, z + h - 0.6])
  flanc.push([emprise, 0], ...dessous.slice().reverse(), [0, 0])
  for (const s of [-1, 1]) {
    face(flanc, (y, z) => [s * bord, y, z], s < 0, bois)
    const bordure = profilBord.map(([x, z]) => ligne(s * x, z))
    for (let i = 1; i < bordure.length; i++) {
      const a = bordure[i - 1],
        b = bordure[i]
      bande(s > 0 ? a : b, s > 0 ? b : a, i === 2 ? ombre : bois)
    }
  }

  // Reprendre les contours exacts des tenons et encoches du catalogue.
  for (const y of [0, emprise]) {
    const raccord = contour.filter(([x, t]) => Math.abs(x) < interieur && Math.abs(t - y) < plat)
    const col = Math.abs(raccord[0][0])
    bande(
      raccord.map(([x, t]) => [x, t, h]),
      raccord.map(([x, t]) => [x, t, 0]),
    )
    for (const s of [-1, 1]) {
      const bout: XY[] = [[col, h], ...profilBord, [bord, 0], [col, 0]]
      face(bout, (x, z) => [s * x, y, z], s < 0 !== y > 0)
    }
    if (y > 0) raccord.reverse()
    const fin = y === 0 ? plat : emprise - plat
    function platDuBout(r: number, z: number) {
      const forme: XY[] = [[-r, y], ...raccord, [r, y], [r, fin], [-r, fin]]
      face(forme, (x, t) => [x, t, z], z === 0, z === 0 ? ombre : bois)
    }
    platDuBout(interieur, h)
    platDuBout(bord, 0)
  }
  const geo = new THREE.BufferGeometry()
  const sommets = [...bois, ...ombre]
  const uv = []
  for (let i = 0; i < sommets.length; i += 3) uv.push(sommets[i] + sommets[i + 2], sommets[i + 1])
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sommets, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.addGroup(0, bois.length / 3, 0)
  geo.addGroup(bois.length / 3, ombre.length / 3, 1)
  geo.computeVertexNormals()
  return geo.rotateX(-Math.PI / 2)
}
