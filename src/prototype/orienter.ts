import { obstacle } from './rails.ts'
import { accoles, bouts, connexions, direction, pas, type Bout, type Rail } from './reseau.ts'

// Une courte ou une longue sur un axe a son milieu entre deux nœuds. Après
// un quart de tour, essayer les nœuds à égalité, sans dériver à chaque tour.
function noeuds(mm: number, haut: boolean) {
  const n = Math.round((2 * mm) / pas) / 2
  if (Number.isInteger(n)) return [n * pas]
  const a = Math.floor(n) * pas
  return haut ? [a + pas, a] : [a, a + pas]
}

function pivoter(rail: Rail, angle: number, miroir: boolean) {
  const { piece } = rail
  const cap = (rail.cap + angle + 360) % 360
  const avant = direction(rail.cap), apres = direction(cap)
  // Centre de la droite ou du croisement ; pour les 45°, intersection des
  // tangentes. Les autres courbes pivotent à l’entrée, sur un nœud de la trame.
  const trajet = piece.trajets[0]
  let bras = 0
  if (Math.abs(trajet.angle) === 45) bras = trajet.avant + trajet.rayon! * Math.tan(Math.PI / 8)
  else if (!trajet.angle && !trajet.demiS) bras = trajet.vers.y / 2
  const horizontal = cap % 180 === 90
  const xs = noeuds(rail.x + (avant.x - apres.x) * bras, horizontal)
  const ys = noeuds(rail.y + (avant.y - apres.y) * bras, !horizontal)
  return xs.flatMap((x) => ys.map((y) => ({ ...rail, x, y, cap, miroir })))
}

// Examiner la pièce seule dans son emplacement libéré. Garder la référence
// exacte (y compris les deux embouts), la voie choisie et la route éventuelle.
export function orientations(origine: Rail, autres: Rail[], reseau = connexions(autres)) {
  const ports = bouts(origine)
  const voisins = reseau.libres.filter((b) => ports.some((p) => accoles(p, b)))
  const choix: { rail: Rail; perdus: Bout[] }[] = []
  const { piece, miroir } = origine
  // Une droite ou un pont à deux embouts identiques est inchangé à 180°.
  const angles = piece.fermeture && !piece.reversible ? [90] : [0, 90, 180, 270]
  for (const angle of angles) {
    for (const face of piece.reversible ? [miroir, !miroir] : [miroir]) {
      if (!angle && face === miroir) continue
      const rail = pivoter(origine, angle, face).find((r) => !obstacle(r, autres, reseau))
      if (!rail) continue
      const nouveaux = bouts(rail)
      const perdus = voisins.filter((b) => !nouveaux.some((p) => accoles(p, b)))
      choix.push({ rail, perdus })
    }
  }
  // Un nouveau raccord ne compense pas une jonction défaite chez un voisin.
  return choix.sort((a, b) => a.perdus.length - b.perdus.length)
}
