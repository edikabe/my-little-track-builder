import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera, Scene } from 'three'
import { culture, habitation, relief } from '../src/prototype/alentours.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { allees } from '../src/prototype/chemins-3d.ts'
import { emprises } from '../src/prototype/implantation.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { pistes, sectionSeparee } from '../src/prototype/pistes.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { univers } from '../src/prototype/univers.ts'

const rue = (z, x = 220) => ({ route: true, points: [{ x: 0, z }, { x, z }] })
const ruesCourtes = Array.from({ length: 10 }, (_, i) => rue(-180 * (i + 1), 90))
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const longueur = ({ points }) => points.slice(1).reduce((s, p, i) => s + distance(p, points[i]), 0)

test('réserver quelques grands axes, en priorité près des gares, sans modifier la voirie', () => {
  const rues = Array.from({ length: 12 }, (_, i) => rue(i * 180))
  const avant = structuredClone(rues)
  const gare = { x: 0, z: 1860, rayon: 25 }
  const tracer = (u) => pistes(rues, [gare], [gare], u)
  const ville = tracer('ville')
  assert.deepEqual(tracer('ville'), ville)
  assert.ok(ville.length > tracer('village').length)
  assert.ok(tracer('campagne').length < ville.length)
  for (const u of univers) {
    const voies = tracer(u)
    assert.ok(voies.length > 0 && voies.length < rues.length)
    assert.ok(distance(voies[0].points[0], gare) < 110, u)
    assert.ok(voies.every((p) => p.piste && !p.route && !p.liaison))
    assert.ok(voies.reduce((s, p) => s + longueur(p), 0) <= 0.32 * rues.length * 220)
  }
  assert.deepEqual(rues, avant)
})

test('ni rue unique, ni ruelles, ni allées, ni liaisons virtuelles à équiper', () => {
  assert.deepEqual(pistes([rue(0, 900)], [], [], 'ville'), [])
  const voies = [
    ...ruesCourtes, { ...rue(0), route: false }, { ...rue(160), liaison: 'passage' },
    { ...rue(320), liaison: 'tunnel' }, { route: true, points: [] }, rue(480, 0),
  ]
  assert.deepEqual(pistes(voies, [], [], 'ville'), [])
})

test('changer de côté ou renoncer plutôt que couper un obstacle ou une allée', () => {
  const rues = [rue(0), ...ruesCourtes]
  const planter = (obstacles) => pistes(rues, obstacles, [], 'ville')
  const [libre] = planter([])
  const z = sectionSeparee(libre.points)[1].z
  const champ = { x: 110, z, rayon: 24 }
  const [opposee] = planter([champ])
  assert.equal(sectionSeparee(opposee.points)[1].z, -z)
  assert.deepEqual(planter([champ, { ...champ, z: -z }]), [])
  const allee = { route: false, points: [{ x: 110, z: 0 }, { x: 110, z: -2 * z }] }
  assert.deepEqual(pistes([...rues, allee], [champ], [], 'ville'), [])
})

test('les deux raccords rejoignent le bord de leur rue en retrait des portails et carrefours', () => {
  const entree = { route: true, liaison: 'tunnel', points: [{ x: 0, z: 0 }, { x: 0, z: 200 }] }
  const jonction = { route: true, points: [{ x: 320, z: 0 }, { x: 320, z: 70 }] }
  const [piste] = pistes([rue(0, 320), ...ruesCourtes, entree, jonction], [], [], 'ville')
  for (const p of [piste.points[0], piste.points.at(-1)]) {
    assert.ok(Math.abs(p.z) <= 12 && Math.abs(p.z) >= 10.5)
    assert.ok(distance(p, entree.points[0]) >= 32 && distance(p, jonction.points[0]) >= 26)
  }
  for (const p of sectionSeparee(piste.points)) assert.ok(Math.abs(p.z) >= 26)
})

