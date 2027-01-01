import { miniature } from '../mes-circuits'
import type { Rail } from '../reseau'
import type { atelier } from '../vue'
import { maxBouts } from './completer'
import { hasard } from './hasard'
import { album, teintes, type Idee, type Mode } from './propositions'
import type { Empreinte } from './variete'
import './interface.css'

type Editeur = {
  rails: Rail[]
  ouverts: number
  garder: (idee: Idee) => void
  annuler: () => void
  fermer: (lancer: boolean) => void
}
const el = (id: string) => document.getElementById(id)!
const bouton = (id: string) => el(id) as HTMLButtonElement
const actions: Mode[] = ['surprise', 'completer', 'agrandir']
const entree = (mode: Mode) => bouton('generate-' + mode)

function details(idee: Idee) {
  const { ponts, aiguillages, croisements } = idee.profil
  if (idee.mode !== 'surprise') {
    const n = idee.rails.length - idee.origine.length
    const ajouts = `+${n} pièce${n > 1 ? 's' : ''} en vert`
    return idee.mode === 'agrandir' ? ajouts + ' · 2 aiguillages en orange' : ajouts
  }
  const infos: string[] = []
  for (const [n, nom] of [[ponts, 'pont'], [croisements, 'croisement'], [aiguillages, 'aiguillage']] as const)
    if (n) infos.push(`${n} ${nom}${n === 1 ? '' : 's'}`)
  return infos.join(' · ') || 'Boucle sans aiguillage'
}

function vignettes(session: ReturnType<typeof album>, choisir: (i: number) => void) {
  const liste = el('idea-history')
  const index = session.position, total = session.liste.length
  const debut = Math.max(0, Math.min(index - 2, total - 5))
  liste.replaceChildren()
  el('idea-browser').hidden = !total || (total === 1 && index === 0)
  if (el('idea-browser').hidden) return
  for (const [i, carte] of session.liste.slice(debut, debut + 5).entries()) {
    const position = i + debut
    const b = document.createElement('button')
    b.title = `Idée ${position + 1} · ${carte.nom}`
    b.setAttribute('aria-label', b.title)
    b.setAttribute('aria-pressed', String(index === position))
    b.append(miniature(carte.rails))
    b.onclick = () => choisir(position)
    liste.append(b)
  }
}

