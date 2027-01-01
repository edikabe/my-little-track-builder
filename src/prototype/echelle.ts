// 100 % à l’écran correspond au double de la taille des modèles d’origine.
export const referenceDecor = 2
export const pasEchelle = 5
export const minimumEchelle = 40
export const maximumEchelle = 120

export function cranEchelle(pourcentage: number) {
  const arrondi = Math.round(pourcentage / pasEchelle) * pasEchelle
  return Math.max(minimumEchelle, Math.min(maximumEchelle, arrondi))
}
