import type { Itineraire, Sol } from './chemins.ts'
import type { Emplacement } from './implantation.ts'
import type { Univers } from './univers.ts'
import { souterrains } from './souterrains.ts'

// Chaussée : 12 mm de part et d'autre. Piste : 6,5 mm. Les axes à
// 30 mm laissent donc environ 11,5 mm d'herbe sur une ligne droite.
const pas = 6, ecart = 30, minimum = 120
const distance = (a: Sol, b: Sol) => Math.hypot(a.x - b.x, a.z - b.z)

// Un pas maximal dans les courbes et les lignes droites, quelle que soit la
// résolution de la voirie. Les deux extrémités restent à leur place.
function jalons(points: Sol[]) {
  const ligne: Sol[] = [points[0]]
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const n = Math.ceil(distance(a, b) / pas)
    for (let j = 1; j <= n; j++)
      ligne.push({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n })
  }
  return ligne
}

// Le côté extérieur d'un coude s'allonge, le côté intérieur peut se
// replier. Ne jamais essayer de rattraper ce dernier en coupant le virage.
function parallele(axe: Sol[], cote: number) {
  return axe.map((p, i) => {
    const a = axe[Math.max(0, i - 3)], b = axe[Math.min(i + 3, axe.length - 1)]
    const k = cote * ecart / (distance(a, b) || 1)
    return { x: p.x - k * (b.z - a.z), z: p.z + k * (b.x - a.x) }
  })
}

// L'implantation est facultative : seule la végétation peut céder la place.
// Indexer localement les emprises avant de comparer les deux bas-côtés.
function degagement(obstacles: Emplacement[], rues: Itineraire[], axes: Sol[][]) {
  type Zone = Emplacement & { axe?: Sol[] }
  const cases = new Map<number, Zone[]>()
  const cellule = (x: number) => Math.floor(x / 50)
  function reserver(p: Sol, rayon: number, axe?: Sol[]) {
    const obstacle = { x: p.x, z: p.z, rayon, axe }
    for (let i = cellule(p.x - rayon); i <= cellule(p.x + rayon); i++)
      for (let j = cellule(p.z - rayon); j <= cellule(p.z + rayon); j++) {
        const cle = i + j * 65536
        if (!cases.has(cle)) cases.set(cle, [])
        cases.get(cle)!.push(obstacle)
      }
  }
  // Inclure la largeur du ruban et une marge pour les intervalles entre jalons.
  for (const p of obstacles) reserver(p, p.rayon + 11)
  for (const rue of rues) {
    if (rue.liaison) {
      for (const p of rue.points) reserver(p, 32)
    } else if (!rue.route && rue.points.length) {
      for (const p of jalons(rue.points)) reserver(p, 16)
    }
  }
  // Un biseau peut rejoindre une chaussée plate, pas traverser le muret
  // ou déboucher dans le vide au-dessus d’une rampe.
  for (const { points } of souterrains(rues).passages)
    for (const [i, p] of points.entries())
      if (p.y < 0 || points[i - 1]?.y < 0 || points[i + 1]?.y < 0) reserver(p, 23)
  for (const axe of axes) for (const p of axe) reserver(p, 26, axe)
  // Les raccords seuls peuvent toucher le bord de leur propre rue.
  function libre(p: Sol, raccord?: Sol[]) {
    return !cases.get(cellule(p.x) + 65536 * cellule(p.z))
      ?.some((q) => (!raccord || q.axe !== raccord) &&
        (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < q.rayon ** 2)
  }
  return { reserver, libre }
}

function longueur(points: Sol[]) {
  let total = 0
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i])
  return total
}

// Le corps de piste reste séparé par de l'herbe. Seuls les biseaux
// rejoignent le bord de la chaussée, à l'écart des carrefours et allées.
const biseau = [11, 13, 17, 22, 27, 29]
export const sectionSeparee = (points: Sol[]) => points.slice(biseau.length, -biseau.length)

type Controle = ReturnType<typeof degagement>['libre']

