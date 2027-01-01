import test from 'node:test'
import assert from 'node:assert/strict'
import { connexions, pieces } from '../src/prototype/reseau.ts'
import { encombrement } from '../src/prototype/dimensions.ts'

const droite = { piece: pieces.find(p => p.id === 'DRT-100'), x: 0, y: 0, cap: 0, miroir: false }
const mesure = (...rails) => encombrement(rails, connexions(rails))

test('Plateau vide et petite surface non nulle avec tenon libre', () => {
  assert.equal(mesure(), '')
  assert.equal(mesure(droite), '4 × 11,7 cm · < 0,01 m²')
})

test('Deux droites emboîtées puis tournées et déplacées', () => {
  const rail = { ...droite, cap: 90, x: -700, y: 300 }
  assert.equal(mesure(rail, { ...rail, x: -600 }), '21,7 × 4 cm · < 0,01 m²')
})

test('La surface inclut l’espace entre voies et les passages à niveau', () => {
  assert.equal(mesure(droite, { ...droite, x: 960 }), '100 × 11,7 cm · 0,12 m²')
  assert.equal(mesure({ ...droite, passage: true }), '22,4 × 11,7 cm · 0,03 m²')
})
