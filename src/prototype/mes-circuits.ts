import { ChevronRight, Map, Trash2, createElement } from 'lucide'
import { bibliotheque, chercher, type Circuit } from './bibliotheque'
import { exemple, monde, surTrajet, type Rail } from './reseau'
import './mes-circuits.css'

const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })
const quantite = (rails: Rail[]) => `${rails.length} pièce${rails.length === 1 ? '' : 's'}`

// Dessiner les axes des voies, sans capturer la scène ni stocker d'image.
export function miniature(rails: Rail[]) {
  if (!rails.length) return createElement(Map, { 'aria-hidden': 'true' })
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  const chemin = document.createElementNS(svg.namespaceURI, 'path')
  let gauche = Infinity, haut = Infinity, droite = -Infinity, bas = -Infinity
  let d = ''
  for (const rail of rails) {
    for (const trajet of rail.piece.trajets) {
      const pas = trajet.demiS ? 12 : trajet.angle ? Math.ceil(Math.abs(trajet.angle) / 45) * 6 : 1
      for (let i = 0; i <= pas; i++) {
        const { x, y } = monde(rail, surTrajet(trajet, i / pas))
        gauche = Math.min(gauche, x)
        droite = Math.max(droite, x)
        haut = Math.min(haut, -y)
        bas = Math.max(bas, -y)
        d += `${i ? 'L' : 'M'}${Math.round(x)} ${Math.round(-y)}`
      }
    }
  }
  svg.setAttribute('viewBox', `${gauche - 1} ${haut - 1} ${droite - gauche + 2} ${bas - haut + 2}`)
  svg.setAttribute('aria-hidden', 'true')
  chemin.setAttribute('d', d)
  svg.append(chemin)
  return svg
}

