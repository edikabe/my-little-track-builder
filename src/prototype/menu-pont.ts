import { format } from './gamme.ts'
import type { Proposition } from './pose.ts'
import './menu-pont.css'

// Les réglages ne changent que l'index de l'aperçu. Même une variante bloquée
// reste consultable (en rouge), sans que le moindre rail soit modifié.
export function menuPont(
  bar: HTMLElement,
  choix: Proposition[],
  actuel: Proposition,
  premierRail: boolean,
  ouvert: boolean,
  montrer: (choix: Proposition) => void,
) {
  const pont = actuel.rail.piece.trajets[0].pont!
  const variantes = choix.filter((p) => !premierRail || p.rail.cap === actuel.rail.cap)
  const resume = document.createElement('div')
  resume.className = 'pont-resume'
  const taille = document.createElement('span')
  taille.setAttribute('role', 'status')
  taille.textContent = `Pont ${format(pont.emprise)} · Ouverture ${format(pont.ouverture)}`
  const auto = document.createElement('button')
  auto.className = 'soft'
  auto.textContent = 'Auto'
  auto.title = 'Reprendre le pont proposé pour ce circuit'
  auto.disabled = actuel === variantes[0]
  auto.onclick = () => montrer(variantes[0])
  resume.append(taille, auto)
  bar.append(resume)
  if (!ouvert) return

  const panneau = document.createElement('div')
  panneau.className = 'pont-reglages'
  const champs = { a: 'Plat départ', arche: 'Ouverture', b: 'Plat arrivée' }
  const cles = ['a', 'arche', 'b'] as const
  for (const cle of cles) {
    const label = document.createElement('label')
    const select = document.createElement('select')
    select.name = cle
    label.append(champs[cle], select)
    const autres = cles.filter((c) => c !== cle)
    const valeurs = variantes.filter((p) => autres.every((c) => p.reglage![c] === actuel.reglage![c]))
      .sort((p, q) => p.reglage![cle] - q.reglage![cle])
    for (const p of valeurs) {
      const modele = p.rail.piece.trajets[0].pont!
      const n = p.reglage![cle]
      const mm = cle === 'arche' ? modele.ouverture : n === modele.reglage.a ? modele.platA : modele.platB
      select.add(new Option(format(mm), String(n), false, p === actuel))
    }
    select.onchange = () => {
      montrer(valeurs[select.selectedIndex])
      bar.querySelector<HTMLSelectElement>(`select[name=${cle}]`)?.focus({ preventScroll: true })
    }
    panneau.append(label)
  }
  bar.append(panneau)
}
