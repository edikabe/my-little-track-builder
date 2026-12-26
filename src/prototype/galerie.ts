import { CircleCheck, createElement } from 'lucide'
import { rames, type Rame } from './rames'
import type { atelier } from './vue'
import './galerie.css'

export function galerie(vue: ReturnType<typeof atelier>, enMarche: () => boolean) {
  const ouvrir = document.querySelector<HTMLButtonElement>('#trains')!
  const dialogue = document.querySelector<HTMLDialogElement>('#depot')!
  const liste = dialogue.querySelector('#rames')!
  let active = rames[0]
  const portraits = new Map<Rame, string>()
  function afficher() {
    if (!portraits.has(active)) portraits.set(active, vue.imageTrain(active, true))
    ouvrir.querySelector('img')!.src = portraits.get(active)!
    ouvrir.querySelector('strong')!.textContent = active.nom
    ouvrir.title = `Choisir un train · ${active.nom}`
    ouvrir.setAttribute('aria-label', ouvrir.title)
    for (const carte of liste.querySelectorAll('button'))
      carte.setAttribute('aria-pressed', String(carte.dataset.rame === active.id))
  }
  function choisir(rame: Rame) {
    active = rame
    vue.choisirTrain(active)
    afficher()
  }
  function remplir() {
    for (const rame of rames) {
      const carte = document.createElement('button')
      carte.dataset.rame = rame.id
      const img = document.createElement('img')
      img.src = vue.imageTrain(rame)
      img.alt = ''
      carte.innerHTML = `<strong>${rame.nom}</strong><small>${rame.detail}</small>`
      carte.prepend(img)
      carte.append(createElement(CircleCheck, { 'aria-hidden': 'true' }))
      carte.onclick = () => {
        choisir(rame)
        dialogue.close()
      }
      liste.append(carte)
    }
  }
  ouvrir.onclick = () => {
    if (enMarche()) vue.jouer(false)
    if (!liste.childElementCount) remplir()
    afficher()
    dialogue.showModal()
    liste.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus()
  }
  dialogue.querySelector('button')!.onclick = () => dialogue.close()
  dialogue.onclose = () => vue.jouer(enMarche())
  afficher()
  return {
    get active() {
      return active
    },
    choisir,
  }
}
