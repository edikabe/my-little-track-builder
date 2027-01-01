import * as THREE from 'three'
import type { Rame } from './rames.ts'
import type { parcours } from './train.ts'
import { rad } from './gamme.ts'
import { realisation, tangente, type Exterieur } from './plans.ts'

export type Place = 'conducteur' | 'gauche' | 'droite' | Exterieur
type Parcours = ReturnType<typeof parcours>

export function fenetreDisponible(rame: Rame, trajet?: Parcours) {
  return rame.fenetres.find(({ voiture }) => voiture < rame.reculs.length && trajet?.tient(rame.reculs[voiture]))
}

// Le décor reste sur le calque 0. Une vitre de ces jouets est peinte :
// ne masquer que la caisse occupée, pas le reste du train dans les virages.
export const calqueVoiture = (indice: number) => 1 + indice

export function cameraTrain() {
  const camera = new THREE.PerspectiveCamera(70, 1, 1, 4000)
  const plans = realisation(camera)
  const regard = new THREE.Vector3()
  const siege = new THREE.Quaternion(), inclinaison = new THREE.Euler(0, 0, 0, 'YXZ')
  let precedent: Place | undefined
  let champInterieur = camera.fov, champExterieur = camera.fov

  function focale() {
    camera.fov = precedent === 'cinema' || precedent === 'poursuite' ? champExterieur : champInterieur
    camera.updateProjectionMatrix()
  }

  function dimensionner(largeur: number, hauteur: number) {
    camera.aspect = largeur / hauteur
    // Garder les deux rainures dans le champ, sans étirer les bords sur tablette paysage.
    champInterieur = THREE.MathUtils.clamp(2 * Math.atan(1.3 / camera.aspect) / rad, 52, 94)
    // En paysage sur téléphone les commandes occupent le haut et le bas de l'image.
    const minimum = hauteur <= 545 && largeur <= 880 ? 72 : 48
    champExterieur = THREE.MathUtils.clamp(2 * Math.atan(0.82 / camera.aspect) / rad, minimum, 92)
    focale()
  }

  // Dans une épingle, le milieu de la voie n’est pas le centre de la rame.
  // Reculer juste assez pour garder les deux bouts de chaque caisse en champ,
  // sans changer le cap du plan ni compter les wagons restés au dépôt.
  const inverse = new THREE.Quaternion(), bout = new THREE.Vector3()
  function cadrer(voitures: THREE.Group[]) {
    inverse.copy(camera.quaternion).invert()
    const pente = Math.tan(camera.fov * rad / 2)
    let recul = 0
    for (const voiture of voitures) {
      if (!voiture.visible) continue
      for (const x of [-40, 40]) {
        bout.set(x, 22, 0).applyQuaternion(voiture.quaternion).add(voiture.position)
        bout.sub(camera.position).applyQuaternion(inverse)
        const demiChamp = Math.max((Math.abs(bout.x) + 26) / camera.aspect, Math.abs(bout.y) + 26)
        recul = Math.max(recul, bout.z + 26 + demiChamp / pente)
      }
    }
    if (recul) camera.translateZ(recul)
  }

  function suivre(
    place: Place, rame: Rame, voitures: THREE.Group[], trajet: Parcours, secondes = 0, reduire = false,
  ) {
    if (precedent !== place) {
      precedent = place
      plans.couper()
      focale()
    }
    camera.layers.enableAll()
    if (place === 'poursuite' || place === 'cinema') {
      const longueur = trajet.reculQueue()
      plans.filmer(place, trajet, longueur, secondes, reduire)
      cadrer(voitures)
      return
    }
    const fenetre = place === 'conducteur' ? undefined : fenetreDisponible(rame, trajet)
    const indice = fenetre?.voiture ?? 0
    const voiture = voitures[indice]
    const { x, y } = fenetre ?? rame.cabine
    const cote = place === 'gauche' ? -1 : 1
    camera.layers.disable(calqueVoiture(indice))
    // Adoucir aussi le déport des yeux par rapport à l'essieu. Aux tangentes
    // courbe/droite, décaler seulement le regard laisse un à-coup de parallaxe.
    const centre = -rame.reculs[indice]
    tangente(trajet, centre, 27, regard)
    const pose = trajet.devant(centre)
    const cap = Math.atan2(regard.x, -regard.z)
    const lacet = THREE.MathUtils.euclideanModulo(pose.cap * rad - cap + Math.PI, 2 * Math.PI) - Math.PI
    const pente = Math.asin(regard.y) - (pose.pente ?? 0)
    // Corriger l'orientation locale du siège sans modifier le modèle du train.
    inclinaison.setFromQuaternion(voiture.quaternion)
    if (Math.abs(lacet) > 1e-9) inclinaison.y += lacet
    inclinaison.z += pente
    siege.setFromEuler(inclinaison)
    camera.position.set(x, y, fenetre ? cote * 13 : 0).applyQuaternion(siege).add(voiture.position)
    if (fenetre) {
      regard.set(0, 0, cote).applyQuaternion(siege)
    } else {
      tangente(trajet, 36, 62, regard)
    }
    // La tête reste droite en pente et le conducteur regarde toujours vers le nez,
    // même en marche arrière. Pas de demi-tour brutal en bout de voie.
    camera.lookAt(regard.add(camera.position))
    camera.rotateX((fenetre ? -9 : -17) * rad)
  }
  function quitter() {
    precedent = undefined
  }
  return { camera, dimensionner, suivre, quitter, planSuivant: plans.suivant }
}
