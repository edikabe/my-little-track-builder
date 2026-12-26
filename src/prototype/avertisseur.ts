import type { Rame } from './rames'

// Sur le TGV, les deux trompes se relaient au lieu de sonner ensemble.
// La pression colore surtout l’attaque : le cuivre s’adoucit à la coupure.
function klaxon(audio: AudioContext, train: Rame, debut: number) {
  const alterne = train.id === 'tgv-m'
  const sortie = audio.createGain()
  sortie.gain.value = 0.105
  sortie.connect(audio.destination)

  const pavillon = audio.createBiquadFilter()
  pavillon.type = 'lowpass'
  pavillon.frequency.setValueAtTime(700, debut)
  pavillon.frequency.exponentialRampToValueAtTime(3700, debut + 0.065)
  pavillon.frequency.setTargetAtTime(2400, debut + 0.065, 0.09)
  pavillon.connect(sortie)

  // Réflexions courtes et atténuées, sans boucle de rétroaction.
  for (const [retard, niveau] of [[0.071, 0.16], [0.137, 0.085], [0.213, 0.045]]) {
    const reflet = audio.createDelay()
    reflet.delayTime.value = retard
    const gain = audio.createGain()
    gain.gain.value = niveau
    pavillon.connect(reflet).connect(gain).connect(sortie)
  }

  const bruit = audio.createBufferSource()
  bruit.buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  bruit.loop = true
  const canal = bruit.buffer.getChannelData(0)
  for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
  const air = audio.createBiquadFilter()
  air.type = 'bandpass'
  air.frequency.value = 1700
  const souffle = audio.createGain()
  souffle.gain.setValueAtTime(0, debut)
  souffle.gain.linearRampToValueAtTime(0.65, debut + 0.015)
  souffle.gain.setTargetAtTime(0.09, debut + 0.015, 0.035)
  bruit.connect(air).connect(souffle).connect(sortie)
  bruit.start(debut)

  const harmoniques = new Float32Array(alterne
    ? [0, 0.84, 1, 0.39, 0.16, 0.15, 0.07, 0.035]
    : [0, 1, 0.8, 0.63, 0.51, 0.26, 0.21, 0.17, 0.09, 0.06])
  const onde = audio.createPeriodicWave(new Float32Array(harmoniques.length), harmoniques)
  const trompes = train.avertisseur.map((hz, i) => {
    const attaque = debut + 0.012 + i * (alterne ? 0.29 : 0.027)
    const ton = audio.createOscillator()
    ton.setPeriodicWave(onde)
    ton.frequency.setValueAtTime(hz * 0.93, attaque)
    ton.frequency.setTargetAtTime(hz, attaque, 0.014)
    const vibration = audio.createOscillator()
    vibration.frequency.value = 6.3 + i * 1.4
    const profondeur = audio.createGain()
    profondeur.gain.value = 4 // cents
    vibration.connect(profondeur).connect(ton.detune)
    const pression = audio.createGain()
    pression.gain.setValueAtTime(0, attaque)
    pression.gain.linearRampToValueAtTime(1, attaque + 0.028)
    pression.gain.setTargetAtTime(alterne ? 0.95 : 0.8, attaque + 0.028, 0.085)
    if (alterne && i === 0) pression.gain.setTargetAtTime(0, debut + 0.265, 0.022)
    ton.connect(pression).connect(pavillon)
    vibration.start(attaque)
    ton.start(attaque)
    return { ton, vibration, pression, hz, attaque }
  })
  return () => {
    // Un appui bref ne doit pas déclencher la seconde trompe du TGV.
    const fin = Math.max(audio.currentTime, debut + 0.12)
    souffle.gain.setTargetAtTime(0, fin, 0.04)
    bruit.stop(fin + 0.3)
    pavillon.frequency.setTargetAtTime(550, fin, 0.07)
    for (const [i, { ton, vibration, pression, hz, attaque }] of trompes.entries()) {
      if (fin <= attaque) {
        ton.stop(fin)
        vibration.stop(fin)
        continue
      }
      ton.frequency.setTargetAtTime(hz * 0.955, fin, 0.07)
      pression.gain.setTargetAtTime(0, Math.max(fin + i * 0.017, attaque + 0.028), 0.05)
      vibration.stop(fin + 0.38)
      ton.stop(fin + 0.38)
    }
  }
}

function sifflet(audio: AudioContext, train: Rame, debut: number) {
  const volume = audio.createGain()
  volume.connect(audio.destination)
  volume.gain.setValueAtTime(0, debut)
  volume.gain.linearRampToValueAtTime(0.045, debut + 0.045)
  volume.gain.setTargetAtTime(0.035, debut + 0.045, 0.1)
  const tons = train.avertisseur.map((hz) => {
    const ton = audio.createOscillator()
    ton.frequency.setValueAtTime(hz * 0.83, debut)
    ton.frequency.linearRampToValueAtTime(hz, debut + 0.13)
    ton.connect(volume)
    ton.start(debut)
    return { ton, hz }
  })
  return () => {
    const fin = Math.max(audio.currentTime, debut + 0.14)
    volume.gain.setTargetAtTime(0, fin, 0.075)
    for (const { ton, hz } of tons) {
      ton.frequency.setTargetAtTime(hz * 0.92, fin, 0.12)
      ton.stop(fin + 0.55)
    }
  }
}

export function avertisseur(bouton: HTMLButtonElement, rame: () => Rame) {
  let audio: AudioContext | undefined
  let appui: { source: string | number; relacher: () => void } | undefined
  function relacher() {
    appui?.relacher()
    appui = undefined
    bouton.classList.remove('enfonce')
  }
  function indisponible() {
    relacher()
    bouton.disabled = true
    bouton.title = 'Son indisponible'
    bouton.setAttribute('aria-label', bouton.title)
  }
  function appuyer(source: string | number) {
    if (appui || bouton.disabled) return
    try {
      audio ??= new AudioContext()
      // Programmer immédiatement le son et sa coupure, même si le navigateur
      // n’a pas fini de réveiller le contexte lors du premier appui.
      if (audio.state !== 'running') void audio.resume().catch(indisponible)
      const train = rame()
      const jouer = train.id === 'vapeur' ? sifflet : klaxon
      appui = { source, relacher: jouer(audio, train, audio.currentTime) }
      bouton.classList.add('enfonce')
    } catch {
      indisponible()
    }
  }
  bouton.disabled = !window.AudioContext
  bouton.onpointerdown = (e) => {
    if (e.button !== 0 || appui) return
    bouton.setPointerCapture(e.pointerId)
    appuyer(e.pointerId)
  }
  bouton.onpointerup = bouton.onpointercancel = bouton.onlostpointercapture = (e: PointerEvent) => {
    if (appui?.source === e.pointerId) relacher()
  }
  bouton.oncontextmenu = (e) => e.preventDefault()
  bouton.onkeydown = (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return
    e.preventDefault()
    if (!e.repeat) appuyer(e.key)
  }
  bouton.onkeyup = (e) => {
    if (appui?.source === e.key) relacher()
  }
  // Activation sans événement de pointeur ni de touche (lecteur d’écran).
  bouton.onclick = (e) => {
    if (e.detail !== 0 || appui) return
    appuyer('clic')
    relacher()
  }
  bouton.onblur = relacher
  window.addEventListener('blur', relacher)
  document.addEventListener('visibilitychange', relacher)
  return relacher
}
