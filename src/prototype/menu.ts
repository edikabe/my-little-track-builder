import type { Point } from './reseau'

// Coordonnées écran relatives au plateau. Essayer les quatre côtés du raccord,
// en privilégiant celui qui rapproche la première action du dernier clic.
export function placerMenu(menu: HTMLElement, ancre: Point, contour: Point[], clic?: Point) {
  const zone = menu.parentElement!
  const w = menu.offsetWidth,
    h = menu.offsetHeight
  const reserve = parseFloat(getComputedStyle(menu).getPropertyValue('--tour-space')) || 0
  const maxX = zone.clientWidth - w - 8,
    maxY = zone.clientHeight - reserve - h - 8
  const borner = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))
  const catalogue = menu.id === 'catalogue'
  const marge = catalogue ? 34 : 24
  const cible = clic ?? ancre
  const dx = catalogue ? 63 : 55,
    dy = catalogue ? Math.min(h / 2, 103) : h / 2
  const x = borner(cible.x - dx, ancre.x - w + 12, ancre.x + 110)
  const y = borner(cible.y - dy, ancre.y - h - 60, ancre.y + 60)

  // Réserver la place des différentes orientations pour ne pas déplacer « Orienter » à chaque clic.
  const xs = contour.map((p) => p.x),
    ys = contour.map((p) => p.y)
  const gauche = Math.min(ancre.x - marge, Math.min(...xs) - 10)
  const droite = Math.max(ancre.x + marge, Math.max(...xs) + 10)
  const haut = Math.min(ancre.y - marge, Math.min(...ys) - 10)
  const bas = Math.max(ancre.y + marge, Math.max(...ys) + 10)
  const essais = [
    { x, y: bas },
    { x: droite, y },
    { x, y: haut - h },
    { x: gauche - w, y },
  ]
  const notes = essais.map((p) => {
    const left = borner(p.x, 8, maxX),
      top = borner(p.y, 8, maxY)
    const masque = left < droite && left + w > gauche && top < bas && top + h > haut
    const distance = Math.hypot(left + dx - cible.x, top + dy - cible.y)
    const score = distance + (masque ? 1000 : 0) + Math.hypot(p.x - left, p.y - top)
    return { left, top, score }
  })
  const meilleur = notes.sort((a, b) => a.score - b.score)[0]
  menu.style.left = `${Math.round(meilleur.left)}px`
  menu.style.top = `${Math.round(meilleur.top)}px`
  menu.classList.toggle('info-haut', meilleur.top + h + 45 > zone.clientHeight - reserve)
}
