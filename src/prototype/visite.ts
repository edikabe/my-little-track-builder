import { Pointer, createElement } from 'lucide'
import './visite.css'

const defis = ['Ton premier rail', 'Le tour du lac', 'En voiture !', 'Une nuit sous la neige']
const etapes = [
  { defi: 1, cible: '.plus', texte: 'Touche un bouton vert avec un plus.' },
  { defi: 1, cible: '[data-famille="droite"]', texte: 'Choisis le rail droit entouré de jaune.' },
  { defi: 1, cible: '#bar .accept', texte: 'Touche Poser pour ajouter ton rail.' },
  { defi: 2, cible: '.plus', texte: 'Bravo ! Touche encore un bouton plus.' },
  { defi: 2, cible: '#link', texte: 'Touche Relier pour trouver le rail qui manque.' },
  { defi: 2, cible: '#bar .accept', texte: 'Touche Poser pour fermer la boucle.' },
  { defi: 3, cible: '#trains', texte: 'Touche le train, puis choisis celui qui te plaît.' },
  { defi: 3, cible: '#play', texte: 'Touche le triangle pour démarrer.' },
  { defi: 4, cible: '#night', texte: 'Touche la lune pour allumer les phares.' },
  { defi: 4, cible: '#weather', texte: 'Touche les étoiles pour changer le temps.' },
  { defi: 4, cible: '[data-meteo="neige"]', texte: 'Touche le flocon pour faire tomber la neige.' },
]

// La voix est facultative et ne démarre qu’après une demande explicite.
function narration(bouton: HTMLButtonElement) {
  const voix = window.speechSynthesis
  let enCours: SpeechSynthesisUtterance | undefined
  let active = false
  bouton.hidden = !voix || !window.SpeechSynthesisUtterance
  function arreter() {
    if (!enCours) return
    enCours = undefined
    voix.cancel()
  }
  function lire(texte: string) {
    if (!active) return
    arreter()
    const phrase = new SpeechSynthesisUtterance(texte)
    phrase.lang = 'fr-FR'
    phrase.rate = 0.9
    phrase.onend = () => {
      if (enCours === phrase) enCours = undefined
    }
    phrase.onerror = () => {
      if (enCours !== phrase) return
      desactiver()
      bouton.hidden = true
    }
    enCours = phrase
    voix.speak(phrase)
  }
  function desactiver() {
    active = false
    arreter()
    bouton.setAttribute('aria-pressed', 'false')
  }
  bouton.onclick = () => {
    if (active) return desactiver()
    active = true
    bouton.setAttribute('aria-pressed', 'true')
    lire(document.getElementById('tour-text')!.textContent!)
  }
  return { lire, desactiver }
}

export function visiteGuidee(exercice: () => () => void) {
  const el = (id: string) => document.getElementById(id)!
  const panneau = el('tour')
  const aide = el('tour-assist') as HTMLButtonElement
  const retour = el('tour-return')
  const quitter = el('tour-exit')
  const voix = narration(el('tour-voice') as HTMLButtonElement)
  const main = createElement(Pointer, { 'aria-hidden': 'true', class: 'tour-hand' })
  const invitation = document.createElement('button')
  invitation.id = 'tour-quick'
  invitation.title = 'Découvre les commandes sur un circuit d’essai'
  invitation.append(el('tour-start').querySelector('img')!.cloneNode(), 'Visite guidée')
  let restaurer: (() => void) | undefined
  let index = 0

  // Seules les commandes du défi sont actives. Les vrais boutons gardent leurs
  // actions habituelles, y compris au clavier et quand « Montre-moi » les utilise.
  const attente = new MutationObserver(cibler)
  function cibler() {
    const etape = restaurer && etapes[index]
    const boutons = document.querySelectorAll<HTMLButtonElement>('header button, main button')
    let premier: HTMLButtonElement | undefined
    for (const bouton of boutons) {
      const cible = !!etape && bouton.matches(etape.cible)
      bouton.inert = !!restaurer && !cible
      bouton.classList.toggle('tour-target', cible)
      if (cible) {
        bouton.setAttribute('aria-describedby', 'tour-text')
        premier ??= bouton
      } else if (bouton.getAttribute('aria-describedby') === 'tour-text')
        bouton.removeAttribute('aria-describedby')
    }
    if (!etape) return
    aide.disabled = !premier
    if (!premier) {
      // Relier répond de façon asynchrone : attendre le vrai bouton Poser.
      attente.observe(el('bar'), { childList: true })
      return
    }
    attente.disconnect()
    premier.append(main)
    premier.focus({ preventScroll: true })
    if (premier.classList.contains('piece')) premier.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    aide.onclick = () => premier.click()
  }

  function montrer() {
    const etape = etapes[index]
    const texte = etape?.texte ?? 'Ton train fait le tour du lac !'
    panneau.dataset.etape = String(index + 1)
    el('tour-progress').textContent = etape ? `${etape.defi} / ${defis.length}` : '★'
    el('tour-title').textContent = etape ? defis[etape.defi - 1] : 'Bravo, tu as réussi !'
    el('tour-text').textContent = texte
    aide.hidden = quitter.hidden = !etape
    retour.hidden = !!etape
    main.remove()
    cibler()
    if (!etape) retour.focus({ preventScroll: true })
    voix.lire(etape ? texte : `Bravo, tu as réussi ! ${texte}`)
  }
  function avancer(e: MouseEvent) {
    const cible = etapes[index]?.cible
    if (!cible) return
    // La galerie est un dialogue natif. La fermer sans choisir permet de réessayer.
    const action = cible === '#trains' ? '#rames [data-rame]' : '.tour-target'
    if (!e.composedPath().some((n) => n instanceof HTMLButtonElement && n.matches(action))) return
    index++
    montrer()
  }
  function clavier(e: KeyboardEvent) {
    if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return
    e.preventDefault()
    e.stopPropagation()
    terminer()
  }
  function commencer() {
    if (restaurer) return
    panneau.hidden = false
    restaurer = exercice()
    el('scene').inert = true
    index = 0
    montrer()
    document.addEventListener('click', avancer)
    document.addEventListener('keydown', clavier, true)
  }
  function terminer() {
    if (!restaurer) return
    document.removeEventListener('click', avancer)
    document.removeEventListener('keydown', clavier, true)
    attente.disconnect()
    voix.desactiver()
    main.remove()
    aide.onclick = null
    panneau.hidden = true
    el('scene').inert = false
    const reprendre = restaurer
    restaurer = undefined
    cibler()
    reprendre()
  }
  el('tour-start').onclick = invitation.onclick = commencer
  retour.onclick = quitter.onclick = terminer
  return invitation
}
