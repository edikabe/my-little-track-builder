import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mouvement, moteur } from '../src/prototype/inertie.ts'
import { rames } from '../src/prototype/rames.ts'
import { connexions, exemple, options } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'

const proche = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≠ ${b}`)

test('chaque rame a son propre départ et son propre freinage, sans dérive à l’arrêt', () => {
  for (const cle of ['demarrage', 'freinage']) {
    const ordre = [...rames].sort((a, b) => a[cle] - b[cle]).map(r => r.id)
    assert.deepEqual(ordre, ['tramway', 'voyageurs', 'tgv-m', 'vapeur', 'fret'])
  }
  for (const rame of rames) {
    const depart = mouvement(rame, 0, 1, rame.demarrage / 2)
    proche(depart.vitesse, rame.vitesse / 2)
    const arret = mouvement(rame, rame.vitesse, 0, rame.freinage + 1)
    proche(arret.distance, rame.vitesse * rame.freinage / 2)
    assert.equal(arret.vitesse, 0)
    assert.equal(mouvement(rame, 0, 0, 1).distance, 0)
  }
})

test('manette et reprise en plein freinage : mêmes distances à 20 et 120 images/s', () => {
  for (const rame of rames) {
    function essai(hz) {
      let vitesse = 0, distance = 0
      for (const facteur of [1.5, 0.5, 0, 1, 0]) {
        for (let i = 0; i < hz / 2; i++) {
          const pas = mouvement(rame, vitesse, facteur, 1 / hz)
          distance += pas.distance
          vitesse = pas.vitesse
        }
      }
      return distance
    }
    proche(essai(20), essai(120))
  }
})

test('inverser en pleine boucle freine avant de repartir, une deuxième demande annule', () => {
  const rails = exemple('lac'), rame = rames[0]
  const voie = parcours(rails[0], connexions(rails)), m = moteur()
  const rouler = dt => m.avancer(voie, rame, 1, dt)
  rouler(2)
  m.inverser()
  rouler(0.1)
  assert.ok(m.vitesse > 0 && m.vitesse < rame.vitesse && !voie.recule())
  m.inverser()
  rouler(1)
  assert.equal(m.vitesse, rame.vitesse)
  m.inverser()
  rouler(1)
  assert.ok(voie.recule() && m.vitesse === 0)
  rouler(0.1)
  assert.ok(voie.recule() && m.vitesse > 0)
})

test('navette sur une seule droite : ralentir et atteindre chaque bout à vitesse nulle', () => {
  for (const rame of rames) {
    const rail = options('droite')[0]
    const voie = parcours(rail, connexions([rail])), m = moteur()
    let retours = 0
    for (let i = 0; i < 600; i++) {
      const sens = voie.recule(), avant = m.vitesse
      const [pose] = m.avancer(voie, rame, 1.5, 0.03)
      if (voie.recule() !== sens) {
        proche(pose.x, sens ? 24 : 76)
        assert.equal(m.vitesse, 0)
        assert.ok(avant < 0.04 * rame.vitesse / rame.freinage)
        retours++
      }
    }
    assert.ok(retours >= 4)
  }
})
