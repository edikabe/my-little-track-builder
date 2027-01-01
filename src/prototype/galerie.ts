import { CircleCheck, Minus, Plus, createElement } from 'lucide'
import { ficheTrain } from './depot'
import { choix } from './preferences'
import { rames, type Rame } from './rames'
import type { atelier } from './vue'
import './galerie.css'

function quantite({ nombre, unite }: Rame) {
  return `${nombre} ${unite}${nombre > 1 ? 's' : ''}`
}

export function galerie(
  vue: ReturnType<typeof atelier>,
  enMarche: () => boolean,
  enVisite: () => boolean,
  cleRame: string,
) {
  const preference = choix(cleRame, [rames[0].id, ...rames.slice(1).map((rame) => rame.id)])
  const fiches = rames.map((rame) => ficheTrain(rame, cleRame))
  const ouvrir = document.querySelector<HTMLButtonElement>('#trains')!
  const dialogue = document.querySelector<HTMLDialogElement>('#depot')!
  const liste = dialogue.querySelector('#rames')!
  let active = rames[0]
  const portraits = new Map<string, string>()
  function choisir(rame: Rame) {
    if (rame !== active) vue.choisirTrain(rame)
    active = rame
    if (!portraits.has(rame.id)) portraits.set(rame.id, vue.imageTrain(rame, true))
    ouvrir.querySelector('img')!.src = portraits.get(rame.id)!
    ouvrir.querySelector('strong')!.textContent = rame.nom
    ouvrir.title = `Choisir un train · ${rame.nom} · ${quantite(rame)}`
    ouvrir.setAttribute('aria-label', ouvrir.title)
  }
  function carte(fiche: ReturnType<typeof ficheTrain>) {
    const { id, nom, unite } = fiche.rame
    const article = unite === 'wagon' ? 'un' : 'une'
    const cadre = document.createElement('div')
    cadre.className = 'train-card'
    cadre.innerHTML = `
      <button data-rame="${id}" aria-describedby="detail-${id} nombre-${id}"><img alt="" /><strong>${nom}</strong></button>
      <small id="detail-${id}"></small>
      <div class="train-size" role="group" aria-label="Composition · ${nom}">
        <button aria-label="Retirer ${article} ${unite} · ${nom}"></button>
        <output id="nombre-${id}"></output>
        <button aria-label="Ajouter ${article} ${unite} · ${nom}"></button>
      </div>`
    const [selection, moins, plus] = cadre.querySelectorAll('button')
    const compteur = cadre.querySelector('output')!
    const detail = cadre.querySelector('small')!
    selection.append(createElement(CircleCheck, { 'aria-hidden': 'true' }))
    moins.append(createElement(Minus, { 'aria-hidden': 'true' }))
    plus.append(createElement(Plus, { 'aria-hidden': 'true' }))
    liste.append(cadre)
    let photo: number | undefined
    function afficher() {
      const rame = fiche.rame
      if (photo !== rame.nombre) {
        cadre.querySelector('img')!.src = vue.imageTrain(rame)
        photo = rame.nombre
      }
      selection.setAttribute('aria-pressed', String(id === active.id))
      const courte = vue.rameTropLongue(rame)
      detail.textContent = courte ? 'Rame raccourcie ici' : rame.nombre ? rame.detail : 'Locomotive seule'
      detail.classList.toggle('short-track', courte)
      compteur.value = quantite(rame)
      moins.disabled = rame.nombre === rame.minimum
      plus.disabled = rame.nombre === rame.maximum
    }
    function ajuster(pas: number) {
      fiche.regler(fiche.rame.nombre + pas, enVisite())
      afficher()
    }
    moins.onclick = () => ajuster(-1)
    plus.onclick = () => ajuster(1)
    selection.onclick = () => {
      choisir(fiche.rame)
      if (!enVisite()) preference.valeur = id
      dialogue.close()
    }
    return afficher
  }
  const cartes = fiches.map(carte)
  ouvrir.onclick = () => {
    // Immobiliser aussi une rame qui finit de freiner après Pause.
    vue.jouer(false)
    for (const afficher of cartes) afficher()
    dialogue.showModal()
    liste.querySelector<HTMLButtonElement>('[aria-pressed=true]')!.focus()
  }
  dialogue.querySelector('button')!.onclick = () => dialogue.close()
  dialogue.onclose = () => {
    // Appliquer la longueur finale une seule fois : un aller-retour sur + et −
    // ne doit pas décaler la locomotive en bout de voie.
    const rame = fiches.find((f) => f.rame.id === active.id)!.rame
    if (rame !== active) choisir(rame)
    vue.jouer(enMarche())
  }
  choisir(fiches.find((f) => f.rame.id === preference.valeur)!.rame)
  return {
    get active() { return active },
    reprendre(rame: Rame) {
      for (const fiche of fiches) fiche.reprendre()
      choisir(rame)
    },
  }
}
