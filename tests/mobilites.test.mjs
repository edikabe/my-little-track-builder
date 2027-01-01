import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Group, OrthographicCamera, Scene, Vector3 } from 'three'
import { mobilites } from '../src/prototype/mobilites.ts'

const ligne = (route, z, fin = 200) => ({ route, points: [{ x: 0, z }, { x: fin, z }] })

test('les voitures ne roulent pas à la surface des tunnels ni sur la voie ferrée', () => {
  const scene = new Scene()
  const trafic = mobilites(scene)
  for (const liaison of ['tunnel', 'passage']) {
    trafic.placer([{ ...ligne(true, 0), liaison }])
    assert.equal(scene.children.length, 0, liaison)
  }
})
function cadrer(x = 100, z = 0, rayon = 250) {
  const camera = new OrthographicCamera(-rayon, rayon, rayon, -rayon, 1, 2000)
  camera.position.set(x, 1000, z)
  camera.lookAt(x, 0, z)
  camera.updateMatrixWorld()
  return camera
}

test('la pose sans animation est complète, sur la chaussée ou le sentier et au ras du sol', () => {
  const scene = new Scene()
  mobilites(scene).placer([ligne(false, 40), ligne(true, 0), ligne(false, 80)])
  assert.deepEqual(scene.children.map((o) => o.name).sort(), ['trottinette', 'voiture', 'vélo'])
  for (const objet of scene.children) {
    const volume = new Box3().setFromObject(objet, true)
    const taille = volume.getSize(new Vector3())
    assert.ok(Math.abs(volume.min.y - 0.15) < 1e-5)
    assert.ok(volume.min.x > 0 && volume.max.x < 200)
    if (objet.name === 'voiture') {
      assert.equal(objet.position.z, 0)
      assert.ok(taille.x >= 18 && taille.x <= 20 && taille.z >= 10 && taille.z <= 12)
    } else {
      assert.ok([40, 80].includes(objet.position.z))
      assert.ok(taille.z < 11 && taille.y > 12)
    }
  }
})

test('les allers-retours suivent la courbe, sans dérive temporelle ni entrée dans les maisons', () => {
  const scene = new Scene(), camera = cadrer()
  const { placer, animer } = mobilites(scene)
  const angle = { x: 100, z: 0 }
  const chemin = { route: true, points: [{ x: 0, z: 0 }, angle, angle, { x: 100, z: 100 }] }
  placer([chemin])
  const [auto] = scene.children
  const directions = new Set()
  let tourne = false
  const avant = auto.quaternion.clone()
  for (let i = 0; i < 250; i++) {
    assert.ok(animer(i / 20, camera))
    const { x, z } = auto.position
    assert.ok(x >= 15 && z <= 85 && (x === 100 || z === 0))
    assert.equal(auto.scale.x, 1, 'pas de disparition au demi-tour')
    if (x < 30 || z > 70) {
      const angle = avant.angleTo(auto.quaternion)
      assert.ok(angle < 0.4, 'pas de retournement instantané')
      tourne ||= angle > 0.01
    }
    avant.copy(auto.quaternion)
    if ((x > 35 && x < 90) || (z > 10 && z < 65)) directions.add(Math.round(auto.rotation.y * 2 / Math.PI))
  }
  assert.ok(tourne)
  assert.equal(directions.size, 4)
  animer(7.5, camera)
  const pose = auto.position.clone()
  placer([chemin])
  animer(999, camera)
  animer(7.5, camera)
  assert.deepEqual(scene.children[0].position, pose)
})

test('une portion commune, un croisement et un doublon ne provoquent aucune collision', () => {
  const scene = new Scene(), camera = cadrer()
  const { placer, animer } = mobilites(scene)
  placer([
    ligne(true, 0), ligne(true, 0),
    { route: false, points: [{ x: 0, z: 0 }, { x: 50, z: 0 }, { x: 50, z: 150 }] },
    { route: false, points: [{ x: 130, z: -130 }, { x: 130, z: 130 }] },
  ])
  assert.equal(scene.children.length, 3)
  for (let i = 0; i < 500; i++) {
    animer(i / 10, camera)
    for (const [j, a] of scene.children.entries())
      for (const b of scene.children.slice(j + 1)) assert.ok(a.position.distanceTo(b.position) >= 22)
  }
})

