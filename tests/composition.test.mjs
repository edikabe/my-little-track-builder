import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { fenetreDisponible } from '../src/prototype/camera-train.ts'
import { ficheTrain } from '../src/prototype/depot.ts'
import { eclairerVoiture, rames } from '../src/prototype/rames.ts'
import { connexions, exemple, options, profil } from '../src/prototype/reseau.ts'
import { sousArche } from '../src/prototype/pont.ts'
import { parcours } from '../src/prototype/train.ts'

const modele = (id) => rames.find((r) => r.id === id)
const composer = (id, n) => ({ ...modele(id), ...modele(id).former(n) })

test('la galerie compte les voitures voyageurs, pas les motrices du TGV ni les locomotives', () => {
  const attendus = {
    'tgv-m': ['voiture', 1, 1, 2, 73], vapeur: ['wagon', 1, 0, 1, 70],
    voyageurs: ['voiture', 2, 1, 0, 74], fret: ['wagon', 1, 0, 1, 70],
    tramway: ['caisse', 3, 3, 0, 52],
  }
  for (const rame of rames) {
    const [unite, defaut, minimum, fixes, pas] = attendus[rame.id]
    assert.deepEqual([rame.unite, rame.nombre, rame.minimum], [unite, defaut, minimum])
    for (let n = minimum; n <= rame.maximum; n++) {
      const formation = rame.former(n)
      assert.equal(formation.nombre, n)
      assert.deepEqual(formation.reculs, Array.from({ length: n + fixes }, (_, i) => pas * i))
      const vehicules = formation.modeles()
      assert.equal(vehicules.length, n + fixes)
      assert.equal(new Set(vehicules).size, vehicules.length)
      for (const v of vehicules) {
        const { min, max } = new Box3().setFromObject(v)
        const largeur = Math.max(-min.z, max.z)
        assert.ok(largeur < profil.largeur / 2)
        assert.ok(max.y + profil.hauteur - profil.rainures.profondeur < sousArche(largeur))
      }
    }
    for (const n of [minimum - 1, rame.maximum + 1, 2.5, NaN, Infinity]) {
      assert.deepEqual(rame.former(n).reculs, rame.reculs)
    }
  }
})

test('les voitures partagent leurs géométries, jamais leurs poses ni leurs vitres de nuit avec la galerie', () => {
  const tgv = composer('tgv-m', 5)
  const voitures = tgv.modeles(), photo = tgv.modeles()
  const nez = (v) => new Vector3(1, 0, 0).applyQuaternion(v.children[0].quaternion)
  assert.ok(nez(voitures[0]).dot(nez(voitures.at(-1))) < -0.999)
  const vitre = (v) => v.children[1].children[0]
  for (const v of voitures.slice(1, -1)) {
    assert.equal(vitre(v).geometry, vitre(photo[1]).geometry)
    eclairerVoiture(v, true)
    assert.notEqual(vitre(v).material, vitre(photo[1]).material)
  }
  voitures[1].position.x = 14
  assert.equal(voitures[2].position.x, 0)
  assert.equal(photo[1].position.x, 0)
})

test('le régional peut rouler seul ; le passager ne dépend jamais d’une voiture absente', () => {
  const rails = exemple('lac'), voie = parcours(rails[0], connexions(rails))
  assert.equal(fenetreDisponible(composer('voyageurs', 1), voie).voiture, 0)
  assert.equal(fenetreDisponible(composer('voyageurs', 6), voie).voiture, 1)
  const court = [options('droite')[0]], navette = parcours(court[0], connexions(court))
  for (const rame of rames) {
    const longue = composer(rame.id, rame.maximum)
    assert.equal(navette(4, longue.reculs).length, 1)
    assert.equal(navette.reculQueue(), 0)
    assert.equal(voie(0, longue.reculs).length, longue.reculs.length)
  }
})

test('allonger puis dételer en marche arrière ne déplace pas la tête et libère le passage après la queue', () => {
  const rails = exemple('village'), passage = rails.find((r) => r.passage)
  const avancer = parcours(passage, connexions(rails))
  const seule = composer('fret', 0), train = composer('fret', 6)
  const [tete] = avancer(400, seule.reculs)
  avancer.inverser()
  assert.ok(avancer.distancePassage(passage) > 300)
  assert.deepEqual(avancer(0, train.reculs)[0], tete)
  assert.equal(avancer.reculQueue(), 420)
  assert.equal(avancer.distancePassage(passage), 0)
  assert.deepEqual(avancer(0, seule.reculs), [tete])
  assert.ok(avancer.recule() && avancer.distancePassage(passage) > 300)
})

test('chaque train garde sa longueur hors visite, même si le stockage est illisible ou désactivé', (t) => {
  const avant = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (avant) Object.defineProperty(globalThis, 'localStorage', avant)
    else delete globalThis.localStorage
  })
  const stockage = new Map()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (nom) => stockage.get(nom) ?? null,
    setItem: (nom, valeur) => stockage.set(nom, valeur),
    removeItem: (nom) => stockage.delete(nom),
  } })
  const fiche = (id) => ficheTrain(modele(id), 'rame.test.depot')
  fiche('vapeur').regler(0, false)
  const fret = fiche('fret')
  fret.regler(5, false)
  fret.regler(2, true)
  assert.equal(fret.rame.nombre, 2)
  assert.equal(fiche('fret').rame.nombre, 5)
  assert.equal(fiche('vapeur').rame.nombre, 0)
  fret.reprendre()
  assert.equal(fret.rame.nombre, 5)
  fret.regler(1, false)
  assert.equal(stockage.size, 1)
  stockage.set('edikabe.my-little-track-builder.rame.test.depot.vapeur', '1000')
  assert.equal(fiche('vapeur').rame.nombre, 1)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('interdit') } })
  const tgv = fiche('tgv-m')
  tgv.regler(3, false)
  tgv.regler(6, true)
  tgv.reprendre()
  assert.equal(tgv.rame.nombre, 3)
})
