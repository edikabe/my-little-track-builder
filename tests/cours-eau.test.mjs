import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Mesh, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { bassin } from '../src/prototype/bassin.ts'
import { berges, surface } from '../src/prototype/berges-3d.ts'
import { canetons } from '../src/prototype/canetons.ts'
import { coursEau, coupesMax, toutesLesCoupes } from '../src/prototype/cours-eau.ts'
import { coursEau3D } from '../src/prototype/cours-eau-3d.ts'
import { allees } from '../src/prototype/chemins-3d.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { connexions, exemple, monde, options, surTrajet } from '../src/prototype/reseau.ts'
import { tailleTapis } from '../src/prototype/tranchees-3d.ts'
import { univers } from '../src/prototype/univers.ts'

const exemples = ['lac', 'village', 'huit', 'pont', 'boucle', 'arches', 'ruban']
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

test('un aperçu réserve sa place dans le lit puis restitue le même paysage, sans changer les rails', () => {
  const rails = exemple('lac')
  const origine = structuredClone(rails)
  const plan = (apercu, densite = 50) => amenager(rails, apercu, densite, 'ville', 2)
  const avant = plan([])
  const p = avant.eau.coupes[avant.eau.peche]
  const ajout = [{ ...options('droite')[0], x: 2 * p.x, y: -2 * p.z }]
  const pendant = plan(ajout)
  for (const q of pendant.eau ? toutesLesCoupes(pendant.eau) : [])
    assert.ok(libre(emprises(ajout, true, 2), q.x, q.z, q.rayon))
  assert.deepEqual(plan([]), avant)
  assert.deepEqual(rails, origine)
  assert.equal(plan([], 0).eau, undefined)
  assert.equal(amenager([], ajout, 100, 'ville', 2).eau, undefined)
  // Même les emplacements impossibles ont une issue : pas de recherche infinie.
  const barrage = [{ x: 0, z: 0, rayon: 1000 }]
  assert.equal(coursEau(rails, [], barrage, avant.voirie, 'ville', 2), undefined)
})

test('canal à largeur constante, méandres et bassins variables, torrent plus étroit que la rivière', () => {
  const rails = exemple('lac')
  const eaux = univers.map((u) => amenager(rails, [], 50, u, 2).eau)
  const largeurs = new Map()
  for (const { coupes, normale, univers: nom } of eaux) {
    const abscisses = coupes.map((p) => p.x * normale.x + p.z * normale.z)
    const rayons = coupes.map((p) => p.rayon)
    largeurs.set(nom, Math.max(...rayons))
    const rectiligne = Math.max(...abscisses) - Math.min(...abscisses) < 1e-6
    assert.equal(rectiligne, nom === 'ville')
    assert.equal(new Set(rayons).size === 1, nom === 'ville')
  }
  assert.ok(largeurs.get('montagne') < largeurs.get('campagne'))
  assert.ok(largeurs.get('peripherie') > largeurs.get('village'))
})

test('à trois échelles, aucun bâtiment, pré, passage à niveau ou tunnel dans le lit, même entre ses portails', () => {
  let passages = 0, quais = 0, ponts = 0
  for (const nom of exemples) for (const u of univers) for (const e of [0.8, 2, 2.4]) {
    const rails = exemple(nom)
    const { gare, lac, decors, promeneurs, pres: animaux, eau, voirie } = amenager(rails, [], 50, u, e)
    const cas = [nom, u, e].join(' / ')
    assert.ok(eau && eau.coupes.length <= coupesMax, cas)
    const obstacles = [gare, lac, ...animaux, ...decors, ...promeneurs,
      ...emprises(rails.filter((r) => r.passage || r.piece.abords || r.piece.famille === 'pont'), true, e)]
    // Distance exacte de chaque obstacle au rectangle de promenade, duo inclus.
    const lit = toutesLesCoupes(eau)
    const rives = [...lit, eau.site, eau.animation, eau.animation?.poste].filter(Boolean)
    for (const p of promeneurs) {
      const { debut, fin, profondeur } = p.chemin ?? { debut: 0, fin: 0, profondeur: 0 }
      const c = Math.cos(p.angle), s = Math.sin(p.angle)
      for (const q of rives) {
        const x = q.x - p.x, z = q.z - p.z
        const d = c * x - s * z, recul = -s * x - c * z
        const ecart = Math.hypot(Math.max(debut - d, d - fin, 0), Math.max(-recul, recul - profondeur, 0))
        assert.ok(ecart >= q.rayon + 13, cas)
      }
    }
    for (const bout of connexions(rails).libres)
      obstacles.push({ x: bout.x / e, z: -bout.y / e, rayon: 20 / e })
    for (const { points, entree, sortie } of voirie.passages) {
      passages++
      for (const p of points) if (p.y < 0) obstacles.push({ ...p, rayon: 14 })
      const a = points[entree], b = points[sortie]
      for (let t = 0; t <= 1; t += 1 / distance(a, b))
        obstacles.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z), rayon: 14 })
    }
    for (const p of lit) assert.ok(libre(obstacles, p.x, p.z, p.rayon), cas)
    const aEviter = [...emprises(rails, true, e), eau.site, eau.animation].filter(Boolean)
    for (const bras of eau.affluents) for (const p of bras.coupes)
      assert.ok(libre(aEviter, p.x, p.z, p.rayon), cas)
    assert.ok(eau.peche >= 0, cas)
    for (const i of [eau.peche, eau.passerelle]) {
      if (i < 0) continue
      assert.ok(eau.coupes.slice(i - 1, i + 2).every((p) => p.degage), cas)
    }
    if (eau.passerelle >= 0) {
      assert.ok(Math.abs(eau.passerelle - eau.peche) >= 7, cas)
      quais++
    }
    // Une voie qui traverse vraiment l’eau possède un tablier au même endroit.
    const tabliers = eau.ponts.filter((p) => p.rail).flatMap((t) => t.points)
    for (const p of emprises(rails, false, e)) {
      if (eau.coupes.some((c) => distance(p, c) < c.rayon - 6)) {
        assert.ok(tabliers.some((q) => distance(p, q) <= 5), cas)
        ponts++
        break
      }
    }
  }
  assert.ok(passages && quais && ponts)
})

