import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Box3, Vector3 } from 'three'
import { habillage } from '../src/prototype/ouvrages-3d.ts'
import { relier } from '../src/prototype/relier.ts'
import { parcours } from '../src/prototype/train.ts'
import { rames } from '../src/prototype/rames.ts'
import {
  accoles, aventures, bouts, connexions, direction, exemple, oblique, options, pas, pieces, profil, rad, surTrajet, voieActive,
} from '../src/prototype/reseau.ts'
import { obstacle } from '../src/prototype/rails.ts'
import { candidats } from '../src/prototype/pose.ts'
import { restaurer, serialiser } from '../src/prototype/sauvegarde.ts'

const nouvelles = pieces.filter((p) => aventures.includes(p.famille))
const proche = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} ≠ ${b}`)
const enFace = (p) => ({ ...p, cap: p.cap + 180, tenon: !p.tenon })

// Recettes indépendantes du calcul des nouvelles courbes. Les signes indiquent
// le sens des 45° sur la face normale. Pour une jonction, vérifier chaque trajet.
function recette(piece, trajet) {
  switch (piece.famille) {
    case 'grand': return ['courte', 45, 'courte']
    case 'quart': return [45, 45]
    case 'epingle': return [45, 45, 45, 45]
    case 'bretelle':
      if (trajet.vers.nom === 'B') return ['droite', 'droite']
      // La déviation a les mêmes raccords que la chicane.
    case 'chicane': return piece.diagonale ? [45, 'droite', -45] : [45, -45]
    case 'tunnel':
    case 'losange': return ['droite', 'droite']
    case 'viaduc':
    case 'suspendu': return ['droite', 'pont', 'droite']
    default: throw new Error('Équivalence manquante : ' + piece.id)
  }
}

test('chaque trajet retrouve les raccords classiques : position, cap et embouts, même en miroir et en diagonale', () => {
  assert.equal(nouvelles.length, 45)
  for (const piece of nouvelles) {
    for (const miroir of piece.reversible ? [false, true] : [false]) {
      for (const quart of [0, 90, 180, 270]) {
        const rail = { piece, x: -250, y: 450, cap: quart + (piece.diagonale ? 45 : 0), miroir }
        const ports = bouts(rail)
        for (const trajet of piece.trajets) {
          const depart = enFace(ports.find((p) => p.nom === trajet.de.nom))
          const arrivee = enFace(ports.find((p) => p.nom === trajet.vers.nom))
          let libre = depart
          for (const etape of recette(piece, trajet)) {
            const angle = typeof etape === 'number' ? (miroir ? -etape : etape) : 0
            const choix = options(angle ? 'virage' : etape, libre, [arrivee])
            const suite = choix.flatMap(bouts).find((p) => (p.cap - libre.cap - angle) % 360 === 0)
            assert.ok(suite, piece.id)
            libre = suite
          }
          assert.ok(accoles(libre, arrivee), piece.id)
          // La pièce complète doit pouvoir reprendre la place depuis l'autre bout aussi.
          for (const cible of [depart, arrivee]) {
            const possibles = options(piece.famille, cible, ports.map(enFace))
            assert.ok(possibles.some((r) => r.piece === piece &&
              ports.every((p) => bouts(r).some((q) => accoles(q, enFace(p))))), piece.id)
          }
        }
      }
    }
  }
})

test('bretelle : sortie à deux pas parallèles, déviation individuelle et retour au tronc', () => {
  for (const r of options('bretelle')) {
    const [, b, d] = bouts(r)
    const longueur = pas * (oblique(r.cap) ? Math.SQRT2 : 1)
    proche(Math.hypot(d.x - b.x, d.y - b.y), 2 * longueur)
    assert.equal(b.cap, d.cap)
    assert.equal(voieActive(r).vers.nom, 'B')
    assert.equal(voieActive({ ...r, voie: 1 }).vers.nom, 'D')
    for (const port of [b, d]) assert.equal(voieActive(r, port.nom).de.nom, 'A')
    const s = r.piece.trajets[1]
    proche(surTrajet(s, 0.5).x, longueur)
    proche(surTrajet(s, 0.5).y, 2 * longueur)
    proche(Math.cos(surTrajet(s, 0.5).cap * rad), Math.SQRT1_2)
  }
})

test('le croisement en biais ne dévie pas, même en venant de la diagonale', () => {
  for (const r of options('losange')) {
    const [ab, gd] = r.piece.trajets
    for (const p of ['A', 'B']) assert.equal(voieActive(r, p), ab)
    for (const p of ['G', 'D']) assert.equal(voieActive(r, p), gd)
    const m = surTrajet(ab, 0.5), n = surTrajet(gd, 0.5)
    proche(m.x, n.x)
    proche(m.y, n.y)
    proche(Math.cos((m.cap - n.cap) * rad), Math.SQRT1_2)
  }
})

test('trois arches laissent passer trois voies, pas les piles ; le pont suspendu libère toute la portée', () => {
  for (const famille of ['viaduc', 'suspendu']) {
    for (const { rail: haut, reglage } of candidats(famille, [], connexions([]))) {
      assert.equal(reglage, undefined)
      const [t] = haut.piece.trajets
      const d = direction(haut.cap)
      const pasLocal = oblique(haut.cap) ? pas * Math.SQRT2 : pas
      proche(t.pont.emprise, (oblique(haut.cap) ? 10 : 12) * pasLocal)
      function croiser(decalage, angle) {
        const cap = haut.cap + angle, axe = direction(cap)
        const r = options('droite').find((r) => r.piece.diagonale === oblique(cap))
        const s = t.pont.emprise / 2 + decalage * pasLocal
        const l = r.piece.trajets[0].longueur / 2
        return { ...r, cap, x: d.x * s - axe.x * l, y: d.y * s - axe.y * l }
      }
      for (const i of [-3, -2, -1, 0, 1, 2, 3]) {
        const bas = croiser(i, 90)
        const permis = Math.abs(i) <= 2 && (famille === 'suspendu' || i % 2 === 0)
        assert.equal(!obstacle(bas, [haut], connexions([haut])), permis)
        assert.equal(!obstacle(haut, [bas], connexions([bas])), permis)
      }
      assert.equal(!obstacle(croiser(0, 45), [haut], connexions([haut])), famille === 'suspendu')
      const voies = [-2, 0, 2].map((i) => croiser(i, 90))
      assert.equal(obstacle(haut, voies, connexions(voies)), '')
    }
  }
})

test('le tunnel ferme le lac en une pièce et réserve la place réelle de ses murs', () => {
  const lac = exemple('lac')
  const reseau = connexions(lac)
  for (const bout of reseau.libres) {
    const [choix] = candidats('tunnel', lac, reseau, bout)
    assert.equal(choix.erreur, '')
    assert.ok(choix.relie)
    assert.equal(connexions([...lac, choix.rail]).libres.length, 0)
  }
  const [tunnel] = options('tunnel')
  const [droite] = options('droite')
  const pres = { ...droite, x: 50, y: 50 }, loin = { ...pres, y: 100 }
  assert.ok(obstacle(tunnel, [pres], connexions([pres])))
  assert.ok(obstacle(pres, [tunnel], connexions([tunnel])))
  assert.equal(obstacle(tunnel, [loin], connexions([loin])), '')
})

test('les nouvelles références, leurs réglages et leurs miroirs survivent dans l’historique v2', () => {
  const rails = nouvelles.map((piece) => ({
    piece, x: 0, y: 0, cap: piece.diagonale ? 45 : 0, miroir: piece.reversible,
    ...(piece.famille === 'bretelle' ? { voie: 1 } : {}),
  }))
  const plateau = { rails, passe: [rails.slice(0, 2)], futur: [rails.slice(2)] }
  const copie = restaurer(serialiser(plateau))
  assert.deepEqual(copie, plateau)
  for (const [i, rail] of copie.rails.entries()) assert.equal(rail.piece, rails[i].piece)
})

test('les habillages tiennent dans l’emprise réservée et dégagent les deux gabarits', () => {
  const voie = profil.largeur / 2
  for (const piece of nouvelles.filter((p) => p.abords && !p.fermeture)) {
    const { demiLargeur, retrait } = piece.abords
    const [t] = piece.trajets
    const decor = habillage(piece)
    const { min, max } = new Box3().setFromObject(decor)
    assert.ok(min.x >= -demiLargeur && max.x <= demiLargeur, piece.id)
    assert.ok(-max.z >= retrait && -min.z <= t.vers.y - retrait + 1e-5, piece.id)
    const positions = decor.children[0].geometry.attributes.position
    const p = new Vector3()
    for (let i = 0; i < positions.count; i++) {
      p.fromBufferAttribute(positions, i)
      if (piece.famille === 'tunnel') {
        assert.ok(Math.abs(p.x) >= voie || p.y > profil.hauteur + 55)
      } else if (piece.famille === 'viaduc') {
        const d = Math.min(...t.pont.centres.map((centre) => Math.abs(-p.z - centre)))
        assert.ok(d >= voie || p.y > profil.hauteur + 55)
      } else {
        const h = profil.hauteur + t.pont.hauteur
        assert.ok(p.y > profil.hauteur + 55)
        assert.ok(Math.abs(p.x) >= voie || p.y < h - profil.rainures.profondeur || p.y > h + 55)
      }
    }
  }
})

test('les exemples se montent sans collision et le ruban traverse bien les deux axes en un tour', () => {
  for (const [modele, nombre] of [['arches', 24], ['ruban', 17]]) {
    const rails = exemple(modele)
    assert.equal(rails.length, nombre)
    assert.equal(connexions(rails).libres.length, 0)
    const assemble = []
    for (const rail of rails) {
      assert.equal(obstacle(rail, assemble, connexions(assemble)), '', rail.piece.id)
      assemble.push(rail)
    }
  }
  const ruban = exemple('ruban')
  const tour = ruban.flatMap((r) => r.piece.trajets).reduce((s, t) => s + t.longueur, 0)
  const avancer = parcours(ruban[0], connexions(ruban))
  const [debut] = avancer(0)
  const [fin] = avancer(tour)
  proche(debut.x, fin.x)
  proche(debut.y, fin.y)
  proche(Math.cos((debut.cap - fin.cap) * rad), 1)
  const directions = new Set()
  for (let i = 0; i < tour; i++) {
    const [p] = avancer(1)
    if (Math.hypot(p.x, p.y) < 1) directions.add(oblique(p.cap))
  }
  assert.equal(directions.size, 2)
})

test('toutes les rames roulent sans saut dans les deux sens et empruntent chaque arche sur demande', () => {
  for (const [premiere, seconde, x] of [[0, 0, 0], [1, 0, -100], [0, 1, 100], [1, 1, -100]]) {
    const rails = exemple('arches')
    const aiguilles = rails.filter((r) => r.piece.famille === 'bretelle' && r.y < 0)
    aiguilles[0].voie = premiere
    aiguilles[1].voie = seconde
    for (const { reculs } of rames) {
      const avancer = parcours(rails[0], connexions(rails))
      const debut = avancer(0, reculs)
      let avant = debut
      for (const inverse of [false, true]) {
        if (inverse) avancer.inverser()
        let dessous = false
        for (let i = 0; i < 5000; i++) {
          const apres = avancer(1, reculs)
          assert.equal(apres.length, reculs.length)
          for (const [j, p] of apres.entries()) {
            const q = avant[j]
            const distance = Math.hypot(p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0))
            assert.ok(Math.abs(distance - 1) < 1e-5)
            if (Math.abs(p.y) < 0.5 && Math.abs(p.x) < 120 && !p.z) {
              proche(p.x, x)
              dessous = true
            }
          }
          avant = apres
        }
        assert.ok(dessous)
        assert.equal(avancer.recule(), inverse)
      }
      for (const [i, p] of avant.entries()) {
        proche(p.x, debut[i].x)
        proche(p.y, debut[i].y)
        proche(p.z, debut[i].z)
      }
    }
  }
})

test('les deux nouveaux ponts s’échangent dans les exemples sans déplacer les voisins', () => {
  for (const [modele, famille] of [['arches', 'suspendu'], ['ruban', 'viaduc']]) {
    const reste = exemple(modele).filter((r) => !r.piece.trajets[0].pont)
    const reseau = connexions(reste)
    assert.equal(reseau.libres.length, 2)
    for (const bout of reseau.libres) {
      const [choix] = candidats(famille, reste, reseau, bout)
      assert.ok(choix.relie)
      assert.equal(choix.erreur, '')
      assert.equal(connexions([...reste, choix.rail]).libres.length, 0)
    }
  }
})

test('Relier retrouve les courbes et Ma boîte peut fournir chaque nouvelle pièce à deux bouts', async () => {
  for (const piece of nouvelles.filter((p) => p.ports.length === 2)) {
    const origine = { piece, x: 0, y: 0, cap: piece.diagonale ? 45 : 0, miroir: piece.reversible }
    const rails = bouts(origine).map((b) => options('droite', b)[0])
    const reseau = connexions(rails)
    const [a, b] = reseau.libres.filter((p) => bouts(origine).some((q) => accoles(p, q)))
    for (const [de, vers] of [[a, b], [b, a]]) {
      const resultat = await relier(rails, reseau, de, vers, new Map([[piece.id, 1]]))
      assert.deepEqual(resultat.ajouts.map((r) => r.piece.id), [piece.id], piece.id)
      if (piece.reversible) {
        const libre = await relier(rails, reseau, de, vers)
        assert.deepEqual(libre.ajouts.map((r) => r.piece.id), [piece.id], piece.id)
      }
    }
  }
})
