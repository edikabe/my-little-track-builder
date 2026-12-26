import { test } from 'node:test'
import assert from 'node:assert/strict'
import { exemple, options, connexions } from '../src/prototype/reseau.ts'
import { restaurer, serialiser } from '../src/prototype/sauvegarde.ts'

test('la reprise conserve les références, raccords, orientations et voies déviées', () => {
  for (const nom of ['lac', 'huit', 'pont', 'boucle', 'village']) {
    const rails = exemple(nom)
    for (const rail of rails) if (rail.piece.famille === 'deux') rail.voie = 1
    const copie = restaurer(serialiser({ rails, passe: [], futur: [] })).rails
    assert.deepEqual(copie, rails)
    assert.equal(connexions(copie).libres.length, connexions(rails).libres.length)
    copie.forEach((rail, i) => assert.equal(rail.piece, rails[i].piece))
  }
})

test('le plateau vide reste vide et conserve les derniers états à annuler et à rétablir', () => {
  const passe = Array.from({ length: 24 }, (_, x) => [{ ...options('droite')[0], x }])
  const futur = [exemple('pont')]
  assert.deepEqual(restaurer(serialiser({ rails: [], passe, futur })), { rails: [], passe: passe.slice(-20), futur })
})

test('refuser une version inconnue ou un tracé incomplet plutôt que charger une partie du circuit', () => {
  const valide = JSON.parse(serialiser({ rails: exemple('lac'), passe: [], futur: [] }))
  assert.throws(() => restaurer(JSON.stringify({ ...valide, version: 3 })))
  for (const erreur of [{ id: '?' }, { voie: 5 }, { x: null }, { miroir: 'non' }, { cap: 33 }, { passage: 1 }]) {
    const rails = [...valide.rails, { ...valide.rails[0], ...erreur }]
    assert.throws(() => restaurer(JSON.stringify({ ...valide, rails })))
  }
})

test('la reprise du schéma 1 conserve le circuit et son historique, les passages sont écrits en v2', () => {
  const droite = { id: 'DRT-100', x: -100, y: 150, cap: 90, miroir: false }
  const avant = restaurer(JSON.stringify({ version: 1, rails: [droite], passe: [[]], futur: [[droite]] }))
  assert.deepEqual(avant.rails, [exemple('lac')[0]])
  assert.deepEqual(avant.futur, [avant.rails])
  const apres = { rails: exemple('village'), passe: [...avant.passe, avant.rails], futur: [] }
  const texte = serialiser(apres)
  assert.equal(JSON.parse(texte).version, 2)
  assert.deepEqual(restaurer(texte), apres)
  assert.throws(() => restaurer(serialiser({ ...apres, rails: [{ ...options('virage')[0], passage: true }] })))
})
