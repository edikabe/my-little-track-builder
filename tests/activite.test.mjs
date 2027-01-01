import { test } from 'node:test'
import assert from 'node:assert/strict'
import { OrthographicCamera, Scene } from 'three'
import { amenager } from '../src/prototype/amenagement.ts'
import { creneaux } from '../src/prototype/creneaux.ts'
import { mobilites } from '../src/prototype/mobilites.ts'
import { exemple } from '../src/prototype/reseau.ts'

function mesurer(nom, densite) {
  const plan = amenager(exemple(nom), [], densite, 'montagne', 2)
  const trafic = mobilites(new Scene()), camera = new OrthographicCamera()
  trafic.placer(plan.rues, undefined, plan)
  const objets = trafic.cibles().map(({ objet }) => objet)
  const avant = objets.map((o) => o.position.clone())
  const pistes = plan.rues.filter((r) => r.piste).map((r) => r.points.slice(6, -6))
  const empruntees = new Set()
  let demarrage = 0
  let vide = 0, total = 0, silence = 0, maximum = 0
  for (let i = 1; i <= 3600; i++) {
    trafic.animer(i / 10, camera)
    let actifs = 0
    for (const [j, o] of objets.entries()) {
      const p = o.position
      const d = p.distanceTo(avant[j])
      assert.ok(d < 6, `saut de ${d} à ${i / 10} s`)
      for (let k = 0; k < j; k++) assert.ok(p.distanceTo(objets[k].position) >= 22, `conflit à ${i / 10} s`)
      if (p.y >= 0 && d > 0.1) {
        actifs++
        if (o.name !== 'voiture') for (const piste of pistes)
          if (piste.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 5)) empruntees.add(piste)
      }
      avant[j].copy(p)
    }
    if (i === 300) demarrage = empruntees.size
    total += actifs
    if (!actifs) vide++
    silence = actifs ? 0 : silence + 1
    maximum = Math.max(silence, maximum)
  }
  return { demarrage, moyenne: total / 3600, vide: vide / 3600, maximum: maximum / 10, pistes: empruntees.size }
}

test('Grande boucle en montagne : deux pistes utilisées et des rues vivantes entre les visites', () => {
  const bilan = mesurer('boucle', 100)
  assert.ok(bilan.moyenne >= 3 && bilan.vide < 0.04 && bilan.maximum < 5, JSON.stringify(bilan))
  assert.equal(bilan.pistes, 2)
  assert.equal(bilan.demarrage, 2, "les deux pistes sont empruntées dès les 30 premières secondes")
})

test('Huit en montagne : les deux tunnels ne monopolisent pas tout le quartier', () => {
  const bilan = mesurer('huit', 50)
  assert.ok(bilan.moyenne >= 1.5 && bilan.vide < 0.12 && bilan.maximum < 10, JSON.stringify(bilan))
  assert.equal(bilan.pistes, 1)
})

test('Grande boucle à mi-densité : la gare reste accessible par la piste', () => {
  const bilan = mesurer('boucle', 50)
  assert.equal(bilan.pistes, 1)
  assert.ok(bilan.moyenne > 2 && bilan.vide < 0.08, JSON.stringify(bilan))
})

test('après un aperçu, les mêmes habitants partent aux mêmes heures et rentrent chez eux', () => {
  const plan = amenager(exemple('boucle'), [], 100, 'montagne', 2)
  const trafic = mobilites(new Scene()), camera = new OrthographicCamera()
  trafic.placer(plan.rues, undefined, plan)
  function relever(t) {
    trafic.animer(t, camera)
    return trafic.cibles().filter((m) => m.partage).map(({ objet: o }) =>
      [o.position.toArray(), o.quaternion.toArray(), { ...o.userData }])
  }
  const poses = () => [109.99, ...Array.from({ length: 151 }, (_, i) => 110 + i), 260.1, 375].map(relever)
  const avant = poses()
  assert.ok(avant[0].length > 0)
  assert.ok(avant[0].every(([, , d]) => d.enPause && d.destination === 'maison'))
  assert.ok(avant.flat().some(([, , d]) => !d.enPause && d.activite === 'visite'))
  trafic.placer([])
  assert.equal(trafic.cibles().length, 0)
  trafic.placer(plan.rues, undefined, plan)
  relever(950)
  assert.deepEqual(poses(), avant)
})

test('en cas de conflit, rester chez soi ou emprunter uniquement le trajet libre', () => {
  const fixe = { prevoir: (_, p) => p.set(60, 0, 0) }
  const sorties = []
  const cycliste = {
    partage: [16, 16],
    prevoir(t, p, choix) { p.set((choix ? -1 : 1) * 10 * Math.min(t, 16 - t), 0, 0) },
    avancer(t, choix) { if (t < 16) sorties.push(choix) },
  }
  const animer = creneaux([fixe, cycliste])
  for (let i = 0; i < 150; i++) animer(i)
  assert.deepEqual([...new Set(sorties)], [1])
  sorties.length = 0
  const bloque = creneaux([fixe, { ...cycliste, partage: [16] }])
  for (let i = 0; i < 150; i++) bloque(i)
  assert.deepEqual(sorties, [])
})