export function mesCircuits(prefixe: string, plateau: () => Rail[], charger: (rails: Rail[]) => void) {
  const el = (id: string) => document.getElementById(id)!
  const dialogue = el('circuits') as HTMLDialogElement
  const confirmation = el('circuit-confirm') as HTMLDialogElement
  const nom = el('circuit-name') as HTMLInputElement
  const formulaire = el('save-circuit') as HTMLFormElement
  const liste = el('saved-circuits')
  const statut = el('circuit-status')
  const alerte = el('circuit-warning')
  const suggestions = new WeakMap<Rail[], string>()
  const indication = 'Les copies restent dans ce navigateur uniquement.'
  const valider = formulaire.querySelector('button')!
  let biblio: ReturnType<typeof bibliotheque>
  let circuits: Circuit[] = []

  function confirmer(action: 'Supprimer' | 'Remplacer', circuit: Circuit, faire: () => void) {
    const retirer = action === 'Supprimer'
    el('confirm-title').textContent = `${action} « ${circuit.nom} » ?`
    el('confirm-note').textContent = retirer
      ? 'La copie sera supprimée de ce navigateur. Le plateau ne changera pas.'
      : `Le tracé enregistré (${quantite(circuit.rails)}) sera remplacé par le plateau actuel (${quantite(plateau())}).`
    const bouton = el('confirm-action')
    bouton.className = retirer ? 'remove' : 'accept'
    bouton.textContent = action
    bouton.onclick = () => {
      confirmation.close()
      faire()
    }
    confirmation.showModal()
  }
  el('confirm-cancel').onclick = () => confirmation.close()

  function ouvrir(rails: Rail[], titre = '') {
    dialogue.close()
    charger(rails)
    suggestions.set(rails, titre)
  }

  function avertir(message: string) {
    alerte.textContent = message
    alerte.hidden = false
  }
  function agir(action: () => void) {
    try {
      action()
    } catch (erreur) {
      afficher()
      avertir(erreur instanceof Error && !(erreur instanceof DOMException)
        ? erreur.message
        : 'Opération impossible. Vérifie le stockage et l’espace disponible dans ce navigateur.')
    }
  }
  function supprimer(circuit: Circuit) {
    biblio.supprimer(circuit)
    if (chercher(circuits, nom.value) === circuit) nom.value = ''
    afficher(`« ${circuit.nom} » supprimé.`)
    el('circuits-close').focus({ preventScroll: true })
  }
  function carte(circuit: Circuit) {
    const ligne = document.createElement('li')
    const choix = document.createElement('button')
    choix.className = 'open-circuit'
    choix.setAttribute('aria-label', `Ouvrir « ${circuit.nom} » · ${quantite(circuit.rails)}`)
    const titre = document.createElement('span')
    titre.textContent = circuit.nom
    const detail = document.createElement('small')
    detail.textContent = `${quantite(circuit.rails)} · ${date.format(circuit.modifie)}`
    titre.append(detail)
    choix.append(miniature(circuit.rails), titre, createElement(ChevronRight, { 'aria-hidden': 'true' }))
    choix.onclick = () => agir(() => ouvrir(biblio.ouvrir(circuit), circuit.nom))
    const retrait = document.createElement('button')
    retrait.className = 'remove'
    retrait.title = `Supprimer « ${circuit.nom} »`
    retrait.setAttribute('aria-label', retrait.title)
    retrait.append(createElement(Trash2, { 'aria-hidden': 'true' }))
    retrait.onclick = () => confirmer('Supprimer', circuit, () => agir(() => supprimer(circuit)))
    ligne.append(choix, retrait)
    return ligne
  }
  function afficher(message = indication) {
    statut.textContent = message
    alerte.hidden = true
    let illisibles = 0
    try {
      biblio = bibliotheque(prefixe)
      const resultat = biblio.lister()
      circuits = resultat.circuits
      illisibles = resultat.illisibles
      valider.disabled = nom.disabled = false
    } catch {
      circuits = []
      valider.disabled = nom.disabled = true
      avertir('Impossible d’accéder aux circuits. Vérifie le stockage du navigateur.')
    }
    if (illisibles) avertir('Certains circuits sont illisibles. Ils ont été conservés sans modification.')
    el('circuits-empty').hidden = circuits.length > 0 || !alerte.hidden
    el('saved-count').textContent = circuits.length ? String(circuits.length) : ''
    liste.replaceChildren(...circuits.map(carte))
    liste.scrollTop = 0
  }

  formulaire.onsubmit = (e) => {
    e.preventDefault()
    if (valider.disabled) return
    const ancien = chercher(circuits, nom.value)
    const enregistrer = () => agir(() => {
      nom.value = biblio.enregistrer(nom.value, plateau(), ancien)
      suggestions.set(plateau(), nom.value)
      afficher(`« ${nom.value} » enregistré dans ce navigateur.`)
    })
    if (ancien) confirmer('Remplacer', ancien, enregistrer)
    else enregistrer()
  }
  nom.oninput = () => { statut.textContent = indication }
  el('presets').onclick = () => {
    el('circuit-count').textContent = quantite(plateau())
    afficher()
    nom.value = chercher(circuits, suggestions.get(plateau()) ?? '')?.nom ?? ''
    if (nom.value) statut.textContent = 'Garde le même nom pour mettre à jour ce circuit ou change-le pour créer une copie.'
    dialogue.showModal()
    dialogue.scrollTop = 0
  }
  el('circuits-close').onclick = () => dialogue.close()
  dialogue.onclick = (e) => {
    if (e.target === dialogue) dialogue.close()
  }
  for (const b of dialogue.querySelectorAll<HTMLButtonElement>('[data-example]')) {
    b.onclick = () => {
      const ex = b.dataset.example
      const modele = ex === 'huit' || ex === 'boucle' || ex === 'pont' || ex === 'village' ||
        ex === 'arches' || ex === 'ruban' ? ex : 'lac'
      ouvrir(ex === 'vide' ? [] : exemple(modele))
    }
  }
  // Préremplir le nom après une pose, sans le confondre avec celui d’un autre tracé après Annuler.
  return (avant: Rail[], apres: Rail[]) => {
    const titre = suggestions.get(avant)
    if (titre) suggestions.set(apres, titre)
  }
}
