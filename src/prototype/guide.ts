import { aideRelierMasquee, densiteDecor, echelleDecor, niveauGraphique, sourisInversee, universDecor } from './preferences'
import { maximumEchelle, minimumEchelle, pasEchelle } from './echelle.ts'
import { graphismes, niveaux } from './graphismes'
import { univers } from './univers.ts'
import type { atelier } from './vue'
import './guide.css'

export function guide(dialogue: HTMLDialogElement, vue: ReturnType<typeof atelier>) {
  const bouton = (id: string) => document.querySelector<HTMLButtonElement>(`#${id}`)!
  const inversion = dialogue.querySelector<HTMLInputElement>('#swap-mouse')!
  const rappel = dialogue.querySelector<HTMLInputElement>('#show-link-help')!
  const construction = dialogue.querySelector<HTMLDetailsElement>('#construction')!

  vue.reglerUnivers(universDecor.valeur)
  for (const nom of univers) {
    const option = dialogue.querySelector<HTMLInputElement>(`input[name="univers"][value="${nom}"]`)!
    option.checked = nom === universDecor.valeur
    option.onchange = () => {
      universDecor.valeur = nom
      vue.reglerUnivers(nom)
    }
  }

  const moins = bouton('scale-down'), plus = bouton('scale-up')
  const taille = dialogue.querySelector<HTMLOutputElement>('#decor-scale-value')!
  function appliquerEchelle() {
    const valeur = echelleDecor.valeur
    taille.value = `${valeur} %`
    moins.disabled = valeur === minimumEchelle
    plus.disabled = valeur === maximumEchelle
    vue.reglerEchelle(valeur)
  }
  appliquerEchelle()
  moins.onclick = () => {
    echelleDecor.valeur -= pasEchelle
    appliquerEchelle()
  }
  plus.onclick = () => {
    echelleDecor.valeur += pasEchelle
    appliquerEchelle()
  }

  const densite = dialogue.querySelector<HTMLInputElement>('#density')!
  const pourcentage = dialogue.querySelector('#density-value')!
  function appliquerDensite() {
    const texte = `${densite.value} %`
    pourcentage.textContent = texte
    densite.setAttribute('aria-valuetext', texte)
    vue.reglerDensite(densite.valueAsNumber)
  }
  densite.value = densiteDecor.valeur
  appliquerDensite()
  densite.oninput = () => {
    densiteDecor.valeur = densite.value
    appliquerDensite()
  }

  const animaux = dialogue.querySelector<HTMLElement>('#animals')!
  vue.suivreFaune((especes) => {
    animaux.replaceChildren()
    if (!especes.length) animaux.textContent = 'Aucun animal sur ce circuit avec ces réglages.'
    for (const espece of especes) {
      const voir = document.createElement('button')
      voir.type = 'button'
      voir.textContent = espece[0].toUpperCase() + espece.slice(1)
      voir.onclick = () => {
        if (vue.observerAnimal(espece)) dialogue.close()
      }
      animaux.append(voir)
    }
  })

  const qualite = dialogue.querySelector<HTMLSelectElement>('#graphics')!
  const aide = dialogue.querySelector('#graphics-hint')!
  function appliquerGraphismes() {
    const niveau = niveauGraphique.valeur
    qualite.value = niveau
    aide.textContent = graphismes[niveau].aide
    vue.reglerGraphismes(niveau)
  }
  appliquerGraphismes()
  qualite.onchange = () => {
    niveauGraphique.valeur = niveaux.find((n) => n === qualite.value) ?? niveaux[0]
    appliquerGraphismes()
  }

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

  function ouvrir(page: 'help' | 'settings') {
    dialogue.querySelector<HTMLElement>('#wildlife')!.hidden = !!vue.place
    const reglages = page === 'settings'
    dialogue.querySelector<HTMLElement>('#tips')!.hidden = reglages
    bouton('tour-start').hidden = reglages
    for (const champ of dialogue.querySelectorAll<HTMLElement>('.setting')) champ.hidden = !reglages
    bouton('show-help').setAttribute('aria-pressed', String(!reglages))
    bouton('show-settings').setAttribute('aria-pressed', String(reglages))
    dialogue.setAttribute('aria-labelledby', `show-${page}`)
    construction.open = false
    inversion.checked = sourisInversee.active
    rappel.checked = !aideRelierMasquee.active
    if (!dialogue.open) dialogue.showModal()
    dialogue.scrollTop = 0
  }
  for (const page of ['help', 'settings'] as const) {
    bouton(page).onclick = bouton(`show-${page}`).onclick = () => ouvrir(page)
  }
  bouton('close').onclick = () => dialogue.close()
  dialogue.onclick = (e) => {
    if (e.target === dialogue) dialogue.close()
  }
}