test('le canal est sous le tapis, avec une seule découpe commune aux rues et aux berges', () => {
  const scene = new Group()
  const sol = new Mesh(new PlaneGeometry(tailleTapis, tailleTapis))
  sol.rotation.x = -Math.PI / 2
  sol.updateMatrixWorld()
  const tracer = allees(scene, sol)
  const riviere = coursEau3D(scene)
  const rayon = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const e of [0.8, 2, 2.4]) {
    scene.scale.setScalar(e)
    const { eau, rues, voirie } = amenager(exemple('boucle'), [], 50, 'ville', e)
    tracer(rues, voirie, riviere.placer(eau))
    scene.updateMatrixWorld()
    const lit = scene.getObjectByName('lit du cours d’eau')
    const p = eau.coupes[eau.peche]
    rayon.ray.origin.set(e * p.x, 100, e * p.z)
    assert.equal(rayon.intersectObject(sol).length, 0, 'pas de gazon sur l’eau')
    const contact = rayon.intersectObject(lit)[0]
    assert.ok(Math.abs(contact.point.y - surface * e) < 1e-4)
    for (const { points } of voirie.passages) {
      const q = points.find((p) => p.y > -12 && p.y < -4)
      assert.ok(q)
      rayon.ray.origin.set(e * q.x, 100, e * q.z)
      assert.equal(rayon.intersectObject(sol).length, 0, 'rampe dégagée')
      assert.equal(rayon.intersectObject(lit).length, 0, 'pas d’eau sur la rampe')
    }
    const { geo, trou } = berges(eau)
    assert.ok(geo.attributes.position.array.every(Number.isFinite))
    assert.ok(trou.length > 2 * eau.coupes.length)
    geo.dispose()
  }
  tracer([], undefined, riviere.placer())
  assert.ok(sol.geometry instanceof PlaneGeometry)
  assert.equal(riviere.animer(3, { intersectsSphere: () => true }), false)
})

test('pêcheur, reflets et péniche : mouvement visible, repos reproductible, aucun réveil hors champ', () => {
  const scene = new Group()
  const riviere = coursEau3D(scene)
  const { eau } = amenager(exemple('lac'), [], 50, 'ville', 2)
  riviere.placer(eau)
  const bouchon = scene.getObjectByName('bouchon')
  const bateau = scene.getObjectByName('péniche')
  const reflets = scene.getObjectByName('reflets')
  assert.ok(bateau.visible && reflets.count)
  const pont = scene.getObjectsByProperty('name', 'passerelle').find((p) => p.visible)
  const vitres = (g) => g.getObjectsByProperty('isMesh', true).find((m) => m.material.emissive.getHex() > 0)
  assert.equal(vitres(pont).material, vitres(bateau).material)
  for (const nuit of [true, false]) {
    riviere.eclairer(nuit)
    assert.equal(vitres(pont).material.emissiveIntensity > 0, nuit)
  }
  const etat = () => [bouchon.position.toArray(), bateau.position.y, reflets.instanceMatrix.array.slice(0, 16)]
  const repos = etat()
  assert.equal(riviere.animer(2, { intersectsSphere: () => false }), false)
  assert.deepEqual(etat(), repos)
  assert.equal(riviere.animer(2, { intersectsSphere: () => true }), true)
  for (const [i, valeur] of etat().entries()) assert.notDeepEqual(valeur, repos[i])
  riviere.reposer()
  assert.deepEqual(etat(), repos)
  riviere.placer(amenager(exemple('pont'), [], 100, 'montagne', 2).eau)
  assert.equal(bateau.visible, false)
  assert.ok(scene.getObjectsByProperty('name', 'passerelle').every((p) => !p.visible))
})

