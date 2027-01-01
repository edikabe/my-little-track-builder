import type { Famille, Piece } from './gamme.ts'

// Supplément en dizaines de crédits par pièce physique : courbure, voies supplémentaires ou structure.
const complexite: Record<Famille, number> = {
  courte: 0, droite: 0, longue: 0,
  virage: 2, grand: 2, quart: 3, epingle: 5, chicane: 5,
  croisement: 8, losange: 12,
  deux: 12, y: 14, trois: 20, bretelle: 18,
  tunnel: 20, pont: 16, viaduc: 30, suspendu: 40,
}

export function prixUnitaire(piece: Piece) {
  // 20 crédits fixes + 80 par 100 mm. Les voies d'un aiguillage partagent
  // une partie du rail : prendre la plus longue plutôt que les additionner.
  const longueur = Math.max(...piece.trajets.map((trajet) => trajet.longueur))
  return 10 * (2 + Math.round(8 * longueur / 100) + complexite[piece.famille])
}

export function estimerCommande(lignes: readonly { piece: Piece; quantite: number }[]) {
  let nombre = 0
  let credits = 0
  for (const { piece, quantite } of lignes) {
    nombre += quantite
    credits += quantite * prixUnitaire(piece)
  }
  return { nombre, credits }
}

// Arrondir uniquement le total affiché, jamais les lignes avant addition.
export function estimationLisible(credits: number) {
  const pas = credits < 1000 ? 10 : 100
  const arrondi = Math.round(credits / pas) * pas
  const prefixe = arrondi === credits ? '' : '≈ '
  return `${prefixe}${arrondi.toLocaleString('fr-FR')} crédits`
}
