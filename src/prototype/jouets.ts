import * as THREE from 'three'
import { profil } from './gamme.ts'
import { halo } from './eclairage.ts'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const nuit = 0x203757,
  charbon = 0x252a38,
  ardoise = 0x415572
const rouge = 0xf33226,
  carmin = 0xb02125,
  or = 0xffb429
const creme = 0xffefc6,
  vitre = 0x79ceec,
  reflet = 0xe7fbff
const cotes = [-1, 1]

// Un maillage par bloc rigide, partagé par ses clones.
export function atelier(mat = new THREE.MeshLambertMaterial({ vertexColors: true })) {
  const pieces: THREE.BufferGeometry[] = []

  function pose(g: THREE.BufferGeometry, x: number, y: number, z: number, couleur: number) {
    const geo = g.index ? g.toNonIndexed() : g
    const c = new THREE.Color(couleur)
    const rgb = new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, c.r, c.g, c.b)
    geo.setAttribute('color', rgb).translate(x, y, z)
    pieces.push(geo)
  }

  function bloc(
    x: number,
    y: number,
    z: number,
    l: number,
    h: number,
    p: number,
    couleur: number,
    r = 0.6,
    angle = 0,
  ) {
    const g = new RoundedBoxGeometry(l, h, p, r > 1 ? 2 : 1, r)
    pose(g.rotateZ(angle), x, y, z, couleur)
  }

  function cyl(
    x: number,
    y: number,
    z: number,
    r: number,
    h: number,
    couleur: number,
    axe: 'x' | 'y' | 'z',
    pied = r,
  ) {
    const g = new THREE.CylinderGeometry(r, pied, h, r > 5 ? 32 : 16)
    if (axe === 'x') g.rotateZ(-Math.PI / 2)
    if (axe === 'z') g.rotateX(Math.PI / 2)
    pose(g, x, y, z, couleur)
  }

  // Fusionner les pièces accumulées depuis le dernier appel, autour du pivot choisi.
  function groupe(x = 0, y = 0) {
    const mesh = new THREE.Mesh(mergeGeometries(pieces.splice(0)), mat)
    const pivot = new THREE.Group()
    pivot.position.set(x, y, 0)
    mesh.position.set(-x, -y, 0)
    return pivot.add(mesh)
  }

  return { pose, bloc, cyl, groupe }
}

export function chassis(essieux: number[], rayon: number, longueur: number, couleur: number) {
  const kit = atelier()
  const { bloc, cyl } = kit
  bloc(0, rayon + 2, 0, longueur, 7, 20, nuit, 2)
  bloc(0, 2 * rayon - 0.5, 0, longueur, 4, 31, couleur, 1.4)
  bloc(0, 2 * rayon + 0.9, 0, longueur - 1, 1.6, 31.4, creme)
  for (const s of cotes) {
    for (const x of essieux) {
      cyl(x, rayon, (s * profil.rainures.entraxe) / 2, rayon, 4.6, charbon, 'z')
      cyl(x, rayon, s * 14.8, rayon * 0.71, 0.9, couleur, 'z')
      cyl(x, rayon, s * 15.4, 2.8, 1, nuit, 'z')
      cyl(x, rayon, s * 16, 1.7, 0.8, or, 'z')
    }
  }
  return kit
}

