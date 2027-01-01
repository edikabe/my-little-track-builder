import { test } from 'node:test'
import assert from 'node:assert/strict'
import { connexions, direction, exemple, memePoint, options, pieces } from '../src/prototype/reseau.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { parcours } from '../src/prototype/train.ts'
import { restaurer, serialiser } from '../src/prototype/sauvegarde.ts'
import { hasard } from '../src/prototype/generateur/hasard.ts'
import { album, modes, teintes } from '../src/prototype/generateur/propositions.ts'
import { circuitValide } from '../src/prototype/generateur/validite.ts'
import { empreinte } from '../src/prototype/generateur/variete.ts'
import { tracer } from '../src/prototype/generateur/traces.ts'

test('le plateau propose une surprise et seulement l’action pertinente', () => {
  assert.deepEqual(modes([], 0), ['surprise'])
  assert.deepEqual(modes(exemple('lac'), 2), ['surprise', 'completer'])
  assert.deepEqual(modes(exemple('huit'), 0), ['surprise', 'agrandir'])
})

test('un assemblage fermé ne suffit pas : refuser les réseaux isolés et les superpositions', () => {
  const huit = exemple('huit')
  const autre = huit.map(r => ({ ...r, x: r.x + 1200 }))
  assert.ok(circuitValide(huit))
  assert.equal(connexions([...huit, ...autre]).libres.length, 0)
  assert.ok(!circuitValide([...huit, ...autre]))
  assert.ok(!circuitValide([...huit, ...huit]))
  assert.ok(!circuitValide(exemple('lac')))
  assert.ok(!circuitValide([]))
})

test('remplacer le pont par des droites conserve les raccords mais crée une collision', () => {
  const pont = exemple('pont')
  const sol = [-200, -100, 0, 100].map(x => ({ ...options('droite')[0], x }))
  const croisementSauvage = [...sol, ...pont.slice(1)]
  assert.ok(circuitValide(pont))
  assert.equal(connexions(croisementSauvage).libres.length, 0)
  assert.ok(!circuitValide(croisementSauvage))
})

function anneauxCroises() {
  // Deux ovales perpendiculaires avec quatre croisements communs.
  // Seul le bois est partagé, jamais la voie.
  const virages = exemple('village').filter(r => r.piece.famille === 'virage')
    .map(r => ({ ...r, x: r.x + 150 * Math.sign(r.x) }))
  const droite = options('droite')[0], courte = options('courte')[0]
  const horizontal = [...virages]
  for (const sens of [-1, 1]) {
    const cap = sens * 90, y = sens * 150
    for (const x of [-250, 200]) horizontal.push({ ...courte, cap, x: x * sens, y })
    for (const x of [-100, 0]) horizontal.push({ ...droite, cap, x: x * sens, y })
  }
  const rails = horizontal.concat(horizontal.map(r => ({ ...r, x: r.y, y: -r.x, cap: r.cap + 90 })))
  for (const x of [-150, 150]) for (const y of [-150, 150]) {
    const cap = x === y ? Math.sign(y) * 90 : x > 0 ? 180 : 0
    const { x: dx, y: dy } = direction(cap)
    rails.push({ ...options('croisement')[0], cap, x: x - 50 * dx, y: y - 50 * dy })
  }
  return rails
}

test('deux ovales qui partagent quatre croisements restent inaccessibles l’un depuis l’autre', () => {
  const rails = anneauxCroises()
  assert.equal(connexions(rails).libres.length, 0)
  const poses = []
  for (const r of rails) {
    assert.equal(obstacle(r, poses, connexions(poses)), '')
    poses.push(r)
  }
  assert.ok(!circuitValide(rails))
  assert.ok(!circuitValide(rails.reverse()))
})

test('un huit, un miroir et une rotation ne comptent pas pour trois surprises', () => {
  const huit = exemple('huit')
  const miroir = huit.map(r => ({ ...r, miroir: !r.miroir, x: -r.x, cap: -r.cap }))
  const pivot = huit.map(r => ({ ...r, x: r.y + 800, y: -r.x, cap: r.cap + 90 })).reverse()
  assert.equal(empreinte(huit).forme, empreinte(miroir).forme)
  assert.equal(empreinte(huit).forme, empreinte(pivot).forme)
  assert.notEqual(empreinte(huit).forme, empreinte(exemple('pont')).forme)
})

