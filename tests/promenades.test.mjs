import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Frustum } from 'three'
import { balade, promenades } from '../src/prototype/promenades.ts'
import { spectateurs } from '../src/prototype/spectateurs.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { univers } from '../src/prototype/univers.ts'

const place = { x: 0, z: 0, rayon: 13, angle: 0 }
test('la promenade devient solitaire ou fixe si le passage se rétrécit', () => {
  const chemin = (rue) => promenades([place], [], rue).promeneurs[0].chemin
  assert.ok(chemin(() => false).famille)
  assert.equal(chemin(p => p.z < -20).famille, false)
  assert.equal(chemin(p => Math.abs(p.x) > 8), undefined)
})

test('le duo marche à petits et grands pas, attend le train ensemble puis repart', () => {
  const foule = spectateurs(), champ = new Frustum()
  const plan = { gare: { x: 500, z: 500 }, decors: [], promeneurs: promenades([place], [], () => false).promeneurs }
  foule.placer(plan)
  const [, , adulte, enfant] = foule.groupe.children
  const depart = adulte.position.x
  let departArret
  const pas = o => o.getObjectByName('gauche').rotation.x
  const train = [{ visible: true, position: { x: 0, z: 41 } }]
  for (let i = 0; i <= 80; i++) {
    foule.animer(i / 30, champ, i >= 30 && i <= 60 ? train : undefined)
    assert.ok(adulte.position.z - enfant.position.z >= 26 - 1e-8)
    if (i === 20) {
      assert.notEqual(pas(adulte), pas(enfant))
      assert.ok(enfant.position.x > adulte.position.x + 5)
      assert.ok(adulte.position.x > depart + 6)
    }
    if (i === 45) departArret = adulte.position.x
    if (i === 60) assert.equal(adulte.position.x, departArret)
  }
  assert.ok(adulte.position.x > departArret + 2)
  foule.reposer()
  assert.equal(adulte.position.x, depart)
})

test('le petit prend de l’avance, attend, se laisse distancer et retrouve son parent', () => {
  const sortie = balade({ debut: -84, fin: 84, profondeur: 60, famille: true }, 0)
  const ecarts = [], pauses = new Set(), reculs = []
  for (let i = 0; i < 1200; i++) {
    sortie.avancer(i / 10)
    const { adulte, petit } = sortie
    ecarts.push(petit.distance - adulte.distance)
    reculs.push(adulte.recul)
    if (!petit.marche && !adulte.marche) pauses.add(Math.round(adulte.distance))
    assert.ok(petit.recul <= 60 && adulte.recul >= 0)
    assert.ok(petit.recul - adulte.recul >= 26 - 1e-8)
  }
  assert.ok(Math.max(...ecarts) > 8 && Math.min(...ecarts) < -8)
  assert.ok(Math.max(...reculs) - Math.min(...reculs) > 10)
  assert.ok(pauses.size >= 5)
})

test('la surface entière des balades garde une marge supplémentaire de 36 mm sur les voies', () => {
  for (const nom of ['lac', 'boucle', 'village', 'huit', 'pont']) for (const u of univers) for (const e of [0.5, 1, 1.5]) {
    const rails = exemple(nom), plan = amenager(rails, [], 50, u, e)
    const obstacles = emprises(rails, true, e).map(q => ({ ...q, rayon: q.rayon + 36 / e })).concat(plan.gare, plan.pres, plan.lac, plan.decors)
    for (const p of plan.promeneurs) {
      if (!p.chemin) continue
      const { debut, fin, profondeur } = p.chemin
      const s = Math.sin(p.angle), c = Math.cos(p.angle)
      for (let recul = 0; recul <= profondeur; recul += 3) for (let d = debut; d <= fin; d += 3) {
        const x = p.x + c * d - s * recul, z = p.z - s * d - c * recul
        assert.ok(libre(obstacles, x, z, 13))
      }
    }
  }
})
