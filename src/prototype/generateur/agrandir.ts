import { obstacle } from '../rails.ts'
import { connexions, type Rail } from '../reseau.ts'
import { paires } from './bifurcations.ts'
import { assembler, terrain, tracerDeviation } from './deviations.ts'
import type { Hasard } from './hasard.ts'
import { circuitValide, reseauValide } from './validite.ts'

export function agrandir(rails: Rail[], tirer: Hasard, variantes: readonly Rail[][] = []): Rail[] | undefined {
  const reseau = reseauValide(rails)
  if (!reseau) return
  const sol = terrain(rails)
  // Un aiguillage prend plus de place que le rail remplacé, notamment
  // sous une arche. Ne pas épuiser les essais sur le même départ bloqué.
  const places = new Map<Rail, boolean>(), vide = connexions([])
  function possible(aiguillage: Rail, ancien: Rail) {
    if (!places.has(aiguillage))
      places.set(aiguillage, !obstacle(aiguillage, rails.filter(r => r !== ancien), vide))
    return places.get(aiguillage)
  }
  let essais = 0, secours: Rail[] | undefined
  for (const { a, b } of paires(rails, reseau, sol, tirer, variantes)) {
    if (!possible(a.aiguillage, a.entree.rail) || !possible(b.aiguillage, b.entree.rail)) continue
    const lignes = tracerDeviation(a.libre, b.libre, sol, tirer)
    for (const ligne of lignes.slice(0, 3)) {
      // Si la voie longe l'existant presque tout le temps, chercher
      // d'autres raccordements avant de se contenter de ce tracé.
      const parallele = !ligne.pont && ligne.exploration < .25
      if (parallele && secours) continue
      if (++essais > 24) return secours
      const ajouts = assembler(a.libre, b.libre, ligne)
      if (!ajouts) continue
      const resultat = rails.concat(ajouts)
      resultat[a.index] = a.aiguillage
      resultat[b.index] = b.aiguillage
      if (!circuitValide(resultat)) continue
      if (!parallele) return resultat
      secours = resultat
    }
  }
  return secours
}
