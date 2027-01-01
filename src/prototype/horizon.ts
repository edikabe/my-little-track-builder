import * as THREE from 'three'
import type { Meteo } from './eclairage.ts'

// Panorama sur une sphère centrée sur les yeux : les nuages tournent avec le
// paysage, sans défiler au passage du train. Le tapis se fond dans l'horizon.
export function horizon(scene: THREE.Scene) {
  const ciel = document.createElement('canvas')
  ciel.width = 2048
  ciel.height = 1024
  const ctx = ciel.getContext('2d')!
  const texture = new THREE.CanvasTexture(ciel)
  texture.colorSpace = THREE.SRGBColorSpace
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2800, 64, 32),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, fog: false, depthWrite: false }),
  )
  dome.renderOrder = -1
  scene.add(dome)
  const brume = new THREE.Fog(0xffffff, 350, 1250)

  function peindre(meteo: Meteo, nuit: boolean) {
    const clair = meteo === 'clair'
    const fond = nuit ? '#464c80' : clair ? '#fff7dd' : '#e5f1fc'
    brume.color.set(fond)
    const bleu = ctx.createLinearGradient(0, 180, 0, 510)
    bleu.addColorStop(0, nuit ? '#0c1036' : clair ? '#51b7f4' : '#859db8')
    bleu.addColorStop(0.7, nuit ? '#252955' : clair ? '#9fe5ff' : '#bfcee1')
    bleu.addColorStop(1, fond)
    ctx.fillStyle = bleu
    ctx.fillRect(0, 0, ciel.width, ciel.height)
    ctx.fillStyle = nuit ? '#ffeac0' : '#fff6b8'
    if (clair) {
      ctx.beginPath()
      ctx.arc(690, 414, 24, 0, Math.PI * 2)
      ctx.fill()
      if (nuit) {
        for (let i = 0; i < 160; i++) ctx.fillRect((i * 199) % 2048, 226 + (i * 73) % 230, 1 + i % 2, 1 + i % 2)
      }
    }
    ctx.fillStyle = nuit ? '#c1cfff20' : '#ffffffab'
    for (let i = 0; i < (clair ? 10 : 18); i++) {
      const x = 86 + (i * 349) % 1870, y = 328 + (i * 83) % 145
      const r = 9 + (i * 7) % 13
      ctx.beginPath()
      ctx.arc(x - r * 1.6, y, r, Math.PI, 2 * Math.PI)
      ctx.arc(x, y, r * 1.8, Math.PI, 2 * Math.PI)
      ctx.arc(x + r * 1.8, y, r * 1.2, Math.PI, 2 * Math.PI)
      ctx.fill()
    }
    texture.needsUpdate = true
  }
  function montrer(position?: THREE.Vector3) {
    dome.visible = !!position
    if (position) dome.position.copy(position)
    scene.fog = position ? brume : null
  }
  return { peindre, montrer }
}
