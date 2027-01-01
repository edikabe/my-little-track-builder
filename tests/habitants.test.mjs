import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera, Scene, Vector3, Box3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { visites } from '../src/prototype/destinations.ts'
import { habitants } from '../src/prototype/habitants.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { programme } from '../src/prototype/journee.ts'
import { passants } from '../src/prototype/passants-3d.ts'
import { pistes } from '../src/prototype/pistes.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { souterrains } from '../src/prototype/souterrains.ts'

const rue = (...points) => ({ route: true, points })
const acces = (lieu, x, z = 0) => ({ route: false, lieu, points: [{ x, z: z - 24 }, { x, z }] })
const camera = new OrthographicCamera()

function simulation(rues, loisirs) {
  const scene = new Scene(), trafic = mobilites(scene)
  trafic.placer(rues, souterrains(rues), loisirs)
  return { objets: scene.children.filter((o) => !['boulangerie', 'atelier'].includes(o.name)), avancer: (t) => trafic.animer(t, camera) }
}

test('la porte d’arrivée doit être reliée : ni saut, ni raccourci par une voie ferrée', () => {
  const a = { x: 0, z: 0 }, b = { x: 200, z: 0 }, c = { x: 300, z: 0 }
  const rues = [acces('maison', 0), acces('gare', 300), rue(a, b)]
  for (const fin of [rue({ ...b, x: 201 }, c), { ...rue(b, c), liaison: 'passage' }, { ...rue(b, c), liaison: 'tunnel' }]) {
    assert.deepEqual(visites(souterrains([...rues, fin])), [])
    assert.equal(simulation([...rues, fin]).objets.length, 0)
  }
  const [v] = visites(souterrains([...rues, rue(c, { ...b })]))
  assert.equal(v.but.lieu, 'gare')
  assert.equal(v.distance, 300)
  assert.equal(v.rues.length, 2)
})

test('du pain avant le travail puis déjeuner chez soi : sorties par la porte et vrai trajet entre commerces', () => {
  const a = { x: 0, z: 0 }, b = { x: 140, z: 0 }, c = { x: 520, z: 0 }, d = { x: 140, z: -290 }
  const rues = [acces('maison', 0), acces('gare', 520), acces('maison', 140, -290), rue(a, b), rue(b, c), rue(d, b)]
  const [h] = habitants(souterrains(rues))
  assert.deepEqual(programme(h, 0, 0).map(e => e.activite), ['pain', 'travail', 'déjeuner', 'travail', 'maison'])
  assert.deepEqual(programme(h, 2, 0).map(e => e.activite), ['travail', 'pain', 'maison'])
  const { objets, avancer } = simulation(rues)
  assert.equal(objets.length, 1)
  const [auto] = objets, pieton = auto.getObjectByName('piéton')
  assert.ok(pieton.visible)
  assert.equal(pieton.getWorldPosition(new Vector3()).distanceTo(new Vector3(0, 0.15, -24)) < 0.01, true)
  const avant = auto.position.clone(), pauses = new Set()
  let marche = false, pain = false, garage = false
  for (let i = 1; i <= 500 * 30; i++) {
    avancer(i / 30)
    assert.ok(avant.distanceTo(auto.position) < 1.6, 'trajet continu y compris au changement de jour')
    avant.copy(auto.position)
    const { destination, enPause, activite } = auto.userData
    if (pieton.visible) {
      marche = true
      pain ||= pieton.children[1].visible
    }
    if (enPause) {
      pauses.add(destination)
      garage ||= !pieton.visible
      if (activite === 'déjeuner' && !pieton.visible) assert.equal(auto.position.x, 0)
    } else if (activite === 'travail' && i / 30 < 40) {
      assert.ok(auto.position.x > 135, 'pas de détour par la maison entre boulangerie et gare')
    }
  }
  assert.ok(marche && garage && pain)
  assert.deepEqual([...pauses].sort(), ['boulangerie', 'gare', 'maison'])
})

