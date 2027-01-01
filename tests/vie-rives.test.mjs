import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, DoubleSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { alentours, habitation } from '../src/prototype/alentours.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { berges, surface } from '../src/prototype/berges-3d.ts'
import { coursEau3D } from '../src/prototype/cours-eau-3d.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { siteDeRive } from '../src/prototype/site-rive.ts'
import { univers } from '../src/prototype/univers.ts'

const visible = { intersectsSphere: () => true }
const loin = { intersectsSphere: () => false }
const plan = (u, densite = 50, apercu = []) => amenager(exemple('lac'), apercu, densite, u, 2)

test('un site seulement sur une berge libre, sans ignorer le milieu d’une longue allée', () => {
  const coupes = Array.from({ length: 32 }, (_, i) => ({ x: i * 8, z: 0, rayon: 21, degage: true }))
  const eau = { univers: 'village', coupes, normale: { x: 0, z: 1 }, peche: -1, passerelle: -1 }
  const gare = { x: 120, z: -30 }
  const site = (obstacles = [], rues = []) => siteDeRive(eau, gare, obstacles, rues)
  const premier = site()
  assert.equal(premier.genre, 'moulin')
  assert.ok(premier.z < 0)
  const rue = (z) => ({ route: false, points: [{ x: -180, z }, { x: 500, z }] })
  assert.ok(site([], [rue(-54)]).z > 0)
  assert.equal(site([], [rue(-54), rue(54)]), undefined)
  assert.equal(site([{ x: 120, z: 0, rayon: 130 }]), undefined)
  assert.equal(siteDeRive({ ...eau, coupes: coupes.slice(0, 6) }, gare, [], []), undefined)
  assert.deepEqual(site(), premier)
})

test('la densité, les univers et les aperçus masquent ou replacent les détails sans déplacer de voie', () => {
  for (const u of univers) {
    const avant = plan(u)
    assert.equal(plan(u, 0).eau, undefined)
    assert.equal(plan(u, 20).eau.site, undefined)
    if (u === 'ville' || u === 'peripherie') {
      assert.equal(avant.eau.site, undefined)
      continue
    }
    const { x, z, genre } = avant.eau.site
    assert.equal(genre, u === 'montagne' ? 'cascade' : 'moulin')
    assert.equal(plan(u, 25).eau.site?.genre, genre)
    const apercu = [{ ...options('droite')[0], x: 2 * x, y: -2 * z }]
    const pendant = plan(u, 50, apercu).eau?.site
    if (pendant) assert.ok(libre(emprises(apercu, true, 2), pendant.x, pendant.z, pendant.rayon))
    assert.deepEqual(plan(u), avant)
  }
})

test('la rivière et le moulin laissent toutes les cultures en place', () => {
  const champs = (decors) => decors.filter((d) => 'modele' in d && d.modele.startsWith('champ'))
  for (const nom of ['lac', 'boucle']) for (const densite of [50, 100]) {
    const rails = exemple(nom)
    const { gare, lac, pres: animaux, decors, eau } = amenager(rails, [], densite, 'campagne', 2)
    const batiments = decors.filter((d) => habitation(d.modele) || d.modele === 'halte')
    const reserves = [gare, lac, ...animaux, ...batiments]
    const parcelles = champs(alentours(rails, [], reserves, densite, 'campagne', 2))
    assert.ok(parcelles.length && eau)
    assert.deepEqual(champs(decors), parcelles)
    for (const c of eau.coupes) assert.ok(libre(parcelles, c.x, c.z, c.rayon))
    if (eau.site) assert.ok(libre(parcelles, eau.site.x, eau.site.z, eau.site.rayon))
  }
})

