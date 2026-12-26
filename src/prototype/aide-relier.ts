const aide = document.querySelector<HTMLDialogElement>('#link-help')!
const masquer = aide.querySelector<HTMLInputElement>('#link-help-hide')!
const cle = 'edikabe.my-little-track-builder.masquer-aide-relier'
let cachee = false
try {
  cachee = localStorage.getItem(cle) === '1'
} catch {
  // En navigation restreinte, le choix reste valable pour cette page.
}

// Depuis le guide on peut aussi revoir l'aide et réactiver son affichage,
// sans démarrer de recherche ni modifier le circuit.
export function aideRelier(boutsLibres?: number, continuer?: () => void) {
  if (continuer && cachee) return continuer()
  masquer.checked = cachee
  const destination = aide.querySelector('#link-destination')!
  if (!continuer) {
    destination.innerHTML =
      'Touche le <b>+</b> de départ, puis <b>Relier</b>. Choisis le <b>+</b> d’arrivée s’il y en a plusieurs.'
  } else if (boutsLibres === 2) {
    destination.innerHTML =
      '<b>Le départ est choisi.</b> Il ne reste qu’un autre bout libre : ce sera automatiquement l’arrivée.'
  } else {
    destination.innerHTML =
      '<b>Choisis l’arrivée.</b> Tu as déjà choisi le départ. Touche le <b>+</b> du rail que tu veux rejoindre.'
  }
  aide.querySelector<HTMLButtonElement>('#link-help-ok')!.onclick = () => {
    cachee = masquer.checked
    try {
      if (cachee) localStorage.setItem(cle, '1')
      else localStorage.removeItem(cle)
    } catch {
      // Ne pas bloquer la construction si le navigateur refuse l’écriture.
    }
    aide.close()
    continuer?.()
  }
  aide.showModal()
}

aide.querySelector<HTMLButtonElement>('#link-help-close')!.onclick = () => aide.close()
document.querySelector<HTMLButtonElement>('#link-help-again')!.onclick = () => aideRelier()
