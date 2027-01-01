import { test } from 'node:test'
import assert from 'node:assert/strict'
import { emprises, libre, repartir } from '../src/prototype/implantation.ts'
import { alentours, culture, toits } from '../src/prototype/alentours.ts'
import { referenceDecor } from '../src/prototype/echelle.ts'
import { demiPassage, demiRoute } from '../src/prototype/passage.ts'
import { exemple, monde, options, profil, surTrajet } from '../src/prototype/reseau.ts'

function verifier(places, rails) {
  for (const [i, p] of places.entries()) {
    for (const autre of places.slice(i + 1)) {
      assert.ok(Math.hypot(p.x - autre.x, p.z - autre.z) >= p.rayon + autre.rayon)
    }
    for (const rail of rails) {
      for (const trajet of rail.piece.trajets) {
        for (let j = 0; j <= 100; j++) {
          const { x, y } = monde(rail, surTrajet(trajet, j / 100))
          assert.ok(Math.hypot(p.x - x, p.z + y) >= p.rayon + profil.largeur / 2)
        }
      }
    }
  }
}

test('un rail déplace uniquement le décor gênant, sans dérive après un aperçu ou une annulation', () => {
  const pre = { x: 50, z: 70, rayon: 43 }
  const arbre = { x: 50, z: 145, rayon: 20 }
  const origines = [pre, arbre]
  const avant = repartir(origines, [])
  const rails = [{ ...options('droite')[0], y: -70 }]
  const apres = repartir(origines, rails)
  assert.notDeepEqual(apres[0], pre)
  assert.deepEqual(apres[1], arbre)
  verifier(apres, rails)
  assert.deepEqual(repartir(origines, []), avant)
  assert.deepEqual(repartir(origines, rails), apres)
})

test('les décors concurrents retrouvent tous une place, même sur les aiguillages et le pont', () => {
  for (const nom of ['lac', 'huit', 'boucle', 'pont']) {
    const rails = exemple(nom)
    const origines = rails.map((r, i) => ({ x: r.x, z: -r.y, rayon: [55, 62, 43, 20, 13][i % 5] }))
    const places = repartir(origines, rails)
    assert.deepEqual(
      places.map((p) => p.rayon),
      origines.map((p) => p.rayon),
    )
    verifier(places, rails)
    assert.deepEqual(repartir(origines, rails.toReversed()), places)
  }
})

test('le décor suit les voies des deux côtés sans remplir les grands espaces entre tronçons', () => {
  const droite = options('longue')[0]
  const rails = Array.from({ length: 14 }, (_, i) => ({ ...droite, x: i * 150 }))
  const debut = alentours(rails.slice(0, 4), [], [], 50)
  const suite = alentours(rails, [], [], 50)
  assert.ok(suite.length > debut.length)
  assert.deepEqual(suite.filter((p) => p.x < 400), debut.filter((p) => p.x < 400))
  const loin = suite.filter((p) => p.x > 1200)
  for (const sens of [-1, 1]) {
    const cote = loin.filter((p) => p.z * sens > 0)
    assert.ok(cote.some((p) => p.modele in toits))
    assert.ok(cote.some((p) => ['sapin', 'feuillu', 'erable'].includes(p.modele)))
  }
  const separes = alentours([droite, { ...droite, x: -8000, y: 6000 }], [], [], 100)
  assert.ok(separes.some((p) => p.x < -7500 && p.z < -5500))
  assert.ok(separes.every((p) => p.x < -7500 || p.x > -500))
  assert.deepEqual(alentours([], rails, [], 100), [])
})

test('augmenter la densité conserve chaque objet, indépendamment de l’ordre des rails', () => {
  const rails = exemple('boucle')
  const leger = alentours(rails, [], [], 20)
  const dense = alentours(rails, [], [], 100)
  assert.deepEqual(alentours(rails, [], [], 0), [])
  assert.ok(leger.length > 0 && dense.length > leger.length)
  assert.deepEqual(leger, dense.filter((p) => leger.some((q) => p.x === q.x && p.z === q.z)))
  assert.deepEqual(alentours(rails.toReversed(), [], [], 100), dense)
})

