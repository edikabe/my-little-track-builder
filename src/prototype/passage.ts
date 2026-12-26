import type { Piece } from './reseau.ts'

// Les lisses, les feux et la route occupent un rectangle centré sur la droite.
export const demiRoute = 112
export const demiPassage = 35
export const acceptePassage = (piece: Piece) => piece.famille === 'droite' || piece.famille === 'longue'

// Distances en mm de maquette. À 1,5 × la vitesse du TGV (247,5 mm/s),
// 300 mm laissent plus d’une seconde pour prévenir puis fermer les barrières.
export function passageAutomatique() {
  let fermeture = 0
  let alerte = 0
  let initial = true
  // Une voiture par sens, mesurée depuis le centre dans le sens de sa marche.
  const voitures = [-91, -64]
  return (dt: number, approche: number, derriere: number) => {
    const fermer = approche <= 300
    alerte = fermer ? alerte + dt : 0
    if (initial) fermeture = fermer ? 1 : 0
    else if (!fermer) fermeture = Math.max(0, fermeture - dt / 0.62)
    else if (alerte >= 0.3) fermeture = Math.min(1, fermeture + dt / 0.65)
    // Même après une inversion juste devant la route, fermer avant le nez du train.
    fermeture = Math.max(fermeture, 1 - approche / 145)
    initial = false
    const rouge = fermer || fermeture > 0
    for (const [i, x] of voitures.entries()) {
      const prochain = x + dt * (i ? 156 : 144)
      // Ne pas s’engager si une inversion immédiate laisserait trop peu de temps
      // pour dégager la voie. Une voiture déjà engagée termine la traversée.
      if (x <= -55 && (rouge || derriere < 190)) voitures[i] = Math.min(-55, prochain)
      else voitures[i] = prochain > demiRoute ? -demiRoute : prochain
    }
    return { fermeture, rouge, voitures }
  }
}
