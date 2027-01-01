import { cranEchelle, maximumEchelle, referenceDecor } from './echelle.ts'
import { niveaux } from './graphismes.ts'
import { univers, type Univers } from './univers.ts'

// Les préférences d’interface sont indépendantes de la sauvegarde du plateau.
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
export const universDecor = choix<Univers>('univers', univers)
export const niveauGraphique = choix('graphismes', niveaux)

// Seuls les pourcentages prévus sont acceptés à la relecture.
function pourcentage(nom: string, defaut: number, min: number, max: number) {
  const valeurs = Array.from({ length: (max - min) / 5 + 1 }, (_, i) => String(min + i * 5))
  return choix(nom, [String(defaut), ...valeurs])
}
export const densiteDecor = pourcentage('densite-decor', 50, 0, 100)

// Garder l’unité de stockage du premier essai (75 à 200 % des modèles).
// Un ancien 200 % affiche ainsi 100 % sans doubler à nouveau le décor.
const taille = pourcentage('echelle-decor', 100 * referenceDecor, 75, maximumEchelle * referenceDecor)
export const echelleDecor = {
  get valeur() {
    return cranEchelle(Number(taille.valeur) / referenceDecor)
  },
  set valeur(v: number) {
    taille.valeur = String(cranEchelle(v) * referenceDecor)
  },
}
