import { accoles, bouts, estAiguillage, options, type Bout, type Rail } from '../reseau.ts'
import { melanger, type Hasard } from './hasard.ts'

export function* amorces(libres: Bout[], tirer: Hasard): Generator<Rail[]> {
  // Un croisement ou un aiguillage retiré laisse ses voisins en place.
  // Trois raccords suffisent à le repérer, même si le quatrième manque.
  if (libres.length >= 3) {
    const familles = libres.length % 2 ? ['deux', 'y'] as const : ['croisement', 'trois'] as const
    for (const debut of libres) for (const famille of familles) {
      for (const r of options(famille, debut)) {
        const ports = bouts(r)
        const voisins = libres.filter(p => ports.some(b => accoles(p, b)))
        if (voisins.length >= 3 && voisins[0] === debut) yield [r]
      }
    }
  }
  // Relier consomme les bouts par paires. Pour un nombre impair, essayer
  // un second aiguillage face au tronc resté libre.
  if (libres.length % 2) {
    const bout = libres.find(p => estAiguillage(p.rail) && p.nom === 'A') ?? libres[0]
    const famille = bout.rail.piece.famille === 'y' ? 'y' : 'deux'
    for (const r of melanger(options(famille, bout), tirer)) {
      if (accoles(bouts(r)[0], bout)) yield [r]
    }
    return
  }
  // Deux droites suffisent pour fermer le lac. Dans cet espace, deux
  // aiguillages tronc contre tronc permettent aussi une seconde boucle.
  if (libres.length === 2) {
    const [a, b] = libres
    for (const gauche of melanger(options('deux', a), tirer)) {
      const [tronc, entree] = bouts(gauche)
      if (!accoles(entree, a)) continue
      const droite = options('deux', tronc).find(r =>
        gauche.miroir !== r.miroir && accoles(bouts(r)[0], tronc) && accoles(bouts(r)[1], b))
      if (droite) yield [gauche, droite]
    }
  }
  yield []
}

// Une droite ou un S de deux courbes : la sortie conserve le cap et le tenon.
const motifs = [['courte'], ['droite'], ['longue'], [45, -45], [-45, 45]] as const
function rallonge(debut: Bout, motif: (typeof motifs)[number]) {
  const rails: Rail[] = []
  let fin = debut
  for (const etape of motif) {
    const famille = typeof etape === 'number' ? 'virage' : etape
    const cap = fin.cap + (typeof etape === 'number' ? etape : 0)
    const sortie = options(famille, fin).flatMap(bouts).find(p => (p.cap - cap) % 360 === 0)
    if (!sortie) return
    rails.push(sortie.rail)
    fin = sortie
  }
  return { rails, fin }
}

// Deux caps opposés : intercaler la même rallonge et décaler seulement la
// portion proposée entre les deux. Ni le départ ni l'arrivée ne bougent.
function allonger(debut: Bout, ajouts: Rail[], tirer: Hasard) {
  const ports = [debut]
  const paires: [number, number][] = []
  for (const [j, rail] of ajouts.entries()) {
    const [a, b] = bouts(rail)
    const sortie = accoles(a, ports[j]) ? b : a
    for (const [i, p] of ports.entries()) {
      if (Math.abs((p.cap - sortie.cap) % 360) === 180) paires.push([i, j + 1])
    }
    ports.push(sortie)
  }
  if (!paires.length) return
  const [i, j] = paires[tirer(0, paires.length - 1)]
  const motif = motifs[tirer(0, motifs.length - 1)]
  const aller = rallonge(ports[i], motif), retour = rallonge(ports[j], motif)
  if (!aller || !retour) return
  const dx = aller.fin.x - ports[i].x, dy = aller.fin.y - ports[i].y
  const decaler = (r: Rail) => ({ ...r, x: r.x + dx, y: r.y + dy })
  const milieu = ajouts.slice(i, j).concat(retour.rails).map(decaler)
  return [...ajouts.slice(0, i), ...aller.rails, ...milieu, ...ajouts.slice(j)]
}

export function* variantes(debut: Bout, ajouts: Rail[], tirer: Hasard) {
  // Ne pas déplacer un pont loin de la voie qu'il franchit.
  const essais = ajouts.some(r => r.piece.trajets[0].pont) ? 0 : 3
  for (let essai = 0; essai < essais; essai++) {
    let trace = ajouts
    for (let n = tirer(1, 3); n > 0; n--) {
      const suite = allonger(debut, trace, tirer)
      if (!suite) break
      trace = suite
    }
    if (trace === ajouts) break
    yield trace
  }
  yield ajouts
}
