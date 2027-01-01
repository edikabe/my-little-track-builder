import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Vector3 } from 'three'
import { formeEtang, vieEtang } from '../src/prototype/vie-etang.ts'
import { canetons } from '../src/prototype/canetons.ts'

function etang() {
  const vie = vieEtang(formeEtang())
  const objets = (nom) => vie.groupe.getObjectsByProperty('name', nom)
  return {
    ...vie,
    grenouilles: objets('grenouille'),
    feuilles: objets('feuille'),
    ondes: objets('onde'),
    poissons: objets('poisson de l’étang'),
    ailes: objets('libellule'),
    voile: objets('surface de l’étang')[0],
  }
}

test('la vie de l’étang suit la densité et les rails posés, sans changer le fond', () => {
  const { placer, groupe, voile, eclairer } = etang()
  for (const [d, rails, attendu] of [
    [0, true, false],
    [20, true, false],
    [25, true, true],
    [100, false, false],
    [100, true, true],
  ]) {
    placer(d, rails)
    assert.equal(groupe.visible, attendu)
  }
  assert.ok(voile.material.transparent && !voile.material.depthWrite)
  const jour = voile.material.color.getHex()
  eclairer(true)
  assert.notEqual(voile.material.color.getHex(), jour)
  eclairer(false)
  assert.equal(voile.material.color.getHex(), jour)
})

test('deux bonds décalés, une réception amortie puis retour sur la première feuille', () => {
  const { animer, grenouilles, feuilles, ondes } = etang()
  assert.equal(grenouilles.length, 2)
  assert.equal(feuilles.length, 4)
  const [a, b] = grenouilles
  const depart = a.position.clone()
  const hauteur = feuilles[1].position.y
  assert.ok(ondes.every((o) => !o.visible))
  animer(0.7)
  assert.ok(b.position.y > 12 && a.position.y === depart.y)
  animer(1.45)
  assert.ok(a.position.y > 12 && b.position.y <= depart.y)
  animer(2)
  assert.ok(ondes[0].visible && feuilles[1].position.y < hauteur)
  assert.equal(a.position.x, feuilles[1].position.x)
  assert.equal(a.position.z, feuilles[1].position.z)
  animer(3)
  assert.equal(feuilles[1].position.y, hauteur)
  assert.ok(!ondes[0].visible)
  animer(6.2)
  assert.deepEqual(a.position, depart)
})

test('les trois poissons restent entre le fond bleu et la surface, même en virage', () => {
  const { animer, groupe, voile, poissons } = etang()
  assert.equal(poissons.length, 3)
  const rayon = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const cadre = new Box3()
  for (let i = 0; i < 140; i++) {
    animer(i / 10)
    groupe.updateMatrixWorld()
    for (const poisson of poissons) {
      cadre.setFromObject(poisson, true)
      assert.ok(cadre.min.y > 0.56 && cadre.max.y < voile.position.y)
      for (const x of [cadre.min.x, cadre.max.x])
        for (const z of [cadre.min.z, cadre.max.z]) {
          rayon.ray.origin.set(x, 5, z)
          assert.ok(rayon.intersectObject(voile).length > 0, [i, x, z].join(' / '))
        }
    }
  }
})

test('les libellules battent des ailes au-dessus des canetons sans traverser les sauts', () => {
  const { animer, grenouilles, ailes, feuilles } = etang()
  const canards = canetons()
  assert.equal(ailes.length, 2)
  const angle = ailes[0].children[1].rotation.z
  for (let i = 0; i < 720; i++) {
    const t = i / 12
    animer(t)
    canards.animer(t)
    for (const o of ailes) {
      assert.ok(o.position.y > 12 && o.position.length() < 45)
      for (const g of grenouilles) assert.ok(g.position.distanceTo(o.position) > 11)
    }
    for (const o of [...grenouilles, ...feuilles]) {
      for (const c of canards.famille.children) assert.ok(c.position.distanceTo(o.position) > 12)
    }
  }
  assert.notEqual(ailes[0].children[1].rotation.z, angle)
})

test('le repos rétablit chaque pose sans reconstruire les objets', () => {
  const { groupe, animer } = etang()
  const pose = () => {
    groupe.updateMatrixWorld()
    const valeurs = []
    groupe.traverse((o) => valeurs.push(o.uuid, o.visible, ...o.matrixWorld.elements))
    return valeurs
  }
  const depart = pose()
  animer(2.1)
  assert.notDeepEqual(pose(), depart)
  animer(0)
  assert.deepEqual(pose(), depart)
})
