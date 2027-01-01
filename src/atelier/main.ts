import './style.css'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { atelier, locomotive, wagon } from '../prototype/jouets.ts'
import { referenceDecor } from '../prototype/echelle.ts'
import { batiment } from './batiment.ts'
import { plan, type Vue } from './plan.ts'
const rendu = new T.WebGLRenderer({ antialias: true })
rendu.setPixelRatio(Math.min(2, devicePixelRatio))
rendu.shadowMap.enabled = true
rendu.shadowMap.type = T.PCFShadowMap
document.body.append(rendu.domElement)
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 3000)
scene.background = new T.Color(0xf7edd5)
const soleil = new T.DirectionalLight(0xfff3dc, 2.1)
soleil.position.set(-260, 560, 290)
soleil.castShadow = true
Object.assign(soleil.shadow.camera, { left: -370, right: 370, top: 370, bottom: -370, far: 1300 })
soleil.shadow.camera.updateProjectionMatrix()
soleil.shadow.mapSize.set(2048, 2048)
soleil.shadow.normalBias = 0.35
scene.add(new T.HemisphereLight(0xfffaff, 0xffe6d9, 1.96), soleil)
const controle = new OrbitControls(camera, rendu.domElement)
controle.maxPolarAngle = 1.38
controle.minZoom = 0.65
controle.maxZoom = 6
function dessiner() {
  rendu.render(scene, camera)
}
controle.addEventListener('change', dessiner)
function cadrer() {
  camera.position.set(260, 530, 950)
  camera.zoom = 1
  controle.target.set(0, 32, 0)
  controle.update()
  redimensionner()
}
function redimensionner() {
  const ratio = innerWidth / innerHeight,
    h = Math.max(500, 680 / ratio, (390 * innerHeight) / Math.max(180, innerHeight - 160)) / 2
  Object.assign(camera, { left: -h * ratio, right: h * ratio, top: h, bottom: -h })
  camera.updateProjectionMatrix()
  rendu.setSize(innerWidth, innerHeight)
  dessiner()
}
window.addEventListener('resize', redimensionner)
const plateau = new T.Group()
scene.add(plateau)
const densite = document.querySelector('input')!
let vue: Vue = 'Village',
  graine = 42
function composer() {
  plateau.traverse((a) => {
    if (a instanceof T.Mesh) {
      a.geometry.dispose()
      a.material.dispose()
    }
  })
  plateau.clear()
  const catalogue = vue === 'Catalogue',
    alpin = vue === 'Alpages'
  densite.disabled = catalogue
  for (const b of document.querySelectorAll('nav button'))
    b.setAttribute('aria-pressed', String(b.textContent === vue))
  const lots = plan(vue, graine, +densite.value)
  const { bloc, cyl, groupe, pose } = atelier()
  bloc(0, -8, 0, 580, 13, 374, 0xd39861, 3)
  bloc(0, -2, 0, 578, 4, 372, catalogue ? 0xe9d9b7 : alpin ? 0xaac796 : 0xbad788, 2)
  for (const lot of lots) {
    const { x, z, p } = lot
    const maison = batiment(lot)
    maison.position.set(x, 0, z)
    plateau.add(maison)
    if (catalogue) continue
    const rue = z < -70 ? -72 : z < 50 ? 34 : 153
    const debut = z + p / 2
    bloc(x, 0.18, (debut + rue) / 2, 11, 0.4, rue - debut, 0xf2d6a5)
  }
  if (!catalogue) {
    for (const rue of [-72, 34, 153]) {
      bloc(0, 0.35, rue, 544, 0.6, 21, 0xe9d3ad)
      bloc(0, 0.72, rue, 544, 0.4, 16, alpin ? 0xc1a586 : 0x858d94)
      if (!alpin) for (let i = -250; i <= 250; i += 20) bloc(i, 1, rue, 8, 0.2, 1, 0xffefd0)
    }
    for (const s of [-1, 1]) bloc(s * 266, 0.74, 40, 16, 0.4, 241, alpin ? 0xc1a586 : 0x858d94)
    // Conserver un dégagement devant le train et entre les parcelles.
    for (let i = 0; i < 4; i++)
      for (const z of [-142, -28, 118]) {
        const x = (i - 1.5) * 105
        if (z > 0 && Math.abs(x) < 100) continue
        const marge = Math.min(
          14,
          ...lots.filter((a) => Math.abs(a.z - z) < 48).map((a) => Math.abs(a.x - x) - a.l / 2 - 5),
        )
        if (marge < 7) continue
        const taille = Math.min(marge, 8 + Math.abs((i * 7 + z + graine) % 7))
        cyl(x, 8, z, 2, 16, 0x855533, 'y')
        if (alpin)
          for (let j = 0; j < 3; j++)
            cyl(x, 16 + j * 9, z, 0, 21, 0x347457 + j * 0x081004, 'y', taille - j * 2)
        else
          pose(
            new T.IcosahedronGeometry(taille, 1).scale(1, 1.27, 1),
            x,
            20,
            z,
            i % 2 ? 0x79a752 : 0x91b54f,
          )
        for (const s of [-1, 1])
          pose(new T.IcosahedronGeometry(4, 1), x + s * 5, 3, z + 4, 0x699451)
      }
    bloc(0, 3, 95, 286, 6, 21, 0xeeb370, 1)
    for (const s of [-1, 1]) bloc(0, 6, 95 + s * 6, 285, 0.3, 2.5, 0xb67e48)
    for (const [i, obj] of [locomotive(), wagon(), wagon()].entries()) {
      obj.scale.setScalar(1 / referenceDecor)
      obj.position.set(40 - i * 42, 6, 95)
      plateau.add(obj)
    }
  }
  plateau.add(groupe())
  plateau.traverse((a) => {
    if (a instanceof T.Mesh) {
      a.castShadow = true
      a.receiveShadow = true
    }
  })
  dessiner()
}
for (const v of ['Village', 'Ville', 'Alpages', 'Catalogue'] as const) {
  const b = document.createElement('button')
  if (location.hash === `#${v}`) vue = v
  b.textContent = v
  b.onclick = () => {
    vue = v
    history.replaceState(null, '', `#${v}`)
    composer()
  }
  document.querySelector('nav')!.append(b)
}
densite.onchange = composer
document.querySelector<HTMLButtonElement>('#nouveau')!.onclick = () => {
  graine++
  composer()
}
document.querySelector<HTMLButtonElement>('#reset')!.onclick = cadrer
cadrer()
composer()
