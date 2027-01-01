import * as THREE from 'three'
import { atelier } from './jouets.ts'
import { profil, type Piece } from './gamme.ts'
import { profilVoute, type Pont } from './pont.ts'

const creme = 0xffe6aa, miel = 0xffb52c, corail = 0xe94e39, brique = 0xaa3833
const marine = 0x254967, pin = 0x108467, prairie = 0x77bb4e
const cotes = [-1, 1]

function relief(forme: THREE.Shape, profondeur: number) {
  return new THREE.ExtrudeGeometry(forme, { depth: profondeur, bevelEnabled: false })
}

// Un portique creux de bout en bout, pas un décor posé devant le train.
// À 20 mm de l'axe, le plafond est à 73 mm du sol (61 au-dessus du rail).
function tunnel(longueur: number, retrait: number) {
  const { bloc, cyl, pose, groupe } = atelier()
  const longueurToit = longueur - 2 * retrait
  const centre = -longueur / 2
  const voute = new THREE.Shape()
  voute.moveTo(-41, 0)
  voute.lineTo(-27, 0)
  voute.lineTo(-27, 55)
  voute.absarc(0, 55, 27, Math.PI, 0, true)
  voute.lineTo(27, 0)
  voute.lineTo(41, 0)
  voute.lineTo(41, 78)
  voute.quadraticCurveTo(41, 92, 27, 92)
  voute.lineTo(-27, 92)
  voute.quadraticCurveTo(-41, 92, -41, 78)
  voute.closePath()
  pose(relief(voute, longueurToit - 8), 0, 0, retrait + 4 - longueur, marine)

  for (const cote of cotes) {
    // Une frise en pierres et une clef dorée au-dessus de chaque entrée.
    const z = centre + cote * (longueurToit / 2 - 2.5)
    for (const s of cotes) {
      for (let i = 0; i < 5; i++)
        bloc(s * 32, 5.5 + 11 * i, z, 10, 10.6, 5, i % 2 ? 0xed9965 : creme)
      bloc(s * 33, 54, z, 13, 4, 5, miel)
    }
    for (let i = 0; i < 11; i++) {
      const debut = (i + 0.03) * Math.PI / 11, fin = (i + 0.97) * Math.PI / 11
      const pierre = new THREE.Shape()
      pierre.absarc(0, 0, 27, debut, fin, false)
      pierre.absarc(0, 0, i === 5 ? 39 : 36, fin, debut, true)
      pierre.closePath()
      pose(relief(pierre, 5), 0, 55, z - 2.5, i === 5 ? miel : i % 2 ? 0xed9965 : creme)
    }
    bloc(cote * 41, 8, centre, 4, 16, longueurToit - 9, 0x366680)
    bloc(cote * 40, 74, centre, 5, 6, longueurToit - 9, 0x366680)
    for (let i = -1; i <= 1; i++) {
      const lieu = centre + i * (longueurToit - 12) / 3
      bloc(cote * 41, 42, lieu, 3, 43, 13, 0x366680, 1.5)
      cyl(cote * 42, 43, lieu, 4, 3, miel, 'x')
      bloc(cote * 25.8, 61, lieu, 1.8, 5, 11, 0xffdb65)
    }
  }

  // Au-dessus de la galerie : une petite pinède et deux champignons rouges.
  bloc(0, 91, centre, 77, 12, longueurToit - 9, pin, 5)
  bloc(0, 96, centre, 75, 9, longueurToit - 11, prairie, 4)
  for (const [x, dz, taille] of [[-13, -31, 0.78], [7, 0, 1], [-8, 32, 0.67]]) {
    const z = centre + dz
    cyl(x, 105, z, 4 * taille, 12, 0x875333, 'y')
    for (let i = 0; i < 3; i++)
      cyl(x, 101 + (17 + 12 * i) * taille, z, 1, 26 * taille, [pin, 0x2d9d65, 0x62be65][i], 'y', (18 - i * 3) * taille)
  }
  for (const [x, dz, r] of [[18, 30, 7], [25, 39, 4]]) {
    cyl(x, 103, centre + dz, r * 0.43, 7, creme, 'y')
    pose(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), x, 106, centre + dz, corail)
    cyl(x, 106 + r, centre + dz, r * 0.25, 0.6, creme, 'y')
  }
  return groupe()
}

