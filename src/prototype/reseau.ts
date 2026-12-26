import {
  direction,
  oblique,
  pas,
  pieces,
  type Famille,
  type Piece,
  type Point,
  type Port,
  type Pose,
  type Trajet,
} from './gamme.ts'
export * from './gamme.ts'

export type Rail = Pose & { piece: Piece; miroir: boolean; voie?: number; passage?: true }
export type Bout = Port & { rail: Rail }

export function monde(rail: Rail, pose: Pose): Pose {
  const d = direction(rail.cap)
  const signe = rail.miroir ? -1 : 1
  return {
    x: rail.x + d.y * pose.x * signe + d.x * pose.y,
    y: rail.y + d.y * pose.y - d.x * pose.x * signe,
    cap: rail.cap + signe * pose.cap,
    z: pose.z,
    pente: pose.pente,
  }
}
export function bouts(rail: Rail): Bout[] {
  return rail.piece.ports.map((p) => ({ ...p, ...monde(rail, p), rail }))
}
// Ne rattraper que l'erreur numérique des rotations, jamais un défaut de conception.
export const memePoint = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) < 1e-7
const faceAFace = (a: Pose, b: Pose) => memePoint(a, b) && Math.abs((a.cap - b.cap) % 360) === 180
export const accoles = (a: Bout, b: Bout) => faceAFace(a, b) && a.tenon !== b.tenon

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

// Si les deux bouts ont le même type, seule la pièce à poser change.
// Aucun rail déjà posé ne change de longueur, de position ou de référence.
function fermer(rail: Rail, entree: Port, libres: Bout[]): Rail {
  const { piece } = rail
  if (piece.ports.length !== 2) return rail
  const sortie = bouts(rail).find((p) => p.nom !== entree.nom)!
  if (!libres.some((b) => faceAFace(b, sortie) && b.tenon === sortie.tenon)) return rail
  const variante = pieces.find(
    (p) =>
      p.famille === piece.famille &&
      p.diagonale === piece.diagonale &&
      p.fermeture &&
      p.ports[0].tenon === entree.tenon,
  )!
  return { ...rail, piece: variante }
}

// Le catalogue montre une carte par famille. Chaque possibilité correspond à
// une référence physique de la gamme, y compris les diagonales et fermetures.
export function options(famille: Famille, cible?: Bout, libres: Bout[] = [], inclureDoubles = false): Rail[] {
  const liste: Rail[] = []
  for (const piece of pieces) {
    if (piece.famille !== famille || (piece.fermeture && !inclureDoubles)) continue
    const faces = piece.reversible ? [false, true] : [false]
    if (!cible) {
      if (piece.ports[0].tenon) continue
      for (const miroir of faces)
        for (let i = 0; i < 4; i++) {
          const cap = 90 + 90 * i + (piece.diagonale ? 45 : 0)
          liste.push({ x: 0, y: 0, cap, piece, miroir })
        }
      continue
    }
    for (const port of piece.ports) {
      // Avec un stock limité, un double peut aussi servir au milieu d'un raccord.
      // Une droite à deux embouts identiques n'a qu'une pose distincte.
      if (piece.fermeture && famille !== 'virage' && port.nom === 'B') continue
      if (port.tenon === cible.tenon || oblique(cible.cap - port.cap) !== piece.diagonale) continue
      for (const miroir of faces) liste.push(fermer(aligner(piece, cible, port, miroir), port, libres))
    }
  }
  return liste
}

// Le réglage appartient à l'exemplaire, jamais à la référence partagée.
export function estAiguillage(r: Rail) {
  return r.piece.trajets.length > 1 && r.piece.trajets.every((t) => t.de.nom === 'A')
}
export function voieActive(r: Rail, entree = 'A'): Trajet {
  if (entree === 'A' && estAiguillage(r)) return r.piece.trajets[r.voie ?? 0]
  return r.piece.trajets.find((t) => t.de.nom === entree || t.vers.nom === entree)!
}

export function exemple(modele: 'lac' | 'huit' | 'boucle' | 'pont' | 'village'): Rail[] {
  const rails: Rail[] = []
  // Utiliser les mêmes variantes que le menu +, en imposant le cap de sortie.
  function ajouter(cible: Bout, famille: Famille, angle = 0) {
    for (const rail of options(famille, cible, connexions(rails).libres)) {
      const ports = bouts(rail)
      if (famille === 'deux' && !accoles(cible, ports[0])) continue
      const sortie = ports.find((b) => (b.cap - cible.cap - angle) % 360 === 0)
      if (!sortie) continue
      rails.push(rail)
      return { sortie, branche: ports[1] }
    }
    throw new Error(`Impossible de poser ${famille} vers ${cible.cap + angle}°`)
  }
  function tourner(bout: Bout, angle: number, nombre: number) {
    for (let i = 0; i < nombre; i++) bout = ajouter(bout, 'virage', angle).sortie
    return bout
  }
  if (modele === 'pont') {
    // Un huit sans croisement à niveau. Trois droites passent sous l’arche.
    const pont = { ...options('pont')[0], x: -4 * pas }
    rails.push(pont)
    let bout = bouts(pont)[1]
    bout = tourner(bout, 45, 4)
    bout = ajouter(bout, 'courte').sortie
    bout = tourner(bout, 45, 2)
    for (let i = 0; i < 3; i++) bout = ajouter(bout, 'droite').sortie
    bout = tourner(bout, -45, 2)
    bout = ajouter(bout, 'courte').sortie
    tourner(bout, -45, 4)
  } else if (modele === 'lac' || modele === 'village') {
    const premier = { ...options('droite')[0], x: -2 * pas, y: 3 * pas }
    rails.push(premier)
    const [gauche, droite] = bouts(premier)
    const bas = tourner(ajouter(droite, 'droite').sortie, 45, 4)
    tourner(gauche, -45, 4)
    if (modele === 'village') {
      const suite = ajouter(bas, 'droite').sortie
      suite.rail.passage = true
      ajouter(suite, 'droite')
    }
  } else {
    const centre = { ...options('croisement').find((r) => r.cap === 315)!, x: pas, y: -pas }
    rails.push(centre)
    for (const debut of bouts(centre).filter((p) => p.tenon)) {
      const angle = debut.nom === 'B' ? -45 : 45
      let bout = ajouter(debut, 'courte').sortie
      bout = tourner(bout, angle, 1)
      const { sortie, branche } = ajouter(bout, modele === 'boucle' ? 'deux' : 'virage', angle)
      ajouter(tourner(sortie, angle, 4), 'courte')
      if (modele === 'boucle') {
        let haut = tourner(branche, -angle, 4)
        if (angle < 0) for (let i = 0; i < 3; i++) haut = ajouter(haut, 'longue').sortie
        for (let i = 0; i < (angle < 0 ? 1 : 2); i++) haut = ajouter(haut, 'courte').sortie
      }
    }
  }
  return rails
}
