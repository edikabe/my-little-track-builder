import type { Rame } from './rames'

// Le souffle ouvre les deux trompes à quelques millisecondes d’écart.
// La pression colore surtout l’attaque : le cuivre s’adoucit à la coupure.
function klaxon(audio: AudioContext, frequences: number[], debut: number, duree: number) {
  const coupure = debut + duree
  const sortie = audio.createGain()
  sortie.gain.value = 0.105
  sortie.connect(audio.destination)

  const pavillon = audio.createBiquadFilter()
  pavillon.type = 'lowpass'
  pavillon.frequency.setValueAtTime(700, debut)
  pavillon.frequency.exponentialRampToValueAtTime(3700, debut + 0.065)
  pavillon.frequency.exponentialRampToValueAtTime(2400, coupure)
  pavillon.frequency.exponentialRampToValueAtTime(550, coupure + 0.12)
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
  bruit.buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * (duree + 0.2)), audio.sampleRate)
  const canal = bruit.buffer.getChannelData(0)
  for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1
  const air = audio.createBiquadFilter()
  air.type = 'bandpass'
  air.frequency.value = 1700
  const souffle = audio.createGain()
  souffle.gain.setValueAtTime(0, debut)
  souffle.gain.linearRampToValueAtTime(0.65, debut + 0.015)
  souffle.gain.setTargetAtTime(0.09, debut + 0.015, 0.035)
  souffle.gain.setTargetAtTime(0, coupure, 0.025)
  bruit.connect(air).connect(souffle).connect(sortie)
  bruit.start(debut)

  const harmoniques = new Float32Array([0, 1, 0.8, 0.63, 0.51, 0.26, 0.21, 0.17, 0.09, 0.06])
  const onde = audio.createPeriodicWave(new Float32Array(harmoniques.length), harmoniques)
  for (const [i, hz] of frequences.entries()) {
    const attaque = debut + 0.012 + i * 0.027
    const ton = audio.createOscillator()
    ton.setPeriodicWave(onde)
    ton.frequency.setValueAtTime(hz * 0.93, attaque)
    ton.frequency.setTargetAtTime(hz, attaque, 0.014)
    ton.frequency.setTargetAtTime(hz * 0.955, coupure, 0.04)
    const vibration = audio.createOscillator()
    vibration.frequency.value = 6.3 + i * 1.4
    const profondeur = audio.createGain()
    profondeur.gain.value = 4 // cents
    vibration.connect(profondeur).connect(ton.detune)
    const pression = audio.createGain()
    pression.gain.setValueAtTime(0, attaque)
    pression.gain.linearRampToValueAtTime(1, attaque + 0.028)
    pression.gain.setTargetAtTime(0.8, attaque + 0.028, 0.085)
    pression.gain.setTargetAtTime(0, coupure + i * 0.017, 0.024)
    ton.connect(pression).connect(pavillon)
    vibration.start(attaque)
    ton.start(attaque)
    vibration.stop(coupure + 0.18)
    ton.stop(coupure + 0.18)
  }
}

// Aucun contexte audio avant le premier appui. Limiter les appuis rapprochés.
export function avertisseur() {
  let audio: AudioContext | undefined
  let fin = 0
  return async ({ id, avertisseur }: Rame) => {
    audio ??= new AudioContext()
    if (audio.state !== 'running') await audio.resume()
    const debut = audio.currentTime
    if (debut < fin) return
    if (id !== 'vapeur') {
      const duree = id === 'fret' ? 0.63 : 0.46
      fin = debut + duree + 0.08
      return klaxon(audio, avertisseur, debut, duree)
    }
    fin = debut + 0.72
    const volume = audio.createGain()
    volume.connect(audio.destination)
    volume.gain.setValueAtTime(0, debut)
    volume.gain.linearRampToValueAtTime(0.045, debut + 0.045)
    volume.gain.setTargetAtTime(0, fin - 0.19, 0.035)
    for (const hz of avertisseur) {
      const ton = audio.createOscillator()
      ton.frequency.setValueAtTime(hz * 0.83, debut)
      ton.frequency.linearRampToValueAtTime(hz, debut + 0.13)
      ton.frequency.linearRampToValueAtTime(hz * 0.94, fin)
      ton.connect(volume)
      ton.start(debut)
      ton.stop(fin)
    }
  }
}
