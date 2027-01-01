import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { ajusterProfondeur, cameraPlateau, inclinaisonMax } from '../src/prototype/camera-plateau.ts'

for (const zoom of [0.55, 0.21]) {
  test(`le sol reste visible jusqu’aux deux bords à inclinaison maximale (zoom ${zoom})`, () => {
    const camera = cameraPlateau()
    const cible = new Vector3(100, 8, -50)
    camera.position.setFromSphericalCoords(Math.hypot(440, 1210, 980), inclinaisonMax, 0.4).add(cible)
    camera.lookAt(cible)
    Object.assign(camera, { left: -635, right: 635, top: 435, bottom: -435, zoom })
    camera.setViewOffset(1270, 870, 0, 60, 1270, 870)
    ajusterProfondeur(camera, cible)
    const direction = camera.getWorldDirection(new Vector3())
    for (const y of [-1, 1]) {
      const sol = new Vector3(0, y, 0).unproject(camera)
      sol.addScaledVector(direction, -sol.y / direction.y)
      const profondeur = sol.project(camera).z
      assert.ok(Math.abs(profondeur) <= 1, `bord ${y} : profondeur ${profondeur} hors de [-1, 1]`)
    }
  })
}
