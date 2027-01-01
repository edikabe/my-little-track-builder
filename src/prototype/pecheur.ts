import { CylinderGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { surface } from './berges-3d.ts'
import type { CoursEau } from './cours-eau.ts'
import { atelier } from './jouets.ts'
import { poisson } from './poisson.ts'

// Le bord du ponton est en +Z, le pêcheur regarde son bouchon.
export function pecheur() {
  const { bloc, pose, cyl, groupe } = atelier()
  const marine = 0x17406c, cire = 0xffae18, peau = 0xe8995c, rouge = 0xe54739
  const paille = 0xffd271, creme = 0xfff8d7, brun = 0x723931
  function boule(x: number, y: number, z: number, r: number, couleur: number) {
    pose(new SphereGeometry(r, 12, 8), x, y, z, couleur)
  }
  for (let i = 0; i < 6; i++)
    bloc(0, 1.25, 2.7 - 2 * i, 17, 1.25, 1.92, i % 2 ? 0xc07740 : 0xe39950, 0.18)
  for (const s of [-1, 1]) {
    cyl(s * 7.3, -2.35, 2.9, 1.05, 9.9, brun, 'y')
    cyl(s * 7.3, 2.65, 2.9, 0.83, 0.22, paille, 'y')
    bloc(s * 1.55, 5.1, 1.4, 2.9, 3.2, 5.4, marine, 1)
    bloc(s * 1.55, 3.3, 4.65, 2.8, 6, 2.9, marine, 1)
    bloc(s * 1.55, 0.55, 5.25, 3, 2.35, 4.5, rouge, 0.85)
  }
  bloc(0, 2.85, 0, 7, 2.1, 5.2, brun)
  bloc(0, 8.6, 0, 6.8, 7.4, 5.7, cire, 1.8)
  bloc(0, 6.7, 0, 7, 1.35, 5.9, creme, 0.5)
  for (const s of [-1, 1]) {
    bloc(s * 3.45, 9.3, 0, 2.8, 5, 3, cire, 1)
    bloc(s * 3.45, 8, 1.6, 2.8, 3, 4, cire, 1)
    boule(s * 3.45, 8, 3.85, 1.45, peau)
  }
  // Petit seau émaillé et son anse.
  cyl(-6.05, 3.85, -2, 2.25, 4, 0x14a6aa, 'y', 1.65)
  cyl(-6.05, 5.9, -2, 2.35, 0.5, creme, 'y')
  cyl(-6.05, 6.17, -2, 1.98, 0.1, marine, 'y')
  pose(new TorusGeometry(2.15, 0.22, 5, 12, Math.PI), -6.05, 5.6, -2, marine)
  const objet = groupe()
  objet.name = 'pêcheur'

  boule(0, 14.8, 0, 3.9, peau)
  boule(0, 15, -0.85, 3.8, brun)
  for (const s of [-1, 1]) {
    boule(s * 3.55, 14.3, 0.45, 0.86, peau)
    boule(s * 1.55, 14.9, 3.53, 0.53, 0x28223a)
    boule(s * 1.55 + 0.1, 15.08, 3.95, 0.16, creme)
    boule(s * 2.5, 14.1, 2.8, 0.43, rouge)
  }
  pose(new TorusGeometry(0.94, 0.19, 5, 12, 2.2).rotateZ(Math.PI + 0.47), 0, 14.5, 3.7, brun)
  cyl(0, 17.98, 0, 5.55, 0.78, paille, 'y', 6.15)
  cyl(0, 19.55, 0, 3.6, 3.3, paille, 'y', 4.4)
  cyl(0, 18.93, 0, 4.32, 1.27, rouge, 'y', 4.52)
  const tete = groupe(0, 14)

  // Canne articulée dans la main. Le fil reste vertical, de la pointe au
  // flotteur, même quand une touche fait plier la canne.
  const bras = new Group()
  bras.position.set(3.45, 8, 3.85)
  const longueur = 17
  cyl(0, 0.3, 0, 0.72, 5, brun, 'y')
  cyl(0, 9.5, 0, 0.23, 15, paille, 'y', 0.55)
  for (const y of [2.4, 9, 16.7]) cyl(0, y, 0, 0.56, 0.86, rouge, 'y')
  cyl(0, 2, 1.2, 1.15, 1.6, marine, 'x')
  bras.add(groupe())
  pose(new CylinderGeometry(0.13, 0.13, 1, 5), 0, 0.5, 0, 0x42546c)
  const fil = groupe()
  boule(0, 0.52, 0, 1.32, rouge)
  cyl(0, 0.5, 0, 1.36, 0.62, creme, 'y')
  cyl(0, 2.1, 0, 0.27, 1.55, rouge, 'y')
  const bouchon = groupe()
  bouchon.name = 'bouchon'
  pose(new TorusGeometry(3, 0.18, 5, 24).rotateX(Math.PI / 2), 0, 0, 0, 0xdcffff)
  const onde = groupe()
  const saut = poisson()
  objet.add(tete, bras, fil, bouchon, onde, saut.poisson, saut.gerbe)
  objet.traverse((o) => {
    if (o instanceof Mesh) o.receiveShadow = o.castShadow = true
  })

  function placer(eau: CoursEau) {
    const { normale, peche, coupes } = eau
    const p = coupes[peche]
    objet.visible = !!p
    if (!p) return
    const d = p.rayon - 5
    objet.position.set(p.x - normale.x * d, 0, p.z - normale.z * d)
    objet.rotation.y = Math.atan2(normale.x, normale.z)
    saut.placer(eau)
  }

  function animer(t: number) {
    if (!objet.visible) return
    const phase = t * 0.94 % (2 * Math.PI)
    const touche = Math.max(0, Math.sin(phase)) ** 14
    const regard = saut.animer((phase - Math.PI / 2) / 0.94)
    const bob = 0.22 * Math.sin(3 * t) + touche * Math.sin(12 * t)
    tete.rotation.x = -0.07 + 0.09 * Math.sin(1.7 * t) + 0.17 * touche
    tete.rotation.y = 0.19 + 0.22 * Math.sin(t * 0.7) - 0.68 * regard
    const a = bras.rotation.x = 0.97 + 0.025 * Math.sin(2.4 * t) - 0.17 * touche
    const z = bras.position.z + longueur * Math.sin(a)
    bouchon.position.set(bras.position.x, surface + bob, z)
    fil.position.copy(bouchon.position)
    fil.scale.y = bras.position.y + longueur * Math.cos(a) - fil.position.y
    onde.position.set(bras.position.x, surface + 0.15, z)
    onde.scale.setScalar(1 + 0.23 * Math.sin(t * 3) + touche * 0.5)
  }
  return { objet, placer, animer }
}
