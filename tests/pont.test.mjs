import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  accoles, bouts, connexions, direction, exemple, monde, oblique, options, pas, ponts, surTrajet,
} from '../src/prototype/reseau.ts'
import { candidats, orientations } from '../src/prototype/pose.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { parcours } from '../src/prototype/train.ts'
import { relier } from '../src/prototype/relier.ts'
import { restaurer, serialiser } from '../src/prototype/sauvegarde.ts'

function proche(n, attendu) {
  assert.ok(Math.abs(n - attendu) < 1e-7, `${n} ≠ ${attendu}`)
}
function droite(x, y, cap = 90) {
  const rail = options('droite').find((r) => r.piece.diagonale === oblique(cap))
  return { ...rail, x, y, cap }
}
const depart = droite(-100, 0)
const dessous = droite(200, -50, 45)
const arrivee = droite(500, 0)
function propositions(rails, i = 1) {
  const reseau = connexions(rails)
  return candidats('pont', rails, reseau, reseau.libres[i])
}

test('la trame règle chaque plat et l’ouverture sans changer les deux rampes du pont historique', () => {
  for (const piece of ponts) {
    const [t] = piece.trajets
    const historique = ponts.find((p) => p.id === (piece.diagonale ? 'PONT-D' : 'PONT-A')).trajets[0]
    const { platA, platB, ouverture, emprise, centre, reglage } = t.pont
    const trame = piece.diagonale ? pas * Math.SQRT2 : pas
    const a = reglage.a * trame, b = reglage.b * trame, arche = reglage.arche * trame
    proche(platA, 20 + a)
    proche(platB, 20 + b)
    proche(ouverture, 80 + arche)
    proche(emprise, historique.pont.emprise + a + arche + b)
    proche(t.longueur, historique.longueur + a + arche + b)
    proche(centre, historique.pont.centre + a + arche / 2)
    // Comparer depuis les deux faces, jusqu'au sommet, plutôt que seulement la pente maximale.
    for (let i = 0; i <= 50; i++) {
      const p = surTrajet(historique, i / 100)
      const s = i * historique.longueur / 100
      const avant = surTrajet(t, (a + s) / t.longueur)
      const apres = surTrajet(t, 1 - (b + s) / t.longueur)
      proche(avant.y, a + p.y)
      proche(apres.y, emprise - b - p.y)
      proche(avant.z, p.z)
      proche(apres.z, p.z)
      proche(avant.pente, p.pente)
      proche(apres.pente, -p.pente)
    }
  }
})

test('les 18 réglages gardent leurs 8 orientations au départ et une seule depuis chaque +', () => {
  const choix = propositions([])
  assert.equal(choix.length, 18 * 8)
  assert.equal(choix[0].rail.piece.id, 'PONT-A')
  for (const [i, p] of choix.entries()) {
    assert.equal(orientations(choix, i).length, 8)
    for (const port of bouts(p.rail)) {
      proche(port.x / pas, Math.round(port.x / pas))
      proche(port.y / pas, Math.round(port.y / pas))
    }
  }
  for (const rail of options('droite')) {
    for (const [i, port] of bouts(rail).entries()) {
      const liste = propositions([rail], i)
      assert.equal(liste.length, 18)
      assert.equal(liste[0].rail.piece.id, rail.piece.diagonale ? 'PONT-D' : 'PONT-A')
      for (const [j, p] of liste.entries()) {
        assert.equal(orientations(liste, j).length, 1)
        assert.ok(bouts(p.rail).some((b) => accoles(b, port)))
        assert.equal(p.erreur, '')
      }
    }
  }
})

