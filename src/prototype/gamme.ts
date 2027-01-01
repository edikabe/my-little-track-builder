import { profilPont, profilViaduc, reglagesPont, surPont, type Pont } from './pont.ts'
import gamme from '../../docs/catalogue/gamme.json' with { type: 'json' }

export const { pas, rayonAxe, profilCible: profil, raccords } = gamme
export const rad = Math.PI / 180
export type Point = { x: number; y: number }
export type Pose = Point & { cap: number; z?: number; pente?: number }
export type Port = Pose & { nom: string; tenon: boolean }
export type Trajet = {
  de: Port
  vers: Port
  longueur: number
  angle: number // variation nette de cap, nulle aussi pour le S
  avant: number
  apres: number
  rayon?: number
  demiS?: Trajet // seconde moitié obtenue par symétrie centrale
  pont?: Pont
}
export const classiques = [
  'droite',
  'courte',
  'longue',
  'virage',
  'deux',
  'trois',
  'croisement',
  'y',
  'pont',
] as const
export const aventures = [
  'grand', 'quart', 'epingle',
  'chicane', 'bretelle', 'losange',
  'tunnel', 'viaduc', 'suspendu',
] as const
export const familles = [...classiques, ...aventures] as const
export type Famille = (typeof familles)[number]
export type Piece = {
  famille: Famille
  id: string
  nom: string
  detail: string
  legende: string
  diagonale: boolean // orientation de l'axe du raccord A sur le plateau
  reversible: boolean
  ports: Port[]
  trajets: Trajet[]
  fermeture?: string
  // Débord du portail ou des pylônes par rapport au rail, en projection au sol.
  abords?: { demiLargeur: number; retrait: number }
}

// Repère en mm, cap horaire depuis +Y. Le rendu convertit Y en −Z.
export function direction(cap: number) {
  return { x: Math.sin(cap * rad), y: Math.cos(cap * rad) }
}
export function oblique(cap: number) {
  return cap % 90 !== 0
}
const pasDiagonal = pas * Math.SQRT2
const retrait = rayonAxe * Math.tan(22.5 * rad)
const millimetres = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
export const format = (n: number) => millimetres.format(n) + ' mm'

function ligne(de: Port, vers: Port): Trajet {
  const longueur = Math.hypot(vers.x - de.x, vers.y - de.y)
  return { de, vers, angle: 0, longueur, avant: longueur, apres: 0 }
}

function courbe(de: Port, vers: Port, avant: number, apres: number, rayon = rayonAxe): Trajet {
  const angle = vers.cap
  return { de, vers, angle, avant, apres, rayon, longueur: avant + rayon * Math.abs(angle) * rad + apres }
}

// Les tangentes se rencontrent à un nœud de la trame. Sur la grande courbe,
// doubler les bras ET le rayon revient à ajouter une courte de chaque côté.
function virage(de: Port, diagonale: boolean, angle: number, nom: string, tenon: boolean, facteur = 1): Trajet {
  const entree = diagonale ? pasDiagonal : pas
  const sortie = diagonale ? pas : pasDiagonal
  const d = direction(angle)
  const vers = { nom, x: facteur * sortie * d.x, y: facteur * (entree + sortie * d.y), cap: angle, tenon }
  return courbe(de, vers, facteur * (entree - retrait), facteur * (sortie - retrait), facteur * rayonAxe)
}

// Les deux voies parallèles sont séparées de deux pas locaux, comme les arches
// du viaduc. La jonction centrale est tangente à 45°, jamais un coude.
function chicane(de: Port, pasLocal: number, nom: string, tenon: boolean): Trajet {
  const milieu = { nom: '', x: pasLocal, y: 2 * pasLocal, cap: 45, tenon }
  const demiS = courbe(de, milieu, pasLocal - retrait, pasLocal * Math.SQRT2 - retrait)
  const vers = { nom, x: 2 * pasLocal, y: 4 * pasLocal, cap: 0, tenon }
  return { de, vers, demiS, angle: 0, avant: demiS.avant, apres: demiS.avant, longueur: 2 * demiS.longueur }
}

// Le train, les rainures et les contours échantillonnent la même abscisse curviligne.
export function surTrajet(t: Trajet, fraction: number): Pose {
  if (t.demiS) {
    if (fraction <= 0.5) return surTrajet(t.demiS, 2 * fraction)
    const p = surTrajet(t.demiS, 2 * (1 - fraction))
    return { x: t.vers.x - p.x, y: t.vers.y - p.y, cap: p.cap }
  }
  const debut = t.de.cap + 180
  const distance = fraction * t.longueur
  if (t.pont) return { x: 0, cap: 0, ...surPont(t.pont, distance) }
  const a = direction(debut)
  if (distance <= t.avant || !t.angle) {
    return { x: t.de.x + a.x * distance, y: t.de.y + a.y * distance, cap: debut }
  }
  if (distance >= t.longueur - t.apres) {
    const b = direction(t.vers.cap)
    const reste = t.longueur - distance
    return { x: t.vers.x - b.x * reste, y: t.vers.y - b.y * reste, cap: debut + t.angle }
  }
  const rayon = Math.sign(t.angle) * t.rayon!
  const cap = debut + (distance - t.avant) / (rayon * rad)
  const b = direction(cap)
  return {
    x: t.de.x + t.avant * a.x + rayon * (a.y - b.y),
    y: t.de.y + t.avant * a.y + rayon * (b.x - a.x),
    cap,
  }
}

