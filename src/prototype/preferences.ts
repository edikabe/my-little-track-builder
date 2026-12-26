// Seules les préférences d’interface sont conservées, jamais le contenu du plateau.
export function choix<const T extends string>(nom: string, valeurs: readonly [T, ...T[]]) {
  const cle = `edikabe.my-little-track-builder.${nom}`
  const defaut = valeurs[0]
  let valeur = defaut
  try {
    const stockee = localStorage.getItem(cle)
    valeur = valeurs.find((v) => v === stockee) ?? defaut
  } catch {
    // Le navigateur peut interdire l’accès au stockage local.
  }
  return {
    get valeur() {
      return valeur
    },
    set valeur(v: T) {
      valeur = v
      try {
        if (v === defaut) localStorage.removeItem(cle)
        else localStorage.setItem(cle, v)
      } catch {
        // Le choix reste appliqué sur cette page, même si l’écriture échoue.
      }
    },
  }
}

function preference(nom: string) {
  const etat = choix(nom, ['0', '1'])
  return {
    get active() {
      return etat.valeur === '1'
    },
    set active(valeur: boolean) {
      etat.valeur = valeur ? '1' : '0'
    },
  }
}

export const sourisInversee = preference('inverser-souris')
export const aideRelierMasquee = preference('masquer-aide-relier')
export const modeNuit = preference('nuit')
