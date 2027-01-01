import { estAiguillage, memePoint, type Rail } from '../reseau.ts'
import { agrandir } from './agrandir.ts'
import { completer } from './completer.ts'
import type { Hasard } from './hasard.ts'
import { tracer } from './traces.ts'
import { circuitValide } from './validite.ts'
import { contraste, empreinte, nommer, type Empreinte } from './variete.ts'

export type Mode = 'surprise' | 'completer' | 'agrandir'
// Une idée garde la base exacte de son tirage. Ainsi « Encore ! » propose
// un autre détour depuis le même circuit, même après navigation dans l'album.
type Depart = { mode: Mode; origine: Rail[]; modification: boolean }
export type Idee = Depart & { rails: Rail[]; nom: string; profil: Empreinte }

export function modes(rails: Rail[], ouverts: number): Mode[] {
  if (!rails.length) return ['surprise']
  return ['surprise', ouverts ? 'completer' : 'agrandir']
}

export function teintes(mode: Mode, origine: Rail[], proposition: Rail[]) {
  const couleurs = new Map<Rail, 0 | 2>()
  if (mode === 'surprise') return couleurs
  const conserves = new Set(origine)
  for (const rail of proposition) {
    if (!conserves.has(rail)) couleurs.set(rail, mode === 'agrandir' && estAiguillage(rail) ? 2 : 0)
  }
  return couleurs
}

// Classer les esquisses légères puis vérifier les vraies pièces dans cet ordre.
// Le budget porte sur la recherche, pas sur l'inventaire du joueur.
async function inventer(tirer: Hasard, memoire: Empreinte[], signal: AbortSignal) {
  const essais: { rails: Rail[]; score: number }[] = []
  let debut = performance.now()
  for (let i = 0; i < 36; i++) {
    if (performance.now() - debut > 10) {
      await new Promise(resolve => setTimeout(resolve, 0))
      if (signal.aborted) return
      debut = performance.now()
    }
    const rails = tracer(tirer)
    if (!rails) continue
    const profil = empreinte(rails)
    const score = contraste(profil, memoire) + tirer(0, 40) / 10
    essais.push({ rails, score })
  }
  essais.sort((a, b) => b.score - a.score)
  const avecDetour = tirer(1, 100) <= (memoire[0]?.aiguillages ? 20 : 60)
  let secours: Rail[] | undefined
  for (const { rails } of essais.slice(0, 6)) {
    if (signal.aborted) return
    if (!circuitValide(rails)) continue
    if (!avecDetour) return rails
    secours ??= rails
    const reseau = agrandir(rails, tirer)
    if (reseau) {
      // Un second détour peut se greffer sur le premier sans l'effacer.
      return tirer(1, 3) === 1 ? agrandir(reseau, tirer) ?? reseau : reseau
    }
  }
  return secours
}

// Sur un circuit existant le nombre de sorties est parfois très réduit.
// Essayer une autre variante, mais ne jamais proposer le même tracé sous
// un autre nom quand seule la fermeture directe est possible.
function identique(a: Rail[], b: Rail[]) {
  return a.length === b.length && a.every((r, i) => {
    const s = b[i]
    return r === s || (r.piece === s.piece && r.miroir === s.miroir && (r.cap - s.cap) % 360 === 0
      && memePoint(r, s))
  })
}

// Une seule série par plateau. Une bifurcation sur une surprise reste un
// nouveau circuit : elle ne doit pas hériter du nom de la sauvegarde ouverte.
function depart(plateau: Rail[], idee?: Idee, action?: Mode): Depart | undefined {
  if (!action) return idee
  if (action === 'agrandir' && idee) {
    return { mode: action, origine: idee.rails, modification: idee.modification }
  }
  if (action === 'completer' && idee) return
  return { mode: action, origine: plateau, modification: action !== 'surprise' }
}

