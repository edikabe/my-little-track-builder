import { connexions, type Bout, type Rail, type Reseau } from '../reseau.ts'
import { relier } from '../relier.ts'
import { obstacle } from '../rails.ts'
import { amorces, variantes } from './completer-variantes.ts'
import { melanger, type Hasard } from './hasard.ts'
import { circuitValide } from './validite.ts'

export const maxBouts = 8
const maxRaccords = 6, maxDuree = 1000
const pause = () => new Promise(resolve => setTimeout(resolve, 0))

// Reboucher les petites coupures avant de chercher les grands tours. Fermer
// une pièce isolée sur elle-même la couperait du reste du réseau.
function paires(libres: Bout[], tirer: Hasard) {
  const choix: { debut: Bout; cible: Bout; distance: number }[] = []
  for (const [i, debut] of libres.entries()) {
    for (const cible of libres.slice(i + 1)) {
      if (libres.length > 2 && debut.rail === cible.rail && debut.rail.piece.ports.length === 2) continue
      const distance = Math.hypot(cible.x - debut.x, cible.y - debut.y)
      choix.push({ debut, cible, distance })
    }
  }
  return melanger(choix, tirer).sort((a, b) => a.distance - b.distance)
}

async function rechercher(rails: Rail[], tirer: Hasard, signal: AbortSignal) {
  const reseau = connexions(rails)
  if (!reseau.libres.length || reseau.libres.length > maxBouts) return
  let restants = maxRaccords

  // Partager le budget entre les amorces et les retours en arrière. Ne rien
  // publier tant qu'il reste un bout ou qu'une voie est inaccessible au train.
  async function chercher(base: Rail[], etat: Reseau): Promise<Rail[] | undefined> {
    if (!etat.libres.length) return circuitValide(base) ? base : undefined
    for (const { debut, cible } of paires(etat.libres, tirer)) {
      if (signal.aborted || !restants) return
      restants--
      await pause()
      const { ajouts } = await relier(base, etat, debut, cible, undefined, signal)
      if (signal.aborted) return
      if (!ajouts.length) continue
      if (etat.libres.length > 2) {
        const suite = base.concat(ajouts)
        const resultat = await chercher(suite, connexions(suite))
        if (resultat) return resultat
      } else {
        for (const trace of variantes(debut, ajouts, tirer)) {
          if (signal.aborted) return
          const resultat = base.concat(trace)
          if (circuitValide(resultat)) return resultat
          await pause()
        }
      }
    }
  }

  for (const ajout of amorces(reseau.libres, tirer)) {
    if (signal.aborted || !restants) return
    if (ajout.some(r => obstacle(r, rails, reseau))) continue
    const base = rails.concat(ajout)
    const resultat = await chercher(base, ajout.length ? connexions(base) : reseau)
    if (resultat) return resultat
  }
}

export async function completer(rails: Rail[], tirer: Hasard, signal?: AbortSignal): Promise<Rail[] | undefined> {
  if (!rails.length || signal?.aborted) return
  const controle = new AbortController()
  const annuler = () => controle.abort()
  const limite = setTimeout(annuler, maxDuree)
  signal?.addEventListener('abort', annuler)
  try {
    await pause()
    if (controle.signal.aborted) return
    const resultat = await rechercher(rails, tirer, controle.signal)
    if (!controle.signal.aborted) return resultat
  } finally {
    clearTimeout(limite)
    signal?.removeEventListener('abort', annuler)
  }
}
