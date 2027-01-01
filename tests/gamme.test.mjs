import { test } from 'node:test'
import { Vector3 } from 'three'
import { blocPont } from '../src/prototype/pont-3d.ts'
import { sousArche } from '../src/prototype/pont.ts'
import assert from 'node:assert/strict'
import {
  accoles,
  bouts,
  connexions,
  direction,
  exemple,
  familles,
  options,
  pas,
  pieces,
  profil,
  raccords,
  rad,
  surTrajet,
  voieActive,
} from '../src/prototype/reseau.ts'
import { obstacle, plan, traitsDeJonction } from '../src/prototype/rails.ts'
import { parcours } from '../src/prototype/train.ts'

function proche(valeur, cible, marge = 1e-7) {
  assert.ok(Math.abs(valeur - cible) < marge, `${valeur} ≠ ${cible}`)
}

// Couper le plan effectivement envoyé à l'extrusion, 0,1 mm en retrait de la face.
// Ne pas compter l'encoche centrale ni les voies voisines d'un aiguillage.
function bordsDesRainures(piece, port) {
  const d = direction(port.cap)
  const xs = []
  for (const contour of plan(piece).dessus.flat()) {
    const points = contour.map(([x, y]) => [
      (x - port.x) * d.y - (y - port.y) * d.x,
      (x - port.x) * d.x + (y - port.y) * d.y + 0.1,
    ])
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1],
        [x1, y1] = points[i]
      if (Math.sign(y0) === Math.sign(y1)) continue
      const x = x0 - (y0 * (x1 - x0)) / (y1 - y0)
      if (Math.abs(x) > 7 && Math.abs(x) < 19) xs.push(x)
    }
  }
  return xs.sort((a, b) => a - b)
}

test('la section commune donne deux rainures de 8 mm à 25 mm d’entraxe sur chaque face', () => {
  assert.deepEqual([profil.largeur, profil.hauteur, profil.rainures.profondeur], [40, 12, 3])
  assert.equal(new Set(pieces.map((p) => p.id)).size, pieces.length)
  for (const piece of pieces)
    for (const port of piece.ports) {
      const bords = bordsDesRainures(piece, port)
      assert.equal(bords.length, 4, `${piece.id} face ${port.nom}`)
      const [a, b, c, d] = bords
      proche((a + b) / 2, -12.5, 0.0001)
      proche((c + d) / 2, 12.5, 0.0001)
      proche(b - a, 8, 0.0001)
      proche(d - c, 8, 0.0001)
    }
})

test('les deux rainures restent espacées de 25 mm à l’intérieur des virages', () => {
  for (const piece of pieces.filter((p) => ['virage', 'grand', 'quart', 'epingle', 'chicane'].includes(p.famille))) {
    const [t] = piece.trajets
    const arc = t.longueur - t.avant - t.apres
    for (const f of [0.25, 0.5, 0.75]) {
      const pose = surTrajet(t, (t.avant + f * arc) / t.longueur)
      const bords = bordsDesRainures(piece, pose)
      assert.equal(bords.length, 4)
      const [a, b, c, d] = bords
      proche((a + b) / 2, -12.5, 0.01)
      proche((c + d) / 2, 12.5, 0.01)
    }
  }
})

test('un seul joint par raccord réel, sans traverser le tenon ni masquer les rainures', () => {
  assert.deepEqual(traitsDeJonction(connexions([options('droite')[0]])), [])
  for (const modele of ['lac', 'huit', 'boucle', 'pont']) {
    const reseau = connexions(exemple(modele))
    const traits = traitsDeJonction(reseau)
    const ports = [...reseau.liens.keys()].filter((p) => p.tenon)
    // Les deux moitiés de chaque joint suivent le relief du bois jusqu’au sol.
    let i = 0
    for (const p of ports) {
      const d = direction(p.cap)
      for (const signe of [-1, 1]) {
        let largeur = 0
        for (let segment = 0; segment < 6; segment++) {
          const [x, h, z, x2, h2, z2] = traits.slice(i, i + 6)
          i += 6
          for (const [a, b] of [
            [x, z],
            [x2, z2],
          ]) {
            proche((a - p.x) * d.x - (b + p.y) * d.y, 0)
            assert.ok(signe * ((a - p.x) * d.y + (b + p.y) * d.x) >= raccords.tenon.largeurCol / 2 - 1e-7)
          }
          const longueur = Math.hypot(x2 - x, z2 - z)
          if (h === profil.hauteur - profil.rainures.profondeur && h === h2)
            proche(longueur, profil.rainures.largeurOuverture)
          largeur += longueur
        }
        proche(largeur, (profil.largeur - raccords.tenon.largeurCol) / 2)
      }
    }
    assert.equal(i, traits.length)
  }
})