export function locomotive(): THREE.Group {
  const essieux = [-23, 0, 23]
  const { bloc, cyl, groupe } = chassis(essieux, 8, 72, rouge)
  // Cabine vitrée et pavillon bombé.
  bloc(-22, 30, 0, 25, 29, 30, rouge, 2.5)
  bloc(-22, 24, 0, 25.5, 2.2, 30.6, or)
  for (const s of cotes) {
    bloc(-22, 34, s * 14, 17, 15, 4, creme, 2)
    bloc(-22, 34, s * 15, 14, 12, 3, vitre, 1.5)
    bloc(-22, 34, s * 16.4, 1.3, 13, 1, creme)
    bloc(-26, 37, s * 16.5, 3.5, 1.3, 0.7, reflet, 0.4, 0.65)
    for (const bout of cotes) {
      bloc(-22 + bout * 12, 35, s * 8.5, 3, 13, 9.5, creme, 1.5)
      bloc(-22 + bout * 13, 35, s * 8.5, 2, 10.5, 7, vitre, 1)
    }
  }
  bloc(-22, 44, 0, 28, 3, 34, charbon, 1.4)
  bloc(-22, 46.5, 0, 30, 6, 36, nuit, 3)
  for (const x of [-28, -22, -16]) bloc(x, 49.5, 0, 2.5, 1.6, 21, ardoise, 0.8)

  // Chaudière cerclée, dôme et cheminée évasée.
  cyl(9, 28, 0, 11.5, 40, rouge, 'x')
  for (const x of [-4, 13]) cyl(x, 28, 0, 12, 2.2, or, 'x')
  cyl(29, 28, 0, 11.8, 7, carmin, 'x')
  cyl(4, 40, 0, 4.5, 4, or, 'y')
  cyl(4, 43, 0, 3.1, 2, 0xffd761, 'y', 4.5)
  cyl(22, 39, 0, 5.2, 3, or, 'y', 6.5)
  cyl(22, 44, 0, 6.5, 9, charbon, 'y', 3.8)
  cyl(22, 48, 0, 7.3, 2.5, ardoise, 'y')
  cyl(22, 49.3, 0, 5.2, 0.2, 0x141b29, 'y')

  // Lanterne, tampons, attelage arrière et bielles.
  cyl(32.5, 28, 0, 11, 2, or, 'x')
  cyl(33.5, 28, 0, 9.5, 2, nuit, 'x')
  cyl(35.3, 28, 0, 6.2, 2.5, or, 'x')
  cyl(37, 28, 0, 4, 1.8, 0xfff281, 'x', 5)
  cyl(-38, 10, 0, 3.6, 4, ardoise, 'x')
  bloc(35, 13, 0, 5, 9, 32, carmin, 1.5)
  for (const s of cotes) {
    cyl(38.5, 13, s * 10, 3.5, 3, nuit, 'x')
    cyl(20, 20, s * 12, 3, 14, carmin, 'x')
    cyl(27, 20, s * 12, 3, 1.6, or, 'x')
    bloc(0, 6, s * 16.5, 48, 2.6, 1.5, creme)
    for (const x of essieux) cyl(x, 6, s * 17.3, 1.6, 1.1, or, 'z')
  }
  return groupe()
}

export function wagon(): THREE.Group {
  const turquoise = 0x10bdad,
    paon = 0x057d82
  const { bloc, cyl, groupe } = chassis([-15, 15], 7, 49, paon)
  bloc(0, 16, 0, 49, 3.2, 31, turquoise, 1.2)
  for (const s of cotes) {
    cyl(26.5 * s, 10, 0, 3.6, 4, ardoise, 'x')
    for (const y of [19, 23]) bloc(0, y, s * 14.3, 48, 4, 3, turquoise)
    for (const x of [-17, 0, 17]) {
      bloc(x, 21, s * 15, 4, 13, 3.5, paon, 1)
      cyl(x, 23, s * 16.8, 1.1, 0.7, or, 'z')
    }
  }
  // Deux rangs de rondins avec leur cœur en bois clair.
  const rondins = [
    [21.6, -8.4, 46],
    [21.6, 0, 43],
    [21.6, 8.4, 45],
    [28.8, -4.2, 42],
    [28.8, 4.2, 46],
  ]
  for (const [y, z, l] of rondins) {
    cyl(0, y, z, 4.2, l, y > 25 ? 0xcd7435 : 0xad5729, 'x')
    for (const s of cotes) {
      cyl((s * l) / 2, y, z, 3.6, 0.6, 0xffcf80, 'x')
      cyl(s * (l / 2 + 0.3), y, z, 1.8, 0.4, 0xe6984d, 'x')
    }
  }
  return groupe()
}

