import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Frustum, Group, OrthographicCamera } from 'three'
import { cranEchelle, maximumEchelle, minimumEchelle, pasEchelle, referenceDecor } from '../src/prototype/echelle.ts'
import { habitation } from '../src/prototype/alentours.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { amenager } from '../src/prototype/amenagement.ts'
import { emprises, libre } from '../src/prototype/implantation.ts'
import { exemple, monde, options, profil, surTrajet } from '../src/prototype/reseau.ts'
import { rames } from '../src/prototype/rames.ts'
import { troupeau } from '../src/prototype/troupeau.ts'
import { univers } from '../src/prototype/univers.ts'

test('le nouveau 100 % correspond au double des modèles, avec des crans de 5 points', () => {
  assert.equal(referenceDecor, 2)
  assert.equal(pasEchelle, 5)
  assert.equal(minimumEchelle, 40)
  assert.equal(maximumEchelle, 120)
  for (let cran = 40; cran <= 120; cran += 5) assert.equal(cranEchelle(cran), cran)
  assert.equal(cranEchelle(35), 40)
  assert.equal(cranEchelle(125), 120)
})

test('à 100 %, même tête levée, les vaches mesurent entre la moitié et les deux tiers du TGV M', () => {
  const motrice = rames.find((r) => r.id === 'tgv-m').modeles()[0]
  const toit = new Box3().setFromObject(motrice, true).max.y + profil.hauteur - profil.rainures.profondeur
  const animaux = troupeau(), champ = new Frustum()
  const bovins = amenager(exemple('lac'), [], 100, 'campagne', referenceDecor).pres
    .filter((p) => p.espece === 'vache' || p.espece === 'veau')
  animaux.groupe.scale.setScalar(referenceDecor)
  const hauteurs = new Map()
  assert.ok(bovins.some((p) => p.espece === 'veau'))
  for (const p of bovins) {
    animaux.placer([{ ...p, x: 0, z: 0 }])
    let hauteur = 0
    for (let t = 0; t <= 15; t += 0.5) {
      animaux.animer(t, champ)
      hauteur = Math.max(hauteur, new Box3().setFromObject(animaux.groupe, true).max.y)
    }
    hauteurs.set(p, hauteur)
    animaux.placer([])
  }
  for (const [p, h] of hauteurs) {
    if (p.espece === 'veau') {
      const adulte = hauteurs.get(p.mere)
      assert.ok(h > adulte / 2 && h < adulte * 0.8)
    } else assert.ok(h >= toit / 2 && h <= toit * 2 / 3, `vache : ${h} mm, TGV : ${toit} mm`)
  }
})

test('le réglage mémorisé conserve les proportions du premier essai au cran le plus proche', async (t) => {
  const cle = 'edikabe.my-little-track-builder.echelle-decor'
  const stockage = new Map()
  const avant = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  t.after(() => {
    if (avant) Object.defineProperty(globalThis, 'localStorage', avant)
    else delete globalThis.localStorage
  })
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (nom) => stockage.get(nom) ?? null,
    setItem: (nom, valeur) => stockage.set(nom, valeur),
    removeItem: (nom) => stockage.delete(nom),
  } })
  let lecture = 0
  async function relire() {
    return (await import(`../src/prototype/preferences.ts?lecture=${++lecture}`)).echelleDecor
  }
  assert.equal((await relire()).valeur, 100)
  for (const [ancien, actuel] of [[75, 40], [100, 50], [150, 75], [175, 90], [200, 100], [999, 100]]) {
    stockage.set(cle, String(ancien))
    assert.equal((await relire()).valeur, actuel)
  }
  const choix = await relire()
  choix.valeur += pasEchelle
  assert.equal((await relire()).valeur, 105)
  choix.valeur -= pasEchelle
  assert.ok(!stockage.has(cle))
  assert.equal((await relire()).valeur, 100)
})

test('la gare conserve son ancrage et le décor retrouve ses positions au retour à la taille d’origine', () => {
  const rails = exemple('lac')
  const avant = amenager(rails, [], 50, 'village')
  const grand = amenager(rails, [], 50, 'village', 1.5)
  assert.equal(grand.gare.x * 1.5, avant.gare.x)
  assert.equal(grand.gare.z * 1.5, avant.gare.z)
  assert.equal(grand.gare.rayon, avant.gare.rayon)
  assert.deepEqual(amenager(rails, [], 50, 'village', 1), avant)
})

