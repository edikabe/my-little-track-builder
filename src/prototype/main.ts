// Prototype d'assemblage : un raccord libre, puis une pièce, sans alignement à la main.
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './style.css'
import {
  ArrowLeftRight,
  Construction,
  Flashlight,
  Megaphone,
  Blocks,
  BookOpen,
  GitFork,
  Waves,
  Box,
  Check,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Volume2,
  WandSparkles,
  CircleCheck,
  CircleHelp,
  Ellipsis,
  History,
  Grid2x2,
  Infinity as Huit,
  Map as Carte,
  Minus,
  MoonStar,
  MousePointerClick,
  Link2,
  Package,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Scan,
  Settings,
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
  estAiguillage,
  voieActive,
  familles,
  type Famille,
  exemple,
  options,
  type Bout,
  type Point,
  type Piece,
  type Rail,
} from './reseau'
import { acceptePassage } from './passage'
import { obstacle, sommets } from './rails'
import { chercherArrivees, relier, type Resultat } from './relier'
import { boiteDeSession } from './boite'
import { aideRelier } from './aide-relier'
import { placerMenu } from './menu'
import { atelier } from './vue'
import { commandesLocales } from './commande'
import { poste, indiquerSens } from './conduite'
import { galerie } from './galerie'
import { guide } from './guide'
import { commandesCiel } from './ciel'
import { sauvegarde } from './sauvegarde'
import { visiteGuidee } from './visite'

const el = (id: string) => document.getElementById(id)!
const bouton = (id: string) => el(id) as HTMLButtonElement
const icone = (node: Parameters<typeof createElement>[0]) =>
  createElement(node, { 'aria-hidden': 'true' }).outerHTML
