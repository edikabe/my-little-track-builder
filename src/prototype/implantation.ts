import { demiPassage, demiRoute } from './passage.ts'
import { monde, profil, surTrajet, type Rail } from './reseau.ts'

// Au sol, dans le repère du décor Three.js. Pour un animal, réserver tout son pré.
export type Emplacement = { x: number; z: number; rayon: number }

// Le premier point de chaussée est à 22 unités de la façade ou de la rampe.
// Réserver la marge de la rue (15) et l’arrondi à la grille de 10.
export const reculRue = 22
export const rayonAcces = 23

// Le plateau est en mm ; le plan du décor est dans le repère du groupe 3D.
// Projeter les voies dans ce repère, sans changer les dimensions des rails.
export function emprises(rails: Rail[], avecRoutes = true, echelle = 1) {
  const occupes: Emplacement[] = []
  for (const rail of rails) {
    if (avecRoutes && rail.passage) {
      // Les raccordements aux rues grandissent, contrairement au passage lui-même.
      const milieu = rail.piece.trajets[0].longueur / 2
      for (const sens of [-1, 1]) {
        const p = monde(rail, { x: sens * (demiRoute + reculRue * echelle), y: milieu, cap: 0 })
        occupes.push({ x: p.x / echelle, z: -p.y / echelle, rayon: rayonAcces })
      }
      for (let cote = -demiRoute; cote <= demiRoute; cote += 14) {
        const p = monde(rail, { x: cote, y: milieu, cap: 0 })
        occupes.push({ x: p.x / echelle, z: -p.y / echelle, rayon: (demiPassage + 2) / echelle })
      }
    }
    for (const trajet of rail.piece.trajets) {
      // Une marge de 5 mm couvre aussi les intervalles entre deux échantillons.
      const n = Math.ceil(trajet.longueur / 12)
      for (let i = 0; i <= n; i++) {
        const point = surTrajet(trajet, i / n)
        const { x, y } = monde(rail, point)
        const abords = rail.piece.abords
        const demi = abords && Math.min(point.y, trajet.vers.y - point.y) >= abords.retrait - 6
          ? abords.demiLargeur : profil.largeur / 2
        occupes.push({ x: x / echelle, z: -y / echelle, rayon: (demi + 5) / echelle })
      }
    }
  }
  return occupes
}

export function libre(occupes: Emplacement[], x: number, z: number, rayon: number) {
  return !occupes.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < (p.rayon + rayon) ** 2)
}

// Repartir des positions d’origine : ni le survol du catalogue ni l’historique
// ne doivent repousser les objets un peu plus loin à chaque passage.
export function repartir(origines: Emplacement[], rails: Rail[], echelle = 1) {
  const occupes = emprises(rails, true, echelle)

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
        if (libre(occupes, x, z, rayon)) return { x, z, rayon }
      }
    }
  }

  // Réserver d’abord les places libres pour ne pas pousser les voisins en cascade.
  const places = origines.slice()
  const aDeplacer: number[] = []
  origines.forEach((p, i) => {
    if (libre(occupes, p.x, p.z, p.rayon)) occupes.push(p)
    else aDeplacer.push(i)
  })
  aDeplacer.sort((a, b) => origines[b].rayon - origines[a].rayon)
  for (const i of aDeplacer) {
    places[i] = aProximite(origines[i], i)
    occupes.push(places[i])
  }
  return places
}
