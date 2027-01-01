import { accoles, bouts, type Rail, type Reseau, type Famille } from './reseau.ts'
import { acceptePassage } from './passage.ts'
import { obstacle } from './rails.ts'
import { candidats } from './pose.ts'

// Le premier voisin reste fixe. Même isolée, la pièce garde un point de
// départ sur la trame : simuler le raccord opposé à son entrée.
export function emplacement(rail: Rail, autres: Rail[], reseau: Reseau) {
  const ports = bouts(rail)
  const voisins = ports.flatMap((p) => reseau.libres.filter((b) => accoles(p, b)))
  const entree = ports[0]
  const port = voisins[0] ?? { ...entree, cap: entree.cap + 180, tenon: !entree.tenon }
  return { rail, autres, reseau, voisins, port }
}
export type Emplacement = ReturnType<typeof emplacement>

export function remplacements(famille: Famille, place: Emplacement) {
  const { rail: ancien, autres, reseau, voisins, port } = place
  return candidats(famille, autres, reseau, port).map((p) => {
    const rail = p.rail
    if (ancien.passage && acceptePassage(rail.piece)) {
      rail.passage = true
      p.erreur = obstacle(rail, autres, reseau)
    }
    if (ancien.voie !== undefined && famille === ancien.piece.famille) rail.voie = ancien.voie
    const nouveaux = bouts(rail)
    const perdus = voisins.filter((b) => !nouveaux.some((p) => accoles(p, b)))
    return { ...p, perdus }
  }).sort((a, b) => a.perdus.length - b.perdus.length)
}
