import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, Mesh, OrthographicCamera, PlaneGeometry, Raycaster, Scene, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { emprises } from '../src/prototype/implantation.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { souterrains } from '../src/prototype/souterrains.ts'
import { tailleTapis, tranchee } from '../src/prototype/tranchees-3d.ts'
import { univers } from '../src/prototype/univers.ts'
import { voirie } from '../src/prototype/voirie.ts'
import grilleVillage from './fixtures/boucle-village-50-x2.json' with { type: 'json' }
import { mobilites } from '../src/prototype/mobilites.ts'
import { allees } from '../src/prototype/chemins-3d.ts'

const rue = (a, b) => ({ route: true, points: [{ x: a, z: 0 }, { x: b, z: 0 }] })
const tunnel = { ...rue(-40, 40), liaison: 'tunnel' }
const rues = [rue(-145, -40), tunnel, rue(145, 40)]

test('une même voiture descend, roule sous le rail et remonte, sans bond ni changement de taille', () => {
  const scene = new Scene(), camera = new OrthographicCamera()
  const trafic = mobilites(scene)
  trafic.placer(rues)
  const auto = scene.children.find((o) => o.name === 'voiture')
  const avant = new Vector3().copy(auto.position)
  let gauche = false, dessous = false, droite = false, pente = false
  for (let i = 0; i < 1800; i++) {
    trafic.animer(i / 60, camera)
    const { x, y, z } = auto.position
    assert.ok(avant.distanceTo(auto.position) < 1)
    avant.copy(auto.position)
    assert.equal(z, 0)
    assert.equal(auto.scale.x, 1)
    assert.ok(auto.visible)
    if (Math.abs(x) < 32) {
      assert.ok(y < -13)
      assert.ok(new Box3().setFromObject(auto, true).max.y < -2, 'le toit dégage le tablier')
    }
    if (x < -105 && y > 0) gauche = true
    if (gauche && Math.abs(x) < 3) dessous = true
    if (dessous && x > 105 && y > 0) droite = true
    pente ||= Math.abs(auto.rotation.z) > 0.1
  }
  assert.ok(gauche && dessous && droite && pente)
})

test('la chaussée passe réellement sous le sol, pas de façades dressées dans la prairie', () => {
  const scene = new Scene()
  const tracer = allees(scene)
  tracer(rues)
  const route = scene.children.find((o) => o.isMesh)
  route.geometry.computeBoundingBox()
  assert.ok(route.geometry.boundingBox.min.y < -13)
  assert.ok(route.geometry.boundingBox.max.y < 6)
  assert.ok(!scene.children.some((o) => o.isGroup && o.children.length))
})

test('ouvertures alignées sur les pentes et tapis intact sous le train, même après redimensionnement', () => {
  const sol = new Mesh(new PlaneGeometry(tailleTapis, tailleTapis))
  sol.rotation.x = -Math.PI / 2
  sol.position.y = -0.25
  sol.updateMatrixWorld()
  const decor = new Group(), tracer = allees(decor, sol)
  const decalees = rues.map((r) => ({ ...r, points: r.points.map((p) => ({ ...p, z: 80 })) }))
  for (const e of [0.8, 1, 1.5, 2, 2.4]) {
    decor.scale.setScalar(e)
    tracer(decalees)
    decor.updateMatrixWorld()
    const rayon = (x, z) => new Raycaster(new Vector3(x * e, 100, z * e), new Vector3(0, -1, 0))
    const hauteur = (x, z) => rayon(x, z).intersectObjects([sol, decor])[0].point.y
    assert.ok(hauteur(-70, 80) < -5 * e && hauteur(70, 80) < -5 * e)
    assert.ok(hauteur(-121, 80) > 0 && hauteur(121, 80) > 0)
    assert.ok(hauteur(70, 93) > 1, 'dessus du muret visible')
    assert.ok(Math.abs(hauteur(0, 80) + 0.25) < 1e-5, 'pas de trou sous la voie')
    assert.ok(Math.abs(hauteur(70, -80) + 0.25) < 1e-5, 'pas de trou en miroir')
    const { position, uv } = sol.geometry.attributes
    for (let i = 0; i < position.count; i++) {
      assert.ok(Math.abs(uv.getX(i) - (0.5 + position.getX(i) / tailleTapis)) < 1e-6)
      assert.ok(Math.abs(uv.getY(i) - (0.5 + position.getY(i) / tailleTapis)) < 1e-6)
    }
  }
  let libere = false
  sol.geometry.addEventListener('dispose', () => { libere = true })
  tracer([])
  assert.ok(libere && sol.geometry instanceof PlaneGeometry)
  assert.ok(!decor.children[0].visible)
})

