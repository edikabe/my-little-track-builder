// Seules les préférences d’interface sont conservées, jamais le contenu du plateau.
function preference(nom: string) {
  const cle = `edikabe.my-little-track-builder.${nom}`
  let active = false
  try {
    active = localStorage.getItem(cle) === '1'
  } catch {
    // Le navigateur peut interdire l’accès au stockage local.
  }
  return {
    get active() {
      return active
    },
    set active(valeur: boolean) {
      active = valeur
      try {
        if (valeur) localStorage.setItem(cle, '1')
        else localStorage.removeItem(cle)
      } catch {
        // Le choix reste appliqué sur cette page, même si l’écriture échoue.
      }
    },
  }
}

export const sourisInversee = preference('inverser-souris')
export const aideRelierMasquee = preference('masquer-aide-relier')
