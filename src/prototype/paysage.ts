import * as THREE from 'three'
import { gare } from './jouets'
import { monde, surTrajet, type Rail } from './reseau'

function prairie() {
  // Un tapis dessiné à la volée, sans image distante ni maillage de grille.
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#b2e190'
  ctx.fillRect(0, 0, c.width, c.height)
  // Reproduire les halos sur les bords opposés pour raccorder le motif du tapis.
  const hasard = () => THREE.MathUtils.seededRandom()
  THREE.MathUtils.seededRandom(7)
  for (let i = 0; i < 120; i++) {
    const cx = hasard() * c.width,
      cy = hasard() * c.height
    for (const x of [cx - c.width, cx, cx + c.width])
      for (const y of [cy - c.height, cy, cy + c.height]) {
        if (x < -220 || x > c.width + 220 || y < -220 || y > c.height + 220) continue
        const halo = ctx.createRadialGradient(x, y, 0, x, y, 220)
        halo.addColorStop(0, i % 2 ? '#f5f58455' : '#2ea56b34')
        halo.addColorStop(1, '#aabbcc00')
        ctx.fillStyle = halo
        ctx.fillRect(x - 220, y - 220, 440, 440)
      }
  }
  for (let x = 32; x < c.width; x += 64)
    for (let y = 32; y < c.height; y += 64) {
      ctx.fillStyle = '#fffee597'
      ctx.beginPath()
      ctx.arc(x, y, 2.1, 0, Math.PI * 2)
      ctx.fill()
    }
  for (let i = 0; i < 380; i++) {
    const x = hasard() * 2028 + 10,
      y = hasard() * 2028 + 15
    ctx.strokeStyle = i % 3 ? '#549e4f65' : '#faffe688'
    ctx.lineCap = 'round'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - 3, y - 6)
    ctx.moveTo(x + 4, y)
    ctx.lineTo(x + 7, y - 8)
    ctx.stroke()
    if (i % 7 === 0) {
      ctx.fillStyle = i % 2 ? '#fffbd9' : '#ffb83b'
      ctx.beginPath()
      ctx.arc(x + 5, y - 10, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const motif = new THREE.CanvasTexture(c)
  motif.colorSpace = THREE.SRGBColorSpace
  motif.wrapS = motif.wrapT = THREE.RepeatWrapping
  motif.repeat.set(40, 40)
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(40960, 40960),
    new THREE.MeshLambertMaterial({ map: motif }),
  )
  sol.rotation.x = -Math.PI / 2
  sol.position.y = -0.25
  sol.receiveShadow = true
  return sol
}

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
  element(g, tronc, 0x985938, 0, 11, 0)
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
  const s = new THREE.Shape()
  s.moveTo(-58, -5)
    .bezierCurveTo(-55, 39, -15, 22, 4, 36)
    .bezierCurveTo(41, 58, 76, 15, 52, -17)
    .bezierCurveTo(24, -46, -6, -22, -18, -29)
    .bezierCurveTo(-39, -38, -61, -19, -58, -5)
  const geo = new THREE.ShapeGeometry(s, 32).rotateX(-Math.PI / 2)
  for (const [j, couleur] of [0xe6df92, 0x8cdfd0, 0x52cbe0].entries()) {
    const m = element(g, geo, couleur, 0, 0.12 + j * 0.22, 0, 1.08 - j * 0.07)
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
    element(g, boule, 0xb5f7ea, x, 0.9, z, 8, 0.35, 1.3)
  for (const [x, z, r] of [
    [-46, 16, 6],
    [-39, 21, 4],
    [44, -27, 5],
    [51, -23, 3],
  ])
    element(g, boule, 0xa0ae92, x, 1, z, r, r * 0.7, r)
  return g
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

// Les décors s'écartent des voies ; ils ne font pas partie de l'inventaire.
export function paysage(scene: THREE.Scene) {
  scene.add(prairie())
  const objets: { objet: THREE.Group; rayon: number }[] = []
  const arbres = [arbre(0), arbre(1), arbre(2)],
    bouquet = fleurs()
  function poser(objet: THREE.Group, x: number, z: number, taille: number, rayon: number) {
    objet.position.set(x, 0, z)
    objet.scale.setScalar(taille)
    objet.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.geometry.isShapeGeometry) o.receiveShadow = o.castShadow = true
    })
    scene.add(objet)
    objets.push({ objet, rayon: rayon * taille })
  }
  const station = gare(),
    etang = lac()
  poser(station, -62, 5, 1.04, 49)
  poser(etang, 84, 6, 0.97, 57)
  for (const [x, z, s, t] of [
    [-145, -25, 0.89, 0],
    [-124, -11, 0.6, 1],
    [-151, 13, 0.6, 0],
    [-14, -21, 0.6, 2],
    [137, -36, 0.74, 0],
    [159, -13, 0.53, 0],
    [25, 32, 0.56, 1],
    [-241, -122, 1.05, 0],
    [-210, -149, 0.77, 0],
    [-258, -88, 0.73, 1],
    [202, -146, 1.05, 0],
    [230, -112, 0.71, 0],
    [176, -134, 0.83, 1],
    [-196, 139, 0.88, 1],
    [-238, 123, 1.05, 0],
    [-215, 153, 0.64, 0],
    [227, 103, 0.89, 0],
    [259, 121, 0.65, 1],
    [211, 140, 0.62, 0],
    [-340, 0, 1, 1],
    [-336, 35, 0.76, 0],
    [340, -10, 1.1, 0],
    [380, -31, 0.84, 2],
    [339, 24, 0.7, 0],
    [-93, -240, 0.85, 0],
    [-60, -232, 0.8, 1],
    [12, 225, 0.97, 0],
    [-25, 240, 0.64, 1],
  ])
    poser(arbres[t].clone(), x, z, s, 21)
  for (const [x, z] of [
    [-26, 32],
    [130, 42],
    [-168, -5],
    [-93, 40],
    [-245, 60],
    [239, -78],
    [-160, 157],
    [118, -187],
    [164, 146],
    [-173, -124],
    [267, 34],
    [-50, -164],
    [54, 158],
  ])
    poser(bouquet.clone(), x, z, 0.8, 13)
  return (rails: Rail[]) => {
    const points = rails.flatMap((r) =>
      r.piece.trajets.flatMap((t) => {
        const n = Math.max(10, Math.ceil(t.longueur / 20))
        return Array.from({ length: n + 1 }, (_, i) => monde(r, surTrajet(t, i / n)))
      }),
    )
    // Décaler les deux repères dans les boucles si un croisement occupe le centre.
    const croisement = rails.some((r) => r.piece.famille === 'croisement' && Math.hypot(r.x, r.y) < 80)
    station.position.x = croisement ? -200 : -62
    etang.position.x = croisement ? 200 : 84
    for (const { objet, rayon } of objets) {
      const { x, z } = objet.position
      objet.visible = !points.some((p) => Math.hypot(p.x - x, p.y + z) < rayon + 21)
      if (croisement && objet !== station && objet !== etang && Math.hypot(Math.abs(x) - 200, z) < rayon + 52)
        objet.visible = false
    }
  }
}
