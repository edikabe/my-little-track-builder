import { choix } from './preferences.ts'
import type { Rame } from './rames.ts'

// Une préférence indépendante par train. Pendant la visite guidée, ne toucher
// ni à la valeur enregistrée, ni à celle de la page si le stockage est bloqué.
export function ficheTrain(modele: Rame, cleRame: string) {
  const { minimum, maximum } = modele
  const valeurs = Array.from({ length: maximum - minimum + 1 }, (_, i) => String(minimum + i))
  const memoire = choix(`${cleRame}.${modele.id}`, [String(modele.nombre), ...valeurs])
  function composer(nombre: number): Rame {
    return nombre === modele.nombre ? modele : { ...modele, ...modele.former(nombre) }
  }
  let rame = composer(Number(memoire.valeur))
  let essai: Rame | undefined
  return {
    get rame() { return essai ?? rame },
    regler(nombre: number, visite: boolean) {
      if (visite) essai = composer(nombre)
      else {
        rame = composer(nombre)
        memoire.valeur = String(rame.nombre)
      }
    },
    reprendre() { essai = undefined },
  }
}