test('le vélo prend les raccords de sa piste, marque une pause au bord du lac et rejoint la gare', () => {
  const axe = rue({ x: 0, z: 0 }, { x: 320, z: 0 })
  const rues = [acces('maison', 0), acces('gare', 320), axe]
  for (let i = 1; i <= 10; i++) rues.push(rue({ x: 0, z: -180 * i }, { x: 90, z: -180 * i }))
  const [piste] = pistes(rues, [], [], 'ville')
  const milieu = piste.points[Math.floor(piste.points.length / 2)]
  const lac = { x: milieu.x, z: milieu.z + 60 * Math.sign(milieu.z), rayon: 38 }
  const { objets, avancer } = simulation([...rues, piste], { lac, pres: [] })
  const [velo] = objets
  assert.equal(velo.name, 'vélo')
  const pauses = new Set()
  for (let i = 0; i < 1200; i++) {
    avancer(i / 10)
    if (!velo.userData.enPause || velo.getObjectByName('piéton').visible) continue
    const lieu = velo.userData.destination
    pauses.add(lieu)
    if (lieu === 'lac') {
      assert.ok(Math.abs(velo.position.x - milieu.x) <= 2)
      assert.equal(velo.position.z, milieu.z)
    } else {
      assert.equal(velo.position.x, lieu === 'gare' ? 320 : 0)
      assert.ok(!velo.getObjectByName('pilote').visible, 'vélo garé sans cycliste')
    }
  }
  assert.deepEqual([...pauses].sort(), ['gare', 'lac', 'maison'])
})

test('les visites et les pauses du village sont reproductibles et les véhicules restent séparés', () => {
  for (const nom of ['lac', 'village', 'boucle', 'huit', 'pont']) {
    const plan = amenager(exemple(nom), [], 50, 'village', 2)
    const { objets, avancer } = simulation(plan.rues, plan)
    assert.ok(objets.some((o) => o.name === 'vélo') && objets.some((o) => o.name === 'voiture'))
    const poses = () => objets.map((o) => [o.name, o.position.toArray(), o.quaternion.toArray(), { ...o.userData }])
    avancer(12.34)
    const avant = poses()
    for (let i = 0; i < 1200; i++) {
      avancer(i / 10)
      for (const [j, a] of objets.entries()) {
        if (a.userData.enPause) assert.ok(a.position.y > 0)
        for (const b of objets.slice(j + 1)) assert.ok(a.position.distanceTo(b.position) >= 22)
      }
    }
    avancer(12.34)
    assert.deepEqual(poses(), avant)
  }
})

test('les variantes partagent leurs modèles sans dépasser le gabarit et les pilotes descendent', () => {
  const modeles = passants()
  for (const [auto, n] of [[true, 8], [false, 6]]) {
    const formes = new Set(), couleurs = new Set()
    for (let i = 0; i < n; i++) {
      const objet = modeles.creer(auto, i)
      const corps = objet.children[0].geometry
      assert.equal(modeles.creer(auto, i + n).children[0].geometry, corps)
      const boite = new Box3().setFromObject(objet, true)
      assert.ok(Math.abs(boite.min.y) < 0.001)
      assert.ok(boite.max.y < (auto ? 11 : 17))
      formes.add(corps.attributes.position.count)
      couleurs.add(corps.attributes.color.array.join(','))
      if (!auto) assert.ok(objet.getObjectByName('pilote'))
    }
    assert.ok(formes.size >= 3)
    assert.equal(couleurs.size, n)
  }
})

test('aucun trajet de décor sans adresse, même avec une rue et de la place', () => {
  const { objets } = simulation([rue({ x: 0, z: 0 }, { x: 1500, z: 0 })], { pres: [] })
  assert.equal(objets.length, 0)
})

test('la navette de la gare alterne ses deux livraisons et rentre après chaque tournée', () => {
  const domicile = { lieu: 'gare' }
  const visites = [1, 2].map((id) => ({ domicile, but: { lieu: 'maison', id } }))
  for (let jour = 0; jour < 4; jour++) {
    const [aller, retour] = programme({ visites, voiture: true }, jour, 0)
    assert.equal(aller.visite, visites[jour % 2])
    assert.equal(retour.activite, 'service')
    assert.equal(retour.visite, undefined)
  }
})

test('les pauses suivent la mare et les prés visibles, sans décaler les logements', async () => {
  const { panorama } = await import('../src/prototype/deplacements.ts')
  const rails = exemple('boucle')
  const jalons = Array.from({ length: 30 }, () => new Vector3())
  for (const d of [0, 10, 15, 20, 25, 35, 40, 100]) {
    const plan = amenager(rails, [], d, 'village')
    const ancrages = plan.decors.filter((m) => m.logement?.includes(':ancrage:'))
    assert.deepEqual(ancrages.map((m) => m.logement), ['village:ancrage:0:0', 'village:ancrage:1:0'].slice(0, d < 15 ? 0 : d < 35 ? 1 : 2))
    if (!plan.lac) assert.equal(panorama(jalons, plan), undefined)
    for (const p of [plan.lac, ...plan.pres].filter(Boolean)) {
      for (const point of jalons) point.set(p.x, 0, p.z)
      assert.equal(panorama(jalons, plan)?.lieu, p === plan.lac ? 'lac' : 'pré')
    }
  }
})