test('les circuits sans aiguillage traversent toutes les voies, y compris les deux axes des croisements', () => {
  const tirer = hasard(917)
  let controles = 0
  for (let i = 0; i < 32; i++) {
    const rails = tracer(tirer)
    if (!rails || !circuitValide(rails)) continue
    const rouler = parcours(rails[0], connexions(rails))
    const longueur = rails.flatMap(r => r.piece.trajets).reduce((s, t) => s + t.longueur, 0)
    assert.equal(empreinte(rails).longueur, longueur)
    for (const sens of [-1, 1]) {
      const origine = rouler.devant(0)
      const retour = rouler.devant(sens * longueur)
      assert.ok(memePoint(origine, retour))
      assert.ok(Math.abs((retour.cap - origine.cap + 900) % 360 - 180) < 1e-7)
    }
    controles++
  }
  assert.ok(controles >= 25)
})

test('Surprends-moi : vraie géométrie, diversité et réouverture des nouveautés', async () => {
  const memoire = [], base = exemple('lac')
  const a = album(base, hasard(71), memoire)
  const formes = new Set(), styles = new Set()
  for (let i = 0; i < 24; i++) {
    const idee = await a.proposer('surprise')
    assert.ok(idee)
    const { rails, profil } = idee
    assert.ok(circuitValide(rails))
    assert.ok(!rails.some(r => base.includes(r)))
    assert.equal(teintes('surprise', base, rails).size, 0)
    const poses = []
    for (const r of rails) {
      assert.ok(pieces.includes(r.piece))
      assert.equal(obstacle(r, poses, connexions(poses)), '')
      poses.push(r)
    }
    const reprise = restaurer(serialiser({ rails, passe: [base], futur: [] }))
    assert.ok(circuitValide(reprise.rails))
    assert.equal(empreinte(reprise.rails).forme, profil.forme)
    assert.equal(reprise.passe.length, 1)
    formes.add(profil.forme)
    styles.add(profil.style)
  }
  assert.ok(formes.size >= 18)
  assert.ok(styles.size >= 4)
  assert.ok(a.liste.some(i => i.profil.ponts))
  assert.ok(a.liste.some(i => i.profil.croisements))
  assert.ok(a.liste.some(i => i.profil.aiguillages))
  assert.equal(memoire.length, 12)
  assert.equal(a.liste.length, 24)
  assert.deepEqual(memoire, a.liste.slice(-12).reverse().map(i => i.profil))
  assert.equal(a.position, 23)
  assert.equal(a.choisir(1), a.liste[1])
  assert.equal(a.choisir(-1), undefined)
  assert.equal(a.choisir(24), undefined)
  assert.equal(a.position, 1)
  assert.equal(a.choix, a.liste[1])
  a.fermer()
  assert.equal(await a.proposer(), undefined)
})

test('ne pas rebaptiser la même solution quand un seul rail suffit à fermer la voie', async () => {
  const memoire = []
  const a = album(exemple('village').slice(0, -1), hasard(123), memoire)
  const premiere = await a.proposer('completer')
  assert.ok(premiere)
  assert.equal(await a.proposer(), undefined)
  assert.equal(a.choix, premiere)
  assert.equal(a.liste.length, 1)
  assert.equal(memoire.length, 1)
})

test('à graine égale, les surprises se rejouent sans dépendre de la navigation', async () => {
  const a = album([], hasard(446), [])
  const b = album([], hasard(446), [])
  for (let i = 0; i < 4; i++) {
    const idee = await a.proposer('surprise')
    assert.ok(idee)
    assert.deepEqual(await b.proposer('surprise'), idee)
    a.choisir(0)
  }
})

