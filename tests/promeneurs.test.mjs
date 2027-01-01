import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Frustum, Vector3 } from 'three'
import { rames } from '../src/prototype/rames.ts'
import { approche, rencontre } from '../src/prototype/rencontres.ts'
import { connexions, exemple, options } from '../src/prototype/reseau.ts'
import { parcours } from '../src/prototype/train.ts'
import { spectateurs } from '../src/prototype/spectateurs.ts'

const champ = new Frustum()
const wagon = (x, z) => ({ visible: true, position: { x, z } })
const bras = (o) => Math.abs(o.getObjectByName('coucou').rotation.z)
function orientation(personne) {
  const tete = personne.getObjectByName('visage')
  const v = tete.getWorldDirection(new Vector3())
  return Math.atan2(v.x, v.z)
}
function installer() {
  const foule = spectateurs()
  foule.placer({ gare: { x: 700, z: 0 }, decors: [], promeneurs: [{ x: 0, z: 0, angle: 0 }] })
  return { foule, promeneur: foule.groupe.children[2] }
}

function droite(x, z, vitesse, sens = 1, queue = 146) {
  return approche({
    recule: () => sens < 0, reculQueue: () => queue,
    devant: (d) => ({ x: x + d + (sens < 0 ? queue : 0), y: -z }),
  }, vitesse)
}

test('en ligne droite, visage et main sont tournés vers le TGV avant le passage du nez, dans les deux sens', () => {
  const { vitesse, reculs } = rames[0]
  for (const sens of [-1, 1]) {
    const { foule, promeneur } = installer()
    for (let i = 0; i <= 99; i++) {
      const x = sens * (1.5 * vitesse * (i / 60 - 2) - 46)
      const rame = reculs.map((r) => wagon(x - sens * r, 57))
      if (sens < 0) rame.reverse()
      foule.animer(i / 60, champ, rame, droite(x, 57, 1.5 * vitesse, sens))
      if (i === 99) {
        assert.ok(bras(promeneur) > 1.5, 'main déjà levée 350 ms avant le nez du train')
        assert.ok(Math.abs(orientation(promeneur) - Math.atan2(x, 57)) < Math.PI / 9)
      }
    }
  }
})

test('les passages successifs ne déclenchent pas une haie d’honneur à chaque tour', () => {
  const { foule, promeneur } = installer()
  const saluts = []
  for (let passage = 0; passage < 6; passage++) {
    let salue = false
    for (let i = 0; i < 360; i++) {
      const x = 165 * (i / 60 - 2)
      foule.animer(passage * 6 + i / 60, champ, [wagon(x, 57)], droite(x, 57, 165))
      if (bras(promeneur) > 1.5) salue = true
    }
    saluts.push(salue)
  }
  assert.ok(saluts.includes(true) && saluts.includes(false))
})

test('même sans train la casquette rouge alterne lecture et coups d’œil alentour', () => {
  const { foule, promeneur } = installer()
  const directions = []
  for (let i = 0; i < 90; i++) {
    foule.animer(i / 10, champ)
    directions.push(orientation(promeneur))
    assert.ok(bras(promeneur) < 1)
  }
  assert.ok(Math.max(...directions) - Math.min(...directions) > 0.4)
})

test('le tracé annonce le train avant sa sortie du virage ; le petit se tourne et sautille', () => {
  const rails = exemple('lac'), trajet = parcours(rails[0], connexions(rails), false)
  const foule = spectateurs()
  // Intérieur du virage, côté gauche du TGV. La rame arrive d’abord derrière son épaule.
  const angle = 47 * Math.PI / 180
  foule.placer({ gare: { x: -800, z: -800 }, decors: [], promeneurs: [
    { x: 600, z: 600, angle: 0 }, { x: 89.5, z: 20.5, angle },
  ] })
  foule.groupe.scale.setScalar(2)
  const petit = foule.groupe.children[3]
  const vitesse = rames[0].vitesse * 1.5
  let saut = 0, salut = 0
  for (let i = 0; i <= 81; i++) {
    const rame = trajet(vitesse / 60, rames[0].reculs).map((p) => wagon(p.x, -p.y))
    foule.animer(i / 60, champ, rame, approche(trajet, vitesse))
    if (bras(petit) > 1.5 && !salut) salut = i / 60
    saut = Math.max(saut, petit.position.y)
    if (i >= 59) {
      const p = rame[0].position
      const versTrain = Math.atan2(p.x - 179, p.z - 41)
      assert.ok(Math.abs(orientation(petit) - versTrain) < Math.PI / 9)
    }
  }
  assert.ok(saut > 1 && salut > 0 && salut < 0.95)
  foule.reposer()
  assert.equal(petit.position.y, 0)
  assert.ok(bras(petit) < 0.3)
})

