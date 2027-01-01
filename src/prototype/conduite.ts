import { BellRing, Megaphone, createElement } from 'lucide'
import { avertisseur, signal } from './avertisseur'
import type { Rame } from './rames'
import type { atelier } from './vue'
import type { Place } from './camera-train'
import './embarquement.css'
import './interieurs.css'
import pupitre from './interieurs/pupitre.svg?raw'

// Une planche illustrée par identifiant de rame. La galerie peut changer
// de train en marche : garder les instruments communs, sans requête réseau.
const planches = import.meta.glob<string>('./interieurs/cabines/*.svg', {
  eager: true, query: '?raw', import: 'default',
})
const bouton = (id: string) => document.getElementById(id) as HTMLButtonElement

// Le parcours peut aussi changer de sens tout seul à une extrémité libre.
export function indiquerSens(recule: boolean) {
  const inverseur = bouton('reverse')
  inverseur.setAttribute('aria-pressed', String(recule))
  inverseur.querySelector('span')!.textContent = recule ? 'Arrière' : 'Avant'
}

export function poste(vue: ReturnType<typeof atelier>, rame: () => Rame) {
  const vitesse = bouton('speed')
  const cadran = document.getElementById('dial')!
  cadran.innerHTML = pupitre
  const levier = document.querySelector<HTMLInputElement>('#lever')!
  function regler(facteur: number) {
    vue.reglerVitesse(facteur)
    levier.valueAsNumber = facteur
    cadran.style.setProperty('--aiguille', `${(facteur - 1) * 130}deg`)
    const texte = `×${facteur.toLocaleString('fr-FR')}`
    levier.setAttribute('aria-valuetext', texte)
    vitesse.textContent = texte
    cadran.querySelector('.allure')!.textContent = texte
    vitesse.setAttribute('aria-label', `Changer la vitesse : ${texte}`)
  }
  regler(1)
  levier.oninput = () => regler(levier.valueAsNumber)
  vitesse.onclick = () => regler(levier.valueAsNumber === 1.5 ? 0.5 : levier.valueAsNumber + 0.5)
  bouton('reverse').onclick = vue.inverserMarche

  const phares = bouton('headlights')
  const modes = [
    { nom: 'Auto', actif: undefined },
    { nom: 'Allumés', actif: true },
    { nom: 'Éteints', actif: false },
  ]
  let mode = 0
  phares.onclick = () => {
    mode = (mode + 1) % modes.length
    const { nom, actif } = modes[mode]
    vue.reglerPhares(actif)
    phares.querySelector('span')!.textContent = nom
    phares.title = `Phares : ${nom}`
    phares.setAttribute('aria-label', phares.title)
    phares.dataset.mode = nom
  }

  const klaxon = bouton('horn')
  const relacher = avertisseur(klaxon, rame)
  function nommer() {
    const { nom } = signal(rame())
    const titre = klaxon.disabled ? 'Son indisponible' : nom
    if (klaxon.title === titre) return
    klaxon.title = titre
    klaxon.setAttribute('aria-label', titre)
    klaxon.replaceChildren(createElement(nom === 'Cloche' ? BellRing : Megaphone, { 'aria-hidden': 'true' }))
  }
  const conducteur = bouton('driver'), passager = bouton('passenger')
  const poursuite = bouton('chase'), cinema = bouton('cinema'), plan = bouton('next-shot')
  const cote = bouton('window-side'), retour = bouton('leave')
  const scene = document.getElementById('scene')!
  const plateau = scene.getAttribute('aria-label')!
  let enMarche = false
  function afficher() {
    const place = vue.place
    const visible = enMarche || !!place
    if (visible) nommer()
    else relacher()
    document.getElementById('controls')!.hidden = !visible
    document.getElementById('ride')!.hidden = !visible
    bouton('build').hidden = !!place
    retour.hidden = !place
    conducteur.setAttribute('aria-pressed', String(place === 'conducteur'))
    poursuite.setAttribute('aria-pressed', String(place === 'poursuite'))
    cinema.setAttribute('aria-pressed', String(place === 'cinema'))
    plan.hidden = place !== 'cinema'
    passager.hidden = !vue.passagerPossible
    const assis = place === 'droite' || place === 'gauche'
    passager.setAttribute('aria-pressed', String(assis))
    cote.hidden = !assis
    cote.title = place === 'droite' ? 'Regarder à gauche' : 'Regarder à droite'
    cote.setAttribute('aria-label', cote.title)
    cadran.classList.toggle('repos', !enMarche)
    if (place) {
      document.body.dataset.bord = assis ? 'passager' : place
      const train = rame()
      document.body.dataset.train = train.id
      if (place === 'conducteur' && cadran.dataset.cabine !== train.id) {
        // Sous la pluie, le premier balai garderait la phase et l’amplitude de l’ancienne baie.
        for (const balai of document.querySelectorAll('#windscreen .wiper')) balai.replaceWith(balai.cloneNode())
        cadran.querySelector('.planche')!.innerHTML = planches[`./interieurs/cabines/${train.id}.svg`]
        cadran.querySelector('.rame')!.textContent = train.nom
        cadran.dataset.cabine = train.id
      }
      scene.setAttribute('aria-label', assis ? `Vue passager à ${place}` : `Vue ${place === 'cinema' ? 'cinéma' : place}`)
    } else {
      delete document.body.dataset.bord
      delete document.body.dataset.train
      scene.setAttribute('aria-label', plateau)
    }
  }
  function monter(place?: Place) {
    vue.embarquer(place)
    afficher()
  }
  conducteur.onclick = () => monter('conducteur')
  poursuite.onclick = () => monter('poursuite')
  cinema.onclick = () => monter('cinema')
  plan.onclick = vue.planSuivant
  passager.onclick = () => monter(vue.place === 'gauche' ? 'gauche' : 'droite')
  cote.onclick = () => monter(vue.place === 'droite' ? 'gauche' : 'droite')
  retour.onclick = () => {
    const origine = document.querySelector<HTMLButtonElement>('#ride [aria-pressed=true]')!
    monter()
    ;(enMarche ? origine : bouton('play')).focus({ preventScroll: true })
  }
  document.getElementById('depot')!.addEventListener('close', afficher)
  return (marche: boolean) => {
    enMarche = marche
    afficher()
  }
}
