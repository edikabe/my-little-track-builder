import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera, Scene } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { culture, habitation, relief } from '../src/prototype/alentours.ts'
import { emprises } from '../src/prototype/implantation.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { exemple, options, profil } from '../src/prototype/reseau.ts'
import { univers } from '../src/prototype/univers.ts'
import { chemins } from '../src/prototype/chemins.ts'

const maison = (x, z = 0, genre = 'maison') => ({ x, z, angle: 0, taille: 1, genre })

function verifierRoutes(traces, nombre) {
  const graphe = new Map()
  const cle = (p) => [p.x, p.z].join(',')
  const allees = []
  function relier(a, b) {
    if (!graphe.has(a)) graphe.set(a, [])
    graphe.get(a).push(b)
  }
  for (const { points, route, piste } of traces) {
    if (piste) continue // Une piste n'est ni une allée ni un maillon de la chaussée.
    if (!route) {
      allees.push(points.at(-1))
      continue
    }
    for (let i = 1; i < points.length; i++) {
      const a = cle(points[i - 1]), b = cle(points[i])
      relier(a, b)
      relier(b, a)
    }
  }
  assert.ok(graphe.size, 'aucune chaussée entre les quartiers')
  const atteints = new Set([graphe.keys().next().value])
  for (const p of atteints) for (const q of graphe.get(p)) atteints.add(q)
  assert.equal(atteints.size, graphe.size, 'tronçons de route déconnectés')
  assert.equal(allees.filter((p) => atteints.has(cle(p))).length, nombre, 'des portes sans accès à la route')
}

test('deux quartiers éloignés partagent le même réseau carrossable', () => {
  const maisons = [maison(-510), maison(-380), maison(380), maison(510)]
  verifierRoutes(chemins([], maisons, [], 'village'), maisons.length)
})

const exemples = ['lac', 'village', 'huit', 'pont', 'boucle']

test('ni les gares distinctes ni des liaisons uniquement piétonnes ne remplacent une chaussée', () => {
  const batiments = [maison(0), maison(220, 0, 'gare'), maison(440, 0, 'halte'), maison(610)]
  for (const nom of univers) verifierRoutes(chemins([], batiments, [], nom), batiments.length)
})

test('boucle fermée : employer le passage existant, sinon passer sous la voie', () => {
  const rails = exemple('village')
  const sans = rails.map(({ passage, ...r }) => r)
  const liaisons = (liste) => amenager(liste, [], 50, 'village').rues
    .filter((r) => r.liaison).map((r) => r.liaison)
  assert.deepEqual(liaisons(rails), ['passage'])
  assert.deepEqual(liaisons(sans), ['tunnel'])
  assert.deepEqual(liaisons(exemple('lac')), [])
  assert.deepEqual(liaisons(rails), ['passage'])
})

test('tous les accès communiquent dans chaque univers, sans peindre sur le bois ni dans les prés', () => {
  for (const nom of exemples) {
    const rails = exemple(nom)
    const voies = emprises(rails, false)
    for (const u of univers) for (const d of [15, 50, 100]) {
      const { rues, decors, pres: animaux, lac } = amenager(rails, [], d, u)
      const batiments = decors.filter((p) => habitation(p.modele) || p.modele === 'halte')
      const reserves = [lac, ...animaux, ...decors.filter((p) => relief(p.modele) || culture(p.modele))]
      verifierRoutes(rues, 1 + batiments.length)
      for (const { points, route, liaison, piste } of rues) {
        if (liaison) continue
        for (let j = 1; j < points.length; j++) {
          const a = points[j - 1], b = points[j]
          for (const t of [0, 0.5, 1]) {
            const x = a.x + t * (b.x - a.x), z = a.z + t * (b.z - a.z)
            const marge = route ? 12 : piste ? 6.5 : 5.5
            for (const p of voies)
              assert.ok((x - p.x) ** 2 + (z - p.z) ** 2 >= (profil.largeur / 2 + marge) ** 2)
            for (const p of reserves)
              assert.ok((x - p.x) ** 2 + (z - p.z) ** 2 >= (p.rayon + marge) ** 2)
          }
        }
      }
    }
  }
})