// Petite figurine en bois peint, le museau vers +X.
export function vache(taches = charbon) {
  const { bloc, cyl, pose, groupe } = atelier()
  const lait = 0xfff9eb,
    rose = 0xff9291
  function ovale(x: number, y: number, z: number, rx: number, ry: number, rz: number, teinte: number) {
    pose(new THREE.SphereGeometry(1, 16, 12).scale(rx, ry, rz), x, y, z, teinte)
  }
  // Les taches sont des calottes qui épousent la courbure du dos.
  pose(new THREE.SphereGeometry(1, 32, 20).scale(15, 10, 9), -3, 16, 0, lait)
  function tache(angle: number, inclinaison: number, rayon: number) {
    const forme = new THREE.SphereGeometry(1.018, 24, 7, 0, Math.PI * 2, 0, rayon)
    pose(forme.rotateX(inclinaison).rotateZ(angle).scale(15, 10, 9), -3, 16, 0, taches)
  }
  tache(1.13, 0.65, 0.78)
  tache(-0.4, 1.3, 0.54)
  tache(-0.26, -0.13, 0.48)
  tache(0.65, -1.45, 0.68)
  cyl(7.5, 17.5, 0, 8.2, 3.3, rouge, 'x', 8.4)
  cyl(8.7, 9.5, 0, 1.55, 3.4, or, 'y', 2.55)
  const corps = groupe()

  bloc(0, 7, 0, 4.8, 11, 4.8, lait, 1.9)
  bloc(0, 1.85, 0, 5.1, 3.7, 5.1, charbon, 1.4)
  const patte = groupe(0, 12)
  bloc(-17.8, 13, 0, 1.9, 14, 1.9, lait, 0.9, -0.24)
  ovale(-19.5, 6.6, 0, 2, 3.2, 2, taches)
  const queue = groupe(-16, 19)

  // Grosses joues, cornes, oreilles, yeux et mufle rose.
  bloc(12, 21, 0, 15, 16, 17, lait, 6)
  for (const s of cotes) {
    cyl(10.5, 29.7, s * 5, 0.65, 5.8, 0xffd681, 'y', 2.1)
    ovale(10, 26, s * 9.5, 2.4, 2.2, 5, taches)
    ovale(11.9, 26.2, s * 10.4, 0.85, 1.4, 3.2, rose)
    if (s > 0) ovale(16.6, 24, 5.5, 3.1, 4.2, 3.7, taches)
  }
  ovale(19.6, 18.3, 0, 5.6, 4.8, 7.4, rose)
  for (const s of cotes) ovale(24, 20.2, s * 2.9, 0.95, 1.05, 0.9, 0x9f4b52)
  const tete = groupe(6, 16.5)
  for (const s of cotes) {
    ovale(19, 23.5, s * 4.65, 1.6, 2.2, 1.6, 0x151526)
    ovale(20, 24.4, s * 4.65 + 0.35, 0.65, 0.7, 0.65, 0xffffff)
  }
  const yeux = groupe(19, 23.5)
  bloc(0, 3, 0, 11, 6, 10, 0xf6be43, 2)
  for (const z of [-3, 3]) bloc(0, 3, z, 11.2, 6.2, 1, 0xb27630)
  const foin = groupe()
  ovale(0, 0, 0, 3, 2, 2, 0xe9f7ff)
  const souffle = groupe()
  return { corps, patte, queue, tete, yeux, foin, souffle }
}

// Les fenêtres et les lanternes s’allument ensemble. Toutes les sources sont
// attachées au bâtiment : elles le suivent quand une voie le déplace.
function facade() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb837, emissiveIntensity: 0 })
  const vitres = atelier(mat)
  const lumieres = new THREE.Group()
  function lampadaire(kit: ReturnType<typeof atelier>, x: number, z: number) {
    kit.cyl(x, 6, z, 2.4, 8, nuit, 'y', 3.8)
    kit.cyl(x, 18, z, 1.2, 22, ardoise, 'y')
    kit.cyl(x, 28, z, 3.7, 2, nuit, 'y')
    vitres.cyl(x, 32, z, 4, 7, 0xffefb5, 'y', 3.1)
    kit.cyl(x, 37, z, 0.9, 4, nuit, 'y', 5.3)
    const reflet = halo(42)
    reflet.position.set(x, 32, z)
    const lampe = new THREE.PointLight(0xffb64a, 2400, 94)
    lampe.position.set(x, 30, z + 4)
    lumieres.add(reflet, lampe)
  }
  function terminer(objet: THREE.Group) {
    lumieres.visible = false
    objet.add(vitres.groupe(), lumieres)
    return {
      objet,
      eclairer(nuit: boolean) {
        mat.emissiveIntensity = nuit ? 1 : 0
        lumieres.visible = nuit
      },
    }
  }
  return { vitres, lampadaire, terminer }
}

