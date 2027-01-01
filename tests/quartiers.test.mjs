import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Scene, Vector3 } from 'three'
import { instances } from '../src/prototype/instances.ts'
import { quartiers } from '../src/prototype/quartiers-3d.ts'

import { architecture, emprise } from '../src/prototype/architecture.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { habitation } from '../src/prototype/alentours.ts'
import { univers } from '../src/prototype/univers.ts'
import { exemple } from '../src/prototype/reseau.ts'
import { formes } from '../src/atelier/plan.ts'
const batiments = {}
for (const u of univers)
  for (const m of ['tour', 'immeuble', 'pavillon'])
    for (let i = -6; i < 6; i++)
      for (let j = -4; j < 4; j++) {
        const a = architecture(i, j, u, m)
        batiments[a.forme] = a
      }
function catalogue() {
  const q = quartiers()
  for (const [nom, bati] of Object.entries(batiments)) {
    assert.equal(nom, bati.forme)
    q.modeles[nom] = q.construire(bati)
  }
  return q
}
const rayons = { champ: 100, champVert: 100, pic: 62, colline: 58 }

test('les bâtiments, les cultures et les reliefs reposent au sol et tiennent dans leur disque d’implantation', () => {
  const { modeles } = catalogue()
  assert.deepEqual(Object.keys(modeles).sort(), [...formes, ...Object.keys(rayons)].sort())
  const hauteurs = {}
  for (const [nom, modele] of Object.entries(modeles)) {
    assert.ok(modele.isGroup, nom)
    const { min, max } = new Box3().setFromObject(modele, true)
    assert.ok(Math.abs(min.y) < 1e-5 && max.y > 0, nom)
    hauteurs[nom] = max.y
    if (formes.includes(nom)) {
      const { demiLargeur, demiProfondeur } = emprise(batiments[nom])
      assert.ok(
        Math.max(-min.x, max.x) <= demiLargeur && Math.max(-min.z, max.z) <= demiProfondeur,
        nom,
      )
      rayons[nom] = Math.ceil(Math.hypot(demiLargeur, demiProfondeur))
    }
    if (nom === 'champ' || nom === 'champVert') {
      assert.deepEqual([min.x, max.x, min.z, max.z], [-88, 88, -46, 46])
      assert.equal(modele.children.length, 1, 'un seul maillage par culture, sillons et clôture compris')
    }
    // Les coins de la boîte englobante ne font pas partie des reliefs arrondis.
    const point = new Vector3()
    let rayon = 0
    modele.traverse((objet) => {
      if (!objet.isMesh) return
      const { position } = objet.geometry.attributes
      for (let i = 0; i < position.count; i++) {
        point.fromBufferAttribute(position, i).applyMatrix4(objet.matrixWorld)
        rayon = Math.max(rayon, Math.hypot(point.x, point.z))
      }
    })
    assert.ok(rayon <= rayons[nom], `${nom} : rayon ${rayon}`)
  }
  assert.ok(hauteurs.résidence > hauteurs.boutique)
  assert.ok(hauteurs.tour >= 110 && hauteurs.tour <= 145)
  assert.ok(Math.abs(hauteurs.pic - 105) < 5)
  assert.ok(Math.abs(hauteurs.colline - 36) < 5)
})

function vitresAllumees(groupe) {
  const vitres = []
  groupe.traverse((objet) => {
    assert.ok(!objet.isLight)
    if (objet.isMesh && objet.material.emissive.getHex() && objet.material.emissiveIntensity > 0) {
      vitres.push(objet.material)
    }
  })
  return vitres
}

test('seuls les bâtiments partagent les vitres qui s’allument la nuit, même après instanciation', () => {
  const { modeles, eclairer } = catalogue()
  const scene = new Scene()
  const afficher = instances(scene, modeles)
  afficher(
    Object.keys(modeles).map((modele, i) => ({ modele, x: i * 120, z: 0, angle: 0, taille: 1 })),
  )
  assert.equal(vitresAllumees(scene).length, 0)
  eclairer(true)
  for (const [nom, modele] of Object.entries(modeles)) {
    assert.equal(vitresAllumees(modele).length, formes.includes(nom) ? 1 : 0, nom)
  }
  const vitres = vitresAllumees(scene)
  assert.equal(vitres.length, formes.length)
  assert.equal(new Set(vitres).size, 1)
  eclairer(false)
  assert.equal(vitresAllumees(scene).length, 0)
})

test('les cinq univers partagent leurs variantes sans changer au retour, même sur les deux ancrages', () => {
  const rails = exemple('boucle')
  const q = quartiers(),
    scene = new Scene()
  let constructions = 0
  const afficher = instances(scene, {}, (a) => {
    constructions++
    return q.construire(a)
  })
  for (const u of univers) {
    const maisons = amenager(rails, [], 100, u).decors.filter((d) => habitation(d.modele))
    assert.ok(maisons.length >= 2)
    for (const d of maisons) {
      assert.ok(d.bati)
      const { min, max } = new Box3().setFromObject(q.construire(d.bati), true)
      assert.ok(
        Math.hypot(max.x, Math.max(-min.z, max.z)) * d.taille <= d.rayon,
        u + ' ' + d.bati.forme,
      )
    }
    afficher(maisons)
    const avant = constructions
    afficher([])
    assert.ok(scene.children.every((o) => !o.visible))
    afficher(maisons)
    assert.equal(constructions, avant)
  }
})