test('les rues se prolongent dans les deux sens et accueillent aussi les deux-roues', () => {
  const scene = new Scene(), camera = cadrer(200)
  const { placer, animer } = mobilites(scene)
  const rue = (...points) => ({ route: true, points: points.map(([x, z]) => ({ x, z })) })
  placer([
    rue([0, 0], [120, 0]), rue([280, 0], [200, 0], [120, 0]), rue([280, 0], [600, 0]),
    rue([200, 0], [200, 160]), rue([280, -160], [280, 0]), ligne(false, 80, 20),
  ])
  assert.deepEqual(scene.children.map((o) => o.name), ['voiture', 'vélo', 'trottinette', 'voiture'])
  const [auto, ...autres] = scene.children
  const parcours = new Box3()
  for (let i = 0; i < 250; i++) {
    animer(i / 10, camera)
    parcours.expandByPoint(auto.position)
    assert.equal(auto.position.z, 0)
    for (const autre of autres) assert.ok(autre.position.distanceTo(auto.position) >= 22)
  }
  const distance = parcours.max.x - parcours.min.x
  assert.ok(distance > 350 && distance < 450)
})

test('la voiture peut tourner au milieu d’une rue en T mais ne franchit pas un maillon manquant', () => {
  const scene = new Scene(), camera = cadrer()
  const { placer, animer } = mobilites(scene)
  const jonction = { x: 0, z: 180 }
  placer([
    { route: true, points: [{ x: 0, z: 0 }, jonction] },
    { route: true, points: [{ x: -160, z: 180 }, { ...jonction }, { x: 160, z: 180 }] },
    { route: true, points: [{ x: -170, z: 180 }, { x: -330, z: 180 }] },
  ])
  const [auto] = scene.children
  const trajet = new Box3()
  for (let i = 0; i < 220; i++) {
    animer(i / 10, camera)
    trajet.expandByPoint(auto.position)
  }
  assert.ok(trajet.min.z < 20 && trajet.max.z === 180)
  assert.ok(trajet.min.x < -140 && trajet.min.x > -160)
})

test('le champ suit les jouets et non tout le chemin ; retirer le décor épargne le reste du plateau', () => {
  const autre = new Group(), scene = new Scene().add(autre)
  const { placer, animer } = mobilites(scene)
  placer([ligne(true, 0, 1000), ligne(false, 100)])
  assert.equal(animer(0, cadrer(0, 0, 50)), false)
  assert.equal(animer(0, cadrer(100, 100, 65)), true)
  placer([{ route: false, points: [] }, ligne(true, 0, 0), ligne(false, 100, 30)])
  assert.equal(animer(1, cadrer()), false)
  assert.deepEqual(scene.children, [autre])
})

test('effectif borné, modèles réutilisés, vitres et phares réversibles sans lumière ponctuelle', () => {
  const scene = new Scene()
  const { placer, eclairer } = mobilites(scene)
  const trajets = Array.from({ length: 60 }, (_, i) => ligne(i < 30, 40 * i))
  const geometries = new Set()
  function verifier(nuit) {
    let feux = 0
    scene.traverse((o) => {
      assert.ok(!o.isLight)
      if (!o.isMesh) return
      geometries.add(o.geometry)
      if (o.material.emissiveIntensity && o.material.emissive.getHex()) feux++
    })
    assert.equal(feux, nuit ? scene.children.length : 0)
  }
  eclairer(true)
  placer(trajets)
  assert.ok(scene.children.length <= 12)
  assert.equal(new Set(scene.children.map((o) => o.name)).size, 3)
  verifier(true)
  const nombre = geometries.size
  assert.ok(nombre < scene.children.length * 2)
  eclairer(false)
  verifier(false)
  const poses = () => scene.children.map((o) => [o.name, ...o.position.toArray()])
  const avant = poses()
  placer([])
  placer(trajets.toReversed())
  assert.deepEqual(poses(), avant)
  verifier(false)
  assert.equal(geometries.size, nombre)
})
