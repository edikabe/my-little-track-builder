import { aideRelierMasquee } from './preferences'

const aide = document.querySelector<HTMLDialogElement>('#link-help')!
const masquer = aide.querySelector<HTMLInputElement>('#link-help-hide')!

// Depuis le guide on peut aussi revoir l'aide et réactiver son affichage,
// sans démarrer de recherche ni modifier le circuit.
export function aideRelier(boutsLibres?: number, continuer?: () => void) {
  if (continuer && aideRelierMasquee.active) return continuer()
  masquer.checked = aideRelierMasquee.active
  const destination = aide.querySelector('#link-destination')!
  if (!continuer) {
    destination.innerHTML =
      'Touche la <b>chaîne bleue</b> à côté du <b>+</b> de départ. S’il y a plusieurs arrivées, choisis une <b>coche verte ✓</b>.'
  } else if (boutsLibres === 2) {
    destination.innerHTML =
      '<b>Le départ est choisi.</b> Il ne reste qu’un autre bout libre : ce sera automatiquement l’arrivée.'
  } else {
    destination.innerHTML =
      '<b>Choisis l’arrivée.</b> Touche une <b>coche verte ✓</b>. Le nombre indique combien de rails ajouter. Un <b>? gris</b> signale que la recherche n’a pas trouvé de tracé.'
  }
  aide.querySelector<HTMLButtonElement>('#link-help-ok')!.onclick = () => {
    aideRelierMasquee.active = masquer.checked
    aide.close()
    continuer?.()
  }
  aide.showModal()
}

aide.querySelector<HTMLButtonElement>('#link-help-close')!.onclick = () => aide.close()
document.querySelector<HTMLButtonElement>('#link-help-again')!.onclick = () => aideRelier()
