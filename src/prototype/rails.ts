import * as THREE from 'three'
import { difference, union, setPrecision } from 'polyclip-ts'
import { accoles, bouts, direction, memePoint, monde, pieces, profil, rad, surTrajet } from './reseau'
import type { Piece, Point, Pose, Rail, Reseau, Trajet } from './reseau'
import catalogue from '../../docs/catalogue/pieces.json'

type XY = [number, number]
type Contour = XY[][][]
const tenon = catalogue.profils.P40.tenonIntegre
const encoche = catalogue.profils.P40.encoche
const largeur = profil.largeur
const g = profil.rainures
setPrecision(0.00001)

function point(p: Pose, cote: number, avance = 0): XY {
  const d = direction(p.cap)
  return [p.x + d.y * cote + d.x * avance, p.y - d.x * cote + d.y * avance]
}
function bande(t: Trajet, centre: number, demi: number, marge = 0): XY[][] {
  const n = t.angle ? 24 : 1
  const bord = (x: number) =>
    Array.from({ length: n + 1 }, (_, i) =>
      point(i === n ? t.vers : surTrajet(t, i / n), x, i === 0 ? -marge : i === n ? marge : 0),
    )
  return [[...bord(centre - demi), ...bord(centre + demi).reverse()]]
}
function embout(p: Pose, male: boolean) {
  const r = (male ? tenon.diametre : encoche.diametre) / 2
  const x = (male ? tenon.largeurCol : encoche.passageEtroit) / 2
  const y = male ? tenon.avanceCentre : -encoche.reculCentre
  const disque = Array.from({ length: 32 }, (_, i) =>
    point(p, r * Math.cos((i * Math.PI) / 16), y + r * Math.sin((i * Math.PI) / 16)),
  )
  const pied = male ? -1 : 1
  return union([disque], [[point(p, -x, pied), point(p, x, pied), point(p, x, y), point(p, -x, y)]])
}
function dessiner(piece: Piece) {
  // Réunir les branches avant de creuser les deux rainures : pas de sol plein aux croisements.
  const bandes = piece.trajets.map((t) => bande(t, 0, largeur / 2))
  let empreinte = union(bandes[0], ...bandes.slice(1))
  if (piece.id === 'AIG-2-108') {
    // La bande droite dépasse légèrement la face oblique. Dégager son coin
    // pour que le rail qui prolonge G puisse s’emboîter, même en courbe.
    const sortie = piece.ports.find((p) => p.nom === 'G')!
    const bord = largeur / 2
    empreinte = difference(empreinte, [
      [point(sortie, 0), point(sortie, bord), point(sortie, bord + 0.5, 8), point(sortie, 0, 8)],
    ])
  }
  let corps = empreinte
  for (const p of piece.ports) corps = (p.tenon ? union : difference)(corps, embout(p, p.tenon))
  const sillons = piece.trajets.flatMap((t) =>
    [-1, 1].map((s) => bande(t, (s * g.entraxe) / 2, g.largeurOuverture / 2, 0.1)),
  )
  return { empreinte, corps, dessus: difference(corps, ...sillons) }
}
const plans = new Map(pieces.map((p) => [p, dessiner(p)]))

// Une empreinte exclut les tenons : ils se glissent dans le rail voisin.
type Triangle = Point[]
function decouper(rail: Rail) {
  const triangles: Triangle[] = []
  const points: Point[] = []
  for (const [contour] of plans.get(rail.piece)!.empreinte) {
    const bord = contour.slice(0, -1).map(([x, y]) => {
      const p = monde(rail, { x, y, cap: 0 })
      return new THREE.Vector2(p.x, p.y)
    })
    points.push(...bord)
    for (const face of THREE.ShapeUtils.triangulateShape(bord, [])) {
      triangles.push(face.map((i) => bord[i]))
    }
  }
  return { points, triangles }
}
const cache = new WeakMap<Rail, ReturnType<typeof decouper>>()
function surface(r: Rail) {
  if (!cache.has(r)) cache.set(r, decouper(r))
  return cache.get(r)!
}
export function sommets(r: Rail) {
  return surface(r).points
}

