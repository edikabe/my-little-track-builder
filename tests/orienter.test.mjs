import { test } from 'node:test'
import assert from 'node:assert/strict'
import { orientations } from '../src/prototype/orienter.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { bouts, connexions, exemple, options, pas, pieces, voieActive } from '../src/prototype/reseau.ts'

// Ne pas distinguer artificiellement A et B quand les deux embouts sont identiques.
function empreinte(rail) {
  const noeud = (mm) => {
    const n = Math.round(mm / pas)
    assert.ok(Math.abs(mm - n * pas) < 1e-7, `${rail.piece.id} hors trame : ${mm}`)
    return n
  }
  return bouts(rail)
    .map((b) => `${noeud(b.x)},${noeud(b.y)},${(b.cap + 720) % 360},${b.tenon}`)
    .sort().join(';')
}

test('isolée, chaque référence tourne sur la trame sans doublon ni substitution de pièce', () => {
  for (const piece of pieces) {
    const origine = Object.freeze({ piece, x: -100, y: 50, cap: piece.diagonale ? -45 : 360, miroir: piece.reversible })
    const vus = new Set([empreinte(origine)])
    const choix = orientations(origine, [])
    const nombre = piece.reversible ? 7 : piece.fermeture ? 1 : 3
    assert.equal(choix.length, nombre, piece.id)
    for (const { rail, perdus } of choix) {
      assert.equal(rail.piece, piece)
      assert.equal(perdus.length, 0)
      assert.ok(!rail.miroir || piece.reversible)
      const cle = empreinte(rail)
      assert.ok(!vus.has(cle), `${piece.id} en double`)
      vus.add(cle)
    }
  }
})

test('quatre quarts de tour retrouvent exactement la même place, même sur une longueur impaire', () => {
  for (const famille of ['courte', 'droite', 'longue', 'pont', 'croisement', 'y', 'trois']) {
    for (const origine of options(famille)) {
      let rail = origine
      for (let i = 0; i < 4; i++) {
        const [suivant] = orientations(rail, [])
        assert.equal(suivant.rail.cap, (rail.cap + 90) % 360)
        rail = suivant.rail
      }
      assert.equal(empreinte(rail), empreinte(origine))
    }
  }
})

test('le miroir du virage conserve en priorité le raccord, même du côté diagonal', () => {
  for (const virage of options('virage')) {
    const voisins = bouts(virage).map((b) => Object.freeze(options('droite', b)[0]))
    for (const voisin of voisins) {
      const [choix] = orientations(virage, [voisin])
      assert.notEqual(choix.rail.miroir, virage.miroir)
      assert.equal(choix.perdus.length, 0)
      assert.equal(connexions([choix.rail, voisin]).liens.size, 2)
    }
    const choix = orientations(virage, voisins)
    assert.equal(choix[0].perdus.length, 1)
    assert.equal(choix[1].perdus.length, 1)
    assert.notEqual(choix[0].perdus[0].rail, choix[1].perdus[0].rail)
  }
})

test('retourner un aiguillage garde le tronc, la ligne droite et le réglage de la branche', () => {
  const aiguille = Object.freeze({ ...options('deux')[0], voie: 1 })
  const voisins = bouts(aiguille).map((b) => Object.freeze(options('droite', b)[0]))
  for (const n of [2, 3]) {
    const [choix] = orientations(aiguille, voisins.slice(0, n))
    assert.equal(choix.rail.miroir, true)
    assert.equal(voieActive(choix.rail), voieActive(aiguille))
    assert.deepEqual(choix.perdus.map((b) => b.rail), voisins.slice(2, n))
  }
})

test('une nouvelle jonction ne masque pas un raccord perdu et un tenon incompatible bloque le demi-tour', () => {
  const [droite] = options('droite')
  const [avant] = options('droite', bouts(droite)[1])
  const quart = orientations(droite, [])[0].rail
  const [apres] = options('droite', bouts(quart)[1])
  const voisins = [avant, apres]
  const choix = orientations(droite, voisins)
  assert.equal(choix.length, 1)
  assert.equal(empreinte(choix[0].rail), empreinte(quart))
  assert.equal(connexions([droite, ...voisins]).liens.size, connexions([quart, ...voisins]).liens.size)
  assert.deepEqual(choix[0].perdus.map((b) => b.rail), [avant])
})

test('la route pivote avec le rail si elle a la place, jamais à travers les voisins du village', () => {
  const rails = exemple('village')
  const route = rails.find((r) => r.passage)
  const libres = orientations(route, [])
  assert.equal(libres.length, 3)
  assert.ok(libres.every((p) => p.rail.passage))
  const autres = rails.filter((r) => r !== route)
  assert.deepEqual(orientations(route, autres), [])
  assert.ok(orientations({ ...route, passage: undefined }, autres).length)
})

test('chaque aperçu des exemples est sans obstacle et les pertes sont classées par ordre croissant', () => {
  for (const modele of ['lac', 'huit', 'village', 'boucle', 'pont']) {
    const rails = exemple(modele)
    for (const origine of rails) {
      const autres = rails.filter((r) => r !== origine)
      const voisins = connexions(autres)
      let minimum = 0
      for (const { rail, perdus } of orientations(origine, autres, voisins)) {
        assert.equal(obstacle(rail, autres, voisins), '')
        assert.ok(perdus.length >= minimum)
        minimum = perdus.length
      }
    }
  }
})