test('en mouvement, les voitures, vélos et trottinettes du décor restent hors du gabarit ferroviaire', () => {
  const scene = new Scene(), camera = new OrthographicCamera()
  const trafic = mobilites(scene)
  const vus = new Set()
  for (const nom of exemples) {
    const rails = exemple(nom)
    const voies = emprises(rails, false)
    for (const u of univers) {
      const { rues } = amenager(rails, [], 50, u)
      trafic.placer(rues)
      for (let k = 0; k < 240; k++) {
        trafic.animer(k / 8, camera)
        for (const o of scene.children) {
          vus.add(o.name)
          const { x, y, z } = o.position
          // Le toit des voitures (10,55 mm) doit aussi passer sous le bois.
          if (y < -13 && o.name === 'voiture') {
            assert.ok(rues.some((r) => r.liaison === 'tunnel'))
            continue
          }
          // 12 mm englobent même les coins de la carrosserie en virage.
          for (const p of voies)
            if ((x - p.x) ** 2 + (z - p.z) ** 2 < (profil.largeur / 2 + 12) ** 2)
              assert.fail(`${nom} / ${u} : ${o.name} sur la voie à ${x},${z}`)
        }
      }
    }
  }
  assert.deepEqual([...vus].sort(), ['trottinette', 'voiture', 'vélo'])
})

test('haltes : quais espacés, aperçu réversible et aucune modification du circuit', () => {
  const droite = options('longue')[0]
  const rails = Array.from({ length: 14 }, (_, i) => Object.freeze({ ...droite, x: i * 150 }))
  const avant = amenager(rails, [], 50, 'village')
  const quais = avant.decors.filter((d) => d.modele === 'halte')
  assert.ok(quais.length >= 2 && quais.length <= 4)
  for (const [i, h] of quais.entries()) {
    assert.equal(Math.round(Math.abs(h.z)), 48)
    assert.ok(Math.cos(h.angle) * h.z < 0, 'le côté quai doit regarder le rail')
    for (const q of quais.slice(0, i)) assert.ok(Math.hypot(q.x - h.x, q.z - h.z) >= 660)
  }
  const apercu = [{ ...droite, x: quais[0].x, y: -quais[0].z }]
  const pendant = amenager(rails, apercu, 50, 'village')
  assert.ok(!pendant.decors.some((p) => p.x === quais[0].x && p.z === quais[0].z))
  assert.deepEqual(amenager(rails, [], 50, 'village'), avant)
})

test('changement de paysage : le relief reste hors voie, la densité zéro retire le décor', () => {
  const rails = exemple('boucle')
  const neutre = amenager(rails, [], 0, 'village')
  assert.equal(neutre.lac, undefined)
  assert.deepEqual(neutre.pres, [])
  assert.deepEqual(neutre.rues, [])
  assert.deepEqual(neutre.decors, [])
  for (const nom of univers) assert.deepEqual(amenager(rails, [], 0, nom), neutre)
  for (const [nom, signature] of [['ville', 'tour'], ['peripherie', 'pavillon'], ['campagne', 'champ'], ['montagne', 'pic']]) {
    const { decors, gare, lac } = amenager(rails, [], 100, nom)
    assert.deepEqual(gare, neutre.gare)
    assert.ok(lac)
    assert.ok(decors.some((d) => d.modele === signature))
    for (const d of decors.filter((p) => relief(p.modele))) {
      for (const p of emprises(rails))
        assert.ok(Math.hypot(d.x - p.x, d.z - p.z) >= d.rayon + p.rayon)
    }
  }
})

test('les coordonnées extrêmes ne déclenchent pas une allocation démesurée', () => {
  assert.deepEqual(chemins([], [maison(-1e9), maison(1e9)], [], 'village'), [])
})

test('la mare apparaît dès 15 % et les prés dépendent des rails posés', () => {
  const rails = exemple('lac')
  for (const [d, mare] of [[10, false], [15, true], [25, true], [40, true]]) {
    const plan = amenager(rails, [], d, 'village')
    assert.equal(Boolean(plan.lac), mare)
    for (const p of plan.pres) if (p.espece === 'veau') assert.ok(plan.pres.includes(p.mere))
  }
  const apercu = amenager([], rails, 100, 'village')
  assert.equal(apercu.lac, undefined)
  assert.deepEqual(apercu.pres, [])
})
