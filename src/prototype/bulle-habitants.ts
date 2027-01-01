import { Raycaster, Vector2, Vector3, type Group, type OrthographicCamera } from 'three'
import { nouvelles, viserFoyer, type Foyer } from './foyers.ts'
import { medaillon } from './portrait.ts'

// Outil de diagnostic local : jamais activable par l’URL du jeu publié.
export const bullesActives = import.meta.env.DEV && new URLSearchParams(location.search).get('bulles') !== '0'

type Village = { decor: Group; habitants(): { objet: Group }[]; logements(): Foyer[] }

// Aucune capture du pointeur : le geste reste disponible pour la caméra
// et l’édition de la voie. Un véhicule devant la façade est prioritaire.
export function bulleHabitants(canvas: HTMLCanvasElement, camera: OrthographicCamera,
  village: Village, embarque: () => boolean) {
  const bulle = document.createElement('div'), visage = document.createElement('img')
  bulle.className = 'bulle-habitant'
  visage.alt = ''
  const texte = document.createElement('div')
  const titre = document.createElement('strong'), detail = document.createElement('span')
  texte.append(titre, detail)
  bulle.append(visage, texte)
  bulle.hidden = true
  canvas.parentElement!.append(bulle)
  const point = new Vector3(), souris = new Vector2(), viseur = new Raycaster()
  let suivi: Group | Foyer | undefined, minuterie: number | undefined, apparence: number | undefined
  function cacher() {
    suivi = undefined
    bulle.hidden = true
    clearTimeout(minuterie)
  }
  function projeter(cible: Group | Foyer) {
    if ('personne' in cible) point.copy(cible.centre).applyMatrix4(village.decor.matrixWorld)
    else point.set(0, 7, 0).applyMatrix4(cible.matrixWorld)
    point.project(camera)
    point.x = (1 + point.x) * canvas.clientWidth / 2
    point.y = (1 - point.y) * canvas.clientHeight / 2
  }
  function remplir(nom: string, activite: string, indice: number) {
    if (titre.textContent !== nom) titre.textContent = nom
    if (detail.textContent !== activite) detail.textContent = activite
    if (apparence !== indice) {
      apparence = indice
      visage.src = medaillon(indice)
    }
  }
  function afficher() {
    if (!suivi) return
    if (embarque()) return cacher()
    projeter(suivi)
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (point.x < 0 || point.x > w || point.y < 0 || point.y > h) return cacher()
    if ('personne' in suivi) {
      if (!village.logements().includes(suivi)) return cacher()
      const fiche = nouvelles(suivi)
      remplir(fiche.titre, fiche.activite, suivi.personne.apparence)
    } else {
      if (!suivi.parent) return cacher()
      const { prenom, histoire, itineraire, apparence } = suivi.userData
      remplir(`${prenom} · ${histoire}`, itineraire, apparence)
    }
    bulle.hidden = false
    const marge = Math.min(140, w / 2)
    bulle.style.left = `${Math.max(marge, Math.min(w - marge, point.x))}px`
    const dessous = point.y < 108
    bulle.classList.toggle('dessous', dessous)
    bulle.style.top = `${point.y + (dessous ? 28 : -28)}px`
  }
  function regarder(e: PointerEvent) {
    if (!e.isPrimary || embarque() || (e.type === 'pointermove' && e.buttons)) return cacher()
    const rect = canvas.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    let distance = e.pointerType === 'touch' ? 28 : 17
    let proche: Group | undefined
    for (const { objet } of village.habitants()) {
      if (!objet.userData.prenom || objet.position.y < -13) continue
      projeter(objet)
      const d = Math.hypot(point.x - x, point.y - y)
      if (d < distance) { proche = objet; distance = d }
    }
    if (proche) suivi = proche
    else {
      souris.set(2 * x / rect.width - 1, 1 - 2 * y / rect.height)
      viseur.setFromCamera(souris, camera)
      suivi = viserFoyer(viseur.ray, village.decor, village.logements())
    }
    if (!suivi) return cacher()
    clearTimeout(minuterie)
    minuterie = window.setTimeout(cacher, 5000)
    afficher()
  }
  canvas.addEventListener('pointermove', regarder)
  canvas.addEventListener('pointerdown', regarder)
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') cacher() })
  canvas.addEventListener('pointercancel', cacher)
  return afficher
}
