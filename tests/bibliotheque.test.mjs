import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bibliotheque, chercher } from '../src/prototype/bibliotheque.ts'
import { exemple, options } from '../src/prototype/reseau.ts'
import { restaurer, serialiser } from '../src/prototype/sauvegarde.ts'

function memoire() {
  const valeurs = new Map()
  return {
    get length() { return valeurs.size },
    key: (i) => [...valeurs.keys()][i] ?? null,
    getItem: (id) => valeurs.get(id) ?? null,
    setItem: (id, texte) => valeurs.set(id, texte),
    removeItem: (id) => valeurs.delete(id),
  }
}

test('enregistrer plusieurs tracés indépendants, les retrouver par date et supprimer uniquement le circuit choisi', (t) => {
  const stockage = memoire()
  const auto = serialiser({ rails: exemple('lac'), passe: [[]], futur: [exemple('pont')] })
  stockage.setItem('circuit', auto)
  const biblio = bibliotheque('circuits', stockage)
  let horloge = 100
  t.mock.method(Date, 'now', () => ++horloge)
  assert.deepEqual(biblio.lister(), { circuits: [], illisibles: 0 })
  const rails = exemple('village')
  biblio.enregistrer('Village', rails)
  rails.pop()
  biblio.enregistrer('Vide', [])
  bibliotheque('circuits.test.1', stockage).enregistrer('Village', exemple('pont'))
  const suite = bibliotheque('circuits', stockage)
  const { circuits } = suite.lister()
  assert.deepEqual(circuits.map((c) => c.nom), ['Vide', 'Village'])
  assert.deepEqual(suite.ouvrir(circuits[0]), [])
  assert.deepEqual(suite.ouvrir(circuits[1]), exemple('village'))
  suite.supprimer(circuits[0])
  assert.deepEqual(suite.lister().circuits, [circuits[1]])
  assert.equal(stockage.getItem('circuit'), auto)
  assert.deepEqual(bibliotheque('circuits.test.1', stockage).lister().circuits[0].rails, exemple('pont'))
})

test('la copie retient les références du catalogue, le sens et les aiguillages, sans importer d’historique', () => {
  const stockage = memoire()
  const biblio = bibliotheque('circuits', stockage)
  const rails = exemple('boucle')
  rails.find((r) => r.piece.famille === 'deux').voie = 1
  biblio.enregistrer('Ma boucle', rails)
  const [copie] = biblio.lister().circuits
  assert.deepEqual(biblio.ouvrir(copie), rails)
  copie.rails.forEach((r, i) => assert.equal(r.piece, rails[i].piece))
  assert.deepEqual(restaurer(JSON.parse(copie.source).trace), { rails, passe: [], futur: [] })
  for (const pont of options('pont')) {
    biblio.enregistrer(pont.piece.id, [pont], chercher(biblio.lister().circuits, pont.piece.id))
    assert.deepEqual(chercher(biblio.lister().circuits, pont.piece.id).rails, [pont])
  }
})

test('nom explicite, sans doublons de casse, d’espaces ni de normalisation Unicode ; remplacement sur confirmation', () => {
  const biblio = bibliotheque('circuits', memoire())
  for (const nom of ['', ' \t ', 'a'.repeat(49)]) assert.throws(() => biblio.enregistrer(nom, []), /nom/)
  assert.equal(biblio.enregistrer('  Le   pre\u0301  ', exemple('lac')), 'Le pré')
  const original = chercher(biblio.lister().circuits, ' LE PRÉ ')
  assert.ok(original)
  assert.throws(() => biblio.enregistrer('le PRÉ', []))
  assert.throws(() => biblio.enregistrer('autre', [], original))
  biblio.enregistrer('Le pré', exemple('huit'), original)
  const { circuits } = biblio.lister()
  assert.equal(circuits.length, 1)
  assert.deepEqual(circuits[0].rails, exemple('huit'))
})

test('ne jamais écraser ou supprimer la version d’un autre onglet depuis une ancienne liste', () => {
  const stockage = memoire()
  const a = bibliotheque('circuits', stockage)
  const b = bibliotheque('circuits', stockage)
  a.enregistrer('Le lac', exemple('lac'))
  const [ancien] = a.lister().circuits
  b.enregistrer('Le lac', exemple('village'), b.lister().circuits[0])
  assert.throws(() => a.ouvrir(ancien))
  assert.throws(() => a.supprimer(ancien))
  assert.throws(() => a.enregistrer(ancien.nom, [], ancien))
  const [actuel] = a.lister().circuits
  assert.deepEqual(actuel.rails, exemple('village'))
  b.supprimer(actuel)
  assert.throws(() => a.enregistrer(actuel.nom, [], actuel))
  assert.equal(a.lister().circuits.length, 0)
})

test('isoler les fiches illisibles, versions inconnues et références absentes sans les remplacer', () => {
  const stockage = memoire()
  const biblio = bibliotheque('circuits', stockage)
  biblio.enregistrer('Lisible', exemple('lac'))
  const valide = JSON.parse(biblio.lister().circuits[0].source)
  const trace = JSON.stringify({ ...JSON.parse(valide.trace), rails: [{ id: 'pièce inconnue' }] })
  const erreurs = ['{', { version: 2 }, { modifie: 'hier' }, { nom: 'autre' }, { trace }]
  for (const [i, erreur] of erreurs.entries()) {
    const nom = `c${i}`
    const texte = typeof erreur === 'string' ? erreur : JSON.stringify({ ...valide, nom, ...erreur })
    stockage.setItem(`circuits:${nom}`, texte)
    assert.throws(() => biblio.enregistrer(nom, []))
    assert.equal(stockage.getItem(`circuits:${nom}`), texte)
  }
  const { circuits, illisibles } = biblio.lister()
  assert.equal(illisibles, erreurs.length)
  assert.deepEqual(circuits.map((c) => c.nom), ['Lisible'])
})

test('un échec d’écriture pour manque de place laisse la copie d’origine intacte', () => {
  const stockage = memoire()
  const biblio = bibliotheque('circuits', stockage)
  biblio.enregistrer('Avant', exemple('lac'))
  const [avant] = biblio.lister().circuits
  stockage.setItem = () => { throw new DOMException('Quota dépassé', 'QuotaExceededError') }
  assert.throws(() => biblio.enregistrer('Avant', [], avant), { name: 'QuotaExceededError' })
  assert.deepEqual(biblio.lister().circuits[0], avant)
})
