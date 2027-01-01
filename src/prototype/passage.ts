import type { Piece, Rail } from './reseau.ts'

// Les lisses, les feux et la route occupent un rectangle centré sur la droite.
export const demiRoute = 112
export const demiPassage = 35
export const acceptePassage = (piece: Piece) => piece.famille === 'droite' || piece.famille === 'longue'

// Une seule voiture réservée dans les deux sens. Sans trajet de bâtiment
// à bâtiment, le passage reste libre, ses feux et barrières fonctionnent.
export type Barrieres = ReadonlyMap<Rail, () => boolean>

// Distances en mm de maquette. À 1,5 × la vitesse du TGV (247,5 mm/s),
// 300 mm laissent plus d’une seconde pour prévenir puis fermer les barrières.
export function passageAutomatique() {
  let fermeture = 0
  let alerte = 0
  let initial = true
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
    // Garder aussi le temps de dégager si la rame repart en sens inverse.
    return { fermeture, rouge, libre: !rouge && derriere >= 210 }
  }
}
