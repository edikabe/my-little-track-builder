import * as THREE from 'three'
import { formeEtang } from './vie-etang.ts'
import { enneigement } from './neige.ts'

const boule = new THREE.IcosahedronGeometry(1, 1)
const tronc = new THREE.CylinderGeometry(3, 4, 22, 10)
const sapin = new THREE.CylinderGeometry(0.13, 1, 1, 12)
const materiaux = new Map<number, THREE.MeshLambertMaterial>()
function element(
  g: THREE.Group,
  geo: THREE.BufferGeometry,
  color: number,
  x: number,
  y: number,
  z: number,
  w = 1,
  h = w,
  d = w,
) {
  if (!materiaux.has(color)) materiaux.set(color, new THREE.MeshLambertMaterial({ color }))
  const m = new THREE.Mesh(geo, materiaux.get(color))
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}
function arbre(type: number) {
  const g = new THREE.Group()
  element(g, tronc, 0x985938, 0, 11, 0).userData.abrite = true
  if (type === 0) {
    element(g, sapin, 0x1c8863, 0, 27, 0, 20, 33)
    element(g, sapin, 0x2cab6a, 0, 40, 0, 17, 30)
    element(g, sapin, 0x55c971, 0, 52, 0, 13, 26)
  } else {
    const c = type === 1 ? [0x73bc4d, 0x99ce4e, 0x6bb248] : [0xf09a32, 0xffc53a, 0xf5a622]
    element(g, boule, c[0], 0, 34, 0, 19, 23, 19)
    element(g, boule, c[1], -5, 43, 1, 15, 19, 14)
    element(g, boule, c[2], 11, 31, 3, 11, 13, 13)
  }
  element(g, boule, 0x58ab55, -7, 4, 2, 9, 6, 9)
  element(g, boule, 0x94cb4b, 5, 3, 6, 7, 5, 7)
  return g
}
function lac() {
  const g = new THREE.Group()
  const geo = formeEtang()
  for (const [j, couleur] of [0xe6df92, 0x8cdfd0, 0x52cbe0].entries()) {
    const m = element(g, geo, couleur, 0, 0.12 + j * 0.22, 0, 1.08 - j * 0.07)
    m.userData.abrite = true
    m.castShadow = false
  }
  for (const [x, z, r] of [
    [-32, -9, 6],
    [-20, -13, 4],
    [32, 5, 5],
    [38, 12, 3],
  ]) {
    element(g, boule, 0x42ae67, x, 1, z, r, 0.9, r)
    if (r > 4) element(g, boule, 0xffecdf, x, 2.7, z, 2.8, 1.9, 2.8)
  }
  for (const [x, z] of [
    [10, -15],
    [0, -9],
    [-22, 16],
  ])
    element(g, boule, 0xb5f7ea, x, 0.9, z, 8, 0.35, 1.3).userData.abrite = true
  for (const [x, z, r] of [
    [-46, 16, 6],
    [-39, 21, 4],
    [44, -27, 5],
    [51, -23, 3],
  ])
    element(g, boule, 0xa0ae92, x, 1, z, r, r * 0.7, r)
  g.name = 'étang'
  return { etang: g, geo }
}
function fleurs() {
  const g = new THREE.Group()
  for (const [x, z] of [
    [0, 0],
    [7, 4],
    [11, -4],
  ]) {
    element(g, boule, 0x5ca44c, x, 2, z, 2, 3, 2)
    element(g, boule, 0xfffdf0, x, 5, z, 3.8, 1.7, 3.8)
    element(g, boule, 0xffb016, x, 6.6, z, 1.9, 1, 1.9)
  }
  return g
}

export function vegetation() {
  const modeles = { sapin: arbre(0), feuillu: arbre(1), erable: arbre(2), fleurs: fleurs() }
  const { etang, geo } = lac()
  const enneiger = enneigement(...Object.values(modeles), etang)
  return { modeles, etang, geo, enneiger }
}