test('les emprises réelles du décor, des rues et de l’aperçu restent hors des rails à toute échelle', () => {
  for (const nom of ['lac', 'village', 'huit', 'pont', 'boucle']) {
    const rails = exemple(nom)
    const apercu = [{ ...options('longue')[0], x: -380, y: 145 }]
    const trace = rails.concat(apercu)
    const voies = emprises(trace, false).map((p) => ({ ...p, rayon: profil.largeur / 2 }))
    const initial = structuredClone(trace)
    for (const u of univers) for (const e of [0.8, 1.5, 2, 2.4]) {
      const plan = amenager(rails, apercu, 100, u, e)
      for (const p of [plan.gare, plan.lac, ...plan.pres, ...plan.decors]) {
        if (p.modele === 'halte') {
          // Un quai longe la voie, son grand disque peut la recouvrir.
          for (let x = -38; x <= 38; x += 2) {
            const a = p.x + x * Math.cos(p.angle), b = p.z - x * Math.sin(p.angle)
            assert.ok(libre(voies, a * e, b * e, 20 * e), `${nom}, ${u} ×${e} : quai sur la voie`)
          }
        } else assert.ok(libre(voies, p.x * e, p.z * e, p.rayon * e), `${nom}, ${u} ×${e} : ${p.modele ?? 'repère'}`)
      }
      for (const { points, liaison, route, piste } of plan.rues) {
        if (liaison) continue
        const demiLargeur = route ? 12 : piste ? 6.5 : 5.5
        for (const p of points) assert.ok(libre(voies, p.x * e, p.z * e, demiLargeur * e),
          `${nom}, ${u} ×${e} : ${route ? 'rue' : piste ? 'piste' : 'allée'} sur la voie`)
      }
    }
    assert.deepEqual(trace, initial)
  }
})

test('les bâtiments restent desservis même lorsque leur façade donne sur un obstacle', () => {
  for (const [nom, e] of [
    ['pont', 0.85], ['pont', 1.5], ['village', 1.8], ['huit', 2], ['village', 2.4], ['huit', 2.4], ['boucle', 2.4],
  ]) {
    const { rues, decors } = amenager(exemple(nom), [], 50, 'ville', e)
    const batiments = decors.filter((d) => habitation(d.modele) || d.modele === 'halte')
    assert.equal(rues.filter((r) => !r.route && !r.piste).length, batiments.length + 1, `${nom} ×${e}`)
  }
})

test('la veille des véhicules animés tient compte de l’échelle de leur groupe', () => {
  const groupe = new Group()
  groupe.scale.setScalar(2)
  groupe.updateMatrixWorld()
  const trafic = mobilites(groupe)
  trafic.placer([{ route: true, points: [{ x: 0, z: 300 }, { x: 240, z: 300 }] }])
  const camera = new OrthographicCamera(-250, 250, 50, -50, 1, 2000)
  function visible(z) {
    camera.position.set(240, 1000, z)
    camera.lookAt(240, 0, z)
    camera.updateMatrixWorld()
    return trafic.animer(0, camera)
  }
  assert.equal(visible(300), false)
  assert.equal(visible(600), true)
})

test('les quais restent au bord du rail et les rues rejoignent le passage à niveau fixe', () => {
  const droite = options('longue')[0]
  const ligne = Array.from({ length: 20 }, (_, i) => ({ ...droite, x: i * 150 }))
  const village = exemple('village')
  const rail = village.find((r) => r.passage)
  const centre = monde(rail, surTrajet(rail.piece.trajets[0], 0.5))
  for (const e of [0.8, 1, 1.5, 1.7, 1.8, 2, 2.4]) {
    const quais = amenager(ligne, [], 50, 'village', e).decors.filter((d) => d.modele === 'halte')
    assert.ok(quais.length)
    for (const quai of quais) {
      const bord = (Math.abs(quai.z) - 20 * quai.taille) * e
      assert.ok(bord >= profil.largeur / 2 && bord < profil.largeur / 2 + 15)
    }
    const passage = amenager(village, [], 50, 'village', e).rues.find((r) => r.liaison === 'passage')
    assert.ok(passage, `raccord au passage à ×${e}`)
    const [a, b] = passage.points
    assert.ok(Math.abs((a.x + b.x) * e / 2 - centre.x) < 1e-6)
    assert.ok(Math.abs((a.z + b.z) * e / 2 + centre.y) < 1e-6)
  }
})
