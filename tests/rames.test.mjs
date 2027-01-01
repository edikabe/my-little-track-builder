import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3 } from 'three'
import { rames } from '../src/prototype/rames.ts'
import { sousArche } from '../src/prototype/pont.ts'
import { connexions, exemple, options, bouts, profil } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'

test('la galerie propose cinq rames dont le TGV M à trois véhicules, toutes dans le gabarit du pont', () => {
  assert.equal(rames.length, 5)
  assert.equal(new Set(rames.map((r) => r.id)).size, rames.length)
  assert.equal(rames[0].id, 'tgv-m')
  assert.equal(rames[0].reculs.length, 3)
  for (const rame of rames) {
    const modeles = rame.modeles()
    assert.equal(modeles.length, rame.reculs.length)
    assert.equal(rame.reculs[0], 0)
    assert.ok(rame.vitesse > 0)
    for (const [i, m] of modeles.entries()) {
      if (i) assert.ok(rame.reculs[i] > rame.reculs[i - 1])
      const { min, max } = new Box3().setFromObject(m)
      assert.ok(Math.abs(min.y) < 0.00001)
      const demiLargeur = Math.max(Math.abs(min.z), Math.abs(max.z))
      assert.ok(demiLargeur < profil.largeur / 2)
      assert.ok(max.y + profil.hauteur - profil.rainures.profondeur < sousArche(demiLargeur))
    }
  }
})

test('le TGV M garde ses trois véhicules sur le même trajet au passage du pont, du huit et des aiguillages', () => {
  const { reculs } = rames[0]
  for (const modele of ['pont', 'huit', 'boucle']) {
    const rails = exemple(modele)
    const avancer = parcours(rails[0], connexions(rails))
    const trace = []
    for (let i = 0; i < 6000; i++) {
      const poses = avancer(1, reculs)
      assert.equal(poses.length, 3)
      trace.push(poses[0])
      for (const j of [1, 2]) {
        if (i < reculs[j]) continue
        const p = poses[j],
          q = trace[i - reculs[j]]
        assert.ok(Math.hypot(p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0)) < 0.00001)
      }
    }
  }
})

test('changer de rame en marche conserve la tête du convoi et le sens de circulation', () => {
  const rails = exemple('huit'),
    reseau = connexions(rails)
  const rouler = parcours(rails[1], reseau),
    temoin = parcours(rails[1], reseau)
  for (const rame of [...rames, rames[0]]) {
    assert.deepEqual(rouler(450, rame.reculs)[0], temoin(450)[0])
    assert.deepEqual(rouler(0, rame.reculs)[0], temoin(0)[0])
  }
})

test('sur une ligne de 100, 200 puis 300 mm, le TGV M affiche une, deux puis trois caisses', () => {
  const rails = [options('droite')[0]]
  for (const n of [1, 2, 3]) {
    const avancer = parcours(rails[0], connexions(rails))
    for (let d = 0; d < 600; d++) {
      const poses = avancer(1, rames[0].reculs)
      assert.equal(poses.length, n)
      assert.ok(poses.every((p) => p.x >= 0 && p.x <= 100 * n))
    }
    rails.push(options('droite', bouts(rails.at(-1))[1])[0])
  }
})

test('inverser sans saut retrace chaque wagon, même après plusieurs tours et un aiguillage', () => {
  for (const modele of ['pont', 'huit', 'boucle']) {
    const rails = exemple(modele)
    const rouler = parcours(rails[0], connexions(rails))
    const pas = () => rouler(10, rames[0].reculs)
    const trace = Array.from({ length: 800 }, pas)
    rouler.inverser()
    assert.ok(rouler.recule())
    assert.deepEqual(rouler(0, rames[0].reculs), trace.pop())
    for (const attendu of trace.reverse()) {
      for (const [i, p] of pas().entries()) {
        const q = attendu[i]
        assert.ok(Math.hypot(p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0)) < 1e-6)
      }
    }
  }
})

test('reculer plusieurs tours sur le huit puis revenir au départ', () => {
  const rails = exemple('huit')
  const rouler = parcours(rails[0], connexions(rails))
  const tour = rails.flatMap((r) => r.piece.trajets).reduce((s, t) => s + t.longueur, 0)
  const depart = rouler(0)
  rouler.inverser()
  for (const [i, p] of rouler(4 * tour).entries()) {
    assert.ok(Math.hypot(p.x - depart[i].x, p.y - depart[i].y) < 1e-6)
  }
  assert.ok(rouler.recule())
})

test('en marche arrière le train repart vers l’avant au bout de la voie', () => {
  const rails = [options('droite')[0]]
  const rouler = parcours(rails[0], connexions(rails))
  rouler.inverser()
  const [bout] = rouler(50)
  assert.equal(rouler.recule(), false)
  assert.notDeepEqual(rouler(1)[0], bout)
})
