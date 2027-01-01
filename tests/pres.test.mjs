import { test } from 'node:test'
import assert from 'node:assert/strict'
import { habitation } from '../src/prototype/alentours.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { univers } from '../src/prototype/univers.ts'

const sauvage = (p) => ['renard', 'sanglier', 'loup'].includes(p.espece)
const lac = exemple('lac')
const ligne = Array.from({ length: 30 }, (_, i) => ({ ...options('longue')[0], x: i * 210 }))
const animaux = (rails, densite, u = 'campagne', apercu = []) => amenager(rails, apercu, densite, u, 2).pres

test('la densité fait apparaître les animaux des parcelles sans déplacer les premiers', () => {
  for (const u of univers) {
    assert.deepEqual(animaux(lac, 0, u), [])
    const rares = animaux(lac, 50, u), nombreux = animaux(lac, 100, u)
    assert.ok(rares.length > 0 && nombreux.length > rares.length, u)
    assert.deepEqual(nombreux.filter((p) => rares.some((q) => p.x === q.x && p.z === q.z)), rares)
    assert.deepEqual(animaux(lac.toReversed(), 100, u), nombreux)
  }
})

test('les vaches suivent les extensions, pas le rectangle entre deux tronçons éloignés', () => {
  const debut = animaux(ligne.slice(0, 3), 50), suite = animaux(ligne, 50)
  const vaches = (liste) => liste.filter((p) => p.espece === 'vache')
  assert.ok(vaches(suite).length > vaches(debut).length)
  assert.ok(vaches(suite).some((p) => p.x > 1500))
  const separes = animaux(lac.concat(lac.map((r) => ({ ...r, x: r.x + 8000 }))), 100)
  assert.ok(separes.some((p) => p.x > 3500))
  assert.ok(separes.every((p) => p.x < 500 || p.x > 3500))
})

test('un aperçu masque un pré sans faire apparaître de nouveaux animaux et son annulation le restitue', () => {
  assert.deepEqual(animaux([], 100, 'campagne', lac), [])
  const avant = animaux(lac, 100)
  const cible = avant[0]
  const apercu = [{ ...options('courte')[0], x: cible.x * 2, y: -cible.z * 2 }]
  const pendant = animaux(lac, 100, 'campagne', apercu)
  assert.ok(pendant.length < avant.length)
  assert.deepEqual(avant.filter((p) => pendant.some((q) => q.x === p.x && q.z === p.z)), pendant)
  assert.deepEqual(animaux(lac, 100), avant)
})

test('les prés entiers sont libres de toute voie, construction, culture, végétation et promeneur', () => {
  for (const nom of ['lac', 'village', 'boucle', 'pont', 'huit', 'arches', 'ruban']) {
    const rails = exemple(nom)
    for (const u of univers) {
      const { pres, decors, promeneurs, gare, lac } = amenager(rails, [], 100, u, 2)
      const obstacles = emprises(rails, true, 2).concat(gare, lac, decors, promeneurs)
      for (const p of pres) {
        assert.ok(libre(obstacles, p.x, p.z, p.rayon), `${nom} / ${u} : ${p.espece}`)
        obstacles.push(p)
      }
    }
  }
})

test('déplacer un repère en aperçu ne libère pas de nouvelle pâture', () => {
  for (const u of univers) {
    const plan = (apercu) => amenager(lac, apercu, 100, u, 1.4)
    const avant = plan([])
    for (const { x, z } of [avant.gare, avant.lac]) {
      const rail = { ...options('longue')[0], x: x * 1.4, y: -z * 1.4 }
      const pendant = plan([rail])
      const obstacles = emprises([rail], true, 1.4).concat(pendant.gare, pendant.lac, pendant.decors)
      for (const p of pendant.pres) {
        assert.ok(libre(obstacles, p.x, p.z, p.rayon))
        assert.deepEqual(p, avant.pres.find((q) => p.x === q.x && p.z === q.z))
      }
    }
  }
})

test('les veaux accompagnent une vache et les animaux respectent leur univers', () => {
  const ville = animaux(ligne, 100, 'ville')
  assert.ok(ville.length && ville.every((p) => p.espece === 'lapin'))
  const montagne = animaux(ligne, 100, 'montagne')
  assert.ok(montagne.some((p) => p.espece === 'mouton') && !montagne.some((p) => p.espece === 'cochon'))
  const ferme = animaux(ligne, 100)
  assert.deepEqual(new Set(ferme.filter((p) => !sauvage(p)).map((p) => p.espece)), new Set(['vache', 'veau', 'mouton', 'cochon']))
  for (const p of ferme.filter((p) => p.espece === 'veau')) {
    const { mere } = p
    assert.ok(ferme.includes(mere) && mere.espece === 'vache')
    assert.ok(Math.hypot(p.x - mere.x, p.z - mere.z) < 70)
    const apercu = [{ ...options('courte')[0], x: mere.x * 2, y: -mere.z * 2 }]
    const pendant = animaux(ligne, 100, 'campagne', apercu)
    assert.ok(!pendant.some((q) => q.x === p.x && q.z === p.z))
  }
})

test('la faune des bois reste rare, solitaire et en dehors des quartiers habités', () => {
  const vus = new Set()
  let maximum = 0
  for (const rails of [lac, exemple('boucle'), exemple('arches'), ligne]) {
    for (const u of univers) {
      const { pres, decors, gare, rues } = amenager(rails, [], 100, u, 2)
      const bois = pres.filter(sauvage)
      maximum = Math.max(maximum, bois.length)
      assert.equal(new Set(bois.map((p) => p.espece)).size, bois.length)
      if (bois.length === 2) assert.ok(Math.hypot(bois[0].x - bois[1].x, bois[0].z - bois[1].z) >= 510)
      for (const p of bois) {
        vus.add(p.espece)
        assert.ok(u === 'montagne' || (u === 'campagne' && p.espece !== 'loup'))
        const batiments = decors.filter((d) => habitation(d.modele) || d.modele === 'halte')
        assert.ok(libre([gare, ...batiments], p.x, p.z, p.rayon + 105))
        assert.ok(decors.some((d) => ['sapin', 'feuillu', 'erable'].includes(d.modele) &&
          Math.hypot(p.x - d.x, p.z - d.z) <= p.rayon + d.rayon + 11))
        for (const rue of rues.filter((r) => !r.liaison))
          assert.ok(rue.points.every((q) => Math.hypot(p.x - q.x, p.z - q.z) >= p.rayon + 35))
      }
    }
  }
  assert.equal(maximum, 2)
  assert.deepEqual(vus, new Set(['renard', 'sanglier', 'loup']))
})

test('la lisière se peuple avec sa végétation ; un aperçu ne déplace pas les rencontres', () => {
  for (const [nom, u, espece] of [
    ['lac', 'montagne', 'loup'], ['boucle', 'campagne', 'renard'], ['arches', 'campagne', 'sanglier'],
  ]) {
    const rails = exemple(nom)
    const avant = animaux(rails, 100, u).filter(sauvage)
    const p = avant.find((q) => q.espece === espece)
    assert.ok(p)
    assert.deepEqual(animaux(rails, 10, u).filter(sauvage), [])
    assert.deepEqual(animaux(rails, 75, u).filter(sauvage), avant)
    const apercu = [{ ...options('courte')[0], x: p.x * 2, y: -p.z * 2 }]
    assert.deepEqual(animaux(rails, 100, u, apercu).filter(sauvage), [])
    assert.deepEqual(animaux(rails, 100, u).filter(sauvage), avant)
  }
})