// Les triangles sont orientés dans le sens trigonométrique par triangulateShape.
// Si les trois points de B sont à droite d'un bord de A, ils ne se recouvrent pas.
// On néglige uniquement les arrondis numériques des cotes du catalogue (en mm).
function separes(a: Triangle, b: Triangle) {
  return a.some((p, i) => {
    const q = a[(i + 1) % 3]
    const dx = q.x - p.x,
      dy = q.y - p.y
    const epsilon = 0.002 * Math.hypot(dx, dy)
    return b.every((t) => dx * (t.y - p.y) - dy * (t.x - p.x) <= epsilon)
  })
}
export function obstacle(r: Rail, posees: Rail[], reseau: Reseau): string {
  for (const port of bouts(r)) {
    const rencontre = reseau.tous.find((p) => memePoint(p, port))
    if (rencontre && (!accoles(port, rencontre) || reseau.liens.has(rencontre))) return 'Raccords incompatibles'
  }
  const a = surface(r).triangles
  for (const autre of posees) {
    const b = surface(autre).triangles
    if (a.some((u) => b.some((v) => !separes(u, v) && !separes(v, u)))) return 'Un autre rail occupe cet espace'
  }
  return ''
}

function textureBois() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffdaa0'
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 210; i++) {
    const x = Math.random() * 512,
      y = Math.random() * 512
    ctx.strokeStyle = i % 2 ? '#a9591415' : '#fffcdd60'
    ctx.lineWidth = 0.4 + Math.random() * 2.2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.bezierCurveTo(x + 3, y + 40, x - 4, y + 50, x + 1, y + 60 + Math.random() * 180)
    ctx.stroke()
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(1 / 120, 1 / 120)
  return texture
}
const bois = new THREE.MeshStandardMaterial({ map: textureBois(), roughness: 0.86 })
const fonce = new THREE.MeshStandardMaterial({ color: 0xca884b })
const bord = new THREE.MeshStandardMaterial({ color: 0xe9a961 })

function volume(polys: Contour, h: number, z: number, mat: THREE.Material) {
  const points = (ring: XY[]) => ring.slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y))
  const shapes = polys.map(([exterieur, ...trous]) => {
    const shape = new THREE.Shape(points(exterieur))
    shape.holes.push(...trous.map((t) => new THREE.Path(points(t))))
    return shape
  })
  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: h - 0.5,
    bevelSegments: 2,
    bevelSize: 0.25,
    bevelThickness: 0.25,
    steps: 1,
  })
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, [mat, bord])
  mesh.position.y = z + 0.25
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
const modeles = new Map(
  pieces.map((p) => {
    const { corps, dessus } = plans.get(p)!
    const groupe = new THREE.Group()
    const bas = profil.hauteur - g.profondeur
    groupe.add(volume(corps, bas, 0, fonce), volume(dessus, g.profondeur, bas, bois))
    return [p, groupe]
  }),
)

export function modele(rail: Rail) {
  const groupe = modeles.get(rail.piece)!.clone()
  groupe.position.set(rail.x, 0, -rail.y)
  groupe.rotation.y = -rail.cap * rad
  groupe.scale.x = rail.miroir ? -1 : 1
  return groupe
}
const double = catalogue.references.flatMap((r) => r.complements?.elements ?? []).find((r) => 'diametreTete' in r)!
const decalage = double.entraxeTetes! / 2
const rayonTete = double.diametreTete! / 2
const colDouble = new THREE.BoxGeometry(double.largeurCol, double.hauteur, double.entraxeTetes)
const teteDouble = new THREE.CylinderGeometry(rayonTete, rayonTete, double.hauteur, 24)
export function raccorder(p: Pose) {
  const joint = new THREE.Group()
  const col = new THREE.Mesh(colDouble, bois)
  col.position.y = double.hauteur! / 2
  joint.add(col)
  for (const z of [-decalage, decalage]) {
    const tete = new THREE.Mesh(teteDouble, bois)
    tete.position.set(0, col.position.y, z)
    joint.add(tete)
  }
  joint.position.set(p.x, 0, -p.y)
  joint.rotation.y = -p.cap * rad
  return joint
}
