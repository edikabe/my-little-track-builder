export const formes = [
  'cottage',
  'longère',
  'villa',
  'maison de bourg',
  'boutique',
  'résidence',
  'terrasse',
  'tour',
  'refuge',
  'chalet',
  'grange',
  'auberge',
] as const
export type Forme = (typeof formes)[number]
export type Vue = 'Village' | 'Ville' | 'Alpages' | 'Catalogue'
// Largeur, profondeur, niveaux, hauteur du pignon. L'unité reste celle des jouets.
const gabarits: Record<Forme, number[]> = {
  cottage: [38, 32, 1, 18],
  longère: [68, 29, 1, 12],
  villa: [54, 40, 1, 0],
  'maison de bourg': [35, 36, 2, 12],
  boutique: [48, 36, 2, 0],
  résidence: [64, 38, 3, 0],
  terrasse: [54, 42, 4, 0],
  tour: [40, 36, 6, 0],
  refuge: [34, 28, 1, 22],
  chalet: [48, 39, 2, 15],
  grange: [57, 40, 1, 23],
  auberge: [70, 42, 2, 16],
}
export function volume(forme: Forme, variation: number) {
  const [l, p, n, pignon] = gabarits[forme]
  return { l: l + variation * 4, p: p + variation * 2, n: n + (n >= 3 ? variation : 0), pignon }
}
export type Lot = ReturnType<typeof volume> & { forme: Forme; x: number; z: number; teinte: number }
const hameau: Forme[] = ['refuge', 'chalet', 'grange']
const maisons: Forme[] = ['longère', 'cottage', 'villa']
function choix(vue: Vue, rang: number, col: number): readonly Forme[] {
  if (vue === 'Alpages') return rang === 0 && !col ? ['auberge'] : hameau
  if (rang === 2) return vue === 'Ville' ? ['boutique', 'maison de bourg'] : maisons
  if (vue === 'Ville') {
    if (!rang && !col) return ['tour']
    return !rang || !col
      ? ['résidence', 'terrasse', 'maison de bourg']
      : ['boutique', 'maison de bourg', 'résidence']
  }
  return !col ? ['boutique', 'maison de bourg'] : maisons
}
export function plan(vue: Vue, graine: number, densite: number) {
  let etat = graine
  const hasard = () => (etat = (Math.imul(etat, 1664525) + 1013904223) >>> 0) / 4294967296
  const lots: Lot[] = []
  const catalogue = vue === 'Catalogue'
  for (let rang = 0; rang < 3; rang++)
    for (let i = 0; i < (catalogue ? 4 : 5); i++) {
      const col = i - 2
      if (
        !catalogue &&
        ((rang === 2 && Math.abs(col) < 2) || (col !== 0 && hasard() * 100 > densite))
      )
        continue
      const x = catalogue ? (i - 1.5) * 110 : col * 105 + (hasard() - 0.5) * 12
      const z = catalogue ? ([0, -1, 1][rang]) * 105 : [-128, -22, 96][rang] + hasard() * 6
      const proches = lots.filter((a) => Math.hypot(a.x - x, a.z - z) < 137)
      const possibles = choix(vue, rang, col)
      const autres = possibles.filter((f) => !proches.some((a) => a.forme === f))
      const liste = autres.length ? autres : possibles
      const forme = catalogue ? formes[rang * 4 + i] : liste[Math.floor(hasard() * liste.length)]
      const couleurs = [0, 1, 2, 3, 4, 5].filter((c) => !proches.some((a) => a.teinte === c))
      const teinte = couleurs[Math.floor(hasard() * couleurs.length)]
      lots.push({ x, z, forme, teinte, ...volume(forme, Math.floor(hasard() * 3) - 1) })
    }
  return lots
}
