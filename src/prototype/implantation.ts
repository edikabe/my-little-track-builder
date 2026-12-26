import { demiPassage, demiRoute } from './passage.ts'
import { monde, profil, surTrajet, type Rail } from './reseau.ts'

// Au sol, dans le repère du décor Three.js. Pour un animal, réserver tout son pré.
export type Emplacement = { x: number; z: number; rayon: number }

// Repartir des positions d’origine : ni le survol du catalogue ni l’historique
// ne doivent repousser les objets un peu plus loin à chaque passage.
export function repartir(origines: Emplacement[], rails: Rail[]) {
  const occupes: Emplacement[] = []
  for (const rail of rails) {
    if (rail.passage) {
      for (let cote = -demiRoute; cote <= demiRoute; cote += 14) {
        const p = monde(rail, { x: cote, y: rail.piece.trajets[0].longueur / 2, cap: 0 })
        occupes.push({ x: p.x, z: -p.y, rayon: demiPassage + 2 })
      }
    }
    for (const trajet of rail.piece.trajets) {
      // Une marge de 5 mm couvre aussi les intervalles entre deux échantillons.
      const n = Math.ceil(trajet.longueur / 12)
      for (let i = 0; i <= n; i++) {
        const { x, y } = monde(rail, surTrajet(trajet, i / n))
        occupes.push({ x, z: -y, rayon: profil.largeur / 2 + 5 })
      }
    }
  }
  function libre(x: number, z: number, rayon: number) {
    return !occupes.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.rayon + rayon) ** 2)
  }

  // Chercher près du point de départ. Sur un plateau très chargé, élargir
  // progressivement le pas : au-delà du dernier obstacle, le tapis est libre.
  function aProximite(origine: Emplacement, angleInitial: number) {
    const { rayon } = origine
    for (let d = 10; ; d += Math.max(10, d / 20)) {
      const n = Math.min(Math.ceil(0.6 * d), 72)
      for (let j = 0; j < n; j++) {
        const angle = angleInitial + (2 * Math.PI * j) / n
        const x = origine.x + d * Math.cos(angle)
        const z = origine.z + d * Math.sin(angle)
        if (libre(x, z, rayon)) return { x, z, rayon }
      }
    }
  }

  // Réserver d’abord les places libres pour ne pas pousser les voisins en cascade.
  const places = origines.slice()
  const aDeplacer: number[] = []
  origines.forEach((p, i) => {
    if (libre(p.x, p.z, p.rayon)) occupes.push(p)
    else aDeplacer.push(i)
  })
  aDeplacer.sort((a, b) => origines[b].rayon - origines[a].rayon)
  for (const i of aDeplacer) {
    places[i] = aProximite(origines[i], i)
    occupes.push(places[i])
  }
  return places
}
