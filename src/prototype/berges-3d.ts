import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import type { Sol } from './chemins.ts'
import { largeurRive, type CoursEau, type Lit, type Tablier } from './cours-eau.ts'
import { libre } from './implantation.ts'
import type { Niveau } from './souterrains.ts'

export const surface = -6
type Section = Sol & { nx: number; nz: number }
const demiCercle = 12
const teintes = {
  ville:      [0x207ea6, 0x32acc5, 0x8cdfd8],
  campagne:   [0x179ba9, 0x33c6c1, 0x9be6c7],
  montagne:   [0x188cc8, 0x43cdec, 0xb9f9f8],
  village:    [0x158fbf, 0x36c0d8, 0x90ece1],
  peripherie: [0x268eac, 0x45bebd, 0xbce9b8],
}
function point(p: Section, d: number, y: number): Niveau {
  return { x: p.x + p.nx * d, y, z: p.z + p.nz * d }
}

// Même contour pour l’ouverture du tapis et pour ses parois. Deux demi-cercles
// ferment le plan d’eau là où un obstacle ou la fin du paysage arrête le tracé.
function contour({ normale, coupes }: Lit, fermerDebut = true) {
  const { x, z } = normale
  function arrondi(p: typeof coupes[number], sens: number) {
    return Array.from({ length: demiCercle - 1 }, (_, i) => {
      const a = (i + 1) * Math.PI / demiCercle
      return { ...p, nx: sens * (x * Math.cos(a) + z * Math.sin(a)), nz: sens * (z * Math.cos(a) - x * Math.sin(a)) }
    })
  }
  return [
    ...coupes.map((p) => ({ ...p, nx: x, nz: z })),
    ...arrondi(coupes.at(-1)!, 1),
    ...coupes.map((p) => ({ ...p, nx: -x, nz: -z })).reverse(),
    ...(fermerDebut ? arrondi(coupes[0], -1) : []),
  ]
}

