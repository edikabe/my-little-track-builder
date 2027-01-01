import { enneigement } from './neige.ts'
import {
  BufferGeometry, DoubleSide, Group, InstancedMesh, Mesh, MeshLambertMaterial,
  Object3D, Sphere, SphereGeometry, type Frustum,
} from 'three'
import { longueurMax, nombreMax } from './affluents.ts'
import { berges, surface } from './berges-3d.ts'
import { cascade } from './cascade.ts'
import type { Sol } from './chemins.ts'
import { ecluse } from './ecluse.ts'
import { heron } from './heron.ts'
import { amarrage, coupesMax, largeurRive, type Lit, type AnimationRive, type CoursEau, type Site } from './cours-eau.ts'
import { serie } from './instances.ts'
import { moulin } from './moulin.ts'
import { pecheur } from './pecheur.ts'
import { motifs, passerelle, peniche } from './rives-3d.ts'
import { tailleTapis } from './tranchees-3d.ts'

type Motif = keyof ReturnType<typeof motifs>
type Position = Sol & { y: number; angle: number; taille: number }

// Petits filets clairs, plus courts et plus vifs dans le torrent. Le courant
// suit la pente locale de chaque méandre sans minuterie ni texture distante.
function reflets(scene: Group) {
  const mesh = new InstancedMesh(new SphereGeometry(1, 8, 4), new MeshLambertMaterial({ color: 0xcaffff }), 2 * (coupesMax + nombreMax * longueurMax))
  mesh.name = 'reflets'
  scene.add(mesh)
  const pose = new Object3D()
  let rides: Position[] = [], vitesse = 1
  function filets({ coupes, normale }: Lit, rapide: boolean) {
    for (let i = 1; i < coupes.length - 1; i++) {
      const p = coupes[i], a = coupes[i - 1], b = coupes[i + 1]
      const angle = Math.atan2(a.z - b.z, b.x - a.x)
      const d = 0.68 * (p.rayon - largeurRive) * Math.sin(i * 5.2)
      const taille = Math.min((p.rayon - largeurRive) / 2, (rapide ? 2 : 3.2) + 1.8 * Math.cos(i * 2.8))
      for (let j = 0; j < (rapide || i % 4 === 1 ? 2 : 1); j++) {
        const r = j ? d * -0.75 : d
        rides.push({ x: p.x + normale.x * r, z: p.z + normale.z * r, y: surface + 0.1, angle, taille })
      }
    }
  }
  function placer(eau: CoursEau) {
    rides = []
    const rapide = eau.univers === 'montagne'
    vitesse = rapide ? 2.8 : eau.univers === 'ville' ? 0.6 : 1
    filets(eau, rapide)
    for (const bras of eau.affluents) filets(bras, rapide)
    mesh.count = rides.length
    mesh.boundingSphere = null
  }
  function animer(t: number) {
    for (let i = 0; i < rides.length; i++) {
      const p = rides[i]
      const a = i * 32.4 + t * vitesse
      const d = 2 * Math.sin(a)
      pose.position.set(p.x + d * Math.cos(p.angle), p.y, p.z - d * Math.sin(p.angle))
      pose.rotation.y = p.angle
      pose.scale.set(p.taille * (1 + 0.55 * Math.cos(a)), 0.13, 0.58)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    if (!mesh.boundingSphere) {
      mesh.computeBoundingSphere()
      mesh.boundingSphere!.radius += 10
    }
  }
  return { placer, animer }
}

export function coursEau3D(scene: Group) {
  const groupe = new Group()
  scene.add(groupe)
  const lit = new Mesh(new BufferGeometry(), new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }))
  lit.name = 'lit du cours d’eau'
  lit.receiveShadow = true
  const pecheur3D = pecheur()
  const verre = new MeshLambertMaterial({ vertexColors: true, emissive: 0xffae38, emissiveIntensity: 0 })
  const ponts = [passerelle(false, verre), passerelle(true, verre)]
  const bateau = peniche(verre)
  groupe.add(lit, pecheur3D.objet, bateau, ...ponts.map((p) => p.pont))
  type Genre = Site['genre'] | AnimationRive['genre']
  const modelesRive = {
    moulin: () => moulin(verre), cascade, héron: heron, écluse: () => ecluse(verre),
  }
  const sites: Partial<Record<Genre, ReturnType<typeof moulin>>> = {}
  const animations: ((t: number) => void)[] = []
  const courant = reflets(groupe)
  const modeles = motifs()
  const enneiger = enneigement(modeles.roseaux, modeles.nenuphars, modeles.galets)
  const series = (Object.keys(modeles) as Motif[]).map((nom) => ({ nom, afficher: serie(groupe, modeles[nom]) }))
  // De petites zones plutôt qu’une sphère englobant toute la vallée :
  // à fort zoom, un quartier sec doit pouvoir se mettre en veille.
  const zones: Sphere[] = []
  groupe.visible = false
  function placer(eau?: CoursEau): Sol[][] {
    zones.length = 0
    animations.length = 0
    for (const modele of Object.values(sites)) modele.objet.visible = false
    groupe.visible = false
    if (!eau) return []
    const lits = [eau, ...eau.affluents]
    if (lits.some(lit => lit.coupes.some((p) =>
      (Math.max(Math.abs(p.x), Math.abs(p.z)) + p.rayon) * scene.scale.x >= tailleTapis / 2))) return []
    groupe.visible = true
    const { geo, trou } = berges(eau)
    lit.geometry.dispose()
    lit.geometry = geo
    const { coupes, normale, peche, univers } = eau
    for (const { coupes } of lits) for (let i = 0; i < coupes.length; i += 4) {
      const zone = new Sphere()
      zone.center.set(coupes[i].x, 0, coupes[i].z)
      zone.radius = coupes[i].rayon + 42
      zones.push(zone)
    }
    const angle = Math.atan2(normale.x, normale.z)
    const ville = univers === 'ville'
    pecheur3D.placer(eau)
    const site = eau.site
    const ajout = eau.animation
    for (const site of [eau.site, ajout]) {
      if (!site) continue
      const limite = site.genre === 'écluse' ? 61 : site.rayon
      if ((Math.max(Math.abs(site.x), Math.abs(site.z)) + limite) * scene.scale.x >= tailleTapis / 2) continue
      const { genre, x, z, angle } = site
      if (!sites[genre]) {
        const modele = sites[genre] = modelesRive[genre]()
        modele.objet.traverse((o) => {
          if (o instanceof Mesh && !(o instanceof InstancedMesh)) o.castShadow = o.receiveShadow = true
        })
        groupe.add(modele.objet)
      }
      const { objet, animer } = sites[genre]
      objet.visible = true
      objet.position.set(x, genre === 'héron' ? 0.63 : 0, z)
      objet.rotation.y = angle
      animations.push(animer)
      const zone = new Sphere()
      zone.center.set(x, 30, z)
      zone.radius = Math.hypot(limite, 42)
      zones.push(zone)
    }
    const p = coupes[eau.passerelle]
    for (const [i, { pont }] of ponts.entries()) {
      pont.visible = !!p && i === Number(ville)
      if (!pont.visible) continue
      pont.position.set(p.x, 0, p.z)
      pont.rotation.y = angle - Math.PI / 2
      pont.scale.x = (p.rayon + 3) / 28
    }

    // Une péniche à quai uniquement sur un bief dégagé, sans empiéter
    // sur le ponton ni devoir passer sous un tablier bas.
    const amarre = amarrage(eau)
    bateau.visible = amarre >= 0
    if (bateau.visible) {
      const q = coupes[amarre], d = q.rayon - 15
      bateau.position.set(q.x + normale.x * d, surface, q.z + normale.z * d)
      bateau.rotation.y = angle
    }
    const motifs: Record<Motif, Position[]> = { roseaux: [], galets: [], mousse: [], nenuphars: [], borne: [], bouee: [] }
    for (let i = 1; i < coupes.length - 1; i++) {
      const q = coupes[i]
      if (!q.degage || Math.abs(i - eau.passerelle) < 3 || Math.abs(i - peche) < 3) continue
      if (site && Math.hypot(q.x - site.x, q.z - site.z) < site.rayon + q.rayon + 5) continue
      if (ajout && Math.abs(i - ajout.indice) <= 3) continue
      const cote = i % 2 ? 1 : -1
      if (eau.affluents.some(a => a.cote === cote && Math.abs(i - a.indice) <= 2)) continue
      function poser(nom: Motif, recul: number, y: number, taille = 1) {
        const d = cote * (q.rayon - recul)
        motifs[nom].push({ x: q.x + d * normale.x, z: q.z + d * normale.z, angle, taille, y })
      }
      if (ville) {
        if (i % 3 === 0) poser('borne', 3.5, 0)
        if (i % 10 === 2) poser('bouee', 6.6, 0)
      } else if (univers === 'montagne') {
        if (i % 3 !== 2) {
          const recul = i % 5 === 0 ? 13 : 6
          poser('galets', recul, surface + 1.5, 0.85 + 0.28 * Math.sin(i))
          poser('mousse', recul + 4, surface + 0.2, 0.85)
        }
      } else {
        if (i % 5 === 2) poser('roseaux', 4.5, -2.35)
        if (i % 7 === 0) poser('galets', 6, surface + 1.2, 0.85)
        if (i % 9 === 4) poser('nenuphars', 12, surface)
      }
    }
    for (const bras of eau.affluents) {
      const { x, z } = bras.normale
      for (let i = 3; i < bras.coupes.length - 1; i += 5) {
        const p = bras.coupes[i], roche = univers === 'montagne' || i % 2 === 0
        const d = (i % 2 ? 1 : -1) * (p.rayon - (roche ? 6 : 4.5))
        motifs[roche ? 'galets' : 'roseaux'].push({
          x: p.x + d * x, z: p.z + d * z, y: roche ? surface + 1 : -2.35, angle: Math.atan2(x, z), taille: 0.7,
        })
      }
    }
    for (const { nom, afficher } of series) afficher(motifs[nom])
    courant.placer(eau)
    instant(0)
    return [trou]
  }
  function instant(t: number) {
    if (!groupe.visible) return
    pecheur3D.animer(t)
    for (const animer of animations) animer(t)
    courant.animer(t)
    bateau.position.y = surface + 0.23 * Math.sin(t * 1.6)
    bateau.rotation.x = 0.034 * Math.sin(t * 1.1)
  }
  function animer(t: number, champ: Frustum) {
    for (const zone of zones) if (champ.intersectsSphere(zone)) {
      instant(t)
      return true
    }
    return false
  }
  function eclairer(nuit: boolean, hiver = false) {
    enneiger(hiver)
    verre.emissiveIntensity = nuit ? 1 : 0
    for (const { lueurs } of ponts) lueurs.visible = nuit
  }
  return { placer, animer, reposer: () => instant(0), eclairer }
}
