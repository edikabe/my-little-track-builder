import type { Univers } from './univers.ts'

// Un emplacement par parcelle aujourd’hui. Les deux maisons du centre sont
// des ancrages distincts, même si le réseau les repousse sur une parcelle.
export function logement(univers: Univers, origine: 'ancrage' | 'parcelle', i: number, j = 0) {
  return `${univers}:${origine}:${i}:${j}`
}

const prenoms = [
  'Lou', 'Noa', 'Jade', 'Sami', 'Camille', 'Inès', 'Hugo', 'Lina',
  'Léon', 'Zoé', 'Amir', 'Iris', 'Aïcha', 'Tiago', 'Linh', 'Malo',
  'Yuki', 'Omar', 'Nora', 'Noé', 'Fatou', 'Diego', 'Hana', 'Ali',
  'Mei', 'Clément', 'Ananya', 'Kofi', 'Sarah', 'Mateo', 'Léa', 'Elias',
  'Jules', 'Amina', 'Yanis', 'Aya', 'Gabriel', 'Sofia', 'Ravi', 'Maya',
  'Kenji', 'Nour', 'Moussa', 'Nina', 'Liam', 'Alba', 'Bao', 'Yasmine',
  'Sacha', 'Clémence', 'Imran', 'Ivy', 'João', 'Awa', 'André', 'Rosa',
  'Robin', 'Malika', 'Oscar', 'Lucia', 'Naël', 'Zahra', 'Milan', 'Ada',
]

// Catalogue borné pour partager les maillages. Le même portrait sert à pied,
// sur n’importe quel deux-roues et dans les deux bulles d’information.
const peaux = [0x78412c, 0xf2ba88, 0xb86440, 0xffc7a2, 0x985434, 0xe9a465, 0x593326, 0xd88759]
const vestes = [0x268bcc, 0xe44587, 0xffb32a, 0x1bb798, 0x904eb5, 0xf34f30]
const cheveux = [0x392937, 0x673923, 0xd7832f, 0x242034, 0x95432f, 0xd8c6ae, 0x432924]
const casques = [0xffbd22, 0x9561e7, 0xf74745, 0xfff3cf, 0x02c6d3, 0x3448be]
const coiffures = ['boucles', 'court', 'couettes', 'frange'] as const
const portraits = Array.from({ length: 24 }, (_, i) => ({
  peau: peaux[i % 8], cheveux: cheveux[i % 7], coiffure: coiffures[(i + Math.floor(i / 8)) % 4],
  veste: vestes[(i + Math.floor(i / 6)) % 6], casque: casques[i % 6], lunettes: i % 3 === 1,
}))
export type Portrait = typeof portraits[number]
export function portrait(indice: number) { return portraits[indice % portraits.length] }

// Tirages indépendants du nombre de voisins, de la caméra et de l’horloge.
function tirage(cle: string) {
  let n = 2166136261
  for (let i = 0; i < cle.length; i++) n = Math.imul(n ^ cle.charCodeAt(i), 16777619)
  return (n ^ (n >>> 16)) >>> 0
}

export function voisin(domicile: string) {
  const id = `${domicile}/0`
  const prenom = prenoms[tirage(`nom/${id}`) % prenoms.length]
  const apparence = tirage(`visage/${id}`) % portraits.length
  return { id, prenom, apparence }
}
export type Voisin = ReturnType<typeof voisin>
