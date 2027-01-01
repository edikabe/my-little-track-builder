import { sauvage, type Pre } from './pres.ts'
import { promenades } from './promenades.ts'
import { architecture } from './architecture.ts'
import { alentours, culture, habitation, relief, type Decor } from './alentours.ts'
import { logement } from './voisins.ts'
import { chemins, type Batiment, type Itineraire, type Sol } from './chemins.ts'
import { bassin } from './bassin.ts'
import { coursEau, toutesLesCoupes } from './cours-eau.ts'
import { haltes } from './haltes.ts'
import { emprises, libre, repartir, type Emplacement } from './implantation.ts'
import { pistes } from './pistes.ts'
import { monde, surTrajet, type Rail } from './reseau.ts'
import { animationRive } from './animation-rive.ts'
import { siteDeRive } from './site-rive.ts'
import { souterrains } from './souterrains.ts'
import type { Univers } from './univers.ts'

const plantations: Decor[] = []
const essences = ['sapin', 'feuillu', 'erable'] as const
for (const [x, z, taille, t] of [
  [-145, -25, 0.89, 0],
  [-124, -11, 0.6, 1],
  [-151, 13, 0.6, 0],
  [-14, -21, 0.6, 2],
  [137, -36, 0.74, 0],
  [159, -13, 0.53, 0],
  [25, 32, 0.56, 1],
  [-241, -122, 1.05, 0],
  [-210, -149, 0.77, 0],
  [-258, -88, 0.73, 1],
  [202, -146, 1.05, 0],
  [230, -112, 0.71, 0],
  [176, -134, 0.83, 1],
  [-196, 139, 0.88, 1],
  [-238, 123, 1.05, 0],
  [-215, 153, 0.64, 0],
  [227, 103, 0.89, 0],
  [259, 121, 0.65, 1],
  [211, 140, 0.62, 0],
  [-340, 0, 1, 1],
  [-336, 35, 0.76, 0],
  [340, -10, 1.1, 0],
  [380, -31, 0.84, 2],
  [339, 24, 0.7, 0],
  [-93, -240, 0.85, 0],
  [-60, -232, 0.8, 1],
  [12, 225, 0.97, 0],
  [-25, 240, 0.64, 1],
])
  plantations.push({ modele: essences[t], x, z, taille, rayon: (t === 0 ? 20 : 25) * taille, angle: 0 })
for (const [x, z] of [
  [-26, 32],
  [130, 42],
  [-168, -5],
  [-93, 40],
  [-245, 60],
  [239, -78],
  [-160, 157],
  [118, -187],
  [164, 146],
  [-173, -124],
  [267, 34],
  [-50, -164],
  [54, 158],
])
  plantations.push({ modele: 'fleurs', x, z, taille: 0.8, rayon: 16 * 0.8, angle: 0 })

function reperes(rails: Rail[], apercu: Rail[], densite: number, village: boolean, echelle: number, mare?: Emplacement) {
  const trace = rails.concat(apercu)
  // Réserver aussi le départ de l’allée de la gare dans les boucles étroites.
  const origines: Emplacement[] = [
    { x: -62, z: 5, rayon: 64 },
    ...(mare ? [mare] : []),
    { x: -310, z: 95, rayon: 36 * 0.96 }, { x: 295, z: -74, rayon: 36 * 0.9 },
  ]
  // Placer la gare à l’écart du pied du pont.
  const centre = trace.find((r) => {
    if (!r.piece.trajets[0].pont && r.piece.famille !== 'croisement' && r.piece.famille !== 'losange') return false
    const p = monde(r, surTrajet(r.piece.trajets[0], 0.5))
    return Math.hypot(p.x, p.y) < 80
  })
  if (centre) {
    origines[0] = centre.piece.trajets[0].pont
      ? { ...origines[0], x: -175, z: -150 }
      : { ...origines[0], x: -200, z: 0 }
    // Au croisement d’un huit, préserver les deux quartiers desservis :
    // une boucle pour la gare, l’autre pour la mare, loin des rampes et pistes.
    if (mare && centre.piece.famille === 'croisement') origines[1] = { ...origines[1], x: 200, z: 0 }
  }
  // Garder les points d’ancrage sur le plateau. Seules les coordonnées sont
  // converties : les rayons, comme les modèles, sont déjà en unités du décor.
  const ancrer = ({ x, z, rayon }: Emplacement) => ({ x: x / echelle, z: z / echelle, rayon })
  const fixes = repartir(origines.map(ancrer), trace, echelle)
  const places = village ? repartir(fixes.concat(plantations.map(ancrer)), trace, echelle) : fixes
  const quais = densite > 0 ? haltes(rails, apercu, fixes[0], places, echelle) : []
  return { trace, fixes, quais, ancrages: fixes.concat(quais), arbres: places.slice(fixes.length) }
}

