import { Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, type BufferGeometry } from 'three'
import { fabrique } from './atelier-rive.ts'
import { grenouilles } from './grenouilles.ts'

export function formeEtang() {
  const s = new Shape()
  s.moveTo(-58, -5)
    .bezierCurveTo(-55, 39, -15, 22, 4, 36)
    .bezierCurveTo(41, 58, 76, 15, 52, -17)
    .bezierCurveTo(24, -46, -6, -22, -18, -29)
    .bezierCurveTo(-39, -38, -61, -19, -58, -5)
  return new ShapeGeometry(s, 32).rotateX(-Math.PI / 2)
}

function libellule(parent: Group, i: number) {
  const { oeuf, groupe } = fabrique()
  const couleur = i ? 0xfa5940 : 0x006cac
  for (let k = 0; k < 6; k++) oeuf(0, 0, -k * 0.96, 0.61 - 0.05 * k, 0.59 - 0.05 * k, 0.83, k % 2 ? couleur : 0x214662)
  oeuf(0, 0, 0.59, 1.1, 0.93, 1.54, couleur)
  for (const s of [-1, 1]) {
    oeuf(s * 0.71, 0.18, 2.22, 0.84, 0.83, 0.83, i ? 0xffb335 : 0x38f5df)
    oeuf(s * 0.77, 0.36, 2.76, 0.46, 0.54, 0.49, 0x172b42)
  }
  const corps = groupe()
  corps.name = 'libellule'
  const ailes = [-1, 1].map((s) => {
    for (const k of [-1, 1]) {
      oeuf(s * 3.53, 0.39, k * 1.44 - 0.48, 3.66, 0.19, 1.02, 0xc3f6ff, 0, -s * k * 0.33)
      oeuf(s * 4.29, 0.52, k * 1.75 - 0.48, 2.25, 0.12, 0.43, 0xfaffff, 0, -s * k * 0.33)
    }
    const aile = groupe(0, 0.37)
    corps.add(aile)
    return aile
  })
  parent.add(corps)
  return (t: number) => {
    const u = t * 0.83 + i * 2.7
    const a = u + 0.71 * Math.sin(u)
    const cote = i ? -1 : 1
    corps.position.set(
      cote * (19 + 13 * Math.cos(a)),
      14.5 + 1.75 * Math.sin(t * 2.8 + i),
      cote * (16.5 + 5 * Math.sin(2 * a)),
    )
    corps.rotation.y = Math.atan2(-cote * 13 * Math.sin(a), cote * 10 * Math.cos(2 * a))
    ailes[0].rotation.z = 0.62 * Math.sin(48 * t + i)
    ailes[1].rotation.z = -ailes[0].rotation.z
  }
}

// Silhouettes très plates entre le fond bleu et un voile d’eau transparent.
// Chaque poisson suit sa propre ellipse et tourne dans le sens de la nage.
function banc(parent: Group) {
  const { oeuf, groupe } = fabrique()
  const nageurs = [0xff8024, 0xffcb43, 0xef5444].map((couleur, i) => {
    oeuf(0, 0, 0, 1.61, 0.62, 3.67, couleur)
    oeuf(0, 0, 0.73, 1.59, 0.66, 0.68, 0xfff2c1)
    for (const s of [-1, 1]) {
      oeuf(s * 0.92, 0.29, 2.01, 0.38, 0.35, 0.42, 0x234052)
      oeuf(s * 1.45, 0, -0.55, 0.67, 0.29, 1.23, couleur, 0, -s * 0.55)
    }
    const corps = groupe()
    corps.name = 'poisson de l’étang'
    for (const s of [-1, 1]) oeuf(s * 0.77, 0, -4.14, 0.75, 0.32, 1.62, couleur, 0, -s * 0.54)
    const queue = groupe()
    corps.add(queue)
    parent.add(corps)
    corps.scale.set(i === 1 ? 0.79 : 1, 0.07, i === 1 ? 0.79 : 1)
    return (t: number) => {
      const a = i === 2 ? t * 0.59 : t * 0.52 + i * Math.PI
      const r = i === 2 ? 12 : 16
      corps.position.set((i === 2 ? 2 : 0) + r * Math.cos(a), 0.64, (i === 2 ? -22 : 18) + 2.8 * Math.sin(a))
      corps.rotation.y = Math.atan2(-r * Math.sin(a), 2.8 * Math.cos(a))
      queue.rotation.y = 0.19 * Math.sin(8 * t + i)
    }
  })
  return (t: number) => {
    for (const nager of nageurs) nager(t)
  }
}

export function vieEtang(geo: BufferGeometry) {
  const groupe = new Group()
  groupe.name = 'vie de l’étang'
  const voile = new Mesh(
    geo,
    new MeshBasicMaterial({ color: 0x56dbe2, transparent: true, opacity: 0.26, depthWrite: false }),
  )
  voile.name = 'surface de l’étang'
  voile.scale.set(0.94, 1, 0.94)
  voile.position.y = 0.73
  groupe.add(voile)
  const sauter = grenouilles(groupe),
    nager = banc(groupe)
  const voler = [libellule(groupe, 0), libellule(groupe, 1)]
  groupe.traverse((o) => {
    if (o instanceof Mesh && o !== voile) o.castShadow = o.receiveShadow = true
  })
  function animer(t: number) {
    sauter(t)
    nager(t)
    for (const vol of voler) vol(t)
  }
  function placer(densite: number, avecRails: boolean) {
    groupe.visible = avecRails && densite >= 25
  }
  function eclairer(nuit: boolean) {
    voile.material.color.setHex(nuit ? 0x234869 : 0x56dbe2)
  }
  animer(0)
  return { groupe, animer, placer, eclairer }
}
