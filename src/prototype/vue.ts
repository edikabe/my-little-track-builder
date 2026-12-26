import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { modele, raccorder, sommets } from './rails'
import { doubleMale, profil, rad, type Piece, type Point, type Pose, type Rail, type Reseau } from './reseau'
import { paysage } from './paysage'
import { locomotive, wagon } from './jouets'
import { parcours } from './train'

function lumiere(scene: THREE.Scene) {
  const soleil = new THREE.DirectionalLight('#fff1d2', 2.05)
  soleil.position.set(-350, 720, 240)
  scene.add(soleil, new THREE.HemisphereLight('#fffaff', '#e9d8bb', 1.64))
  return soleil
}

export function atelier(canvas: HTMLCanvasElement, cadre: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 6000)
  camera.position.set(408, 1250, 960)
  const controls = new OrbitControls(camera, canvas)
  controls.maxPolarAngle = Math.PI * 0.39
  controls.minPolarAngle = 0.0001
  controls.screenSpacePanning = false
  controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE }
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }
  controls.zoomSpeed = 1.1
  const soleil = lumiere(scene)
  soleil.castShadow = true
  Object.assign(soleil.shadow.camera, { left: -540, right: 540, bottom: -540, top: 540, near: 1, far: 2000 })
  soleil.shadow.mapSize.set(2048, 2048)
  soleil.shadow.bias = -0.00025
  soleil.shadow.normalBias = 0.65
  soleil.shadow.radius = 3
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  const decor = paysage(scene)
  const posees = new THREE.Group(),
    preview = new THREE.Group()
  const train = locomotive(),
    remorque = wagon()
  for (const g of [train, remorque])
    g.traverse((o) => {
      o.castShadow = o.receiveShadow = true
    })
  scene.add(posees, preview, train, remorque)
  const couleurs = ['#10cbb2', '#ff583e', '#ffb22f'].map((color) => {
    const dessus = new THREE.MeshStandardMaterial({ color })
    const creux = dessus.clone()
    creux.color.multiplyScalar(0.52)
    return { dessus: [dessus, creux], base: [creux, creux] }
  })
  function teinter(g: THREE.Group, indice: number) {
    const couleur = couleurs[indice]
    for (const m of g.children)
      if (m instanceof THREE.Mesh) m.material = m.position.y > 1 ? couleur.dessus : couleur.base
  }
  let rails: Rail[] = [],
    trajet: ReturnType<typeof parcours> | undefined
  let width = 0,
    height = 0,
    plan = false,
    marche = false,
    trainVisible = false,
    frame = 0,
    precedent = 0
  let marqueurs = new Map<HTMLElement, Point>()
  const proj = new THREE.Vector3()
  // Les boutons et le menu suivent le même point du plateau pendant un zoom ou une rotation.
  let suivreMenu: ((projeter: (p: Point) => Point) => void) | undefined
  function projeter(p: Point) {
    proj.set(p.x, 14, -p.y).project(camera)
    return { x: ((1 + proj.x) * width) / 2, y: ((1 - proj.y) * height) / 2 }
  }
  function placer(g: THREE.Group, pose?: Pose | null) {
    g.visible = !!pose
    if (!pose) return
    g.position.set(pose.x, profil.hauteur - profil.rainures.profondeur, -pose.y)
    g.rotation.y = Math.PI / 2 - pose.cap * rad
  }
  function afficher(temps: number) {
    frame = 0
    const dt = marche && precedent ? Math.min(60, temps - precedent) : 0
    precedent = marche ? temps : 0
    const poses = trainVisible ? trajet?.(dt * 0.09) : undefined
    placer(train, poses?.[0])
    placer(remorque, poses?.[1])
    renderer.render(scene, camera)
    for (const [el, p] of marqueurs) {
      const { x, y } = projeter(p)
      el.style.left = `${x}px`
      el.style.top = `${y}px`
    }
    suivreMenu?.(projeter)
    if (marche) dessiner()
  }
  function dessiner() {
    if (!frame) frame = requestAnimationFrame(afficher)
  }
  controls.addEventListener('change', dessiner)

  function cadrer(reinitialiser = true, ajout?: Rail) {
    const w = cadre.clientWidth,
      h = cadre.clientHeight
    const points = (ajout ? [...rails, ajout] : rails).flatMap(sommets)
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y)
    const x = points.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0
    const y = points.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0
    const direction = reinitialiser
      ? plan
        ? new THREE.Vector3(0, 1600, 0.2)
        : new THREE.Vector3(440, 1210, 980)
      : camera.position.clone().sub(controls.target)
    controls.target.set(x, 8, -y)
    camera.position.copy(controls.target).add(direction)
    controls.enableRotate = !plan
    controls.update()
    camera.updateMatrixWorld()
    const inv = camera.matrixWorldInverse
    let demiW = 0,
      demiH = 0
    for (const p of points) {
      proj.set(p.x, 8, -p.y).applyMatrix4(inv)
      demiW = Math.max(demiW, Math.abs(proj.x))
      demiH = Math.max(demiH, Math.abs(proj.y))
    }
    const largeurMin = points.length ? 285 : 550
    const marge = width < 700 ? 60 : 110
    camera.zoom = Math.max(
      0.01,
      Math.min(w / Math.max(largeurMin, demiW * 2 + marge), h / Math.max(225, demiH * 2 + 105)),
    )
    controls.minZoom = Math.min(camera.zoom, 0.21)
    controls.maxZoom = Math.max(camera.zoom, 7)
    camera.updateProjectionMatrix()
    dessiner()
  }
  function taille() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    const rect = cadre.getBoundingClientRect(),
      zone = canvas.getBoundingClientRect()
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    camera.setViewOffset(
      width,
      height,
      (width - rect.width) / 2 - rect.left + zone.left,
      (height - rect.height) / 2 - rect.top + zone.top,
      width,
      height,
    )
    cadrer()
  }
  const observer = new ResizeObserver(taille)
  observer.observe(canvas)
  observer.observe(cadre)

  // Réutiliser les mêmes volumes pour les vignettes du catalogue.
  const studio = new THREE.Scene(),
    portrait = new THREE.OrthographicCamera(-90, 90, 60, -60, 1, 1500)
  lumiere(studio)
  function miniature(piece: Piece) {
    const objet = modele({ piece, x: 0, y: 0, cap: 0, miroir: false })
    studio.add(objet)
    const bb = new THREE.Box3().setFromObject(objet),
      centre = bb.getCenter(new THREE.Vector3())
    const angle = piece.ports.length === 2 ? 52 : 20
    portrait.position
      .copy(centre)
      .add(new THREE.Vector3(300 * Math.sin(angle * rad), 430, 300 * Math.cos(angle * rad)))
    portrait.lookAt(centre)
    portrait.updateMatrixWorld()
    bb.makeEmpty()
    objet.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const pos = o.geometry.attributes.position
      const matrix = portrait.matrixWorldInverse.clone().multiply(o.matrixWorld)
      for (let i = 0; i < pos.count; i++) bb.expandByPoint(proj.fromBufferAttribute(pos, i).applyMatrix4(matrix))
    })
    const milieu = bb.getCenter(new THREE.Vector3()),
      size = bb.getSize(new THREE.Vector3())
    const l = Math.max(size.x / 2, size.y * 0.8) * 1.13
    portrait.left = milieu.x - l
    portrait.right = milieu.x + l
    portrait.bottom = milieu.y - l / 1.6
    portrait.top = milieu.y + l / 1.6
    portrait.updateProjectionMatrix()
    renderer.setSize(256, 160, false)
    renderer.render(studio, portrait)
    studio.remove(objet)
    return canvas.toDataURL()
  }
  const souris = new THREE.Vector2(),
    rayon = new THREE.Raycaster()
  function pointer(e: PointerEvent | MouseEvent) {
    const rect = canvas.getBoundingClientRect()
    souris.set(((e.clientX - rect.left) * 2) / width - 1, 1 - ((e.clientY - rect.top) * 2) / height)
    rayon.setFromCamera(souris, camera)
    const hit = rayon.intersectObjects(posees.children, true)[0]
    const rail = hit?.object.parent?.userData.rail as Rail | undefined
    if (rail) return { rail, point: { x: hit.point.x, y: -hit.point.z } }
  }
  function circuit(liste: Rail[], reseau: Reseau, selection?: Rail, depart?: Rail) {
    rails = liste
    posees.clear()
    trainVisible = !selection && rails.length >= 3
    for (const rail of rails) {
      const modeleRail = modele(rail)
      modeleRail.userData.rail = rail
      if (rail === selection) teinter(modeleRail, 2)
      posees.add(modeleRail)
    }
    for (const [a, b] of reseau.liens)
      if (doubleMale(a, b) && reseau.tous.indexOf(a) < reseau.tous.indexOf(b)) posees.add(raccorder(a))
    trajet = rails.length ? parcours(depart ?? rails[0], reseau, !!depart) : undefined
    decor(rails)
    dessiner()
  }
  return {
    miniature,
    taille,
    circuit,
    cadrer,
    pointer,
    boutons(liste: Map<HTMLElement, Point>, suivi?: typeof suivreMenu) {
      marqueurs = liste
      suivreMenu = suivi
      dessiner()
    },
    apercu(rail?: Rail, bloque = false, ajuster = false) {
      preview.clear()
      if (rail) {
        const g = modele(rail)
        teinter(g, bloque ? 1 : 0)
        g.position.y = 3
        preview.add(g)
        if (ajuster) {
          const rect = cadre.getBoundingClientRect(),
            zone = canvas.getBoundingClientRect()
          const deborde = sommets(rail).some((p) => {
            const point = projeter(p)
            const x = zone.left + point.x,
              y = zone.top + point.y
            return x < rect.left + 8 || x > rect.right - 8 || y < rect.top + 8 || y > rect.bottom - 8
          })
          if (deborde) cadrer(false, rail)
        }
      }
      decor(rail ? [...rails, rail] : rails)
      dessiner()
    },
    jouer(actif: boolean) {
      marche = actif
      if (actif) trainVisible = true
      dessiner()
    },
    vue(dessus: boolean) {
      plan = dessus
      cadrer()
    },
    zoom(facteur: number) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * facteur, controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
      dessiner()
    },
  }
}