export function amenager(
  rails: Rail[], apercu: Rail[], densite: number, univers: Univers, echelle = 1,
) {
  const village = univers === 'village'
  const bassinVersant = bassin(rails)
  const mare = rails.length && densite >= 15 ? bassinVersant.mare : undefined
  const { trace, fixes, quais, ancrages, arbres } = reperes(rails, apercu, densite, village, echelle, mare)
  const gare = fixes[0], lac = mare ? fixes[1] : undefined
  const debutMaisons = mare ? 2 : 1
  // Un repère déplacé peut masquer un pré, jamais en créer un à son ancienne place.
  const origine = apercu.length ? reperes(rails, [], densite, village, echelle, mare).ancrages : ancrages
  const objets: Decor[] = [], pres: Pre[] = []
  const deplaces = apercu.length ? ancrages : []
  for (const p of alentours(rails, apercu, origine, densite, univers, echelle, deplaces)) {
    if ('espece' in p) pres.push(p)
    else objets.push(p)
  }
  const nature: Emplacement[] = lac ? [lac, ...pres] : [...pres]
  const reserves: Emplacement[] = pres.map((p) => sauvage(p) ? { ...p, rayon: p.rayon + 46 } : p)
  if (lac) reserves.push(lac)
  objets.push(...quais)
  const modeles = {
    village: ['bleu', 'orange'], campagne: ['grange', 'grange'], ville: ['immeuble', 'tour'],
    montagne: ['chalet', 'chalet'], peripherie: ['pavillon', 'pavillon'],
  } as const
  modeles[univers].forEach((modele, i) => {
    // Les deux emplacements historiques sont réservés même sans décor. Adapter
    // leur plan au socle commun, sans réduire la taille des portes et fenêtres.
    const bati = architecture(i, i, univers, modele)
    bati.l = Math.min(44, bati.l)
    bati.p = Math.min(32, bati.p)
    if (densite >= (i ? 35 : 15)) objets.push({
      bati,
      ...fixes[debutMaisons + i], logement: logement(univers, 'ancrage', i),
      modele, angle: i ? -0.3 : 0.4, taille: i ? 0.9 : 0.96,
    })
  })
  arbres.forEach((place, i) => {
    if ((i * 19) % 50 >= densite) return
    if (libre(objets, place.x, place.z, place.rayon) && libre(pres, place.x, place.z, place.rayon))
      objets.push({ ...plantations[i], ...place })
  })

  const batiments: Batiment[] = [{ ...gare, genre: 'gare', taille: 1.04, angle: 0 }]
  const vegetaux: Emplacement[] = []
  const maisons: Emplacement[] = []
  for (const d of objets) {
    if (d.modele === 'halte') batiments.push({ ...d, genre: 'halte' })
    else if (habitation(d.modele)) {
      maisons.push(d)
      batiments.push({ ...d, genre: 'maison' })
    } else if (relief(d.modele) || culture(d.modele)) reserves.push(d)
    else vegetaux.push({ ...d, rayon: Math.min(d.rayon, 10) })
  }
  const rues = chemins(trace, batiments, reserves, univers, vegetaux, echelle)
  const voies = emprises(trace, true, echelle)
  if (rues.length) {
    const gares = [gare, ...quais]
    const obstacles = voies.concat(reserves, gares, maisons)
    rues.push(...pistes(rues, obstacles, gares, univers))
  }
  const surRue = empriseRues(rues)
  const visibles = objets.filter((d) => habitation(d.modele) || d.modele === 'halte' ||
    relief(d.modele) || culture(d.modele) || !surRue(d))
  // En campagne, les réserves de voirie incluent toutes les parcelles
  // cultivées. En montagne, un relief peut céder sa place au torrent.
  const voirie = souterrains(rues)
  const terrains = univers === 'campagne' ? reserves : nature
  // Un animal sauvage doit garder son arbre, même si un affluent
  // traverse une parcelle qui serait autrement déboisée.
  const lisieres = visibles.filter((d) => ['sapin', 'feuillu', 'erable'].includes(d.modele) &&
    pres.some((p) => sauvage(p) && Math.hypot(d.x - p.x, d.z - p.z) <= p.rayon + d.rayon + 11))
  const fixesEau = [gare, ...terrains, ...quais, ...maisons, ...lisieres]
  const eau = densite > 0 ? coursEau(rails, apercu, fixesEau, voirie, univers, echelle, bassinVersant) : undefined
  const lit = eau ? toutesLesCoupes(eau) : []
  const auSec = eau ? visibles.filter((d) => libre(lit, d.x, d.z, d.rayon + 4)) : visibles
  const abords = voies.concat(gare, nature)
  if (eau && densite >= 25) {
    const fixes = abords.concat(auSec, eau.affluents.flatMap(a => a.coupes))
    eau.site = siteDeRive(eau, gare, fixes, rues)
    eau.animation = animationRive(eau, gare, fixes, rues)
  }
  // Marge supplémentaire en mm du plateau, y compris pour les aperçus.
  const securite = voies.map(v => ({ ...v, rayon: v.rayon + 36 / echelle }))
  const obstacles = securite.concat(gare, nature, auSec.filter((d) => d.modele !== 'fleurs'), lit)
  if (eau?.site) obstacles.push(eau.site)
  if (eau?.animation) obstacles.push(eau.animation)
  if (eau?.animation?.genre === 'écluse') obstacles.push(eau.animation.poste)
  const placesLibres = clairieres(rails, densite, obstacles, surRue, echelle, [...(lac ? [lac] : []), gare, ...maisons])
  const { promeneurs, reserves: balades } = promenades(placesLibres, obstacles, surRue)
  const decors = auSec.filter((d) => d.modele !== 'fleurs' || libre(balades, d.x, d.z, d.rayon))
  return { gare, lac, pres, decors, rues, promeneurs, voirie, eau }
}