export function maison(toit: number) {
  const kit = atelier()
  const { bloc, cyl, groupe } = kit
  const { vitres, lampadaire, terminer } = facade()
  bloc(0, 1.5, 0, 53, 3, 42, 0xdda778, 1.4)
  bloc(0, 17, -3, 44, 29, 32, creme, 2.7)
  const pignon = new THREE.Shape().moveTo(-22, 29).lineTo(0, 45).lineTo(22, 29).closePath()
  kit.pose(new THREE.ExtrudeGeometry(pignon, { depth: 32, bevelEnabled: false }), 0, 0, -19, creme)
  cyl(0, 46, -3, 2.5, 39.5, toit, 'z')
  for (const s of cotes) {
    bloc(s * 11.6, 38, -3, 32, 6, 39, toit, 2, -s * 0.58)
    for (const x of [-12, 12]) {
      const z = -3 + s * 16
      bloc(x, 19, z, 11, 13, 2, toit)
      vitres.bloc(x, 19, z + s, 9, 10, 1, vitre)
      bloc(x, 19, z + 1.6 * s, 1, 10, 1, creme)
      bloc(x, 19, z + 1.6 * s, 9, 1, 1, creme)
    }
    cyl(0, 35, -3 + s * 16, 3.5, 1.6, toit, 'z')
    vitres.cyl(0, 35, -3 + s * 17, 2.4, 1, vitre, 'z')
    vitres.bloc(s * 22, 18, -3, 1, 10, 12, vitre)
  }
  bloc(0, 12, 13, 9, 19, 3, 0x167973, 1.3)
  cyl(2.4, 12, 14.8, 1, 1, or, 'z')
  bloc(11, 42, -10, 6, 17, 7, 0xc36643)
  bloc(11, 50, -10, 8, 3, 9, 0x8e4542)
  lampadaire(kit, -22, 17)
  return terminer(groupe())
}

// Une petite halte de campagne : le quai et le banc donnent vers +Z,
// l’allée du village arrive par l’autre porte.
export function halte() {
  const kit = atelier()
  const { bloc, cyl, groupe } = kit
  const { vitres, lampadaire, terminer } = facade()
  const bleu = 0x16677a, toit = 0x258fa4, miel = 0xf6a440
  bloc(0, 2, 0, 76, 4, 40, 0xc89268, 1.8)
  bloc(0, 4, 0, 75.5, 2, 39.5, 0xffdfa8, 1)
  bloc(0, 5, 16, 71, 0.5, 1.8, or)
  bloc(-10, 18, -5, 39, 26, 25, creme, 1.5)
  bloc(-10, 8, -5, 40, 5, 26, 0xe7a364)
  for (const s of cotes) {
    const z = -5 + s * 12.5
    bloc(-10, 15, z, 10, 20, 2.5, bleu, 0.8)
    vitres.bloc(-10, 19, z + s, 7, 9, 1, vitre)
    for (const x of [-23, 3]) {
      bloc(x, 19, z, 8.5, 12, 2.5, bleu)
      vitres.bloc(x, 19, z + s, 6, 9, 1, vitre)
      bloc(x, 19, z + s * 1.5, 1, 10, 1, creme)
    }
    // Une petite pendule lisible depuis les deux côtés de la voie.
    cyl(-10, 32, -5 + s * 18, 8, 3, rouge, 'z')
    cyl(-10, 32, -5 + s * 19.5, 6.5, 1, 0xfff9df, 'z')
    bloc(-10, 34, -5 + s * 20, 1.4, 5, 1, nuit)
    bloc(-8.5, 32.8, -5 + s * 20, 4, 1.4, 1, nuit, 0.5, 0.48)
  }
  bloc(-10, 30, -4, 47, 3, 35, bleu, 1.4)
  bloc(-10, 33, -4, 44, 4, 32, toit, 2)
  bloc(-10, 36, -4, 36, 3, 24, toit, 1.5)
  for (const x of [17, 29]) bloc(x, 8, 5, 2, 7, 6, ardoise)
  bloc(23, 12, 5, 20, 2, 7, miel)
  bloc(23, 15, 2, 20, 6, 2, miel)
  lampadaire(kit, 26, -10)
  return terminer(groupe())
}

