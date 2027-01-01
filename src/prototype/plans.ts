import { type PerspectiveCamera, Vector3 } from 'three'
import type { parcours } from './train.ts'
import type { Pose } from './gamme.ts'

export type Exterieur = 'poursuite' | 'cinema'
type Parcours = ReturnType<typeof parcours>

// La corde s'oriente graduellement, dès avant l'entrée en courbe et jusqu'à
// la sortie. Aucun retard accumulé, même à faible cadence ou après une pause.
export function tangente(voie: Parcours, centre: number, rayon: number, axe: Vector3) {
  const a = voie.devant(centre - rayon), b = voie.devant(centre + rayon)
  return axe.set(b.x - a.x, (b.z ?? 0) - (a.z ?? 0), a.y - b.y).normalize()
}

function point(p: Pose, cible: Vector3) {
  return cible.set(p.x, (p.z ?? 0) + 29, -p.y)
}

// Trois prises de vues : caméra sur le talus, travelling de trois quarts
// puis vue aérienne. Tout est cadencé par le temps du train, pas une minuterie.
export function realisation(camera: PerspectiveCamera) {
  const cible = new Vector3(), axe = new Vector3(), perche = new Vector3()
  let plan = 0, duree = 0, installer = true
  const fixe = new Vector3()
  function couper(numero = 0) {
    plan = numero
    duree = 0
    installer = true
  }
  function suivant() {
    couper((plan + 1) % 3)
  }
  function placer(voie: Parcours, milieu: number) {
    if (plan === 0) {
      // Un pivot fixe à l'extérieur du virage, un peu en avant du convoi.
      const lieu = milieu + (voie.recule() ? -180 : 180)
      point(voie.devant(lieu), fixe)
      tangente(voie, lieu, 225, axe).setY(0).normalize()
      const cote = (cible.x - fixe.x) * axe.z - (cible.z - fixe.z) * axe.x
      perche.set(axe.z, 0, -axe.x).multiplyScalar(cote > 0 ? -182 : 182)
      perche.y = 195
    } else {
      tangente(voie, milieu, 92, axe).setY(0).normalize()
      if (plan === 1) perche.set(-axe.z * 166, 136, axe.x * 166).addScaledVector(axe, 146)
      else perche.set(axe.x * 55, 390, axe.z * 55)
    }
  }
  function filmer(mode: Exterieur, voie: Parcours, longueur: number, secondes: number, reduire: boolean) {
    const milieu = -longueur / 2
    point(voie.devant(milieu), cible)
    // Même cadrage utile sur un téléphone posé à la verticale.
    const recul = Math.max(1, 0.67 / camera.aspect)
    if (mode === 'poursuite') {
      // Suivre l'axe du convoi plutôt que le nez : dans une épingle, les
      // dernières voitures n'ont pas encore tourné. Garder cet axe en reculant.
      tangente(voie, milieu - 30, 104, axe).setY(0).normalize()
      perche.set(axe.z * 38, 135 + longueur * 0.34, -axe.x * 38)
      perche.addScaledVector(axe, -152 - longueur * 0.5)
      camera.position.copy(cible).addScaledVector(perche, recul)
      cible.addScaledVector(axe, -6)
    } else {
      if (!reduire) duree += secondes
      if (duree >= 3.8) suivant()
      if (installer) {
        placer(voie, milieu)
        installer = false
      }
      camera.position.copy(plan === 0 ? fixe : cible).addScaledVector(perche, recul)
      // Sur les grandes lignes, le train ne doit pas disparaître dans la brume,
      // notamment si la réduction des animations bloque les coupes automatiques.
      if (plan === 0) {
        axe.subVectors(camera.position, cible).setY(0)
        const distance = axe.length()
        if (distance > 380) camera.position.addScaledVector(axe, 380 / distance - 1)
      }
    }
    camera.lookAt(cible)
  }
  return { filmer, couper, suivant }
}
