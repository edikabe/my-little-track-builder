import type { Barrieres } from './passage.ts'
import * as THREE from 'three'
import { gare, halte } from './jouets'
import { amenager } from './amenagement'
import { allees } from './chemins-3d'
import { coursEau3D } from './cours-eau-3d'
import { vegetation } from './vegetation.ts'
import { vieEtang } from './vie-etang.ts'
import { canetons } from './canetons'
import { tailleTapis } from './tranchees-3d'
import type { Meteo } from './eclairage'
import { climat } from './climat'
import { troupeau } from './troupeau'
import { spectateurs } from './spectateurs'
import type { Approche } from './rencontres'
import type { Convoi } from './reactions'
import type { Rail } from './reseau'
import { quartiers } from './quartiers-3d'
import { bullesActives } from './bulle-habitants'
import { foyers, type Foyer } from './foyers'
import { mobilites } from './mobilites'
import { instances } from './instances'
import type { Univers } from './univers'

function prairie() {
  // Un tapis dessiné à la volée, sans image distante ni maillage de grille.
  const c = document.createElement('canvas')
  c.width = c.height = 2048
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#b2e190'
  ctx.fillRect(0, 0, c.width, c.height)
  // Reproduire les halos sur les bords opposés pour raccorder le motif du tapis.
  const hasard = () => THREE.MathUtils.seededRandom()
  THREE.MathUtils.seededRandom(7)
  for (let i = 0; i < 120; i++) {
    const cx = hasard() * c.width,
      cy = hasard() * c.height
    for (const x of [cx - c.width, cx, cx + c.width])
      for (const y of [cy - c.height, cy, cy + c.height]) {
        if (x < -220 || x > c.width + 220 || y < -220 || y > c.height + 220) continue
        const halo = ctx.createRadialGradient(x, y, 0, x, y, 220)
        halo.addColorStop(0, i % 2 ? '#f5f58455' : '#2ea56b34')
        halo.addColorStop(1, '#aabbcc00')
        ctx.fillStyle = halo
        ctx.fillRect(x - 220, y - 220, 440, 440)
      }
  }
  for (let x = 32; x < c.width; x += 64)
    for (let y = 32; y < c.height; y += 64) {
      ctx.fillStyle = '#fffee597'
      ctx.beginPath()
      ctx.arc(x, y, 2.1, 0, Math.PI * 2)
      ctx.fill()
    }
  for (let i = 0; i < 380; i++) {
    const x = hasard() * 2028 + 10,
      y = hasard() * 2028 + 15
    ctx.strokeStyle = i % 3 ? '#549e4f65' : '#faffe688'
    ctx.lineCap = 'round'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x - 3, y - 6)
    ctx.moveTo(x + 4, y)
    ctx.lineTo(x + 7, y - 8)
    ctx.stroke()
    if (i % 7 === 0) {
      ctx.fillStyle = i % 2 ? '#fffbd9' : '#ffb83b'
      ctx.beginPath()
      ctx.arc(x + 5, y - 10, 5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const motif = new THREE.CanvasTexture(c)
  motif.colorSpace = THREE.SRGBColorSpace
  motif.wrapS = motif.wrapT = THREE.RepeatWrapping
  motif.repeat.set(40, 40)
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(tailleTapis, tailleTapis),
    new THREE.MeshLambertMaterial({ map: motif }),
  )
  sol.rotation.x = -Math.PI / 2
  sol.position.y = -0.25
  sol.receiveShadow = true
  // Sous la neige on devine encore le motif du tapis. Garder les deux textures
  // en mémoire pour que les changements de météo ne reconstruisent pas la scène.
  const hiver = document.createElement('canvas')
  hiver.width = hiver.height = 1024
  const fond = hiver.getContext('2d')!
  fond.drawImage(c, 0, 0, 1024, 1024)
  fond.fillStyle = '#e6f4ffeb'
  fond.fillRect(0, 0, 1024, 1024)
  for (let i = 0; i < 1400; i++) {
    fond.beginPath()
    fond.arc(hasard() * 1024, hasard() * 1024, 1 + hasard() * 2, 0, Math.PI * 2)
    fond.fillStyle = i % 2 ? '#ffffffac' : '#6aa6d52c'
    fond.fill()
  }
  const neige = new THREE.CanvasTexture(hiver)
  neige.colorSpace = THREE.SRGBColorSpace
  neige.wrapS = neige.wrapT = THREE.RepeatWrapping
  neige.repeat.copy(motif.repeat)
  return { sol, motif, neige }
}

// Les décors s'écartent des voies ; ils ne font pas partie de l'inventaire.
export function paysage(scene: THREE.Scene) {
  const { sol, motif, neige } = prairie()
  // Le tapis, les voies et le train restent en mm. Tous les objets du décor,
  // même les véhicules animés, partagent un seul repère et une seule échelle.
  const decor = new THREE.Group()
  scene.add(sol, decor)
  function poser(objet: THREE.Group, taille: number) {
    objet.scale.setScalar(taille)
    objet.traverse((o) => {
      if (o instanceof THREE.Mesh && !o.geometry.isShapeGeometry) o.receiveShadow = o.castShadow = true
    })
    decor.add(objet)
  }
  const gareCentrale = gare(), petiteGare = halte()
  const tracer = allees(decor, sol)
  const riviere = coursEau3D(decor)
  const quartier = quartiers()
  const trafic = mobilites(decor)
  let logements: Foyer[] = []
  const plantes = vegetation()
  const peupler = instances(decor, {
    ...plantes.modeles,
    halte: petiteGare.objet, ...quartier.modeles,
  }, quartier.construire)
  const station = gareCentrale.objet
  const { etang, geo } = plantes
  const vie = vieEtang(geo)
  const canards = canetons()
  etang.add(canards.famille)
  const saison = climat()
  const animaux = troupeau()
  const foule = spectateurs()
  poser(foule.groupe, 1)
  poser(station, 1.04)
  poser(etang, 0.97)
  etang.add(vie.groupe)
  poser(animaux.groupe, 1)

  function placer(rails: Rail[], apercu: Rail[], densite: number, univers: Univers, echelle: number, barrieres: Barrieres) {
    const plan = amenager(rails, apercu, densite, univers, echelle)
    decor.visible = densite > 0
    decor.scale.setScalar(echelle)
    decor.updateWorldMatrix(false, false)
    station.position.set(plan.gare.x, 0, plan.gare.z)
    etang.visible = canards.famille.visible = !!plan.lac
    if (plan.lac) etang.position.set(plan.lac.x, 0, plan.lac.z)
    vie.placer(densite, etang.visible)
    animaux.placer(plan.pres, plan.decors)
    peupler(plan.decors)
    const { voirie } = plan
    tracer(plan.rues, voirie, riviere.placer(plan.eau))
    trafic.placer(plan.rues, voirie, plan, barrieres)
    if (bullesActives) logements = foyers(plan.decors, trafic.cibles())
    foule.placer(plan)
    return plan.pres
  }

  // Les loisirs des promeneurs, comme la circulation et les prés,
  // ne doivent pas empêcher la mise en veille hors champ.
  const champ = new THREE.Frustum()
  const projection = new THREE.Matrix4()
  const zone = new THREE.Sphere()
  function animer(secondes: number, camera: THREE.Camera, convoi?: Convoi, voie?: Approche) {
    if (!decor.visible) return false
    camera.updateMatrixWorld()
    champ.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(decor.matrixWorld),
    )
    let actif = trafic.animer(secondes, camera)
    if (riviere.animer(secondes, champ)) actif = true
    zone.center.copy(etang.position)
    zone.radius = vie.groupe.visible ? 52 : 26
    if (canards.famille.visible && champ.intersectsSphere(zone)) {
      canards.animer(secondes)
      if (vie.groupe.visible) vie.animer(secondes)
      actif = true
    }
    const conditions = saison.avancer(secondes)
    if (foule.animer(secondes, champ, convoi, voie, conditions)) actif = true
    if (animaux.animer(secondes, champ, convoi, conditions)) actif = true
    return actif
  }
  function reposer() {
    trafic.reposer()
    foule.reposer()
    riviere.reposer()
    canards.animer(0)
    vie.animer(0)
    animaux.reposer()
  }
  function ambiance(meteo: Meteo, nuit: boolean) {
    saison.choisir(meteo, nuit)
    const hiver = meteo === 'neige'
    riviere.eclairer(nuit, hiver)
    vie.eclairer(nuit)
    sol.material.map = hiver ? neige : motif
    sol.material.color.setHex(nuit ? (hiver ? 0xaaaed9 : 0x7199c9) : meteo === 'pluie' ? 0xb3d1db : 0xffffff)
    plantes.enneiger(hiver)
    quartier.eclairer(nuit, hiver)
    for (const batiment of [gareCentrale, petiteGare, trafic])
      batiment.eclairer(nuit)
  }
  return { placer, animer, reposer, ambiance, habitants: trafic.cibles, logements: () => logements, decor }
}
