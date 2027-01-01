import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { calqueVoiture, cameraTrain, fenetreDisponible } from '../src/prototype/camera-train.ts'
import { rames } from '../src/prototype/rames.ts'
import { connexions, exemple, options, rad } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'

function trajet(rails) {
  return parcours(rails[0], connexions(rails))
}
const locomotive = (id) => rames.find((r) => r.id === id)
const direction = (camera) => camera.getWorldDirection(new Vector3())

test('la fenêtre appartient à une voiture voyageurs effectivement présente sur la voie', () => {
  const long = trajet(exemple('lac'))
  const court = trajet([options('droite')[0]])
  for (const rame of rames) {
    assert.equal(fenetreDisponible(rame), undefined)
    const voyageurs = ['tgv-m', 'voyageurs', 'tramway'].includes(rame.id)
    assert.equal(fenetreDisponible(rame, long)?.voiture, voyageurs ? 1 : undefined)
    const enTete = ['voyageurs', 'tramway'].includes(rame.id)
    assert.equal(fenetreDisponible(rame, court)?.voiture, enTete ? 0 : undefined)
    for (const voie of [court, long]) {
      assert.equal(voie(0, rame.reculs).length, rame.reculs.filter(voie.tient).length)
    }
  }
})

test('regarder devant ne déplace pas le train et ne retourne pas au départ en fin de ligne', () => {
  const droite = trajet([options('droite')[0]])
  droite(200)
  assert.ok(droite.recule())
  assert.ok(Math.abs(droite.devant(72).x - 100) < 1e-5)
  assert.ok(droite.recule())
  assert.ok(Math.abs(droite.devant(-180).x) < 1e-5)
  for (const modele of ['pont', 'huit', 'boucle']) {
    const rails = exemple(modele)
    const train = trajet(rails), temoin = trajet(rails)
    temoin(72)
    for (let i = 0; i < 500; i++) {
      train(11)
      const pose = train(0)
      assert.deepEqual(train.devant(72), temoin(11)[0])
      assert.deepEqual(train(0), pose)
    }
  }
})

test('chaque cabine suit sa motrice, masque sa coque et conserve son cap à l’inversion', () => {
  const { suivre, camera } = cameraTrain()
  const rails = trajet([options('longue')[0]])
  const tete = new Group()
  tete.position.set(45, 9, -15)
  for (const rame of rames) {
    suivre('conducteur', rame, [tete], rails)
    assert.ok(camera.position.equals(new Vector3(45 + rame.cabine.x, 9 + rame.cabine.y, -15)))
    const avant = direction(camera)
    assert.ok(avant.x > 0.9 && avant.y < 0 && Math.abs(avant.z) < 1e-8)
    assert.ok(camera.layers.isEnabled(0) && !camera.layers.isEnabled(calqueVoiture(0)))
    assert.ok(camera.layers.isEnabled(calqueVoiture(1)))
    rails.inverser()
    suivre('conducteur', rame, [tete], rails)
    assert.ok(direction(camera).distanceTo(avant) < 1e-8)
  }
})

test('le passager suit sa propre voiture en pente et change de fenêtre sans incliner l’horizon', () => {
  const { suivre, camera } = cameraTrain()
  const voiture = new Group(), rame = locomotive('tgv-m'), voie = trajet(exemple('pont'))
  voiture.position.set(20, 52, -80)
  voiture.rotation.set(0, Math.PI / 2, 0.41, 'YXZ')
  for (const cote of [-1, 1]) {
    suivre(cote < 0 ? 'gauche' : 'droite', rame, [new Group(), voiture], voie)
    const siege = voiture.worldToLocal(camera.position.clone())
    assert.ok(siege.distanceTo(new Vector3(-3, 33.5, 13 * cote)) < 1e-8)
    assert.ok(direction(camera).x * cote > 0.98)
    assert.ok(Math.abs(new Vector3(1, 0, 0).applyQuaternion(camera.quaternion).y) < 1e-8)
    assert.ok(camera.layers.isEnabled(calqueVoiture(0)) && !camera.layers.isEnabled(calqueVoiture(1)))
  }
})

test('la caméra traverse les raccords, les aiguillages et le pont sans à-coup de cap', () => {
  const { suivre, camera, dimensionner } = cameraTrain()
  for (const [w, h] of [[320, 420], [1280, 650], [844, 300]]) {
    dimensionner(w, h)
    assert.equal(camera.aspect, w / h)
    assert.ok(camera.fov >= 52 && camera.fov <= 94)
  }
  const tete = new Group(), rame = locomotive('tgv-m')
  for (const modele of ['pont', 'boucle', 'lac']) {
    const rouler = trajet(exemple(modele))
    let avant
    for (let i = 0; i < 1500; i++) {
      const [pose] = rouler(4, rame.reculs)
      tete.position.set(pose.x, 9 + (pose.z ?? 0), -pose.y)
      tete.rotation.set(0, Math.PI / 2 - pose.cap * rad, pose.pente ?? 0, 'YXZ')
      suivre('conducteur', rame, [tete], rouler)
      const cap = direction(camera)
      if (avant) assert.ok(avant.angleTo(cap) < 4 * rad, `${modele} : saut à l’image ${i}`)
      avant = cap
    }
  }
})

