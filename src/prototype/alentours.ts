import { architecture, emprise, type Architecture } from './architecture.ts'
import { logement } from './voisins.ts'
import { emprises, libre, type Emplacement } from './implantation.ts'
import { faune, lisieres, paturerParcelle, reculHabitat, type Pre } from './pres.ts'
import type { Rail } from './reseau.ts'
import type { Univers } from './univers.ts'

export const toits = { bleu: 0x398caa, orange: 0xf58344, menthe: 0x20968c, framboise: 0xc95257 }
const maisons = Object.keys(toits) as (keyof typeof toits)[]
type Modele = keyof typeof toits | 'sapin' | 'feuillu' | 'erable' | 'fleurs' | 'halte'
  | 'immeuble' | 'tour' | 'pavillon' | 'chalet' | 'grange' | 'champ' | 'champVert' | 'pic' | 'colline'
export const habitation = (m: Modele) =>
  m in toits || ['immeuble', 'tour', 'pavillon', 'chalet', 'grange'].includes(m)
export const culture = (m: Modele) => m === 'champ' || m === 'champVert'
export const relief = (m: Modele) => m === 'pic' || m === 'colline'
export type Decor = Emplacement & { modele: Modele; bati?: Architecture; logement?: string; taille: number; angle: number }
type Terrain = { obstacles: Emplacement[]; arbres: (Emplacement & { seuil: number })[]; maisons: Emplacement[] }
type Parcelle = ReturnType<typeof creerParcelle>

const partCultivable = 0.48
const cote = 128
const portee = 360
const voisinage = Math.ceil(portee / cote)
const cle = (i: number, j: number) => `${i}:${j}`

// Chaque parcelle a son propre tirage, indépendant de l’ordre des rails et du zoom.
function tirage(i: number, j: number, sel = 0) {
  let graine = Math.imul(i, 0x9e3779b1) + Math.imul(j, 0x85ebca77) + sel
  graine ^= graine >>> 16
  return () => {
    graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0
    return graine / 2 ** 32
  }
}

function creerParcelle(i: number, j: number) {
  const hasard = tirage(i, j)
  const obstacles: Emplacement[] = [], voies: Emplacement[] = [], pres: Emplacement[] = []
  const provisoires: Emplacement[] = []
  return { i, j, obstacles, voies, pres, provisoires, hasard, niveau: hasard() * 100, choix: hasard() }
}

