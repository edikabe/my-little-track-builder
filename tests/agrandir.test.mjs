import { test } from 'node:test'
import assert from 'node:assert/strict'
import { agrandir } from '../src/prototype/generateur/agrandir.ts'
import { hasard } from '../src/prototype/generateur/hasard.ts'
import { tracer } from '../src/prototype/generateur/traces.ts'
import { circuitValide } from '../src/prototype/generateur/validite.ts'
import { connexions, exemple, memePoint, monde, options, surTrajet, voieActive } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'

function ovale() {
  const rails = exemple('lac')
  for (let i = 0; i < 2; i++) {
    const { libres } = connexions(rails)
    rails.push(options('droite', libres[0], libres)[0])
  }
  return rails
}

function verifier(avant, apres) {
  assert.ok(apres && circuitValide(apres))
  assert.equal(avant[0], apres[0])
  const ajouts = apres.slice(avant.length)
  assert.ok(ajouts.length > 0)
  const aiguillages = []
  for (const [i, ancien] of avant.entries()) {
    const nouveau = apres[i]
    if (nouveau === ancien) continue
    assert.ok(!ancien.passage && ['droite', 'virage'].includes(ancien.piece.famille))
    assert.equal(nouveau.piece.famille, 'deux')
    assert.equal(nouveau.voie, ancien.piece.famille === 'virage' ? 1 : 0)
    aiguillages.push(nouveau)
    // Le tronc peut prendre la place de l'un ou l'autre des deux raccords.
    const inverse = !memePoint(ancien, nouveau)
    for (const f of [0, 0.25, 0.5, 0.75, 1]) {
      const p = monde(ancien, surTrajet(voieActive(ancien), f))
      const q = monde(nouveau, surTrajet(voieActive(nouveau), inverse ? 1 - f : f))
      assert.ok(memePoint(p, q))
    }
  }
  assert.equal(aiguillages.length, 2)
  // Avec les aiguillages tels que proposés, le trajet réel reste celui du départ.
  const origine = parcours(avant[0], connexions(avant))
  const conserve = parcours(apres[0], connexions(apres))
  const distanceMax = avant.flatMap(r => r.piece.trajets).reduce((s, t) => s + t.longueur, 0)
  for (let d = 0; d < distanceMax; d += 43) {
    assert.ok(memePoint(origine.devant(d), conserve.devant(d)))
    assert.ok(memePoint(origine.devant(-d), conserve.devant(-d)))
  }
  // En déviant depuis chaque tronc, parcourir toute la bretelle et revenir
  // sur le tronc opposé, même si ce dernier reste réglé sur l'ancien tracé.
  for (const [i, a] of aiguillages.entries()) {
    const depart = { ...a, voie: 1 - a.voie }, retour = aiguillages[1 - i]
    const branche = retour.piece.trajets[1 - retour.voie]
    const rouler = parcours(depart, connexions(apres.map(r => r === a ? depart : r)))
    const longueur = ajouts.reduce((s, r) => s + voieActive(r).longueur, 0)
    const distance = voieActive(depart).longueur / 2 + longueur + branche.longueur / 2
    assert.ok(memePoint(rouler.devant(distance), monde(retour, surTrajet(branche, 0.5))))
  }
}

test('agrandir un circuit fermé plusieurs fois conserve les voies, passages et aiguillages déjà posés', () => {
  for (let rails of [ovale(), ...['village', 'huit', 'pont', 'boucle'].map(exemple)]) {
    const tirer = hasard(42)
    for (let i = 0; i < 3; i++) {
      const avant = structuredClone(rails)
      const apres = agrandir(rails, tirer)
      assert.deepEqual(rails, avant)
      verifier(rails, apres)
      rails = apres
    }
  }
})

test('une même graine reproduit la dérivation ; les variantes exploitent droites et courbes', () => {
  const rails = ovale()
  const longueurs = new Set(), voies = new Set(), paires = new Set()
  for (let i = 0; i < 12; i++) {
    const graine = i * 0x9e3779b9
    const suite = agrandir(rails, hasard(graine))
    assert.deepEqual(suite, agrandir(rails, hasard(graine)))
    verifier(rails, suite)
    longueurs.add(suite.length)
    const branches = suite.filter(r => r.piece.famille === 'deux').map(r => r.voie)
    voies.add(branches[0])
    paires.add(branches.sort().join(''))
  }
  assert.deepEqual(paires, new Set(['00', '01', '11']))
  assert.ok(longueurs.size >= 3)
  assert.deepEqual(voies, new Set([0, 1]))
})

