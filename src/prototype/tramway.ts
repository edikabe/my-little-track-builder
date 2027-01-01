import * as THREE from 'three'
import { atelier, chassis } from './jouets.ts'
import { composition, suite } from './composition.ts'

const prune = 0x43297e, violet = 0x8151ea, creme = 0xfff8e6, orange = 0xff8a26
const nuit = 0x192644, acier = 0x536585, verre = 0x419dc8, reflet = 0xb3f4ff
const cotes = [-1, 1]

// Chaque soufflet appartient à la caisse qui suit : pas de bout d'accordéon
// suspendu dans le vide quand une voie courte ne reçoit que la motrice.
const ancrage = new THREE.Vector3(14, 21, 0)
const axe = new THREE.Vector3(1, 0, 0), direction = new THREE.Vector3()
const longueur = 24
function soufflet() {
  const { bloc, groupe } = atelier()
  bloc(0, 0, 0, longueur, 21, 22, nuit, 2)
  for (let x = -9; x <= 9; x += 3) bloc(x, 0, 0, 1.6, 23, 24, acier, 0.8)
  const plis = groupe()
  plis.name = 'soufflet'
  plis.position.set(ancrage.x + longueur / 2, ancrage.y, 0)
  return plis
}

// Dans le repère de la caisse suiveuse, étirer les plis entre les deux
// ancrages, même quand les caisses n'ont pas encore pris la même pente.
function articuler(voitures: THREE.Object3D[]) {
  for (let i = 1; i < voitures.length; i++) {
    const voiture = voitures[i]
    if (!voiture.visible) continue
    const plis = voiture.getObjectByName('soufflet')!
    voitures[i - 1].localToWorld(direction.set(-ancrage.x, ancrage.y, 0))
    voiture.worldToLocal(direction).sub(ancrage)
    plis.position.copy(ancrage).addScaledVector(direction, 0.5)
    plis.scale.x = direction.length() / longueur
    plis.quaternion.setFromUnitVectors(axe, direction.normalize())
  }
}

function caisse(vitreJour: THREE.MeshLambertMaterial, place: 'tete' | 'pantographe' | 'milieu' | 'queue') {
  const milieu = place === 'milieu' || place === 'pantographe'
  const vitres = atelier(vitreJour)
  const { bloc, cyl, groupe } = chassis(milieu ? [-11, 11] : [-13, 16], 5, milieu ? 38 : 44, prune)
  const x = milieu ? 0 : 3, l = milieu ? 39 : 51
  // Plancher bas, jupe colorée et bandeau vitré continu.
  bloc(x, 21, 0, l, 26, 31, creme, 3.5)
  bloc(x, 12, 0, l + 0.6, 10, 31.6, violet, 3)
  bloc(x, 25.5, 0, l + 0.4, 15, 31.5, nuit, 3)
  bloc(x - 0.5, 34, 0, l - 0.5, 4, 31.8, violet, 2)
  for (const s of cotes) {
    bloc(x, 9.5, s * 15.6, l - 5, 2.5, 1, prune)
    for (const vitre of milieu ? [-11, 0, 11] : [1, 12, 22]) {
      vitres.bloc(vitre, 25.5, s * 15.8, vitre === 22 ? 7 : 9.5, 11.6, 0.9, verre)
      bloc(vitre - 1, 29, s * 16.3, 4, 1, 0.4, reflet, 0.2)
    }
    if (milieu) {
      // Macaron de ligne sur les deux flancs.
      cyl(0, 13, s * 15.9, 4.2, 0.9, prune, 'z')
      bloc(0, 15, s * 16.4, 5, 1.3, 0.5, creme)
      bloc(0, 12.5, s * 16.4, 1.4, 4, 0.5, creme)
    } else {
      // Portes doubles jusqu'au marchepied, joint noir au milieu.
      bloc(-13, 20, s * 15.8, 15.8, 24, 1, nuit, 0.5)
      for (const battant of [-16.7, -9.3]) {
        bloc(battant, 20, s * 16.3, 6.7, 23, 0.7, orange)
        bloc(battant, 23, s * 16.7, 4.6, 13, 0.6, nuit)
        vitres.bloc(battant, 23, s * 17, 3.5, 11.5, 0.4, verre)
      }
      bloc(-13, 8, s * 16.2, 16, 1.4, 2, creme)
    }
  }
  if (place === 'pantographe') {
    // Un seul pantographe en losange, assez bas pour passer sous le petit pont.
    bloc(0, 36.5, 0, 24, 2, 19, acier, 1)
    for (const s of cotes) {
      for (const z of [-5, 5]) {
        bloc(5 * s, 41, z, 12, 1.6, 1.6, nuit, 0.7, s * 0.55)
        bloc(5 * s, 47, z, 12, 1.6, 1.6, nuit, 0.7, -s * 0.55)
      }
      cyl(10 * s, 44, 0, 1.6, 13, orange, 'z')
    }
    bloc(0, 50.2, 0, 3, 1.8, 23, acier, 0.8)
  } else if (!milieu) {
    bloc(-5, 36.5, 0, 22, 3.5, 21, creme, 1.6)
    for (const u of [-10, -6, -2, 2]) bloc(u, 38.3, 0, 2, 0.8, 13, acier)
    // Grand pare-brise incliné, girouette T1 et feux en amande.
    bloc(28, 24.5, 0, 5, 20, 28, nuit, 2.5, 0.15)
    bloc(30.8, 23.8, 0, 1, 11, 24, 0x215682, 0.5, 0.15)
    bloc(31, 26.5, 0, 0.7, 1.1, 19, verre, 0.3, 0.15)
    const ambre = 0xffcb43
    vitres.bloc(30, 33, 2.5, 0.8, 1, 4.2, ambre)
    vitres.bloc(30.3, 31.3, 2.5, 0.8, 3.6, 1.1, ambre, 0.3, 0.15)
    vitres.bloc(30.2, 31.6, -3, 0.8, 4.2, 1.1, ambre, 0.3, 0.15)
    vitres.bloc(30, 32.7, -2, 0.8, 1.1, 1.6, ambre)
    bloc(28, 12, 0, 5.2, 8, 27, violet, 2.6)
    for (const s of cotes) {
      bloc(30.5, 14, s * 9, 3, 5.5, 8, nuit, 1.5)
      bloc(32, 14, s * 9, 1.5, 2.7, 6, place === 'queue' ? 0xff4356 : 0xfff3b4)
    }
  }
  const corps = groupe().add(vitres.groupe())
  if (place === 'queue') corps.rotation.y = Math.PI
  const voiture = new THREE.Group().add(corps)
  if (place !== 'tete') voiture.add(soufflet())
  return voiture
}

export function tramway(vitreJour: THREE.MeshLambertMaterial) {
  const tete = () => caisse(vitreJour, 'tete'), queue = () => caisse(vitreJour, 'queue')
  const pantographe = () => caisse(vitreJour, 'pantographe'), milieu = () => caisse(vitreJour, 'milieu')
  return composition({ unite: 'caisse', minimum: 3, defaut: 3, pas: 52, articuler },
    (n) => [tete, pantographe, ...suite(n - 3, milieu), queue])
}