// Les pierres de parement suivent les mêmes ellipses que le dessous du bloc.
// Seule la tranche extérieure est peinte ; rien ne rétrécit les trois passages.
function viaduc(pont: Pont) {
  const { pose, bloc, groupe } = atelier()
  for (const centre of pont.centres) {
    const voute = profilVoute(pont, centre)
    for (const s of cotes) {
      const x = s * profil.largeur / 2
      for (let i = 0; i < voute.length - 1; i += 4) {
        const points = voute.slice(i, i + 5)
        const forme = new THREE.Shape()
        forme.moveTo(points[0].y, points[0].z)
        for (const p of points.slice(1)) forme.lineTo(p.y, p.z)
        for (const p of points.reverse()) forme.lineTo(centre + (p.y - centre) * 1.16, p.z + 6)
        forme.closePath()
        pose(relief(forme, 1).rotateY(Math.PI / 2), x - 0.5, 0, 0, i % 8 ? creme : 0xd66443)
      }
      for (const sens of cotes) {
        const z = -centre + sens * (pont.ouverture / 2 + 3.2)
        bloc(x, 26, z, 1, 52, 6.4, 0xd66443)
        bloc(x, 50, z, 1.6, 5, 6.4, creme)
      }
    }
  }
  return groupe()
}

// Deux portiques reliés par des câbles paraboliques. Les ancrages reposent
// sur le tablier : pas de pilier caché dans la grande ouverture.
function suspendu(pont: Pont) {
  const { bloc, cyl, pose, groupe } = atelier()
  const sol = pont.hauteur + profil.hauteur
  const milieu = -pont.centre, portee = pont.tablier
  for (const s of cotes) {
    const z = milieu + s * portee / 2
    bloc(0, sol - 7.5, z, 62, 7, 18, brique, 1.5)
    bloc(0, sol + 76, z, 54, 11, 10, corail, 1.5)
    bloc(0, sol + 77, z, 39, 3, 11, creme)
    for (const x of [-25, 25]) {
      bloc(x, sol + 38, z, 10, 92, 12, corail, 1.5)
      bloc(x, sol + 3, z, 10, 16, 16, brique, 1.4)
      bloc(x, sol + 84, z, 13, 5, 15, miel, 1.4)
      cyl(x, sol + 89, z, 3.5, 6, creme, 'y')
    }
    const x = 25 * s
    bloc(s * 22, sol - 6, milieu, 4, 10, portee, corail)
    bloc(s * 24, sol - 5, milieu, 3, 2.5, portee, creme)
    const n = Math.round(portee / 19)
    const fil = (t: number) => new THREE.Vector3(x, sol + 21 + 57 * (2 * t - 1) ** 2, milieu + portee * (t - 0.5))
    for (let i = 1; i <= n; i++) {
      const a = fil((i - 1) / n), b = fil(i / n)
      const cable = new THREE.CylinderGeometry(2.1, 2.1, a.distanceTo(b) + 0.5, 10)
      cable.rotateX(Math.atan2(b.z - a.z, b.y - a.y))
      pose(cable, x, (a.y + b.y) / 2, (a.z + b.z) / 2, miel)
      if (i < n) cyl(x, (b.y + sol - 6) / 2, b.z, 1.1, b.y - sol + 6, creme, 'y')
    }
  }
  return groupe()
}

// Un maillage fusionné par ouvrage, réutilisé par les aperçus et les vignettes.
export function habillage(piece: Piece) {
  const t = piece.trajets[0]
  if (piece.famille === 'tunnel') return tunnel(t.longueur, piece.abords!.retrait)
  if (piece.famille === 'viaduc') return viaduc(t.pont!)
  if (piece.famille === 'suspendu') return suspendu(t.pont!)
}
