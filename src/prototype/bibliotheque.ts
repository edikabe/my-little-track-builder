import type { Rail } from './reseau.ts'
import { restaurer, serialiser } from './sauvegarde.ts'

type Stockage = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>
export type Circuit = { nom: string; modifie: number; rails: Rail[]; source: string }

const nettoyer = (nom: string) => nom.trim().replace(/\s+/gu, ' ').normalize()
const identifiant = (nom: string) => nettoyer(nom).toLocaleLowerCase('fr')

// Une clé par nom : une copie illisible n’empêche pas de relire les autres.
// La reprise automatique reste indépendante, avec son propre historique.
export function bibliotheque(prefixe: string, stockage: Stockage = localStorage) {
  const cle = (nom: string) => `${prefixe}:${identifiant(nom)}`
  function lister() {
    const circuits: Circuit[] = []
    let illisibles = 0
    for (let i = 0; i < stockage.length; i++) {
      const id = stockage.key(i)
      if (!id?.startsWith(`${prefixe}:`)) continue
      const source = stockage.getItem(id)
      if (source === null) continue
      try {
        const { version, nom, modifie, trace } = JSON.parse(source)
        if (version !== 1 || typeof trace !== 'string' || typeof nom !== 'string' ||
            !nom || nom.length > 48 || nettoyer(nom) !== nom || cle(nom) !== id ||
            !Number.isSafeInteger(modifie) || Number.isNaN(new Date(modifie).getTime()))
          throw new Error('Fiche incompatible')
        circuits.push({ nom, modifie, rails: restaurer(trace).rails, source })
      } catch {
        illisibles++
      }
    }
    circuits.sort((a, b) => b.modifie - a.modifie || a.nom.localeCompare(b.nom, 'fr'))
    return { circuits, illisibles }
  }

  // Relire au clic, notamment après une confirmation laissée ouverte dans un autre onglet.
  function verifier(nom: string, attendu?: Circuit) {
    const id = cle(nom)
    if ((attendu && id !== cle(attendu.nom)) || stockage.getItem(id) !== (attendu?.source ?? null))
      throw new Error('Ce circuit a changé ou est inaccessible. Vérifie la liste ou choisis un autre nom.')
    return id
  }
  function enregistrer(saisie: string, rails: Rail[], remplacer?: Circuit) {
    const nom = nettoyer(saisie)
    if (!nom || nom.length > 48) throw new Error('Choisis un nom de 1 à 48 caractères.')
    const trace = serialiser({ rails, passe: [], futur: [] })
    const id = verifier(nom, remplacer)
    stockage.setItem(id, JSON.stringify({ version: 1, nom, modifie: Date.now(), trace }))
    return nom
  }
  function ouvrir(circuit: Circuit) {
    verifier(circuit.nom, circuit)
    return circuit.rails
  }
  function supprimer(circuit: Circuit) {
    stockage.removeItem(verifier(circuit.nom, circuit))
  }
  return { lister, enregistrer, ouvrir, supprimer }
}

export function chercher(circuits: Circuit[], nom: string) {
  const id = identifiant(nom)
  return circuits.find((circuit) => identifiant(circuit.nom) === id)
}
