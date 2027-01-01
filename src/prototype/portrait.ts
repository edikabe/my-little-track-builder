import { portrait } from './voisins.ts'

// Médaillon de la fiche. Seuls des attributs de la palette des figurines
// sont utilisés dans le dessin ; les prénoms restent du texte dans la bulle.
export function medaillon(indice: number) {
  const p = portrait(indice)
  const teinte = (n: number) => `#${n.toString(16).padStart(6, '0')}`
  const coiffure = {
    court: '',
    frange: '<path d="M10 19 Q14 29 28 20 Q32 26 39 22 V14 H10Z"/>',
    boucles: '<circle cx="11" cy="24" r="4"/><circle cx="37" cy="24" r="4"/><circle cx="14" cy="21" r="4"/><circle cx="34" cy="21" r="4"/>',
    couettes: '<circle cx="8" cy="27" r="6"/><circle cx="40" cy="27" r="6"/>',
  }
  const dessin = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="24" fill="#d5f3e7"/>
    <path d="M9 43 Q24 24 39 43 Q24 53 9 43" fill="${teinte(p.veste)}"/>
    <rect x="9" y="9" width="30" height="25" rx="11" fill="${teinte(p.cheveux)}"/>
    <g fill="${teinte(p.peau)}"><circle cx="11" cy="28" r="3"/><circle cx="37" cy="28" r="3"/><rect x="11" y="12" width="26" height="27" rx="12"/></g>
    <g fill="${teinte(p.cheveux)}">${coiffure[p.coiffure]}</g>
    <g fill="#221b2c"><circle cx="18" cy="27" r="1.6"/><circle cx="30" cy="27" r="1.6"/></g>
    ${p.lunettes ? '<g fill="none" stroke="#233e51" stroke-width="1.6"><circle cx="18" cy="27" r="5"/><circle cx="30" cy="27" r="5"/><path d="M23 27h2"/></g>' : ''}
    <path d="M20 33 Q24 39 28 33Z" fill="#fff"/>
    <path d="M8 20 Q8 4 24 4 Q40 4 40 20Z" fill="${teinte(p.casque)}"/>
    <path d="M8 20 Q24 16 40 20" fill="none" stroke="${teinte(p.casque)}" stroke-width="4" stroke-linecap="round"/>
    <path d="M15 13 Q17 9 22 9" fill="none" stroke="#fff" stroke-width="3" opacity=".55" stroke-linecap="round"/>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(dessin)}`
}
