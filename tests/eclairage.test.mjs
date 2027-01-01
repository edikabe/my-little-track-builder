import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Scene, Vector3 } from 'three'
import { instances } from '../src/prototype/instances.ts'
import { lumiere, meteos, phares } from '../src/prototype/eclairage.ts'
import { gare, maison } from '../src/prototype/jouets.ts'
import { eclairerVoiture, rames } from '../src/prototype/rames.ts'

function visibles(groupe, filtre) {
  const objets = []
  groupe.traverseVisible((objet) => {
    if (filtre(objet)) objets.push(objet)
  })
  return objets
}
const vitresAllumees = (groupe) =>
  visibles(groupe, (o) => o.isMesh && o.material.emissive.getHex() !== 0 && o.material.emissiveIntensity > 0)

test('la lumière des quatre météos est réversible et indépendante du studio des miniatures', () => {
  const plateau = new Scene(),
    studio = new Scene()
  const { regler, soleil } = lumiere(plateau)
  const temoin = lumiere(studio).soleil
  const intensites = new Set()
  for (const meteo of meteos) {
    regler(meteo, false)
    const jour = soleil.intensity
    intensites.add(jour)
    regler(meteo, true)
    assert.ok(soleil.intensity > 0 && soleil.intensity < jour)
    assert.notEqual(soleil.color.getHex(), temoin.color.getHex())
    regler(meteo, false)
    assert.equal(soleil.intensity, jour)
  }
  assert.equal(intensites.size, 4)
  regler('clair', false)
  assert.equal(soleil.color.getHex(), temoin.color.getHex())
  assert.equal(soleil.intensity, temoin.intensity)
  assert.equal(plateau.children.length, studio.children.length)
})

test('les fenêtres et les lampadaires suivent les bâtiments et s’éteignent au retour du jour', () => {
  for (const { objet, eclairer } of [gare(), maison(0x398caa)]) {
    const lampes = () => visibles(objet, (o) => o.isPointLight)
    assert.equal(lampes().length, 0)
    eclairer(true)
    assert.ok(vitresAllumees(objet).length)
    const [lampe] = lampes()
    const avant = lampe.getWorldPosition(new Vector3())
    objet.position.set(120, 0, -90)
    assert.ok(lampe.getWorldPosition(new Vector3()).sub(avant).equals(objet.position))
    eclairer(false)
    assert.equal(lampes().length, 0)
    assert.equal(vitresAllumees(objet).length, 0)
  }
})

test('les maisons partagent leurs vitres, sans multiplier les lampes ni les maillages', () => {
  const scene = new Scene()
  const modele = maison(0x398caa)
  const afficher = instances(scene, { bleu: modele.objet })
  const maisonnettes = Array.from({ length: 20 }, (_, i) => ({
    modele: 'bleu', x: i * 120, z: 600, taille: 1, angle: 0,
  }))
  afficher(maisonnettes.slice(0, 1))
  const nombre = scene.children.length
  assert.ok(nombre > 0)
  modele.eclairer(true)
  afficher(maisonnettes)
  assert.ok(vitresAllumees(scene).length > 0)
  assert.equal(visibles(scene, (o) => o.isLight).length, 0)
  assert.equal(scene.children.length, nombre)
  const lot = scene.children[0]
  assert.equal(lot.count, maisonnettes.length)
  lot.computeBoundingSphere()
  afficher([])
  assert.equal(visibles(scene, (o) => o.isMesh).length, 0)
  afficher(maisonnettes.slice(-1))
  assert.equal(scene.children[0], lot)
  assert.equal(lot.count, 1)
  assert.equal(lot.boundingSphere, null)
  const position = new Matrix4()
  lot.getMatrixAt(0, position)
  assert.deepEqual(new Vector3().setFromMatrixPosition(position).toArray(), [19 * 120, 0, 600])
  modele.eclairer(false)
  assert.equal(vitresAllumees(scene).length, 0)
})

test('les phares suivent le nez et la pente de chaque rame, sans feux fantômes sur les voies courtes', () => {
  const plateau = new Scene()
  const regler = phares(plateau)
  for (const rame of rames) {
    const voitures = rame.modeles()
    const tete = voitures[0]
    tete.position.set(36, 27, -72)
    tete.rotation.set(0, Math.PI / 3, 0.32, 'YXZ')
    regler(true, rame, voitures)
    plateau.updateMatrixWorld()
    const [phare] = visibles(plateau, (o) => o.isSpotLight)
    const origine = tete.worldToLocal(phare.getWorldPosition(new Vector3()))
    const cible = tete.worldToLocal(phare.target.getWorldPosition(new Vector3()))
    assert.ok(origine.x > 0 && cible.x > origine.x && cible.y < origine.y)
    const feux = () => visibles(plateau, (o) => o.isSprite).length
    const avant = rame.phares.ecart ? 2 : 1
    assert.equal(feux(), avant + (rame.phares.arriere ? 2 : 0))
    voitures.at(-1).visible = false
    regler(true, rame, voitures)
    assert.equal(feux(), avant)
    regler(true, rame, voitures, true)
    assert.equal(feux(), 0, 'pas de halo des ampoules dans la cabine')
    assert.equal(visibles(plateau, (o) => o.isSpotLight).length, 1)
    tete.visible = false
    regler(true, rame, voitures)
    assert.equal(feux(), 0)
    tete.visible = true
    regler(false, rame, voitures)
    assert.equal(visibles(plateau, (o) => o.isLight || o.isSprite).length, 0)
  }
})

test('éclairer les voitures voyageurs ne modifie pas les miniatures', () => {
  for (const rame of rames) {
    const voitures = rame.modeles()
    for (const voiture of voitures) {
      eclairerVoiture(voiture, true)
      const portrait = voiture.clone()
      eclairerVoiture(portrait, false)
      assert.equal(vitresAllumees(portrait).length, 0)
    }
    assert.equal(
      voitures.some((v) => vitresAllumees(v).length),
      ['tgv-m', 'voyageurs', 'tramway'].includes(rame.id),
    )
  }
})
