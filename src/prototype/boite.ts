import { pieces, piecesDeBase, type Rail, type Piece } from './reseau.ts'
import { famillesLiaison, type Stock } from './relier.ts'

// Les quantités possédées ne sont ni les exemplaires placés ni une commande.
// La boîte de cette session ne limite que les propositions du finisseur.
export function boiteDeSession(miniature: (piece: Piece) => string) {
  const dialogue = document.querySelector<HTMLDialogElement>('#stock')!
  const form = dialogue.querySelector('form')!
  const liste = dialogue.querySelector('#stock-list')!
  const totaux = new Map<string, number>()
  let limite = false
  function ouvrir(rails: Rail[], recalculer: () => void) {
    liste.replaceChildren()
    for (const famille of famillesLiaison) {
      const groupe = pieces.filter((p) => p.famille === famille)
      const titre = document.createElement('h3')
      const img = document.createElement('img')
      img.alt = ''
      img.src = miniature(groupe[0])
      titre.append(img, groupe[0].nom)
      liste.append(titre)
      const supplements = new Map<boolean, HTMLDetailsElement>()
      for (const p of groupe) {
        const utilises = rails.filter((r) => r.piece.id === p.id).length
        const ligne = document.createElement('label')
        ligne.innerHTML = `<span>${p.detail}<small>${p.id} · ${utilises} en place</small></span><input type="number" min="0" max="999" step="1" inputmode="numeric" placeholder="0" name="${p.id}" aria-label="Total ${p.id}"><output></output>`
        const champ = ligne.querySelector('input')!
        const reste = ligne.querySelector('output')!
        const actualiser = () => {
          reste.value = String(Math.max(0, Number(champ.value) - utilises))
        }
        champ.value = String(totaux.get(p.id) || '')
        champ.oninput = actualiser
        actualiser()
        // Garder les références en place ou déjà renseignées visibles. Les autres
        // variantes n'allongent pas la liste tant qu'on ne déplie pas leur groupe.
        if (utilises || totaux.get(p.id) || piecesDeBase.includes(p)) liste.append(ligne)
        else {
          let section = supplements.get(p.diagonale)
          if (!section) {
            section = document.createElement('details')
            const resume = document.createElement('summary')
            resume.textContent = `Ponts ajustables · ${p.diagonale ? 'Diagonale' : 'Axe'}`
            section.append(resume)
            supplements.set(p.diagonale, section)
          }
          section.append(ligne)
        }
      }
      liste.append(...supplements.values())
    }
    form.onsubmit = (e) => {
      e.preventDefault()
      for (const [id, n] of new FormData(form)) totaux.set(id, Number(n))
      limite = e.submitter?.id !== 'free-stock'
      dialogue.close()
      recalculer()
    }
    dialogue.querySelector('button')!.onclick = () => dialogue.close()
    dialogue.showModal()
    liste.scrollTop = 0
  }
  return { ouvrir, stock: (): Stock | undefined => (limite ? totaux : undefined) }
}
