import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Color, Group, OrthographicCamera, Ray, Scene, Vector3 } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { habitation } from '../src/prototype/alentours.ts'
import { foyers, nouvelles, viserFoyer } from '../src/prototype/foyers.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { passants } from '../src/prototype/passants-3d.ts'
import { medaillon } from '../src/prototype/portrait.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { univers } from '../src/prototype/univers.ts'
import { logement, portrait, voisin } from '../src/prototype/voisins.ts'

const rails = exemple('boucle')
const plan = (densite, u = 'montagne', echelle = 2, apercu = []) => amenager(rails, apercu, densite, u, echelle)
const camera = new OrthographicCamera()
function installer(trafic, p) {
  trafic.placer(p.rues, undefined, p)
  return foyers(p.decors, trafic.cibles())
}

test('la population précède le trafic : une identité par logement, aucune dans une halte ou un arbre', () => {
  const trafic = mobilites(new Scene())
  for (const u of univers) {
    const p = plan(100, u), voisins = installer(trafic, p)
    assert.equal(voisins.length, p.decors.filter((d) => habitation(d.modele)).length)
    assert.equal(new Set(voisins.map((f) => f.personne.id)).size, voisins.length)
    assert.ok(voisins.length > trafic.cibles().length)
    for (const { objet } of trafic.cibles()) {
      const foyer = voisins.find((f) => f.mobile === objet)
      assert.ok(foyer)
      for (const [k, valeur] of Object.entries(foyer.personne)) assert.equal(objet.userData[k], valeur)
    }
    for (const f of voisins.filter((f) => !f.mobile)) assert.equal(nouvelles(f).activite, 'À la maison')
    assert.equal(installer(trafic, plan(0, u)).length, 0)
  }
})

test('ni la densité, ni le véhicule, ni le déplacement du seuil ne rebaptisent les voisins', () => {
  const trafic = mobilites(new Scene()), identites = new Map(), vehicules = new Map()
  let changement = false
  for (let d = 50; d <= 100; d += 5) {
    for (const f of installer(trafic, plan(d))) {
      if (identites.has(f.logement)) assert.deepEqual(f.personne, identites.get(f.logement))
      identites.set(f.logement, f.personne)
      if (!f.mobile) continue
      if (vehicules.has(f.logement)) changement ||= vehicules.get(f.logement) !== f.mobile.name
      vehicules.set(f.logement, f.mobile.name)
      assert.equal(f.mobile.userData.prenom, f.personne.prenom)
    }
  }
  assert.ok(changement, 'au moins un changement de moyen de transport')
  const ancrage = logement('montagne', 'ancrage', 0)
  const fixe = (e) => installer(trafic, plan(100, 'montagne', e)).find((f) => f.logement === ancrage)
  const avant = fixe(1), apres = fixe(2)
  assert.notDeepEqual(avant.centre, apres.centre)
  assert.deepEqual(avant.personne, apres.personne)
  assert.notEqual(ancrage, logement('montagne', 'parcelle', 0, 0))
  assert.notEqual(ancrage, logement('ville', 'ancrage', 0))
})

test('un aperçu et un détour par un autre univers ne changent ni les visages ni les sorties au retour', () => {
  const trafic = mobilites(new Scene())
  function relever(p) {
    const liste = installer(trafic, p)
    trafic.animer(82, camera)
    return liste.map((f) => [f.personne, nouvelles(f), f.mobile?.position.toArray()])
  }
  const avant = relever(plan(100))
  relever(plan(100, 'montagne', 2, [{ ...options('longue')[0], x: -380, y: 145 }]))
  relever(plan(100, 'ville'))
  assert.deepEqual(relever(plan(100)), avant)
  assert.deepEqual(relever(structuredClone(plan(100))), avant)
})

