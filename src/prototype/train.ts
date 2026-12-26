import { monde, surTrajet, type Rail, type Reseau, type Trajet } from './reseau'

type Troncon = { rail: Rail; trajet: Trajet; inverse: boolean }
const retourner = (t: Troncon) => ({ ...t, inverse: !t.inverse })

// Une traversée garde son identité : c'est ce qui permet de parcourir les deux axes du huit.
export function parcours(depart: Rail, reseau: Reseau, centrerSurRail = true) {
  const origine = { rail: depart, trajet: depart.piece.trajets[0], inverse: false }
  function suivre(t: Troncon) {
    const suite: Troncon[] = []
    // Le trajet est partagé par tous les exemplaires de la référence.
    const visites = [origine]
    while (true) {
      const port = t.inverse ? t.trajet.de : t.trajet.vers
      const bout = reseau.tous.find((p) => p.rail === t.rail && p.nom === port.nom)!
      const suivant = reseau.liens.get(bout)
      if (!suivant) break
      // En arrivant par le tronc d'un aiguillage, la voie directe est prioritaire.
      const trajet = suivant.rail.piece.trajets.find((p) => p.de.nom === suivant.nom || p.vers.nom === suivant.nom)
      if (!trajet) break
      const dejaVu = visites.find((v) => v.rail === suivant.rail && v.trajet === trajet)
      if (dejaVu) return { suite, boucle: dejaVu === origine && suivant.nom === origine.trajet.de.nom }
      t = { rail: suivant.rail, trajet, inverse: trajet.vers.nom === suivant.nom }
      visites.push(t)
      suite.push(t)
    }
    return { suite, boucle: false }
  }
  const avant = suivre(origine)
  const arriere = avant.boucle ? [] : suivre(retourner(origine)).suite.reverse().map(retourner)
  const troncons = [...arriere, origine, ...avant.suite]
  const somme = (items: Troncon[]) => items.reduce((l, t) => l + t.trajet.longueur, 0)
  const longueur = somme(troncons)
  const wagon = longueur >= 164
  const min = wagon ? 99 : 24
  const max = longueur - 24
  const deuxDroites = depart.piece.id === 'DRT-108' && avant.suite[0]?.rail.piece === depart.piece
  let position = somme(arriere) + origine.trajet.longueur / 2
  // Par défaut, montrer le convoi entier sur la ligne droite ou dégager le croisement du huit.
  if (!centrerSurRail && deuxDroites) position += origine.trajet.longueur / 2 + 35
  if (!centrerSurRail && avant.boucle && depart.piece.id === 'CRO-90') position += longueur / 3
  if (!avant.boucle) position = Math.min(max, Math.max(position, min))
  let sens = 1
  function lire(distance: number) {
    let reste = ((distance % longueur) + longueur) % longueur
    for (const { rail, trajet, inverse } of troncons) {
      if (reste <= trajet.longueur) {
        const t = reste / trajet.longueur
        const pose = monde(rail, surTrajet(trajet, inverse ? 1 - t : t))
        if (inverse) pose.cap += 180
        return pose
      }
      reste -= trajet.longueur
    }
    return monde(depart, surTrajet(origine.trajet, 0))
  }
  return (delta: number) => {
    position += delta * sens
    if (!avant.boucle && (position > max || position < min)) {
      position = Math.max(min, Math.min(max, position))
      sens *= -1
    }
    return [lire(position), wagon ? lire(position - 70) : null] as const
  }
}