// Même les candidats masqués réservent leur place : densifier ne déplace rien.
function peupler(
  parcelle: Parcelle, densite: number, resultat: Decor[], univers: Univers, terrain: Terrain,
) {
  const { i, j, obstacles, provisoires, hasard, niveau, choix } = parcelle
  const candidats: Emplacement[] = []
  function proposer(modele: Modele, taille: number, rayon: number, seuil: number, rotation?: number) {
    // Laisser tout le volume dans la parcelle : deux voisines ne se repoussent jamais.
    const bati = habitation(modele) ? architecture(i, j, univers, modele) : undefined
    if (bati) {
      const { demiLargeur, demiProfondeur } = emprise(bati)
      rayon = Math.ceil(Math.hypot(demiLargeur, demiProfondeur))
      taille = 1
    }
    rayon *= taille
    const marge = rayon + 2
    const angle = rotation ?? (hasard() - 0.5) * 1.6
    for (let essai = 0; essai < 5; essai++) {
      const x = i * cote + marge + hasard() * (cote - 2 * marge)
      const z = j * cote + marge + hasard() * (cote - 2 * marge)
      if (!libre(candidats, x, z, rayon + 3)) continue
      candidats.push({ x, z, rayon })
      // Plus un volume est haut, plus on le recule du bord de la voie.
      const recul = modele === 'pic' ? 46 : modele === 'tour' ? 52 : bati && bati.n >= 3 ? 32 :
        modele === 'fleurs' ? 4 : 16
      if (libre(obstacles, x, z, rayon + recul)) {
        if (bati || relief(modele)) terrain.obstacles.push({ x, z, rayon })
        if (bati) terrain.maisons.push({ x, z, rayon })
        if (modele === 'sapin' || modele === 'feuillu' || modele === 'erable')
          terrain.arbres.push({ x, z, rayon, seuil })
        if (seuil < densite && libre(provisoires, x, z, rayon + recul))
          resultat.push({ x, z, rayon, modele, taille, angle, ...(bati && { bati }),
            ...(habitation(modele) && { logement: logement(univers, 'parcelle', i, j) }) })
      }
      break
    }
  }

  if (univers === 'ville' || univers === 'peripherie') {
    // Les façades suivent les axes des rues. Les pavillons ont plus de jardin.
    const ville = univers === 'ville'
    const orientation = Math.floor(hasard() * 4) * Math.PI / 2
    if (ville || choix < 0.74) {
      const immeuble = ville ? (choix < 0.12 ? 'tour' : 'immeuble') :
        choix < 0.15 ? 'immeuble' : 'pavillon'
      proposer(immeuble, 0.87 + hasard() * 0.22, 36, niveau * (ville ? 0.68 : 0.9), orientation)
    }
    proposer('feuillu', 0.55 + hasard() * 0.25, 25, hasard() * 100)
    if (!ville) proposer('fleurs', 0.85, 16, hasard() * 100)
    return
  }
  if (univers === 'montagne') {
    // Le socle entier reste hors du gabarit : le fond de vallée est toujours
    // de niveau, y compris au pied d’un pont ou pendant un aperçu.
    if (choix < 0.38) proposer('pic', 0.68 + hasard() * 0.31, 62, niveau * 0.7)
    else if (choix < 0.63) proposer('colline', 0.72 + hasard() * 0.34, 58, niveau * 0.75)
    else if (choix < 0.85) proposer('chalet', 0.85 + hasard() * 0.18, 36, niveau)
    for (let k = 0; k < 4; k++) proposer('sapin', 0.5 + hasard() * 0.63, 20, hasard() * 90)
    return
  }
  if (univers === 'campagne') {
    if (choix >= partCultivable && choix < 0.61) proposer('grange', 0.9 + hasard() * 0.16, 36, niveau)
  } else if (choix < 0.22) {
    proposer(maisons[Math.floor(hasard() * maisons.length)], 0.82 + hasard() * 0.21, 36, niveau)
  }
  const nombre = 1 + Math.floor(hasard() * 3)
  for (let k = 0; k < nombre; k++) {
    const t = hasard()
    const essence = t < 0.55 ? 'sapin' : t < 0.9 ? 'feuillu' : 'erable'
    const taille = (k === 0 ? 0.8 : 0.54) + hasard() * 0.29
    proposer(essence, taille, essence === 'sapin' ? 20 : 25, k === 0 ? niveau : hasard() * 100)
  }
  proposer('fleurs', 0.7 + hasard() * 0.26, 16, hasard() * 100)
}

// Un seul champ sur deux cases agricoles voisines. Un carré isolé reste en herbe.
// Essayer les deux axes du plateau, sans décaler ni rogner le champ pour le faire tenir.
function regrouper(p: Parcelle, parcelles: Map<string, Parcelle>): (Decor & { seuil: number }) | undefined {
  if (p.choix >= partCultivable) return
  const rayon = 100
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const q = parcelles.get(cle(p.i + dx, p.j + dz))
    if (!q || q.choix >= partCultivable) continue
    const x = (p.i + 0.5 + dx / 2) * cote, z = (p.j + 0.5 + dz / 2) * cote
    // Le centre est sur la limite commune : vérifier les voisins des deux côtés.
    if (!libre(p.obstacles, x, z, rayon + 4) || !libre(q.obstacles, x, z, rayon + 4)) continue
    const modele = p.hasard() < 0.45 ? 'champVert' : 'champ'
    const angle = dz * Math.PI / 2 + (p.hasard() < 0.5 ? 0 : Math.PI)
    const seuil = Math.min(p.niveau, q.niveau) * 0.7
    return { x, z, rayon, modele, taille: 1, angle, seuil }
  }
}

