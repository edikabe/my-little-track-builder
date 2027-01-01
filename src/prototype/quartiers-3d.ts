import { enneigement } from './neige.ts'
import * as THREE from 'three'
import { atelier } from './jouets.ts'

import { batiment } from '../atelier/batiment.ts'
import type { Architecture } from './architecture.ts'

type Kit = ReturnType<typeof atelier>
const cotes = [-1, 1]
const neige = 0xf6fcff, bois = 0x84472d

function champ({ bloc, cyl, pose, groupe }: Kit, vert = false) {
  // Socle au ras du sol. Les deux cultures ont exactement le même pas de rang.
  bloc(0, 0.9, 0, 176, 1.8, 92, vert ? 0x996236 : 0xd89039, 0.9)
  if (vert) {
    // De petites touffes se rejoignent sur chaque butte.
    const feuille = new THREE.SphereGeometry(1, 8, 3, 0, 2 * Math.PI, 0, Math.PI / 2).scale(6, 3.5, 4.5)
    for (let i = -4; i <= 4; i++) {
      bloc(0, 2.4, i * 10, 168, 3, 9.2, 0x559739, 1)
      for (let j = -7; j <= 7; j++)
        pose(feuille.clone(), j * 11, 3.7, i * 10, i % 2 ? 0x6eba42 : 0x92cd51)
    }
  } else {
    const tons = [0xffce46, 0xffdf62, 0xffc635]
    for (let i = 0; i < 9; i++) bloc(-9, 3.5, (i - 4) * 10, 152, 6, 9.4, tons[i % 3], 3)
    // Une bande de chaume en bout de champ, sans couper les sillons à mi-longueur.
    bloc(76, 1.8, 0, 18, 1, 86, 0xf0b750)
    for (const z of [-29, -7, 27]) {
      cyl(76, 8.5, z, 6, 13, 0xffbc2b, 'z')
      for (const s of cotes) {
        cyl(76, 8.5, z + s * 4, 6.3, 1.3, 0xcb7523, 'z')
        cyl(76, 8.5, z + s * 6.5, 4, 0.6, 0xffdf68, 'z')
      }
    }
  }
  for (const z of [-40, -20, 0, 20, 40]) bloc(-85, 7, z, 3.5, 14, 3.5, bois, 1)
  for (const y of [6, 12]) bloc(-85, y, 0, 2.5, 2.5, 82, 0xf2bc73)
  return groupe()
}

function dome(kit: Kit, x: number, z: number, rx: number, h: number, rz: number, couleur: number) {
  const forme = new THREE.SphereGeometry(1, 24, 10, 0, 2 * Math.PI, 0, Math.PI / 2)
  kit.pose(forme.scale(rx, h, rz), x, 0, z, couleur)
}

function rocher(kit: Kit, x: number, z: number, taille: number) {
  const forme = new THREE.DodecahedronGeometry(1).rotateY(x).scale(taille, taille * 0.8, taille)
  kit.pose(forme, x, taille * 0.8, z, 0xa2a6b0)
}

function pic(kit: Kit) {
  dome(kit, 0, 0, 60, 13, 49, 0x89bb50)
  // La crête penche et la limite des neiges serpente d’une arête à l’autre.
  // Roche et neige partagent exactement le même contour à la jonction.
  const limite = 0.7
  function sommet(x: number, z: number, rayon: number, hauteur: number, devers: number, roche: number) {
    function etage(bas: number, haut: number, couleur: number) {
      const forme = new THREE.CylinderGeometry(1 - haut, 1 - bas, 1, 10, 1, true).toNonIndexed()
      const { position, uv } = forme.attributes
      for (let i = 0; i < position.count; i++) {
        const angle = uv.getX(i) * 2 * Math.PI
        let t = position.getY(i) > 0 ? haut : bas
        if (t === limite) t += 0.07 * Math.cos(5 * angle) + 0.06 * Math.sin(3 * angle + z)
        const r = rayon * (1 - t) ** 0.77 * (0.94 + 0.11 * Math.sin(3 * angle + x))
        position.setXYZ(i, t * devers + r * Math.sin(angle), t * hauteur, r * Math.cos(angle))
      }
      forme.computeVertexNormals()
      kit.pose(forme, x, 4, z, couleur)
    }
    etage(0, limite, roche)
    etage(limite, 0.94, neige)
    etage(0.94, 1, neige)
  }
  sommet(-5, -6, 38, 101, 9, 0x8c95ab)
  sommet(-29, 6, 23, 62, -5, 0x75849b)
  sommet(24, 9, 28, 72, 4, 0xa3a5b7)
  rocher(kit, -16, 33, 11)
  rocher(kit, 0, 37, 7)
  rocher(kit, 44, -15, 9)
  return kit.groupe()
}

function colline(kit: Kit) {
  dome(kit, -7, -3, 48, 36, 43, 0x79c74b)
  dome(kit, 21, 9, 31, 22, 32, 0xa3d84d)
  rocher(kit, -27, 31, 9)
  rocher(kit, -14, 39, 6)
  rocher(kit, 40, -14, 8)
  rocher(kit, -29, -35, 7)
  return kit.groupe()
}

export function quartiers() {
  const verre = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb837, emissiveIntensity: 0 })
  const kit = atelier()
  const modeles = {
    champ: champ(kit),
    champVert: champ(kit, true),
    pic: pic(kit),
    colline: colline(kit),
  }
  const enneiger = enneigement(...Object.values(modeles))
  return {
    modeles,
    construire: (bati: Architecture) => batiment(bati, verre),
    eclairer(nuit: boolean, hiver = false) {
      enneiger(hiver)
      verre.emissiveIntensity = nuit ? 1 : 0
    },
  }
}