type Embouts = 'FM' | 'MF' | 'FF' | 'MM'
function reference(famille: Famille, diagonale: boolean, embouts: Embouts, reglage = reglagesPont[0]): Piece {
  const pasLocal = diagonale ? pasDiagonal : pas
  const de = { nom: 'A', x: 0, y: 0, cap: 180, tenon: embouts[0] === 'M' }
  const tenon = embouts[1] === 'M'
  const simple = (longueur: number) => ligne(de, { nom: 'B', x: 0, y: longueur, cap: 0, tenon })
  const fermeture = embouts === 'FF' ? '2 encoches' : embouts === 'MM' ? '2 tenons' : undefined
  const suffixe = embouts === 'FM' ? '' : `-${embouts}`
  const axe = diagonale ? 'D' : 'A'
  const orientation = diagonale ? 'diagonale' : 'axe'
  function piece(id: string, nom: string, detail: string, trajets: Trajet[], legende = detail): Piece {
    return {
      id: id + suffixe,
      nom,
      famille,
      diagonale,
      fermeture,
      trajets,
      legende,
      detail: fermeture ? `${detail} · ${fermeture}` : detail,
      reversible: ['virage', 'deux', 'grand', 'quart', 'epingle', 'chicane', 'bretelle', 'losange'].includes(famille),
      ports: [...new Set(trajets.flatMap((t) => [t.de, t.vers]))],
    }
  }
  switch (famille) {
    case 'courte':
    case 'droite':
    case 'longue': {
      const n = { courte: 1, droite: 2, longue: 3 }[famille]
      const longueur = n * pasLocal
      const id = diagonale ? `D${n}` : String(longueur).padStart(3, '0')
      const nom = { courte: 'Courte', droite: 'Droite', longue: 'Longue' }[famille]
      return piece(`DRT-${id}`, nom, format(longueur), [simple(longueur)])
    }
    case 'virage':
      return piece(
        'CRB-45',
        'Virage',
        fermeture ? '45°' : `45° · tenon côté ${de.tenon ? 'axe' : 'diagonale'}`,
        [virage(de, false, 45, 'B', tenon)],
        `45° · R${rayonAxe}`,
      )
    case 'grand':
      return piece(
        'CRB-45-XL', 'Grand virage',
        fermeture ? '45° large' : `45° large · tenon côté ${de.tenon ? 'axe' : 'diagonale'}`,
        [virage(de, false, 45, 'B', tenon, 2)], `45° · R${2 * rayonAxe}`,
      )
    case 'quart':
    case 'epingle': {
      // Même sortie que 2 ou 4 virages successifs : (3,3) sur axe,
      // (2,2) en diagonale pour le quart de tour, puis le double en largeur.
      const bras = (diagonale ? 2 : 3) * pasLocal
      if (famille === 'quart') {
        const vers = { nom: 'B', x: bras, y: bras, cap: 90, tenon }
        const plat = bras - rayonAxe
        return piece(`CRB-90-${axe}`, 'Quart de tour', `90° · ${orientation}`,
          [courbe(de, vers, plat, plat)], '2 virages')
      }
      const vers = { nom: 'B', x: 2 * bras, y: 0, cap: 180, tenon }
      return piece(`CRB-180-${axe}`, 'Épingle', `180° · ${orientation}`,
        [courbe(de, vers, pasLocal / 2, pasLocal / 2, bras)], '4 virages')
    }
    case 'chicane':
      return piece(`CRB-S-${axe}`, 'Chicane', `Décalage ${format(2 * pasLocal)}`,
        [chicane(de, pasLocal, 'B', tenon)], '4 × 2 pas')
    case 'bretelle':
      return piece(`AIG-S-${axe}`, 'Bretelle', `Voies espacées de ${format(2 * pasLocal)}`,
        [simple(4 * pasLocal), chicane(de, pasLocal, 'D', tenon)], '2 parallèles')
    case 'losange': {
      // Une seule référence : A–B toujours sur l'axe, G–D en diagonale.
      const g = { nom: 'G', x: -2 * pas, y: 0, cap: -135, tenon: false }
      const d = { nom: 'D', x: 2 * pas, y: 4 * pas, cap: 45, tenon: true }
      return piece('CRO-45', 'Croisement', '45° · en biais', [simple(4 * pas), ligne(g, d)])
    }
    case 'tunnel': {
      const longueur = 4 * pasLocal
      return {
        ...piece(`TUN-${axe}`, 'Tunnel', format(longueur), [simple(longueur)]),
        abords: { demiLargeur: 44, retrait: 30 },
      }
    }
    case 'viaduc':
    case 'suspendu': {
      const base = (diagonale ? 6 : 8) * pasLocal
      const viaduc = famille === 'viaduc'
      const pont = viaduc
        ? profilViaduc(base, pasLocal)
        : profilPont(base, pasLocal, { a: 0, arche: 4, b: 0 })
      const trajet = { ...simple(pont.emprise), longueur: pont.longueur, pont }
      const taille = format(pont.emprise)
      if (viaduc) return {
        ...piece(`VIA-${axe}`, 'Viaduc', `${taille} · 3 arches`, [trajet], '3 arches'),
        abords: { demiLargeur: 21, retrait: pont.rampe - 50 },
      }
      return {
        ...piece(`SUSP-${axe}`, 'Pont suspendu', taille, [trajet]),
        abords: { demiLargeur: 32, retrait: pont.rampe - 12 },
      }
    }
    case 'pont': {
      const pont = profilPont((diagonale ? 6 : 8) * pasLocal, pasLocal, reglage)
      const trajet = { ...simple(pont.emprise), longueur: pont.longueur, pont }
      const legende = format(pont.emprise)
      const { a, arche, b } = reglage
      if (!a && !arche && !b) return piece(`PONT-${axe}`, 'Pont', legende, [trajet])
      const id = `PONT-${axe}-O${arche}-A${a}-B${b}`
      const detail = `${legende} · Arche ${format(pont.ouverture)} · Plats ${format(pont.platA)} / ${format(pont.platB)}`
      return { ...piece(id, 'Pont', detail, [trajet]), legende }
    }
    case 'y':
      return piece(`AIG-Y-${axe}`, 'Aiguillage Y', 'Deux courbes', [
        virage(de, diagonale, -45, 'G', tenon),
        virage(de, diagonale, 45, 'D', tenon),
      ])
    case 'croisement': {
      const g = { nom: 'G', x: -pasLocal, y: pasLocal, cap: -90, tenon: false }
      const d = { nom: 'D', x: pasLocal, y: pasLocal, cap: 90, tenon: true }
      return piece(`CRO-90-${axe}`, 'Croisement', `90° · ${orientation}`, [simple(2 * pasLocal), ligne(g, d)])
    }
    case 'deux':
    case 'trois': {
      const trajets = [simple(2 * pasLocal), virage(de, diagonale, -45, 'G', tenon)]
      if (famille === 'trois') trajets.push(virage(de, diagonale, 45, 'D', tenon))
      const n = trajets.length
      return piece(`AIG-${n}-${axe}`, 'Aiguillage', `${n} voies · ${orientation}`, trajets)
    }
  }
}