test('la dérivation se referme aussi sur les formes procédurales', () => {
  for (let i = 0; i < 8; i++) {
    const tirer = hasard(i * 0x9e3779b9)
    const rails = tracer(tirer)
    assert.ok(rails && circuitValide(rails))
    verifier(rails, agrandir(rails, tirer))
  }
})

test('pas de proposition sur un plateau vide, un réseau ouvert ou deux boucles indépendantes', () => {
  assert.equal(agrandir([], hasard(1)), undefined)
  assert.equal(agrandir(exemple('lac'), hasard(1)), undefined)
  const anneau = ovale()
  assert.equal(agrandir([...anneau, ...anneau], hasard(1)), undefined)
  const deux = [...anneau, ...ovale().map(r => ({ ...r, x: r.x + 1000 }))]
  assert.equal(connexions(deux).libres.length, 0)
  assert.equal(agrandir(deux, hasard(1)), undefined)
})

test('sur le huit, relier les deux lobes au lieu de recopier leur demi-tour', () => {
  const huit = exemple('huit')
  // La seule pièce commune est le croisement : ses axes ne communiquent pas.
  const gauche = huit.filter(r => r.x < 0), droite = huit.filter(r => r.x > 0)
  const paires = new Set()
  for (let i = 0; i < 10; i++) {
    const suite = agrandir(huit, hasard(i * 0x9e3779b9))
    verifier(huit, suite)
    const changes = huit.filter((r, i) => suite[i] !== r)
    assert.ok(changes.some(r => gauche.includes(r)) && changes.some(r => droite.includes(r)),
      'Le détour reste sur le même lobe')
    paires.add(changes.map(r => huit.indexOf(r)).join('-'))
  }
  assert.ok(paires.size >= 3, 'Toujours les mêmes deux aiguillages')
})

test('un rail sous le pont ne doit pas épuiser la recherche avec des aiguillages impossibles', () => {
  for (const graine of [3, 6]) {
    const tirer = hasard(graine * 0x9e3779b9)
    const premier = agrandir(exemple('pont'), tirer)
    assert.ok(premier)
    const second = agrandir(premier, tirer)
    verifier(premier, second)
    // La droite centrale doit rester sous l'arche sans devenir un aiguillage.
    assert.equal(second[9], premier[9])
  }
})

test('agrandir plusieurs fois le village explore de nouveaux espaces au lieu de longer les mêmes voies', () => {
  const centre = r => monde(r, surTrajet(voieActive(r), .5))
  let explorations = 0, liaisons = 0, ponts = 0
  for (const graine of [10, 13]) {
    const tirer = hasard(graine * 0x9e3779b9)
    let rails = exemple('village')
    const debut = rails.length
    for (let i = 0; i < 6; i++) {
      const suite = agrandir(rails, tirer)
      verifier(rails, suite)
      const ajouts = suite.slice(rails.length)
      const existant = rails.map(centre)
      const traverse = ajouts.some(r => r.piece.famille === 'pont')
      if (traverse) ponts++
      // Un pont peut traverser le réseau en son cœur. Sinon, aller à plus
      // de trois pas des centres des anciennes pièces, au moins une fois.
      const loin = ajouts.map(centre).some(p => existant.every(q => Math.hypot(p.x - q.x, p.y - q.y) > 175))
      if (traverse || loin) explorations++
      const [a, b] = rails.flatMap((r, j) => suite[j] === r ? [] : [j])
      if (a < debut && b >= debut) liaisons++
      rails = suite
    }
  }
  assert.ok(explorations >= 10, 'Les déviations longent encore les voies existantes')
  assert.ok(liaisons > 0, 'Aucune liaison entre le village et une voie plus récente')
  assert.ok(ponts > 0, 'Aucune traversée du réseau')
})

test('sur un réseau dense, essayer d’autres destinations quand les premières sont bloquées', () => {
  const tirer = hasard(5 * 0x9e3779b9)
  let rails = exemple('boucle')
  for (let i = 0; i < 7; i++) {
    const suite = agrandir(rails, tirer)
    verifier(rails, suite)
    rails = suite
  }
})
