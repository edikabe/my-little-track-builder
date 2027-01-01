import type { Meteo } from './eclairage.ts'

// Une horloge du décor, indépendante de la marche du train. Chaque composante
// repart de sa valeur courante si l’enfant change d’avis pendant la transition.
export function climat() {
  const etat = { nuit: 0, pluie: 0, neige: 0, couvert: 0 }
  let meteo: Meteo = 'clair', nuit = false
  let precedent: number | undefined
  function choisir(temps: Meteo, soir: boolean) {
    meteo = temps
    nuit = soir
  }
  function avancer(secondes: number) {
    const dt = Math.max(0, secondes - (precedent ?? secondes))
    precedent = secondes
    function glisser(valeur: number, actif: boolean, duree: number) {
      return actif ? Math.min(1, valeur + dt / duree) : Math.max(0, valeur - dt / duree)
    }
    etat.nuit = glisser(etat.nuit, nuit, 7)
    etat.pluie = glisser(etat.pluie, meteo === 'pluie', 4)
    etat.neige = glisser(etat.neige, meteo === 'neige', 4)
    etat.couvert = glisser(etat.couvert, meteo === 'couvert', 4)
    return etat
  }
  return { choisir, avancer }
}
export type Climat = Readonly<ReturnType<ReturnType<typeof climat>['avancer']>>