test('pas de tranchée dans une allée, pour une liaison sans place ou un passage à barrières', () => {
  for (const traces of [
    [tunnel], [tunnel, rues[0]], [tunnel, rue(-60, -40), rues[2]],
    [rues[0], { ...tunnel, liaison: 'passage' }, rues[2]],
    [...rues, { route: false, points: [{ x: -65, z: 40 }, { x: -65, z: 0 }] }],
  ]) {
    const plan = souterrains(traces)
    assert.equal(plan.passages.length, 0)
    assert.deepEqual(new Set(plan.surface), new Set(traces.filter((r) => !r.liaison)))
  }
})

test('dans les boucles compactes, réserver les rampes avant de choisir la traversée suivante', () => {
  for (const facteur of [0.8, 1, 1.5, 2, 2.4]) {
    const voies = emprises(exemple('boucle'), false).map(({ x, z, rayon }) =>
      ({ x: x / facteur, z: z / facteur, rayon: rayon / facteur + 15 }))
    for (const decalage of [-30, -20, 0, 20, 30]) {
      const portes = [{ x: 850, z: 0 }, { x: -800, z: -500 }, { x: -200 / facteur, z: decalage },
        { x: 200 / facteur, z: -decalage }, { x: 0, z: -250 / facteur }]
      const grille = voirie([...voies, ...portes])
      for (const p of voies) grille.reserver(p, p.rayon, (x, z) => x * x + z * z < p.rayon ** 2)
      const rues = grille.tracer(portes.map(grille.indice).filter(grille.accessible), [], false)
      const tunnels = rues.filter((r) => r.liaison === 'tunnel')
      assert.ok(tunnels.length)
      assert.equal(souterrains(rues).passages.length, tunnels.length)
    }
  }
})

// Entrée de tracer() sur La grande boucle, Village, densité 50 %, décor ×2.
test('deux quartiers enclavés rejoignent le réseau sans couper la première rampe', () => {
  const f = grilleVillage, g = voirie(f.box)
  for (const [cases, cout] of [[f.bloque, 0], [f.cout3, 3]]) {
    for (const plage of cases) {
      const [a, b] = Array.isArray(plage) ? plage : [plage, plage]
      for (let i = a; i <= b; i++) g.reserver(g.position(i), 0, () => true, cout)
    }
  }
  const rues = g.tracer(f.departs, f.passages, f.urbain)
  assert.equal(rues.filter((r) => r.liaison === 'tunnel').length, 2)
  const plan = souterrains(rues)
  assert.equal(plan.passages.length, 2)
  const scene = new Scene(), camera = new OrthographicCamera(), trafic = mobilites(scene)
  trafic.placer(rues, plan)
  const vus = new Set()
  for (let i = 0; i < 240; i++) {
    trafic.animer(i / 8, camera)
    for (const o of scene.children) if (o.name === 'voiture' && o.position.y < -14) vus.add(o)
  }
  assert.equal(vus.size, 2)
})

test('rampes des exemples : chaque souterrain est desservi dans la journée, y compris si un domicile en dessert deux', () => {
  const scene = new Scene(), camera = new OrthographicCamera(), trafic = mobilites(scene)
  let total = 0
  for (const nom of ['boucle', 'huit', 'pont', 'village']) {
    const rails = exemple(nom).map(({ passage, ...r }) => r)
    const voies = emprises(rails, false)
    for (const u of univers) for (const d of [25, 50, 90]) {
      const { rues } = amenager(rails, [], d, u)
      const plan = souterrains(rues)
      const n = rues.filter((r) => r.liaison === 'tunnel').length
      assert.equal(plan.passages.length, n, [nom, u, d].join(' / '))
      total += n
      for (const passage of plan.passages) {
        const trous = tranchee(passage, () => {})
        assert.equal(trous.length, 2)
        for (const trou of trous) for (const p of trou) {
          for (const q of voies) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= q.rayon)
          for (const r of plan.surface) {
            const marge = r.route ? 12 : r.piste ? 6.5 : 5.5
            for (const q of r.points) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= marge)
          }
        }
      }
      trafic.placer(rues, plan)
      const vus = new Set()
      for (let i = 0; i < 1800 && vus.size < n; i++) {
        trafic.animer(i / 5, camera)
        for (const o of scene.children) {
          assert.equal(o.scale.x, 1)
          if (o.position.y >= 0) continue
          assert.equal(o.name, 'voiture')
          for (const p of plan.passages) {
            const a = p.points[p.entree], b = p.points[p.sortie]
            if (o.position.y < -14 && Math.hypot(o.position.x - (a.x + b.x) / 2,
              o.position.z - (a.z + b.z) / 2) < 6) vus.add(p)
          }
        }
      }
      assert.equal(vus.size, n, [nom, u, d].join(' / '))
    }
  }
  assert.ok(total >= 40)
})