test('la fiche du domicile suit la personne en route, au travail puis à la maison', () => {
  const trafic = mobilites(new Scene()), liste = installer(trafic, plan(100))
  const f = liste.find((f) => f.mobile?.name === 'voiture')
  const messages = new Set()
  for (let i = 0; i < 1800; i++) {
    trafic.animer(i / 10, camera)
    const { titre, activite } = nouvelles(f)
    assert.equal(titre, `Chez ${f.personne.prenom}`)
    assert.ok(activite)
    messages.add(activite)
    if (activite === 'À la maison') assert.equal(f.mobile.userData.chezSoi, true)
  }
  assert.ok(messages.has('À la maison') && messages.has('Travaille à l’atelier'))
  assert.ok(messages.has('En route · Atelier') && messages.has('Arrive à la maison'))
})

test('deux homonymes ne partagent pas leur fiche et la sélection retient le premier toit sous le doigt', () => {
  const noms = new Map()
  let a, b
  for (let i = 0; i <= 64; i++) {
    const cle = logement('ville', 'parcelle', i, 0), { prenom } = voisin(cle)
    if (noms.has(prenom)) { a = noms.get(prenom); b = cle; break }
    noms.set(prenom, cle)
  }
  assert.notEqual(a, b)
  const maison = { modele: 'tour', taille: 1, x: 20 }
  const objet = new Group()
  objet.userData = { logement: b, situation: 'À la boulangerie' }
  const liste = foyers([{ ...maison, logement: a, z: 0 }, { ...maison, logement: b, z: 80 }], [{ objet }])
  assert.equal(nouvelles(liste[0]).titre, nouvelles(liste[1]).titre)
  assert.equal(nouvelles(liste[0]).activite, 'À la maison')
  assert.equal(nouvelles(liste[1]).activite, 'À la boulangerie')
  const groupe = new Group()
  groupe.scale.setScalar(2)
  groupe.updateMatrixWorld()
  const rayon = new Ray(new Vector3(40, 100, 400), new Vector3(0, 0, -1))
  assert.equal(viserFoyer(rayon, groupe, liste), liste[1])
  rayon.origin.x = 200
  assert.equal(viserFoyer(rayon, groupe, liste), undefined)
})

test('portraits distincts et mêmes couleurs à pied, à vélo et à trottinette, sans cloner les maillages', () => {
  const modeles = passants(), dessins = new Set()
  for (let i = 0; i < 24; i++) {
    const p = portrait(i), dessin = decodeURIComponent(medaillon(i))
    dessins.add(dessin)
    const marcheur = modeles.marcher(i)
    assert.equal(marcheur.children[0].geometry, modeles.marcher(i).children[0].geometry)
    for (const objet of [marcheur, ...[0, 1].map((k) => modeles.creer(false, k, i).getObjectByName('pilote'))]) {
      const { color } = objet.children[0].geometry.attributes
      const couleurs = new Set(), c = new Color()
      for (let k = 0; k < color.count; k++) couleurs.add(c.fromBufferAttribute(color, k).getHex())
      for (const teinte of [p.peau, p.cheveux, p.veste, p.casque]) {
        assert.ok(couleurs.has(teinte))
        assert.ok(dessin.includes(`#${teinte.toString(16).padStart(6, '0')}`))
      }
      assert.ok(new Box3().setFromObject(objet, true).max.y < 17)
    }
  }
  assert.equal(dessins.size, 24)
})

test('une longère tournée et une tour haute gardent leur propre volume de sélection', () => {
  const maison = { taille: 1, x: 0, z: 0, angle: Math.PI / 2, logement: 'longère',
    bati: { l: 68, p: 28, n: 1, pignon: 12 } }
  const liste = foyers([maison, { ...maison, logement: 'tour', x: 100, bati: { l: 40, p: 36, n: 6, pignon: 0 } }], [])
  const groupe = new Group()
  const viser = (x, y, z) => viserFoyer(new Ray(new Vector3(x, y, z), new Vector3(0, -1, 0)), groupe, liste)
  assert.equal(viser(0, 60, 30), liste[0])
  assert.equal(viser(18, 60, 0), undefined)
  const rayon = new Ray(new Vector3(100, 120, 80), new Vector3(0, 0, -1))
  assert.equal(viserFoyer(rayon, groupe, liste), liste[1])
})