test('les pales ou le pied de la cascade rencontrent le vrai plan d’eau, y compris dans les méandres', () => {
  const mat = new MeshBasicMaterial({ side: DoubleSide })
  const rayon = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const genres = new Set()
  for (const u of ['campagne', 'montagne', 'village']) for (const nom of ['lac', 'huit', 'boucle']) {
    const rails = exemple(nom)
    for (const e of [0.8, 2, 2.4]) {
      const { eau, gare, lac, decors, promeneurs, pres: animaux } = amenager(rails, [], 50, u, e)
      const site = eau.site
      if (!site) continue
      genres.add(site.genre)
      const obstacles = [gare, lac, ...decors, ...promeneurs, ...animaux, ...emprises(rails, true, e)]
      assert.ok(libre(obstacles, site.x, site.z, site.rayon))
      const { geo } = berges(eau)
      const lit = new Mesh(geo, mat)
      for (const x of [-10, -5, 0, 5, 10]) for (const z of [20, 24, 29]) {
        rayon.ray.origin.set(x, 100, z).applyAxisAngle(new Vector3(0, 1, 0), site.angle)
        rayon.ray.origin.x += site.x
        rayon.ray.origin.z += site.z
        const contact = rayon.intersectObject(lit)[0]
        assert.ok(contact && Math.abs(contact.point.y - surface) < 1e-4, [nom, u, e, x, z].join(' / '))
      }
      geo.dispose()
    }
  }
  assert.deepEqual(genres, new Set(['moulin', 'cascade']))
  mat.dispose()
})

test('moulin éclairé, roue dans le courant et cascade : réutilisation, veille et retour au repos', () => {
  const scene = new Group(), riviere = coursEau3D(scene)
  const chercher = (nom) => scene.getObjectByName(nom)
  const village = plan('village').eau
  riviere.eclairer(true)
  riviere.placer(village)
  const moulin = chercher('moulin'), roue = chercher('roue à aubes')
  const vitres = moulin.getObjectsByProperty('isMesh', true).find((m) => m.material.emissive.getHex() > 0)
  assert.ok(vitres.material.emissiveIntensity > 0)
  riviere.eclairer(false)
  assert.equal(vitres.material.emissiveIntensity, 0)
  const debut = roue.rotation.z
  const cadre = new Box3()
  for (let i = 1; i <= 20; i++) {
    riviere.animer(i / 10, visible)
    cadre.setFromObject(roue, true)
    assert.ok(cadre.min.y < surface && cadre.max.y > 0)
  }
  assert.notEqual(roue.rotation.z, debut)
  riviere.reposer()
  assert.equal(roue.rotation.z, debut)
  riviere.placer(plan('montagne').eau)
  assert.ok(!moulin.visible && chercher('cascade').visible)
  const filets = chercher('filets de la cascade')
  const etat = () => filets.instanceMatrix.array.slice()
  const repos = etat()
  assert.equal(riviere.animer(3, loin), false)
  assert.deepEqual(etat(), repos)
  riviere.animer(3, visible)
  assert.notDeepEqual(etat(), repos)
  assert.ok(etat().every(Number.isFinite))
  riviere.reposer()
  assert.deepEqual(etat(), repos)
  riviere.placer(village)
  assert.equal(chercher('moulin'), moulin)
  assert.ok(moulin.visible && !chercher('cascade').visible)
  riviere.placer(plan('ville').eau)
  assert.ok(!moulin.visible && !chercher('cascade').visible)
  riviere.placer()
  assert.equal(riviere.animer(2, visible), false)
})

test('après la touche, le poisson replonge au centre de la coupe voisine et laisse un rond éphémère', () => {
  const scene = new Group(), riviere = coursEau3D(scene)
  const poisson = scene.getObjectByName('poisson'), gerbe = scene.getObjectByName('éclaboussure')
  for (const u of univers) {
    const eau = plan(u).eau
    riviere.placer(eau)
    assert.ok(!poisson.visible && !gerbe.visible)
    riviere.animer(1.9, loin)
    assert.equal(poisson.visible, false)
    riviere.animer(1.9, visible)
    assert.ok(poisson.visible && poisson.position.y > surface && !gerbe.visible)
    const position = poisson.position.clone()
    riviere.animer(2.7, visible)
    assert.ok(!poisson.visible && gerbe.visible)
    const q = eau.coupes[eau.peche - 1]
    const p = gerbe.getWorldPosition(new Vector3())
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 1e-5)
    riviere.animer(4, visible)
    assert.ok(!poisson.visible && !gerbe.visible)
    riviere.animer(1.9, visible)
    assert.deepEqual(poisson.position, position)
    riviere.reposer()
    assert.ok(!poisson.visible && !gerbe.visible)
  }
})
