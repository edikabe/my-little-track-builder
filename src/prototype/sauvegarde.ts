import { acceptePassage } from './passage.ts'
import { pieces, type Rail } from './reseau.ts'

export type Plateau = { rails: Rail[]; passe: Rail[][]; futur: Rail[][] }
const version = 2
const profondeur = 20
const catalogue = new Map(pieces.map((piece) => [piece.id, piece]))

// Une référence du catalogue, jamais une copie de la géométrie ni du graphe de connexions.
function encoder(rails: Rail[]) {
  return rails.map(({ piece, x, y, cap, miroir, voie, passage }) => ({ id: piece.id, x, y, cap, miroir, voie, passage }))
}

export function serialiser({ rails, passe, futur }: Plateau) {
  return JSON.stringify({
    version,
    rails: encoder(rails),
    passe: passe.slice(-profondeur).map(encoder),
    futur: futur.slice(-profondeur).map(encoder),
  })
}

function decoder(liste: unknown, schema: number): Rail[] {
  if (!Array.isArray(liste)) throw new Error('Tracé absent')
  return liste.map(({ id, x, y, cap, miroir, voie, passage }) => {
    const piece = catalogue.get(id)
    if (!piece || ![x, y, cap].every(Number.isFinite) || cap % 45 !== 0 ||
        typeof miroir !== 'boolean' || (miroir && !piece.reversible) ||
        (voie !== undefined && (!Number.isInteger(voie) || voie < 0 || voie >= piece.trajets.length)))
      throw new Error('Rail invalide')
    const rail: Rail = { piece, x, y, cap, miroir }
    // Les circuits v1 n’avaient pas de route. La prochaine modification les écrit en v2.
    if (schema === 2 && passage !== undefined) {
      if (passage !== true || !acceptePassage(piece)) throw new Error('Passage invalide')
      rail.passage = true
    }
    return voie === undefined ? rail : { ...rail, voie }
  })
}

export function restaurer(texte: string): Plateau {
  const { version: schema, rails, passe, futur } = JSON.parse(texte)
  if ((schema !== 1 && schema !== version) || !Array.isArray(passe) || !Array.isArray(futur))
    throw new Error('Sauvegarde incompatible')
  const lire = (liste: unknown) => decoder(liste, schema)
  return { rails: lire(rails), passe: passe.map(lire), futur: futur.map(lire) }
}

export function sauvegarde(cle: string, avertir: (message: string) => void) {
  let dernier: string | null
  let initial: Plateau | undefined
  try {
    dernier = localStorage.getItem(cle)
    if (dernier !== null) initial = restaurer(dernier)
  } catch {
    // Ne jamais remplacer une sauvegarde plus récente ou illisible par le lac de démarrage.
    avertir('Sauvegarde inaccessible. Les modifications resteront dans cet onglet.')
    return { initial, enregistrer: () => {} }
  }
  function enregistrer(plateau: Plateau) {
    try {
      if (localStorage.getItem(cle) !== dernier) {
        avertir('Circuit modifié dans un autre onglet. Changements locaux non enregistrés.')
        return
      }
      const texte = serialiser(plateau)
      localStorage.setItem(cle, texte)
      dernier = texte
      avertir('')
    } catch {
      avertir('Circuit non enregistré. Vérifie le stockage du navigateur avant de quitter.')
    }
  }
  return { initial, enregistrer }
}
