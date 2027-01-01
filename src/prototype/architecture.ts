import { volume, type Forme } from '../atelier/plan.ts'
import type { Univers } from './univers.ts'

export type Architecture = ReturnType<typeof volume> & { forme: Forme; teinte: number }
const pavillons: Forme[] = ['villa', 'cottage', 'longère', 'maison de bourg']
const immeubles: Forme[] = ['boutique', 'résidence', 'maison de bourg', 'terrasse']
const alpages: Forme[] = ['chalet', 'refuge', 'grange', 'auberge']

// Une trame stable, indépendante de la caméra, du nombre de rails et des voisins visibles.
// La parité décale les palettes entre rues parallèles, y compris à coordonnées négatives.
export function architecture(i: number, j: number, univers: Univers, modele: string): Architecture {
  const teinte = (((i + 2 * j) % 6) + 6) % 6
  const indice = (((2 * i + j + Math.floor(i / 3)) % 4) + 4) % 4
  let forme: Forme
  if (modele === 'tour') forme = 'tour'
  else if (univers === 'montagne') forme = alpages[indice]
  else if (univers === 'campagne') forme = indice % 2 ? 'grange' : 'longère'
  else if (modele === 'immeuble')
    forme = univers === 'ville' ? immeubles[indice] : indice % 2 ? 'boutique' : 'maison de bourg'
  else forme = pavillons[indice]
  // Six versions maximum par silhouette : une géométrie partagée par variante.
  const g = volume(forme, (teinte % 3) - 1)
  if (forme === 'tour') g.n = 5 + (teinte % 2)
  if (forme === 'terrasse') g.n = 3 + (teinte % 2)
  return { forme, teinte, ...g }
}
export function emprise({ l, p }: Architecture) {
  return { demiLargeur: l / 2 + 4, demiProfondeur: p / 2 + 8 }
}
