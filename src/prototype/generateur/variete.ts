import { estAiguillage, monde, surTrajet, type Rail } from '../reseau.ts'
import type { Hasard } from './hasard.ts'

export type Empreinte = ReturnType<typeof empreinte>

// Ignorer le nombre de droites qui pavent une ligne. Repérer les virages et
// les pièces remarquables par leur rang sur chaque axe, sans tenir compte
// du zoom, de la longueur d'une ligne droite ou du point de départ.
export function empreinte(rails: Rail[]) {
  let longueur = 0, ponts = 0, croisements = 0, aiguillages = 0
  const virages: { x: number; y: number; type: string }[] = []
  for (const r of rails) {
    const { famille, trajets } = r.piece
    const t = trajets[0]
    // Additionner toutes les voies à explorer, y compris le second axe d'un croisement.
    for (const voie of trajets) longueur += voie.longueur
    if (t.pont) ponts++
    else if (estAiguillage(r)) aiguillages++
    else if (trajets.length > 1) croisements++
    else if (!t.angle) continue
    const { x, y } = monde(r, surTrajet(t, 0.5))
    virages.push({ x: Math.round(x), y: Math.round(y), type: famille[0] })
  }
  function rangs(valeurs: number[]) {
    const ordre = [...new Set(valeurs)].sort((a, b) => a - b)
    return new Map(ordre.map((v, i) => [v, i]))
  }
  const xs = rangs(virages.map(p => p.x)), ys = rangs(virages.map(p => p.y))
  // La même silhouette retournée ou pivotée n'est pas une nouvelle aventure.
  const formes: string[] = []
  for (const sensX of [true, false]) for (const sensY of [true, false]) {
    const codes = virages.map(p => {
      const i = xs.get(p.x)!, j = ys.get(p.y)!
      const x = sensX ? i : xs.size - 1 - i, y = sensY ? j : ys.size - 1 - j
      return { x, y, type: p.type }
    })
    for (const inverser of [true, false]) {
      formes.push(codes.map(({ x, y, type }) => inverser ? `${type}${y}:${x}` : `${type}${x}:${y}`).sort().join(';'))
    }
  }
  const coupes = ponts + croisements
  const style: keyof typeof debuts = aiguillages ? (coupes ? 'dédale' : 'détour')
    : coupes > 1 ? 'tresse' : ponts ? 'viaduc' : croisements ? 'huit' : 'boucle'
  return { forme: formes.sort()[0], longueur, ponts, croisements, aiguillages, style, courbes: virages.length - aiguillages - coupes }
}

export function contraste(c: Empreinte, memoire: readonly Empreinte[]) {
  let score = memoire.length ? 0 : Number(c.ponts + c.croisements > 0) * 2
  for (const [i, ancien] of memoire.entries()) {
    if (ancien.forme === c.forme) score -= 80
    if (ancien.style === c.style) score -= 10 / (i + 1)
    if (i > 2) continue
    const changement = Math.min(1, Math.abs(ancien.longueur - c.longueur) / 2200)
      + Math.min(1, Math.abs(ancien.courbes - c.courbes) / 6)
      + Number(ancien.aiguillages !== c.aiguillages)
      + Number(ancien.ponts !== c.ponts)
      + Number(ancien.croisements !== c.croisements)
    score += changement / (i + 1)
  }
  return score
}

const debuts = {
  détour: ['Le détour', 'La double boucle', 'La bifurcation'],
  dédale: ['Le dédale', 'La jonction', 'Les aiguilles'],
  tresse: ['Les lacets', 'La tresse', 'Les méandres'],
  viaduc: ['Le viaduc', 'Le grand pont', 'La traversée'],
  huit: ['Le huit', 'Le croisement', 'Le nœud'],
  boucle: ['La balade', 'Le circuit', 'La promenade'],
}
const lieux = ['du petit train', 'des écureuils', 'des renards', 'des merveilles', 'des géants', 'des voyageurs', 'du bout du monde']

export function nommer(c: Empreinte, tirer: Hasard) {
  const mots = debuts[c.style]
  return mots[tirer(0, mots.length - 1)] + ' ' + lieux[tirer(0, lieux.length - 1)]
}
