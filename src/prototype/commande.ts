import { ArrowRight, Check, CircleCheck, Download, Minus, Plus, ShoppingCart, createElement } from 'lucide'
import { pieces, type Piece, type Rail } from './reseau'
import { estimationLisible, estimerCommande, prixUnitaire } from './estimation'
import './commande.css'

type Ligne = { piece: Piece; quantite: number }
type Commande = { numero: string; date: Date; lignes: Ligne[] }

// Compter les exemplaires posés, pas les orientations, les aperçus ou les éléments d'un aiguillage.
function listeDuCircuit(rails: Rail[]) {
  const quantites = new Map<string, number>()
  for (const { piece } of rails) quantites.set(piece.id, (quantites.get(piece.id) ?? 0) + 1)
  return pieces.map((piece) => ({ piece, quantite: quantites.get(piece.id) ?? 0 })).filter((l) => l.quantite > 0)
}

function telecharger(commande: Commande) {
  const contenu = [
    ['Commande locale', 'Date', 'Référence', 'Pièce', 'Détail', 'Quantité'],
    ...commande.lignes.map(({ piece, quantite }) => [
      commande.numero,
      commande.date.toISOString(),
      piece.id,
      piece.nom,
      piece.detail,
      quantite,
    ]),
  ]
    .map((ligne) => ligne.join(';'))
    .join('\r\n')
  const url = URL.createObjectURL(new Blob(['\uFEFF', contenu], { type: 'text/csv;charset=utf-8' }))
  const lien = document.createElement('a')
  lien.href = url
  lien.download = `${commande.numero}.csv`
  lien.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function commandesLocales(miniature: (piece: Piece) => string) {
  const ouvrir = document.querySelector<HTMLButtonElement>('#order')!
  const dialogue = document.querySelector<HTMLDialogElement>('#order-dialog')!
  const titre = dialogue.querySelector<HTMLElement>('#order-title')!
  const note = dialogue.querySelector<HTMLElement>('#order-note')!
  const liste = dialogue.querySelector('#order-lines')!
  const historique = dialogue.querySelector<HTMLSelectElement>('#order-history')!
  const retour = dialogue.querySelector<HTMLButtonElement>('#order-back')!
  const suite = dialogue.querySelector<HTMLButtonElement>('#order-next')!
  const commandes: Commande[] = []
  const fermer = () => dialogue.close()
  dialogue.querySelector<HTMLButtonElement>('#order-close')!.onclick = fermer

  function page(etape: string, nom: string, description: string, termine = false) {
    dialogue.querySelector('.order-icon')!.replaceChildren(createElement(termine ? CircleCheck : ShoppingCart))
    dialogue.querySelector('#order-step')!.textContent = etape
    titre.textContent = nom
    note.textContent = description
    historique.hidden = true
    liste.replaceChildren()
    suite.disabled = false
    dialogue.querySelector('#order-content')!.scrollTop = 0
    titre.focus({ preventScroll: true })
  }
  function total(lignes: Ligne[]) {
    const { nombre: n, credits } = estimerCommande(lignes)
    dialogue.querySelector('#order-total')!.textContent =
      `${n} pièce${n === 1 ? '' : 's'} · ${lignes.length} référence${lignes.length === 1 ? '' : 's'} · Estimation : ${estimationLisible(credits)}`
    suite.disabled = !n
  }
  function ajouterLigne({ piece, quantite }: Ligne, editable = false) {
    const li = document.createElement('li')
    const libelle = document.createElement(editable ? 'label' : 'div')
    const image = document.createElement('img')
    image.alt = ''
    image.src = miniature(piece)
    const nom = document.createElement('span')
    nom.textContent = `${piece.nom} · ${piece.detail}`
    const detail = document.createElement('small')
    detail.textContent = piece.id + (editable ? ` · ${quantite} sur le circuit` : '')
    const tarif = document.createElement('small')
    const prix = prixUnitaire(piece)
    function afficherPrix(n: number) {
      tarif.textContent = `${n} × ${prix.toLocaleString('fr-FR')} crédits = ${(n * prix).toLocaleString('fr-FR')} crédits`
    }
    if (!editable) afficherPrix(quantite)
    nom.append(detail, tarif)
    libelle.append(image, nom)
    li.append(libelle)
    liste.append(li)
    return { li, libelle, afficherPrix }
  }
  function recap(lignes: Ligne[]) {
    for (const ligne of lignes) {
      const { li } = ajouterLigne(ligne)
      const q = document.createElement('strong')
      q.textContent = `× ${ligne.quantite}`
      li.append(q)
    }
    total(lignes)
  }
  function recu(commande: Commande, nouvelle = false, revenir?: () => void) {
    page(
      commande.numero,
      nouvelle ? 'Commande créée' : 'Commande locale',
      'Simulation sans envoi ni paiement. Télécharge le CSV pour conserver la commande après le rechargement de la page.',
      true,
    )
    historique.hidden = commandes.length < 2
    historique.value = commande.numero
    recap(commande.lignes)
    retour.textContent = revenir ? 'Retour' : 'Fermer'
    retour.onclick = revenir ?? fermer
    historique.onchange = () => recu(commandes[historique.selectedIndex], false, revenir)
    suite.replaceChildren(createElement(Download), 'Télécharger le CSV')
    suite.onclick = () => telecharger(commande)
  }

  function preparer(rails: Rail[]) {
    const besoins = listeDuCircuit(rails)
    const choix = besoins.map((l) => ({ ...l }))
    const selection = () => choix.filter((l) => l.quantite > 0)
    function modifier() {
      page(
        'Étape 1 sur 2',
        'Pièces du circuit',
        `Circuit complet : ${estimationLisible(estimerCommande(besoins).credits)}. Décoche ou retire les pièces que tu as déjà.`,
      )
      besoins.forEach((besoin, i) => {
        const ligne = choix[i]
        const { li, libelle, afficherPrix } = ajouterLigne(besoin, true)
        const caseChoix = document.createElement('input')
        caseChoix.type = 'checkbox'
        libelle.prepend(caseChoix)
        const ajuster = document.createElement('div')
        ajuster.className = 'order-quantity'
        const moins = document.createElement('button'),
          plus = document.createElement('button')
        const q = document.createElement('output')
        moins.append(createElement(Minus))
        plus.append(createElement(Plus))
        moins.setAttribute('aria-label', `Diminuer ${ligne.piece.nom} ${ligne.piece.detail}`)
        plus.setAttribute('aria-label', `Augmenter ${ligne.piece.nom} ${ligne.piece.detail}`)
        ajuster.append(moins, q, plus)
        li.append(ajuster)
        function changer(n: number) {
          ligne.quantite = Math.max(0, Math.min(n, besoin.quantite))
          q.value = String(ligne.quantite)
          afficherPrix(ligne.quantite)
          caseChoix.checked = ligne.quantite > 0
          moins.disabled = !ligne.quantite
          plus.disabled = ligne.quantite === besoin.quantite
          total(selection())
        }
        caseChoix.onchange = () => changer(caseChoix.checked ? besoin.quantite : 0)
        moins.onclick = () => changer(ligne.quantite - 1)
        plus.onclick = () => changer(ligne.quantite + 1)
        changer(ligne.quantite)
      })
      retour.textContent = commandes.length ? `Commandes (${commandes.length})` : 'Annuler'
      retour.onclick = commandes.length ? () => recu(commandes[0], false, modifier) : fermer
      suite.replaceChildren('Valider la liste', createElement(ArrowRight))
      suite.onclick = verifier
    }
    function verifier() {
      const lignes = selection().map((l) => ({ ...l }))
      if (!lignes.length) return
      page(
        'Étape 2 sur 2',
        'Vérifier la commande',
        'Seules ces pièces seront ajoutées à la commande locale. Aucun envoi au prestataire, aucun paiement.',
      )
      recap(lignes)
      retour.textContent = 'Modifier'
      retour.onclick = modifier
      suite.replaceChildren(createElement(Check), 'Confirmer la commande')
      suite.onclick = (event) => {
        // Un double-clic sur « Valider la liste » ne doit pas confirmer la commande.
        if (event.detail > 1) return
        const date = new Date()
        const numero = `MLT-${date.getTime().toString(36).toUpperCase()}`
        const commande = { numero, date, lignes }
        commandes.unshift(commande)
        historique.prepend(new Option(`${numero} · ${date.toLocaleTimeString('fr-FR')}`, numero))
        recu(commande, true)
      }
    }
    modifier()
  }

  return (rails: Rail[]) => {
    ouvrir.disabled = !rails.length && !commandes.length
    ouvrir.onclick = () => {
      dialogue.showModal()
      if (rails.length) preparer(rails)
      else recu(commandes[0])
    }
  }
}
