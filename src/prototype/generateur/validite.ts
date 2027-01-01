import { connexions, type Bout, type Rail, type Reseau } from '../reseau.ts'
import { obstacle } from '../rails.ts'

// Un croisement peut appartenir à deux boucles indépendantes. Suivre les
// trajets depuis le départ dans les deux sens, en autorisant la déviation
// en arrivant par le tronc, jamais d'une branche à l'autre.
function accessible(rails: Rail[], reseau: Reseau) {
  const ports = new Map<Rail, Map<string, Bout>>()
  for (const p of reseau.tous) {
    if (!ports.has(p.rail)) ports.set(p.rail, new Map())
    ports.get(p.rail)!.set(p.nom, p)
  }
  const depart = rails[0]
  const trajet = depart.piece.trajets[depart.voie ?? 0]
  const entrees = [trajet.de, trajet.vers].map(p => ports.get(depart)!.get(p.nom)!)
  const vus = new Set<Bout>()
  const sorties = new Set<Bout>()
  while (entrees.length) {
    const entree = entrees.pop()!
    if (vus.has(entree)) continue
    vus.add(entree)
    for (const t of entree.rail.piece.trajets) {
      const vers = t.de.nom === entree.nom ? t.vers : t.vers.nom === entree.nom ? t.de : undefined
      if (!vers) continue
      const sortie = ports.get(entree.rail)!.get(vers.nom)!
      sorties.add(sortie)
      entrees.push(reseau.liens.get(sortie)!)
    }
  }
  return reseau.tous.every(p => vus.has(p) || sorties.has(p))
}

// Conserver les raccordements vérifiés pour les recherches sur un réseau fermé.
export function reseauValide(rails: Rail[]): Reseau | undefined {
  if (!rails.length || new Set(rails).size !== rails.length) return
  const reseau = connexions(rails)
  if (reseau.libres.length || !accessible(rails, reseau)) return
  // Tous les raccords sont déjà appariés. Contrôler chaque paire d'empreintes
  // une seule fois, sans recalculer le graphe à chaque ajout.
  const posees: Rail[] = []
  const vide = connexions([])
  for (const rail of rails) {
    if (obstacle(rail, posees, vide)) return
    posees.push(rail)
  }
  return reseau
}

export function circuitValide(rails: Rail[]): boolean {
  return !!reseauValide(rails)
}