// Les propositions et les étapes déjà adoptées sont distinctes : seules
// les secondes correspondent à des opérations de l'historique de l'éditeur.
export function album(initial: Rail[], tirer: Hasard, memoire: Empreinte[]) {
  const gardes: Idee[] = []
  const plateau = () => gardes.at(-1)?.rails ?? initial
  const idees: Idee[] = []
  const controle = new AbortController()
  let index = -1
  let recherche = false
  function choisir(i: number) {
    if (recherche || controle.signal.aborted || !idees[i]) return
    index = i
    return idees[i]
  }
  function revenir() {
    if (!recherche && !controle.signal.aborted) index = -1
  }
  function garder() {
    const idee = idees[index]
    if (recherche || controle.signal.aborted || !idee) return
    gardes.push(idee)
    idees.length = 0
    index = -1
    return idee
  }
  function annuler() {
    if (recherche || controle.signal.aborted || index !== -1 || !gardes.length) return
    idees.length = 0
    return gardes.pop()
  }
  async function proposer(action?: Mode) {
    const { signal } = controle
    const base = depart(plateau(), idees[index], action)
    if (!base || recherche || signal.aborted) return
    const { mode, origine, modification } = base
    // « Encore » doit pouvoir changer le départ et l'arrivée, pas uniquement
    // les rails ajoutés. Tenir compte de la miniature choisie, même ancienne.
    const variantes = mode === 'agrandir'
      ? [idees[index], ...idees.slice(-6).reverse()]
          .filter((idee, i, liste) => idee?.origine === origine && idee.mode === mode && liste.indexOf(idee) === i)
          .map(idee => idee.rails)
      : []
    recherche = true
    try {
      const debut = performance.now()
      const possibilites: { rails: Rail[]; profil: Empreinte }[] = []
      const essais = mode === 'surprise' ? 1 : mode === 'completer' ? 2 : 4
      for (let i = 0; i < essais && !signal.aborted; i++) {
        const rails = mode === 'surprise' ? await inventer(tirer, memoire, signal)
          : mode === 'completer' ? await completer(origine, tirer, signal)
          : agrandir(origine, tirer, variantes)
        if (!rails) break
        if (!idees.slice(-12).some(idee => identique(idee.rails, rails))) {
          const profil = empreinte(rails)
          possibilites.push({ rails, profil })
          if (!memoire.some(m => m.forme === profil.forme)) break
        }
        if (performance.now() - debut > 80) break
      }
      if (!possibilites.length || signal.aborted) return
      possibilites.sort((a, b) => contraste(b.profil, memoire) - contraste(a.profil, memoire))
      const { rails, profil } = possibilites[0]
      let nom = nommer(profil, tirer)
      for (let i = 0; i < 6 && idees.slice(-12).some(idee => idee.nom === nom); i++) nom = nommer(profil, tirer)
      const idee = { mode, origine, modification, rails, profil, nom }
      memoire.unshift(profil)
      if (memoire.length > 12) memoire.pop()
      index = idees.push(idee) - 1
      return idee
    } finally {
      recherche = false
    }
  }
  // Chaque aperçu est fermé. Le bouton contextuel agit sur ce qu'on
  // voit, sans qu'il soit nécessaire de le garder au préalable.
  function commandes(ouverts: number) {
    const idee = idees[index]
    const circuit = idee?.rails ?? plateau()
    const actions = modes(circuit, idee || gardes.length ? 0 : ouverts)
    return {
      surprise: idee?.mode !== 'surprise',
      completer: actions.includes('completer'),
      agrandir: actions.includes('agrandir'),
      variante: !!idee,
      annuler: !idee && gardes.length > 0,
    }
  }
  return {
    proposer, choisir, revenir, garder, annuler, commandes,
    signal: controle.signal,
    get plateau() { return plateau() },
    get garde() { return gardes.at(-1) },
    get position() { return index },
    get choix(): Idee | undefined { return idees[index] },
    get liste(): readonly Idee[] { return idees },
    fermer: () => controle.abort(),
  }
}
