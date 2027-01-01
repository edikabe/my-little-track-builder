import { accoles, bouts, direction, options, pas, type Bout, type Rail, type Reseau } from '../reseau.ts'
import type { Terrain } from './deviations.ts'
import { melanger, type Hasard } from './hasard.ts'

type Sortie = { entree: Bout; aiguillage: Rail; libre: Bout; degage: number; index: number }
type Paire = { a: Sortie; b: Sortie; score: number }

// Installer le tronc à l'une ou l'autre extrémité d'un rail, en laissant
// exactement son ancien trajet actif. L'autre branche reste à raccorder.
function bifurcations(rails: Rail[], reseau: Reseau, ports: Map<Rail, Bout[]>, sol: Terrain) {
  const possibles: Sortie[] = []
  for (const [index, ancien] of rails.entries()) {
    if (!index || ancien.passage || ancien.piece.fermeture) continue
    const extremites = ports.get(ancien)!
    const famille = ancien.piece.famille
    if (famille !== 'droite' && famille !== 'virage') continue
    const voie = famille === 'droite' ? 0 : 1
    for (const [i, entree] of extremites.entries()) {
      const amont = reseau.liens.get(entree)!, aval = reseau.liens.get(extremites[1 - i])!
      for (const r of options('deux', amont)) {
        const aiguillage = { ...r, voie }
        const branches = bouts(aiguillage)
        if (!accoles(branches[0], amont) || !accoles(branches[1 + voie], aval)) continue
        const libre = branches[2 - voie], d = direction(libre.cap)
        const x = Math.round(libre.x / pas), y = Math.round(libre.y / pas)
        // Même un virage commence par un pas de tangente dégagé.
        let degage = 0
        while (degage < 5 && sol.obstacle(x + degage * Math.round(d.x), y + degage * Math.round(d.y)) === undefined)
          degage++
        if (degage >= 2) possibles.push({ entree, aiguillage, libre, degage, index })
      }
    }
  }
  return possibles
}

// Compter les trajets de pièces, pas les contacts entre exemplaires.
// Ne pas tourner sur un croisement, ni passer d'une branche à l'autre
// d'un aiguillage sans emprunter le tronc.
function distances(depart: Bout, reseau: Reseau, ports: Map<Rail, Bout[]>) {
  const file = [depart], vus = new Set(file)
  const sorties = new Map<Bout, number>()
  for (const entree of file) {
    const n = entree === depart ? 0 : sorties.get(reseau.liens.get(entree)!)! + 1
    for (const { de, vers } of entree.rail.piece.trajets) {
      const cible = de.nom === entree.nom ? vers : vers.nom === entree.nom ? de : undefined
      if (!cible) continue
      const sortie = ports.get(entree.rail)!.find(b => b.nom === cible.nom)!
      if (sorties.has(sortie)) continue
      sorties.set(sortie, n)
      const prochain = reseau.liens.get(sortie)!
      if (vus.has(prochain)) continue
      vus.add(prochain)
      file.push(prochain)
    }
  }
  return sorties
}

// Les deux pièces remplacées suffisent à identifier la jonction, quel que
// soit le sens de construction. Garder la paire en secours en terrain dense.
function repetition(a: Sortie, b: Sortie, variantes: readonly Rail[][]) {
  let malus = 0
  for (const [i, idee] of variantes.entries()) {
    const depart = idee[a.index] !== a.entree.rail, arrivee = idee[b.index] !== b.entree.rail
    if (depart && arrivee) malus += i ? 3 / i : 8
    else if (depart || arrivee) malus += .7 / (i + 1)
  }
  return malus
}

export function paires(rails: Rail[], reseau: Reseau, sol: Terrain, tirer: Hasard, variantes: readonly Rail[][]) {
  const ports = new Map<Rail, Bout[]>()
  for (const bout of reseau.tous) {
    if (!ports.has(bout.rail)) ports.set(bout.rail, [])
    ports.get(bout.rail)!.push(bout)
  }
  const choix = melanger(bifurcations(rails, reseau, ports, sol), tirer)
  const minimum = Math.max(3, Math.min(7, Math.floor(rails.length / 3)))
  const liste: Paire[] = [], reserve: Paire[] = []
  const autre = (port: Bout) => ports.get(port.rail)!.find(p => p !== port)!
  // Varier aussi la nature des raccordements, par exemple droite ↔ courbe.
  const preference = tirer(0, 3)
  // Borner les départs examinés, pas la taille du circuit ni le nombre
  // d'arrivées possibles. Varier les points de départ à chaque tirage.
  for (const a of choix.slice(0, 32)) {
    const aller = distances(a.entree, reseau, ports)
    const retour = distances(autre(a.entree), reseau, ports)
    const arrivees: Paire[] = []
    for (const b of choix) {
      if (b.entree.rail === a.entree.rail) continue
      // Sortir par le futur tronc d'arrivée, dans le sens de l'ancien tour.
      const distance = aller.get(b.entree)
      if (distance === undefined) continue
      const ecart = Math.min(distance, retour.get(autre(b.entree)) ?? Infinity)
      if (ecart < minimum) continue
      const d = Math.hypot(a.aiguillage.x - b.aiguillage.x, a.aiguillage.y - b.aiguillage.y) / pas
      if (d < 5) continue
      const style = a.aiguillage.voie! + b.aiguillage.voie!
      const score = Math.min(ecart / minimum, 2.5) + Math.min(d / 14, 1)
        + (a.degage + b.degage) * .15 + (style === preference ? .65 : 0) + tirer(0, 160) / 100
      arrivees.push({ a, b, score: score - repetition(a, b, variantes) })
    }
    arrivees.sort((p, q) => q.score - p.score)
    liste.push(...arrivees.slice(0, 5))
    // En terrain dense les plus longues traversées peuvent être bloquées.
    // Garder d'autres destinations, sans abaisser le seuil de distance.
    reserve.push(...arrivees.slice(5, 8))
  }
  return liste.sort((p, q) => q.score - p.score).concat(reserve)
}