createIcons({
  icons: {
    ArrowLeftRight,
    Construction,
    Flashlight,
    Megaphone,
    Blocks,
    BookOpen,
    GitFork,
    Waves,
    Box,
    Check,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Volume2,
    WandSparkles,
    CircleHelp,
    Grid2x2,
    Infinity: Huit,
    Map: Carte,
    Link2,
    Minus,
    MoonStar,
    Play,
    Plus,
    Redo2,
    Scan,
    Settings,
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
const vue = atelier(canvas, el('frame'), indiquerSens)
const bar = el('bar')
const dialogue = el('dialog') as HTMLDialogElement
guide(dialogue, vue)
const ciel = commandesCiel(vue.ambiance)
// Les tests navigateur ont leur propre emplacement et ne touchent pas au circuit du joueur.
const essai = import.meta.env.DEV && new URLSearchParams(location.search).get('essai')
const alerte = document.createElement('div')
alerte.id = 'save-warning'
alerte.setAttribute('role', 'alert')
alerte.hidden = true
document.body.append(alerte)
const suffixe = essai ? `.test.${essai}` : ''
const cleCircuit = 'edikabe.my-little-track-builder.circuit' + suffixe
const sauvegardeLocale = sauvegarde(cleCircuit, (message) => {
  alerte.textContent = message
  alerte.hidden = !message
})
const reprise = sauvegardeLocale.initial
let rails = reprise?.rails ?? exemple('lac'),
  reseau = connexions(rails)
const passe = reprise?.passe ?? [],
  futur = reprise?.futur ?? []
const catalogue = el('catalogue')
const hint = el('hint')
let lecture = false
let enVisite = false
const trains = galerie(vue, () => lecture, () => enVisite, 'rame' + suffixe)
const conduite = poste(vue, () => trains.active)
let derniere: Famille | undefined
type Liaison = { mode: 'relier'; port: Bout; cible?: Bout; resultat?: Resultat; controle: AbortController }
type Selection = { mode: 'rail'; rail: Rail; point: Point }
type Outil =
  | { mode: 'choix'; port?: Bout }
  | { mode: 'pose'; port?: Bout; propositions: ReturnType<typeof candidats>; index: number; clic: Point }
  | Selection
  | Liaison
let outil: Outil | undefined

// Les cartes suivent le cap du +. La commande, elle, garde la référence
// précise (diagonale, sens des embouts, pièce de fermeture).
const images = new Map<Piece, string>()
function miniature(piece: Piece) {
  if (!images.has(piece)) images.set(piece, vue.miniature(piece))
  return images.get(piece)!
}
const actualiserCommande = commandesLocales(miniature)
const boite = boiteDeSession(miniature)
const invitation = visiteGuidee(exercice)

// Le lac d’essai utilise les vraies commandes, sans écrire dans l’historique ni les préférences.
function exercice() {
  dialogue.close()
  const avant = { rails, reseau, derniere, lecture, outil }
  const reprendreVue = vue.suspendre()
  const reprendreCiel = ciel.essai()
  const rame = trains.active
  enVisite = true
  derniere = undefined
  changer(exemple('lac'))
  choisirVue(false)
  return () => {
    quitter()
    enVisite = false
    ;({ rails, reseau, derniere, lecture, outil } = avant)
    trains.choisir(rame)
    reprendreCiel()
    if (outil?.mode === 'choix') choisir(outil.port)
    else if (outil?.mode === 'relier') void proposer(outil.port, outil.cible, outil.resultat)
    else actualiser()
    indiquerVue(reprendreVue())
    if (!outil) (invitation.isConnected ? invitation : bouton('help')).focus({ preventScroll: true })
  }
}

function arreterRecherche() {
  if (outil?.mode === 'relier') outil.controle.abort()
}
async function proposer(port: Bout, cible?: Bout, connu?: Resultat) {
  arreterRecherche()
  const demande: Liaison = { mode: 'relier', port, cible, resultat: connu, controle: new AbortController() }
  outil = demande
  vue.apercu(connu?.ajouts)
  actualiser()
  if (!cible || connu) return
  const stock = enVisite ? undefined : boite.stock()
  const resultat = await relier(rails, reseau, port, cible, stock, demande.controle.signal)
  // Un changement de circuit ou une annulation a pu intervenir pendant la recherche.
  if (outil !== demande) return
  demande.resultat = resultat
  vue.apercu(resultat.ajouts)
  commandes()
}
function commencerLiaison(port: Bout) {
  const autres = reseau.libres.filter((b) => b !== port)
  void proposer(port, autres.length === 1 ? autres[0] : undefined)
}
function choisir(port?: Bout) {
  outil = { mode: 'choix', port }
  bouton('link').hidden = !port || reseau.libres.length < 2
  bouton('link').onclick = () => {
    if (!port) return
    if (enVisite) commencerLiaison(port)
    else aideRelier(reseau.libres.length, () => commencerLiaison(port))
  }
  vue.apercu()
  const ordre = derniere ? [derniere, ...familles.filter((f) => f !== derniere)] : familles
  const liste = el('pieces')
  liste.replaceChildren()
  for (const famille of ordre) {
    const propositions = candidats(famille, port)
    const index = Math.max(
      0,
      propositions.findIndex((p) => !p.erreur),
    )
    const proposition = propositions[index]
    const { piece } = proposition.rail
    const btn = document.createElement('button')
    btn.className = 'piece'
    btn.dataset.famille = famille
    btn.title = `${piece.nom} · ${piece.detail} (${piece.id})`
    const raccord = proposition.relie && !proposition.erreur && piece.ports.length === 2
    const info = raccord ? 'Relie ici' : 'Dernier choix'
    btn.classList.toggle('derniere', famille === derniere || raccord)
    const nombre = rails.filter((r) => r.piece.famille === famille).length
    btn.innerHTML = `<img alt="" draggable="false" src="${miniature(piece)}"><span>${piece.nom}<small>${piece.legende}</small></span><i>${icone(raccord ? CircleCheck : History)}${info}</i><b>${nombre}</b>`
    btn.onclick = (event) => {
      if (outil?.mode !== 'choix') return
      derniere = famille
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
      if (e.pointerType === 'mouse' && outil?.mode === 'choix')
        vue.apercu([proposition.rail], !!proposition.erreur)
    }
    btn.onpointerleave = () => {
      if (outil?.mode === 'choix') vue.apercu()
    }
    liste.append(btn)
  }
  actualiser()
  liste.scrollTo(0, 0)
  liste.querySelector('button')!.focus({ preventScroll: true })
}
function quitter() {
  arreterRecherche()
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
function changer(liste: Rail[], selection?: Selection) {
  quitter()
  rails = liste
  if (!enVisite) sauvegardeLocale.enregistrer({ rails, passe, futur })
  outil = selection
  reseau = connexions(rails)
  actualiser()
}
function memoriser(liste: Rail[], selection?: Selection) {
  if (!enVisite) {
    passe.push(rails)
    futur.length = 0
  }
  changer(liste, selection)
}
function historique(depuis: Rail[][], vers: Rail[][]) {
  if (outil) return annuler()
  if (!depuis.length) return
  vers.push(rails)
  changer(depuis.pop()!)
}
function candidats(famille: Famille, port?: Bout) {
  return options(famille, port, reseau.libres)
    .map((rail) => ({
      rail,
      erreur: obstacle(rail, rails, reseau),
      relie: bouts(rail).some((p) => reseau.libres.some((b) => b !== port && accoles(b, p))),
    }))
    .sort((a, b) => Number(b.relie) - Number(a.relie))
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

function indication(texte: string, alerte = false) {
  const info = document.createElement('span')
  info.setAttribute('role', 'status')
  info.textContent = texte
  info.className = alerte ? 'warning' : 'label'
  bar.append(info)
}
function marquerCible(point: HTMLElement, resultat?: Resultat) {
  const trouve = resultat && resultat.ajouts.length > 0
  point.dataset.etat = !resultat ? 'recherche' : trouve ? 'trouve' : 'sans-trace'
  point.innerHTML = icone(!resultat ? Ellipsis : trouve ? Check : CircleHelp)
}

// Mettre à jour chaque cible sur place : conserver le focus et la position des boutons.
async function repererArrivees(actif: Liaison, boutons: Map<Bout, HTMLButtonElement>) {
  const { port, controle } = actif
  let trouve = false
  const recherche = chercherArrivees(rails, reseau, port, boite.stock(), controle.signal)
  for await (const { cible, resultat } of recherche) {
    if (outil !== actif) return
    const point = boutons.get(cible)!
    marquerCible(point, resultat)
    const n = resultat.ajouts.length
    point.title = `${point.title} · ${resultat.erreur ?? `${n} pièce${n > 1 ? 's' : ''}`}`
    point.setAttribute('aria-label', point.title)
    point.onclick = () => proposer(port, cible, resultat)
    if (!n) continue
    if (!trouve) hint.querySelector('span')!.innerHTML = 'Choisis une arrivée <b>✓</b>'
    trouve = true
    point.dataset.pieces = String(n)
    const montrer = () => {
      if (outil === actif) vue.apercu(resultat.ajouts)
    }
    const effacer = () => {
      if (outil === actif) vue.apercu()
    }
    point.onpointerenter = (e) => {
      if (e.pointerType === 'mouse') montrer()
    }
    point.onpointerleave = point.onblur = effacer
    point.onfocus = montrer
    if (point.matches(':hover, :focus')) montrer()
  }
  if (outil === actif && !trouve) hint.querySelector('span')!.textContent = 'Aucun tracé · touche un ? gris'
}
function positionnerBoutons() {
  const marqueurs = new Map<HTMLElement, Point>()
  el('points').replaceChildren()
  const actif = outil
  if (actif?.mode === 'relier') {
    const depart = document.createElement('span')
    depart.className = 'raccord depart'
    depart.innerHTML = icone(Link2)
    depart.setAttribute('role', 'img')
    depart.setAttribute('aria-label', 'Départ du raccord')
    el('points').append(depart)
    marqueurs.set(depart, actif.port)
    if (!actif.cible) {
      const boutons = new Map<Bout, HTMLButtonElement>()
      for (const [i, b] of reseau.libres.entries()) {
        if (b === actif.port) continue
        const point = document.createElement('button')
        point.className = 'plus destination'
        marquerCible(point)
        point.title = `Relier ici · ${b.rail.piece.nom} ${b.nom} (${i + 1})`
        point.setAttribute('aria-label', point.title)
        point.onclick = () => proposer(actif.port, b)
        el('points').append(point)
        marqueurs.set(point, b)
        boutons.set(b, point)
      }
      vue.boutons(marqueurs)
      void repererArrivees(actif, boutons)
      return
    }
    // Même pour une arrivée automatique, garder les deux extrémités visibles sur l’aperçu.
    const arrivee = document.createElement('span')
    depart.classList.add('repere')
    arrivee.className = 'raccord repere arrivee'
    marquerCible(arrivee, actif.resultat)
    arrivee.setAttribute('role', 'img')
    arrivee.setAttribute('aria-label', 'Arrivée du raccord')
    el('points').append(arrivee)
    marqueurs.set(arrivee, actif.cible)
  }
  if (actif) {
    const menu = actif.mode === 'choix' ? catalogue : bar
    const cible =
      actif.mode === 'rail'
        ? actif.point
        : actif.mode === 'relier' && actif.cible
          ? { x: (actif.port.x + actif.cible.x) / 2, y: (actif.port.y + actif.cible.y) / 2 }
          : (actif.port ?? { x: 0, y: 0 })
    const contour =
      actif.mode === 'pose'
        ? actif.propositions.flatMap((p) => sommets(p.rail))
        : actif.mode === 'rail'
          ? sommets(actif.rail)
          : actif.mode === 'relier'
            ? (actif.resultat?.ajouts.flatMap(sommets) ?? [])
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
      btn.title = port
        ? `Ajouter ici · ${port.rail.piece.nom} ${port.nom} (${i + 1})`
        : 'Placer le premier rail'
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
  conduite(lecture && !enVisite)
  bouton('play').innerHTML = lecture
    ? `${icone(Pause)}<span>Pause</span>`
    : `${icone(Play)}<span>Démarrer</span>`
  bouton('play').setAttribute('aria-label', lecture ? 'Pause' : 'Démarrer')
  catalogue.hidden = outil?.mode !== 'choix'
  const destination = outil?.mode === 'relier' && !outil.cible
  bar.hidden = !outil || outil.mode === 'choix' || destination
  bar.classList.toggle('liaison', outil?.mode === 'relier')
  hint.hidden = !!outil && !destination
  const focus = bar.querySelector(':focus')?.classList
  bar.replaceChildren()
  const actif = outil
  if (actif?.mode === 'relier') {
    const { port, cible, resultat } = actif
    if (!cible) {
      hint.innerHTML = `<span>Recherche des arrivées…</span><button class="soft">Annuler</button>`
      hint.querySelector('button')!.onclick = annuler
    } else {
      if (resultat) {
        const { erreur, ajouts } = resultat
        const n = ajouts.length
        indication(erreur ?? `${n} pièce${n > 1 ? 's' : ''} à ajouter`, !!erreur)
        if (n) action('Poser', Check, () => memoriser([...rails, ...ajouts]), 'accept')
        const stock = action(
          'Ma boîte',
          Package,
          () => boite.ouvrir(rails, () => proposer(port, cible)),
          'soft stock',
        )
        stock.setAttribute('aria-pressed', String(!!boite.stock()))
        if (reseau.libres.length > 2) action('Arrivée', Link2, () => commencerLiaison(port), 'soft')
      } else indication('Recherche en cours…')
      action('Annuler', X, annuler, 'cancel')
    }
  } else if (actif?.mode === 'pose') {
    const p = actif.propositions[actif.index]
    vue.apercu([p.rail], !!p.erreur)
    if (p.erreur || p.relie) {
      indication(
        p.erreur || (p.rail.piece.fermeture ? `Raccord · ${p.rail.piece.fermeture}` : 'Relie les deux bouts'),
        !!p.erreur,
      )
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
    const rail = actif.rail
    if (estAiguillage(rail)) {
      const angle = voieActive(rail).angle * (rail.miroir ? -1 : 1)
      indication(`Voie : ${angle === 0 ? 'tout droit' : angle > 0 ? 'à droite' : 'à gauche'}`)
      action(
        'Dévier',
        GitFork,
        () => {
          const suivant = { ...rail, voie: ((rail.voie ?? 0) + 1) % rail.piece.trajets.length }
          memoriser(
            rails.map((r) => (r === rail ? suivant : r)),
            { ...actif, rail: suivant },
          )
        },
        'soft devier',
      )
    }
    if (acceptePassage(rail.piece)) {
      const suivant: Rail = { ...rail, passage: rail.passage ? undefined : true }
      const autres = rails.filter((r) => r !== rail)
      const erreur = suivant.passage && obstacle(suivant, autres, connexions(autres))
      const passage = action(rail.passage ? 'Ôter route' : 'Passage', Construction, () => {
        memoriser(rails.map((r) => r === rail ? suivant : r))
      }, 'soft passage')
      passage.title = rail.passage ? 'Enlever le passage à niveau' : 'Ajouter un passage à niveau'
      passage.setAttribute('aria-label', passage.title)
      if (erreur) {
        passage.disabled = true
        indication(erreur, true)
      }
    }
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
    hint.innerHTML = `${icone(MousePointerClick)}<span>Touche un <b>+</b><span> pour choisir ${rails.length ? 'une pièce' : 'ton premier rail'}</span></span>`
    if (!enVisite && !reprise && !passe.length && !futur.length) hint.append(invitation)
  }
  positionnerBoutons()
  if (!bar.hidden) {
    const cible = focus?.contains('orient')
      ? '.orient'
      : focus?.contains('devier')
        ? '.devier'
        : 'button:not(:disabled)'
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
  arreterRecherche()
  outil = undefined
  vue.apercu()
  if (depart) vue.circuit(rails, reseau, undefined, depart)
  lecture = !lecture
  vue.jouer(lecture)
  bouton('undo').disabled = !passe.length
  bouton('redo').disabled = !futur.length
  commandes()
}
// Un glissement qui revient à son point de départ n’est pas un clic sur le rail.
let ancre: PointerEvent | undefined
function clicSimple(e: MouseEvent) {
  return ancre && Math.hypot(e.clientX - ancre.clientX, e.clientY - ancre.clientY) <= 5
}
canvas.addEventListener('pointerdown', (e) => {
  ancre = e.isPrimary && e.button === 0 ? e : undefined
})
canvas.addEventListener('pointercancel', () => {
  ancre = undefined
})
canvas.addEventListener('click', (e) => {
  if (!clicSimple(e)) return
  ancre = undefined
  if (outil) return annuler()
  const cible = vue.pointer(e)
  if (cible) {
    quitter()
    outil = { mode: 'rail', ...cible }
    actualiser()
  } else if (!rails.length) choisir()
})
canvas.addEventListener('pointermove', (e) => {
  if (ancre && !clicSimple(e)) ancre = undefined
  if (!e.buttons && e.pointerType === 'mouse') canvas.style.cursor = vue.pointer(e) ? 'pointer' : 'grab'
})
bouton('undo').onclick = () => historique(passe, futur)
bouton('redo').onclick = () => historique(futur, passe)
const confirmation = el('clear-dialog') as HTMLDialogElement
bouton('clear').onclick = () => {
  if (lecture) vue.jouer(false)
  el('clear-note').textContent =
    rails.length === 1
      ? 'La dernière pièce du circuit sera retirée.'
      : `Les ${rails.length} pièces du circuit seront retirées.`
  confirmation.showModal()
}
bouton('clear-cancel').onclick = () => confirmation.close()
confirmation.onclose = () => {
  if (lecture) vue.jouer(true)
}
bouton('clear-confirm').onclick = () => {
  confirmation.close()
  memoriser([])
  bouton('undo').focus({ preventScroll: true })
}
bouton('play').onclick = () => jouer(outil?.mode === 'rail' ? outil.rail : undefined)
bouton('zoom-in').onclick = () => vue.zoom(1.2)
bouton('zoom-out').onclick = () => vue.zoom(1 / 1.2)
bouton('fit').onclick = () =>
  vue.cadrer(
    outil?.mode === 'pose'
      ? [outil.propositions[outil.index].rail]
      : outil?.mode === 'relier'
        ? outil.resultat?.ajouts
        : undefined,
  )
function indiquerVue(dessus: boolean) {
  bouton('top').setAttribute('aria-pressed', String(dessus))
  bouton('three').setAttribute('aria-pressed', String(!dessus))
}
function choisirVue(dessus: boolean) {
  indiquerVue(dessus)
  vue.vue(dessus)
}
bouton('top').onclick = () => choisirVue(true)
bouton('three').onclick = () => choisirVue(false)
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-example]'))
  b.onclick = () => {
    dialogue.close()
    const ex = b.dataset.example
    const modele = ex === 'huit' || ex === 'boucle' || ex === 'pont' || ex === 'village' ? ex : 'lac'
    memoriser(ex === 'vide' ? [] : exemple(modele))
    vue.cadrer()
  }
document.addEventListener('keydown', (e) => {
  if (enVisite || document.querySelector('dialog[open]')) return
  if (e.key === ' ') {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (outil || !el('weather-options').hidden || (e.target !== document.body && e.target !== el('scene'))) return
    e.preventDefault()
    if (!e.repeat) bouton('play').click()
    return
  }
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
    if (!enVisite && !document.querySelector('dialog[open]') && ['ArrowLeft', 'ArrowRight'].includes(e.key))
      montrer(e.key === 'ArrowLeft' ? -1 : 1)
  })
  montrer(0)
}
actualiser()
vue.taille()
vue.premierAffichage.then(() => {
  requestAnimationFrame(() => el('splash').classList.add('ready'))
})
