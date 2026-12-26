import { profilPont, surPont, type Pont } from './pont.ts'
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
  angle: number
  avant: number
  apres: number
  pont?: Pont
}
export const familles = [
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
const arc = (rayonAxe * Math.PI) / 4
const format = (n: number) => n.toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' mm'

function ligne(de: Port, vers: Port): Trajet {
  const longueur = Math.hypot(vers.x - de.x, vers.y - de.y)
  return { de, vers, angle: 0, longueur, avant: longueur, apres: 0 }
}

// Les tangentes se rencontrent à un nœud de la trame. L'arc remplace le coin,
// en retirant R tan(22,5°) de chaque bras, sans déformer le rayon ni le pas.
function virage(de: Port, diagonale: boolean, angle: number, nom: string, tenon: boolean): Trajet {
  const entree = diagonale ? pasDiagonal : pas
  const sortie = diagonale ? pas : pasDiagonal
  const avant = entree - retrait,
    apres = sortie - retrait
  const d = direction(angle)
  const vers = { nom, x: sortie * d.x, y: entree + sortie * d.y, cap: angle, tenon }
  return { de, vers, angle, avant, apres, longueur: avant + arc + apres }
}

// Le train, les rainures et les contours échantillonnent la même abscisse curviligne.
export function surTrajet(t: Trajet, fraction: number): Pose {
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
  const rayon = Math.sign(t.angle) * rayonAxe
  const cap = debut + (distance - t.avant) / (rayon * rad)
  const b = direction(cap)
  return {
    x: t.de.x + t.avant * a.x + rayon * (a.y - b.y),
    y: t.de.y + t.avant * a.y + rayon * (b.x - a.x),
    cap,
  }
}

type Embouts = 'FM' | 'MF' | 'FF' | 'MM'
function reference(famille: Famille, diagonale: boolean, embouts: Embouts): Piece {
  const pasLocal = diagonale ? pasDiagonal : pas
  const de = { nom: 'A', x: 0, y: 0, cap: 180, tenon: embouts[0] === 'M' }
  const tenon = embouts[1] === 'M'
  const simple = (longueur: number) => ligne(de, { nom: 'B', x: 0, y: longueur, cap: 0, tenon })
  const fermeture = embouts === 'FF' ? '2 encoches' : embouts === 'MM' ? '2 tenons' : undefined
  const suffixe = embouts === 'FM' ? '' : `-${embouts}`
  const axe = diagonale ? 'D' : 'A'
  const orientation = diagonale ? 'diagonale' : 'axe'
  function piece(id: string, nom: string, detail: string, trajets: Trajet[]): Piece {
    return {
      id: id + suffixe,
      nom,
      famille,
      diagonale,
      fermeture,
      trajets,
      legende: famille === 'virage' ? `45° · R${rayonAxe}` : detail,
      detail: fermeture ? `${detail} · ${fermeture}` : detail,
      reversible: famille === 'virage' || famille === 'deux',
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
      )
    case 'pont': {
      const emprise = (diagonale ? 6 : 8) * pasLocal
      const pont = profilPont(emprise)
      const trajet = { ...simple(emprise), longueur: pont.longueur, pont }
      return piece(`PONT-${axe}`, 'Pont', format(emprise), [trajet])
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

// Une courbe relie toujours un axe et une diagonale : retourner le sens de ses
// embouts donne une autre référence, contrairement à un simple effet miroir.
function variantes(famille: Famille): Embouts[] {
  switch (famille) {
    case 'croisement':
      return ['FM']
    case 'deux':
    case 'trois':
    case 'y':
      return ['FM', 'MF']
    case 'virage':
      return ['FM', 'MF', 'FF', 'MM']
    default:
      return ['FM', 'FF', 'MM']
  }
}
export const pieces = familles.flatMap((famille) => {
  const axes = famille === 'virage' ? [false] : [false, true]
  return axes.flatMap((diagonale) => variantes(famille).map((e) => reference(famille, diagonale, e)))
})
