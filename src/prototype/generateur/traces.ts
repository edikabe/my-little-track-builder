import { pas, piecesDeBase, type Rail } from '../reseau.ts'
import { melanger, type Hasard } from './hasard.ts'

// Esquisse en pas de 50 mm. Chaque rangée et chaque colonne ne portent
// qu'un seul segment : jamais de superposition, mais des intersections à 90°.
type Point = [number, number]
type Segment = { origine: Point; cap: number; longueur: number }
type Reservation = { debut: number; fin: number; rail?: Rail }

function coordonnees(n: number, tirer: Hasard) {
  let x = 0
  const positions = Array.from({ length: n }, () => (x += tirer(7, 11)))
  const milieu = Math.round((positions[0] + x) / 2)
  return melanger(positions.map(v => v - milieu), tirer)
}

function esquisse(tirer: Hasard): Segment[] {
  const n = tirer(3, 6)
  const xs = coordonnees(n, tirer), ys = coordonnees(n, tirer)
  const points: Point[] = []
  for (let i = 0; i < n; i++) points.push([xs[i], ys[i]], [xs[(i + 1) % n], ys[i]])
  return points.map((origine, i) => {
    const [x, y] = points[(i + 1) % points.length]
    const dx = x - origine[0], dy = y - origine[1]
    return { origine, cap: dx > 0 ? 90 : dx < 0 ? 270 : dy > 0 ? 0 : 180, longueur: Math.abs(dx || dy) }
  })
}

function avancer([x, y]: Point, cap: number, n: number): Point {
  const angle = cap * Math.PI / 180
  return [x + n * Math.round(Math.sin(angle)), y + n * Math.round(Math.cos(angle))]
}

const catalogue = new Map(piecesDeBase.map(p => [p.id, p]))
function rail(id: string, [x, y]: Point, cap: number, miroir = false): Rail {
  return { piece: catalogue.get(id)!, x: x * pas, y: y * pas, cap, miroir }
}

function droites(liste: Rail[], p: Point, cap: number, longueur: number) {
  const ids = cap % 90 ? ['', 'DRT-D1', 'DRT-D2', 'DRT-D3'] : ['', 'DRT-050', 'DRT-100', 'DRT-150']
  while (longueur > 0) {
    const n = longueur === 4 ? 2 : Math.min(longueur, 3)
    liste.push(rail(ids[n], p, cap))
    p = avancer(p, cap, n)
    longueur -= n
  }
}

// Deux courbes à 45° consomment trois pas de chaque côté du sommet.
// Chaque pas de recul supplémentaire insère une droite diagonale entre elles.
function angle(liste: Rail[], avant: Segment, apres: Segment, recul: number) {
  const c = apres.origine
  const droite = (apres.cap - avant.cap + 360) % 360 === 90
  const depart = avancer(c, avant.cap, -recul)
  liste.push(rail('CRB-45', depart, avant.cap, !droite))
  const diagonale = avant.cap + (droite ? 45 : -45)
  const milieu = avancer(avancer(depart, avant.cap, 1), diagonale, 1)
  droites(liste, milieu, diagonale, recul - 3)
  // La seconde courbe est parcourue depuis sa diagonale, donc en sens inverse.
  liste.push(rail('CRB-45-MF', avancer(c, apres.cap, recul), (apres.cap + 180) % 360, droite))
}

// Chaque réservation est centrée au point de rencontre. Si le pont ne
// rentre pas, les deux trajets partagent une seule pièce de croisement.
function intersections(segments: Segment[], reculs: number[], tirer: Hasard) {
  const places: Reservation[][] = segments.map(() => [])
  const place = (i: number, d: number) =>
    Math.min(d - reculs[i], segments[i].longueur - d - reculs[(i + 1) % segments.length])
  for (let i = 0; i < segments.length; i += 2) {
    const h = segments[i]
    for (let j = 1; j < segments.length; j += 2) {
      const v = segments[j]
      const centre: Point = [v.origine[0], h.origine[1]]
      const x = (centre[0] - h.origine[0]) * (h.cap === 90 ? 1 : -1)
      const y = (centre[1] - v.origine[1]) * (v.cap === 0 ? 1 : -1)
      if (x <= 0 || y <= 0 || x >= h.longueur || y >= v.longueur) continue
      const axes = [[i, x], [j, y]].filter(([k, d]) => place(k, d) >= 4)
      if (axes.length && tirer(0, 3) !== 0) {
        const [k, d] = axes[tirer(0, axes.length - 1)]
        const cap = segments[k].cap
        const pont = rail('PONT-A', avancer(centre, cap, -4), cap)
        places[k].push({ debut: d - 4, fin: d + 4, rail: pont })
      } else {
        // A → B et G → D : les deux entrées sont femelles. L'axe secondaire
        // est à +90° du principal, quel que soit l'ordre de parcours.
        const cap = (v.cap - h.cap + 360) % 360 === 90 ? h.cap : v.cap
        const croisement = rail('CRO-90-A', avancer(centre, cap, -1), cap)
        places[i].push({ debut: x - 1, fin: x + 1, rail: croisement })
        places[j].push({ debut: y - 1, fin: y + 1 })
      }
    }
  }
  return places
}

export function tracer(tirer: Hasard): Rail[] | undefined {
  const segments = esquisse(tirer)
  const n = segments.length
  const precedent = (i: number) => segments[(i + n - 1) % n]
  const reculs = segments.map((s, i) =>
    tirer(3, Math.min(6, Math.floor(Math.min(s.longueur, precedent(i).longueur) / 2))))
  const places = intersections(segments, reculs, tirer)
  const liste: Rail[] = []
  for (const [i, s] of segments.entries()) {
    angle(liste, precedent(i), s, reculs[i])
    let pos = reculs[i]
    for (const p of places[i].sort((a, b) => a.debut - b.debut)) {
      if (p.debut < pos) return
      droites(liste, avancer(s.origine, s.cap, pos), s.cap, p.debut - pos)
      if (p.rail) liste.push(p.rail)
      pos = p.fin
    }
    const fin = s.longueur - reculs[(i + 1) % n]
    if (pos > fin) return
    droites(liste, avancer(s.origine, s.cap, pos), s.cap, fin - pos)
  }
  return liste
}