test('pas de salut au démarrage devant le quai, sur la voie arrière, ni à une rame masquée', () => {
  for (const [debut, z, visible] of [[0, 57, true], [-310, -57, true], [-310, 57, false], [-310, 350, true]]) {
    const suivre = rencontre(2)
    for (let i = 0; i < 240; i++) {
      const x = debut + i * 3
      const rame = rames[0].reculs.map((r) => ({ ...wagon(x - r, z), visible }))
      const pose = suivre(i / 60, { x: 0, z: 0 }, 0, rame, droite(x, z, 180))
      assert.equal(pose.salut, 0)
      if (!visible || z !== 57) assert.equal(pose.regard, 0)
    }
  }
})

test('sur une voie trop courte, la prévision part de la dernière voiture présente et respecte le terminus', () => {
  const rail = { ...options('longue')[0], x: 0, y: 0, cap: 90 }
  const trajet = parcours(rail, connexions([rail]))
  const poses = trajet(0, rames[0].reculs)
  assert.ok(poses.length < 3)
  trajet.inverser()
  const voie = approche(trajet, 247.5)
  assert.ok(voie.points.every((p) => p.x >= 0 && p.x < poses.at(-1).x))
  assert.equal(voie.points.at(-1).x, 0)
  assert.deepEqual(trajet(0, rames[0].reculs), poses)
})

test('le quai salue une arrivée en bout de voie dans les deux sens, pas une simple fin de prévision', () => {
  const rail = { ...options('longue')[0], x: 0, y: 0, cap: 90 }
  for (const sens of [-1, 1]) {
    // Le quai est légèrement au-delà du terminus : la rame ne coupe jamais l’axe du regard.
    const x = sens < 0 ? -40 : rail.piece.trajets[0].longueur + 40
    function salut(z, terminus = true) {
      const trajet = parcours(rail, connexions([rail]))
      if (sens < 0) trajet.inverser()
      const suivre = rencontre(0)
      let maximum = 0
      for (let i = 0; i < 36; i++) {
        const [p] = trajet(40 / 60, [0])
        const voie = terminus ? approche(trajet, 40) : droite(p.x, 0, 40, sens, 0)
        const pose = suivre(i / 60, { x, z }, 0, [wagon(p.x, 0)], voie)
        maximum = Math.max(maximum, pose.salut)
      }
      return maximum
    }
    assert.ok(salut(-100) > 0.9)
    assert.equal(salut(-100, false), 0)
    assert.equal(salut(-200), 0)
    assert.equal(salut(100), 0)
  }
})

test('une rame très lente ne les fait pas saluer en boucle et le demi-tour immédiat ne relance pas le bras', () => {
  const suivre = rencontre(2)
  const ici = { x: 0, z: 0 }, vitesse = 37.5
  let salue = false
  for (let i = 0; i < 600; i++) {
    const t = i / 60, x = vitesse * (t - 4.5)
    const pose = suivre(t, ici, 0, rames[0].reculs.map((r) => wagon(x - r, 41)), droite(x, 41, vitesse))
    if (t <= 3 && pose.salut > 0.8) salue = true
    if (t > 6) assert.equal(pose.salut, 0)
  }
  assert.ok(salue)
  const retour = rencontre(2)
  for (let i = 0; i < 180; i++) {
    const t = i / 60, x = t > 1.7 ? 165 * (2.9 - t) : 165 * (t - 1.2)
    const pose = retour(t, ici, 0, t > 1 && t < 1.7 ? undefined : [wagon(x, 41)], droite(x, 41, 165, t > 1.7 ? -1 : 1))
    if (i === 40) assert.ok(pose.salut > 0.8)
    if (t > 1.7) assert.equal(pose.salut, 0)
  }
})

