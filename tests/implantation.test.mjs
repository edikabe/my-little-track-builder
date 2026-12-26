import { test } from 'node:test'
import assert from 'node:assert/strict'
import { repartir } from '../src/prototype/implantation.ts'
import { exemple, monde, options, profil, surTrajet } from '../src/prototype/reseau.ts'

function verifier(places, rails) {
  for (const [i, p] of places.entries()) {
    for (const autre of places.slice(i + 1)) {
      assert.ok(Math.hypot(p.x - autre.x, p.z - autre.z) >= p.rayon + autre.rayon)
    }
    for (const rail of rails) {
      for (const trajet of rail.piece.trajets) {
        for (let j = 0; j <= 100; j++) {
          const { x, y } = monde(rail, surTrajet(trajet, j / 100))
          assert.ok(Math.hypot(p.x - x, p.z + y) >= p.rayon + profil.largeur / 2)
        }
      }
    }
  }
}

test('un rail déplace uniquement le décor gênant, sans dérive après un aperçu ou une annulation', () => {
  const pre = { x: 50, z: 70, rayon: 43 }
  const arbre = { x: 50, z: 145, rayon: 20 }
  const origines = [pre, arbre]
  const avant = repartir(origines, [])
  const rails = [{ ...options('droite')[0], y: -70 }]
  const apres = repartir(origines, rails)
  assert.notDeepEqual(apres[0], pre)
  assert.deepEqual(apres[1], arbre)
  verifier(apres, rails)
  assert.deepEqual(repartir(origines, []), avant)
  assert.deepEqual(repartir(origines, rails), apres)
})

test('les décors concurrents retrouvent tous une place, même sur les aiguillages et le pont', () => {
  for (const nom of ['lac', 'huit', 'boucle', 'pont']) {
    const rails = exemple(nom)
    const origines = rails.map((r, i) => ({ x: r.x, z: -r.y, rayon: [55, 62, 43, 20, 13][i % 5] }))
    const places = repartir(origines, rails)
    assert.deepEqual(
      places.map((p) => p.rayon),
      origines.map((p) => p.rayon),
    )
    verifier(places, rails)
    assert.deepEqual(repartir(origines, rails.toReversed()), places)
  }
})
