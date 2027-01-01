import * as THREE from 'three'
import { difference, union, setPrecision } from 'polyclip-ts'
import { demiPassage, demiRoute } from './passage.ts'
import { sousArche } from './pont.ts'
import { blocPont } from './pont-3d.ts'
import { habillage } from './ouvrages-3d.ts'
import {
  accoles,
  bouts,
  direction,
  memePoint,
  monde,
  profil,
  raccords,
  rad,
  surTrajet,
  estAiguillage,
  voieActive,
} from './reseau.ts'
import type { Piece, Point, Pose, Rail, Reseau, Trajet } from './reseau.ts'

type XY = [number, number]
type Contour = XY[][][]
const { tenon, encoche } = raccords
const largeur = profil.largeur
// Gabarit de la rame de démonstration au-dessus du rail, marge comprise.
const hauteurLibreMin = 55
const g = profil.rainures
setPrecision(0.00001)

function point(p: Pose, cote: number, avance = 0): XY {
  const d = direction(p.cap)
  return [p.x + d.y * cote + d.x * avance, p.y - d.x * cote + d.y * avance]
}
function bande(t: Trajet, centre: number, demi: number, marge = 0): XY[][] {
  // Inclure les deux points de tangence : les parties droites restent exactes.
  const stations = [0]
  const arc = t.demiS ?? t
  if (arc.angle) {
    // Limiter la flèche des cordes à moins de 0,01 mm, même à l’extérieur
    // du grand virage. Les deux rainures utilisent les mêmes sections.
    const delta = 2 * Math.acos(1 - 0.009 / (arc.rayon! + largeur / 2))
    const n = Math.ceil(Math.abs(arc.angle) * rad / delta)
    const debut = arc.avant / t.longueur, fin = (arc.longueur - arc.apres) / t.longueur
    const points = Array.from({ length: n + 1 }, (_, i) => debut + ((fin - debut) * i) / n)
    stations.push(...points)
    if (t.demiS) stations.push(...points.reverse().map((f) => 1 - f))
  }
  stations.push(1)
  const bord = (x: number) =>
    stations.map((f) => point(surTrajet(t, f), x, f === 0 ? -marge : f === 1 ? marge : 0))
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
  const empreinte = union(bandes[0], ...bandes.slice(1))
  let corps = empreinte
  for (const p of piece.ports) corps = (p.tenon ? union : difference)(corps, embout(p, p.tenon))
  const sillons = piece.trajets.flatMap((t) =>
    [-1, 1].map((s) => bande(t, (s * g.entraxe) / 2, g.largeurOuverture / 2, 0.1)),
  )
  return { empreinte, corps, dessus: difference(corps, ...sillons) }
}
const plans = new Map<Piece, ReturnType<typeof dessiner>>()
export function plan(piece: Piece) {
  if (!plans.has(piece)) plans.set(piece, dessiner(piece))
  return plans.get(piece)!
}

// Une empreinte exclut les tenons : ils se glissent dans le rail voisin.
type Triangle = Point[]
function decouper(rail: Rail) {
  const triangles: Triangle[] = []
  const points: Point[] = []
  // Les variantes d'un pont n'ont besoin que du rectangle au sol pour l'aperçu.
  // Garder le calcul des rainures et embouts pour la référence effectivement affichée.
  const pont = rail.piece.trajets[0].pont
  const r = largeur / 2
  const contours: XY[][] = pont
    ? [[[-r, 0], [r, 0], [r, pont.emprise], [-r, pont.emprise], [-r, 0]]]
    : plan(rail.piece).empreinte.map(([contour]) => contour)
  if (rail.piece.abords) {
    const { demiLargeur: l, retrait: a } = rail.piece.abords
    const b = rail.piece.trajets[0].vers.y - a
    contours.push([[-l, a], [l, a], [l, b], [-l, b], [-l, a]])
  }
  if (rail.passage) {
    const milieu = rail.piece.trajets[0].longueur / 2
    const a = milieu - demiPassage, b = milieu + demiPassage
    contours.push([[-demiRoute, a], [demiRoute, a], [demiRoute, b], [-demiRoute, b], [-demiRoute, a]])
  }
  for (const contour of contours) {
    const bord = contour.slice(0, -1).map(([x, y]) => {
      const p = monde(rail, { x, y, cap: 0 })
      return new THREE.Vector2(p.x, p.y)
    })
    points.push(...bord)
    for (const face of THREE.ShapeUtils.triangulateShape(bord, [])) {
      triangles.push(face.map((i) => bord[i]))
    }
  }
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y)
  return {
    points,
    triangles,
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  }
}
const cache = new WeakMap<Rail, ReturnType<typeof decouper>>()
function surface(r: Rail) {
  if (!cache.has(r)) cache.set(r, decouper(r))
  return cache.get(r)!
}
export function sommets(r: Rail) {
  return surface(r).points
}

