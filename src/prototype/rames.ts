import * as THREE from 'three'
import { atelier, chassis, locomotive, wagon } from './jouets.ts'
import { tramway } from './tramway.ts'
import { composition, suite } from './composition.ts'

const nuit = 0x1b2741,
  acier = 0x52647c,
  blanc = 0xfffdf6,
  argent = 0xd4e0ea,
  bleu = 0x3684ae,
  reflet = 0xb7efff
const framboise = 0xe02153,
  prune = 0x922255,
  jaune = 0xffbc28
const cotes = [-1, 1]

// Changer seulement le matériau des vitres : les voitures de la galerie gardent la lumière du jour.
const vitreJour = new THREE.MeshLambertMaterial({ vertexColors: true })
const vitreNuit = new THREE.MeshLambertMaterial({
  vertexColors: true,
  emissive: 0xffb84f,
  emissiveIntensity: 0.78,
})
export function eclairerVoiture(voiture: THREE.Group, nuit: boolean) {
  voiture.traverse((objet) => {
    if (objet instanceof THREE.Mesh && (objet.material === vitreJour || objet.material === vitreNuit))
      objet.material = nuit ? vitreNuit : vitreJour
  })
}

// Coque profilée suivant l'axe du jouet (+X vers le nez). Chaque section
// donne l'abscisse, le plancher, le toit et la demi-largeur en mm.
type Section = [number, number, number, number]
function coque(sections: Section[]) {
  const n = 32
  const arrondir = (x: number) => Math.sign(x) * Math.abs(x) ** 0.55
  const sommets: number[] = [],
    indices: number[] = []
  for (const [x, bas, haut, largeur] of sections) {
    const debut = sommets.length / 3
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      sommets.push(
        x,
        (bas + haut + (haut - bas) * arrondir(Math.cos(a))) / 2,
        largeur * arrondir(Math.sin(a)),
      )
      const p = debut + i,
        q = debut + ((i + 1) % n)
      if (debut) indices.push(p - n, q - n, p, q - n, q, p)
    }
  }
  const fin = (sections.length - 1) * n
  for (let i = 1; i < n - 1; i++) indices.push(0, i + 1, i, fin, fin + i, fin + i + 1)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(sommets, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((2 * sommets.length) / 3), 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Interprétation miniature du TGV M, avec ses deux motrices opposées.
function motrice(arriere = false) {
  const { bloc, pose, cyl, groupe } = chassis([-19, 19], 6, 53, acier)
  pose(
    coque([
      [-31, 14, 39, 13],
      [-29, 12, 41, 15],
      [-25, 12, 41.5, 15.5],
      [-5, 12, 41.5, 15.5],
      [3, 12, 41, 15.5],
      [10, 12, 39, 15.4],
      [17, 12, 35, 15.2],
      [23, 12, 30, 14.8],
      [29, 12, 26, 14.1],
      [37, 12, 22.5, 12.7],
      [42, 12.6, 20.8, 11],
      [45, 13.4, 19.5, 8],
      [46, 14.5, 18.5, 5],
    ]),
    0,
    0,
    0,
    blanc,
  )
  // Masque noir enveloppant et pare-brise bleu incliné.
  pose(
    coque([
      [-3, 31, 40.7, 12],
      [2, 28, 41.3, 15.7],
      [10, 27, 39.6, 15.9],
      [17, 26, 35.9, 15.4],
      [23, 25, 31, 14.4],
      [28, 24.5, 27.5, 11.9],
      [30, 24.6, 26, 8],
    ]),
    0,
    0,
    0,
    nuit,
  )
  pose(
    coque([
      [9, 37.5, 39.8, 8],
      [13, 35, 38.1, 11.4],
      [18, 31, 35.5, 11.8],
      [23, 28.5, 31.5, 11.2],
      [26, 28, 29.4, 8],
    ]),
    0,
    0,
    0,
    0x23547b,
  )
  // Jupe sous le nez, feux et ouïes latérales.
  pose(
    coque([
      [24, 10.5, 14, 14],
      [34, 10.8, 14.3, 12.8],
      [41, 11.8, 14.8, 10.6],
      [45, 13.5, 15, 7],
    ]),
    0,
    0,
    0,
    nuit,
  )
  for (const s of cotes) {
    bloc(8, 33, s * 15.65, 10, 6, 0.9, bleu, 0.45, -0.17)
    bloc(6, 34, s * 16.1, 3, 0.8, 0.45, reflet, 0.18, -0.17)
    bloc(-14, 32, s * 15.4, 18, 8, 0.95, acier, 0.4)
    for (let i = 0; i < 5; i++) bloc(-21 + i * 3.5, 32, s * 15.94, 1.5, 7, 0.35, nuit, 0.12)
    bloc(-19, 19, s * 15.4, 21, 6, 1, prune, 0.4)
    bloc(-3, 19, s * 15.5, 26, 6, 1, framboise, 0.4)
    bloc(14, 18.2, s * 15.2, 15, 3.8, 1, framboise, 0.45, -0.12)
    bloc(-2, 24, s * 15.6, 4.2, 14, 0.9, framboise, 0.4, -0.54)
    bloc(38, 19.6, s * 9.1, 8.5, 3.4, 5.8, nuit, 1.5, -0.27)
    bloc(39, 20, s * 9.3, 6.6, 1.9, 5.1, arriere ? 0xff4559 : 0xfff3ad, 0.9, -0.27)
    cyl(42.4, 18.6, s * 8, 1.5, 1.6, arriere ? 0xff4559 : 0xfff7ce, 'x')
  }
  bloc(-17, 41.2, 0, 21, 2.4, 18, acier, 1)
  for (const s of cotes) {
    bloc(-17, 43.5, s * 5, 12, 1, 1.35, nuit, 0.4, 0.32)
    bloc(-17, 46.6, s * 5, 12, 1, 1.35, nuit, 0.4, -0.25)
  }
  bloc(-22, 48, 0, 2, 1.5, 19, prune, 0.55)
  bloc(-34, 23, 0, 8, 19, 17, nuit, 2)
  const modele = groupe()
  if (arriere) modele.children[0].rotation.y = Math.PI
  return modele
}
function duplex() {
  const vitres = atelier(vitreJour)
  const { bloc, groupe } = chassis([-17, 17], 6, 53, acier)
  bloc(0, 27, 0, 55, 30, 31, blanc, 4)
  bloc(0, 41, 0, 46, 3, 24, argent, 1.5)
  for (const s of cotes) {
    bloc(30 * s, 24, 0, 9, 21, 17, nuit, 2)
    bloc(0, 26.8, s * 15.3, 53, 2.1, 1.1, framboise)
    for (const y of [20.5, 33.5]) {
      bloc(0, y, s * 15.3, 54, 9.3, 1.1, nuit)
      for (let i = 0; i < 4; i++) {
        const x = -13 + i * 10
        vitres.bloc(x, y, s * 15.9, 7.6, 6, 0.65, bleu)
        bloc(x - 1.6, y + 1.6, s * 16.26, 3.4, 0.8, 0.3, reflet, 0.1)
      }
    }
    bloc(-22, 25, s * 15.9, 7.6, 24, 1.4, framboise)
    bloc(-22, 29, s * 16.6, 4, 8, 0.6, nuit)
  }
  return groupe().add(vitres.groupe())
}

function autorail(place: 'tete' | 'milieu' | 'queue' | 'seul' = 'tete') {
  const vitres = atelier(vitreJour)
  const { bloc, cyl, groupe } = chassis([-18, 18], 6.5, 57, 0x138589)
  bloc(0, 25.5, 0, 60, 27, 31, 0x09adac, 4)
  bloc(0, 30, 0, 61, 17, 31.4, 0xfff1cf, 4)
  bloc(0, 39, 0, 61, 5, 33, jaune, 2.5)
  bloc(0, 42, 0, 22, 3, 20, 0xffdf8f, 1.5)
  // Un autorail seul a deux cabines. Entre deux voitures, un soufflet remplace le pare-brise.
  for (const bout of cotes) {
    if (place === 'milieu' || (bout < 0 && place !== 'seul')) {
      bloc(bout * 33, 23, 0, 8, 18, 16, nuit, 2)
      continue
    }
    bloc(bout * 29, 30, 0, 4, 11, 24, nuit, 2)
    for (const s of cotes) {
      bloc(bout * 31, 30, s * 5.7, 1.3, 9, 9, bleu)
      cyl(bout * 30, 18, s * 9, 2.6, 2, place === 'queue' || bout < 0 ? 0xff5f46 : 0xffec94, 'x')
    }
  }
  for (const s of cotes) {
    for (let i = 0; i < 4; i++) {
      bloc(-10 + i * 10, 30, s * 15.6, 8.4, 11, 1.4, nuit)
      vitres.bloc(-10 + i * 10, 30, s * 16.3, 6.8, 9, 0.55, 0x68b4d4)
    }
    bloc(-21, 25, s * 15.7, 9, 23, 1.2, jaune)
    bloc(-21, 30, s * 16.3, 6, 10, 1, nuit)
  }
  const modele = groupe().add(vitres.groupe())
  if (place === 'queue') for (const partie of modele.children) partie.rotation.y = Math.PI
  return modele
}

// BB 27000 en version jouet : deux cabines, quatre essieux et livrée bicolore.
function bb27000() {
  const vert = 0x13b264,
    sapin = 0x087747,
    gris = 0xb7c5cf,
    cuivre = 0xd24928
  const { bloc, cyl, pose, groupe } = chassis([-23, -11, 11, 23], 5.8, 66, acier)
  bloc(0, 14, 0, 67, 4, 32, nuit, 1.4)
  bloc(0, 23, 0, 68, 16, 31, vert, 2.5)
  bloc(0, 32.5, 0, 62, 15, 31, vert, 2)
  bloc(0, 40, 0, 62, 3, 31.5, acier, 1.5)
  bloc(0, 42, 0, 15, 3, 17, nuit, 1.2)
  for (let i = -2; i <= 2; i++) bloc(i * 2.7, 43.5, 0, 1.3, 1, 14, gris, 0.4)

  // Les panneaux latéraux se prolongent jusque sous le bandeau des cabines.
  for (const s of cotes) {
    const panneau = (bas: number, haut: number, z: number, couleur: number) => {
      const forme = new THREE.Shape()
      forme.moveTo(-29, 16).lineTo(bas, 16).lineTo(haut, 39).lineTo(-29, 39).closePath()
      const geo = new THREE.ShapeGeometry(forme)
      if (s < 0) {
        geo.setIndex(Array.from(geo.getIndex()!.array).reverse())
        geo.computeVertexNormals()
      }
      pose(geo, 0, 0, s * z, couleur)
    }
    panneau(-15, -5, 15.56, blanc)
    panneau(-19, -9, 15.62, gris)
    // Marquage FRET dessiné en traits, lisible depuis les deux côtés.
    function trait(x: number, y: number, l: number, h: number, inclinaison = 0) {
      const g = new THREE.PlaneGeometry(l, h).rotateZ(inclinaison).translate(x, y, 0)
      g.applyMatrix4(new THREE.Matrix4().makeShear(0, 0, 0.18, 0, 0, 0))
      if (s < 0) g.rotateY(Math.PI)
      pose(g, 5, 26, s * 15.81, blanc)
    }
    for (const x of [-11.8, -4.8, 2.2]) {
      trait(x, 0, 1.9, 10)
      trait(x + 2, 4.1, 5.7, 1.8)
      trait(x + 1.6, 0.25, 5, 1.8)
    }
    trait(-1.1, 2.2, 1.75, 4.4)
    trait(-2.2, -2.5, 1.8, 5.6, 0.56)
    trait(4.2, -4.1, 5.7, 1.8)
    trait(11, 4.1, 6, 1.8)
    trait(11, 0, 2, 10)
    for (let i = 0; i < 5; i++) bloc(-17.5, 30 + i * 1.6, s * 15.75, 6.8, 0.85, 0.55, acier, 0.2)
    bloc(0, 16.3, s * 15.7, 60, 1.2, 0.7, blanc, 0.3)
    bloc(0, 11, s * 14, 15, 6, 3, nuit, 1)

    // Face avant ou arrière, pare-brise en retrait et phares jumelés.
    bloc(31.3 * s, 33, 0, 3.8, 11, 27.8, nuit, 1.6, 0.19 * s)
    bloc(33 * s, 24, 0, 3, 6.5, 27, sapin, 1.5)
    bloc(33.8 * s, 17, 0, 2, 3, 28, gris, 1)
    cyl(32.4 * s, 39.4, 0, 1.45, 2, nuit, 'x')
    cyl(33.5 * s, 39.4, 0, 1, 1, s === 1 ? 0xfff4bd : gris, 'x')
    bloc(33.25 * s, 33, 0, 0.8, 8, 23.7, bleu, 0.4, 0.19 * s)
    for (const cote of cotes) {
      bloc(33 * s, 35.6, cote * 6.2, 0.65, 0.95, 9, reflet, 0.3, 0.19 * s)
      bloc(25 * s, 33, cote * 15.8, 8.5, 9, 0.9, nuit, 0.4)
      bloc(25 * s, 33, cote * 16.25, 6.4, 7, 0.55, bleu, 0.24)
      bloc(34.5 * s, 24, cote * 9, 2, 5.6, 8, nuit, 1)
      cyl(35.6 * s, 24, cote * 10.4, 1.75, 1, s === 1 ? 0xfff3a5 : 0xff614c, 'x')
      cyl(35.6 * s, 24, cote * 7.2, 1.05, 1, s === 1 ? gris : 0xfd3025, 'x')
      bloc(34 * s, 13.3, cote * 9, 4, 3.5, 6, nuit, 1)
    }
    // Pantographes repliés sous le gabarit du petit pont.
    bloc(s * 17, 42, 0, 16, 1.6, 15, gris, 0.8)
    for (const cote of cotes) {
      bloc(17 * s, 44.5, cote * 5, 13, 1.35, 1.35, cuivre, 0.5, s * 0.27)
      bloc(17 * s, 47.5, cote * 5, 13, 1.35, 1.35, cuivre, 0.5, -s * 0.21)
    }
    bloc(11 * s, 49, 0, 2.3, 1.3, 20, nuit, 0.55)
  }
  cyl(-35, 10, 0, 3.6, 4, acier, 'x')
  return groupe()
}

function porteConteneurs() {
  const { bloc, cyl, groupe } = chassis([-17, 17], 6, 56, nuit)
  for (const s of cotes) {
    cyl(s * 30, 10, 0, 3.6, 5, acier, 'x')
    const couleur = s === 1 ? 0xfa7026 : 0x307dbb
    bloc(s * 13.8, 25, 0, 26.6, 22, 28, couleur, 1.5)
    for (let i = 0; i < 5; i++) bloc(s * 13.8 + 5 * (i - 2), 25, 0, 2.6, 22.5, 29.5, couleur, 0.9)
  }
  return groupe()
}

const motriceArriere = () => motrice(true)
const regionalSeul = () => autorail('seul')
const voitureRegionale = () => autorail('milieu')
const regionalArriere = () => autorail('queue')

// Reculs en mm depuis la tête. Les yeux sont repérés sur chaque châssis
// (+X vers l'avant du convoi, Y depuis le bas des roues).
export const rames = [
  {
    id: 'tgv-m',
    avertisseur: [430, 290],
    nom: 'TGV M',
    detail: 'Deux motrices · Duplex',
    vitesse: 165,
    demarrage: 1.45,
    freinage: 0.8,
    cabine: { x: 14, y: 35 },
    fenetres: [{ voiture: 1, x: -3, y: 33.5 }], // Étage du duplex, pas dans les motrices.
    phares: { x: 44, y: 20, ecart: 8, arriere: true },
    ...composition({ unite: 'voiture', minimum: 1, defaut: 1, pas: 73 },
      (n) => [motrice, ...suite(n, duplex), motriceArriere]),
  },
  {
    id: 'vapeur',
    avertisseur: [555],
    nom: 'La vapeur',
    detail: 'Locomotive et rondins',
    vitesse: 90,
    demarrage: 1.9,
    freinage: 1.05,
    cabine: { x: -18, y: 36 },
    fenetres: [],
    phares: { x: 38, y: 28, ecart: 0 },
    ...composition({ unite: 'wagon', minimum: 0, defaut: 1, pas: 70 },
      (n) => [locomotive, ...suite(n, wagon)]),
  },
  {
    id: 'voyageurs',
    avertisseur: [311, 392],
    nom: 'Le régional',
    detail: 'Train de voyageurs',
    vitesse: 110,
    demarrage: 0.85,
    freinage: 0.55,
    cabine: { x: 25, y: 30 },
    // Si la deuxième voiture manque, on voyage en tête.
    fenetres: [{ voiture: 1, x: 0, y: 30 }, { voiture: 0, x: 0, y: 30 }],
    phares: { x: 32, y: 18, ecart: 9, arriere: true },
    ...composition({ unite: 'voiture', minimum: 1, defaut: 2, pas: 74 },
      (n) => n === 1 ? [regionalSeul] : [autorail, ...suite(n - 2, voitureRegionale), regionalArriere]),
  },
  {
    id: 'fret',
    avertisseur: [196, 247],
    nom: 'Le fret',
    detail: 'BB 27000 · Conteneurs',
    vitesse: 75,
    demarrage: 2.4,
    freinage: 1.45,
    cabine: { x: 26, y: 33 },
    fenetres: [],
    phares: { x: 37, y: 24, ecart: 10 },
    ...composition({ unite: 'wagon', minimum: 0, defaut: 1, pas: 70 },
      (n) => [bb27000, ...suite(n, porteConteneurs)]),
  },
  {
    id: 'tramway' as const,
    avertisseur: [845],
    nom: 'Le tramway',
    detail: 'Ligne T1 · Centre-ville',
    vitesse: 82,
    demarrage: 0.65,
    freinage: 0.45,
    cabine: { x: 23, y: 24 },
    fenetres: [{ voiture: 1, x: 0, y: 25.5 }, { voiture: 0, x: 1, y: 25.5 }],
    phares: { x: 33, y: 14, ecart: 9, arriere: true },
    ...tramway(vitreJour),
  },
]
export type Rame = (typeof rames)[number]
