import { Cloud, CloudRain, Snowflake, Sparkles, Sun, createElement } from 'lucide'
import { choix, modeNuit } from './preferences'
import { meteos, type Meteo } from './eclairage'
import './ciel.css'

// Deux plans de gouttes ou de flocons. On ne dessine les motifs qu’une fois :
// le défilement en CSS reste indépendant du rendu 3D et des gestes sur le plateau.
function precipitations(neige: boolean, proche: boolean) {
  const c = document.createElement('canvas')
  c.width = c.height = 768
  const ctx = c.getContext('2d')!
  ctx.scale(2, 2)
  ctx.lineCap = 'round'
  for (let i = 0; i < (proche ? 25 : 52); i++) {
    const x = Math.random() * 384,
      y = Math.random() * 384
    const r = (proche ? 1.65 : 0.9) * (0.75 + Math.random() * 0.7)
    ctx.globalAlpha = 0.4 + Math.random() * 0.55
    ctx.beginPath()
    if (neige) {
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()
      ctx.strokeStyle = '#6b9fc64a'
      ctx.lineWidth = 0.8
    } else {
      ctx.moveTo(x, y)
      ctx.lineTo(x, y + 9 * r)
      ctx.lineWidth = r
      ctx.strokeStyle = '#def6ffab'
    }
    ctx.stroke()
  }
  return `url(${c.toDataURL()})`
}

export function commandesCiel(appliquer: (meteo: Meteo, nuit: boolean) => void) {
  const meteo = choix('meteo', meteos)
  const panneau = document.querySelector<HTMLElement>('#ambience')!
  const ouvrir = panneau.querySelector<HTMLButtonElement>('#weather')!
  const liste = panneau.querySelector<HTMLElement>('#weather-options')!
  const lune = panneau.querySelector<HTMLButtonElement>('#night')!
  const ciel = document.querySelector<HTMLElement>('#sky')!
  const boutons = new Map<Meteo, HTMLButtonElement>()
  const icone = (svg: Parameters<typeof createElement>[0]) => createElement(svg, { 'aria-hidden': 'true' })

  let essai: { nuit: boolean; temps: Meteo } | undefined
  function afficher() {
    const nuit = essai?.nuit ?? modeNuit.active
    const actuel = essai?.temps ?? meteo.valeur
    const symboles = { clair: nuit ? Sparkles : Sun, couvert: Cloud, pluie: CloudRain, neige: Snowflake }
    const noms = { clair: nuit ? 'Ciel clair' : 'Soleil', couvert: 'Couvert', pluie: 'Pluie', neige: 'Neige' }
    for (const [id, bouton] of boutons) {
      bouton.replaceChildren(icone(symboles[id]), noms[id])
      bouton.setAttribute('aria-pressed', String(id === actuel))
    }
    ouvrir.querySelector('span')!.replaceChildren(icone(symboles[actuel]))
    ouvrir.dataset.temps = actuel
    ouvrir.title = `Météo : ${noms[actuel]}`
    ouvrir.setAttribute('aria-label', ouvrir.title)
    lune.title = nuit ? 'Revenir au jour' : 'Passer à la nuit'
    lune.setAttribute('aria-pressed', String(nuit))
    ciel.dataset.meteo = actuel
    ciel.classList.toggle('nuit', nuit)
    if (actuel === 'pluie' || actuel === 'neige') {
      for (const plan of ['loin', 'pres']) {
        const cle = `--${actuel}-${plan}`
        if (!ciel.style.getPropertyValue(cle))
          ciel.style.setProperty(cle, precipitations(actuel === 'neige', plan === 'pres'))
      }
    }
    appliquer(actuel, nuit)
  }

  function montrer(ouvert: boolean) {
    ouvrir.setAttribute('aria-expanded', String(ouvert))
    liste.hidden = !ouvert
    if (ouvert) boutons.get(essai?.temps ?? meteo.valeur)!.focus({ preventScroll: true })
  }
  for (const id of meteos) {
    const bouton = document.createElement('button')
    bouton.dataset.meteo = id
    bouton.onclick = () => {
      if (essai) essai.temps = id
      else meteo.valeur = id
      afficher()
      montrer(false)
      ouvrir.focus({ preventScroll: true })
    }
    boutons.set(id, bouton)
    liste.append(bouton)
  }
  ouvrir.onclick = () => montrer(!!liste.hidden)
  lune.onclick = () => {
    montrer(false)
    if (essai) essai.nuit = !essai.nuit
    else modeNuit.active = !modeNuit.active
    afficher()
  }
  panneau.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || liste.hidden) return
    event.stopPropagation()
    montrer(false)
    ouvrir.focus({ preventScroll: true })
  })
  function quitter(event: Event) {
    if (!essai && !liste.hidden && !panneau.contains(event.target as Node)) montrer(false)
  }
  document.addEventListener('pointerdown', quitter)
  document.addEventListener('focusin', quitter)
  afficher()
  return {
    essai() {
      essai = { nuit: false, temps: 'clair' }
      montrer(false)
      afficher()
      return () => {
        essai = undefined
        montrer(false)
        afficher()
      }
    },
  }
}
