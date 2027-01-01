import gamme from '../../docs/catalogue/gamme.json' with { type: 'json' }

// Les deux raccords restent au sol. On réserve un plat autour du tenon et
// de l'encoche. Deux arcs verticaux adoucissent le pied et le sommet de chaque pente.
const { hauteur, rampe, plat, rayon, ouverture, voute } = gamme.pont
const projection = rampe - plat
// projection sin(a) + (2R − hauteur) cos(a) = 2R, avec t = tan(a/2).
const angle =
  2 * Math.atan(hauteur / (projection + Math.sqrt(projection ** 2 - hauteur * (4 * rayon - hauteur))))
const arc = rayon * angle
const milieu = (projection - 2 * rayon * Math.sin(angle)) / Math.cos(angle)
const montee = 2 * arc + milieu // hors plat du raccord

// En pas de la trame locale. Deux pas au sommet gardent l'axe de l'arche sur un nœud.
export type ReglagePont = { a: number; arche: number; b: number }
const plats = [0, 1, 2]
export const reglagesPont: ReglagePont[] = [0, 2].flatMap((arche) =>
  plats.flatMap((a) => plats.map((b) => ({ a, arche, b }))),
)

// Ajouter uniquement des plats : la pente, les rayons et le profil des embouts
// sont ceux du pont d'origine, y compris sur la diagonale (petit tablier initial).
export function profilPont(base: number, pas = gamme.pas, reglage = reglagesPont[0]) {
  const platA = plat + reglage.a * pas, platB = plat + reglage.b * pas
  const tablier = base - 2 * rampe + reglage.arche * pas
  const centre = platA + projection + tablier / 2
  return {
    reglage, hauteur, rampe, plat, platA, platB, tablier,
    ouverture: ouverture + reglage.arche * pas,
    centre, centres: [centre],
    emprise: platA + 2 * projection + tablier + platB,
    longueur: platA + 2 * montee + tablier + platB,
  }
}
export type Pont = ReturnType<typeof profilPont>

// Une arche centrée sur chaque voie, pas une ouverture géante qui laisserait
// passer le train à travers les deux piles. Les rampes restent inchangées.
export function profilViaduc(base: number, pas: number): Pont {
  const pont = profilPont(base + 4 * pas, pas)
  return { ...pont, centres: [pont.centre - 2 * pas, pont.centre, pont.centre + 2 * pas] }
}

// Deux quarts d'ellipse séparés par un plafond plat sur les grandes ouvertures.
// Le rendu et le contrôle de passage mesurent la même hauteur depuis le tapis.
export function sousArche(ecart: number, largeur = ouverture) {
  const retrait = largeur / 2 - Math.abs(ecart)
  if (retrait < 0) return 0
  const u = Math.max(0, 1 - (2 * retrait) / ouverture)
  return hauteur - voute + voute * Math.sqrt(1 - u * u)
}
export function profilVoute(pont: Pont, centre = pont.centre) {
  const demiPlat = (pont.ouverture - ouverture) / 2
  const droite = Array.from({ length: 21 }, (_, i) => demiPlat + (ouverture / 2) * Math.sin(i * Math.PI / 40))
  const gauche = droite.map((x) => -x).reverse()
  if (!demiPlat) droite.shift()
  return [...gauche, ...droite].map((x) => ({ y: centre + x, z: sousArche(x, pont.ouverture) }))
}

// Distance mesurée SUR la voie (et non sa projection au sol), pente en radians.
function monter(s: number, platLocal: number) {
  if (s <= platLocal) return { y: s, z: 0, pente: 0 }
  const d = s - platLocal
  if (d < arc) {
    const pente = d / rayon
    return { y: platLocal + rayon * Math.sin(pente), z: rayon * (1 - Math.cos(pente)), pente }
  }
  if (d < arc + milieu)
    return {
      y: platLocal + rayon * Math.sin(angle) + (d - arc) * Math.cos(angle),
      z: rayon * (1 - Math.cos(angle)) + (d - arc) * Math.sin(angle),
      pente: angle,
    }
  const pente = (montee - d) / rayon
  return { y: platLocal + projection - rayon * Math.sin(pente), z: hauteur - rayon * (1 - Math.cos(pente)), pente }
}
export function surPont(pont: Pont, s: number) {
  const sommet = pont.platA + montee
  if (s < sommet) return monter(s, pont.platA)
  if (s <= sommet + pont.tablier) return { y: projection + s - montee, z: hauteur, pente: 0 }
  const p = monter(pont.longueur - s, pont.platB)
  return { y: pont.emprise - p.y, z: p.z, pente: -p.pente }
}

// Échantillonner uniquement les arcs. Chaque segment rectiligne est décrit
// par ses deux extrémités, y compris au sommet de la variante diagonale.
export function profilDesRampes(pont: Pont) {
  const courbe = (s: number) => Array.from({ length: 19 }, (_, i) => s + (i * arc) / 18)
  const stations = [...courbe(0), ...courbe(montee - arc)]
  const aller = stations.map((s) => pont.platA + s)
  const retour = stations.map((s) => pont.longueur - pont.platB - s).reverse()
  if (!pont.tablier) retour.shift()
  return [...aller, ...retour].map((s) => surPont(pont, s))
}