test('une annulation ou deux demandes simultanées ne laissent pas de proposition tardive', async () => {
  const memoire = [], base = exemple('lac'), avant = structuredClone(base)
  const a = album(base, hasard(123), memoire)
  const creation = a.proposer('completer')
  const doublon = a.proposer('surprise')
  a.fermer()
  assert.ok(a.signal.aborted)
  assert.equal(await doublon, undefined)
  assert.equal(await creation, undefined)
  assert.equal(a.liste.length, 0)
  assert.equal(memoire.length, 0)
  assert.deepEqual(base, avant)
})

test('Encore repart de la base, distingue les remplacements et préserve le plateau en cas d’échec', async () => {
  const base = exemple('village'), avant = structuredClone(base)
  const a = album(base, hasard(43), [])
  for (let i = 0; i < 3; i++) {
    const { rails } = await a.proposer(i ? undefined : 'agrandir')
    const couleurs = teintes('agrandir', base, rails)
    assert.equal([...couleurs.values()].filter(c => c === 2).length, 2)
    assert.equal([...couleurs.values()].filter(c => c === 0).length, rails.length - base.length)
    assert.ok(!base.some(r => couleurs.has(r)))
  }
  const b = album(base, hasard(1), [])
  assert.equal(await b.proposer('completer'), undefined)
  assert.equal(b.choix, undefined)
  assert.deepEqual(base, avant)
  const lac = exemple('lac')
  const c = album(lac, hasard(13), [])
  const { rails } = await c.proposer('completer')
  const ajouts = teintes('completer', lac, rails)
  assert.equal(ajouts.size, rails.length - lac.length)
  assert.ok([...ajouts.values()].every(v => v === 0))
})

test('un seul panneau : compléter le lac, garder, agrandir deux fois et annuler étape par étape', async () => {
  const base = exemple('lac')
  const a = album(base, hasard(71), [])
  const commandes = () => a.commandes(2)
  const debut = { surprise: true, completer: true, agrandir: false, variante: false, annuler: false }
  assert.deepEqual(commandes(), debut)
  assert.equal(await a.proposer(), undefined)
  assert.equal(await a.proposer('agrandir'), undefined)
  assert.equal(a.garder(), undefined)
  assert.equal(a.annuler(), undefined)
  const boucle = await a.proposer('completer')
  assert.equal(boucle.origine, base)
  assert.ok(boucle.modification)
  assert.equal(a.plateau, base)
  assert.deepEqual(commandes(), { ...debut, completer: false, agrandir: true, variante: true })
  assert.equal(a.garder(), boucle)
  assert.equal(a.plateau, boucle.rails)
  assert.equal(a.choix, undefined)
  assert.equal(a.position, -1)
  assert.equal(a.liste.length, 0)
  assert.deepEqual(commandes(), { ...debut, completer: false, agrandir: true, annuler: true })
  const detour = await a.proposer('agrandir')
  assert.equal(detour.origine, boucle.rails)
  assert.equal(a.annuler(), undefined)
  assert.equal(a.garder(), detour)
  const suite = await a.proposer('agrandir')
  assert.equal(suite.origine, detour.rails)
  assert.ok(suite.modification && circuitValide(suite.rails))
  assert.equal(a.garder(), suite)
  assert.equal(a.annuler(), suite)
  assert.equal(a.garde, detour)
  assert.equal(a.annuler(), detour)
  assert.equal(a.garde, boucle)
  assert.equal(a.annuler(), boucle)
  assert.equal(a.plateau, base)
  assert.equal(a.garde, undefined)
  assert.equal(a.annuler(), undefined)
  assert.deepEqual(commandes(), debut)
})

test('agrandir un aperçu puis Encore compare deux détours sur la même surprise sans toucher à la sauvegarde ouverte', async () => {
  const base = exemple('lac'), avant = structuredClone(base)
  const a = album(base, hasard(71), [])
  const surprise = await a.proposer('surprise')
  assert.deepEqual(a.commandes(2), { surprise: false, completer: false, agrandir: true, variante: true, annuler: false })
  assert.equal(await a.proposer('completer'), undefined)
  const detour = await a.proposer('agrandir')
  const variante = await a.proposer()
  assert.equal(surprise.modification, false)
  assert.equal(detour.modification, false)
  assert.equal(variante.modification, false)
  for (const idee of [detour, variante]) {
    assert.equal(idee.origine, surprise.rails)
    assert.equal(idee.mode, 'agrandir')
    assert.ok(idee.rails.length > surprise.rails.length)
    assert.ok(circuitValide(idee.rails))
  }
  assert.notDeepEqual(detour.rails, variante.rails)
  assert.equal(a.choisir(1), detour)
  const suite = await a.proposer('agrandir')
  assert.equal(suite.origine, detour.rails)
  assert.equal(suite.modification, false)
  assert.equal(a.plateau, base)
  assert.equal(a.garder(), suite)
  assert.equal(a.annuler(), suite)
  assert.equal(a.plateau, base)
  assert.deepEqual(base, avant)
})

