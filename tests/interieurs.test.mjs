import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { rames } from '../src/prototype/rames.ts'

const dossier = new URL('../src/prototype/interieurs/', import.meta.url)
const lire = (nom) => readFileSync(new URL(nom, dossier), 'utf8')
const planche = (rame) => lire(`cabines/${rame.id}.svg`)

test('la galerie et les illustrations des pupitres se correspondent une à une', () => {
  const fichiers = readdirSync(new URL('cabines/', dossier)).filter((nom) => nom.endsWith('.svg'))
  assert.deepEqual(fichiers.sort(), rames.map((rame) => `${rame.id}.svg`).sort())
  assert.equal(new Set(rames.map(planche)).size, rames.length)
})

test('chaque planche complète le pupitre commun sans masquer ni dédoubler ses instruments', () => {
  const base = lire('pupitre.svg')
  for (const rame of rames) {
    const svg = base + planche(rame)
    const classes = Array.from(svg.matchAll(/class="([^"]+)"/g), (m) => m[1]).join(' ').split(/\s+/)
    for (const instrument of ['rame', 'allure', 'aiguille', 'manette', 'sens', 'pause', 'phare', 'marche', 'arret']) {
      assert.equal(classes.filter((nom) => nom === instrument).length, 1, `${rame.id} : ${instrument}`)
    }
  }
})

test('les symboles, dégradés et textures de chaque décor sont locaux et résolus une seule fois', () => {
  const dessins = [...rames.map((rame) => lire('pupitre.svg') + planche(rame)), lire('souvenirs.svg'), lire('balade.svg'), lire('ville.svg')]
  for (const dessin of dessins) {
    const ids = Array.from(dessin.matchAll(/\bid="([^"]+)"/g), (m) => m[1])
    assert.equal(new Set(ids).size, ids.length)
    for (const [, lien] of dessin.matchAll(/(?:href="|url\()([^)"]+)/g)) {
      assert.ok(lien.startsWith('#') && ids.includes(lien.slice(1)), `Référence manquante : ${lien}`)
    }
  }
})
