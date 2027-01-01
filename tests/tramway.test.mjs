import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { signal } from '../src/prototype/avertisseur.ts'
import { fenetreDisponible } from '../src/prototype/camera-train.ts'
import { rames } from '../src/prototype/rames.ts'
import { bouts, connexions, exemple, options, rad } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'

const tram = rames.find((r) => r.id === 'tramway')

function placer(voitures, poses) {
  for (const [i, v] of voitures.entries()) {
    const p = poses[i]
    v.visible = !!p
    if (!p) continue
    v.position.set(p.x, p.z ?? 0, -p.y)
    v.rotation.set(0, Math.PI / 2 - p.cap * rad, p.pente ?? 0, 'YXZ')
  }
  tram.articuler(voitures)
}

test('la T1 accueille des passagers dès la première caisse et tient en entier sur 200 mm', () => {
  const voitures = tram.modeles()
  assert.equal(voitures.length, 3)
  assert.ok(tram.vitesse < rames.find((r) => r.id === 'voyageurs').vitesse)
  const rails = [options('droite')[0]]
  for (const nombre of [1, 2, 3]) {
    const rouler = parcours(rails[0], connexions(rails))
    const poses = rouler(0, tram.reculs)
    assert.equal(poses.length, nombre)
    assert.equal(fenetreDisponible(tram, rouler).voiture, nombre === 1 ? 0 : 1)
    placer(voitures, poses)
    let plis = 0
    for (const v of voitures) v.traverseVisible((o) => { if (o.name === 'soufflet') plis++ })
    assert.equal(plis, nombre - 1)
    rails.push(options('courte', bouts(rails.at(-1))[1])[0])
  }
})

for (const nombre of [tram.nombre, tram.maximum]) {
  test(`T1 à ${nombre} caisses : un seul pantographe et soufflets ancrés en courbe, en pente et à l’inversion`, () => {
    const rame = tram.former(nombre), voitures = rame.modeles()
    assert.equal(voitures.filter((v) => new Box3().setFromObject(v).max.y > 45).length, 1)
    verifierSoufflets(voitures, rame.reculs)
  })
}

function verifierSoufflets(voitures, reculs) {
  for (const modele of ['pont', 'boucle', 'arches', 'ruban']) {
    const rails = exemple(modele), rouler = parcours(rails[0], connexions(rails))
    for (let n = 0; n < 800; n++) {
      if (n === 400) rouler.inverser()
      placer(voitures, rouler(9, reculs))
      for (let i = 1; i < voitures.length; i++) {
        const plis = voitures[i].getObjectByName('soufflet')
        const debut = plis.localToWorld(new Vector3(-12, 0, 0))
        const fin = plis.localToWorld(new Vector3(12, 0, 0))
        assert.ok(debut.distanceTo(voitures[i].localToWorld(new Vector3(14, 21, 0))) < 1e-6)
        assert.ok(fin.distanceTo(voitures[i - 1].localToWorld(new Vector3(-14, 21, 0))) < 1e-6)
      }
    }
  }
}

test('la cloche donne deux coups par appui et cesse de boucler au relâchement', () => {
  assert.deepEqual(rames.map((r) => signal(r).nom), ['Klaxon', 'Sifflet', 'Klaxon', 'Klaxon', 'Cloche'])
  for (const sampleRate of [44100, 48000]) {
    const sortie = {}, canal = new Float32Array(sampleRate)
    const source = {
      connect: (cible) => assert.equal(cible, sortie),
      start: (debut) => assert.equal(debut, 0.3),
    }
    const audio = {
      sampleRate, destination: sortie, createBufferSource: () => source,
      createBuffer: () => ({ getChannelData: () => canal }),
    }
    const relacher = signal(tram).jouer(audio, tram, 0.3)
    assert.equal(source.loop, true)
    relacher()
    assert.equal(source.loop, false)
    const pic = (debut, fin) => Math.max(...canal.slice(debut * sampleRate, fin * sampleRate).map(Math.abs))
    assert.ok(pic(0, 0.05) > 0.08 && pic(0.21, 0.26) > 0.08)
    assert.ok(pic(0.16, 0.2) < 0.04 && pic(0.9, 1) < 0.001)
    assert.ok(canal.every((x) => Math.abs(x) < 0.25))
  }
})
