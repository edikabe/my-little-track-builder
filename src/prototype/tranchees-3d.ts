import * as THREE from 'three'
import type { Sol } from './chemins.ts'
import type { Niveau, Souterrain } from './souterrains.ts'

export const tailleTapis = 40960
type Coupe = Niveau & { nx: number; nz: number }
type Face = (a: Niveau, b: Niveau, c: Niveau, d: Niveau, couleur: number) => void

function bord(p: Coupe, x: number, y: number): Niveau {
  return { x: p.x + x * p.nx, y, z: p.z + x * p.nz }
}

// Lire le cap sur une longueur supérieure à la demi-largeur de la
// tranchée. Sinon le muret intérieur se replie sur lui-même au premier
// virage serré, notamment entre la rampe et la longue section couverte.
function coupe(p: Niveau, i: number, points: Niveau[]): Coupe {
  function voisin(sens: number) {
    let a = p, reste = 20
    for (let j = i + sens; points[j]; j += sens) {
      const b = points[j], d = Math.hypot(b.x - a.x, b.z - a.z)
      if (d >= reste) return { x: a.x + (b.x - a.x) * reste / d, z: a.z + (b.z - a.z) * reste / d }
      a = b
      reste -= d
    }
    return a
  }
  const a = voisin(-1), b = voisin(1)
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1
  return { ...p, nx: -dz / d, nz: dx / d }
}

// Ouvrir seulement les deux trémies, jamais le tapis sous le train.
// Les côtés du trou sont cachés dans les murets de la rampe.
export function tranchee({ points, entree, sortie }: Souterrain, face: Face) {
  const coupes = points.map(coupe)
  const debut = coupes.findIndex((p) => p.y < 0) - 1
  let fin = coupes.length - 1
  while (fin > sortie && coupes[fin - 1].y === 0) fin--
  const trous: Sol[][] = []
  for (const rampe of [coupes.slice(debut, entree + 1), coupes.slice(sortie, fin + 1)]) {
    const gauche = rampe.map((p) => bord(p, -12.5, 0))
    const droite = rampe.map((p) => bord(p, 12.5, 0)).reverse()
    trous.push([...gauche, ...droite])
  }

  for (let i = 1; i < coupes.length; i++) {
    const a = coupes[i - 1], b = coupes[i]
    const rampe = i > debut && i <= fin && i !== sortie
    const teinte = Math.min(a.y, b.y) < -13 ? 0x485970 : 0x768497
    function bande(g: number, d: number, hauteur: number, couleur: number) {
      face(bord(a, g, a.y + hauteur), bord(a, d, a.y + hauteur),
        bord(b, d, b.y + hauteur), bord(b, g, b.y + hauteur), couleur)
    }
    bande(-12, 12, 0.1, 0xe7d9bb)
    bande(-10.5, 10.5, 0.17, teinte)
    if (i !== sortie && i % 4 < 2) bande(-0.6, 0.6, 0.23, 0xfff8d9)
    if (i === sortie) {
      // Sous-face du tablier et tranche de béton au ras de la prairie.
      // Le train reste posé sur le tapis, sans arche au-dessus des rails.
      face(bord(a, -12, -1.5), bord(b, -12, -1.5), bord(b, 12, -1.5), bord(a, 12, -1.5), 0x243450)
      for (const [p, sens] of [[a, 1], [b, -1]] as const) {
        face(bord(p, -13.9 * sens, -1.5), bord(p, 13.9 * sens, -1.5),
          bord(p, 13.9 * sens, 0), bord(p, -13.9 * sens, 0), 0xd7b586)
      }
    }
    if (rampe || i === sortie) {
      for (const s of [-1, 1]) {
        const mur = (p: Coupe) => bord(p, s * 12, p.y)
        const haut = i === sortie ? 0 : 2.4
        const cote = (p: Coupe) => bord(p, s * 12, haut)
        const [u, v] = s < 0 ? [a, b] : [b, a]
        face(mur(u), mur(v), cote(v), cote(u), i === sortie ? 0x243450 : 0xd7b586)
        if (!rampe) continue
        face(cote(u), cote(v), bord(v, 13.9 * s, haut), bord(u, 13.9 * s, haut), 0xffefd0)
        face(bord(u, 13.9 * s, haut), bord(v, 13.9 * s, haut),
          bord(v, 13.9 * s, -0.5), bord(u, 13.9 * s, -0.5), 0xb38362)
        for (const [p, sens] of [[u, 1], [v, -1]] as const) {
          if (p !== coupes[debut] && p !== coupes[fin] && p !== coupes[entree] && p !== coupes[sortie]) continue
          const g = s * (sens > 0 ? 13.9 : 12), d = s * (sens > 0 ? 12 : 13.9)
          face(bord(p, g, -0.5), bord(p, d, -0.5), bord(p, d, haut), bord(p, g, haut), 0xd7b586)
        }
        if (i % 3 === 0)
          face(bord(u, s * 11.9, 0.4), bord(v, s * 11.9, 0.4),
            bord(v, s * 11.9, 1.8), bord(u, s * 11.9, 1.8), 0xf68b32)
      }
    }
  }
  return trous
}

// Les UV sont ceux du plan initial : la trame d’herbe ou de neige ne glisse
// ni au changement de circuit ni quand le groupe du décor est redimensionné.
export function decouperSol(sol: THREE.Mesh, trous: Sol[][], echelle: number) {
  if (!trous.length && sol.geometry instanceof THREE.PlaneGeometry) return
  const r = tailleTapis / 2
  const tapis = new THREE.Shape([[-r, -r], [-r, r], [r, r], [r, -r]].map(([x, y]) => new THREE.Vector2(x, y)))
  for (const trou of trous) {
    tapis.holes.push(new THREE.Path(trou.map((p) => new THREE.Vector2(p.x * echelle, -p.z * echelle))))
  }
  const geo = trous.length ? new THREE.ShapeGeometry(tapis) : new THREE.PlaneGeometry(tailleTapis, tailleTapis)
  if (trous.length) {
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++)
      uv.setXY(i, 0.5 + position.getX(i) / tailleTapis, 0.5 + position.getY(i) / tailleTapis)
  }
  sol.geometry.dispose()
  sol.geometry = geo
}
