import { MathUtils } from 'three'
import type { Sol } from './chemins.ts'
import type { Convoi, Position } from './reactions.ts'
import type { parcours } from './train.ts'

// Une seconde de voie devant le nez du train, pas un grand cercle qui
// ferait aussi saluer les habitants du quartier voisin. Un seul relevé
// par image pour tous les promeneurs, y compris dans une épingle.
export function approche(trajet: ReturnType<typeof parcours>, vitesse: number) {
  const sens = trajet.recule() ? -1 : 1
  const recul = sens < 0 ? -trajet.reculQueue() : 0
  // Depuis le nez de la plus longue motrice (46 mm). Garder au moins le
  // temps de lever la main : si on démarre déjà devant eux, ils regardent.
  const debut = 46 + vitesse * 0.42
  const pas = vitesse * (1.1 - 0.42) / 6
  const points: Sol[] = []
  for (let i = 0; i <= 6; i++) {
    const p = trajet.devant(recul + sens * (debut + i * pas))
    points.push({ x: p.x, z: -p.y })
  }
  return { points, vitesse }
}
export type Approche = ReturnType<typeof approche>

// Le point le plus proche doit être à venir, côté quai. Ne pas déclencher
// avec le dernier wagon si la rame est déjà passée au démarrage.
function arrive(ici: Sol, s: number, c: number, rayon: number, voie: Sol[]) {
  for (let i = 1; i < voie.length; i++) {
    const a = voie[i - 1], b = voie[i]
    const x = a.x - ici.x, z = a.z - ici.z
    const dx = b.x - a.x, dz = b.z - a.z
    // Couper la ligne du regard au droit du quai, ou passer au plus près
    // dans une courbe. Ignorer les doublons en fin de voie.
    const longueur2 = dx * dx + dz * dz
    if (!longueur2) continue
    const travers = dx * c - dz * s
    let t = -(x * dx + z * dz) / longueur2
    // En bout de voie, devant() répète le terminus. C’est le point le plus
    // proche si la rame s’en rapproche sans passer à hauteur du voyageur.
    const suite = voie[i + 1]
    if (t > 1 && suite?.x === b.x && suite.z === b.z) t = 1
    if ((t < 0 || t > 1) && travers) t = -(x * c - z * s) / travers
    if (t < 0 || t > 1) continue
    const u = x + dx * t, v = z + dz * t
    if (u * s + v * c > 0 && u * u + v * v <= rayon * rayon) return true
  }
  return false
}

// Viser la voiture qui arrive puis accompagner les fenêtres qui défilent.
// Le point le plus proche sur les attelages évite de revenir en arrière
// d’un coup de tête à chaque changement de voiture.
function viser(ici: Position, s: number, c: number, convoi: Convoi, cible: Sol & { y: number }) {
  let avant: Position | undefined, distance = Infinity
  for (const wagon of convoi) {
    if (!wagon.visible) continue
    const p = wagon.position
    let x = p.x - ici.x, z = p.z - ici.z, y = p.y ?? 0
    if (avant) {
      const dx = avant.x - p.x, dz = avant.z - p.z
      const t = MathUtils.clamp(-(x * dx + z * dz) / (dx * dx + dz * dz || 1), 0, 1)
      x += t * dx
      z += t * dz
      y += t * ((avant.y ?? 0) - y)
    }
    avant = p
    const d2 = x * x + z * z
    if (d2 >= distance) continue
    distance = d2
    cible.x = x * c - z * s
    cible.z = x * s + z * c
    cible.y = y + 28 - (ici.y ?? 0) // milieu des vitres au-dessus des roues
  }
  return distance
}

// Une décision par rencontre, pas un tirage à chaque image. Des séquences
// décalées mais reproductibles : salut, simple regard ou livre trop prenant.
export function rencontre(indice: number, rayon = indice < 2 ? 185 : 91) {
  const cible = { x: 0, y: 0, z: 0 }
  const pose = { regard: 0, angle: 0, hauteur: 0, salut: 0, temps: 0, envie: 4 }
  const delai = 0.08 + (indice * 0.071) % 0.16
  let precedent = 0, debut: number | undefined, numero = 0, intensite = 0
  let dernierSalut = -Infinity, attendu = -Infinity, duree = 0
  function suivre(t: number, ici: Position, face: number, convoi?: Convoi, voie?: Approche) {
    const dt = Math.max(0, t - precedent)
    precedent = t
    const s = Math.sin(face), c = Math.cos(face)
    const d2 = convoi ? viser(ici, s, c, convoi, cible) : Infinity
    const devant = cible.z > 0
    const vient = d2 < Infinity && (voie ? arrive(ici, s, c, rayon, voie.points) : devant && d2 < 265 ** 2)
    // Une rame lente peut déjà attirer le regard avant la décision de saluer.
    if (vient && debut === undefined) {
      debut = t
      // Quatre saluts de durées différentes, deux simples regards et un
      // passage ignoré. Un retour immédiat ne mérite pas un second salut.
      pose.envie = t - dernierSalut < 4 ? 4 : (indice * 5 + numero++ * 3) % 7
      if (pose.envie < 4) dernierSalut = t
      duree = 1.35 + Math.min(1.6, 110 / (voie?.vitesse ?? 165)) + pose.envie * 0.09
    }
    // Ne pas perdre le fil entre la dernière prévision et le passage réel,
    // même lorsque la locomotive contourne le personnage par l’arrière.
    if (vient) attendu = t + 0.72
    const proche = devant && d2 < (rayon + (intensite ? 35 : 0)) ** 2
    if (d2 < Infinity && (t < attendu || proche)) {
      // À l’intérieur d’un virage on entend arriver le train avant de le voir.
      const angle = MathUtils.clamp(Math.atan2(cible.x, cible.z), -1.65, 1.65)
      const hauteur = MathUtils.clamp(Math.atan2(cible.y, Math.sqrt(d2)), -0.24, 0.48)
      if (intensite) pose.angle += MathUtils.clamp(angle - pose.angle, -5 * dt, 5 * dt)
      else pose.angle = angle
      pose.hauteur += MathUtils.clamp(hauteur - pose.hauteur, -2 * dt, 2 * dt)
      if (pose.envie === 6) intensite = Math.max(0, intensite - dt / 0.5)
      else if (debut !== t) intensite = Math.min(1, intensite + dt / 0.34)
    } else {
      intensite = Math.max(0, intensite - dt / 0.5)
      if (!intensite) {
        debut = undefined
        attendu = -Infinity
        pose.envie = 4
      }
    }
    pose.temps = t - (debut ?? t)
    pose.regard = MathUtils.smoothstep(intensite, 0, 1)
    pose.salut = pose.envie < 4 ? pose.regard * MathUtils.smoothstep(pose.temps, delai, delai + 0.3)
      * (1 - MathUtils.smoothstep(pose.temps, duree, duree + 0.46)) : 0
    return pose
  }
  suivre.oublier = () => {
    debut = undefined
    dernierSalut = attendu = -Infinity
    precedent = intensite = numero = pose.angle = pose.hauteur = 0
    pose.envie = 4
  }
  return suivre
}
