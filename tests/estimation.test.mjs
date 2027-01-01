import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pieces } from '../src/prototype/gamme.ts'
import { estimationLisible, estimerCommande, prixUnitaire } from '../src/prototype/estimation.ts'

const piece = (id) => pieces.find((p) => p.id === id)
const prix = (id) => prixUnitaire(piece(id))

test('chaque référence du catalogue a un tarif positif en dizaines de crédits', () => {
  for (const p of pieces) {
    const tarif = prixUnitaire(p)
    assert.ok(Number.isInteger(tarif) && tarif > 0 && tarif % 10 === 0, p.id)
  }
})

test('taille et courbure modulent le tarif, pas le sens des raccords', () => {
  assert.deepEqual(['DRT-050', 'DRT-100', 'DRT-150', 'CRB-45'].map(prix), [60, 100, 140, 130])
  assert.equal(prix('DRT-100-FF'), prix('DRT-100-MM'))
  assert.ok(prix('CRB-45-XL') > prix('CRB-45'))
  assert.ok(prix('CRB-S-A') > prix('CRB-45-XL'))
})

test('les voies et structures augmentent le coût sans compter plusieurs pièces', () => {
  assert.ok(prix('AIG-3-A') > prix('AIG-2-A'))
  assert.ok(prix('AIG-2-A') > prix('CRB-45'))
  assert.ok(prix('SUSP-A') > prix('VIA-A'))
  assert.ok(prix('PONT-D') > prix('PONT-A'))
})

test('commande mixte, réduction des quantités et sélection vide', () => {
  const droite = { piece: piece('DRT-100'), quantite: 2 }
  const virage = { piece: piece('CRB-45'), quantite: 3 }
  assert.deepEqual(estimerCommande([droite, virage]), { nombre: 5, credits: 590 })
  assert.deepEqual(estimerCommande([{ ...virage, quantite: 2 }]), { nombre: 2, credits: 260 })
  assert.deepEqual(estimerCommande([]), { nombre: 0, credits: 0 })
})

test('estimation en dizaines puis en centaines, sans masquer les arrondis', () => {
  const afficher = (n) => estimationLisible(n).replace(/\s/g, ' ')
  assert.equal(afficher(0), '0 crédits')
  assert.equal(afficher(990), '990 crédits')
  assert.equal(afficher(1000), '1 000 crédits')
  assert.equal(afficher(1040), '≈ 1 000 crédits')
  assert.equal(afficher(1050), '≈ 1 100 crédits')
  assert.equal(afficher(2178), '≈ 2 200 crédits')
  const { credits } = estimerCommande([{ piece: piece('CRB-45'), quantite: 17 }])
  assert.equal(credits, 2210)
  assert.equal(afficher(credits), '≈ 2 200 crédits')
})