test('les trajectoires parcourent les tangentes et l’arc sans saut ni changement de vitesse', () => {
  for (const piece of pieces)
    for (const t of piece.trajets) {
      let p = surTrajet(t, 0)
      proche(p.x, t.de.x)
      proche(p.y, t.de.y)
      proche(Math.cos((p.cap - t.de.cap) * rad), -1)
      const n = Math.max(200, Math.ceil(2 * t.longueur))
      for (let i = 1; i <= n; i++) {
        const q = surTrajet(t, i / n)
        proche(Math.hypot(p.x - q.x, p.y - q.y, (p.z ?? 0) - (q.z ?? 0)), t.longueur / n, 0.000005)
        p = q
      }
      proche(p.x, t.vers.x)
      proche(p.y, t.vers.y)
      proche(Math.cos((p.cap - t.vers.cap) * rad), 1)
      proche(Math.cos((t.de.cap + 180 + t.angle - t.vers.cap) * rad), 1)
    }
})

test('toutes les poses proposées, même depuis une diagonale, restent sur les nœuds de 50 mm', () => {
  assert.equal(pas, 50)
  function verifier(rail) {
    for (const p of bouts(rail)) {
      proche(p.x / pas, Math.round(p.x / pas))
      proche(p.y / pas, Math.round(p.y / pas))
      proche(p.cap % 45, 0)
    }
  }
  for (const famille of familles)
    for (const rail of options(famille)) {
      verifier(rail)
      const reseau = connexions([rail])
      for (const cible of reseau.libres)
        for (const suite of familles) {
          const choix = options(suite, cible, reseau.libres)
          for (const r of choix) {
            verifier(r)
            assert.ok(bouts(r).some((p) => accoles(p, cible)))
          }
          assert.ok(
            choix.some((r) => !obstacle(r, [rail], reseau)),
            `${rail.piece.id} ${cible.nom} → ${suite}`,
          )
        }
    }
})

test('courtes, moyennes et longues : 1, 2 et 3 pas, y compris en diagonale', () => {
  for (const r of options('courte')) {
    const [a, b] = bouts(r)
    const pasLocal = r.piece.diagonale ? 50 * Math.SQRT2 : 50
    for (const [i, nom] of ['courte', 'droite', 'longue'].entries()) {
      const [suivant] = options(nom, b)
      proche(suivant.piece.trajets[0].longueur, (i + 1) * pasLocal)
      // Une autre pièce tournée de 180° présente le même embout en face.
      for (const cible of [a, b]) {
        const [normal] = options(nom, cible)
        const sortie = bouts(normal).find((p) => !accoles(p, cible))
        const oppose = { ...sortie, cap: sortie.cap + 180 }
        const [fermeture] = options(nom, cible, [cible, oppose])
        assert.ok(fermeture.piece.id.endsWith(cible.tenon ? '-FF' : '-MM'))
        assert.ok(bouts(fermeture).some((p) => accoles(p, oppose)))
        const decalage = { ...oppose, x: oppose.x + 0.01 }
        assert.ok(!bouts(fermeture).some((p) => accoles(p, decalage)))
      }
    }
  }
})

test('la grande boucle ferme les 33 jonctions des 31 rails sans modifier les exemplaires posés', () => {
  const rails = exemple('boucle')
  const cle = rails.pop()
  assert.equal(rails.length, 30)
  assert.equal(cle.piece.id, 'DRT-050-FF')
  const avant = connexions(rails)
  assert.equal(avant.libres.length, 2)
  const [a, b] = avant.libres
  proche(Math.hypot(a.x - b.x, a.y - b.y), 50)
  assert.ok(a.tenon && b.tenon)
  for (const cible of avant.libres) {
    const [ordinaire] = options('courte', cible)
    assert.equal(obstacle(ordinaire, rails, avant), 'Raccords incompatibles')
    const [r] = options('courte', cible, avant.libres)
    assert.equal(r.piece, cle.piece)
    assert.equal(obstacle(r, rails, avant), '')
    const ferme = connexions([...rails, r])
    assert.equal(ferme.libres.length, 0)
    assert.equal(ferme.liens.size, 66)
  }
})

test('les quatre circuits se montent sans collision, le lac se termine avec deux droites de 100 mm', () => {
  for (const [modele, n] of [
    ['lac', 10],
    ['huit', 17],
    ['boucle', 31],
    ['pont', 18],
  ]) {
    const posees = []
    const rails = exemple(modele)
    assert.equal(rails.length, n)
    for (const r of rails) {
      assert.equal(obstacle(r, posees, connexions(posees)), '', r.piece.id)
      posees.push(r)
    }
    if (modele === 'lac')
      for (let i = 0; i < 2; i++) {
        const reseau = connexions(posees)
        const [r] = options('droite', reseau.libres[0], reseau.libres)
        assert.equal(r.piece.id, 'DRT-100')
        assert.equal(obstacle(r, posees, reseau), '')
        posees.push(r)
      }
    assert.equal(connexions(posees).libres.length, 0)
  }
})

