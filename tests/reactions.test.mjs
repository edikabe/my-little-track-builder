import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Group, Plane, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { attention } from '../src/prototype/reactions.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { spectateurs } from '../src/prototype/spectateurs.ts'
import { univers } from '../src/prototype/univers.ts'

const wagon = (x, z, visible = true) => ({ position: { x, z }, visible })
const ici = { x: 0, z: 0 }

test('le regard du troupeau suit les wagons proches et visibles, dans les deux sens', () => {
  const suivre = attention(100, 0.1)
  const loin = wagon(120, 10), gauche = wagon(-45, 50), droite = wagon(45, 50)
  for (const t of [0, 0.5, 1]) {
    assert.equal(suivre(t, ici, 0, [loin, wagon(0, -150), wagon(0, 10, false)]).intensite, 0)
  }
  for (const [t, premier, dernier] of [[2, gauche, droite], [5, droite, gauche]]) {
    const rame = [loin, premier]
    assert.equal(suivre(t, ici, 0, rame).intensite, 0)
    assert.equal(suivre(t + 0.08, ici, 0, rame).intensite, 0)
    assert.ok(suivre(t + 0.25, ici, 0, rame).intensite > 0)
    assert.equal(suivre(t + 0.45, ici, 0, rame).intensite, 1)
    assert.equal(suivre(t + 0.65, ici, 0, [premier, dernier]).cote, 0)
    const regard = suivre(t + 1, ici, 0, [dernier, loin])
    assert.equal(regard.intensite, 1)
    assert.equal(Math.sign(regard.cote), Math.sign(dernier.position.x))
    assert.ok(Math.abs(suivre(t + 1.25, ici, 0).intensite - 0.5) < 1e-6)
    assert.equal(suivre(t + 1.55, ici, 0).intensite, 0)
  }
})

test('même geste à 30 et 120 Hz ; une inversion pendant la descente ne provoque pas de saut', () => {
  function geste(hz) {
    const suivre = attention(120, 0.08)
    const mesures = []
    for (let i = 0; i <= hz; i++) {
      const t = i / hz
      const train = t <= 0.5 ? [wagon(-70, 5)] : t <= 0.8 ? [] : [wagon(70, 5)]
      const { intensite, cote } = suivre(t, ici, 0, train)
      if (i % (hz / 10) === 0) mesures.push([intensite, cote].map((n) => Math.round(n * 1000)))
    }
    return mesures
  }
  const lent = geste(30)
  assert.deepEqual(geste(120), lent)
  assert.ok(lent[8][0] > 0 && lent[8][0] < lent[9][0] && lent[9][0] < 1000)
  assert.ok(lent[9][1] < 0, 'le regard change de côté progressivement')
})

test('sur le quai, le lecteur interrompt son livre, le petit regarde le train, puis tous deux reprennent', () => {
  const foule = spectateurs(), champ = new Frustum()
  const quai = { gare: { x: 500, z: 500 }, decors: [], promeneurs: [] }
  // Les coordonnées de la rame sont celles du plateau, pas celles du groupe.
  new Group().add(foule.groupe).scale.setScalar(2)
  foule.placer(quai)
  const [grand, petit] = foule.groupe.children
  const bras = (o) => Math.abs(o.getObjectByName('coucou').rotation.z)
  const livre = grand.getObjectByName('livre'), ailes = petit.getObjectByName('ailes')
  const pose = () => [bras(grand), bras(petit), livre.rotation.x, ailes.rotation.z, petit.position.y]
  const initial = pose()
  const train = [wagon(1000, 1120)]
  assert.ok(foule.animer(0, champ))
  foule.animer(1, champ, train)
  const angles = []
  for (let i = 1; i <= 111; i++) {
    if (i === 50) foule.placer(quai)
    assert.ok(foule.animer(1 + i / 60, champ, train))
    if (i < 36) continue
    assert.ok(bras(grand) > 1.5 && bras(petit) < 0.3)
    assert.ok(livre.rotation.x > 0.45, 'le livre a été baissé')
    assert.ok(petit.getObjectByName('visage').getWorldDirection(new Vector3()).x < -0.4)
    angles.push(bras(grand))
  }
  assert.ok(Math.max(...angles) - Math.min(...angles) > 0.9)
  const loin = new Frustum(new Plane(new Vector3(1, 0, 0), -2000))
  assert.equal(foule.animer(2.85, loin, train), false, 'hors champ : inutile de réveiller le plateau')
  assert.ok(foule.animer(3, champ))
  assert.ok(foule.animer(3.6, champ), 'les loisirs restent animés à l’arrêt')
  assert.ok(bras(grand) < 0.3 && bras(petit) < 0.3)
  const avant = ailes.rotation.z
  foule.animer(4, champ)
  assert.notEqual(avant, ailes.rotation.z)
  foule.reposer()
  assert.deepEqual(pose(), initial)
})

