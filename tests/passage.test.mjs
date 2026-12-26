import { obstacle } from '../src/prototype/rails.ts'
import { repartir } from '../src/prototype/implantation.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { connexions, exemple, options } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'
import { passageAutomatique } from '../src/prototype/passage.ts'

const village = exemple('village')
const route = village.find((r) => r.passage)
const reseau = connexions(village)

test('la route du village est sur une boucle fermée, une voie hors trajet ne commande pas les feux', () => {
  assert.equal(village.length, 12)
  assert.equal(reseau.libres.length, 0)
  const autre = { ...options('droite')[0], passage: true, x: 1200 }
  const train = parcours(village[0], connexions([...village, autre]))
  assert.equal(train.distancePassage(autre), Infinity)
})

for (const sens of [1, -1]) {
  test(`barrières fermées jusqu’au dernier wagon puis rouvertes, sens ${sens}`, () => {
    const train = parcours(village[0], reseau)
    if (sens < 0) train.inverser()
    const passage = passageAutomatique()
    let traversees = 0, occupe = false, ouvertures = 0, attente = false
    for (let i = 0; i < 1800; i++) {
      train(2.475, [0, 73, 146])
      const distance = train.distancePassage(route)
      const { rouge, fermeture, voitures } = passage(0.01, distance, train.distancePassage(route, -sens))
      if (distance === 0) {
        if (!occupe) traversees++
        assert.ok(rouge && fermeture === 1)
        assert.ok(voitures.every((x) => Math.abs(x) > 40))
        attente ||= voitures.every((x) => x === -55)
      }
      if (!rouge && traversees) ouvertures++
      occupe = distance === 0
    }
    assert.ok(traversees >= 2 && ouvertures && attente)
  })
}

test('la queue occupe encore le passage après le nez, inversion et pause comprises', () => {
  const train = parcours(route, reseau)
  train(200, [0, 73, 146])
  assert.equal(train.distancePassage(route), 0)
  train.inverser()
  train(0, [0, 73, 146])
  assert.equal(train.distancePassage(route), 0)
  train(280, [0, 73, 146])
  assert.ok(train.distancePassage(route) > 300)
  train.inverser()
  assert.ok(Math.abs(train.distancePassage(route) - 4) < 1e-6)
})

test('la route réserve ses deux abords contre les rails et les décors', () => {
  const autres = village.filter((r) => r !== route)
  assert.equal(obstacle(route, autres, connexions(autres)), '')
  for (const ecart of [-80, 80]) {
    const voisin = { ...route, passage: undefined, y: route.y + ecart }
    assert.match(obstacle(voisin, [route], connexions([route])), /route/)
    assert.match(obstacle(route, [voisin], connexions([voisin])), /route/)
    const arbre = { x: 50, z: -voisin.y, rayon: 8 }
    assert.notDeepEqual(repartir([arbre], [route]), [arbre])
  }
})

test('les feux précèdent les lisses, une pause les fige et les voitures repartent à la réouverture', () => {
  const avancer = passageAutomatique()
  avancer(0, Infinity, Infinity)
  const alerte = avancer(0.05, 290, Infinity)
  assert.ok(alerte.rouge && !alerte.fermeture)
  for (let i = 0; i < 10; i++) avancer(0.05, 220, Infinity)
  const pause = structuredClone(avancer(0, 220, Infinity))
  assert.ok(pause.fermeture > 0 && pause.fermeture < 1)
  assert.deepEqual(avancer(0, 220, Infinity), pause)
  for (let i = 0; i < 15; i++) avancer(0.05, 0, 0)
  const debut = avancer(0.05, Infinity, 10)
  assert.ok(debut.rouge && debut.fermeture < 1)
  assert.deepEqual(debut.voitures, [-55, -55])
  for (let i = 0; i < 20; i++) avancer(0.05, Infinity, 250)
  const fin = avancer(0.05, Infinity, 250)
  assert.ok(!fin.rouge && fin.fermeture === 0 && fin.voitures.every((x) => x > 0))
})
