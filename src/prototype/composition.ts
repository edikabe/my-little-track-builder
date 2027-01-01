import type { Group, Object3D } from 'three'

// Le compteur désigne ce que l’on attelle, pas nécessairement le nombre de châssis.
// Construire les reculs et la maquette à partir de la même liste, dans le sens de marche.
type Vehicule = () => Group
type Serie = {
  unite: 'wagon' | 'voiture' | 'caisse'
  minimum: number
  defaut: number
  pas: number
  articuler?: (voitures: Object3D[]) => void
}

export function composition({ unite, minimum, defaut, pas, articuler }: Serie, ordre: (nombre: number) => Vehicule[]) {
  const maximum = 8
  // Un seul maillage par modèle, même après de nombreux changements de longueur.
  // Pose, calques de caméra et éclairage restent propres à chaque exemplaire.
  const originaux = new Map<Vehicule, Group>()
  function exemplaire(construire: Vehicule) {
    if (!originaux.has(construire)) originaux.set(construire, construire())
    return originaux.get(construire)!.clone()
  }
  function former(nombre: number) {
    if (!Number.isInteger(nombre) || nombre < minimum || nombre > maximum) nombre = defaut
    const elements = ordre(nombre)
    return {
      nombre,
      reculs: elements.map((_, i) => pas * i),
      modeles: () => elements.map(exemplaire),
    }
  }
  return { unite, minimum, maximum, articuler, former, ...former(defaut) }
}

export function suite(nombre: number, vehicule: Vehicule) {
  return Array<Vehicule>(nombre).fill(vehicule)
}
