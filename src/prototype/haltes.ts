import type { Decor } from './alentours.ts'
import { emprises, libre, rayonAcces, reculRue, type Emplacement } from './implantation.ts'
import { monde, profil, rad, surTrajet, type Rail } from './reseau.ts'

// Les 76 × 40 mm du quai sont couverts par cinq disques. Un seul grand
// disque laisserait une bande de prairie entre le quai et la voie.
function accessible(h: Decor, obstacles: Emplacement[]) {
  for (let x = -30; x <= 30; x += 15) {
    if (!libre(obstacles, h.x + x * Math.cos(h.angle), h.z - x * Math.sin(h.angle), 22)) return false
  }
  // L’allée se raccorde à la rue du côté opposé au quai.
  const recul = 20 + reculRue
  return libre(obstacles, h.x - recul * Math.sin(h.angle), h.z - recul * Math.cos(h.angle), rayonAcces)
}

export function haltes(
  rails: Rail[], apercu: Rail[], gare: Emplacement, reserves: Emplacement[], echelle = 1,
) {
  const posees: Decor[] = []
  const obstacles = emprises(rails, true, echelle).concat(reserves)
  const provisoires = emprises(apercu, true, echelle)
  // Largeur et marge de sécurité du rail en mm, demi-quai et jeu dans le décor.
  const ecart = (profil.largeur / 2 + 5) / echelle + 23
  // Les premiers quais gardent la priorité quand on prolonge le circuit.
  for (const rail of rails) {
    const famille = rail.piece.famille
    if (rail.passage || !['droite', 'longue', 'courte', 'virage'].includes(famille)) continue
    const p = monde(rail, surTrajet(rail.piece.trajets[0], 0.5))
    const dx = Math.cos(p.cap * rad), dz = Math.sin(p.cap * rad)
    for (const cote of dz > 0 ? [-1, 1] : [1, -1]) {
      const x = p.x / echelle + cote * ecart * dx, z = -p.y / echelle + cote * ecart * dz
      if (Math.hypot(x - gare.x, z - gare.z) < 430) continue
      if (posees.some((h) => Math.hypot(x - h.x, z - h.z) < 660)) continue
      const angle = Math.atan2(-cote * dx, -cote * dz)
      const halte: Decor = { modele: 'halte', x, z, angle, taille: 1, rayon: 43 }
      if (!accessible(halte, obstacles)) continue
      posees.push(halte)
      break
    }
  }
  // Une pièce survolée peut masquer un quai, pas en créer un de l’autre côté.
  return posees.filter((h) => accessible(h, provisoires))
}