test('à 45° les deux flancs et les bords de voie comptent, dans chaque orientation et ordre de pose', () => {
  const larges = propositions([]).filter(({ reglage: r }) => r.a === 1 && r.arche === 2 && r.b === 0)
  for (const { rail: haut } of larges) {
    const { centre } = haut.piece.trajets[0].pont
    function verifier(angle, decalage, permis, passage = false) {
      const cap = haut.cap + angle
      const d = direction(cap)
      const milieu = monde(haut, { x: 0, y: centre + decalage, cap: 0 })
      const demi = oblique(cap) ? pas * Math.SQRT2 : pas
      const bas = droite(milieu.x - d.x * demi, milieu.y - d.y * demi, cap)
      if (passage) bas.passage = true
      for (const [pose, candidat] of [[haut, bas], [bas, haut]]) {
        const erreur = obstacle(candidat, [pose], connexions([pose]))
        assert.equal(!erreur, permis, `${haut.piece.id} à ${angle}°, décalage ${decalage}`)
      }
    }
    const trame = haut.piece.diagonale ? pas * Math.SQRT2 : pas
    for (const angle of [-135, -45, 45, 135]) {
      verifier(angle, 0, true)
      verifier(angle, trame - 22, true)
      verifier(angle, trame - 21, false)
      verifier(angle, -trame, false)
      verifier(angle, 0, false, true)
    }
    verifier(90, trame, true)
    verifier(90, -trame, true)
    verifier(90, trame + 7, false)
    verifier(0, 0, false)
  }
})

test('le + adapte le pont à la voie existante et privilégie un raccord exact, sans toucher au circuit', () => {
  assert.equal(propositions(exemple('pont').slice(1))[0].rail.piece.id, 'PONT-A')
  assert.equal(propositions([depart, droite(250, -50, 0)])[0].rail.piece.id, 'PONT-A-O0-A1-B0')
  assert.equal(propositions([depart, dessous])[0].rail.piece.id, 'PONT-A-O2-A0-B0')
  assert.equal(propositions([depart, arrivee])[0].rail.piece.id, 'PONT-A-O0-A1-B1')
  const rails = [depart, droite(600, 0), dessous]
  const avant = structuredClone(rails)
  for (const i of [1, 2]) {
    const [choix] = propositions(rails, i)
    assert.equal(choix.erreur, '')
    assert.equal(choix.relie, true)
    assert.equal(choix.rail.piece.id, 'PONT-A-O2-A0-B2')
    assert.deepEqual(choix.reglage, i === 1 ? { a: 0, arche: 2, b: 2 } : { a: 2, arche: 2, b: 0 })
    assert.equal(connexions([...rails, choix.rail]).libres.length, 4)
  }
  assert.deepEqual(rails, avant)
  assert.ok(propositions([depart, droite(150, -50, 45)]).every((p) => p.erreur))
  assert.ok(propositions([depart, { ...dessous, passage: true }]).every((p) => p.erreur))
})

test('le pont diagonal ajuste aussi ses plats depuis le + et dégage une voie à 45°', () => {
  const rails = [droite(-100, -100, 45), droite(450, 450, 45), droite(150, 200)]
  for (const i of [1, 2]) {
    const [choix] = propositions(rails, i)
    assert.equal(choix.erreur, '')
    assert.equal(choix.relie, true)
    assert.equal(choix.rail.piece.id, 'PONT-D-O2-A0-B1')
    proche(choix.rail.piece.trajets[0].pont.emprise, 450 * Math.SQRT2)
  }
})

test('une fermeture asymétrique retournée utilise la même référence et le même stock depuis les deux +', async () => {
  for (const [suffixe, debut, fin] of [
    ['FF', depart, droite(550, 0, 270)],
    ['MM', droite(0, 0, 270), droite(450, 0)],
  ]) {
    const rails = [debut, fin, droite(250, -50, 0)]
    const reseau = connexions(rails)
    const ports = reseau.libres.filter((p) => Math.abs(p.x) < 1e-7 || Math.abs(p.x - 450) < 1e-7)
    const id = `PONT-A-O0-A0-B1-${suffixe}`
    const stock = new Map([[id, 1]])
    for (const [i, port] of ports.entries()) {
      const [choix] = candidats('pont', rails, reseau, port)
      assert.equal(choix.rail.piece.id, id)
      assert.equal(choix.reglage.a, 1 - i)
      assert.equal(choix.reglage.b, i)
      assert.equal(choix.erreur, '')
      const resultat = await relier(rails, reseau, port, ports[1 - i], stock)
      assert.deepEqual(resultat.ajouts.map((r) => r.piece.id), [id])
      assert.equal(stock.get(id), 1)
    }
  }
})

