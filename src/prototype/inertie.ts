import type { Rame } from './rames.ts'
import type { parcours } from './train.ts'

// Vitesses en mm/s, durées des rampes à ×1 en secondes. Intégrer aussi
// la fraction d’image après avoir atteint la consigne (ou l’arrêt).
export function mouvement(rame: Rame, vitesse: number, facteur: number, dt: number, libre = Infinity) {
  const cible = rame.vitesse * facteur
  const frein = rame.vitesse / rame.freinage
  const acceleration = rame.vitesse / rame.demarrage
  let distance = 0
  function rampe(vers: number) {
    const taux = vers > vitesse ? acceleration : frein
    const duree = Math.abs(vers - vitesse) / taux
    const temps = Math.min(dt, duree)
    const fin = temps === duree ? vers : vitesse + Math.sign(vers - vitesse) * taux * temps
    distance += (vitesse + fin) * temps / 2
    vitesse = fin
    dt -= temps
  }
  // Sur voie courte, les distances d’accélération et de freinage doivent
  // tenir ensemble : parfois la rame ne passe jamais en vitesse de croisière.
  const pointe = Math.sqrt((2 * acceleration * libre + vitesse ** 2) * frein / (acceleration + frein))
  rampe(Math.min(cible, Math.max(vitesse, pointe)))
  if (vitesse && dt) {
    const croisiere = Math.max(0, libre - distance - vitesse ** 2 / (2 * frein))
    const temps = Math.min(dt, croisiere / vitesse)
    distance += vitesse * temps
    dt -= temps
    rampe(0)
  }
  const auBout = facteur > 0 && libre - distance < 1e-7
  return auBout ? { vitesse: 0, distance: libre, auBout } : { vitesse, distance, auBout }
}

export function moteur() {
  let vitesse = 0
  let inversion = false
  return {
    get vitesse() { return vitesse },
    inverser() { inversion = !inversion },
    sens(trajet: ReturnType<typeof parcours>) { return trajet.recule() !== inversion },
    avancer(trajet: ReturnType<typeof parcours>, rame: Rame, facteur: number, dt: number) {
      const pas = mouvement(rame, vitesse, inversion ? 0 : facteur, dt, trajet.distanceBout(rame.reculs))
      vitesse = pas.vitesse
      const sens = trajet.recule()
      const poses = trajet(pas.distance, rame.reculs)
      // Le parcours retourne déjà la rame en cas de dépassement par arrondi.
      if (sens !== trajet.recule()) {
        vitesse = 0
        inversion = false
      } else if (pas.auBout || (inversion && !vitesse)) {
        trajet.inverser()
        inversion = false
      }
      return poses
    },
  }
}