function raccorder(axe: Sol[], ligne: Sol[], debut: number, fin: number, libre: Controle) {
  function bout(i: number, sens: number) {
    const points: Sol[] = []
    for (const [k, d] of biseau.entries()) {
      const j = i + k * sens
      const a = axe[j], b = ligne[j]
      const p = { x: a.x + (b.x - a.x) * d / ecart, z: a.z + (b.z - a.z) * d / ecart }
      if (!libre(p, axe)) return
      points.push(p)
    }
    return points
  }

  let entree, sortie
  // Décaler les raccords vers l'intérieur si un coin de bâtiment les gêne.
  while (fin - debut >= 20) {
    entree ??= bout(debut, 1)
    if (!entree) { debut++; continue }
    sortie = bout(fin - 1, -1)
    if (!sortie) { fin--; continue }
    const corps = ligne.slice(debut + biseau.length, fin - biseau.length)
    // Adoucir les raccords et les coudes avant le dernier contrôle d'emprise.
    const points = [...entree, ...corps, ...sortie.reverse()].map((p, i, liste) => {
      const a = liste[i - 1], b = liste[i + 1]
      return a && b ? { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 } : p
    })
    return { points, debut, fin }
  }
}

function* portions(axe: Sol[], ligne: Sol[], libre: Controle) {
  let debut = 0
  for (let i = 0; i <= ligne.length; i++) {
    const p = ligne[i], q = ligne[i - 1]
    const occupe = !p || !libre(p)
    if (!occupe) {
      if (!q) continue
      const dx = axe[i].x - axe[i - 1].x, dz = axe[i].z - axe[i - 1].z
      const avance = (p.x - q.x) * dx + (p.z - q.z) * dz
      if (avance > 0.25 * (dx ** 2 + dz ** 2) && distance(p, q) <= 14) continue
    }
    const piste = raccorder(axe, ligne, debut, i, libre)
    if (piste && longueur(sectionSeparee(piste.points)) >= 60) yield piste
    debut = occupe ? i + 1 : i
  }
}

// Part maximale de la longueur de voirie, et non une chance par rue :
// une piste ne doit pas recouvrir à elle seule tout un petit village.
const part = { ville: 0.32, peripherie: 0.25, village: 0.19, campagne: 0.12, montagne: 0.1 }

export function pistes(rues: Itineraire[], obstacles: Emplacement[], gares: Sol[], univers: Univers) {
  const routes = rues.filter((r) => r.route && !r.liaison && r.points.length > 1)
  const axes = routes.map((r) => jalons(r.points))
  const limite = Math.min(8, Math.floor(axes.length / 2))
  let budget = axes.reduce((s, axe) => s + longueur(axe), 0) * part[univers]
  if (!limite || budget < minimum) return []
  const { libre, reserver } = degagement(obstacles, rues, axes)
  const candidats: { axe: Sol[]; points: Sol[]; debut: number; fin: number; taille: number; score: number }[] = []
  for (const axe of axes) {
    if (longueur(axe) < 140) continue
    for (const cote of [1, -1]) {
      for (const { points, debut, fin } of portions(axe, parallele(axe, cote), libre)) {
        const taille = longueur(points)
        if (taille < minimum || taille > budget) continue
        const gare = gares.some((g) => distance(g, points[0]) < 110 || distance(g, points.at(-1)!) < 110)
        candidats.push({ axe, points, debut, fin, taille, score: Math.min(350, taille) + (gare ? 250 : 0) })
      }
    }
  }
  const resultat: Itineraire[] = []
  const equipes = new Set<Sol[]>()
  for (const { axe, points, debut, fin, taille } of candidats.sort((a, b) => b.score - a.score)) {
    if (budget < minimum || resultat.length >= limite) break
    if (taille > budget || equipes.has(axe)) continue
    // Les pistes déjà retenues sont maintenant des obstacles elles aussi.
    if (!points.every((p, i) => {
      const raccord = i < biseau.length || i >= points.length - biseau.length
      return libre(p, raccord ? axe : undefined)
    })) continue
    // Conserver la rue d’origine et les deux raccords exacts. Si la rue est
    // ensuite coupée par une trémie, on ne devine pas de jonction à proximité.
    const rue = routes[axes.indexOf(axe)].points
    const via = [...axe.slice(0, debut + 1), ...points, ...axe.slice(fin - 1)]
    resultat.push({ route: false, piste: true, points, detour: { rue, via } })
    equipes.add(axe)
    for (const p of points) reserver(p, 25)
    budget -= taille
  }
  return resultat
}