test('Relier peut proposer directement le grand pont au-dessus de plusieurs droites obliques', async () => {
  const courte = { ...dessous, piece: options('courte').find((r) => r.piece.diagonale).piece }
  const seconde = { ...courte, x: 250, y: 0 }
  const rails = [depart, arrivee, droite(100, -150, 45), courte, seconde, droite(300, 50, 45)]
  const reseau = connexions(rails)
  const { ajouts } = await relier(rails, reseau, reseau.libres[1], reseau.libres[2])
  assert.deepEqual(ajouts.map((r) => r.piece.id), ['PONT-A-O2-A0-B0'])
  const final = connexions([...rails, ...ajouts])
  assert.equal(final.libres.length, 4)
  const [sousLePont] = parcours(courte, final)(courte.piece.trajets[0].longueur / 2, [0])
  proche(sousLePont.x, 250)
  proche(sousLePont.z ?? 0, 0)
  const avancer = parcours(depart, final)
  const [sommet] = avancer(50 + ajouts[0].piece.trajets[0].longueur / 2, [0])
  proche(sommet.x, 250)
  proche(sommet.z, 72)
  const [fin] = avancer(ajouts[0].piece.trajets[0].longueur / 2 + 20, [0])
  proche(fin.x, 520)
  proche(fin.z ?? 0, 0)
})

test('une ancienne sauvegarde et l’historique des variantes retrouvent les références du catalogue', () => {
  const ancien = { id: 'PONT-D-MM', x: 0, y: 0, cap: 45, miroir: false }
  const texte = JSON.stringify({ version: 1, rails: [ancien], passe: [[]], futur: [[ancien]] })
  const reprise = restaurer(texte)
  const original = reprise.rails[0].piece
  assert.equal(original, ponts.find((p) => p.id === ancien.id))
  proche(original.trajets[0].pont.ouverture, 80)
  proche(original.trajets[0].pont.emprise, 300 * Math.SQRT2)
  const rails = [depart, arrivee, dessous]
  const [choix] = propositions(rails)
  const plateau = { rails: [...rails, choix.rail], passe: [reprise.rails, rails], futur: [[choix.rail]] }
  const copie = restaurer(serialiser(plateau))
  assert.deepEqual(copie, plateau)
  assert.equal(copie.rails.at(-1).piece, choix.rail.piece)
  assert.equal(copie.passe[0][0].piece, original)
  assert.equal(copie.futur[0][0].piece, choix.rail.piece)
  assert.throws(() => restaurer(serialiser(plateau).replace('PONT-A-O2-A0-B0', 'PONT-A-O2-A9-B0')))
})

test('Une courbe sous la voûte doit dégager les deux flancs du pont, dans les deux ordres de pose', () => {
  const classique = options('pont')[0]
  const large = { ...classique, piece: ponts.find((p) => p.id === 'PONT-A-O2-A0-B0') }
  const courbe = { ...options('virage')[0], cap: 0, x: 200, y: -50 }
  for (const [pont, bas, passe] of [
    [large, courbe, true],
    [classique, courbe, false],
    [large, { ...courbe, x: 150 }, false],
    [large, { ...courbe, x: 300 }, false],
    [large, { ...courbe, x: 300, miroir: true }, true],
  ]) {
    assert.equal(!obstacle(pont, [bas], connexions([bas])), passe)
    assert.equal(!obstacle(bas, [pont], connexions([pont])), passe)
  }
})
