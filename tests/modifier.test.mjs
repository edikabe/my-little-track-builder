import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emplacement, remplacements } from '../src/prototype/modifier.ts'
import { bouts, connexions, familles, options } from '../src/prototype/reseau.ts'

test('la pièce isolée reste sur son entrée, même loin du centre', () => {
  const rail = Object.freeze({ ...options('droite')[0], x: 200, y: -300, passage: true })
  const place = emplacement(rail, [], connexions([]))
  const [choix] = remplacements('longue', place)
  assert.equal(choix.rail.passage, true)
  assert.equal(choix.rail.x, rail.x)
  assert.equal(choix.rail.y, rail.y)
  for (const famille of familles) assert.ok(remplacements(famille, place).length, famille)
})

test('remplacer entre deux voisins : prévoir les coupures et bloquer les chevauchements', () => {
  const rail = options('droite')[0]
  const autres = bouts(rail).map((b) => options('droite', b)[0])
  const place = emplacement(rail, autres, connexions(autres))
  const [meme] = remplacements('droite', place)
  assert.equal(meme.erreur, '')
  assert.deepEqual(meme.perdus, [])
  const [courte] = remplacements('courte', place)
  assert.equal(courte.erreur, '')
  assert.deepEqual(courte.perdus.map((b) => b.rail), [autres[1]])
  assert.ok(remplacements('longue', place).every((p) => p.erreur))
})

test('quand seule la sortie est raccordée, conserver ce raccord', () => {
  const rail = options('droite')[0]
  const autres = [options('droite', bouts(rail)[1])[0]]
  const [p] = remplacements('virage', emplacement(rail, autres, connexions(autres)))
  assert.equal(p.erreur, '')
  assert.equal(connexions([...autres, p.rail]).liens.size, 2)
})
