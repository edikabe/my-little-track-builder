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
const montee = plat + 2 * arc + milieu

export function profilPont(emprise: number) {
  const tablier = emprise - 2 * rampe
  return { emprise, longueur: 2 * montee + tablier, hauteur, rampe, plat, ouverture }
}
export type Pont = ReturnType<typeof profilPont>

// Une seule découpe en demi-ellipse. Le rendu et le contrôle de passage
// utilisent la même hauteur, mesurée depuis le tapis.
export function sousArche(ecart: number) {
  const u = (2 * ecart) / ouverture
  return Math.abs(u) > 1 ? 0 : hauteur - voute + voute * Math.sqrt(1 - u * u)
}

// Distance mesurée SUR la voie (et non sa projection au sol), pente en radians.
function monter(s: number) {
  if (s <= plat) return { y: s, z: 0, pente: 0 }
  const d = s - plat
  if (d < arc) {
    const pente = d / rayon
    return { y: plat + rayon * Math.sin(pente), z: rayon * (1 - Math.cos(pente)), pente }
  }
  if (d < arc + milieu)
    return {
      y: plat + rayon * Math.sin(angle) + (d - arc) * Math.cos(angle),
      z: rayon * (1 - Math.cos(angle)) + (d - arc) * Math.sin(angle),
      pente: angle,
    }
  const pente = (montee - s) / rayon
  return { y: rampe - rayon * Math.sin(pente), z: hauteur - rayon * (1 - Math.cos(pente)), pente }
}
export function surPont(pont: Pont, s: number) {
  if (s < montee) return monter(s)
  if (s <= pont.longueur - montee) return { y: rampe + s - montee, z: hauteur, pente: 0 }
  const p = monter(pont.longueur - s)
  return { y: pont.emprise - p.y, z: p.z, pente: -p.pente }
}

// Échantillonner uniquement les arcs. Chaque segment rectiligne est décrit
// par ses deux extrémités, y compris au sommet de la variante diagonale.
export function profilDesRampes(pont: Pont) {
  const courbe = (s: number) => Array.from({ length: 19 }, (_, i) => s + (i * arc) / 18)
  const aller = [...courbe(plat), ...courbe(montee - arc)]
  const retour = aller.map((s) => pont.longueur - s).reverse()
  if (pont.emprise === 2 * rampe) retour.shift()
  return [...aller, ...retour].map((s) => surPont(pont, s))
}