function essai(rails, rame = locomotive('tgv-m')) {
  const voie = trajet(rails), voitures = rame.reculs.map(() => new Group())
  const vue = cameraTrain()
  function filmer(place, secondes = 0, reduire = false) {
    const poses = voie(secondes * rame.vitesse, rame.reculs)
    for (const [i, v] of voitures.entries()) {
      const p = poses[i]
      v.visible = !!p
      if (!p) continue
      v.position.set(p.x, (p.z ?? 0) + 9, -p.y)
      v.rotation.set(0, Math.PI / 2 - p.cap * rad, p.pente ?? 0, 'YXZ')
    }
    vue.suivre(place, rame, voitures, voie, secondes, reduire)
    vue.camera.updateMatrixWorld()
  }
  return { ...vue, filmer, voitures, voie }
}

test('en tête et aux fenêtres, le regard entre progressivement en courbe et en pente', () => {
  for (const circuit of ['village', 'pont', 'boucle']) {
    for (const place of ['conducteur', 'gauche', 'droite']) {
      const { filmer, camera } = essai(exemple(circuit))
      let regard, vitesse, avant, mouvement
      for (let i = 0; i < 1450; i++) {
        filmer(place, 1 / 60)
        const pasPosition = avant && camera.position.clone().sub(avant)
        if (mouvement) assert.ok(pasPosition.distanceTo(mouvement) < 0.25, `${place} : déplacement brusque sur ${circuit}`)
        mouvement = pasPosition
        avant = camera.position.clone()
        const axe = direction(camera)
        if (regard) {
          const pas = axe.clone().sub(regard)
          if (vitesse) assert.ok(pas.distanceTo(vitesse) < 0.25 * rad, `${place}, ${circuit}, image ${i}`)
          vitesse = pas
        }
        regard = axe
      }
    }
  }
})

test('les vues extérieures gardent la rame en champ, y compris à longueur maximale ou en reculant', () => {
  const longues = rames.map((r) => ({ ...r, ...r.former(r.maximum) }))
  for (const rame of [...rames, ...longues]) {
    for (const rails of [exemple('pont'), [options('droite')[0]], exemple('lac')]) {
      const { filmer, dimensionner, camera, voitures, voie } = essai(rails, rame)
      filmer('conducteur')
      for (const place of ['poursuite', 'cinema']) {
        for (const [w,h] of [[1440, 800], [370, 620], [568, 320]]) {
          dimensionner(w,h)
          for (let i = 0; i < 460; i++) {
            if (i === 230) voie.inverser()
            filmer(place, 0.05)
            for (const [j, v] of voitures.entries()) {
              if (!v.visible) continue
              assert.ok(camera.layers.isEnabled(calqueVoiture(j)))
              for (const x of [-30, 0, 30]) {
                const p = v.localToWorld(new Vector3(x, 20, 0)).project(camera)
                const visible = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) < 1
                assert.ok(visible, `${rame.id} ${place} ${w} #${i}: ${p.toArray()}`)
              }
            }
          }
        }
      }
    }
  }
})

test('poursuite : en hauteur derrière la rame, sans demi-tour au changement de sens', () => {
  const { filmer, camera, voitures, voie } = essai([options('longue')[0]])
  filmer('poursuite')
  const avant = camera.position.clone()
  const local = voitures[0].worldToLocal(avant.clone())
  assert.ok(local.x < -90 && local.y > 80 && direction(camera).y < 0)
  voie.inverser()
  filmer('poursuite')
  assert.ok(camera.position.equals(avant))
})

test('cinéma : panoramique au bord des voies, changement de plan, pause et mouvement réduit', () => {
  const { filmer, camera, planSuivant } = essai(exemple('village'))
  filmer('cinema')
  const debut = camera.position.clone(), axe = direction(camera)
  for (let i = 0; i < 60; i++) filmer('cinema', 1 / 60)
  assert.ok(camera.position.equals(debut) && direction(camera).distanceTo(axe) > 0.2)
  const pause = camera.matrixWorld.clone()
  for (let i = 0; i < 400; i++) filmer('cinema')
  assert.ok(camera.matrixWorld.equals(pause))
  for (let i = 0; i < 180; i++) filmer('cinema', 1 / 60)
  assert.ok(camera.position.distanceTo(debut) > 20)
  const suivi = camera.position.clone()
  planSuivant()
  filmer('cinema')
  assert.ok(camera.position.y > suivi.y + 100)
  planSuivant()
  filmer('cinema')
  const fixe = camera.position.clone()
  for (let i = 0; i < 600; i++) filmer('cinema', 1 / 60, true)
  assert.ok(camera.position.equals(fixe))
})

test('la caméra reste près du train sur une longue ligne, même sans les changements de plan', () => {
  const rails = Array.from({ length: 28 }, (_, i) => ({ ...options('droite')[0], x: 100 * i }))
  const { filmer, camera, voitures, quitter, planSuivant } = essai(rails)
  for (let i = 0; i < 250; i++) {
    filmer('cinema', 0.05, true)
    assert.ok(camera.position.distanceTo(voitures[1].position) < 460)
    assert.ok(camera.position.y > 200)
  }
  assert.ok(voitures[0].position.x > 2000)
  planSuivant()
  filmer('cinema')
  assert.ok(camera.position.y < 200)
  quitter()
  filmer('cinema')
  assert.ok(camera.position.y > 200)
})