test('les biseaux aussi dégagent les bâtiments, les prés, les rails et les autres pistes', () => {
  for (const nom of ['lac', 'village', 'boucle', 'huit', 'pont']) {
    const rails = exemple(nom)
    for (const u of univers) for (const densite of [5, 50, 100]) {
      const plan = amenager(rails, [], densite, u)
      const voies = plan.rues.filter((r) => r.piste)
      const axes = plan.rues.filter((r) => r.route && !r.liaison)
      assert.ok(voies.length <= axes.length / 2)
      if (densite === 50) assert.ok(voies.length, nom + ' / ' + u)
      const obstacles = emprises(rails).concat(plan.gare, plan.lac ?? [], plan.pres,
        plan.decors.filter((d) => habitation(d.modele) || relief(d.modele) || culture(d.modele) || d.modele === 'halte'))
      for (const { points } of voies) {
        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1], b = points[i]
          const dx = b.x - a.x, dz = b.z - a.z
          // Point du segment le plus proche de chaque obstacle, entre deux jalons compris.
          for (const o of obstacles) {
            const t = Math.min(1, Math.max(0, ((o.x - a.x) * dx + (o.z - a.z) * dz) / (dx * dx + dz * dz)))
            const d2 = (a.x + t * dx - o.x) ** 2 + (a.z + t * dz - o.z) ** 2
            assert.ok(d2 >= (o.rayon + 6.5) ** 2)
          }
        }
        for (const p of points) obstacles.push({ ...p, rayon: 6.5 })
      }
    }
  }
})

test('un rail en aperçu libère la piste, son annulation restitue le même plan', () => {
  const rails = exemple('lac')
  const plan = (apercu) => amenager(rails, apercu, 50, 'village')
  const avant = plan([])
  const voie = avant.rues.find((r) => r.piste).points
  const p = voie[Math.floor(voie.length / 2)]
  const survol = [{ ...options('longue')[0], x: p.x, y: -p.z }]
  for (const piste of plan(survol).rues.filter((r) => r.piste))
    for (const q of piste.points) assert.ok(distance(p, q) > 25)
  assert.deepEqual(plan([]), avant)
})

test('une longue piste accueille vélo et trottinette hors de la chaussée, même en mouvement', () => {
  const rues = [rue(0, 320), ...ruesCourtes]
  const voies = pistes(rues, [], [], 'ville')
  assert.equal(voies.length, 1)
  const scene = new Scene(), camera = new OrthographicCamera()
  const trafic = mobilites(scene)
  trafic.placer([...rues, ...voies])
  const cycles = scene.children.filter((o) => o.name !== 'voiture')
  const autos = scene.children.filter((o) => o.name === 'voiture')
  assert.deepEqual(cycles.map((o) => o.name), ['vélo', 'trottinette'])
  assert.ok(autos.some((o) => o.position.z === 0))
  const z = sectionSeparee(voies[0].points)[1].z
  for (let i = 0; i < 300; i++) {
    trafic.animer(i / 10, camera)
    for (const o of autos) assert.ok(rues.some((r) => o.position.z === r.points[0].z))
    for (const { position: p } of cycles) {
      assert.equal(p.z, z)
      assert.ok(p.x > 35 && p.x < 285)
      for (const auto of autos) assert.ok(distance(p, auto.position) >= 22)
    }
    assert.ok(distance(cycles[0].position, cycles[1].position) >= 22)
  }
})

test('le revêtement et les pochoirs partagent le maillage des rues et disparaissent avec le décor', () => {
  const scene = new Scene(), tracer = allees(scene)
  const rues = [rue(0), ...ruesCourtes]
  tracer(rues)
  const mesh = scene.children.find((o) => o.isMesh)
  const taille = mesh.geometry.attributes.position.count
  tracer([...rues, ...pistes(rues, [], [], 'ville')])
  assert.deepEqual(scene.children.filter((o) => o.isMesh), [mesh])
  const { position, color } = mesh.geometry.attributes
  assert.ok(position.count > taille)
  assert.equal(color.count, position.count)
  assert.ok(position.array.every(Number.isFinite))
  tracer([])
  assert.equal(mesh.visible, false)
  assert.equal(mesh.geometry.attributes.position.count, 0)
})
