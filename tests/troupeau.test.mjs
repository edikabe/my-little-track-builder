import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Frustum, Plane, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { troupeau } from '../src/prototype/troupeau.ts'

const champ = new Frustum()
const pres = [['lac', 'village'], ['lac', 'montagne'], ['boucle', 'campagne'], ['arches', 'campagne']]
  .flatMap(([nom, u]) => amenager(exemple(nom), [], 100, u, 2).pres)
const especes = ['vache', 'veau', 'mouton', 'cochon', 'lapin', 'renard', 'loup', 'sanglier']
function isoler(espece) {
  const place = pres.find((p) => p.espece === espece)
  assert.ok(place, espece)
  const animaux = troupeau()
  animaux.placer([{ ...place, x: 0, z: 0, phase: 0.48 }])
  const pre = animaux.groupe.children[0]
  return { ...animaux, pre, rayon: place.rayon, tete: pre.getObjectByName(`tête de ${espece}`) }
}

test('la promenade de chaque espèce reste dans son pré et au-dessus du sol', () => {
  const point = new Vector3()
  for (const espece of especes) {
    const { pre, tete, rayon, animer } = isoler(espece)
    const positions = new Box3(), hauteurs = [], inclinaisons = [], bonds = []
    let distance2 = 0
    for (let t = 0; t <= 20; t += 0.25) {
      animer(t, champ)
      pre.updateMatrixWorld()
      const volume = new Box3()
      pre.traverse((objet) => {
        if (!objet.isMesh) return
        const sommets = objet.geometry.attributes.position
        for (let i = 0; i < sommets.count; i++) {
          point.fromBufferAttribute(sommets, i).applyMatrix4(objet.matrixWorld)
          distance2 = Math.max(distance2, point.x ** 2 + point.z ** 2)
          volume.expandByPoint(point)
        }
      })
      positions.expandByPoint(volume.getCenter(point))
      hauteurs.push(volume.max.y / pre.scale.y)
      inclinaisons.push(tete.rotation.z)
      bonds.push(volume.min.y)
      assert.ok(volume.min.y >= -0.25, `${espece} sous le tapis : ${volume.min.y}`)
    }
    assert.ok(distance2 <= rayon ** 2, espece)
    assert.ok(positions.getSize(point).setY(0).length() > 10, espece)
    assert.ok(Math.max(...inclinaisons) - Math.min(...inclinaisons) > 0.8, espece)
    if (espece === 'vache' || espece === 'veau') assert.ok(Math.max(...hauteurs) - Math.min(...hauteurs) > 3)
    if (espece === 'lapin') assert.ok(Math.max(...bonds) > 1.8)
  }
})

test('chaque espèce relève le museau vers la rame puis retrouve sa pâture', () => {
  for (const espece of especes) {
    const temoin = isoler(espece)
    const { pre, tete, animer, reposer, groupe } = isoler(espece)
    groupe.scale.setScalar(2)
    pre.position.set(550, 0, -300)
    const bas = tete.rotation.z
    assert.ok(bas < -0.8)
    function cote(sens) {
      const position = new Vector3(0, 0, sens * 90).applyQuaternion(pre.quaternion).add(pre.getWorldPosition(new Vector3()))
      return [{ position, visible: true }]
    }
    animer(0, champ, cote(1))
    animer(0.7, champ, cote(1))
    assert.ok(tete.rotation.z > 0.2 && tete.rotation.y < -0.9)
    animer(1.2, champ, cote(-1))
    assert.ok(tete.rotation.z > 0.2 && tete.rotation.y > 0.9)
    animer(1.35, champ)
    assert.ok(tete.rotation.z > bas)
    animer(1.8, champ)
    temoin.animer(1.8, champ)
    assert.ok(tete.quaternion.angleTo(temoin.tete.quaternion) < 1e-6)
    animer(2, champ, cote(1))
    animer(2.7, champ, cote(1))
    reposer()
    temoin.animer(2.7, champ)
    assert.ok(tete.quaternion.angleTo(temoin.tete.quaternion) < 1e-6)
  }
})

test('les voisins gardent leurs poses et partagent les maillages sans laisser d’animaux résiduels', () => {
  const animaux = troupeau()
  const premier = { ...pres[0], x: 100, z: 0 }
  animaux.placer([premier])
  const [a] = animaux.groupe.children
  animaux.animer(8, champ)
  const angle = a.rotation.y
  animaux.placer([{ ...premier, x: 200 }, premier])
  const b = animaux.groupe.children.find((p) => p !== a)
  assert.equal(animaux.groupe.children.length, 2)
  assert.equal(a.rotation.y, angle)
  assert.notEqual(a.children[0], b.children[0])
  assert.equal(a.children[0].children[0].geometry, b.children[0].children[0].geometry)
  const loin = new Frustum(new Plane(new Vector3(1, 0, 0), -2000))
  assert.equal(animaux.animer(14, loin), false)
  assert.equal(a.rotation.y, angle)
  animaux.placer([premier])
  assert.equal(animaux.groupe.children[0], a)
  assert.equal(b.parent, null)
  animaux.placer([])
  assert.equal(animaux.groupe.children.length, 0)
  assert.equal(animaux.animer(15, champ), false)
})

test('en mode fixe, le lapin repose au sol, même après un bond', () => {
  const { pre, animer, reposer } = isoler('lapin')
  const hauteur = () => new Box3().setFromObject(pre, true).min.y
  assert.ok(hauteur() < 0.1)
  for (let t = 0; t < 10 && hauteur() < 1; t += 0.1) animer(t, champ)
  assert.ok(hauteur() > 0.9)
  reposer()
  assert.ok(hauteur() < 0.1)
})

test('le renard balance son panache, le sanglier fouille et le loup lève le museau', () => {
  const renard = isoler('renard'), sanglier = isoler('sanglier'), loup = isoler('loup')
  const queue = renard.pre.getObjectByName('queue de renard')
  let panache = 0, fouille = 0, museau = 0
  for (let t = 0; t < 14; t += 0.1) {
    for (const animal of [renard, sanglier, loup]) animal.animer(t, champ)
    panache = Math.max(panache, Math.abs(queue.rotation.y))
    if (sanglier.tete.rotation.z < -0.8) fouille = Math.max(fouille, Math.abs(sanglier.tete.rotation.y))
    museau = Math.max(museau, loup.tete.rotation.z)
  }
  assert.ok(panache > 0.4 && fouille > 0.5 && museau > 0.7)
})