test('la halte suit son quai tourné ; modèles partagés et aucun figurant résiduel après retrait', () => {
  const foule = spectateurs(), champ = new Frustum()
  const gare = { x: 0, z: 0 }, halte = { modele: 'halte', angle: Math.PI / 2, x: 900, z: 0 }
  const decors = Array.from({ length: 60 }, (_, i) => ({ ...halte, x: halte.x + i * 800 }))
  foule.placer({ gare, decors, promeneurs: [] })
  assert.equal(foule.groupe.children.length, 10)
  const geometries = new Set()
  foule.groupe.traverse((o) => { if (o.isMesh) geometries.add(o.geometry) })
  assert.equal(geometries.size, 13) // six blocs articulés chacun, plus les ailes du moulin
  assert.equal(foule.groupe.children[0].getObjectByName('livre').children[0].geometry,
    foule.groupe.children[2].getObjectByName('livre').children[0].geometry)
  const voyageur = foule.groupe.children[2]
  assert.ok(voyageur.position.x > halte.x && voyageur.position.x < halte.x + 20)
  const train = [wagon(950, 0)]
  foule.animer(0, champ, train)
  foule.animer(1, champ, train)
  assert.ok(Math.abs(voyageur.getObjectByName('coucou').rotation.z) > 1)
  assert.ok(Math.abs(foule.groupe.children[0].getObjectByName('coucou').rotation.z) < 0.3)
  foule.placer({ gare, decors: [], promeneurs: [] })
  assert.equal(foule.groupe.children.length, 2)
})

test('les clairières restent à distance des voies et hors du décor et de la circulation', () => {
  for (const nom of ['lac', 'village', 'huit', 'pont', 'boucle']) {
    const rails = exemple(nom), voies = emprises(rails)
    for (const u of univers) {
      const plan = amenager(rails, [], 50, u)
      const obstacles = voies.concat(plan.gare, plan.lac, plan.pres, plan.decors)
      assert.ok(plan.promeneurs.length > 0 && plan.promeneurs.length <= 4)
      for (const p of plan.promeneurs) {
        assert.ok(libre(obstacles, p.x, p.z, p.rayon))
        assert.ok(libre(voies, p.x, p.z, p.rayon + 36))
        for (const { points, liaison, route } of plan.rues) {
          if (liaison) continue
          for (let i = 1; i < points.length; i++) {
            const a = points[i - 1], b = points[i]
            const dx = b.x - a.x, dz = b.z - a.z
            const t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)))
            assert.ok(Math.hypot(a.x + t * dx - p.x, a.z + t * dz - p.z) >= p.rayon + (route ? 12 : 6.5))
          }
        }
      }
    }
  }
})

test('un aperçu masque un emplacement sans créer de public ; annuler retrouve le plan d’origine', () => {
  const rails = exemple('lac')
  const plan = (apercu) => amenager(rails, apercu, 50, 'village')
  const avant = plan([]), [p] = avant.promeneurs
  const apercu = [{ ...options('longue')[0], x: p.x, y: -p.z }]
  assert.ok(libre(plan(apercu).promeneurs, p.x, p.z, 20))
  assert.deepEqual(plan([]), avant)
  assert.deepEqual(amenager([], rails, 50, 'village').promeneurs, [])
  assert.deepEqual(amenager(rails, [], 0, 'village').promeneurs, [])
})