// Les deux bouts coïncident, pas nécessairement les contours ni les distances
// parcourues. Afficher la recette avant la pose, même sur écran tactile.
export function repere(piece: Piece) {
  switch (piece.famille) {
    case 'grand': return 'Courte + virage + courte'
    case 'quart': return 'Comme 2 virages du même côté'
    case 'epingle': return 'Comme 4 virages du même côté'
    case 'chicane': return '4 pas en avant, 2 de côté'
    case 'bretelle': return '2 sorties espacées de 2 pas'
    case 'losange': return '2 droites par traversée'
    case 'tunnel': return 'Comme 2 droites'
    case 'viaduc':
    case 'suspendu': return 'Droite + pont + droite'
  }
}

// Une courbe de 45° relie un axe et une diagonale : retourner le sens de ses
// embouts donne une autre référence, contrairement à un simple effet miroir.
function variantes(famille: Famille): Embouts[] {
  switch (famille) {
    case 'croisement':
    case 'losange':
      return ['FM']
    case 'deux':
    case 'trois':
    case 'y':
    case 'bretelle':
      return ['FM', 'MF']
    case 'virage':
    case 'grand':
      return ['FM', 'MF', 'FF', 'MM']
    default:
      return ['FM', 'FF', 'MM']
  }
}
export const piecesDeBase = familles.flatMap((famille) => {
  const axes = ['virage', 'grand', 'losange'].includes(famille) ? [false] : [false, true]
  return axes.flatMap((diagonale) => variantes(famille).map((e) => reference(famille, diagonale, e)))
})

// Une référence par objet physique. Avec deux embouts identiques, retourner
// un pont asymétrique échange ses plats : ne pas le compter deux fois en stock.
const pontsAjustes = [false, true].flatMap((diagonale) =>
  reglagesPont.slice(1).flatMap((reglage) =>
    variantes('pont')
      .filter((e) => e === 'FM' || reglage.a <= reglage.b)
      .map((e) => reference('pont', diagonale, e, reglage)),
  ),
)
export const pieces = [...piecesDeBase, ...pontsAjustes]
export const ponts = pieces.filter((p) => p.famille === 'pont')
