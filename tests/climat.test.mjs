import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Box3, Frustum } from 'three'
import { climat } from '../src/prototype/climat.ts'
import { troupeau } from '../src/prototype/troupeau.ts'
import { meteos } from '../src/prototype/eclairage.ts'

test('la lumière et le temps évoluent indépendamment, même après inversion', () => {
  const ciel = climat()
  ciel.avancer(100)
  ciel.choisir('pluie', true)
  assert.equal(ciel.avancer(102).pluie, 0.5)
  ciel.choisir('neige', true)
  assert.deepEqual(ciel.avancer(103), { pluie: 0.25, neige: 0.25, nuit: 3/7, couvert: 0 })
  ciel.choisir('neige', false)
  assert.deepEqual(ciel.avancer(110), { pluie: 0, neige: 1, nuit: 0, couvert: 0 })
})

function prairie() {
  const troupe = troupeau(), champ = new Frustum()
  for (const plane of champ.planes) plane.constant = 1000
  const pres = [
    { espece: 'vache', x: -161, z: 218, taille: 1, phase: 0.03, angle: -1.6 },
    { espece: 'veau', x: -86, z: 211, taille: 0.65, phase: 0.48, angle: 2 },
    { espece: 'vache', x: 145, z: -232, taille: 0.93, phase: 0.83, angle: 5 },
  ].map(p => ({ ...p, rayon: 35 * p.taille }))
  pres[1].mere = pres[0]
  troupe.placer(pres, [{ modele: 'sapin', x: 145, z: -310 }])
  const animer = (t, train, ciel) => troupe.animer(t, champ, train, ciel)
  return pres.map(p => ({ ...p, animer, pre: troupe.groupe.children.find(o => o.position.x === p.x) }))
}

test('les huit ambiances gardent le troupeau dans ses prés, au-dessus du sol', () => {
  const ciel = climat(), animaux = prairie(), point = new Vector3()
  let t = 0
  ciel.avancer(t)
  for (const nuit of [false, true]) for (const meteo of meteos) {
    ciel.choisir(meteo, nuit)
    for (let i = 0; i < 40; i++) {
      const conditions = ciel.avancer(t += 0.25)
      animaux[0].animer(t, undefined, conditions)
      for (const { pre, rayon } of animaux) {
        pre.updateMatrixWorld()
        pre.traverseVisible(objet => {
          if (!objet.isMesh) return
          const sommets = objet.geometry.attributes.position
          for (let j = 0; j < sommets.count; j++) {
            point.fromBufferAttribute(sommets, j).applyMatrix4(objet.matrixWorld).sub(pre.position)
            if (point.y < -0.25 || point.x ** 2 + point.z ** 2 > rayon ** 2)
              assert.fail(`${meteo} nuit=${nuit} t=${t} ${objet.parent.name} ${point.toArray()}`)
          }
        })
      }
    }
    for (const { pre } of animaux) {
      assert.equal(pre.getObjectByName('foin').visible, meteo === 'neige')
      assert.equal(pre.getObjectByName('souffle').visible, meteo === 'neige')
      assert.equal(pre.getObjectByName('yeux').scale.y < 0.2, nuit)
    }
  }
})

test('la pluie rapproche la famille et la brune rejoint le côté du sapin', () => {
  const animaux = prairie(), ciel = climat()
  const position = i => animaux[i].pre.children[0].getWorldPosition(new Vector3())
  const avant = position(0).distanceTo(position(1))
  ciel.choisir('pluie', false)
  for (let t = 0; t <= 10; t += 0.1) {
    animaux[0].animer(t, undefined, ciel.avancer(t))
  }
  assert.ok(position(0).distanceTo(position(1)) < avant - 20)
  assert.ok(position(2).z < animaux[2].z - 15)
})

test('le veau entrouvre les yeux au passage du train, se rendort et se relève au matin', () => {
  const { pre, animer } = prairie()[1], ciel = climat()
  const yeux = pre.getObjectByName('yeux')
  const hauteur = () => new Box3().setFromObject(pre, true).max.y
  ciel.avancer(0)
  ciel.choisir('clair', true)
  animer(10, undefined, ciel.avancer(10))
  const couche = hauteur()
  const train = [{ position: pre.position.clone().add(new Vector3(20, 0, 40)), visible: true }]
  animer(11, train)
  animer(11.7, train)
  assert.ok(yeux.scale.y > 0.6)
  animer(13)
  assert.ok(yeux.scale.y < 0.2)
  ciel.choisir('clair', false)
  animer(21, undefined, ciel.avancer(21))
  assert.equal(yeux.scale.y, 1)
  assert.ok(hauteur() > couche)
})

test('les familles retrouvent leur voisin sous la pluie après réorganisation des prés', () => {
  const troupe = troupeau()
  const mere = { espece: 'vache', x: 0, z: 0, taille: 1, rayon: 35, phase: 0.1, angle: 0 }
  const veau = { ...mere, espece: 'veau', x: 65, taille: 0.65, rayon: 35 * 0.65, mere }
  const ciel = { pluie: 1, nuit: 0, neige: 0, couvert: 0 }
  const champ = { intersectsSphere: () => true }
  troupe.placer([mere, veau])
  troupe.animer(10, champ, undefined, ciel)
  const position = () => troupe.groupe.getObjectByName('vache').children[0].getWorldPosition(new Vector3())
  assert.ok(position().x > 18)
  const nouvelle = { ...mere }
  troupe.placer([{ ...veau, x: -65, mere: nouvelle }, nouvelle])
  troupe.animer(20, champ, undefined, ciel)
  assert.ok(position().x < -18)
  troupe.placer([mere], [{ x: 0, z: 95, modele: 'sapin' }])
  troupe.animer(30, champ, undefined, ciel)
  assert.ok(position().z > 18)
})