export function gare() {
  const tuile = 0xe64b32,
    terre = 0xb4312b,
    menthe = 0x20968c,
    sapin = 0x11666c
  const kit = atelier()
  const { bloc, cyl, pose, groupe } = kit
  const { vitres, lampadaire, terminer } = facade()
  bloc(0, 1.8, 0, 92, 3.6, 50, 0xd7b28c, 1.7)
  bloc(0, 3.4, 0, 91, 1.8, 49, 0xffdfa8)
  bloc(0, 4.3, 21.5, 86, 0.4, 2, or)

  // Pignons croisés : ailes de la gare et avant-corps de l'horloge.
  function batiment(
    z: number,
    largeur: number,
    profondeur: number,
    mur: number,
    pente: number,
    rotation: number,
  ) {
    const a = largeur / 2
    const sommet = mur + a * pente
    const face = new THREE.Shape()
    face.moveTo(-a, 4).lineTo(a, 4).lineTo(a, mur).lineTo(0, sommet).lineTo(-a, mur)
    const corps = new THREE.ExtrudeGeometry(face, {
      depth: profondeur,
      bevelSize: 0.7,
      bevelThickness: 0.7,
      bevelSegments: 2,
    })
    pose(corps.translate(0, 0, -profondeur / 2).rotateY(rotation), 0, 0, z, creme)
    const pan = a + 3.5
    const longueur = profondeur + 6
    for (const s of cotes) {
      for (let i = 0; i < 4; i++) {
        const x = (pan * (i + 0.5)) / 4
        const rang = new RoundedBoxGeometry((pan * Math.hypot(1, pente)) / 4 + 1.2, 3.6, longueur, 1, 0.9)
        rang.rotateZ(-s * Math.atan(pente)).translate(s * x, sommet - pente * x + 1, 0)
        pose(rang.rotateY(rotation), 0, 0, z, i % 2 ? tuile : 0xf55939)
      }
    }
    const faitage = new THREE.CylinderGeometry(2.2, 2.2, longueur + 1, 16)
    pose(faitage.rotateX(Math.PI / 2).rotateY(rotation), 0, sommet + 2, z, terre)
  }
  batiment(-5, 28, 75, 34, 0.7, Math.PI / 2)
  batiment(4, 24, 21, 43, 0.9, 0)
  bloc(-27, 46, -9, 7, 14, 7, 0xd78053)
  bloc(-27, 53, -9, 9, 3, 9, terre, 1)
  bloc(-27, 54.5, -9, 5, 0.5, 5, 0x693e3b)

  // Fenêtres à volets et doubles portes, côté quai et côté village.
  for (const s of cotes) {
    const z = -5 + s * 15
    for (const x of [-25, 25]) {
      bloc(x, 18, z, 13, 17, 2, sapin)
      vitres.bloc(x, 18, z + s, 10, 14, 1, vitre)
      bloc(x, 18, z + s * 1.5, 1, 15, 1, creme)
      bloc(x, 19, z + s * 1.5, 11, 1, 1, creme)
      bloc(x, 9.7, z + s, 16, 2.5, 4, 0xdf9563)
      for (const dx of [-9, 9]) bloc(x + dx, 18, z + s * 0.4, 4, 16, 2.5, menthe)
    }
    const porte = s > 0 ? 15 : -20
    bloc(0, 16, porte, 18, 25, 3, sapin, 1.5)
    for (const x of [-4, 4]) {
      bloc(x, 15, porte + s * 1.2, 7.5, 22, 2, menthe)
      vitres.bloc(x, 20, porte + s * 2.2, 5, 9, 1, vitre)
      cyl(x * 0.45, 13, porte + s * 2.6, 1, 1, or, 'z')
    }
    cyl(s * 38, 24, -5, 6.5, 2, sapin, 'x')
    vitres.cyl(s * 39, 24, -5, 5, 1, vitre, 'x')
    bloc(s * 39.5, 24, -5, 1, 11, 1, creme)
    bloc(s * 39.5, 24, -5, 1, 1, 11, creme)
  }

  // La pendule reste à dix heures dix.
  cyl(0, 39, 15.6, 9, 3, sapin, 'z')
  cyl(0, 39, 17.3, 7.7, 1, 0xfff9df, 'z')
  for (const s of cotes) {
    cyl(0, 39 + 6.4 * s, 17.9, 0.7, 0.5, sapin, 'z')
    cyl(6.4 * s, 39, 17.9, 0.7, 0.5, sapin, 'z')
  }
  bloc(-1.7, 40, 18, 5.4, 1.6, 1, nuit, 0.5, -0.55)
  bloc(2.4, 40.4, 18.1, 6.8, 1.4, 1, nuit, 0.5, 0.55)
  cyl(0, 39, 18.7, 1.2, 0.8, tuile, 'z')
  for (const s of cotes) lampadaire(kit, s * 41, 19)
  return terminer(groupe())
}