export function berges(eau: CoursEau) {
  const positions: number[] = [], couleurs: number[] = []
  const rgb = new Color()
  function sommet(p: Niveau, couleur: number) {
    positions.push(p.x, p.y, p.z)
    rgb.setHex(couleur)
    couleurs.push(rgb.r, rgb.g, rgb.b)
  }
  function face(a: Niveau, b: Niveau, c: Niveau, d: Niveau, interieur: number, exterieur = interieur) {
    sommet(a, interieur); sommet(b, exterieur); sommet(c, exterieur)
    if (a.x === d.x && a.y === d.y && a.z === d.z) return
    sommet(a, interieur); sommet(c, exterieur); sommet(d, interieur)
  }

  const bord = contour(eau)
  const [profond, eauClaire, ecume] = teintes[eau.univers]
  const canal = eau.univers === 'ville', rocher = eau.univers === 'montagne'
  function profil(p: typeof bord[number]) {
    const r = p.rayon
    // Les berges s’abaissent sous les tabliers, qui ne dépassent jamais
    // le niveau du sol. Les voies et la chaussée ne changent pas de hauteur.
    const haut = p.degage ? (canal ? 0.75 : 0.55) : -0.06
    return [
      point(p, 0, surface),
      point(p, (r - largeurRive) * 0.64, surface),
      point(p, r - largeurRive, surface),
      point(p, r - (canal ? largeurRive : 4), canal ? haut - 0.8 : -2),
      point(p, r - 3, haut),
      point(p, r - 1, haut),
      point(p, r, -0.45),
    ]
  }
  function eauSeule(a: Niveau[], b: Niveau[], gauche = ecume, droite = ecume) {
    face(a[0], a[1], b[1], b[0], profond, eauClaire)
    sommet(a[1], eauClaire); sommet(a[2], gauche); sommet(b[2], droite)
    sommet(a[1], eauClaire); sommet(b[2], droite); sommet(b[1], eauClaire)
  }
  function rive(a: Niveau[], b: Niveau[], i: number) {
    const gres = i % 2 ? 0xd8bc94 : 0xceab84
    const pierre = i % 3 ? 0x97a8a6 : 0xb4bcb0
    face(a[2], a[3], b[3], b[2], canal ? 0x576a78 : rocher ? 0x677c8b : 0xbd905b, canal ? gres : rocher ? pierre : 0xecd58a)
    face(a[3], a[4], b[4], b[3], canal ? 0xffe6b8 : rocher ? pierre : 0xeddb91)
    face(a[4], a[5], b[5], b[4], canal ? gres : rocher ? 0xa2b484 : 0x89c864)
    face(a[5], a[6], b[6], b[5], canal ? 0xb08a6b : 0x659b52)
  }

  const lignes = bord.map(profil)
  const trou: Sol[] = []
  // Sur la rive de retour, les indices se lisent à l’envers. Remplacer
  // seulement la berge : la surface de la rivière reste continue dessous.
  const bouches = new Map(eau.affluents.map(bras => {
    const indice = bras.cote > 0 ? bras.indice : lignes.length - demiCercle - bras.indice
    return [indice - 2, bras]
  }))
  for (let i = 0; i < lignes.length; i++) {
    const a = lignes[i], b = lignes[(i + 1) % lignes.length]
    trou.push(a[4])
    const bras = bouches.get(i)
    if (!bras) {
      eauSeule(a, b)
      rive(a, b, i)
      continue
    }
    const branche = contour(bras, false).map(profil)
    trou.push(...branche.map(ligne => ligne[4]))
    for (let j = 1; j < branche.length; j++) {
      eauSeule(branche[j - 1], branche[j])
      rive(branche[j - 1], branche[j], j)
    }
    // Un éventail de triangles raccorde la première coupe aux quatre
    // segments de la bouche, sans juxtaposer deux trous qui se recouvrent.
    const origine = branche[0][0]
    const teintesBouche = [ecume, eauClaire, profond, eauClaire, ecume]
    function triangle(p: Niveau, q: Niveau, gauche = ecume, droite = ecume) {
      sommet(origine, profond); sommet(q, droite); sommet(p, gauche)
    }
    rive(a, branche[0], i)
    triangle(branche[0][2], a[2])
    for (let j = 0; j < 4; j++) {
      const p = lignes[i + j], q = lignes[i + j + 1]
      eauSeule(p, q, teintesBouche[j], teintesBouche[j + 1])
      triangle(p[2], q[2], teintesBouche[j], teintesBouche[j + 1])
    }
    triangle(lignes[i + 4][2], branche.at(-1)![2])
    rive(branche.at(-1)!, lignes[i + 4], i + 4)
    i += 3
  }

  // Sous les tronçons qui franchissent le lit, prolonger le bois, le bitume
  // ou le chemin par un mince tablier. Suivre aussi les virages en plan.
  function tablier({ points, rayon, rail }: Tablier) {
    const poutre = rail ? 0x21526a : 0x6a7280
    const coupes = points.map((p, i) => {
      const a = points[i - 1] ?? p, b = points[i + 1] ?? p
      const d = Math.hypot(b.x - a.x, b.z - a.z) || 1
      return { ...p, nx: (a.z - b.z) / d, nz: (b.x - a.x) / d }
    })
    for (let i = 1; i < coupes.length; i++) {
      const a = coupes[i - 1], b = coupes[i]
      if (libre(eau.coupes, a.x, a.z, rayon + 10)) continue
      face(point(a, -rayon, -0.34), point(a, rayon, -0.34),
        point(b, rayon, -0.34), point(b, -rayon, -0.34), rail ? 0x3f8291 : 0xe7d9bb)
      for (const s of [-1, 1]) {
        const r = s * rayon
        face(point(a, r, -0.34), point(a, r, -0.85), point(b, r, -0.85), point(b, r, -0.34), 0xffca65)
        face(point(a, r, -0.85), point(a, r, -2.6), point(b, r, -2.6), point(b, r, -0.85), poutre)
      }
    }
  }
  for (const axe of eau.ponts) tablier(axe)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('color', new Float32BufferAttribute(couleurs, 3))
  geo.computeVertexNormals()
  return { geo, trou }
}
