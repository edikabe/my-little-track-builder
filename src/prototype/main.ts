// Prototype d'assemblage : un raccord libre, puis une pièce, sans alignement à la main.
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './style.css'
import {
  Blocks,
  Box,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  History,
  Grid2x2,
  Infinity as Huit,
  Map as Carte,
  Minus,
  MousePointerClick,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Scan,
  ShoppingCart,
  TrainFront,
  Trash2,
  Trees,
  Undo2,
  X,
  createElement,
  createIcons,
} from 'lucide'
import {
  accoles,
  bouts,
  connexions,
  doubleMale,
  exemple,
  monde,
  options,
  pieces,
  surTrajet,
  type Bout,
  type Point,
  type Piece,
  type Rail,
} from './reseau'
import { obstacle, sommets } from './rails'
import { placerMenu } from './menu'
import { atelier } from './vue'
import { commandesLocales } from './commande'

const el = (id: string) => document.getElementById(id)!
const bouton = (id: string) => el(id) as HTMLButtonElement
const icone = (node: Parameters<typeof createElement>[0]) =>
  createElement(node, { 'aria-hidden': 'true' }).outerHTML
createIcons({
  icons: {
    Blocks,
    Box,
    ChevronDown,
    CircleHelp,
    Grid2x2,
    Infinity: Huit,
    Map: Carte,
    Minus,
    Play,
    Plus,
    Redo2,
    Scan,
    ShoppingCart,
    Trash2,
    Trees,
    Undo2,
    X,
  },
})
for (const btn of document.querySelectorAll<HTMLButtonElement>('button[title]')) {
  btn.setAttribute('aria-label', btn.title)
}
const canvas = el('scene') as HTMLCanvasElement
const vue = atelier(canvas, el('frame'))
const bar = el('bar')
const dialogue = el('dialog') as HTMLDialogElement
let rails = exemple('lac'),
  reseau = connexions(rails)
const passe: Rail[][] = [],
  futur: Rail[][] = []
const catalogue = el('catalogue')
const hint = el('hint')
let lecture = false
let derniere: Piece | undefined
type Outil =
  | { mode: 'choix'; port?: Bout }
  | { mode: 'pose'; port?: Bout; propositions: ReturnType<typeof candidats>; index: number; clic: Point }
  | { mode: 'rail'; rail: Rail; point: Point }
let outil: Outil | undefined

const miniatures = new Map(pieces.map((piece) => [piece, vue.miniature(piece)] as const))
const actualiserCommande = commandesLocales(miniatures)
const cartes = new Map(
  pieces.map((piece) => {
    const btn = document.createElement('button')
    btn.className = 'piece'
    btn.title = `${piece.nom} · ${piece.detail} (${piece.id})`
    btn.innerHTML = `<img alt="" draggable="false" src="${miniatures.get(piece)}"><span>${piece.nom}<small>${piece.detail}</small></span><i>${icone(History)}Dernier choix</i><b></b>`
    btn.onclick = (event) => {
      if (outil?.mode !== 'choix') return
      const { port } = outil
      const propositions = candidats(piece, port)
      if (!propositions.length) return
      derniere = piece
      const index = Math.max(
        0,
        propositions.findIndex((p) => !p.erreur),
      )
      const rect = btn.getBoundingClientRect(),
        zone = canvas.getBoundingClientRect()
      const clic = {
        x: (event.detail ? event.clientX : rect.left + rect.width / 2) - zone.left,
        y: (event.detail ? event.clientY : rect.top + rect.height / 2) - zone.top,
      }
      outil = { mode: 'pose', port, propositions, index, clic }
      actualiser()
    }
    btn.onpointerenter = (e) => {
      if (e.pointerType !== 'mouse' || outil?.mode !== 'choix') return
      const choix = candidats(piece, outil.port)
      const p = choix.find((c) => !c.erreur) ?? choix[0]
      if (p) vue.apercu(p.rail, !!p.erreur)
    }
    btn.onpointerleave = () => {
      if (outil?.mode === 'choix') vue.apercu()
    }
    return [piece, btn] as const
  }),
)

