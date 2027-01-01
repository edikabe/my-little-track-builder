import * as THREE from 'three'
import type { Rame } from './rames.ts'

export const meteos = ['clair', 'couvert', 'pluie', 'neige'] as const
export type Meteo = (typeof meteos)[number]

// Une source pour les ombres, une lumière diffuse pour garder les rainures lisibles.
export function lumiere(scene: THREE.Scene) {
  const soleil = new THREE.DirectionalLight()
  soleil.position.set(-350, 720, 240)
  const ciel = new THREE.HemisphereLight()
  scene.add(soleil, ciel)
  function regler(meteo: Meteo, nuit: boolean) {
    const direct = { clair: 2.05, couvert: 0.62, pluie: 0.38, neige: 1.15 }
    const diffuse = { clair: 1.64, couvert: 2.12, pluie: 1.7, neige: 2.05 }
    soleil.color.setHex(nuit ? 0xb9cfff : meteo === 'clair' ? 0xfff1d2 : 0xe7f4ff)
    soleil.intensity = direct[meteo] * (nuit ? 0.42 : 1)
    ciel.color.setHex(nuit ? 0x96a6f2 : meteo === 'clair' ? 0xfffaff : 0xd4e7ff)
    ciel.groundColor.setHex(nuit ? 0x716597 : meteo === 'clair' ? 0xe9d8bb : 0xccd0db)
    ciel.intensity = diffuse[meteo] * (nuit ? 0.67 : 1)
  }
  regler('clair', false)
  return { soleil, regler }
}

// Halo doux pour les petits feux, sans passe de post-traitement sur tout l’écran.
function degrade() {
  const n = 64
  const pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot((i % n) - 31.5, Math.floor(i / n) - 31.5) / 32
    pixels.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 3], 4 * i)
  }
  const texture = new THREE.DataTexture(pixels, n, n)
  texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}
const disque = degrade()
export function halo(taille: number, couleur = 0xffc252) {
  const reflet = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: disque,
      color: couleur,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  reflet.scale.setScalar(taille)
  return reflet
}

// Le projecteur suit la pente et le cap de la motrice, sans entrer dans son
// gabarit ni modifier les modèles partagés avec la galerie.
export function phares(scene: THREE.Scene) {
  const groupe = new THREE.Group()
  const faisceau = new THREE.SpotLight(0xffe6a3, 15800, 185, 0.5, 0.72)
  const gauche = halo(28, 0xffedac),
    droite = gauche.clone()
  groupe.add(faisceau, faisceau.target, gauche, droite)
  const rouge = halo(20, 0xff273b)
  const arriere = new THREE.Group().add(rouge, rouge.clone())
  groupe.visible = arriere.visible = false
  scene.add(groupe, arriere)
  return (nuit: boolean, rame: Rame, voitures: THREE.Group[], enCabine = false) => {
    const tete = voitures[0],
      queue = voitures[voitures.length - 1]
    groupe.visible = nuit && tete.visible
    arriere.visible = groupe.visible && !!rame.phares.arriere && queue.visible
    if (!groupe.visible) return
    groupe.position.copy(tete.position)
    groupe.quaternion.copy(tete.quaternion)
    const { x, y, ecart } = rame.phares
    faisceau.position.set(x, y, 0)
    faisceau.target.position.set(x + 75, 0, 0)
    // Le conducteur voit le faisceau sur les rails, pas l'éclat des ampoules.
    gauche.position.set(x, y, ecart)
    gauche.visible = !enCabine
    droite.visible = !enCabine && ecart !== 0
    droite.position.set(x, y, -ecart)
    if (arriere.visible) {
      arriere.position.copy(queue.position)
      arriere.quaternion.copy(queue.quaternion)
      arriere.children[0].position.set(-x, y, ecart)
      arriere.children[1].position.set(-x, y, -ecart)
    }
  }
}
