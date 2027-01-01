import { accoles, bouts, direction, oblique, options, pas, ponts, poses, type Bout, type Rail } from '../reseau.ts'
import type { Hasard } from './hasard.ts'

// Travailler en pas de la trame (une diagonale vaut un pas sur chaque axe).
// Un virage 45° consomme un pas sur chacune de ses deux tangentes.
const axes = Array.from({ length: 8 }, (_, i) => {
  const d = direction(i * 45)
  return { x: Math.round(d.x), y: Math.round(d.y), cap: i * 45 }
})
const cap = (angle: number) => ((angle / 45) % 8 + 8) % 8
const caseDe = (mm: number) => Math.round(mm / pas)
type Axe = typeof axes[number]
type Ligne = {
  axes: Axe[]
  pas: number[]
  score: number
  exploration: number
  pont?: { index: number; avant: number; large: boolean }
}

// Des suites de virages, pas des circuits tout faits : leurs droites seront
// calculées pour les deux aiguillages choisis, quelle que soit leur distance.
function courbes(depart: number) {
  const suites: Axe[][][] = Array.from({ length: 8 }, () => [])
  function tourner(liste: Axe[], precedent: number, sens: number, suite: number, inflexions: number) {
    suites[precedent].push(liste)
    if (liste.length >= 9) return
    for (const signe of [-1, 1]) {
      const n = signe === sens ? suite + 1 : 1
      const changements = inflexions + Number(!!sens && sens !== signe)
      if (n > 4 || changements > 2) continue
      const suivant = (precedent + signe + 8) % 8
      tourner([...liste, axes[suivant]], suivant, signe, n, changements)
    }
  }
  tourner([axes[depart]], depart, 0, 0, 0)
  return suites
}
const formes = axes.map((_, i) => courbes(i))

// Préfiltre bon marché des obstacles. Une droite peut se franchir sur
// un pont. Un croisement, un aiguillage ou un passage à niveau, non.
// Seules les empreintes réelles du catalogue valideront le résultat.
export function terrain(rails: Rail[]) {
  const sol = new Map<number, Map<number, number>>()
  function inscrire(x: number, y: number, axe: number) {
    if (!sol.has(x)) sol.set(x, new Map())
    const colonne = sol.get(x)!
    colonne.set(y, (colonne.get(y) ?? axe) === axe ? axe : -1)
  }
  for (const r of rails) {
    const ports = bouts(r)
    const droite = !r.passage && ['courte', 'droite', 'longue'].includes(r.piece.famille)
    const axe = droite ? cap(r.cap) % 4 : -1
    for (const p of ports) inscrire(caseDe(p.x), caseDe(p.y), axe)
    const [a, b] = ports
    const n = Math.max(Math.abs(caseDe(b.x - a.x)), Math.abs(caseDe(b.y - a.y)))
    const d = axes[cap(r.cap)]
    for (let i = 1; i < n; i++) inscrire(caseDe(a.x) + i * d.x, caseDe(a.y) + i * d.y, axe)
  }
  // Le voisinage des voies n'est pas interdit : il sert à distinguer
  // une exploration d'un simple décalage parallèle à l'ancien tracé.
  const proches = new Map<number, Set<number>>()
  for (const [x, colonne] of sol) {
    for (let i = x - 3; i <= x + 3; i++) {
      if (!proches.has(i)) proches.set(i, new Set())
      const zone = proches.get(i)!
      for (const y of colonne.keys())
        for (let j = y - 3; j <= y + 3; j++) zone.add(j)
    }
  }
  return {
    obstacle: (x: number, y: number) => sol.get(x)?.get(y),
    proche: (x: number, y: number) => proches.get(x)?.has(y),
  }
}
export type Terrain = ReturnType<typeof terrain>

function explorer(debut: Bout, ligne: Ligne, sol: Terrain) {
  let x = caseDe(debut.x), y = caseDe(debut.y)
  if (sol.obstacle(x, y) !== undefined) return false
  const dernier = ligne.axes.length - 1
  for (const [i, d] of ligne.axes.entries()) {
    const depart = Number(i > 0)
    const n = depart + ligne.pas[i] + Number(i < dernier)
    for (let j = 1; j <= n; j++) {
      x += d.x
      y += d.y
      if (!sol.proche(x, y)) ligne.exploration++
      const obstacle = sol.obstacle(x, y)
      if (obstacle === undefined) continue
      if (obstacle < 0 || ligne.pont || obstacle === cap(d.cap) % 4) return false
      const large = obstacle % 2 !== cap(d.cap) % 2
      const rampe = (oblique(d.cap) ? 3 : 4) + Number(large)
      const avant = j - depart - rampe
      if (avant < 0 || avant + 2 * rampe > ligne.pas[i]) return false
      ligne.pont = { index: i, avant, large }
    }
  }
  return true
}