test('Mon plateau garde les miniatures ; chaque idée retrouve son mode, sa base et son lien au circuit nommé', async () => {
  const base = exemple('lac'), a = album(base, hasard(77), [])
  const surprise = await a.proposer('surprise')
  a.revenir()
  assert.equal(a.position, -1)
  assert.equal(a.liste.length, 1)
  assert.ok(a.commandes(2).completer)
  assert.equal(a.garder(), undefined)
  const boucle = await a.proposer('completer')
  const extension = await a.proposer('agrandir')
  assert.equal(extension.origine, boucle.rails)
  assert.ok(extension.modification)
  assert.equal(a.choisir(0), surprise)
  const autre = await a.proposer()
  assert.equal(autre.mode, 'surprise')
  assert.ok(!autre.modification)
  assert.equal(a.choisir(2), extension)
  const variante = await a.proposer()
  assert.equal(variante.origine, boucle.rails)
  assert.ok(variante.modification)
  a.choisir(1)
  assert.equal(a.garder(), boucle)
  assert.equal(a.choisir(0), undefined)
  await a.proposer('surprise')
  a.revenir()
  assert.equal(a.plateau, boucle.rails)
  assert.equal(a.annuler(), boucle)
  assert.equal(a.plateau, base)
  assert.equal(a.liste.length, 0)
})

test('un plateau vide ou une série fermée interdit les opérations sans point de départ', async () => {
  const a = album([], hasard(1), [])
  assert.deepEqual(a.commandes(0), { surprise: true, completer: false, agrandir: false, variante: false, annuler: false })
  assert.equal(await a.proposer('completer'), undefined)
  assert.equal(await a.proposer('agrandir'), undefined)
  const premiere = await a.proposer('surprise')
  a.garder()
  const seconde = await a.proposer('surprise')
  a.fermer()
  assert.equal(a.garder(), undefined)
  assert.equal(a.choisir(0), undefined)
  a.revenir()
  assert.equal(a.choix, seconde)
  assert.equal(a.plateau, premiere.rails)
  assert.equal(await a.proposer('agrandir'), undefined)
})

test('une nouvelle recherche annulée ne peut ni modifier le plateau gardé ni déplacer la sélection', async () => {
  const a = album(exemple('lac'), hasard(71), [])
  const boucle = await a.proposer('completer')
  a.garder()
  const apercu = await a.proposer('surprise')
  const enCours = a.proposer()
  assert.equal(a.garder(), undefined)
  a.revenir()
  assert.equal(a.choix, apercu)
  a.fermer()
  assert.equal(await enCours, undefined)
  assert.equal(a.choix, apercu)
  assert.equal(a.plateau, boucle.rails)
  assert.equal(a.garde, boucle)
  assert.deepEqual(a.liste, [apercu])
})

test('Encore sur un huit change aussi les raccordements, même après un retour aux miniatures', async () => {
  const huit = exemple('huit')
  const a = album(huit, hasard(91), [])
  const paire = idee => huit.flatMap((r, i) => idee.rails[i] === r ? [] : [i])
  const paires = new Set()
  for (let i = 0; i < 12; i++) {
    if (i === 6) a.choisir(1)
    const selection = a.choix
    const idee = await a.proposer(i ? undefined : 'agrandir')
    assert.ok(idee)
    assert.equal(idee.origine, huit)
    if (selection) assert.notDeepEqual(paire(idee), paire(selection))
    paires.add(paire(idee).join(':'))
  }
  assert.ok(paires.size >= 5)
})
