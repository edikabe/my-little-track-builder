import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { quartiers } from '../src/prototype/quartiers-3d.ts'
import { serie } from '../src/prototype/instances.ts'

test('la neige couvre les cultures et reliefs même instanciés après le changement de temps', () => {
  const quartier = quartiers()
  for (const [nom, modele] of Object.entries(quartier.modeles)) {
    const scene = new Group()
    const placer = serie(scene, modele)
    const { color, normal } = modele.children[0].geometry.attributes
    const ete = color.array.slice()
    quartier.eclairer(false, true)
    placer([{ x: 0, z: 0, angle: 0, taille: 1 }])
    const hiver = scene.children[0].geometry.attributes.color
    let couverts = 0
    for (let i = 0; i < normal.count; i++) {
      if (normal.getY(i) > 0.9 && hiver.getZ(i) > ete[3*i+2] + 0.1) couverts++
      if (normal.getY(i) <= 0) assert.equal(hiver.getZ(i), ete[3*i+2])
    }
    assert.ok(couverts > 0, nom)
    quartier.eclairer(true, false)
    assert.deepEqual(scene.children[0].geometry.attributes.color.array, ete)
  }
})

import { vegetation } from '../src/prototype/vegetation.ts'
import { motifs } from '../src/prototype/rives-3d.ts'
import { enneigement } from '../src/prototype/neige.ts'

test('neige sur chaque étage, buisson et fleur, sans blanchir les troncs ni l’eau', () => {
  const { modeles, etang, enneiger } = vegetation()
  const plantes = [...Object.values(modeles).flatMap(g => g.children.slice(g === modeles.fleurs ? 0 : 1)), etang.children[3]]
  const epargne = [modeles.sapin.children[0], ...etang.children.slice(0, 3)]
  const couleurs = () => epargne.map(m => m.material.color.getHex())
  const avant = couleurs()
  const ete = plantes.map(m => m.geometry.attributes.color.array.slice())
  enneiger(true)
  assert.deepEqual(couleurs(), avant)
  for (const [i, plante] of plantes.entries()) {
    const { color, normal } = plante.geometry.attributes
    assert.notDeepEqual(color.array, ete[i])
    for (let j = 0; j < normal.count; j++)
      if (normal.getY(j) <= 0) assert.equal(color.getX(j), ete[i][3*j])
  }
  enneiger(false)
  plantes.forEach((m, i) => assert.deepEqual(m.geometry.attributes.color.array, ete[i]))
})

test('roseaux et nénuphars retrouvent leurs couleurs après la fonte', () => {
  const { roseaux, nenuphars } = motifs()
  const couvrir = enneigement(roseaux, nenuphars)
  const couleurs = [roseaux, nenuphars].map(g => g.children[0].geometry.attributes.color)
  const ete = couleurs.map(c => c.array.slice())
  couvrir(true)
  couleurs.forEach((c, i) => assert.notDeepEqual(c.array, ete[i]))
  couvrir(false)
  couleurs.forEach((c, i) => assert.deepEqual(c.array, ete[i]))
})
