import { Box3, Matrix4, Ray, Vector3, type Group, type Object3D } from 'three'
import type { Decor } from './alentours.ts'
import { voisin, type Voisin } from './voisins.ts'

export type Foyer = {
  personne: Voisin
  logement: string
  centre: Vector3
  angle: number
  volume: Box3
  mobile?: Group
}

// Une fiche par logement, même sans rue. Aucun personnage 3D supplémentaire
// dans les maisons ; la fiche lit directement l’activité du mobile s’il sort.
export function foyers(decors: Decor[], mobiles: { objet: Group }[]) {
  const sorties = new Map(mobiles.map(({ objet }) => [objet.userData.logement, objet]))
  const liste: Foyer[] = []
  for (const { logement, modele, bati, angle = 0, taille, x, z } of decors) {
    if (!logement) continue
    const hauteur = (bati ? 22 * bati.n + 2 + bati.pignon : modele === 'tour' ? 87 : modele === 'immeuble' ? 64 : modele === 'pavillon' ? 34 : 43) * taille
    const centre = new Vector3(x, hauteur / 2, z)
    const volume = new Box3().setFromCenterAndSize(centre, new Vector3((bati?.l ?? 40) * taille, hauteur, (bati?.p ?? 36) * taille))
    liste.push({ personne: voisin(logement), logement, centre, angle, volume, mobile: sorties.get(logement) })
  }
  return liste
}

// Les façades sont instanciées. Tester les volumes dans le repère du décor
// seulement au geste, pas les triangles des bâtiments à chaque image.
export function viserFoyer(rayon: Ray, decor: Object3D, liste: Foyer[]) {
  const local = rayon.clone().applyMatrix4(new Matrix4().copy(decor.matrixWorld).invert())
  const touche = new Vector3(), axe = new Vector3(0, 1, 0)
  const rayonMaison = new Ray()
  let proche: Foyer | undefined, distance = Infinity
  for (const foyer of liste) {
    // Ramener le rayon dans les axes de la façade, sans élargir les
    // maisons en diagonale aux dépens des logements voisins.
    rayonMaison.copy(local)
    rayonMaison.origin.sub(foyer.centre).applyAxisAngle(axe, -foyer.angle).add(foyer.centre)
    rayonMaison.direction.applyAxisAngle(axe, -foyer.angle)
    if (!rayonMaison.intersectBox(foyer.volume, touche)) continue
    const d = touche.distanceToSquared(rayonMaison.origin)
    if (d < distance) { proche = foyer; distance = d }
  }
  return proche
}

export function nouvelles(foyer: Foyer) {
  const infos = foyer.mobile?.userData
  const chezSoi = !infos || infos.chezSoi
  return {
    titre: `Chez ${foyer.personne.prenom}`,
    activite: chezSoi ? (infos?.activite === 'déjeuner' ? 'Déjeune à la maison' : 'À la maison') : infos.situation,
  }
}
