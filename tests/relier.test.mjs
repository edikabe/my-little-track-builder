import { test } from 'node:test'
import assert from 'node:assert/strict'
import { accoles, bouts, connexions, exemple, options, pieces } from '../src/prototype/reseau.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { chercherArrivees, relier } from '../src/prototype/relier.ts'

// Rejouer chaque pose comme dans l'éditeur et vérifier l'identité des bouts restés libres.
async function verifier(rails, stock, i = 0, j = 1) {
  const reseau = connexions(rails)
  const avant = structuredClone(rails)
  const a = reseau.libres[i],
    b = reseau.libres[j]
  const { ajouts, erreur } = await relier(rails, reseau, a, b, stock)
  assert.deepEqual(rails, avant)
  assert.ok(ajouts.length, erreur)
  const assemble = rails.slice()
  for (const rail of ajouts) {
    assert.ok(pieces.includes(rail.piece))
    assert.equal(obstacle(rail, assemble, connexions(assemble)), '')
    assemble.push(rail)
    if (stock) assert.ok(assemble.filter((r) => r.piece === rail.piece).length <= stock.get(rail.piece.id))
  }
  const libres = connexions(assemble).libres
  assert.deepEqual(
    libres,
    reseau.libres.filter((p) => p !== a && p !== b),
  )
  return ajouts.map((r) => r.piece.id)
}

test('Relier propose deux droites de 100 mm dans les deux sens sans modifier le lac', async () => {
  const rails = exemple('lac')
  for (const sens of [0, 1])
    assert.deepEqual(await verifier(rails, undefined, sens, 1 - sens), ['DRT-100', 'DRT-100'])
})

test('Relier ne touche pas à la troisième sortie d’un Y et peut fermer une boucle depuis une seule pièce', async () => {
  const [y] = options('y')
  for (const [a, b] of [
    [0, 1],
    [1, 2],
    [2, 0],
  ])
    await verifier([y], undefined, a, b)
  await verifier([options('virage')[0]])
})

test('Relier retrouve une fermeture double, une diagonale et un pont au-dessus de la voie existante', async () => {
  assert.deepEqual(await verifier(exemple('boucle').slice(0, -1)), ['DRT-050-FF'])
  assert.deepEqual(await verifier(exemple('huit').slice(0, -1)), ['DRT-D1'])
  assert.deepEqual(await verifier(exemple('pont').slice(1)), ['PONT-A'])
})

function barriere(x) {
  const [droite] = options('droite')
  return [
    { ...droite, x: -x - 100 },
    { ...droite, x },
    { ...droite, cap: 180, y: 50 },
  ]
}

test('Relier contourne un obstacle sans prendre un raccord voisin ni croiser sa propre piste', async () => {
  const ajouts = await verifier(barriere(200), undefined, 1, 2)
  assert.ok(ajouts.some((id) => id.startsWith('CRB')))
})

test('Relier distingue un passage bloqué, une annulation et un raccord déjà occupé', async () => {
  const rails = barriere(100),
    res = connexions(rails)
  const [occupe, a, b] = res.libres
  const echec = await relier(rails, res, a, b)
  assert.deepEqual(echec.ajouts, [])
  assert.match(echec.erreur, /passage/)
  const stop = await relier(rails, res, a, b, undefined, AbortSignal.abort())
  assert.match(stop.erreur, /annulée/)
  const suite = options('droite', occupe)[0]
  const nouveau = connexions([...rails, suite])
  const invalide = await relier(
    [...rails, suite],
    nouveau,
    nouveau.liens.keys().next().value,
    nouveau.libres[0],
  )
  assert.match(invalide.erreur, /deux bouts libres/)
  assert.equal(occupe.rail, rails[0])
})

test('Ma boîte déduit les exemplaires en place et change le tracé selon les quantités', async () => {
  const rails = exemple('lac'),
    res = connexions(rails)
  const stock = new Map([['DRT-100', 3]])
  const echec = await relier(rails, res, ...res.libres, stock)
  assert.deepEqual(echec.ajouts, [])
  assert.match(echec.erreur, /pièces restantes/)
  assert.equal(stock.get('DRT-100'), 3)
  stock.set('DRT-100', 4)
  assert.deepEqual(await verifier(rails, stock), ['DRT-100', 'DRT-100'])
  stock.set('DRT-100', 2)
  stock.set('DRT-050', 4)
  assert.deepEqual(await verifier(rails, stock), Array(4).fill('DRT-050'))
  assert.equal(stock.get('DRT-050'), 4)
})

test('les variantes à deux encoches ou deux tenons peuvent aussi servir en milieu de liaison', async () => {
  const stock = new Map([
    ['DRT-100-FF', 1],
    ['DRT-100-MM', 1],
  ])
  const refs = await verifier(exemple('lac'), stock)
  assert.deepEqual(refs.sort(), ['DRT-100-FF', 'DRT-100-MM'])
})

