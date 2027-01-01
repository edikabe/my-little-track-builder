import { libre, type Emplacement } from './implantation.ts'
import type { Univers } from './univers.ts'

type Sauvage = 'renard' | 'sanglier' | 'loup'
type Prairie = 'vache' | 'veau' | 'mouton' | 'cochon' | 'lapin'
export type Espece = Prairie | Sauvage
export type Pre = Emplacement & { espece: Espece; taille: number; angle: number; phase: number; mere?: Pre }

// Un tirage par paysage pour varier les coins fréquentés, y compris à rails
// identiques. Une espèce répétée a plus de chances de peupler une parcelle.
export const faune: Record<Univers, { graine: number; frequence: number; especes: Exclude<Prairie, 'veau'>[] }> = {
  campagne: { graine: 4556, frequence: 0.65, especes: ['vache', 'mouton', 'cochon', 'vache', 'mouton'] },
  village: { graine: 647314, frequence: 0.45, especes: ['vache', 'mouton', 'cochon', 'vache', 'lapin'] },
  montagne: { graine: 2380, frequence: 0.4, especes: ['mouton', 'mouton', 'lapin', 'vache'] },
  peripherie: { graine: 11067, frequence: 0.3, especes: ['lapin', 'mouton', 'lapin'] },
  ville: { graine: 5559, frequence: 0.18, especes: ['lapin'] },
}
const rayonPre = 35
const tailles = {
  vache: 1, veau: 0.65, mouton: 0.8, cochon: 0.76, lapin: 0.55, renard: 0.67, sanglier: 0.81, loup: 0.86,
}

// Le disque couvre la promenade entière, y compris le museau tourné vers la rame.
// Ne pas déplacer un animal à chaque cran du curseur ou au survol d’un rail.
export function paturerParcelle(
  parcelle: { i: number; j: number; obstacles: Emplacement[]; voies: Emplacement[] },
  cote: number, univers: Univers, hasard: () => number,
) {
  const { frequence, especes } = faune[univers]
  const seuil = hasard() * 100 / frequence
  if (seuil >= 100) return
  const espece = especes[Math.floor(hasard() * especes.length)]
  const taille = tailles[espece]
  const rayon = rayonPre * taille
  const { obstacles, voies } = parcelle
  const x = parcelle.i * cote, z = parcelle.j * cote
  // Préférer un coin d’herbe d’où l’on verra passer le train. La marge de 12
  // couvre aussi un champ de rayon 100 juste au-delà des huit cases voisines.
  let meilleur = 160 ** 2
  let centre: { x: number; z: number } | undefined
  for (let i = 0; i < 8; i++) {
    const u = x + 12 + hasard() * (cote - 24), v = z + 12 + hasard() * (cote - 24)
    if (!libre(obstacles, u, v, rayon + 4)) continue
    for (const p of voies) {
      const d = (u - p.x) ** 2 + (v - p.z) ** 2
      if (d >= meilleur) continue
      meilleur = d
      centre = { x: u, z: v }
    }
  }
  if (!centre) return
  const adulte: Pre = { ...centre, rayon, espece, taille, angle: hasard() * Math.PI * 2, phase: hasard() }
  const pres = [adulte]
  // Un veau n’apparaît jamais seul. Chercher à côté, dans la même parcelle.
  if (espece === 'vache' && hasard() < 0.6) {
    const taille = tailles.veau, rayon = rayonPre * taille
    const ecart = Math.ceil(adulte.rayon + rayon) + 5
    for (let j = 0; j < 8; j++) {
      const angle = adulte.angle + j * Math.PI / 4
      const u = adulte.x + ecart * Math.cos(angle), v = adulte.z + ecart * Math.sin(angle)
      if (u < x + 4 || u > x + cote - 4 || v < z + 4 || v > z + cote - 4) continue
      if (!libre(obstacles, u, v, rayon + 4)) continue
      pres.push({ x: u, z: v, rayon, espece: 'veau', mere: adulte, taille, angle, phase: hasard() })
      break
    }
  }
  return { pres, seuil }
}

// En unités du décor, à partir du bord du pré et non de la position de l’animal.
export const reculHabitat = 105
export const sauvage = (p: Pre) => p.espece === 'renard' || p.espece === 'sanglier' || p.espece === 'loup'

// Les bosquets et bâtiments potentiels incluent ceux des crans plus denses.
// Tirer les rencontres avant de masquer celles que recouvre un aperçu.
export function lisieres(
  arbres: (Emplacement & { seuil: number })[], univers: Univers, batiments: Emplacement[],
  tirage: (i: number, j: number, sel: number) => () => number,
  caseDe: (x: number, z: number) => { obstacles: Emplacement[]; pres: Emplacement[] } | undefined,
) {
  const rencontres: { pre: Pre; seuil: number; arbre: Emplacement }[] = []
  if (univers !== 'campagne' && univers !== 'montagne') return rencontres
  const montagne = univers === 'montagne'
  const candidats = []
  for (const arbre of arbres) {
    const hasard = tirage(Math.floor(arbre.x), Math.floor(arbre.z), montagne ? 28 : 34)
    if (hasard() > (montagne ? 0.09 : 0.027)) continue
    const voisinsArbre = caseDe(arbre.x, arbre.z)
    if (!voisinsArbre || !libre(voisinsArbre.pres, arbre.x, arbre.z, arbre.rayon)) continue
    const choix = hasard()
    const espece: Sauvage = montagne && choix < 0.34 ? 'loup' : choix < 0.65 ? 'renard' : 'sanglier'
    const taille = tailles[espece], rayon = rayonPre * taille
    const angle = hasard() * Math.PI * 2, phase = hasard()
    const seuil = Math.max(arbre.seuil, 14 + hasard() * 64)
    for (let k = 0; k < 6; k++) {
      const a = angle + k * Math.PI / 3, ecart = rayon + arbre.rayon + 10
      const x = arbre.x + Math.cos(a) * ecart, z = arbre.z + Math.sin(a) * ecart
      const voisins = caseDe(x, z)?.obstacles
      if (!voisins || !libre(voisins, x, z, rayon + 14) || !libre(batiments, x, z, rayon + reculHabitat)) continue
      candidats.push({ pre: { x, z, espece, taille, rayon, angle, phase }, seuil, arbre })
      break
    }
  }
  // Sélection par seuil croissant : densifier ne remplace jamais la première rencontre.
  for (const candidat of candidats.sort((a, b) => a.seuil - b.seuil)) {
    const p = candidat.pre
    if (rencontres.some(({ pre }) => pre.espece === p.espece || Math.hypot(pre.x - p.x, pre.z - p.z) < 510)) continue
    rencontres.push(candidat)
    if (rencontres.length === 2) break
  }
  return rencontres
}