export function generateur(vue: ReturnType<typeof atelier>, commencer: () => Editeur) {
  const dialogue = el('generation') as HTMLDialogElement
  const memoire: Empreinte[] = []
  const tirer = hasard(Math.random() * 2 ** 32)
  const precedent = bouton('idea-before'), suivant = bouton('idea-after')
  const encore = bouton('idea-again'), garder = bouton('idea-keep')
  const plateau = bouton('idea-board'), annuler = bouton('idea-undo'), jouer = bouton('idea-play')
  const message = el('idea-message'), quitter = bouton('idea-close')

  bouton('generator').onclick = () => {
    if (dialogue.open) return
    // Non modal : garder la rotation et le zoom sur le vrai plateau.
    dialogue.show()
    const editeur = commencer()
    const session = album(editeur.rails, tirer, memoire)
    const { signal } = session

    function fermer(lancer = false) {
      if (signal.aborted) return
      session.fermer()
      dialogue.close()
      el('idea-history').replaceChildren()
      editeur.fermer(lancer)
    }

    function afficher() {
      const idee = session.choix, base = session.garde
      const index = session.position, total = session.liste.length
      const choix = session.commandes(editeur.ouverts)
      for (const mode of actions) entree(mode).hidden = !choix[mode]
      garder.hidden = encore.hidden = plateau.hidden = !choix.variante
      annuler.hidden = jouer.hidden = !choix.annuler
      encore.title = idee?.mode === 'agrandir' ? 'Essayer un autre détour depuis le même circuit'
        : idee?.mode === 'completer' ? 'Essayer une autre façon de compléter le circuit'
        : 'Inventer un autre circuit'
      const n = (idee?.rails ?? session.plateau).length
      const etat = idee ? `Aperçu ${index + 1} / ${total}` : base ? 'Circuit gardé' : 'Mon plateau'
      el('idea-number').textContent = `${etat} · ${n} pièce${n === 1 ? '' : 's'}`
      const nom = el('idea-name')
      nom.textContent = nom.title = idee?.nom ?? base?.nom ??
        (!n ? 'Plateau vide' : editeur.ouverts ? 'Circuit à compléter' : 'Circuit fermé')
      message.textContent = idee ? details(idee)
        : base ? 'Tu peux encore l’agrandir ou lancer le train.'
        : !n ? 'Invente ton premier circuit !'
        : editeur.ouverts ? 'Invente une boucle ou termine la tienne.'
        : 'Invente une boucle ou ajoute un détour.'
      vignettes(session, choisir)
      occuper(false)
    }

    function occuper(actif: boolean) {
      dialogue.setAttribute('aria-busy', String(actif))
      for (const b of dialogue.querySelectorAll('button')) {
        if (b === quitter) continue
        b.disabled = actif || (b === precedent && session.position <= 0)
          || (b === suivant && session.position >= session.liste.length - 1)
      }
    }

    function interrompre(erreur: unknown) {
      console.error(erreur)
      // Ne pas permettre d’adopter un circuit dont l’affichage aurait échoué.
      occuper(true)
      dialogue.setAttribute('aria-busy', 'false')
      message.textContent = 'Affichage interrompu. Ferme le générateur pour revenir au plateau.'
      quitter.focus({ preventScroll: true })
    }

    function montrer() {
      const idee = session.choix
      try {
        afficher()
        if (idee) vue.proposition(idee.rails, teintes(idee.mode, idee.origine, idee.rails))
        else vue.proposition(session.plateau, new Map())
      } catch (erreur) {
        return interrompre(erreur)
      }
      const cible = idee ? encore : session.garde ? entree('agrandir') : entree('surprise')
      cible.focus({ preventScroll: true })
    }

    function choisir(position: number) {
      if (!session.choisir(position)) return
      montrer()
      const carte = el('idea-history').querySelector<HTMLButtonElement>('[aria-pressed=true]')
      // En paysage sur un petit écran, on ne montre que les flèches.
      if (carte?.offsetWidth) carte.focus({ preventScroll: true })
      else (precedent.disabled ? suivant : precedent).focus({ preventScroll: true })
    }

    async function proposer(mode?: Mode) {
      occuper(true)
      message.textContent = 'Je cherche un tracé…'
      // Laisser le navigateur afficher les commandes et la recherche avant le calcul.
      await new Promise(resolve => setTimeout(resolve, 0))
      try {
        const idee = await session.proposer(mode)
        if (signal.aborted) return
        if (idee) return montrer()
        occuper(false)
        if (mode === 'completer') message.textContent = editeur.ouverts > maxBouts
          ? `Relie quelques bouts pour en garder ${maxBouts} au maximum.`
          : 'Aucune boucle trouvée. Essaie de dégager les bouts.'
        else if (mode === 'agrandir') message.textContent = 'Pas de place trouvée pour un autre détour.'
        else if (!mode) message.textContent = 'Pas d’autre idée trouvée. Tu peux garder celle-ci.'
        else message.textContent = 'Aucun circuit trouvé. Réessaie !'
        ;(mode ? entree(mode) : encore).focus({ preventScroll: true })
      } catch (erreur) {
        if (!signal.aborted) interrompre(erreur)
      }
    }

    // Une séance, même après plusieurs adoptions. Ne jamais fermer puis rouvrir
    // la boîte de dialogue pour repartir du circuit qu'on vient de garder.
    for (const mode of actions) entree(mode).addEventListener('click', () => proposer(mode), { signal })
    encore.addEventListener('click', () => proposer(), { signal })
    precedent.addEventListener('click', () => choisir(session.position - 1), { signal })
    suivant.addEventListener('click', () => choisir(session.position + 1), { signal })
    plateau.addEventListener('click', () => {
      session.revenir()
      montrer()
    }, { signal })
    garder.addEventListener('click', () => {
      const idee = session.garder()
      if (!idee) return
      editeur.garder(idee)
      afficher()
      vue.cadrer()
      entree('agrandir').focus({ preventScroll: true })
    }, { signal })
    annuler.addEventListener('click', () => {
      if (!session.annuler()) return
      editeur.annuler()
      afficher()
      vue.cadrer()
      entree('surprise').focus({ preventScroll: true })
    }, { signal })
    jouer.addEventListener('click', () => fermer(true), { signal })
    quitter.addEventListener('click', () => fermer(), { signal })
    dialogue.addEventListener('cancel', e => {
      e.preventDefault()
      fermer()
    }, { signal })
    document.addEventListener('keydown', e => {
      if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape') fermer()
      else if (e.key === 'ArrowLeft') precedent.click()
      else if (e.key === 'ArrowRight') suivant.click()
      else return
      e.preventDefault()
    }, { signal })
    afficher()
    vue.cadrer()
    entree('surprise').focus({ preventScroll: true })
    // Sur un plateau vide, le seul choix possible est de tirer une idée.
    if (!editeur.rails.length) void proposer('surprise')
  }
  return dialogue
}