// Explorer en spirale autour du lac, de la gare et des maisons. Préférer
// une clairière où l’on peut faire quelques pas à un trou entre deux arbres.
function clairieres(
  rails: Rail[], densite: number, obstacles: Emplacement[], surRue: ReturnType<typeof empriseRues>,
  echelle: number, lieux: Emplacement[],
) {
  const places: (Emplacement & { angle: number })[] = []
  const maximum = Math.ceil(8 * densite / 100)
  if (!maximum || !rails.length) return places
  const voies = emprises(rails, false, echelle)
  for (let i = 0; i < maximum; i++) {
    const lieu = lieux[i % lieux.length]
    for (let j = 0; j < 96; j++) {
      const cap = j * 2.4 + i * 1.77
      const distance = lieu.rayon + 42 + Math.sqrt(j) * 29 / echelle
      const x = lieu.x + Math.cos(cap) * distance, z = lieu.z + Math.sin(cap) * distance
      if (places.some(q => (q.x - x) ** 2 + (q.z - z) ** 2 < 185 ** 2)) continue
      if (!libre(obstacles, x, z, j < 60 ? 32 : 16) || surRue({ x, z }, 21)) continue
      let proche = voies[0], d2 = Infinity
      for (const q of voies) {
        const d = (q.x - x) ** 2 + (q.z - z) ** 2
        if (d < d2) { proche = q; d2 = d }
      }
      // Varier la direction de balade sans perdre le train de vue.
      const angle = Math.atan2(proche.x - x, proche.z - z) + (i % 2 ? -0.75 : 0.53)
      places.push({ x, z, rayon: 13, angle })
      break
    }
  }
  return places
}

// Garder les branches au-dessus des rues, mais jamais un tronc ou un
// bouquet au milieu de la chaussée. Index local pour les longues lignes.
function empriseRues(rues: Itineraire[]) {
  const cellules = new Map<number, Emplacement[]>()
  function cle(x: number, z: number) {
    return Math.floor(x / 50) + 65536 * Math.floor(z / 50)
  }
  for (const { points, liaison, route } of rues) {
    if (liaison === 'passage') continue
    for (const p of points) {
      const k = cle(p.x, p.z)
      if (!cellules.has(k)) cellules.set(k, [])
      cellules.get(k)!.push({ ...p, rayon: liaison ? 21 : route ? 14 : 9 })
    }
  }
  return (p: Sol, marge = 8) => {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const c = cellules.get(cle(p.x + i * 50, p.z + j * 50))
        if (c?.some((q) => (q.x - p.x) ** 2 + (q.z - p.z) ** 2 < (q.rayon + marge) ** 2)) return true
      }
    return false
  }
}