test('campagne : de grandes cultures sur les axes du plateau plutôt que des carrés éparpillés', () => {
  const rails = exemple('lac')
  const champs = alentours(rails, [], [], 50, 'campagne', referenceDecor).filter((d) => culture(d.modele))
  assert.ok(champs.length >= 2 && champs.length <= 6)
  assert.deepEqual(new Set(champs.map((d) => d.modele)), new Set(['champ', 'champVert']))
  for (const d of champs) {
    assert.ok(Number.isInteger(d.angle / (Math.PI / 2)))
    assert.equal(d.taille, 1)
    // Le champ est à cheval sur deux cases, au milieu de leur bord commun.
    const vertical = Math.abs(Math.sin(d.angle)) > 0.5
    assert.equal(Math.abs(d.x % 128), vertical ? 64 : 0)
    assert.equal(Math.abs(d.z % 128), vertical ? 0 : 64)
  }
})

test('campagne : densifier ne déplace ni les champs ni les arbres et les réserves restent libres', () => {
  const rails = exemple('boucle')
  const reserves = repartir([{ x: -380, z: 190, rayon: 64 }], rails)
  const plan = (densite) => alentours(rails, [], reserves, densite, 'campagne')
  const leger = plan(15), dense = plan(100)
  assert.ok(leger.some((p) => culture(p.modele)) && dense.length > leger.length)
  assert.deepEqual(leger, dense.filter((p) => leger.some((q) => p.x === q.x && p.z === q.z)))
  assert.deepEqual(alentours(rails.toReversed(), [], reserves, 100, 'campagne'), dense)
  verifier([...reserves, ...dense], rails)
})

test('un aperçu en bout de champ retire la parcelle entière sans en faire apparaître ailleurs', () => {
  const rails = exemple('lac')
  const plan = (apercu) => alentours(rails, apercu, [], 100, 'campagne').filter((d) => culture(d.modele))
  const avant = plan([])
  for (const champ of avant) {
    const x = champ.x + 82 * Math.cos(champ.angle), z = champ.z - 82 * Math.sin(champ.angle)
    const apercu = [{ ...options('courte')[0], x, y: -z }]
    const voies = emprises(apercu)
    const pendant = plan(apercu)
    assert.ok(pendant.length < avant.length)
    assert.deepEqual(pendant, avant.filter((p) => libre(voies, p.x, p.z, p.rayon + 4)))
  }
  assert.deepEqual(plan([]), avant)
})

test('un aperçu dégage les objets gênants, sans agrandir le village ni laisser de traces', () => {
  const rails = exemple('lac')
  const avant = alentours(rails, [], [], 100)
  const cible = avant.find((p) => p.modele in toits)
  const pont = { ...options('pont')[0], x: cible.x, y: -cible.z }
  const pendant = alentours(rails, [pont], [], 100)
  assert.ok(pendant.length < avant.length)
  assert.deepEqual(pendant, avant.filter((p) => pendant.some((q) => p.x === q.x && p.z === q.z)))
  verifier(pendant, [pont])
  assert.deepEqual(alentours(rails, [], [], 100), avant)
})

test('même dense, le décor respecte le village, les prés, les aiguillages, le pont et la route', () => {
  for (const nom of ['pont', 'boucle', 'village']) {
    const rails = exemple(nom)
    const reserves = repartir([
      { x: -60, z: 0, rayon: 55 },
      { x: 90, z: 5, rayon: 64 },
      { x: -160, z: 218, rayon: 43 },
    ], rails)
    const ajouts = alentours(rails, [], reserves, 100)
    verifier([...reserves, ...ajouts], rails)
    for (const route of rails.filter((r) => r.passage)) {
      for (let x = -demiRoute; x <= demiRoute; x += 2) {
        const p = monde(route, { x, y: route.piece.trajets[0].longueur / 2, cap: 0 })
        for (const d of ajouts) assert.ok(Math.hypot(d.x - p.x, d.z + p.y) >= d.rayon + demiPassage)
      }
    }
  }
})