// Rectangle au sol, dans les axes du plateau. Les tenons emboîtés sont
// déjà contenus dans la pièce voisine ; seuls les tenons libres dépassent.
export function dimensions(rails: Rail[], libres: Reseau['libres']) {
  if (!rails.length) return null
  let gauche = Infinity, droite = -Infinity, bas = Infinity, haut = -Infinity
  function inclure(x0: number, x1: number, y0: number, y1: number) {
    gauche = Math.min(gauche, x0)
    droite = Math.max(droite, x1)
    bas = Math.min(bas, y0)
    haut = Math.max(haut, y1)
  }
  for (const rail of rails) {
    const { minX, maxX, minY, maxY } = surface(rail)
    inclure(minX, maxX, minY, maxY)
  }
  const r = tenon.diametre / 2
  for (const bout of libres) {
    if (!bout.tenon) continue
    const [x, y] = point(bout, 0, tenon.avanceCentre)
    inclure(x - r, x + r, y - r, y + r)
  }
  return { largeur: droite - gauche, profondeur: haut - bas }
}

// Les triangles sont orientés dans le sens trigonométrique par triangulateShape.
// Si les trois points de B sont à droite d'un bord de A, ils ne se recouvrent pas.
// On néglige uniquement les arrondis de triangulation des contours (en mm).
function separes(a: Triangle, b: Triangle) {
  return a.some((p, i) => {
    const q = a[(i + 1) % 3]
    const dx = q.x - p.x,
      dy = q.y - p.y
    const epsilon = 0.00005 * Math.hypot(dx, dy)
    return b.every((t) => dx * (t.y - p.y) - dy * (t.x - p.x) <= epsilon)
  })
}
// Dans le repère du pont, découper chaque arête de la voie courbe entre
// les deux flancs. Les extrema de la projection sont aux bouts des segments.
function courbeSousArche(haut: Rail, bas: Rail) {
  const pont = haut.piece.trajets[0].pont!
  const d = direction(haut.cap)
  const bord = sommets(bas)
  // 5 mm de réserve en courbe, plus l’arrondi des cordes de bande().
  const marge = 5 + 0.02
  const r = largeur / 2 + marge
  let min = Infinity, max = -Infinity
  let x = 0, y = 0
  for (let i = -1; i < bord.length; i++) {
    const p = bord[i < 0 ? bord.length - 1 : i]
    const dx = p.x - haut.x, dy = p.y - haut.y
    const u = dx * d.y - dy * d.x, v = dx * d.x + dy * d.y
    if (i >= 0 && Math.min(x, u) <= r && Math.max(x, u) >= -r) {
      const a = Math.abs(x) <= r ? y : y + (Math.sign(x) * r - x) * (v - y) / (u - x)
      const b = Math.abs(u) <= r ? v : v + (Math.sign(u) * r - u) * (y - v) / (x - u)
      min = Math.min(min, a, b)
      max = Math.max(max, a, b)
    }
    x = u
    y = v
  }
  return min <= max && pont.centres.some((centre) => {
    const ecart = Math.max(centre - min, max - centre) + marge
    return sousArche(ecart, pont.ouverture) - profil.hauteur >= hauteurLibreMin
  })
}
// Projeter la voie du dessous sur l'axe du pont, d'un flanc à l'autre. Il faut
// dégager toute la largeur sur toute la traversée, même en plusieurs droites.
function sousTablier(haut: Rail, bas: Rail) {
  const pont = haut.piece.trajets[0].pont
  if (pont && !bas.passage && bas.piece.famille === 'virage') return courbeSousArche(haut, bas)
  if (!pont || bas.passage || !['courte', 'droite', 'longue'].includes(bas.piece.famille)) return false
  const angle = (bas.cap - haut.cap) % 180
  if (![45, 90, 135].includes(Math.abs(angle))) return false
  const d = direction(haut.cap)
  const dx = bas.x - haut.x, dy = bas.y - haut.y
  const x = dx * d.y - dy * d.x, y = dx * d.x + dy * d.y
  const sin = Math.sin(angle * rad), cos = Math.cos(angle * rad)
  const croisement = y - x * cos / sin
  // À 45°, les deux empreintes de 40 mm requièrent 48,28 mm de chaque côté,
  // et non 20 mm comme à angle droit. Le point le plus excentré est le plus bas.
  const demi = (largeur / 2) * (1 + Math.abs(cos)) / Math.abs(sin)
  return pont.centres.some((centre) => {
    const ecart = Math.abs(croisement - centre) + demi
    return sousArche(ecart, pont.ouverture) - profil.hauteur >= hauteurLibreMin
  })
}
export function obstacle(r: Rail, posees: Rail[], reseau: Reseau): string {
  for (const port of bouts(r)) {
    const rencontre = reseau.tous.find((p) => memePoint(p, port))
    if (rencontre && (!accoles(port, rencontre) || reseau.liens.has(rencontre)))
      return 'Raccords incompatibles'
  }
  const a = surface(r)
  for (const autre of posees) {
    const b = surface(autre)
    if (a.maxX <= b.minX || b.maxX <= a.minX || a.maxY <= b.minY || b.maxY <= a.minY) continue
    if (sousTablier(r, autre) || sousTablier(autre, r)) continue
    if (a.triangles.some((u) => b.triangles.some((v) => !separes(u, v) && !separes(v, u))))
      return r.passage || autre.passage ? 'Place insuffisante pour la route' : 'Un autre rail occupe cet espace'
  }
  return ''
}

