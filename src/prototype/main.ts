// Prototype d'assemblage : un raccord libre, puis une pièce, sans alignement à la main.
import '@fontsource-variable/fredoka'
import '@fontsource-variable/nunito'
import './style.css'
import {
  ArrowLeftRight,
  ArrowLeft,
  Armchair,
  Clapperboard,
  Navigation,
  SkipForward,
  Construction,
  Dices,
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
  Link2Off,
  Package,
  Pause,
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Scan,
  Scaling,
  Settings,
  ShoppingCart,
  Sparkles,
  SlidersHorizontal,
  TrainFront,
  Trash2,
  Trees,
  Undo2,
  X,
  createElement,
  createIcons,
} from 'lucide'
import {
  connexions,
  estAiguillage,
  voieActive,
  classiques,
  aventures,
  repere,
  type Famille,
  exemple,
  type Bout,
  type Point,
  type Piece,
  type Rail,
} from './reseau'
import { acceptePassage } from './passage'
import { encombrement } from './dimensions'
import { obstacle, sommets } from './rails'
import { emplacement, remplacements, type Emplacement } from './modifier'
import { orientations } from './orienter'
import { chercherArrivees, relier, type Resultat } from './relier'
import { boiteDeSession } from './boite'
import { aideRelier } from './aide-relier'
import { placerMenu } from './menu'
import { candidats, orientations as sensDePose, type Proposition } from './pose'
import { menuPont } from './menu-pont'
import { atelier } from './vue'
import { commandesLocales } from './commande'
import { poste, indiquerSens } from './conduite'
import { galerie } from './galerie'
import { guide } from './guide'
import { commandesCiel } from './ciel'
import { sauvegarde } from './sauvegarde'
import { mesCircuits } from './mes-circuits'
import { generateur } from './generateur/interface'
import { visiteGuidee } from './visite'

const el = (id: string) => document.getElementById(id)!
const bouton = (id: string) => el(id) as HTMLButtonElement
const icone = (node: Parameters<typeof createElement>[0]) =>
  createElement(node, { 'aria-hidden': 'true' }).outerHTML
