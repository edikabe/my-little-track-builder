import { bulleHabitants, bullesActives } from './bulle-habitants'
import * as THREE from 'three'
import { ajusterProfondeur, cameraPlateau, inclinaisonMax } from './camera-plateau'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js'
import { modele, sommets, traitsDeJonction } from './rails'
import { connexions, profil, rad, type Piece, type Point, type Pose, type Rail, type Reseau } from './reseau'
import { installerPassage } from './passage-3d'
import { graphismes, type Niveau } from './graphismes'
import type { Espece, Pre } from './pres'
import { paysage } from './paysage'
import { referenceDecor } from './echelle'
import type { Univers } from './univers'
import { eclairerVoiture, rames, type Rame } from './rames'
import { approche } from './rencontres'
import { moteur } from './inertie'
import { parcours } from './train'
import { calqueVoiture, cameraTrain, fenetreDisponible, type Place } from './camera-train'
import { horizon } from './horizon'
import { lumiere, phares, type Meteo } from './eclairage'

// Une seule série de traits par réseau, indépendante des rails sélectionnables.
// La largeur est en pixels pour rester lisible de loin et discrète de près.
function tracerJoints(scene: THREE.Scene, couleur: number, hauteur: number) {
  const mat = new LineMaterial({
    color: couleur,
    linewidth: 1.3,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  let precedent: Reseau | undefined
  let traits: LineSegments2 | undefined
  return (reseau?: Reseau) => {
    if (reseau === precedent) return
    precedent = reseau
    if (traits) {
      scene.remove(traits)
      traits.geometry.dispose()
      traits = undefined
    }
    if (!reseau?.liens.size) return
    const geo = new LineSegmentsGeometry().setPositions(traitsDeJonction(reseau))
    traits = new LineSegments2(geo, mat)
    traits.position.y = hauteur
    scene.add(traits)
  }
}

export function atelier(canvas: HTMLCanvasElement, cadre: HTMLElement, indiquerSens: (recule: boolean) => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new THREE.Scene()
  const camera = cameraPlateau()
  camera.position.set(408, 1250, 960)
  camera.layers.enableAll()
  const embarquee = cameraTrain()
  let place: Place | undefined
  let ciel: ReturnType<typeof horizon> | undefined
  let meteoActive: Meteo = 'clair'
  const controls = new OrbitControls(camera, canvas)
  controls.maxPolarAngle = inclinaisonMax
  controls.minPolarAngle = 0.0001
  controls.screenSpacePanning = false
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE }
  controls.zoomSpeed = 1.1
  const { soleil, regler } = lumiere(scene)
  const eclairerTrain = phares(scene)
  let nuit = false
  let pharesManuels: boolean | undefined
  let enRecul = false
  let details = graphismes.eleve
  soleil.castShadow = details.ombres
  // Garder les ombres jusque dans les nouveaux quartiers, loin du village initial.
  const versSoleil = soleil.position.clone().normalize()
  scene.add(soleil.target)
  function cadrerOmbres() {
    const hauteurAuSol = height / Math.cos(controls.getPolarAngle())
    const rayon = Math.max(540, Math.hypot(width, hauteurAuSol) / (2 * camera.zoom) + 60)
    soleil.target.position.copy(controls.target)
    soleil.position.copy(controls.target).addScaledVector(versSoleil, rayon + 200)
    const ombres = soleil.shadow.camera
    if (ombres.right === rayon) return
    Object.assign(ombres, { left: -rayon, right: rayon, bottom: -rayon, top: rayon, far: 2 * rayon + 400 })
    ombres.updateProjectionMatrix()
  }
  soleil.shadow.mapSize.set(2048, 2048)
  soleil.shadow.bias = -0.00025
  soleil.shadow.normalBias = 0.65
  soleil.shadow.radius = 3
  renderer.shadowMap.enabled = details.ombres
  renderer.shadowMap.type = THREE.PCFShadowMap
  const decor = paysage(scene)
  const afficherHabitant = bullesActives ? bulleHabitants(canvas, camera, decor, () => !!place) : undefined
  const barrieres = new Map<Rail, () => boolean>()
  const passages: ReturnType<typeof installerPassage>[] = []
  let railsEnApercu: Rail[] = []
  let pres: Pre[] = []
  let signalerFaune: ((especes: Espece[]) => void) | undefined
  let replacerDecor = true
  let densite = 50
  let echelle = referenceDecor
  let univers: Univers = 'village'
  const posees = new THREE.Group(),
    preview = new THREE.Group()
  scene.add(posees, preview)
  const hauteurApercu = 3
  const joints = tracerJoints(scene, 0x703510, 0)
  const jointsApercu = tracerJoints(scene, 0x06483e, hauteurApercu)
  function modeles(rame: Rame) {
    const liste = rame.modeles()
    for (const [i, groupe] of liste.entries())
      groupe.traverse((o) => {
        o.layers.set(calqueVoiture(i))
        o.castShadow = o.receiveShadow = true
      })
    return liste
  }
  // Les points d'attelage sont solidaires de chaque châssis. Relier les deux
  // points en 3D, y compris si un véhicule est déjà en pente et l'autre à plat.
  const timon = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshLambertMaterial({ color: 0x252a38 }),
  )
  const longueurMax = Math.max(...rames.map((r) => r.former(r.maximum).reculs.length))
  const attelages = Array.from({ length: longueurMax - 1 }, () => timon.clone())
  scene.add(...attelages)
  const avant = new THREE.Vector3(),
    arriere = new THREE.Vector3()
  function atteler() {
    rame.articuler?.(vehicules)
    attelages.forEach((lien, i) => {
      const a = vehicules[i],
        b = vehicules[i + 1]
      lien.visible = !rame.articuler && !!(a?.visible && b?.visible)
      if (!lien.visible) return
      avant.set(-19, 11, 0).applyQuaternion(a.quaternion).add(a.position)
      arriere.set(19, 11, 0).applyQuaternion(b.quaternion).add(b.position)
      lien.position.lerpVectors(avant, arriere, 0.5)
      lien.scale.set(6, 4, avant.distanceTo(arriere))
      lien.lookAt(arriere)
    })
  }
  let traction = moteur()
  let facteurVitesse = 1
  let rame = rames[0],
    vehicules = modeles(rame)
  scene.add(...vehicules)
  function choisirTrain(choix: Rame) {
    scene.remove(...vehicules)
    rame = choix
    vehicules = modeles(rame)
    if (place) embarquer(place)
    for (const v of vehicules) eclairerVoiture(v, nuit)
    scene.add(...vehicules)
    dessiner()
  }
  const couleurs = ['#10cbb2', '#ff583e', '#ffb22f'].map((color) => {
    const dessus = new THREE.MeshStandardMaterial({ color })
    const creux = dessus.clone()
    creux.color.multiplyScalar(0.52)
    return { dessus: [dessus, creux], base: [creux, creux] }
  })
  function teinter(g: THREE.Object3D, indice: number) {
    const couleur = couleurs[indice]
    for (const m of g.children)
      if (m instanceof THREE.Mesh && !(m.material instanceof THREE.MeshBasicMaterial)) {
        const tons = m.position.y > 1 || g.children.length === 1 ? couleur.dessus : couleur.base
        m.material = Array.isArray(m.material) ? tons : tons[0]
      }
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
    g.position.set(pose.x, (pose.z ?? 0) + profil.hauteur - profil.rainures.profondeur, -pose.y)
    g.rotation.set(0, Math.PI / 2 - pose.cap * rad, pose.pente ?? 0, 'YXZ')
  }
  const reduireMouvements = matchMedia('(prefers-reduced-motion: reduce)')
  reduireMouvements.addEventListener('change', () => {
    if (reduireMouvements.matches) decor.reposer()
    dessiner()
  })
  let imageDecor: number | undefined
  let renduMiniature = false

  // À l’arrêt, garder la cadence de l’écran pour le décor visible, sans recalculer la rame ni les commandes.
  function rendre(temps: number) {
    imageDecor = undefined
    const pointDeVue = place ? embarquee.camera : camera
    const convoi = traction.vitesse && trainVisible ? vehicules : undefined
    const decorAnime = details.animations && !reduireMouvements.matches && decor.animer(
      temps / 1000, pointDeVue, convoi, convoi && trajet ? approche(trajet, traction.vitesse) : undefined,
    )
    renderer.render(scene, pointDeVue)
    afficherHabitant?.()
    if (marche || traction.vitesse) dessiner()
    else if (decorAnime) imageDecor = requestAnimationFrame(rendre)
  }
  // Les miniatures utilisent le même renderer : seule la scène complète compte.
  let signalerAffichage: (() => void) | undefined
  const premierAffichage = new Promise<void>((resolve) => { signalerAffichage = resolve })
  function afficher(temps: number) {
    if (renduMiniature) {
      renderer.setSize(width, height, false)
      renduMiniature = false
    }
    frame = 0
    // Une seule implantation par image, même si le réseau et l’aperçu changent ensemble.
    if (replacerDecor) {
      pres = decor.placer(rails, railsEnApercu, densite, univers, echelle, barrieres)
      signalerFaune?.([...new Set(pres.map((p) => p.espece))])
      replacerDecor = false
    }
    const anime = marche || traction.vitesse > 0
    const dt = anime && precedent ? Math.min(60, temps - precedent) : 0
    precedent = anime ? temps : 0
    const poses = trainVisible && trajet
      ? traction.avancer(trajet, rame, marche ? facteurVitesse : 0, dt / 1000)
      : undefined
    if (!marche && !traction.vitesse) precedent = 0
    vehicules.forEach((v, i) => placer(v, poses?.[i]))
    atteler()
    for (const passage of passages) passage(dt / 1000, trainVisible ? trajet : undefined, reduireMouvements.matches)
    const recule = trajet ? traction.sens(trajet) : false
    if (recule !== enRecul) {
      enRecul = recule
      indiquerSens(recule)
    }
    eclairerTrain(pharesManuels ?? nuit, rame, vehicules, place === 'conducteur')
    if (place && trajet) embarquee.suivre(place, rame, vehicules, trajet, dt / 1000, reduireMouvements.matches)
    ciel?.montrer(place ? embarquee.camera.position : undefined)
    if (!place) ajusterProfondeur(camera, controls.target)
    if (details.ombres) cadrerOmbres()
    rendre(temps)
    // À faible zoom, une courte de 50 mm peut être plus petite qu'un bouton.
    // Écarter les + en pixels, sans déplacer leurs raccords sur la grille.
    const boutons = Array.from(marqueurs, ([el, p]) => ({ el, ...projeter(p) }))
    const espace = boutons.length > 1 ? boutons[0].el.offsetWidth + 4 : 0
    const duo = boutons[0]?.el.classList.contains('actions-bout')
    const hauteur = duo ? boutons[0].el.offsetHeight + 4 : espace
    for (let i = 0; i < boutons.length; i++) {
      const a = boutons[i]
      for (let j = 0; j < i; j++) {
        const b = boutons[j]
        const dx = a.x - b.x,
          dy = a.y - b.y
        // Pour les paires, séparer les rectangles sur l’axe le moins coûteux.
        if (duo) {
          const horizontal = espace - Math.abs(dx)
          const vertical = hauteur - Math.abs(dy)
          if (horizontal <= 0 || vertical <= 0) continue
          if (horizontal <= vertical) {
            const ecart = Math.sign(dx) * horizontal / 2
            a.x += ecart
            b.x -= ecart
          } else {
            const ecart = (dy < 0 ? -1 : 1) * vertical / 2
            a.y += ecart
            b.y -= ecart
          }
          continue
        }
        const distance = Math.hypot(dx, dy)
        if (distance >= espace) continue
        const decalage = (espace - distance) / 2
        const x = distance ? (decalage * dx) / distance : decalage
        const y = distance ? (decalage * dy) / distance : 0
        a.x += x
        a.y += y
        b.x -= x
        b.y -= y
      }
    }
    for (const { el, x, y } of boutons) {
      el.style.left = `${x}px`
      el.style.top = `${y}px`
    }
    suivreMenu?.(projeter)
    if (signalerAffichage && width && height) {
      signalerAffichage()
      signalerAffichage = undefined
    }
  }
  function dessiner() {
    if (frame) return
    if (imageDecor !== undefined) cancelAnimationFrame(imageDecor)
    frame = requestAnimationFrame(afficher)
  }
  controls.addEventListener('change', dessiner)

  // Seul un cadrage explicite inclut éventuellement la pièce en aperçu.
  function cadrer(ajouts: Rail[] = []) {
    // Le générateur peut changer la place disponible (miniatures, actions)
    // sans redimensionner le canevas. Aligner aussi le centre de la caméra.
    ajusterCadre()
    const w = cadre.clientWidth,
      h = cadre.clientHeight
    const points = rails.concat(ajouts).flatMap(sommets)
    const xs = points.map((p) => p.x),
      ys = points.map((p) => p.y)
    const x = points.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0
    const y = points.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0
    const direction = plan ? new THREE.Vector3(0, 1600, 0.2) : new THREE.Vector3(440, 1210, 980)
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
  function ajusterCadre() {
    const rect = cadre.getBoundingClientRect(),
      zone = canvas.getBoundingClientRect()
    camera.setViewOffset(
      width,
      height,
      (width - rect.width) / 2 - rect.left + zone.left,
      (height - rect.height) / 2 - rect.top + zone.top,
      width,
      height,
    )
  }
  function taille() {
    width = canvas.clientWidth
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, details.ratioMax))
    renderer.setSize(width, height, false)
    if (!width || !height) return
    embarquee.dimensionner(width, height)
    if (place) return dessiner()
    // Le pare-brise n'a pas la hauteur du plateau. En descendant du train,
    // retrouver le cadrage de l'éditeur plutôt que recentrer au ResizeObserver.
    const memeFormat = camera.right === width / 2 && camera.top === height / 2
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    if (memeFormat) {
      ajusterCadre()
      dessiner()
    } else cadrer()
  }
  // Un changement de cadre sans redimensionnement (visite) est géré explicitement :
  // un second recadrage asynchrone écraserait le point de vue retrouvé à la sortie.
  const observer = new ResizeObserver(taille)
  observer.observe(canvas)

  // Réutiliser les mêmes volumes pour les vignettes du catalogue.
  const projTaille = new THREE.Vector2()
  const studio = new THREE.Scene(),
    portrait = new THREE.OrthographicCamera(-90, 90, 60, -60, 1, 1500)
  portrait.layers.enableAll()
  lumiere(studio)
  function miniature(piece: Piece) {
    const objet = modele({ piece, x: 0, y: 0, cap: 0, miroir: false })
    const pont = piece.trajets[0].pont
    const tunnel = piece.famille === 'tunnel'
    const angle = pont ? 78 : tunnel ? 36 : piece.ports.length === 2 ? 52 : 20
    return photographier(
      objet,
      new THREE.Vector3(300 * Math.sin(angle * rad), pont ? 145 : tunnel ? 190 : 430, 300 * Math.cos(angle * rad)),
      256,
      160,
    )
  }
  function imageTrain(choix: Rame, solo = false) {
    const ramePhoto = new THREE.Group()
    // Des exemplaires de jour indépendants du plateau, y compris sur une voie courte.
    choix.modeles().forEach((voiture, i) => {
      if (solo && i > 0) return
      voiture.position.set(-choix.reculs[i], 0, 0)
      ramePhoto.add(voiture)
    })
    choix.articuler?.(ramePhoto.children)
    return solo
      ? photographier(ramePhoto, new THREE.Vector3(260, 145, 385), 192, 120)
      : photographier(ramePhoto, new THREE.Vector3(250, 148, 410), 528, 220)
  }
  function photographier(objet: THREE.Group, direction: THREE.Vector3, w: number, h: number) {
    studio.add(objet)
    const ratio = w / h
    const bb = new THREE.Box3().setFromObject(objet),
      centre = bb.getCenter(new THREE.Vector3())
    portrait.position.copy(centre).add(direction)
    portrait.lookAt(centre)
    portrait.updateMatrixWorld()
    bb.makeEmpty()
    objet.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return
      const pos = o.geometry.attributes.position
      const matrix = portrait.matrixWorldInverse.clone().multiply(o.matrixWorld)
      for (let i = 0; i < pos.count; i++)
        bb.expandByPoint(proj.fromBufferAttribute(pos, i).applyMatrix4(matrix))
    })
    const milieu = bb.getCenter(new THREE.Vector3()),
      size = bb.getSize(new THREE.Vector3())
    const l = (Math.max(size.x, size.y * ratio) / 2) * 1.09
    portrait.left = milieu.x - l
    portrait.right = milieu.x + l
    portrait.bottom = milieu.y - l / ratio
    portrait.top = milieu.y + l / ratio
    portrait.updateProjectionMatrix()
    // Une série de vignettes peut être demandée à tout moment par le catalogue ou la commande.
    if (!renduMiniature || renderer.getSize(projTaille).x !== w || projTaille.y !== h)
      renderer.setSize(w, h, false)
    renduMiniature = true
    dessiner()
    renderer.render(studio, portrait)
    studio.remove(objet)
    return canvas.toDataURL()
  }
  const souris = new THREE.Vector2(),
    rayon = new THREE.Raycaster()
  function pointer(e: PointerEvent | MouseEvent) {
    if (place) return
    const rect = canvas.getBoundingClientRect()
    souris.set(((e.clientX - rect.left) * 2) / width - 1, 1 - ((e.clientY - rect.top) * 2) / height)
    rayon.setFromCamera(souris, camera)
    const hit = rayon.intersectObjects(posees.children, true)[0]
    let objet: THREE.Object3D | undefined = hit?.object
    while (objet && !objet.userData.rail) objet = objet.parent ?? undefined
    const rail = objet?.userData.rail as Rail | undefined
    if (rail) return { rail, point: { x: hit.point.x, y: -hit.point.z } }
  }
  function embarquer(choix?: Place) {
    place = choix && trajet && trainVisible ? choix : undefined
    if ((place === 'gauche' || place === 'droite') && !fenetreDisponible(rame, trajet)) place = 'conducteur'
    if (!place) embarquee.quitter()
    controls.enabled = !place
    if (place && !ciel) {
      ciel = horizon(scene)
      ciel.peindre(meteoActive, nuit)
    }
    dessiner()
  }
  function circuit(liste: Rail[], reseau: Reseau, selection?: Rail, depart?: Rail) {
    if (place) embarquer()
    rails = liste
    posees.clear()
    passages.length = 0
    barrieres.clear()
    joints(reseau)
    trainVisible = !selection && rails.length >= 3
    for (const rail of rails) {
      const modeleRail = modele(rail)
      modeleRail.userData.rail = rail
      if (rail === selection) teinter(modeleRail, 2)
      if (rail.passage) {
        const passage = installerPassage(rail, modeleRail)
        passages.push(passage)
        barrieres.set(rail, passage.libre)
      }
      posees.add(modeleRail)
    }
    traction = moteur()
    precedent = 0
    trajet = rails.length ? parcours(depart ?? rails[0], reseau, !!depart) : undefined
    replacerDecor = true
    dessiner()
  }
  return {
    premierAffichage,
    suivreFaune(rappel: (especes: Espece[]) => void) {
      signalerFaune = rappel
    },
    observerAnimal(espece: Espece) {
      const pre = pres.find((p) => p.espece === espece)
      if (!pre || place || replacerDecor) return false
      // Cadrer la promenade entière, sans suivre chaque pas ni déplacer le plateau ensuite.
      const direction = camera.position.clone().sub(controls.target)
      if (!plan) direction.y = Math.hypot(direction.x, direction.z) * 1.65
      controls.target.set(pre.x * echelle, 9 * pre.taille * echelle, pre.z * echelle)
      camera.position.copy(controls.target).add(direction)
      const cote = Math.min(cadre.clientWidth, cadre.clientHeight)
      camera.zoom = THREE.MathUtils.clamp(cote / (3 * pre.rayon * echelle), controls.minZoom, controls.maxZoom)
      camera.updateProjectionMatrix()
      controls.update()
      dessiner()
      return true
    },
    // Garder aussi la fonction de parcours : elle contient le sens et la position exacte du train.
    suspendre() {
      const avant = {
        plan, trajet, traction, marche, trainVisible, pharesManuels, facteurVitesse,
        min: controls.minZoom, max: controls.maxZoom,
      }
      pharesManuels = undefined
      facteurVitesse = 1
      controls.saveState()
      ajusterCadre()
      return () => {
        ;({ plan, trajet, traction, marche, trainVisible, pharesManuels, facteurVitesse } = avant)
        precedent = 0
        controls.enableRotate = !plan
        controls.minZoom = avant.min
        controls.maxZoom = avant.max
        ajusterCadre()
        controls.reset()
        dessiner()
        return plan
      }
    },
    // Seuls les glissements changent : ni le clic de sélection, ni le tactile, ni le cadrage.
    inverserSouris(inverser: boolean) {
      controls.mouseButtons.LEFT = inverser ? THREE.MOUSE.ROTATE : THREE.MOUSE.PAN
      controls.mouseButtons.RIGHT = inverser ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
    },
    reglerUnivers(choix: Univers) {
      univers = choix
      replacerDecor = true
      dessiner()
    },
    reglerGraphismes(niveau: Niveau) {
      details = graphismes[niveau]
      if (!details.animations) decor.reposer()
      soleil.castShadow = renderer.shadowMap.enabled = details.ombres
      // Ne pas appeler taille() : le changement de résolution doit conserver le cadrage.
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, details.ratioMax))
      dessiner()
    },
    reglerDensite(pourcentage: number) {
      densite = pourcentage
      replacerDecor = true
      dessiner()
    },
    reglerEchelle(pourcentage: number) {
      echelle = referenceDecor * pourcentage / 100
      replacerDecor = true
      dessiner()
    },
    ambiance(meteo: Meteo, nocturne: boolean) {
      nuit = nocturne
      meteoActive = meteo
      ciel?.peindre(meteo, nuit)
      regler(meteo, nuit)
      for (const v of vehicules) eclairerVoiture(v, nuit)
      decor.ambiance(meteo, nuit)
      dessiner()
    },
    embarquer,
    planSuivant() {
      if (place !== 'cinema') return
      embarquee.planSuivant()
      dessiner()
    },
    get place() { return place },
    get passagerPossible() { return trainVisible && !!fenetreDisponible(rame, trajet) },
    rameTropLongue(choix: Rame) {
      return !!trajet && !trajet.tient(choix.reculs[choix.reculs.length - 1])
    },
    choisirTrain,
    imageTrain,
    miniature,
    taille,
    circuit,
    // Aperçu du réseau entier : pas de rail fantôme superposé aux remplacements.
    proposition(liste: Rail[], teintes: ReadonlyMap<Rail, 0 | 2>) {
      circuit(liste, connexions(liste))
      for (const modele of posees.children) {
        const indice = teintes.get(modele.userData.rail)
        if (indice !== undefined) teinter(modele, indice)
      }
      cadrer()
    },
    cadrer,
    pointer,
    boutons(liste: Map<HTMLElement, Point>, suivi?: typeof suivreMenu) {
      marqueurs = liste
      suivreMenu = suivi
      dessiner()
    },
    apercu(ajouts: Rail[] = [], bloque = false) {
      preview.clear()
      jointsApercu(ajouts.length > 1 ? connexions(ajouts) : undefined)
      for (const rail of ajouts) {
        const g = modele(rail)
        teinter(g, bloque ? 1 : 0)
        g.position.y = hauteurApercu
        preview.add(g)
      }
      railsEnApercu = ajouts
      replacerDecor = true
      dessiner()
    },
    inverserMarche() {
      traction.inverser()
      dessiner()
    },
    reglerPhares(actif: boolean | undefined) {
      pharesManuels = actif
      dessiner()
    },
    reglerVitesse(facteur: number) {
      facteurVitesse = facteur
    },
    freiner() {
      marche = false
      dessiner()
    },
    jouer(actif: boolean) {
      // Les dialogues et l’édition doivent immobiliser immédiatement la scène.
      if (!actif) traction = moteur()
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
