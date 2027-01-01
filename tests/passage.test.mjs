import { obstacle } from '../src/prototype/rails.ts'
import { repartir } from '../src/prototype/implantation.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { connexions, exemple, options } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'
import { passageAutomatique } from '../src/prototype/passage.ts'
import { installerPassage } from '../src/prototype/passage-3d.ts'
import { Group, Scene, OrthographicCamera } from 'three'
import { mobilites } from '../src/prototype/mobilites.ts'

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
    let traversees = 0, occupe = false, ouvertures = 0
    for (let i = 0; i < 1800; i++) {
      train(2.475, [0, 73, 146])
      const distance = train.distancePassage(route)
      const { rouge, fermeture, libre } = passage(0.01, distance, train.distancePassage(route, -sens))
      if (distance === 0) {
        if (!occupe) traversees++
        assert.ok(rouge && fermeture === 1)
        assert.ok(!libre)
      }
      if (!rouge && traversees) ouvertures++
      occupe = distance === 0
    }
    assert.ok(traversees >= 2 && ouvertures)
  })
}

function quartier(echelle = 1) {
  const scene = new Scene(), camera = new OrthographicCamera(), trafic = mobilites(scene)
  const support = new Group(), signal = installerPassage(route, support)
  const p = (x) => ({ x: x / echelle, z: 0 })
  const a = p(-112 + 2 * echelle), b = p(112 - 2 * echelle)
  const rues = [
    { route: false, lieu: 'maison', points: [p(-260), p(-260 + echelle * 24)] },
    { route: true, points: [p(-260 + echelle * 24), a] },
    { route: true, points: [a, b], liaison: 'passage', rail: route },
    { route: true, points: [b, p(260 - echelle * 24)] },
    { route: false, lieu: 'gare', points: [p(260), p(260 - echelle * 24)] },
  ]
  const installer = () => trafic.placer(rues, undefined, undefined, new Map([[route, signal.libre]]))
  installer()
  return { signal, trafic, scene, avancer: (t) => trafic.animer(t, camera), rues, installer }
}

test('la barrière ne produit pas de voitures ; seule une desserte reliée peut la franchir', () => {
  const { signal, scene, avancer, trafic, rues, installer } = quartier()
  assert.equal(scene.children.length, 1)
  const [auto] = scene.children
  const avant = auto.position.clone()
  for (let i = 0; i < 900; i++) {
    signal(1 / 60, { distancePassage: () => 0, recule: () => false }, false)
    avancer(i / 60)
    assert.ok(auto.position.x <= -70)
    assert.ok(avant.distanceTo(auto.position) < 1)
    avant.copy(auto.position)
  }
  assert.ok(auto.position.x >= -78)
  assert.equal(auto.userData.situation, "Attend au passage à niveau")
  assert.equal(auto.userData.chezSoi, false)
  for (let i = 900; i < 1500; i++) {
    signal(1 / 60, undefined, false)
    avancer(i / 60)
    assert.ok(avant.distanceTo(auto.position) <= 4.01)
    if (Math.abs(auto.position.x) < 14) assert.ok(auto.position.y >= 11.9)
    avant.copy(auto.position)
  }
  assert.ok(auto.position.x > 200)
  assert.notEqual(auto.userData.situation, "Attend au passage à niveau")
  trafic.reposer()
  assert.ok(auto.position.x < -200)
  rues.pop()
  installer()
  assert.equal(scene.children.length, 0)
})

test('le conducteur dégage les rails avant le train, même en cas d’inversion et à toutes les échelles', () => {
  for (const e of [0.8, 1, 1.5, 2, 2.4]) {
    const { signal, scene, avancer } = quartier(e)
    const train = parcours(village[0], reseau)
    const [auto] = scene.children
    let franchi = false
    for (let i = 0; i < 2400; i++) {
      if (i % 173 === 90) train.inverser()
      train(247.5 * 0.06, [0, 73, 146])
      signal(0.06, train, false)
      avancer(i * 0.06)
      const x = Math.abs(auto.position.x * e)
      if (train.distancePassage(route) === 0) assert.ok(x > 40 + 10 * e)
      if (x < 15) franchi = true
    }
    assert.ok(franchi)
  }
})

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
  assert.equal(debut.libre, false)
  for (let i = 0; i < 20; i++) avancer(0.05, Infinity, 250)
  const fin = avancer(0.05, Infinity, 250)
  assert.ok(!fin.rouge && fin.fermeture === 0 && fin.libre)
})