test('les canetons suivent leur parent sur l’étang sans toucher les nénuphars', () => {
  const { famille, animer } = canetons()
  const positions = () => famille.children.map((o) => o.position.toArray())
  const debut = positions()
  for (let k = 1; k <= 400; k++) {
    animer(k / 20)
    const [parent, a, b] = famille.children
    assert.ok(distance(parent.position, a.position) > 7 && distance(a.position, b.position) > 6)
    for (const o of famille.children) {
      const { x, z } = o.position
      assert.ok(Math.hypot(x, z) <= 20)
      for (const [cx, cz, r] of [[-32, -9, 6], [-20, -13, 4], [32, 5, 5], [38, 12, 3]])
        assert.ok(Math.hypot(x - cx, z - cz) >= r + 5)
    }
  }
  assert.notDeepEqual(positions(), debut)
  animer(0)
  assert.deepEqual(positions(), debut)
})

test('la vallée dépend du tracé posé, pas de l’ordre des pièces ni de la sélection des aiguilles', () => {
  const rails = exemple('boucle')
  const inverse = rails.toReversed().map(r => ({ ...r, voie: 0 }))
  assert.deepEqual(bassin(rails), bassin(inverse))
  const mares = exemples.map(nom => amenager(exemple(nom), [], 50, 'village', 2).lac)
  for (const axe of ['x', 'z']) {
    assert.ok(mares.some(p => p[axe] < -80))
    assert.ok(mares.some(p => p[axe] > 80))
  }
})

test('sur terrain libre, des vallées sans rivière, des rives excentrées et des débits différents', () => {
  const droite = options('droite')[0]
  const voirie = { surface: [], passages: [] }
  let secs = 0, excentres = 0
  const moyennes = [], branches = new Set()
  for (let i = 0; i < 64; i++) {
    const rail = { ...droite, x: i * 15 }
    const milieu = monde(rail, surTrajet(rail.piece.trajets[0], 0.5))
    const centre = { x: milieu.x, z: -milieu.y }
    const eau = coursEau([rail], [], [], voirie, 'village', 1)
    if (!eau) { secs++; continue }
    if (eau.coupes.every(p => distance(p, centre) > p.rayon + 90)) excentres++
    moyennes.push(eau.coupes.reduce((s, p) => s + p.rayon, 0) / eau.coupes.length)
    branches.add(eau.affluents.length)
  }
  assert.ok(secs > 0 && secs < 20)
  assert.ok(excentres > moyennes.length / 2 && excentres < moyennes.length)
  assert.ok(Math.max(...moyennes) - Math.min(...moyennes) > 6)
  assert.deepEqual(branches, new Set([0, 1, 2]))
})

test('les deux rives peuvent recevoir un affluent, sans gazon ni barrage à la confluence', () => {
  const scene = new Group(), sol = new Mesh(new PlaneGeometry(tailleTapis, tailleTapis))
  sol.rotation.x = -Math.PI / 2
  sol.updateMatrixWorld()
  const tracer = allees(scene, sol), riviere = coursEau3D(scene)
  const rayon = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const cotes = new Set()
  for (const nom of ['huit', 'boucle', 'lac', 'ruban']) {
    const { eau, rues, voirie } = amenager(exemple(nom), [], 50, 'montagne', 2)
    const trous = riviere.placer(eau)
    assert.equal(trous.length, 1)
    tracer(rues, voirie, trous)
    scene.updateMatrixWorld()
    const lit = scene.getObjectByName('lit du cours d’eau')
    const reflets = scene.getObjectByName('reflets')
    assert.ok(reflets.count <= reflets.instanceMatrix.count)
    for (const bras of eau.affluents) {
      cotes.add(bras.cote)
      let a = eau.coupes[bras.indice]
      for (const b of bras.coupes) {
        for (const t of [0.13, 0.37, 0.61, 0.87]) {
          rayon.ray.origin.set(a.x + t * (b.x - a.x), 100, a.z + t * (b.z - a.z))
          assert.equal(rayon.intersectObject(sol).length, 0, nom)
          const contact = rayon.intersectObject(lit)[0]
          assert.ok(contact && Math.abs(contact.point.y - surface) < 1e-4, nom)
        }
        a = b
      }
    }
  }
  assert.deepEqual(cotes, new Set([-1, 1]))
})
