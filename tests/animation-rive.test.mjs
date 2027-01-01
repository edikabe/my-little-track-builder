import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { animationRive } from '../src/prototype/animation-rive.ts'
import { berges, surface } from '../src/prototype/berges-3d.ts'
import { amarrage } from '../src/prototype/cours-eau.ts'
import { coursEau3D } from '../src/prototype/cours-eau-3d.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { exemple, options } from '../src/prototype/reseau.ts'

const plan = (u, d = 50, apercu = [], nom = 'lac', e = 2) => amenager(exemple(nom), apercu, d, u, e)
const visible = { intersectsSphere: () => true }
const loin = { intersectsSphere: () => false }

test('les deux ajouts respectent univers, densité, réserves et annulation de l’aperçu', () => {
  for (const u of ['campagne', 'village', 'peripherie']) assert.equal(plan(u).eau.animation, undefined)
  for (const u of ['montagne', 'ville']) {
    assert.equal(plan(u, 0).eau, undefined)
    assert.equal(plan(u, 20).eau.animation, undefined)
    const nom = u === 'ville' ? 'boucle' : 'lac'
    const avant = plan(u, 25, [], nom)
    const a = avant.eau.animation
    assert.equal(a.genre, u === 'ville' ? 'écluse' : 'héron')
    const cible = a.poste ?? a
    const apercu = [{ ...options('droite')[0], x: 2 * cible.x, y: -2 * cible.z }]
    const autre = plan(u, 25, apercu, nom).eau?.animation
    for (const p of [autre, autre?.poste].filter(Boolean))
      assert.ok(libre(emprises(apercu, true, 2), p.x, p.z, p.rayon))
    assert.deepEqual(plan(u, 25, [], nom), avant)
  }
})

test('le poste change de rive si nécessaire, sans forcer une place ni déplacer la péniche', () => {
  const { eau, gare } = plan('ville')
  const bateau = amarrage(eau)
  const choisir = (obstacles = [], rues = []) => animationRive(eau, gare, obstacles, rues)
  const a = choisir()
  assert.ok(bateau >= 0 && Math.abs(a.indice - bateau) >= 6)
  // Obstacle sur le recul du poste, hors du disque des portes elles-mêmes.
  const { x, z } = eau.normale
  const b = choisir([{ x: a.poste.x - 10 * x, z: a.poste.z - 10 * z, rayon: 9 }])
  assert.ok(b && (b.poste.x - a.poste.x) * x + (b.poste.z - a.poste.z) * z > 0)
  const rue = (p) => ({
    points: [-1200, 1200].map((d) => ({ x: p.x + d * z, z: p.z - d * x })),
  })
  assert.equal(choisir([], [rue(a.poste), rue(b.poste)]), undefined)
  assert.equal(amarrage(eau), bateau)
  assert.equal(
    animationRive({ ...eau, univers: 'montagne', coupes: eau.coupes.map((p) => ({ ...p, rayon: 15 })) }, gare, [], []),
    undefined,
  )
})

test('le bec du héron plonge dans le vrai lit, le courant et la cascade continuent de bouger', () => {
  const scene = new Group(),
    r = coursEau3D(scene)
  const rayon = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const mat = new MeshBasicMaterial({ side: DoubleSide })
  let essais = 0
  for (const nom of ['village', 'lac', 'boucle'])
    for (const e of [0.8, 2, 2.4]) {
      const p = plan('montagne', 50, [], nom, e),
        a = p.eau.animation
      if (!a) continue
      essais++
      assert.ok(
        libre(
          [
            p.gare,
            p.lac,
            ...p.pres,
            ...p.promeneurs,
            ...p.decors,
            ...emprises(exemple(nom), true, e),
            p.eau.site,
          ].filter(Boolean),
          a.x,
          a.z,
          a.rayon,
        ),
      )
      r.placer(p.eau)
      const corps = scene.getObjectByName('corps du héron')
      const filets = scene.getObjectByName('filets de la cascade')
      const repos = corps.rotation.z,
        debut = filets?.instanceMatrix.array.slice()
      r.animer(1.95, loin)
      assert.equal(corps.rotation.z, repos)
      r.animer(1.95, visible)
      if (p.eau.site) assert.notDeepEqual(filets.instanceMatrix.array, debut)
      scene.updateMatrixWorld()
      const { geo } = berges(p.eau)
      const lit = new Mesh(geo, mat)
      let plonge = false
      corps.traverse((m) => {
        if (!m.isMesh) return
        const sommets = m.geometry.attributes.position
        for (let i = 0; i < sommets.count; i++) {
          const point = rayon.ray.origin.fromBufferAttribute(sommets, i).applyMatrix4(m.matrixWorld)
          if (point.y >= surface) continue
          plonge = true
          point.y = 100
          assert.ok(Math.abs(rayon.intersectObject(lit)[0]?.point.y - surface) < 1e-4)
        }
      })
      assert.ok(plonge)
      r.reposer()
      assert.equal(corps.rotation.z, repos)
      geo.dispose()
    }
  assert.ok(essais >= 3)
  mat.dispose()
})

test('les deux vantaux libèrent le canal avant le feu vert, puis le feu repasse au rouge avant la fermeture', () => {
  const scene = new Group(),
    r = coursEau3D(scene)
  const objet = (nom) => scene.getObjectByName(nom)
  const eau = plan('ville').eau
  r.eclairer(true)
  r.placer(eau)
  const ecluse = objet('écluse'),
    gauche = objet('vantail1'),
    droite = objet('vantail-1')
  const vitres = objet('poste')
    .getObjectsByProperty('isMesh', true)
    .find((m) => m.material.emissive.getHex() > 0)
  assert.equal(vitres.material.emissiveIntensity, 1)
  r.eclairer(false)
  assert.equal(vitres.material.emissiveIntensity, 0)
  const ferme = gauche.rotation.y
  const vert = () => objet('feu vert').material.color.getHex() === 0x5cf886
  assert.ok(!vert())
  // Mesurer perpendiculairement aux quais, même quand le canal est en diagonale.
  scene.rotation.y = -ecluse.rotation.y
  const boite = (o) => new Box3().setFromObject(o, true)
  for (const t of [0, 0.5, 1.3, 1.88, 2, 3, 3.4, 4, 5.4]) {
    r.animer(t, visible)
    scene.updateMatrixWorld()
    assert.equal(vert(), t === 2 || t === 3)
    assert.equal(gauche.rotation.y, -droite.rotation.y)
    assert.equal(objet('feu rouge').material.color.getHex() === 0xff4333, !vert())
    const g = boite(gauche),
      d = boite(droite)
    assert.ok(!g.intersectsBox(d))
    if (vert()) assert.ok(g.min.z - d.max.z > 30)
    for (const obstacle of [
      objet('péniche'),
      ...scene.getObjectsByProperty('name', 'passerelle').filter((o) => o.visible),
    ]) {
      assert.ok(!g.intersectsBox(boite(obstacle)) && !d.intersectsBox(boite(obstacle)))
    }
  }
  r.animer(2, visible)
  assert.equal(r.animer(3.9, loin), false)
  assert.ok(vert())
  r.reposer()
  assert.equal(gauche.rotation.y, ferme)
  assert.ok(!vert())
  r.placer(plan('montagne').eau)
  assert.ok(!ecluse.visible && objet('héron').visible)
  r.placer(eau)
  assert.equal(objet('écluse'), ecluse)
  assert.ok(!objet('héron').visible)
  r.placer()
  assert.equal(r.animer(2, visible), false)
})
