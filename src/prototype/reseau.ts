// Prototype : peut-on construire un réseau en ne choisissant qu’une pièce et un raccord ?
import catalogue from '../../docs/catalogue/pieces.json'

export const profil = catalogue.profilCible
export const rad = Math.PI / 180
export type Point = { x: number; y: number }
export type Pose = Point & { cap: number }
type Port = Pose & { nom: string; tenon: boolean }
export type Trajet = { de: Port; vers: Port; longueur: number; angle: number }
export type Piece = {
  id: string
  nom: string
  detail: string
  ports: Port[]
  trajets: Trajet[]
  reversible: boolean
}
export type Rail = Pose & { piece: Piece; miroir: boolean }
export type Bout = Port & { rail: Rail }

const references: Piece[] = catalogue.references.map((ref) => {
  const ports = Object.entries(ref.raccords).map(([nom, p]) => ({
    nom,
    x: p.x,
    y: p.y,
    cap: p.capDeg,
    tenon: p.type === 'tenon',
  }))
  const noms: Record<string, [string, string]> = {
    'CRO-90': ['Croisement', '90°'],
    'AIG-2-108': ['Aiguillage', '2 voies'],
    'AIG-3-144': ['Aiguillage', '3 voies'],
  }
  const [nom, detail] = noms[ref.id]
  return {
    id: ref.id,
    nom,
    detail,
    ports,
    reversible: ref.corps.facesRainurees === 2,
    trajets: ref.trajets.map((t) => ({
      de: ports.find((p) => p.nom === t.extremites[0])!,
      vers: ports.find((p) => p.nom === t.extremites[1])!,
      longueur: t.longueur,
      angle: 'angleDeg' in t ? Number(t.angleDeg) : 0,
    })),
  }
})

// Les pièces simples sont des esquisses de l’éditeur, pas des STL mesurés.
const simples: Piece[] = catalogue.piecesVirtuelles.map((p) => {
  const angle = p.angleDeg ?? 0
  const r = p.rayonAxe ?? 0
  const longueur = p.longueur ?? r * angle * rad
  const de = { nom: 'A', x: 0, y: 0, cap: 180, tenon: false }
  const vers = {
    nom: 'B',
    x: r * (1 - Math.cos(angle * rad)),
    y: r ? r * Math.sin(angle * rad) : longueur,
    cap: angle,
    tenon: true,
  }
  return {
    id: p.id,
    nom: p.nom,
    detail: r ? `${angle}° · R${r}` : `${longueur} mm`,
    reversible: !!r,
    ports: [de, vers],
    trajets: [{ de, vers, angle, longueur }],
  }
})
export const pieces = [...simples, ...references]
export const parId = (id: string) => pieces.find((p) => p.id === id)!

// Repère du catalogue (mm, cap horaire depuis +Y). Le rendu convertit Y en −Z.
export function direction(cap: number) {
  return { x: Math.sin(cap * rad), y: Math.cos(cap * rad) }
}
export function monde(rail: Rail, pose: Pose): Pose {
  const d = direction(rail.cap)
  const signe = rail.miroir ? -1 : 1
  return {
    x: rail.x + d.y * pose.x * signe + d.x * pose.y,
    y: rail.y + d.y * pose.y - d.x * pose.x * signe,
    cap: rail.cap + signe * pose.cap,
  }
}
export function surTrajet(t: Trajet, fraction: number): Pose {
  const debut = t.de.cap + 180
  const cap = debut + t.angle * fraction
  const a = direction(debut),
    b = direction(cap)
  const rayon = t.angle ? t.longueur / (t.angle * rad) : 0
  return {
    x: t.de.x + (rayon ? rayon * (a.y - b.y) : a.x * t.longueur * fraction),
    y: t.de.y + (rayon ? rayon * (b.x - a.x) : a.y * t.longueur * fraction),
    cap,
  }
}
export function bouts(rail: Rail): Bout[] {
  return rail.piece.ports.map((p) => ({ ...p, ...monde(rail, p), rail }))
}
export const memePoint = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 0.05
export const doubleMale = (a: Bout, b: Bout) =>
  !a.tenon && !b.tenon && [a, b].some((p) => p.rail.piece.id === 'AIG-3-144')
export const compatibles = (a: Bout, b: Bout) => a.tenon !== b.tenon || doubleMale(a, b)
export const accoles = (a: Bout, b: Bout) =>
  memePoint(a, b) && Math.cos((a.cap - b.cap) * rad) < -0.999999 && compatibles(a, b)

export function connexions(rails: Rail[]) {
  const tous = rails.flatMap(bouts)
  const liens = new Map<Bout, Bout>()
  for (const a of tous) {
    if (liens.has(a)) continue
    const b = tous.find((b) => b.rail !== a.rail && !liens.has(b) && accoles(a, b))
    if (b) {
      liens.set(a, b)
      liens.set(b, a)
    }
  }
  return { tous, liens, libres: tous.filter((b) => !liens.has(b)) }
}
export type Reseau = ReturnType<typeof connexions>

function aligner(piece: Piece, cible: Bout, port: Port, miroir: boolean): Rail {
  const cap = (cible.cap + 180 - (miroir ? -port.cap : port.cap)) % 360
  const rail = { x: 0, y: 0, piece, cap, miroir }
  const origine = monde(rail, port)
  return { ...rail, x: cible.x - origine.x, y: cible.y - origine.y }
}
export function options(piece: Piece, cible: Bout) {
  // Un raccord direct est proposé avant le double mâle amovible.
  const ports = [...piece.ports].sort((a, b) => Number(b.tenon) - Number(a.tenon))
  return ports.flatMap((port) => {
    const rail = aligner(piece, cible, port, false)
    if (!compatibles(cible, { ...port, rail })) return []
    return piece.reversible ? [rail, aligner(piece, cible, port, true)] : [rail]
  })
}

export function exemple(modele: 'lac' | 'huit'): Rail[] {
  const rails: Rail[] = []
  function prolonger(depart: Bout, id: string, n: number, miroir = false) {
    let cible = depart
    const piece = parId(id)
    for (let i = 0; i < n; i++) {
      const port = piece.ports.find((p) => p.tenon !== cible.tenon)!
      const rail = aligner(piece, cible, port, miroir)
      rails.push(rail)
      cible = bouts(rail).find((p) => p.nom !== port.nom)!
    }
    return cible
  }
  if (modele === 'lac') {
    const premier = { piece: parId('DRT-108'), x: -108, y: 110, cap: 90, miroir: false }
    rails.push(premier)
    const [gauche, droite] = bouts(premier)
    prolonger(prolonger(droite, 'DRT-108', 1), 'CRB-110-45', 4)
    prolonger(gauche, 'CRB-110-45', 4)
  } else {
    const centre = { piece: parId('CRO-90'), x: 0, y: 0, cap: -45, miroir: false }
    const milieu = monde(centre, { x: 0, y: 45, cap: 0 })
    centre.x = -milieu.x
    centre.y = -milieu.y
    rails.push(centre)
    for (const sortie of bouts(centre).filter((p) => p.tenon)) {
      const debut = prolonger(sortie, 'DRT-065', 1)
      const fin = prolonger(debut, 'CRB-110-45', 6, sortie.nom === 'B')
      prolonger(fin, 'DRT-065', 1)
    }
  }
  return rails
}