createIcons({
  icons: {
    ArrowLeftRight,
    ArrowLeft,
    Armchair,
    Clapperboard,
    Navigation,
    SkipForward,
    TrainFront,
    Construction,
    Dices,
    Flashlight,
    Megaphone,
    Blocks,
    BookOpen,
    GitFork,
    Waves,
    Box,
    Check,
    ChevronDown,
    ChevronLeft,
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
    RotateCw,
    Save,
    Scan,
    Scaling,
    Settings,
    ShoppingCart,
    Sparkles,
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
  | { mode: 'choix'; place?: Emplacement; port?: Bout; aventure: boolean }
  | { mode: 'pose'; place?: Emplacement; port?: Bout; propositions: Proposition[]; index: number; clic: Point; ajuster?: boolean }
  | { mode: 'orienter'; rail: Rail; point: Point; propositions: ReturnType<typeof orientations>; index: number }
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
const suivreNom = mesCircuits('edikabe.my-little-track-builder.circuits' + suffixe, () => rails, (trace) => {
  memoriser(trace)
  vue.cadrer()
})

const generation = generateur(vue, () => {
  const avant = { lecture, outil, rails, reseau }
  const reprendreVue = vue.suspendre()
  quitter()
  vue.boutons(new Map())
  if (avant.outil?.mode === 'orienter' || avant.outil?.mode === 'rail' || modification(avant.outil)) vue.circuit(rails, reseau)
  return {
    rails, ouverts: reseau.libres.length,
    garder: (idee) => memoriser(idee.rails, undefined, idee.modification),
    annuler: () => historique(passe, futur),
    fermer(lancer) {
      if (rails === avant.rails) {
        // Même après « Garder » puis « Annuler », les outils doivent retrouver
        // leurs propres bouts et le train sa position de départ.
        ;({ lecture, outil, reseau } = avant)
        reprendreOutil()
        indiquerVue(reprendreVue())
      } else {
        // Conserver les préférences, jamais la marche sur l'ancien réseau.
        reprendreVue()
        quitter()
        actualiser()
        vue.cadrer()
        if (lancer) jouer()
      }
      if (!outil) bouton(lancer ? 'play' : 'generator').focus({ preventScroll: true })
    },
  }
})

function modification(actif?: Outil) {
  if (actif?.mode === 'choix' || actif?.mode === 'pose') return actif.place
}

function reprendreOutil() {
  if (outil?.mode === 'choix') choisir(outil.port, outil.aventure, outil.place)
  else if (outil?.mode === 'relier') void proposer(outil.port, outil.cible, outil.resultat)
  else actualiser()
}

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
    trains.reprendre(rame)
    reprendreCiel()
    reprendreOutil()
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
function demanderLiaison(port: Bout) {
  if (enVisite) commencerLiaison(port)
  else aideRelier(reseau.libres.length, () => commencerLiaison(port))
}
function commencerLiaison(port: Bout) {
  const autres = reseau.libres.filter((b) => b !== port)
  void proposer(port, autres.length === 1 ? autres[0] : undefined)
}
// À la reprise, garder le coffret ouvert même si aucune pièce n’y a encore été choisie.
function choisir(
  port?: Bout,
  aventure = outil?.mode === 'choix' ? outil.aventure : aventures.some((f) => f === derniere),
  place?: Emplacement,
) {
  outil = { mode: 'choix', port, aventure, place }
  el('choix-titre').textContent = place ? 'Modifier la pièce' : 'Choisis une pièce'
  bouton('link').hidden = !!place || !port || reseau.libres.length < 2
  bouton('link').onclick = () => {
    if (port) demanderLiaison(port)
  }
  vue.apercu()
  const familles: readonly Famille[] = aventure ? aventures : classiques
  // Ne calculer les collisions et les vignettes que pour le coffret ouvert.
  // La visite guidée garde la droite classique en tête, même après un tunnel.
  el('coffrets').hidden = enVisite
  for (const id of ['classiques', 'aventures']) {
    const actif = aventure === (id === 'aventures')
    const tab = bouton(id)
    tab.setAttribute('aria-pressed', String(actif))
    tab.onclick = () => {
      if (!actif) choisir(port, !aventure, place)
      tab.focus({ preventScroll: true })
    }
  }
  const ordre = derniere && familles.includes(derniere)
    ? [derniere, ...familles.filter((f) => f !== derniere)] : familles
  const liste = el('pieces')
  liste.replaceChildren()
  for (const famille of ordre) {
    const propositions = place ? remplacements(famille, place) : candidats(famille, rails, reseau, port)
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
      outil = { mode: 'pose', port, place, propositions, index, clic }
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
function memoriser(liste: Rail[], selection?: Selection, modification = true) {
  if (!enVisite) {
    if (modification) suivreNom(rails, liste)
    passe.push(rails)
    futur.length = 0
  }
  changer(liste, selection)
}
function remplacer(rail: Rail, suivant: Rail) {
  return rails.map((r) => (r === rail ? suivant : r))
}
function historique(depuis: Rail[][], vers: Rail[][]) {
  if (outil) return annuler()
  if (!depuis.length) return
  vers.push(rails)
  changer(depuis.pop()!)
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

function boutonOrienter(faire: () => void) {
  const b = action('Orienter', RotateCw, faire, 'soft orient')
  b.title = 'Orienter (R)'
  b.setAttribute('aria-keyshortcuts', 'R')
  return b
}
function parcourir(actif: Extract<Outil, { mode: 'orienter' }>) {
  if (actif.propositions.length < 2) return
  boutonOrienter(() => {
    actif.index = (actif.index + 1) % actif.propositions.length
    commandes()
  })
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
  if (actif?.mode === 'orienter' || actif?.mode === 'pose') {
    for (const bout of actif.propositions[actif.index].perdus ?? []) {
      const point = document.createElement('span')
      point.className = 'raccord repere detache'
      point.innerHTML = icone(Link2Off)
      point.setAttribute('role', 'img')
      point.setAttribute('aria-label', `Raccord à défaire · ${bout.rail.piece.nom} ${bout.nom}`)
      el('points').append(point)
      marqueurs.set(point, bout)
    }
  }
  if (actif) {
    const menu = actif.mode === 'choix' ? catalogue : bar
    const cible =
      actif.mode === 'rail' || actif.mode === 'orienter'
        ? actif.point
        : actif.mode === 'relier' && actif.cible
          ? { x: (actif.port.x + actif.cible.x) / 2, y: (actif.port.y + actif.cible.y) / 2 }
          : (actif.port ?? { x: 0, y: 0 })
    const contour =
      actif.mode === 'orienter'
        ? actif.propositions.flatMap((p) => sommets(p.rail))
        : actif.mode === 'pose'
          ? sensDePose(actif.propositions, actif.index).flatMap((p) => sommets(p.rail))
          : actif.mode === 'rail'
            ? sommets(actif.rail)
            : actif.mode === 'relier'
              ? (actif.resultat?.ajouts.flatMap(sommets) ?? [])
              : []
    // Garder aussi les anciens bouts visibles sous leurs repères de déconnexion.
    if (actif.mode === 'orienter') contour.push(...sommets(actif.rail))
    if (actif.mode === 'choix') {
      const point = document.createElement('span')
      point.className = 'raccord'
      point.innerHTML = icone(actif.place ? Pencil : Plus)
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
      let marqueur: HTMLElement = btn
      if (port && extremites.length > 1 && !enVisite) {
        const lien = document.createElement('button')
        lien.className = 'raccourci'
        lien.innerHTML = icone(Link2)
        lien.title = `Relier depuis ici · ${port.rail.piece.nom} ${port.nom} (${i + 1})`
        lien.setAttribute('aria-label', lien.title)
        lien.onclick = () => demanderLiaison(port)
        marqueur = document.createElement('span')
        marqueur.className = 'actions-bout'
        marqueur.append(btn, lien)
      }
      marqueurs.set(marqueur, port ?? { x: 0, y: 0 })
      el('points').append(marqueur)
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
  bar.classList.toggle('selection', outil?.mode === 'rail')
  bar.classList.toggle('orientation', outil?.mode === 'orienter')
  bar.classList.toggle('pont', outil?.mode === 'pose' && !!outil.propositions[outil.index].reglage)
  hint.hidden = lecture || (!!outil && !destination)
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
    const { propositions, index, place } = actif
    const p = propositions[index]
    const sens = sensDePose(propositions, index)
    const montrer = (choix: Proposition) => {
      actif.index = propositions.indexOf(choix)
      commandes()
    }
    vue.apercu([p.rail], !!p.erreur)
    if (p.reglage) menuPont(bar, propositions, p, !actif.port, !!actif.ajuster, montrer)
    const aide = repere(p.rail.piece)
    if (p.erreur) indication(p.erreur, true)
    else if (p.perdus?.length) {
      const n = p.perdus.length
      indication(`${n} raccord${n > 1 ? 's' : ''} à défaire`, true)
    } else if (place?.rail.passage && !p.rail.passage) indication('Passage à niveau retiré', true)
    else if (p.relie && p.rail.piece.ports.length === 2)
      indication(p.rail.piece.fermeture ? `Raccord · ${p.rail.piece.fermeture}` : 'Relie les deux bouts')
    else if (aide) indication(aide)
    action(place ? 'Valider' : 'Poser', Check, () => {
      memoriser(place ? remplacer(place.rail, p.rail) : [...rails, p.rail])
    }, 'accept').disabled = !!p.erreur
    if (p.reglage) {
      const ajuster = action('Ajuster', SlidersHorizontal, () => {
        actif.ajuster = !actif.ajuster
        commandes()
      }, 'soft ajuster')
      ajuster.setAttribute('aria-expanded', String(!!actif.ajuster))
    }
    if (sens.length > 1) {
      const suivant = sens[(sens.indexOf(p) + 1) % sens.length]
      boutonOrienter(() => montrer(suivant))
    }
    action('Changer', Blocks, () => choisir(actif.port, undefined, place), 'soft')
    action('Annuler', X, annuler, 'cancel')
  } else if (actif?.mode === 'orienter') {
    const { rail, perdus } = actif.propositions[actif.index]
    const apercu = remplacer(actif.rail, rail)
    // Remplacer seulement dans la vue : montrer la route et les vrais joints,
    // sans empiler deux rails ni modifier le réseau avant validation.
    vue.circuit(apercu, connexions(apercu), rail)
    const n = perdus.length
    const avertissement = n ? ` · ${n} raccord${n > 1 ? 's' : ''} à défaire` : ''
    indication(`Aperçu ${actif.index + 1}/${actif.propositions.length}${avertissement}`, !!n)
    parcourir(actif)
    action('Valider', Check, () => memoriser(apercu), 'accept')
    action('Annuler', X, annuler, 'cancel')
  } else if (actif?.mode === 'rail') {
    const rail = actif.rail
    const autres = rails.filter((r) => r !== rail)
    const voisins = connexions(autres)
    const propositions = orientations(rail, autres, voisins)
    const orienter = boutonOrienter(() => {
      outil = { ...actif, mode: 'orienter', propositions, index: 0 }
      commandes()
    })
    if (!propositions.length) {
      orienter.disabled = true
      indication('Aucune autre orientation possible', true)
    }
    if (estAiguillage(rail)) {
      const trajet = voieActive(rail)
      const angle = (trajet.demiS ?? trajet).angle * (rail.miroir ? -1 : 1)
      const sens = angle === 0 ? 'tout droit' : angle > 0 ? 'à droite' : 'à gauche'
      indication(rail.piece.famille === 'bretelle' && angle ? `Voie parallèle ${sens}` : `Voie : ${sens}`)
      action(
        'Dévier',
        GitFork,
        () => {
          const suivant = { ...rail, voie: ((rail.voie ?? 0) + 1) % rail.piece.trajets.length }
          memoriser(remplacer(rail, suivant), { ...actif, rail: suivant })
        },
        'soft devier',
      )
    }
    if (acceptePassage(rail.piece)) {
      const suivant: Rail = { ...rail, passage: rail.passage ? undefined : true }
      const erreur = suivant.passage && obstacle(suivant, autres, voisins)
      const passage = action(rail.passage ? 'Ôter route' : 'Passage', Construction, () => {
        memoriser(remplacer(rail, suivant))
      }, 'soft passage')
      passage.title = rail.passage ? 'Enlever le passage à niveau' : 'Ajouter un passage à niveau'
      passage.setAttribute('aria-label', passage.title)
      if (erreur) {
        passage.disabled = true
        indication(erreur, true)
      }
    }
    action('Modifier', Pencil, () => {
      const place = emplacement(rail, autres, voisins)
      choisir(place.port, aventures.some((f) => f === rail.piece.famille), place)
    }, 'soft')
    action('Retirer', Trash2, () => memoriser(autres), 'remove')
    action('Départ ici', TrainFront, () => jouer(actif.rail), 'accept')
    action('Annuler', X, annuler, 'cancel')
  } else if (!reseau.libres.length && rails.length) {
    hint.innerHTML = `${icone(CircleCheck)} Circuit fermé ! Lance le train.`
  } else {
    hint.innerHTML = `${icone(MousePointerClick)}<span>Touche un <b>+</b><span> pour choisir ${rails.length ? 'une pièce' : 'ton premier rail'}</span></span>`
    if (!enVisite && !reprise && !passe.length && !futur.length) hint.append(invitation)
  }
  positionnerBoutons()
  if (!bar.hidden) {
    const classe = ['orient', 'devier', 'ajuster'].find((c) => focus?.contains(c) && bar.querySelector(`.${c}:not(:disabled)`))
    const cible = classe ? `.${classe}` : 'button:not(:disabled,.remove)'
    bar.querySelector<HTMLButtonElement>(cible)?.focus({ preventScroll: true })
  }
}
function actualiser() {
  const place = modification(outil)
  if (place) vue.circuit(place.autres, place.reseau)
  else if (outil?.mode !== 'orienter') vue.circuit(rails, reseau, outil?.mode === 'rail' ? outil.rail : undefined)
  actualiserCommande(rails)
  bouton('undo').disabled = !(passe.length || outil)
  bouton('redo').disabled = !!outil || !futur.length
  bouton('clear').disabled = bouton('play').disabled = !rails.length
  const n = reseau.libres.length
  el('count').textContent = `${rails.length} pièce${rails.length === 1 ? '' : 's'}`
  el('footprint').textContent = encombrement(rails, reseau)
  el('ends').textContent =
    !n && rails.length ? 'Circuit fermé' : `${n} bout${n === 1 ? '' : 's'} libre${n === 1 ? '' : 's'}`
  commandes()
}
function jouer(depart?: Rail) {
  if (!rails.length) return
  arreterRecherche()
  if (modification(outil)) vue.circuit(rails, reseau)
  outil = undefined
  if (!vue.place) vue.apercu()
  if (depart) vue.circuit(rails, reseau, undefined, depart)
  lecture = !lecture
  if (lecture) vue.jouer(true)
  else vue.freiner()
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
  if (generation.open || !clicSimple(e)) return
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
  if (generation.open) return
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
bouton('play').onclick = () => jouer(outil?.mode === 'rail' || outil?.mode === 'orienter' ? outil.rail : undefined)
bouton('build').onclick = () => jouer()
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
document.addEventListener('keydown', (e) => {
  if (enVisite || document.querySelector('dialog[open]')) return
  if (e.key === ' ') {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    if (outil || !el('weather-options').hidden || (e.target !== document.body && e.target !== el('scene'))) return
    e.preventDefault()
    if (!e.repeat) bouton('play').click()
    return
  }
  if (vue.place) {
    if (e.key === 'Escape') bouton('leave').click()
    return
  }
  if (e.key === 'Escape' && outil) annuler()
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    bouton(e.shiftKey ? 'redo' : 'undo').click()
  }
  if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat && !e.isComposing)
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