test('Relier distingue une arrivée raccordable d’une sortie sans tracé sur le lac', async () => {
  const rails = exemple('lac')
  rails.push(options('deux', connexions(rails).libres[0])[0])
  const reseau = connexions(rails)
  const [depart, face, branche] = reseau.libres
  const avant = structuredClone(rails)
  const choix = new Map()
  // Sans limite de stock, un pont au-dessus du virage rend aussi la branche accessible.
  const stock = new Map([['DRT-100', 3]])
  for await (const { cible, resultat } of chercherArrivees(rails, reseau, depart, stock)) choix.set(cible, resultat)
  assert.equal(choix.size, 2)
  assert.deepEqual(
    choix.get(face).ajouts.map((r) => r.piece.id),
    ['DRT-100'],
  )
  assert.equal(choix.get(branche).ajouts.length, 0)
  assert.ok(choix.get(branche).erreur)
  assert.deepEqual(rails, avant)
  assert.deepEqual(connexions([...rails, ...choix.get(face).ajouts]).libres, [branche])
})

test('Relier essaie chaque arrivée du Y avec le même stock et interrompt les essais sur annulation', async () => {
  const rails = [options('y')[0]]
  const reseau = connexions(rails),
    [depart, gauche, droite] = reseau.libres
  const stock = new Map([
    ['CRB-45-MF', 4],
    ['CRB-45', 3],
  ])
  const resultats = await Array.fromAsync(chercherArrivees(rails, reseau, depart, stock))
  assert.deepEqual(new Set(resultats.map((r) => r.cible)), new Set([gauche, droite]))
  assert.deepEqual(
    resultats.map((r) => r.resultat.ajouts.length),
    [7, 7],
  )
  assert.equal(stock.get('CRB-45'), 3)
  stock.set('CRB-45', 2)
  const limites = await Array.fromAsync(chercherArrivees(rails, reseau, depart, stock))
  assert.ok(limites.every((r) => r.resultat.ajouts.length === 0 && r.resultat.erreur.includes('restantes')))
  const controle = new AbortController()
  const recherche = chercherArrivees(rails, reseau, depart, undefined, controle.signal)
  assert.equal((await recherche.next()).done, false)
  controle.abort()
  assert.equal((await recherche.next()).done, true)
})

function prolonger(rails, port, angles) {
  for (const angle of angles) {
    const famille = angle === 'court' ? 'courte' : angle === 0 ? 'droite' : 'virage'
    const cap = port.cap + (angle === 'court' ? 0 : angle)
    const sortie = (b) => (b.cap - cap) % 360 === 0
    const rail = options(famille, port, connexions(rails).libres).find((r) => bouts(r).some(sortie))
    rails.push(rail)
    port = bouts(rail).find(sortie)
  }
  return port
}

test('Relier conserve la grande droite enfermée dans la boucle du Y', async () => {
  const haut = options('deux')[0]
  const rails = [haut]
  const [entree, dehors, boucle] = bouts(haut)
  prolonger(rails, boucle, [-45, -45, 45, 45, 0, -45, -45, -45, -45, 45, 0, -45, -45, -45])
  prolonger(rails, dehors, [-45, -45, 0, 45])
  const tronc = prolonger(rails, entree, [0, 0, 45, 45, 45, -45])
  const y = options('y', tronc).find((r) => accoles(tronc, bouts(r)[0]))
  rails.push(y)
  rails.push(options('longue', connexions(rails).libres[1])[0])
  for (const i of [1, 0]) {
    const ids = await verifier(rails, undefined, i, 1 - i)
    assert.ok(ids.some((id) => id.startsWith('PONT-') && id.includes('-O2-')))
  }
})

test('Depuis le pont enfermé, les deux sorties du trois-voies sont proposées sans toucher à la boucle', async () => {
  const bifurcation = { ...options('deux')[0], cap: 0, x: 200, y: 150, miroir: true }
  const rails = [bifurcation]
  const [entree, voie, branche] = bouts(bifurcation)
  const tronc = prolonger(rails, branche, [45, 'court'])
  const trois = options('trois', tronc).find((r) => accoles(tronc, bouts(r)[0]))
  rails.push(trois)
  const rampe = prolonger(rails, bouts(trois)[3], [45, 45, 45])
  rails.push(options('pont', rampe)[0])
  prolonger(rails, voie, [-45, -45, -45, 'court', 45])
  prolonger(rails, entree, [0, 0, 0, 45, 45, 'court', 45, -45, -45, 45, 45, 45, 45, 'court', -45, 45, 45, 'court'])
  const reseau = connexions(rails)
  assert.equal(reseau.libres.length, 3)
  const choix = await Array.fromAsync(chercherArrivees(rails, reseau, reseau.libres[2]))
  assert.equal(choix.length, 2)
  for (const { cible, resultat } of choix) {
    assert.ok(resultat.ajouts.length, resultat.erreur)
    const i = reseau.libres.indexOf(cible)
    await verifier(rails, undefined, 2, i)
    await verifier(rails, undefined, i, 2)
  }
})