export function tracerDeviation(debut: Bout, fin: Bout, sol: Terrain, tirer: Hasard) {
  const dx = caseDe(fin.x - debut.x), dy = caseDe(fin.y - debut.y)
  const direct = Math.hypot(dx, dy)
  const envie = tirer(0, 2), detour = [1, 8, 15][envie]
  const possibilites: Ligne[] = []
  for (const suite of formes[cap(debut.cap)][cap(fin.cap + 180)]) {
    const dernier = suite.length - 1
    const longueurs = suite.map(() => 0)
    let x = dx, y = dy
    for (const [i, axe] of suite.entries()) {
      const n = Number(i > 0) + Number(i < dernier)
      x -= axe.x * n
      y -= axe.y * n
    }
    function essayer() {
      const longueur = 2 * dernier + longueurs.reduce((n, l) => n + l, 0)
      if (longueur > direct * 1.7 + 23 || longueur < 7) return
      const ligne: Ligne = { axes: suite, pas: longueurs, score: 0, exploration: 0 }
      if (!explorer(debut, ligne, sol)) return
      ligne.pas = [...longueurs]
      ligne.exploration /= longueur
      ligne.score = tirer(0, 9) + (ligne.pont ? 12 : 0) + ligne.exploration * 12
        - Math.abs(longueur - direct - detour) * .75
      possibilites.push(ligne)
    }
    // Résoudre les deux longueurs libres par projection sur les axes des
    // segments. Pas d'arrondi pour fermer : même un demi-pas est refusé.
    for (let tour = 0; tour < 3; tour++) {
      if (tour && dernier < 2) break
      if (tour) {
        const k = tirer(0, dernier), n = tirer(2, 8)
        longueurs[k] += n
        x -= suite[k].x * n
        y -= suite[k].y * n
      }
      if (!x && !y) essayer()
      for (let i = 0; i <= dernier; i++) {
        const a = suite[i]
        const reste = a.x * y - a.y * x
        if (!reste) {
          const n = a.x ? x * a.x : y * a.y
          if (n > 0) {
            longueurs[i] += n
            essayer()
            longueurs[i] -= n
          }
          continue
        }
        for (let j = i + 1; j <= dernier; j++) {
          const b = suite[j]
          const det = a.x * b.y - a.y * b.x
          if (!det) continue
          const u = (x * b.y - y * b.x) / det, v = reste / det
          if (u <= 0 || v <= 0 || !Number.isInteger(u) || !Number.isInteger(v)) continue
          longueurs[i] += u
          longueurs[j] += v
          essayer()
          longueurs[i] -= u
          longueurs[j] -= v
        }
      }
    }
  }
  return possibilites.sort((a, b) => b.score - a.score)
}

const larges = ponts.filter(p => {
  const { arche, a, b } = p.trajets[0].pont!.reglage
  return arche && !a && !b
})

// Matérialiser seulement les esquisses retenues. options() choisit le bon
// sens, la référence diagonale et, si nécessaire, le double de fermeture.
export function assembler(debut: Bout, fin: Bout, ligne: Ligne) {
  const rails: Rail[] = []
  let cible = debut
  function avancer(choix: Rail[], direction: number) {
    const sortie = choix.flatMap(bouts).find(b => (b.cap - direction) % 360 === 0)
    if (!sortie) return false
    cible = sortie
    rails.push(sortie.rail)
    return true
  }
  function droites(n: number) {
    while (n > 0) {
      const taille = n === 4 ? 2 : Math.min(n, 3)
      const famille = taille === 1 ? 'courte' : taille === 2 ? 'droite' : 'longue'
      if (!avancer(options(famille, cible, [fin]), cible.cap)) return false
      n -= taille
    }
    return true
  }
  for (const [i, d] of ligne.axes.entries()) {
    if (i && !avancer(options('virage', cible, [fin]), d.cap)) return
    let n = ligne.pas[i]
    if (ligne.pont?.index === i) {
      const { avant, large } = ligne.pont
      if (!droites(avant)) return
      const choix = large ? poses(larges, cible, [fin]) : options('pont', cible, [fin])
      if (!avancer(choix, d.cap)) return
      n -= avant + (oblique(d.cap) ? 6 : 8) + (large ? 2 : 0)
    }
    if (!droites(n)) return
  }
  if (accoles(cible, fin)) return rails
}
