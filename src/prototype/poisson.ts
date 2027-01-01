import { SphereGeometry, TorusGeometry } from 'three'
import { surface } from './berges-3d.ts'
import { pasCoupe, type CoursEau } from './cours-eau.ts'
import { atelier } from './jouets.ts'

// Le petit poisson s’échappe vers la gauche du ponton. Il n’est jamais
// attaché au fil. Au repos, rien ne dépasse de la surface.
export function poisson() {
  const { pose, groupe } = atelier()
  const abricot = 0xff9222, corail = 0xf34825, creme = 0xffec9c
  function ovale(x: number, y: number, z: number, l: number, h: number, p: number, couleur: number, angle = 0) {
    pose(new SphereGeometry(1, 12, 8).scale(l, h, p).rotateZ(angle), x, y, z, couleur)
  }
  ovale(0, 0, 0, 3.35, 2.15, 1.55, abricot)
  ovale(-0.4, -0.85, 0, 2.75, 1.45, 1.45, creme)
  ovale(0.35, 1.85, 0, 1.25, 0.9, 0.48, corail, -0.25)
  ovale(-3, -0.45, 0, 0.55, 0.47, 0.75, corail)
  for (const s of [-1, 1]) {
    ovale(3.55, s, 0, 1.9, 0.88, 0.53, corail, s * 0.57)
    ovale(0.82, -0.46, s * 1.43, 1.23, 0.61, 0.58, corail, -0.38)
    ovale(-1.85, 0.38, s * 1.24, 0.72, 0.77, 0.44, 0xffffff)
    ovale(-1.98, 0.44, s * 1.57, 0.44, 0.48, 0.29, 0x253548)
  }
  const poisson = groupe()
  poisson.name = 'poisson'
  pose(new TorusGeometry(3, 0.21, 5, 24).rotateX(Math.PI / 2), 0, 0, 0, 0xd0ffff)
  const gerbe = groupe()
  for (let i = 0; i < 7; i++) {
    const a = i * 2 * Math.PI / 7
    ovale(2.9 * Math.cos(a), 0.2 * Math.sin(2 * a), 2.9 * Math.sin(a), 0.41, i % 2 ? 0.61 : 0.94, 0.41, 0xceffff)
  }
  const gouttes = groupe()
  gerbe.add(gouttes)
  gerbe.name = 'éclaboussure'

  let depart = 0, arrivee = 0
  function placer({ coupes, peche, normale }: CoursEau) {
    const p = coupes[peche], q = coupes[peche - 1]
    // Démarrer près du bouchon et retomber au milieu du lit, même en
    // plein virage. Les abscisses sont dans le repère du ponton.
    const milieu = p.rayon - 5
    depart = Math.min(milieu, 17)
    arrivee = milieu + (q.x - p.x) * normale.x + (q.z - p.z) * normale.z
    gerbe.position.set(-pasCoupe, surface + 0.23, arrivee)
  }

  function animer(depuisTouche: number) {
    const u = (depuisTouche + 0.4) / 1.22
    const v = (depuisTouche - 0.68) / 0.76
    poisson.visible = u > 0 && u < 1
    gerbe.visible = v > 0 && v < 1
    if (poisson.visible) {
      poisson.position.set(-pasCoupe * u, surface - 5 + 52 * u * (1 - u), depart + u * (arrivee - depart))
      poisson.rotation.set(0, Math.atan2(arrivee - depart, pasCoupe), Math.atan(4.5 * (2 * u - 1)), 'YXZ')
    }
    if (gerbe.visible) {
      gerbe.scale.setScalar(0.35 + v)
      gouttes.position.y = 14 * v * (1 - v)
      gouttes.scale.setScalar(Math.sin(Math.PI * v))
      gerbe.position.y = surface + 0.25 - 0.64 * v ** 5
    }
    // Le pêcheur suit le poisson du regard jusqu’à la fin du remous.
    return u > 0 && v < 1 ? Math.sin(Math.PI * (depuisTouche + 0.4) / 1.84) : 0
  }
  return { poisson, gerbe, placer, animer }
}