test('le huit passe deux fois au centre et revient au départ dans le même sens', () => {
  const rails = exemple('huit')
  const longueur = rails.flatMap((r) => r.piece.trajets).reduce((s, t) => s + t.longueur, 0)
  const avancer = parcours(rails[0], connexions(rails))
  const [origine] = avancer(0)
  const [milieu] = avancer(longueur / 2)
  proche(milieu.x, 0)
  proche(milieu.y, 0)
  proche(Math.cos((milieu.cap - origine.cap) * rad), 0)
  const [fin] = avancer(longueur / 2)
  proche(fin.x, origine.x)
  proche(fin.y, origine.y)
  proche(Math.cos((fin.cap - origine.cap) * rad), 1)
})

test('le train traverse la grande boucle puis continue dans le huit sans marche arrière', () => {
  const rails = exemple('boucle')
  const avancer = parcours(rails[0], connexions(rails))
  let avant = avancer(0)
  let surLeHaut = false
  for (let i = 0; i < 8000; i++) {
    const poses = avancer(1)
    for (const [j, p] of poses.entries()) {
      const a = p.cap * rad
      proche((p.x - avant[j].x) * Math.sin(a) + (p.y - avant[j].y) * Math.cos(a), 1, 0.0001)
    }
    surLeHaut ||= poses[0].y > 449
    avant = poses
  }
  assert.ok(surLeHaut)
})

test('chaque pièce retirée des circuits fermés peut être reposée depuis chaque côté', () => {
  for (const modele of ['huit', 'boucle', 'pont', 'arches', 'ruban']) {
    const rails = exemple(modele)
    for (const retire of rails) {
      const restants = rails.filter((r) => r !== retire)
      const reseau = connexions(restants)
      for (const cible of reseau.libres) {
        const choix = options(retire.piece.famille, cible, reseau.libres)
        const possible = choix.some(
          (r) =>
            r.piece === retire.piece &&
            !obstacle(r, restants, reseau) &&
            connexions([...restants, r]).libres.length === 0,
        )
        assert.ok(possible, `${modele} · ${retire.piece.id} depuis ${cible.rail.piece.id} / ${cible.nom}`)
      }
    }
  }
})

test('les six ponts historiques gardent leurs raccords plats, rampes symétriques et sommet à 72 mm', () => {
  const origine = pieces.filter((p) => /^PONT-[AD](-FF|-MM)?$/.test(p.id))
  assert.equal(origine.length, 6)
  for (const piece of origine) {
    const [t] = piece.trajets
    const pont = t.pont
    assert.ok(t.longueur > pont.emprise)
    proche(pont.emprise, piece.diagonale ? 300 * Math.SQRT2 : 400)
    proche(pont.ouverture, 80)
    proche(pont.centre, pont.emprise / 2)
    for (const distance of [0, 20]) {
      const p = surTrajet(t, distance / t.longueur)
      proche(p.z, 0)
      proche(p.pente, 0)
      proche(p.y, distance)
    }
    for (let i = 0; i <= 100; i++) {
      const p = surTrajet(t, i / 200),
        q = surTrajet(t, 1 - i / 200)
      proche(p.y + q.y, pont.emprise)
      proche(p.z, q.z)
      proche(p.pente, -q.pente)
      assert.ok(p.pente >= 0 && Math.tan(p.pente) < 0.54)
      if (p.y >= pont.rampe) {
        proche(p.z, 72)
        proche(p.pente, 0)
      }
    }
  }
})

test('toutes les variantes de pont sont un seul bloc fermé, raccords et voûte compris', () => {
  const ponts = pieces.filter((p) => p.trajets[0].pont)
  assert.equal(ponts.filter((p) => p.famille === 'pont').length, 84)
  assert.equal(ponts.length, 96)
  for (const piece of ponts) {
    const pont = piece.trajets[0].pont
    const geo = blocPont(pont, plan(piece).corps[0][0])
    const pos = geo.attributes.position
    // Une arête est parcourue une fois dans chaque sens, par deux triangles voisins.
    const aretes = new Map()
    const triangles = []
    for (let i = 0; i < pos.count; i += 3) {
      const points = [0, 1, 2].map((n) => new Vector3().fromBufferAttribute(pos, i + n))
      const noms = points.map((v) => v.toArray().join(','))
      const [a, b, c] = points
      assert.ok(b.sub(a).cross(c.sub(a)).length() > 1e-5, piece.id)
      const voisins = []
      for (let j = 0; j < 3; j++) {
        const x = noms[j],
          y = noms[(j + 1) % 3]
        assert.ok(!aretes.has(`${x}:${y}`), piece.id)
        aretes.set(`${x}:${y}`, triangles.length)
        voisins.push(`${y}:${x}`)
      }
      triangles.push(voisins)
    }
    const visites = new Set([0])
    for (const i of visites)
      for (const cle of triangles[i]) {
        assert.ok(aretes.has(cle), `${piece.id} : bord ouvert ${cle}`)
        visites.add(aretes.get(cle))
      }
    assert.equal(visites.size, triangles.length, piece.id)
  }
  // Même aux bords d'une voie centrée, le gabarit virtuel reste dégagé.
  proche(sousArche(0) - profil.hauteur, 60)
  assert.ok(sousArche(profil.largeur / 2) - profil.hauteur >= 55)
})