function choisir(port?: Bout) {
  outil = { mode: 'choix', port }
  vue.apercu()
  const ordre = derniere ? [derniere, ...pieces.filter((p) => p !== derniere)] : pieces
  for (const piece of ordre) {
    const carte = cartes.get(piece)!
    carte.classList.toggle('derniere', piece === derniere)
    carte.querySelector('b')!.textContent = String(rails.filter((r) => r.piece === piece).length)
    el('pieces').append(carte)
  }
  actualiser()
  el('pieces').scrollTo(0, 0)
  cartes.get(ordre[0])!.focus({ preventScroll: true })
}
function quitter() {
  lecture = false
  vue.jouer(false)
  outil = undefined
  vue.apercu()
}
function annuler() {
  quitter()
  actualiser()
}
bouton('cancel-choice').onclick = annuler
function changer(liste: Rail[]) {
  quitter()
  rails = liste
  reseau = connexions(rails)
  actualiser()
  vue.cadrer(false)
}
function memoriser(liste: Rail[]) {
  passe.push(rails)
  futur.length = 0
  changer(liste)
}
function historique(depuis: Rail[][], vers: Rail[][]) {
  if (outil) return annuler()
  if (!depuis.length) return
  vers.push(rails)
  changer(depuis.pop()!)
}
function candidats(choisie: Piece, port?: Bout) {
  const liste: Rail[] = port
    ? options(choisie, port)
    : Array.from({ length: choisie.reversible ? 16 : 8 }, (_, i) => {
        const rail = { x: 0, y: 0, cap: 90 + i * 45, piece: choisie, miroir: i >= 8 }
        const milieu = monde(rail, surTrajet(choisie.trajets[0], 0.5))
        return { ...rail, x: -milieu.x, y: -milieu.y }
      })
  return liste.map((rail) => ({
    rail,
    erreur: obstacle(rail, rails, reseau),
    adaptateur: bouts(rail).some((p) => reseau.libres.some((b) => accoles(p, b) && doubleMale(p, b))),
  }))
}
function action(texte: string, svg: Parameters<typeof icone>[0], faire: () => void, classe = '') {
  const b = document.createElement('button')
  b.className = classe
  b.innerHTML = icone(svg) + `<span>${texte}</span>`
  b.title = texte
  b.onclick = faire
  bar.append(b)
  return b
}

function positionnerBoutons() {
  const marqueurs = new Map<HTMLElement, Point>()
  el('points').replaceChildren()
  const actif = outil
  if (actif) {
    const menu = actif.mode === 'choix' ? catalogue : bar
    const cible = actif.mode === 'rail' ? actif.point : (actif.port ?? { x: 0, y: 0 })
    const contour =
      actif.mode === 'pose'
        ? actif.propositions.flatMap((p) => sommets(p.rail))
        : actif.mode === 'rail'
          ? sommets(actif.rail)
          : []
    if (actif.mode === 'choix') {
      const point = document.createElement('span')
      point.className = 'raccord'
      point.innerHTML = icone(Plus)
      el('points').append(point)
      marqueurs.set(point, cible)
    }
    vue.boutons(marqueurs, (projeter) => {
      const ancre = projeter(cible)
      placerMenu(menu, ancre, contour.map(projeter), actif.mode === 'pose' ? actif.clic : undefined)
    })
    return
  }
  if (!lecture) {
    const extremites = rails.length ? reseau.libres : [undefined]
    for (const [i, port] of extremites.entries()) {
      const btn = document.createElement('button')
      btn.className = 'plus'
      btn.innerHTML = icone(Plus)
      btn.title = port ? `Ajouter ici · ${port.rail.piece.nom} ${port.nom} (${i + 1})` : 'Placer le premier rail'
      btn.setAttribute('aria-label', btn.title)
      btn.setAttribute('aria-controls', 'catalogue')
      btn.onclick = () => choisir(port)
      marqueurs.set(btn, port ?? { x: 0, y: 0 })
      el('points').append(btn)
    }
  }
  vue.boutons(marqueurs)
}
function commandes() {
  bouton('play').innerHTML = lecture ? `${icone(Pause)}<span>Pause</span>` : `${icone(Play)}<span>Jouer</span>`
  bouton('play').setAttribute('aria-label', lecture ? 'Pause' : 'Jouer')
  catalogue.hidden = outil?.mode !== 'choix'
  bar.hidden = !outil || outil.mode === 'choix'
  hint.hidden = !!outil
  const orientation = document.activeElement?.classList.contains('orient')
  bar.replaceChildren()
  const actif = outil
  if (actif?.mode === 'pose') {
    const p = actif.propositions[actif.index]
    vue.apercu(p.rail, !!p.erreur, true)
    if (p.erreur || p.adaptateur) {
      const info = document.createElement('span')
      info.setAttribute('role', 'status')
      info.textContent = p.erreur || 'Avec raccord double'
      info.className = p.erreur ? 'warning' : 'label'
      bar.append(info)
    }
    action('Poser', Check, () => memoriser([...rails, p.rail]), 'accept').disabled = !!p.erreur
    if (actif.propositions.length > 1)
      action(
        'Orienter',
        RotateCw,
        () => {
          actif.index = (actif.index + 1) % actif.propositions.length
          commandes()
        },
        'soft orient',
      )
    action('Changer', Blocks, () => choisir(actif.port), 'soft')
    action('Annuler', X, annuler, 'cancel')
  } else if (actif?.mode === 'rail') {
    action('Retirer', Trash2, () => memoriser(rails.filter((r) => r !== actif.rail)), 'remove')
    action('Départ ici', TrainFront, () => jouer(actif.rail), 'accept')
    action('Annuler', X, annuler, 'cancel')
  } else if (lecture) {
    hint.innerHTML = `${icone(TrainFront)} ${reseau.libres.length ? 'En balade !' : 'En route !'}`
    const construire = document.createElement('button')
    construire.className = 'soft'
    construire.innerHTML = icone(Blocks) + 'Construire'
    construire.onclick = () => jouer()
    hint.append(construire)
  } else if (!reseau.libres.length && rails.length) {
    hint.innerHTML = `${icone(CircleCheck)} Circuit fermé ! Lance le train.`
  } else {
    hint.innerHTML = `${icone(MousePointerClick)}<span>Touche un <b>+</b> pour choisir ${rails.length ? 'une pièce' : 'ton premier rail'}</span>`
  }
  positionnerBoutons()
  if (!bar.hidden) {
    const cible = orientation ? '.orient' : 'button:not(:disabled)'
    bar.querySelector<HTMLButtonElement>(cible)?.focus({ preventScroll: true })
  }
}
function actualiser() {
  vue.circuit(rails, reseau, outil?.mode === 'rail' ? outil.rail : undefined)
  actualiserCommande(rails)
  bouton('undo').disabled = !(passe.length || outil)
  bouton('redo').disabled = !!outil || !futur.length
  bouton('clear').disabled = bouton('play').disabled = !rails.length
  const n = reseau.libres.length
  el('count').textContent = `${rails.length} pièce${rails.length === 1 ? '' : 's'}`
  el('ends').textContent =
    !n && rails.length ? 'Circuit fermé' : `${n} bout${n === 1 ? '' : 's'} libre${n === 1 ? '' : 's'}`
  commandes()
}
function jouer(depart?: Rail) {
  if (!rails.length) return
  outil = undefined
  vue.apercu()
  if (depart) vue.circuit(rails, reseau, undefined, depart)
  lecture = !lecture
  vue.jouer(lecture)
  bouton('undo').disabled = !passe.length
  bouton('redo').disabled = !futur.length
  commandes()
}
let ancre: MouseEvent | undefined
canvas.addEventListener('pointerdown', (e) => {
  ancre = e
})
canvas.addEventListener('click', (e) => {
  if (!ancre || Math.hypot(e.clientX - ancre.clientX, e.clientY - ancre.clientY) > 5) return
  if (outil) return annuler()
  const cible = vue.pointer(e)
  if (cible) {
    quitter()
    outil = { mode: 'rail', ...cible }
    actualiser()
  } else if (!rails.length) choisir()
})
canvas.addEventListener('pointermove', (e) => {
  if (!e.buttons && e.pointerType === 'mouse') canvas.style.cursor = vue.pointer(e) ? 'pointer' : 'grab'
})
bouton('undo').onclick = () => historique(passe, futur)
bouton('redo').onclick = () => historique(futur, passe)
bouton('clear').onclick = () => memoriser([])
bouton('play').onclick = () => jouer(outil?.mode === 'rail' ? outil.rail : undefined)
bouton('zoom-in').onclick = () => vue.zoom(1.2)
bouton('zoom-out').onclick = () => vue.zoom(1 / 1.2)
bouton('fit').onclick = () => vue.cadrer()
for (const id of ['top', 'three'])
  bouton(id).onclick = () => {
    bouton('top').setAttribute('aria-pressed', String(id === 'top'))
    bouton('three').setAttribute('aria-pressed', String(id === 'three'))
    vue.vue(id === 'top')
  }
