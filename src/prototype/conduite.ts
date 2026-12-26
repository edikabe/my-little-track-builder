import type { Rame } from './rames'
import type { atelier } from './vue'

const bouton = (id: string) => document.getElementById(id) as HTMLButtonElement

// Le parcours peut aussi changer de sens tout seul à une extrémité libre.
export function indiquerSens(recule: boolean) {
  const inverseur = bouton('reverse')
  inverseur.setAttribute('aria-pressed', String(recule))
  inverseur.querySelector('span')!.textContent = recule ? 'Arrière' : 'Avant'
}

export function poste(vue: ReturnType<typeof atelier>, rame: () => Rame) {
  const vitesse = bouton('speed')
  const levier = document.querySelector<HTMLInputElement>('#lever')!
  function regler(facteur: number) {
    vue.reglerVitesse(facteur)
    levier.valueAsNumber = facteur
    const texte = `×${facteur.toLocaleString('fr-FR')}`
    levier.setAttribute('aria-valuetext', texte)
    vitesse.textContent = texte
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
  const sonner = avertisseur()
  klaxon.disabled = !window.AudioContext
  klaxon.onclick = async () => {
    try {
      await sonner(rame())
    } catch {
      klaxon.disabled = true
      nommer()
    }
  }
  function nommer() {
    klaxon.title = klaxon.disabled ? 'Son indisponible' : rame().id === 'vapeur' ? 'Sifflet' : 'Klaxon'
    klaxon.setAttribute('aria-label', klaxon.title)
  }
  document.getElementById('depot')!.addEventListener('close', nommer)
  return (visible: boolean) => {
    if (visible) nommer()
    document.getElementById('controls')!.hidden = !visible
  }
}

// Un souffle aigu pour la vapeur, deux tons simultanés pour les électriques.
// Aucun contexte audio avant le premier appui. Limiter les appuis rapprochés.
function avertisseur() {
  let audio: AudioContext | undefined
  let fin = 0
  return async ({ id, avertisseur }: Rame) => {
    audio ??= new AudioContext()
    if (audio.state !== 'running') await audio.resume()
    const debut = audio.currentTime
    if (debut < fin) return
    const vapeur = id === 'vapeur'
    fin = debut + (vapeur ? 0.72 : 0.43)
    const volume = audio.createGain()
    volume.connect(audio.destination)
    volume.gain.setValueAtTime(0, debut)
    volume.gain.linearRampToValueAtTime(vapeur ? 0.045 : 0.085, debut + 0.045)
    volume.gain.setTargetAtTime(0, fin - 0.19, 0.035)
    for (const hz of avertisseur) {
      const ton = audio.createOscillator()
      ton.type = vapeur ? 'sine' : 'triangle'
      ton.frequency.setValueAtTime(hz * (vapeur ? 0.83 : 0.97), debut)
      ton.frequency.linearRampToValueAtTime(hz, debut + (vapeur ? 0.13 : 0.04))
      ton.frequency.linearRampToValueAtTime(hz * 0.94, fin)
      ton.connect(volume)
      ton.start(debut)
      ton.stop(fin)
    }
  }
}
