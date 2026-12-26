import * as THREE from 'three'
import { atelier } from './jouets.ts'
import { halo } from './eclairage.ts'
import { demiRoute, passageAutomatique } from './passage.ts'
import { profil, type Rail } from './reseau.ts'
import type { parcours } from './train.ts'

const creme = 0xfff6d8, rouge = 0xeb372f, nuit = 0x24364a
const hauteur = profil.hauteur
const bord = profil.largeur / 2
const pente = Math.atan((hauteur - 2) / 40)

// Une demi-route, dans le sens de circulation (+X). Sa jumelle est tournée de 180°.
function construire() {
  const kit = atelier()
  const { bloc, cyl, groupe } = kit
  const bitume = 0x55647a
  const rampe = 40 / Math.cos(pente)
  const plat = demiRoute - bord - 40
  const centre = -demiRoute + plat / 2
  bloc(centre, 1, 0, plat, 2, 48, bitume)
  bloc(-bord - 20, hauteur / 2, 0, rampe + 0.4, 2, 48, bitume, 0.25, pente)
  for (const z of [-22, 22]) {
    bloc(centre, 2.1, z, plat, 0.5, 1.5, creme)
    bloc(-bord - 20, hauteur / 2 + 1.1, z, rampe, 0.5, 1.5, creme, 0.15, pente)
  }
  for (let x = -103; x < -60; x += 16) bloc(x, 2.2, 0, 9, 0.5, 1.4, creme)
  bloc(-42, hauteur - 5.2, 11, 3, 0.6, 19, creme, 0.15, pente)
  for (const z of [-27, 27]) {
    for (const x of [-98, -68]) {
      cyl(x, 4, z, 1.8, 8, creme, 'y')
      cyl(x, 6, z, 1.9, 2.4, rouge, 'y')
    }
  }
  // Laisser les deux rainures du bois libres au milieu de la chaussée.
  const gorge = profil.rainures
  const cote = (gorge.entraxe + gorge.largeurOuverture) / 2
  bloc(-(bord + cote) / 2, hauteur + 0.1, 0, bord - cote, 0.4, 48, bitume, 0.1)
  const milieu = (gorge.entraxe - gorge.largeurOuverture) / 2
  bloc(-milieu / 2, hauteur + 0.1, 0, milieu, 0.4, 48, bitume, 0.1)
  bloc(-34, 7, 27, 13, 14, 11, nuit, 1.2)
  bloc(-34, 17, 27, 9, 11, 9, 0xffb12e, 1.5)
  cyl(-34, 20, 27, 3.2, 11, nuit, 'x')
  cyl(-45, 17, 27, 1.65, 34, nuit, 'y')
  bloc(-45, 32, 27, 6, 11, 17, nuit, 2)
  for (const z of [23, 31]) cyl(-45, 32, z, 3.2, 7, 0x741d2a, 'x')
  // Croix de Saint-André, blanche à bouts rouges.
  for (const angle of [-0.58, 0.58]) {
    const croix = new THREE.BoxGeometry(2, 3.5, 17).rotateX(angle)
    kit.pose(croix, -45, 42, 27, creme)
    for (const s of [-1, 1]) {
      kit.pose(new THREE.BoxGeometry(2.2, 3.6, 3).rotateX(angle), -45,
        42 - s * 7 * Math.sin(angle), 27 + s * 7 * Math.cos(angle), rouge)
    }
  }
  const route = groupe()
  for (let i = 0; i < 6; i++) bloc(2.25 + 4.5 * i, 0, 0, 4.55, 4.5, 4.5, i % 2 ? rouge : creme)
  // Un catadioptre jaune reste repérable en vue du dessus.
  cyl(25, 0, 0, 2.9, 5, 0xffc333, 'z')
  const lisse = groupe()
  const feu = new THREE.Mesh(new THREE.SphereGeometry(3.6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff2415 }))
  feu.add(halo(34, 0xff2510))
  return { route, lisse, feu, autos: [voiture(0xffbf20), voiture(0x20aed2)] }
}

function voiture(couleur: number) {
  const { bloc, cyl, groupe } = atelier()
  bloc(0, 5, 0, 23, 6.5, 14, couleur, 1.8)
  bloc(-1, 9, 0, 14, 6, 12, 0x285574, 1.8)
  bloc(-1, 12, 0, 12, 2, 11.6, couleur, 0.9)
  for (const s of [-1, 1]) {
    bloc(0, 9.5, s * 6, 1.5, 5, 0.6, couleur)
    bloc(11.4, 5.5, s * 4, 1, 2, 3, creme)
    bloc(-11.4, 5.5, s * 4, 1, 2, 3, rouge)
    for (const x of [-7, 7]) {
      cyl(x, 3, s * 7, 3, 2, nuit, 'z')
      cyl(x, 3, s * 8, 1.4, 0.5, creme, 'z')
    }
  }
  return groupe()
}

let modeles: ReturnType<typeof construire> | undefined
export function installerPassage(rail: Rail, support: THREE.Group) {
  const { route, lisse, feu, autos } = modeles ??= construire()
  const centre = new THREE.Group()
  centre.position.z = -rail.piece.trajets[0].longueur / 2
  support.add(centre)
  const voies = autos.map((modele, i) => {
    const voie = route.clone()
    voie.rotation.y = Math.PI * i
    const pivot = new THREE.Group()
    pivot.position.set(-34, 20, 27)
    pivot.rotation.y = Math.PI / 2
    const bras = lisse.clone()
    pivot.add(bras)
    const auto = modele.clone()
    const feux = [23, 31].map((z) => {
      const lampe = feu.clone()
      lampe.position.set(-48.7, 33.5, z)
      voie.add(lampe)
      return lampe
    })
    voie.add(pivot, auto)
    centre.add(voie)
    return { bras, auto, feux }
  })
  centre.traverse((objet) => {
    if (objet instanceof THREE.Mesh) objet.castShadow = objet.receiveShadow = true
  })
  const avancer = passageAutomatique()
  let temps = 0
  return (dt: number, trajet: ReturnType<typeof parcours> | undefined, reduit: boolean) => {
    const approche = trajet?.distancePassage(rail) ?? Infinity
    const derriere = trajet?.distancePassage(rail, trajet.recule() ? 1 : -1) ?? Infinity
    const { fermeture, rouge, voitures } = avancer(dt, approche, derriere)
    temps += dt
    voies.forEach(({ bras, auto, feux }, i) => {
      bras.rotation.z = (1 - fermeture) * 1.22
      feux.forEach((lampe, j) => { lampe.visible = rouge && (reduit || Math.floor(temps * 3) % 2 === j) })
      const x = reduit ? -60 : voitures[i]
      const distance = Math.abs(x)
      auto.position.set(x, hauteur - Math.min(10, Math.max(0, distance - bord) / 4), 11)
      auto.rotation.z = distance > bord && distance < bord + 40 ? -Math.sign(x) * pente : 0
      auto.scale.setScalar(Math.min(1, (demiRoute - distance) / 15))
    })
  }
}