// Joint visuel uniquement : suivre la section du bois sans barrer le col du tenon.
// Les positions sont données dans le repère Three.js, par paires de points.
export function traitsDeJonction(reseau: Reseau) {
  const h = profil.hauteur,
    fond = h - g.profondeur
  const interieur = (g.entraxe - g.largeurOuverture) / 2
  const exterieur = interieur + g.largeurOuverture
  const section: XY[] = [
    [tenon.largeurCol / 2, h],
    [interieur, h],
    [interieur, fond],
    [exterieur, fond],
    [exterieur, h],
    [largeur / 2, h],
    [largeur / 2, 0],
  ]
  const traits: number[] = []
  for (const p of reseau.liens.keys()) {
    if (!p.tenon) continue // La liaison figure dans les deux sens.
    for (const signe of [-1, 1]) {
      const ligne = section.map(([x, z]) => {
        const [a, b] = point(p, signe * x)
        return [a, z, -b]
      })
      for (let i = 1; i < ligne.length; i++) traits.push(...ligne[i - 1], ...ligne[i])
    }
  }
  return traits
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
const bois = new THREE.MeshStandardMaterial({ roughness: 0.86 })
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
// Une flèche posée entre les sillons indique le choix de chaque aiguillage.
const fleche = new THREE.Shape()
fleche.moveTo(-2.8, -13)
fleche.lineTo(2.8, -13)
fleche.lineTo(2.8, 0)
fleche.lineTo(7, 0)
fleche.lineTo(0, 13)
fleche.lineTo(-7, 0)
fleche.lineTo(-2.8, 0)
fleche.closePath()
const indicateur = new THREE.Mesh(
  new THREE.ShapeGeometry(fleche).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: 0x007e73 }),
)
const modeles = new Map<Piece, THREE.Group>()
export function modele(rail: Rail) {
  if (!bois.map) bois.map = textureBois()
  if (!modeles.has(rail.piece)) {
    const { corps, dessus } = plan(rail.piece)
    const groupe = new THREE.Group()
    const bas = profil.hauteur - g.profondeur
    const pont = rail.piece.trajets[0].pont
    if (pont) {
      const bloc = new THREE.Mesh(blocPont(pont, corps[0][0]), [bois, fonce])
      bloc.castShadow = bloc.receiveShadow = true
      groupe.add(bloc)
    } else {
      groupe.add(volume(corps, bas, 0, fonce), volume(dessus, g.profondeur, bas, bois))
    }
    const decor = habillage(rail.piece)
    if (decor) {
      for (const mesh of decor.children) mesh.castShadow = mesh.receiveShadow = true
      groupe.add(...decor.children)
    }
    modeles.set(rail.piece, groupe)
  }
  const groupe = modeles.get(rail.piece)!.clone()
  if (estAiguillage(rail)) {
    const t = voieActive(rail)
    const p = surTrajet(t, 1 - 26 / t.longueur)
    const choix = indicateur.clone()
    choix.rotation.y = -p.cap * rad
    choix.position.set(p.x, profil.hauteur + 0.6, -p.y)
    groupe.add(choix)
  }
  groupe.position.set(rail.x, 0, -rail.y)
  groupe.rotation.y = -rail.cap * rad
  groupe.scale.x = rail.miroir ? -1 : 1
  return groupe
}
