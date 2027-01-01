import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Vector3 } from 'three'
import { spectateurs } from '../src/prototype/spectateurs.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { balade } from '../src/prototype/promenades.ts'
import { abri } from '../src/prototype/repli.ts'

function scene() {
  const foule = spectateurs(), champ = new Frustum()
  foule.placer({ gare: { x: 100, z: 50 }, decors: [], promeneurs: [
    { x: 0, z: 0, angle: 0, chemin: { debut: -40, fin: 40, profondeur: 60, famille: true } }] })
  const afficher = (t, ciel, train) => foule.animer(t, champ, train, undefined,
    { pluie: 0, neige: 0, nuit: 0, couvert: 0, ...ciel })
  const [quai, enfant, adulte, petit] = foule.groupe.children
  return { afficher, quai, enfant, adulte, petit }
}

test('la pluie remplace le livre, sans occuper la main du salut ; la neige donne une écharpe', () => {
  const { afficher, adulte, quai } = scene()
  const train = [{ visible: true, position: { x: 100 - 23 * 1.04, z: 120 } }]
  afficher(0, { pluie: 1 }, train)
  let salut = 0
  for (let i = 1; i < 100; i++) {
    afficher(i / 60, { pluie: 1 }, train)
    salut = Math.max(salut, Math.abs(quai.getObjectByName('coucou').rotation.z))
  }
  assert.ok(salut > 1.5)
  assert.equal(quai.getObjectByName('livre').visible, false)
  assert.equal(adulte.getObjectByName('parapluie').visible, true)
  assert.equal(adulte.getObjectByName('parapluie').children[0].geometry, quai.getObjectByName('parapluie').children[0].geometry)
  afficher(3, { neige: 1 })
  assert.equal(adulte.getObjectByName('écharpe').visible, true)
  assert.equal(adulte.getObjectByName('parapluie').visible, false)
  assert.equal(quai.getObjectByName('livre').visible, true)
  afficher(4, {})
  assert.equal(adulte.getObjectByName('écharpe').visible, false)
})

test('seul le petit sur l’herbe saute dans une flaque qui reste au sol', () => {
  const { afficher, petit, enfant } = scene()
  let haut = 0
  for (let i = 0; i < 90; i++) {
    afficher(i / 30, { pluie: 1 })
    haut = Math.max(haut, petit.position.y)
    assert.ok(Math.abs(petit.getObjectByName('flaque').getWorldPosition(new Vector3()).y) < 1e-6)
  }
  assert.ok(haut > 1)
  assert.equal(enfant.getObjectByName('flaque'), undefined)
})

test('retour en famille, quai encore animé, reprise de la balade à l’aube', () => {
  const { afficher, adulte, quai, petit } = scene()
  afficher(0, {})
  const origine = adulte.position.clone()
  afficher(3, { nuit: 0.6 })
  assert.ok(adulte.visible && adulte.position.x > origine.x && adulte.position.x < 40)
  afficher(7, { nuit: 1, pluie: 1 })
  assert.ok(quai.visible && !adulte.visible && !petit.visible)
  afficher(14, {})
  assert.ok(adulte.visible && petit.visible)
  const auReveil = adulte.position.clone()
  for (let t = 14; t < 34; t++) afficher(t, {})
  assert.ok(adulte.position.distanceTo(auReveil) > 1)
})

test('pas de trajet improvisé si la clairière est trop étroite', () => {
  assert.equal(abri({ x: 0, z: 0, rayon: 13, angle: 0 }, [{ x: 100, z: 0 }]), undefined)
})

test('même en inversant la météo les familles restent dans leur clairière, hors voies et prés', () => {
  let familles = 0
  for (const nom of ['lac', 'huit', 'village', 'pont']) for (const echelle of [0.8, 2, 2.4]) {
    const rails = exemple(nom)
    const plan = amenager(rails, [], 75, 'village', echelle)
    const obstacles = emprises(rails, true, echelle).concat(plan.pres, plan.gare, plan.lac)
    for (const [i, p] of plan.promeneurs.entries()) {
      if (!p.chemin) continue
      const { debut, fin, profondeur, famille } = p.chemin
      const sortie = balade(p.chemin, i, abri(p, [plan.gare]))
      const c = Math.cos(p.angle), s = Math.sin(p.angle)
      if (famille) familles++
      for (let t = 0; t <= 12; t += 0.1) {
        sortie.avancer(t, { pluie: Math.abs(Math.sin(t)), nuit: Math.abs(Math.cos(t / 3)) })
        if (famille) assert.ok(sortie.petit.recul - sortie.adulte.recul >= 26 - 1e-8)
        for (const { distance: d, recul: r } of famille ? [sortie.adulte, sortie.petit] : [sortie.adulte]) {
          assert.ok(d >= debut && d <= fin && r >= 0 && r <= profondeur, JSON.stringify({ d, r, debut, fin, profondeur, t }))
          assert.ok(libre(obstacles, p.x + c * d - s * r, p.z - s * d - c * r, p.rayon))
        }
      }
    }
  }
  assert.ok(familles > 0)
})
