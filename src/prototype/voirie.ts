import { longueurMinimale } from './souterrains.ts'
import type { Itineraire, Sol } from './chemins.ts'

type Lien = { a: number; b: number; cout: number }

// Une grille locale par tracé, pas une grille de toute la table. Le cadre
// déborde des obstacles : deux quartiers même lointains peuvent se rejoindre.
export function voirie(points: Sol[]) {
  const pas = 10
  let gauche = Infinity, haut = Infinity, droite = -Infinity, bas = -Infinity
  for (const { x, z } of points) {
    gauche = Math.min(gauche, x)
    haut = Math.min(haut, z)
    droite = Math.max(droite, x)
    bas = Math.max(bas, z)
  }
  gauche = Math.floor(gauche / pas) - 16
  haut = Math.floor(haut / pas) - 16
  const w = Math.ceil(droite / pas) - gauche + 17
  const h = Math.ceil(bas / pas) - haut + 17
  const n = w * h
  // Une sauvegarde peut contenir des coordonnées arbitraires. Ne jamais
  // dimensionner un tableau sur un écart illimité entre deux pièces.
  if (!Number.isSafeInteger(n) || n < 1 || n > 1_500_000) return
  const indice = (p: Sol) => Math.round(p.x / pas) - gauche + w * (Math.round(p.z / pas) - haut)
  const position = (i: number) => ({ x: (gauche + i % w) * pas, z: (haut + Math.floor(i / w)) * pas })
  const interdit = new Uint8Array(n), prix = new Uint8Array(n)
  function reserver(p: Sol, rayon: number, dedans: (dx: number, dz: number) => boolean, surcout = 0) {
    const m = Math.ceil(rayon / pas)
    const centre = indice(p), q = position(centre)
    for (let y = -m; y <= m; y++)
      for (let x = -m; x <= m; x++) {
        const i = centre + x + w * y
        if (!dedans(q.x + x * pas - p.x, q.z + y * pas - p.z)) continue
        if (surcout) prix[i] = Math.max(prix[i], surcout)
        else interdit[i] = 1
      }
  }
  const libre = (i: number) => !interdit[i]
  const directions = [1, w, -1, -w, 1 + w, w - 1, -1 - w, 1 - w]

  // Ne pas placer le bout d'une allée dans une case sans issue si une
  // ouverture existe juste à côté.
  function accessible(i: number) {
    return libre(i) && (libre(i - w) || libre(i + w) || libre(i - 1) || libre(i + 1))
  }

  function tracer(departs: number[], passages: [number, number][], urbain: boolean) {
    const traces: Itineraire[] = []
    const groupes = departs.map((_, i) => i)
    let restants = groupes.length
    function groupe(i: number) {
      while (i !== groupes[i]) i = groupes[i] = groupes[groupes[i]]
      return i
    }
    function fusionner(a: number, b: number) {
      const i = groupe(a), j = groupe(b)
      if (i === j) return false
      groupes[j] = i
      restants--
      return true
    }
    // Les deux côtés du même passage à niveau sont déjà reliés. Deux
    // gares différentes, en revanche, n'ont aucune rue commune au départ.
    for (const [a, b] of passages) fusionner(a, b)
    const origine = new Int32Array(n).fill(-1), precedent = new Int32Array(n).fill(-1)
    const cout = new Int32Array(n).fill(0x7fffffff)
    const file: number[][] = []
    function ajouter(i: number, source: number, depuis: number, d: number) {
      origine[i] = source
      precedent[i] = depuis
      cout[i] = d
      ;(file[d] ??= []).push(i)
    }
    departs.forEach((p, i) => {
      if (origine[p] >= 0) fusionner(i, origine[p])
      else ajouter(p, i, -1, 0)
    })

    const liens = new Map<number, Lien>()
    function proposer(a: number, b: number, d: number) {
      const i = origine[a], j = origine[b]
      if (i === j) return
      const cle = Math.min(i, j) * departs.length + Math.max(i, j)
      if (d < (liens.get(cle)?.cout ?? Infinity)) liens.set(cle, { a, b, cout: d })
    }
    // Recherche simultanée par coût croissant. Favoriser les portions droites,
    // les axes en ville, et les tracés qui épargnent bosquets et reliefs.
    const bord = (i: number) => i < w || i >= n - w || i % w === 0 || i % w === w - 1
    for (let d = 0; d < file.length; d++) {
      const niveau = file[d]
      if (!niveau) continue
      for (const a of niveau) {
        if (cout[a] !== d || bord(a)) continue
        for (let k = 0; k < directions.length; k++) {
          const v = directions[k], b = a + v
          if (!libre(b)) continue
          if (k >= 4) {
            const dx = v === w + 1 || v === 1 - w ? 1 : -1
            if (!libre(a + dx) || !libre(b - dx)) continue
          }
          const pas = k < 4 ? 5 : urbain ? 10 : 7
          if (cout[b] <= d) proposer(a, b, d + pas + cout[b])
          else {
            const virage = precedent[a] >= 0 && a - precedent[a] !== v
            const c = d + pas + prix[b] + (virage ? 4 : 0)
            if (c < cout[b]) ajouter(b, origine[a], a, c)
          }
        }
      }
    }

    // Conserver les tronçons communs une seule fois. Un embranchement reste
    // un vrai sommet partagé par toutes les rues même après le lissage.
    const rues = new Map<number, Set<number>>()
    function voisins(i: number) {
      if (!rues.has(i)) rues.set(i, new Set())
      return rues.get(i)!
    }
    function rue(a: number, b: number) {
      voisins(a).add(b)
      voisins(b).add(a)
    }
    function remonter(a: number) {
      while (precedent[a] >= 0 && !rues.get(a)?.has(precedent[a])) {
        rue(a, precedent[a])
        a = precedent[a]
      }
    }
    const noeuds = new Set(departs)
    for (const { a, b } of [...liens.values()].sort((u, v) => u.cout - v.cout)) {
      if (!fusionner(origine[a], origine[b])) continue
      remonter(a)
      remonter(b)
      rue(a, b)
      if (restants === 1) break
    }
    if (restants > 1) {
      // Uniquement si la surface est coupée (boucle fermée sans passage).
      // Rechercher les deux rives les plus proches sans peindre sur le bois.
      const candidats: Lien[] = []
      // Pour descendre sous la voie il faut une approche libre avant le
      // premier carrefour. Préférer deux rampes à une sortie dans une allée.
      const reculCible = 70 // 7 cases entre la voie et le prochain carrefour
      const occupe = new Uint8Array(n)
      function carrefour(i: number, rampe = false) {
        for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) {
          const k = i + x + w * y
          occupe[k] = rampe ? 2 : Math.max(1, occupe[k])
        }
      }
      for (const i of rues.keys()) carrefour(i)
      for (const i of noeuds) carrefour(i)
      function penalite(i: number, face: number) {
        const a = position(i), b = position(face)
        const dx = a.x - b.x, dz = a.z - b.z
        let longueur = 0, libre = 0, defaut = 0
        while (longueur < reculCible && precedent[i] >= 0 && !noeuds.has(i) && !rues.has(i)) {
          const p = position(i), q = position(precedent[i])
          const l = Math.hypot(q.x - p.x, q.z - p.z)
          const cap = ((q.x - p.x) * dx + (q.z - p.z) * dz) / (Math.hypot(dx, dz) * l)
          defaut += Math.max(0, 0.95 - cap) * (longueur ? 20 : 100)
          if (longueur === 0 && cap < 0.4) defaut += 500
          if (occupe[i] === 2) defaut += 4000
          if (!occupe[i] && longueur === libre) libre += l
          longueur += l
          i = precedent[i]
        }
        // Un choix ultérieur ne doit pas recouper une rampe déjà retenue.
        if (occupe[i] === 2 || (rues.has(i) && !noeuds.has(i) && longueur < reculCible)) defaut += 4000
        return Math.max(0, reculCible - libre) ** 2 / 4 + Math.max(0, reculCible - longueur) ** 2 * 4 + defaut
      }
      const rive = new Int32Array(n).fill(-1)
      const queue: number[] = []
      for (let i = 0; i < n; i++) {
        if (origine[i] < 0 || bord(i)) continue
        rive[i] = i
        if (interdit[i + 1] || interdit[i - 1] || interdit[i + w] || interdit[i - w]) queue.push(i)
      }
      for (let j = 0; j < queue.length; j++) {
        const i = queue[j], a = rive[i]
        for (const v of directions) {
          const k = i + v
          if (bord(k)) continue
          if (rive[k] < 0) {
            rive[k] = a
            queue.push(k)
          } else {
            const b = rive[k]
            if (groupe(origine[a]) === groupe(origine[b])) continue
            const dx = a % w - b % w, dz = Math.floor(a / w) - Math.floor(b / w)
            // Ne pas sélectionner un raccourci que les rampes ne pourront pas emprunter.
            const distance = Math.hypot(dx, dz)
            if (i < k && distance * pas >= longueurMinimale)
              candidats.push({ a, b, cout: distance * 35 + cout[a] + cout[b] })
          }
        }
      }
      // Chaque trémie réserve ses abords avant de choisir la suivante.
      // Sinon une seconde traversée peut déboucher au milieu de la pente.
      while (restants > 1) {
        let choix: Lien | undefined, meilleur = Infinity
        for (const lien of candidats) {
          const { a, b } = lien
          if (lien.cout >= meilleur || groupe(origine[a]) === groupe(origine[b])) continue
          // Deux portes isolées reliées entre elles occupent leurs deux
          // seules approches. Préférer un accès direct au réseau existant
          // pour chacune, sauf si celui-ci imposerait une rampe trop courte.
          const isolees = !rues.has(departs[origine[a]]) && !rues.has(departs[origine[b]])
          const c = lien.cout + penalite(a, b) + penalite(b, a) + (isolees ? 3000 : 0)
          if (c < meilleur) { choix = lien; meilleur = c }
        }
        if (!choix) break
        const { a, b } = choix
        fusionner(origine[a], origine[b])
        for (const i of [a, b]) {
          let recul = 0
          for (let j = i; j >= 0 && !rues.has(j) && precedent[j] >= 0; j = precedent[j])
            carrefour(j, recul++ * pas < reculCible)
          noeuds.add(i)
          remonter(i)
        }
        traces.push({ points: [position(a), position(b)], route: true, liaison: 'tunnel' })
      }
    }

    for (const [i, adjacents] of rues) if (adjacents.size !== 2) noeuds.add(i)
    for (const debut of noeuds) {
      for (let i of voisins(debut)) {
        const points = [position(debut)]
        let a = debut
        for (;;) {
          points.push(position(i))
          voisins(a).delete(i)
          voisins(i).delete(a)
          if (noeuds.has(i)) break
          a = i
          i = voisins(i).values().next().value!
        }
        traces.push({ route: true, points: arrondir(points) })
      }
    }
    return traces
  }
  return { indice, position, accessible, libre, reserver, tracer }
}

function arrondir(points: Sol[]) {
  for (let k = 0; k < 2; k++) {
    points = points.map((p, i) => {
      const a = points[i - 1], b = points[i + 1]
      return a && b ? { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 } : p
    })
  }
  return points
}