test('la main est levée pendant l’approche et le regard monte vers les vitres de chaque train', () => {
  for (const { vitesse, reculs } of rames) {
    for (const facteur of [0.5, 1, 1.5]) {
      for (const sens of [-1, 1]) {
        const v = vitesse * facteur, suivre = rencontre(2)
        const ici = { x: 0, y: 15, z: 0 }
        for (let i = 0; i <= 90; i++) {
          const x = sens * (v * (i / 60 - 1.5) - 46)
          const rame = reculs.map((r) => wagon(x - sens * r, 41))
          for (const { position } of rame) position.y = 9
          if (sens < 0) rame.reverse()
          const pose = suivre(i / 60, ici, 0, rame, droite(x, 41, v, sens, reculs.at(-1)))
          if (i >= 69) {
            assert.ok(pose.salut > 0.9)
            assert.ok(Math.abs(pose.angle - Math.atan2(x, 41)) < 0.1)
            assert.ok(pose.hauteur > 0.1 && pose.hauteur < 0.5)
          }
        }
      }
    }
  }
})

test('le train qui approche lentement de la grande gare attire le regard avant de susciter le salut', () => {
  const suivre = rencontre(0)
  const ici = { x: 0, z: 0 }
  let regards = 0, gestes = 0
  for (let i = 0; i <= 300; i++) {
    const x = -46 + 45 * (i / 60 - 5)
    const pose = suivre(i / 60, ici, 0, [wagon(x, 80)], droite(x, 80, 45))
    if (i < 225 && pose.regard > 0.9 && pose.salut === 0) regards++
    if (i >= 225 && pose.salut > 0.9) gestes++
  }
  assert.ok(regards > 20 && gestes > 20)
})

test('en marche arrière le point de départ est la dernière voiture et non la cabine', () => {
  const rails = exemple('lac'), trajet = parcours(rails[0], connexions(rails), false)
  const { reculs, vitesse } = rames[0]
  trajet(170, reculs)
  trajet.inverser()
  const position = trajet(0, reculs)
  const voie = approche(trajet, vitesse)
  const apres = trajet(46 + 1.1 * vitesse, reculs).at(-1)
  assert.ok(position.length === 3)
  assert.ok(Math.abs(voie.points.at(-1).x - apres.x) < 1e-6)
  assert.ok(Math.abs(voie.points.at(-1).z + apres.y) < 1e-6)
})

test('les figurines, leurs accessoires et les gestes restent dans les 13 mm réservés au bord de la voie', () => {
  const { foule } = installer()
  const promeneurs = [{ x: 0, z: 0, angle: 0 }, { x: 500, z: 0, angle: 0 }]
  foule.placer({ gare: { x: 1200, z: 0 }, decors: [], promeneurs })
  const point = new Vector3()
  for (const [i, personne] of foule.groupe.children.slice(2).entries()) {
    for (const sens of [-1, 1]) {
      foule.reposer()
      for (let j = 0; j < 66; j++) {
        const x = promeneurs[i].x + sens * (j * 16.5 - 470)
        foule.animer(j / 10, champ, [wagon(x, 41)], droite(x, 41, 165, sens))
        personne.updateWorldMatrix(true, true)
        personne.traverse((objet) => {
          if (!objet.isMesh) return
          const sommets = objet.geometry.attributes.position
          let maximum = 0, sol = Infinity
          for (let k = 0; k < sommets.count; k++) {
            point.fromBufferAttribute(sommets, k).applyMatrix4(objet.matrixWorld)
            maximum = Math.max(maximum, (point.x - promeneurs[i].x) ** 2 + point.z ** 2)
            sol = Math.min(sol, point.y)
          }
          assert.ok(maximum <= 13 ** 2 && sol >= -0.01)
        })
      }
    }
  }
})

test('la cadence d’affichage ne décide ni de la précocité ni du nombre de saluts', () => {
  function passages(hz) {
    const suivre = rencontre(2)
    const bilan = []
    for (let i = 0; i < 6; i++) {
      let debut, fin
      for (let j = 0; j < 5 * hz; j++) {
        const t = j / hz, x = 247.5 * (t - 2) - 46
        const pose = suivre(t + i * 5, { x: 0, z: 0 }, 0, [wagon(x, 57)], droite(x, 57, 247.5))
        if (pose.salut > 0.6) {
          debut ??= t
          fin = t
        }
      }
      bilan.push(debut ? [debut, fin] : [])
    }
    return bilan
  }
  const lent = passages(30), rapide = passages(120)
  for (const [i, geste] of lent.entries()) {
    assert.equal(geste.length, rapide[i].length)
    if (!geste.length) continue
    assert.ok(geste[0] < 1.65 && geste[1] > 2)
    for (const [j, t] of geste.entries()) assert.ok(Math.abs(t - rapide[i][j]) < 0.07)
  }
})