function ouvrir(exemples: boolean) {
  el('examples').hidden = !exemples
  el('guide').hidden = exemples
  dialogue.showModal()
}
bouton('presets').onclick = () => ouvrir(true)
bouton('help').onclick = () => ouvrir(false)
bouton('close').onclick = () => dialogue.close()
dialogue.onclick = (e) => {
  if (e.target === dialogue) dialogue.close()
}
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-example]'))
  b.onclick = () => {
    dialogue.close()
    const ex = b.dataset.example
    memoriser(ex === 'vide' ? [] : exemple(ex === 'huit' ? 'huit' : 'lac'))
  }
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return
  if (e.key === 'Escape' && outil) annuler()
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    bouton(e.shiftKey ? 'redo' : 'undo').click()
  }
  if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey)
    bar.querySelector<HTMLButtonElement>('.orient')?.click()
})

// Comparaison facultative des trois dispositions du prototype, sans changer le réseau.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('variant')) {
  const variantes = ['A · Grille', 'B · Bandeau', 'C · Quantités']
  const controle = document.createElement('div')
  controle.id = 'variants'
  document.body.append(controle)
  let variante = Math.max(0, ['A', 'B', 'C'].indexOf(new URLSearchParams(location.search).get('variant')!))
  function montrer(delta: number) {
    variante = (variante + delta + 3) % 3
    const id = 'ABC'[variante]
    document.body.dataset.variant = id
    const url = new URL(location.href)
    url.searchParams.set('variant', id)
    history.replaceState(null, '', url)
    controle.innerHTML = `<button title="Précédent">${icone(ChevronLeft)}</button>${variantes[variante]}<button title="Suivant">${icone(ChevronRight)}</button>`
    controle.querySelectorAll('button').forEach((b, i) => (b.onclick = () => montrer(i ? 1 : -1)))
    vue.taille()
  }
  document.addEventListener('keydown', (e) => {
    if (!document.querySelector('dialog[open]') && ['ArrowLeft', 'ArrowRight'].includes(e.key))
      montrer(e.key === 'ArrowLeft' ? -1 : 1)
  })
  montrer(0)
}
actualiser()
vue.taille()
