import test from 'node:test'
import assert from 'node:assert/strict'
import { plan, formes } from '../src/atelier/plan.ts'
import { batiment } from '../src/atelier/batiment.ts'
import { Box3 } from 'three'
test('Catalogue complet et volumes à terre', () => {
  const lots = plan('Catalogue', 42, 30)
  assert.deepEqual(
    lots.map((l) => l.forme),
    formes,
  )
  for (const l of lots) {
    const b = new Box3().setFromObject(batiment(l))
    assert.ok(Math.abs(b.min.y) < 0.01 && b.max.y > 20 && b.max.x <= l.l / 2 + 5)
  }
})
test('Quartiers stables, parcelles disjointes et couloir ferroviaire libre', () => {
  for (const vue of ['Village', 'Ville', 'Alpages'])
    for (let i = 0; i < 100; i++) {
      const lots = plan(vue, i, 85)
      assert.deepEqual(lots, plan(vue, i, 85))
      assert.equal(lots.filter((l) => l.forme === 'tour').length, vue === 'Ville' ? 1 : 0)
      for (const [j, l] of lots.entries()) {
        assert.ok(l.teinte >= 0 && l.teinte < 6)
        assert.ok(l.z < 50 || Math.abs(l.x) - l.l / 2 - 5 > 143)
        for (const a of lots.slice(0, j)) {
          assert.ok(
            Math.abs(l.x - a.x) > (l.l + a.l) / 2 + 10 ||
              Math.abs(l.z - a.z) > (l.p + a.p) / 2 + 16,
          )
          if (Math.hypot(l.x - a.x, l.z - a.z) < 137) assert.notEqual(l.teinte, a.teinte)
        }
      }
    }
})
