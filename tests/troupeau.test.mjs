import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { troupeau } from '../src/prototype/troupeau.ts'

const vaches = troupeau()

test('les prés des deux vaches et du veau sont séparés', () => {
  assert.equal(vaches.length, 3)
  for (const [i, a] of vaches.entries()) {
    for (const b of vaches.slice(i + 1)) {
      assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > a.rayon * a.taille + b.rayon * b.taille)
    }
  }
})

test('chaque animal marche et baisse la tête sans sortir de son pré ni traverser le sol', () => {
  const point = new Vector3()
  for (const { pre, rayon, animer } of vaches) {
    const positions = new Box3()
    const hauteurs = []
    let distance2 = 0
    for (let t = 0; t <= 20; t += 0.5) {
      animer(t)
      pre.updateMatrixWorld()
      const volume = new Box3()
      pre.traverse((objet) => {
        if (!objet.isMesh) return
        const sommets = objet.geometry.attributes.position
        for (let i = 0; i < sommets.count; i++) {
          point.fromBufferAttribute(sommets, i).applyMatrix4(objet.matrixWorld)
          distance2 = Math.max(distance2, point.x ** 2 + point.z ** 2)
          volume.expandByPoint(point)
        }
      })
      positions.expandByPoint(volume.getCenter(point))
      hauteurs.push(volume.max.y)
      assert.ok(volume.min.y >= -0.25)
    }
    assert.ok(distance2 <= rayon ** 2)
    assert.ok(positions.getSize(point).setY(0).length() > 10)
    assert.ok(Math.max(...hauteurs) - Math.min(...hauteurs) > 3)
  }
})