test('sous le pont : autoriser une droite perpendiculaire, pas les flancs pleins ou un second pont', () => {
  for (const pont of options('pont')) {
    const [a, b] = bouts(pont)
    const axe = direction(pont.cap)
    function centrer(famille, angle = 90, decalage = 0) {
      const r = options(famille).find((r) => (r.cap - pont.cap - angle) % 360 === 0)
      const [u, v] = bouts(r)
      return {
        ...r,
        x: (a.x + b.x - u.x - v.x) / 2 + axe.x * decalage,
        y: (a.y + b.y - u.y - v.y) / 2 + axe.y * decalage,
      }
    }
    function controle(rail, permis) {
      for (const [pose, candidat] of [
        [rail, pont],
        [pont, rail],
      ]) {
        const erreur = obstacle(candidat, [pose], connexions([pose]))
        assert.equal(!erreur, permis, `${rail.piece.id} sous ${pont.piece.id}`)
      }
    }
    for (const f of ['droite', 'courte', 'longue']) controle(centrer(f), true)
    controle(centrer('droite', 90, 50), false)
    controle(centrer('droite', 90, 200), false)
    controle(centrer('longue', 45), false)
    controle(centrer('croisement'), false)
    controle(centrer('pont'), false)
  }
})

test('le train et son wagon passent dessus puis dessous sans changer de voie ni sauter', () => {
  const rails = exemple('pont')
  const tour = rails.reduce((s, r) => s + r.piece.trajets[0].longueur, 0)
  const avancer = parcours(rails[0], connexions(rails))
  const [haut] = avancer(0)
  proche(haut.x, 0)
  proche(haut.y, 0)
  proche(haut.z, 72)
  const [bas] = avancer(tour / 2)
  proche(bas.x, 0)
  proche(bas.y, 0)
  proche(bas.z ?? 0, 0)
  proche(Math.cos((bas.cap - haut.cap) * rad), 0)
  const [fin] = avancer(tour / 2)
  proche(fin.z, haut.z)
  proche(fin.x, haut.x)
  for (const depart of [rails[0], rails[2]]) {
    const rouler = parcours(depart, connexions(rails))
    let avant = rouler(0),
      monte = false,
      descend = false
    for (let i = 0; i < tour; i++) {
      const apres = rouler(1)
      for (const [j, p] of apres.entries()) {
        const a = avant[j],
          dz = (p.z ?? 0) - (a.z ?? 0)
        proche(Math.hypot(p.x - a.x, p.y - a.y, dz), 1, 0.00001)
        proche((Math.sin(a.pente ?? 0) + Math.sin(p.pente ?? 0)) / 2, dz, 0.002)
        monte ||= dz > 0.25
        descend ||= dz < -0.25
      }
      avant = apres
    }
    assert.ok(monte && descend)
  }
})

test('chaque aiguillage oriente le train depuis le tronc, une branche rejoint toujours le tronc', () => {
  for (const famille of ['deux', 'trois', 'y', 'bretelle']) {
    for (const depart of options('droite')) {
      const cible = bouts(depart)[1]
      for (const initial of options(famille, cible).filter((r) => accoles(cible, bouts(r)[0]))) {
        for (const [voie, trajet] of initial.piece.trajets.entries()) {
          const aiguillage = { ...initial, voie }
          const sorties = bouts(aiguillage).slice(1)
          const rails = [depart, aiguillage, ...sorties.map((b) => options('droite', b)[0])]
          const reseau = connexions(rails)
          const avancer = parcours(depart, reseau)
          const [origine] = avancer(0)
          const restant = Math.hypot(origine.x - cible.x, origine.y - cible.y)
          const [position] = avancer(restant + trajet.longueur + 10)
          const sortie = sorties[voie]
          const d = direction(sortie.cap)
          proche(position.x, sortie.x + 10 * d.x)
          proche(position.y, sortie.y + 10 * d.y)
          for (const [i, b] of sorties.entries())
            assert.equal(voieActive(aiguillage, b.nom), initial.piece.trajets[i])
          assert.equal(voieActive(initial), initial.piece.trajets[0])
        }
      }
    }
  }
})
