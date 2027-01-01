import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bouts, connexions, exemple, options, pieces } from '../src/prototype/reseau.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { completer } from '../src/prototype/generateur/completer.ts'
import { hasard } from '../src/prototype/generateur/hasard.ts'
import { circuitValide } from '../src/prototype/generateur/validite.ts'
import { empreinte } from '../src/prototype/generateur/variete.ts'

// Rejouer chaque pose, comme dans l'éditeur, sans autoriser de remplacement.
async function verifier(rails, graine = 5) {
  const avant = structuredClone(rails)
  const resultat = await completer(rails, hasard(graine))
  assert.deepEqual(rails, avant)
  assert.ok(resultat && resultat.length > rails.length)
  rails.forEach((rail, i) => assert.equal(resultat[i], rail))
  const plateau = rails.slice()
  for (const ajout of resultat.slice(rails.length)) {
    assert.ok(pieces.includes(ajout.piece))
    assert.equal(obstacle(ajout, plateau, connexions(plateau)), '')
    plateau.push(ajout)
  }
  assert.equal(connexions(plateau).libres.length, 0)
  assert.ok(circuitValide(resultat))
  return resultat
}

for (const [nom, rails] of [['le lac', exemple('lac')], ['une droite isolée', [options('droite')[0]]]]) {
  test(`Compléter varie la forme depuis ${nom} et reproduit le tracé à graine égale`, async () => {
    const premier = await verifier(rails, 1)
    assert.deepEqual(await completer(rails, hasard(1)), premier)
    const formes = new Set([empreinte(premier).forme])
    for (let graine = 2; graine <= 6; graine++) formes.add(empreinte(await verifier(rails, graine)).forme)
    assert.ok(formes.size >= 3)
  })
}

test('Compléter ferme aussi une courbe, un aiguillage en Y et les deux axes d’un croisement', async () => {
  for (const famille of ['virage', 'y', 'croisement']) await verifier([options(famille)[0]])
})

test('Compléter réunit plusieurs tronçons et retrouve un croisement manquant', async () => {
  const [droite] = options('droite')
  await verifier([droite, { ...droite, y: 300 }])
  const huit = await verifier(exemple('huit').slice(1, -1))
  assert.ok(huit.some(r => r.piece.famille === 'croisement'))
})

test('Compléter respecte les fermetures doubles, les passages et la voie sous le pont', async () => {
  const boucle = await verifier(exemple('boucle').slice(0, -1))
  assert.equal(boucle.at(-1).piece.id, 'DRT-050-FF')
  const village = await verifier(exemple('village').slice(0, -1))
  assert.ok(village.some(r => r.passage))
  const pont = await verifier(exemple('pont').slice(1))
  assert.equal(pont.at(-1).piece.id, 'PONT-A')
})

test('La limite porte sur la recherche, pas sur le nombre de pièces déjà posées', async () => {
  const rails = [options('droite')[0]]
  let bout = bouts(rails[0])[1]
  function prolonger(famille, nombre) {
    for (let i = 0; i < nombre; i++) {
      const cap = bout.cap + (famille === 'virage' ? 45 : 0)
      bout = options(famille, bout).flatMap(bouts).find(b => (b.cap - cap) % 360 === 0)
      rails.push(bout.rail)
    }
  }
  prolonger('droite', 63)
  prolonger('virage', 4)
  prolonger('droite', 64)
  prolonger('virage', 3)
  assert.equal((await verifier(rails)).length, rails.length + 1)
})

test('Compléter ne livre jamais de portion inachevée ni deux boucles indépendantes', async () => {
  const [droite] = options('droite')
  const bloque = [{ ...droite, x: -200 }, { ...droite, x: 100 }, { ...droite, cap: 180, y: 50 }]
  const separes = [...exemple('village'), { ...droite, x: 1000 }]
  const tropDeBouts = Array.from({ length: 5 }, (_, i) => ({ ...droite, x: i * 200 }))
  for (const rails of [[], exemple('huit'), bloque, separes, tropDeBouts]) {
    const avant = structuredClone(rails)
    assert.equal(await completer(rails, hasard(2)), undefined)
    assert.deepEqual(rails, avant)
  }
})

test('Compléter respecte l’annulation avant et pendant la recherche', async () => {
  const rails = exemple('lac')
  const avant = structuredClone(rails)
  assert.equal(await completer(rails, hasard(1), AbortSignal.abort()), undefined)
  const controle = new AbortController()
  const recherche = completer(rails, hasard(2), controle.signal)
  setTimeout(() => controle.abort(), 0)
  assert.equal(await recherche, undefined)
  assert.deepEqual(rails, avant)
})