// Suivre les voies réellement posées, sans remplir le rectangle entre deux tronçons
// éloignés. Un aperçu dégage le passage, mais ne fait pas pousser un quartier.
export function alentours(
  rails: Rail[], apercu: Rail[], reserves: Emplacement[], densite: number, univers: Univers = 'village',
  echelle = 1, deplaces: Emplacement[] = [],
) {
  const resultat: Decor[] = [], pres: Pre[] = []
  if (!rails.length || densite <= 0) return []
  const voies = emprises(rails, true, echelle)
  const parcelles = new Map<string, Parcelle>()
  // Tester la distance au centre de chaque parcelle : une courte peut révéler
  // un bosquet avant même de franchir la limite de sa case.
  for (const p of voies) {
    const a = Math.floor(p.x / cote), b = Math.floor(p.z / cote)
    for (let dx = -voisinage; dx <= voisinage; dx++)
      for (let dz = -voisinage; dz <= voisinage; dz++) {
        const i = a + dx, j = b + dz
        const x = (i + 0.5) * cote, z = (j + 0.5) * cote
        if ((x - p.x) ** 2 + (z - p.z) ** 2 >= portee ** 2) continue
        const id = cle(i, j)
        if (!parcelles.has(id)) parcelles.set(id, creerParcelle(i, j))
      }
  }

  // Même les champs ont un rayon inférieur au côté d’une parcelle.
  function reserver(p: Emplacement, groupe?: 'voies' | 'pres' | 'provisoires') {
    const a = Math.floor(p.x / cote), b = Math.floor(p.z / cote)
    for (let dx = -1; dx <= 1; dx++)
      for (let dz = -1; dz <= 1; dz++) {
        const parcelle = parcelles.get(cle(a + dx, b + dz))
        if (!parcelle) continue
        if (groupe !== 'provisoires') parcelle.obstacles.push(p)
        if (groupe) parcelle[groupe].push(p)
      }
  }
  const ordre = [...parcelles.values()].sort((a, b) => a.i - b.i || a.j - b.j)
  for (const p of voies) reserver(p, 'voies')
  for (const p of reserves) reserver(p)
  const provisoires = emprises(apercu, true, echelle).concat(deplaces)
  if (univers === 'campagne') {
    // Réserver avant de filtrer : un aperçu masque un champ entier sans déplacer les autres.
    for (const parcelle of ordre) {
      const duo = regrouper(parcelle, parcelles)
      if (!duo) continue
      const { seuil, ...champ } = duo
      reserver(champ)
      if (seuil < densite && libre(provisoires, champ.x, champ.z, champ.rayon + 4)) resultat.push(champ)
    }
  }
  for (const p of provisoires) reserver(p, 'provisoires')
  const terrain: Terrain = { obstacles: [], arbres: [], maisons: [] }
  for (const parcelle of ordre) peupler(parcelle, densite, resultat, univers, terrain)
  for (const p of terrain.obstacles) reserver(p)
  // Les prés partagent les parcelles du décor, mais avec leur propre tirage :
  // les arbres et les maisons ne changent pas de modèle à l’arrivée d’un animal.
  for (const parcelle of ordre) {
    const { i, j, voies } = parcelle
    if (!voies.length) continue
    const lot = paturerParcelle(parcelle, cote, univers, tirage(i, j, faune[univers].graine))
    if (!lot) continue
    for (const p of lot.pres) reserver(p, 'pres')
    if (lot.seuil < densite && lot.pres.every((p) => libre(parcelle.provisoires, p.x, p.z, p.rayon + 4)))
      pres.push(...lot.pres)
  }
  // Les lisières viennent après les prés : elles ne repoussent jamais un troupeau.
  const caseDe = (x: number, z: number) => parcelles.get(cle(Math.floor(x / cote), Math.floor(z / cote)))
  const sauvages = lisieres(terrain.arbres, univers, reserves.concat(terrain.maisons), tirage, caseDe)
  for (const { pre, seuil, arbre } of sauvages) {
    if (seuil < densite && libre(provisoires, arbre.x, arbre.z, arbre.rayon + 16) &&
      libre(provisoires, pre.x, pre.z, pre.rayon + 4) &&
      libre(deplaces, pre.x, pre.z, pre.rayon + reculHabitat)) {
      pres.push(pre)
      reserver(pre, 'pres')
    }
  }
  // Seuls arbres et bouquets peuvent céder la place à un pré.
  const visibles = resultat.filter(({ x, z, rayon }) => {
    const voisins = caseDe(x, z)!
    return libre(voisins.pres, x, z, rayon)
  })
  return [...visibles, ...pres]
}
