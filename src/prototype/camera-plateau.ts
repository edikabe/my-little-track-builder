import { OrthographicCamera, type Vector3 } from 'three'

export const inclinaisonMax = Math.PI * 0.39

export function cameraPlateau() {
  return new OrthographicCamera(-1, 1, 1, -1, 1, 6000)
}

// En orthographique, reculer dans l’axe ne change ni le cadrage ni le zoom.
// Garder aussi les rails devant l’origine des rayons de sélection.
export function ajusterProfondeur(camera: OrthographicCamera, cible: Vector3) {
  const { position, view } = camera
  const distance = position.distanceTo(cible)
  const decalage = view?.enabled ? Math.abs(view.offsetY / view.fullHeight) : 0
  const demiHauteur = (camera.top - camera.bottom) * (0.5 + decalage) / camera.zoom
  const tangente = Math.hypot(position.x - cible.x, position.z - cible.z) / (position.y - cible.y)
  // Réserver de la place au relief au-dessus et au-dessous du tapis.
  const recul = Math.max(1600, demiHauteur * tangente + 1000)
  if (Math.abs(distance - recul) < 0.001 && Math.abs(camera.far - 2 * recul) < 0.001) return
  position.sub(cible).setLength(recul).add(cible)
  camera.far = 2 * recul
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
