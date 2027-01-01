import { accoles, bouts, options, ponts, poses, type Bout, type Famille, type Rail, type Reseau } from './reseau.ts'
import { obstacle } from './rails.ts'
import type { ReglagePont } from './pont.ts'

export type Proposition = { rail: Rail; erreur: string; relie: boolean; reglage?: ReglagePont; perdus?: Bout[] }

// Dans le menu, A désigne toujours le côté du +, même quand on présente
// le tenon de la pièce ou que la fermeture a retourné un pont asymétrique.
function depuisLePlus(rail: Rail, port?: Bout) {
  if (rail.piece.famille !== 'pont') return
  const reglage = rail.piece.trajets[0].pont?.reglage
  if (!reglage || !port || accoles(port, bouts(rail)[0])) return reglage
  return { a: reglage.b, arche: reglage.arche, b: reglage.a }
}

// À raccord égal, prendre le pont le plus court, puis l'ouverture minimale
// qui laisse effectivement passer le train. Sans contrainte, équilibrer les plats.
function comparer(a: Proposition, b: Proposition) {
  const relie = Number(b.relie) - Number(a.relie)
  const p = a.reglage, q = b.reglage
  if (!p || !q) return relie
  const longueur = (r: ReglagePont) => r.a + r.arche + r.b
  return (
    Number(!!a.erreur) - Number(!!b.erreur) ||
    relie ||
    longueur(p) - longueur(q) ||
    p.arche - q.arche ||
    Math.abs(p.a - p.b) - Math.abs(q.a - q.b)
  )
}

export function candidats(famille: Famille, rails: Rail[], reseau: Reseau, port?: Bout): Proposition[] {
  const choix = famille === 'pont' ? poses(ponts, port, reseau.libres) : options(famille, port, reseau.libres)
  return choix
    .map((rail) => ({
      rail,
      erreur: obstacle(rail, rails, reseau),
      relie: bouts(rail).some((p) => (!port || !accoles(port, p)) && reseau.libres.some((b) => accoles(b, p))),
      reglage: depuisLePlus(rail, port),
    }))
    .sort(comparer)
}

// Sur le plateau vide, tourner ne change pas les réglages en pas de trame.
export function orientations(choix: Proposition[], index: number) {
  const r = choix[index].reglage
  if (!r) return choix
  return choix.filter(({ reglage: p }) => p && p.a === r.a && p.arche === r.arche && p.b === r.b)
}
