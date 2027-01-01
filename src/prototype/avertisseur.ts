import type { Rame } from './rames'

function bruitBlanc(audio: AudioContext) {
  const bruit = audio.createBufferSource()
  bruit.buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate)
  bruit.loop = true
  const canal = bruit.buffer.getChannelData(0)
  for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
  return bruit
}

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

  const bruit = bruitBlanc(audio)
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
  const [hz] = train.avertisseur
  const sortie = audio.createGain()
  sortie.gain.value = 0.06
  sortie.connect(audio.destination)

  // La vapeur s’échappe avant que le sifflet prenne sa hauteur de régime.
  const vapeur = bruitBlanc(audio)
  const air = audio.createBiquadFilter()
  air.type = 'bandpass'
  air.frequency.value = 1550
  air.Q.value = 0.95
  const souffle = audio.createGain()
  souffle.gain.setValueAtTime(0, debut)
  souffle.gain.linearRampToValueAtTime(1.6, debut + 0.028)
  souffle.gain.setTargetAtTime(0.44, debut + 0.028, 0.065)
  vapeur.connect(air).connect(souffle).connect(sortie)

  // Un seul tuyau, avec des harmoniques discrètes et une pression fluctuante.
  const tuyau = audio.createOscillator()
  tuyau.setPeriodicWave(audio.createPeriodicWave(new Float32Array(4), new Float32Array([0, 1, 0.13, 0.035])))
  tuyau.frequency.setValueAtTime(hz * 0.87, debut + 0.02)
  tuyau.frequency.setTargetAtTime(hz, debut + 0.02, 0.047)
  const turbulence = audio.createBiquadFilter()
  turbulence.type = 'lowpass'
  turbulence.frequency.value = 13
  const variation = audio.createGain()
  variation.gain.value = 220 // cents avant atténuation par le filtre
  vapeur.connect(turbulence).connect(variation).connect(tuyau.detune)
  const pression = audio.createGain()
  pression.gain.setValueAtTime(0, debut)
  pression.gain.setTargetAtTime(1, debut + 0.025, 0.036)
  pression.gain.setTargetAtTime(0.78, debut + 0.13, 0.11)
  tuyau.connect(pression).connect(sortie)
  vapeur.start(debut)
  tuyau.start(debut)
  return () => {
    const fin = Math.max(audio.currentTime, debut + 0.14)
    pression.gain.setTargetAtTime(0, fin, 0.024)
    tuyau.frequency.setTargetAtTime(hz * 0.92, fin, 0.055)
    souffle.gain.setTargetAtTime(0, fin, 0.035)
    tuyau.stop(fin + 0.18)
    vapeur.stop(fin + 0.24)
  }
}

// Deux frappes du même timbre métallique. Boucler le signal entier permet
// de finir le « ding-ding » même au relâchement, sans minuterie en arrière-plan.
function cloche(audio: AudioContext, train: Rame, debut: number, destination: AudioNode = audio.destination) {
  const source = audio.createBufferSource()
  const frequence = audio.sampleRate
  source.buffer = audio.createBuffer(1, frequence, frequence)
  const canal = source.buffer.getChannelData(0)
  const ecart = Math.round(0.21 * frequence)
  for (let i = 0; i < canal.length - ecart; i++) {
    const t = i / frequence, phase = 2 * Math.PI * train.avertisseur[0] * t
    const corps = Math.sin(phase) + 0.38 * Math.sin(phase * 1.006)
    const frappe = 0.5 * Math.sin(phase * 2.71) + 0.22 * Math.sin(phase * 4.15)
    const son = 0.08 * Math.min(1, t * 500) * (corps * Math.exp(-8 * t) + frappe * Math.exp(-23 * t))
    canal[i] += son
    canal[i + ecart] += 0.86 * son
  }
  source.loop = true
  source.connect(destination)
  source.start(debut)
  return () => { source.loop = false }
}

export function signal(train: Rame) {
  if (train.id === 'tramway') return { nom: 'Cloche', jouer: cloche }
  if (train.id === 'vapeur') return { nom: 'Sifflet', jouer: sifflet }
  return { nom: 'Klaxon', jouer: klaxon }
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
      const { jouer } = signal(train)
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
