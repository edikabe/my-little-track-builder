import { BoxGeometry, Group, Mesh, SphereGeometry, TorusGeometry } from 'three'
import { atelier } from './jouets.ts'

// Une seule géométrie par partie mobile, partagée entre tous les clones.
export function figurine(bonnet: boolean, tenue = 0) {
  const { bloc, cyl, pose, groupe } = atelier()
  const peau = bonnet ? 0xb86a42 : 0xffb887
  const [veste, chapeau] = (bonnet
    ? [[0x00b6b1, 0xff527b], [0xfe704b, 0xffc329], [0x8963d6, 0x66dbca]]
    : [[0xffb413, 0xf13b30], [0x3683c9, 0x284766], [0x48a66f, 0xf6d598], [0xf79232, 0xc23446], [0xc25288, 0xffda73]])[tenue]
  const bleu = 0x194477, creme = 0xfff3d9, nuit = 0x29233b
  const main = bonnet ? 1 : -1
  function boule(x: number, y: number, z: number, r: number, couleur: number) {
    pose(new SphereGeometry(r, 12, 8), x, y, z, couleur)
  }
  const jambes = new Group()
  for (const s of [-1, 1]) {
    bloc(s * 1.55, 4, 0, 2.6, 6, 3.2, bleu, 1)
    bloc(s * 1.55, 1.1, 0.6, 2.9, 2.2, 4.5, chapeau, 1)
    bloc(s * 1.55, 0.4, 0.6, 3, 0.8, 4.6, creme, 0.4)
    const jambe = groupe(s * 1.55, 6)
    jambe.name = s < 0 ? 'gauche' : 'droite'
    jambes.add(jambe)
  }
  bloc(0, 9.1, 0, 6.7, 7.3, 5, veste, 1.8)
  bloc(0, 8.6, 0, 6.9, 1.15, 5.2, creme, 0.55)
  bloc(0, 12, 0, 6.5, 1.7, 5.3, chapeau, 0.8)
  const corps = groupe(0, 6)
  // Joues rondes et sourire, lisibles aussi depuis la fenêtre du train.
  boule(0, 15.6, 0, 3.9, peau)
  boule(0, 16, -0.75, 3.85, bonnet ? nuit : 0x7d3929)
  for (const s of [-1, 1]) {
    boule(s * 3.6, 15.1, 0.45, 0.85, peau)
    boule(s * 1.48, 15.7, 3.5, 0.54, nuit)
    boule(s * 1.48 + 0.12, 15.9, 3.93, 0.15, creme)
  }
  pose(new TorusGeometry(1.05, 0.2, 5, 10, 2.3).rotateZ(Math.PI + 0.42), 0, 15, 3.68, nuit)
  pose(new SphereGeometry(1, 16, 10).scale(4.35, 3, 4.35), 0, 18, 0, chapeau)
  if (bonnet) {
    pose(new TorusGeometry(3.9, 0.72, 8, 16).rotateX(Math.PI / 2), 0, 17.6, 0, creme)
    boule(0, 21.3, 0, 1.6, 0xffc329)
  } else {
    bloc(0, 17.75, 3.35, 7.2, 0.8, 4.7, chapeau, 0.4)
    boule(0, 21, 0, 0.74, creme)
    boule(0, 18.9, 4.05, 0.9, creme)
  }
  const tete = groupe(0, 15.3)
  tete.name = 'visage'
  tete.rotation.order = 'YXZ'
  const epaule = main * 3.5
  // D’une main, un livre ouvert ou un petit moulin à vent. L’autre est libre.
  bloc(-epaule, 9.2, 0, 2.7, 5, 3, veste, 1)
  bloc(-epaule, 7.8, 1.8, 2.8, 2.8, 4.5, veste, 1)
  boule(-epaule, 8, 4, 1.45, peau)
  if (bonnet) {
    bloc(-5, 11, 4, 0.65, 8.9, 0.65, creme, 0.3, 0.42)
    cyl(-6.8, 15, 4.75, 0.6, 2.1, 0xffc329, 'z')
  } else {
    // Pages en V, dos turquoise et petit signet rouge.
    for (const cote of [-1, 1]) {
      const x = 2.25 + 1.85 * cote
      bloc(x, 9.25, 5.2, 4, 0.55, 5.5, 0x008c9b, 0.22, cote * 0.28)
      bloc(x, 9.83, 5.2, 3.75, 0.8, 5, creme, 0.24, cote * 0.28)
      for (const z of [4, 5.1, 6.2]) bloc(x, 10.25, z, 2.3, 0.14, 0.27, bleu, 0, cote * 0.28)
    }
    bloc(2.2, 9.1, 7.8, 0.72, 0.5, 1.9, chapeau, 0.12)
  }
  const loisir = groupe(-epaule, 11)
  loisir.name = bonnet ? 'moulin' : 'livre'
  if (bonnet) {
    for (const [i, couleur] of [0xff4b55, 0xffc329, 0x15c4be, 0x8651d9].entries()) {
      const pale = new BoxGeometry(1.6, 3.3, 0.5).translate(0.62, 1.55, 0).rotateZ(i * Math.PI / 2)
      pose(pale, 0, 0, 0, couleur)
    }
    boule(0, 0, 0.4, 0.86, creme)
    const ailes = new Group()
    ailes.name = 'ailes'
    ailes.position.set(-6.8 + epaule, 4, 5.5)
    ailes.add(groupe())
    loisir.add(ailes)
  }
  bloc(epaule, 8.7, 0, 2.7, 6.6, 3, veste, 1)
  bloc(epaule, 6.4, 0, 2.8, 1.1, 3.1, creme)
  boule(epaule, 4.6, 0, 1.75, peau)
  boule(epaule + main * 1.4, 5.1, 0.6, 0.85, peau)
  const bras = groupe(epaule, 11)
  bras.name = 'coucou'
  bras.rotation.order = 'YZX'
  for (const piece of [tete, loisir, bras]) piece.position.y -= corps.position.y
  for (const morceau of [jambes, corps, tete, loisir, bras]) morceau.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true
  })
  if (tenue !== 0 && (!bonnet || tenue === 2)) {
    const libre = bras.clone()
    libre.name = 'main libre'
    libre.scale.x = -1
    libre.position.x = -epaule
    return { promeneur: true, jambes, corps, tete, bras, loisir: libre, main, enfant: bonnet }
  }
  return { promeneur: tenue !== 0, jambes, corps, tete, bras, loisir, main, enfant: bonnet }
}
