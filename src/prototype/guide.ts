import { aideRelierMasquee, sourisInversee } from './preferences'
import type { atelier } from './vue'
import './guide.css'

export function guide(dialogue: HTMLDialogElement, vue: ReturnType<typeof atelier>) {
  const bouton = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!
  const inversion = dialogue.querySelector<HTMLInputElement>('#swap-mouse')!
  const rappel = dialogue.querySelector<HTMLInputElement>('#show-link-help')!
  const construction = dialogue.querySelector<HTMLDetailsElement>('#construction')!

  function appliquerSouris() {
    const inverser = sourisInversee.active
    vue.inverserSouris(inverser)
    const deplacer = 'Déplacer le plateau'
    const tourner = 'Tourner la vue en 3D'
    dialogue.querySelector('#drag-left')!.textContent = inverser ? tourner : deplacer
    dialogue.querySelector('#drag-right')!.textContent = inverser ? deplacer : tourner
  }
  appliquerSouris()
  inversion.onchange = () => {
    sourisInversee.active = inversion.checked
    appliquerSouris()
  }
  rappel.onchange = () => {
    aideRelierMasquee.active = !rappel.checked
  }

  function ouvrir(page: 'examples' | 'help' | 'settings') {
    const reglages = page === 'settings'
    dialogue.querySelector<HTMLElement>('#examples')!.hidden = page !== 'examples'
    dialogue.querySelector<HTMLElement>('#guide')!.hidden = page === 'examples'
    dialogue.querySelector<HTMLElement>('#tips')!.hidden = reglages
    bouton('tour-start').hidden = reglages
    for (const champ of dialogue.querySelectorAll<HTMLElement>('.setting')) champ.hidden = !reglages
    bouton('show-help').setAttribute('aria-pressed', String(!reglages))
    bouton('show-settings').setAttribute('aria-pressed', String(reglages))
    dialogue.setAttribute('aria-labelledby', page === 'examples' ? 'examples-title' : `show-${page}`)
    construction.open = false
    inversion.checked = sourisInversee.active
    rappel.checked = !aideRelierMasquee.active
    if (!dialogue.open) dialogue.showModal()
    dialogue.scrollTop = 0
  }
  bouton('presets').onclick = () => ouvrir('examples')
  for (const page of ['help', 'settings'] as const) {
    bouton(page).onclick = bouton(`show-${page}`).onclick = () => ouvrir(page)
  }
  bouton('close').onclick = () => dialogue.close()
  dialogue.onclick = (e) => {
    if (e.target === dialogue) dialogue.close()
  }
}
