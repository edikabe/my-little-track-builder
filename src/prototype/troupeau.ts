import { bovin } from './bovin.ts'
import type { Climat } from './climat.ts'
import { Group, MathUtils, Mesh, Sphere, Vector3, type Frustum } from 'three'
import { cochon, lapin, loup, mouton, renard, sanglier } from './animaux.ts'
import { vache } from './jouets.ts'
import type { Espece, Pre } from './pres.ts'
import { attention, type Convoi } from './reactions.ts'

const periodes: Record<Espece, number> = {
  vache: 13, veau: 9, mouton: 11, cochon: 8, lapin: 6, renard: 7, sanglier: 10, loup: 12,
}

// Le pré reste fixe : sa marge couvre toute la promenade, pas seulement la pose courante.
// Tourner le pré déplace l’animal suivant un petit arc, le museau tangent au chemin.
function paturer(modele: Pick<ReturnType<typeof vache>, 'corps' | 'tete' | 'queue' | 'patte'>, place: Pre) {
  const { x, z, espece, taille, rayon, angle: cap, phase } = place
  const sens = cap < Math.PI ? 1 : -1
  const periode = periodes[espece] + 2 * phase
  const pre = new Group()
  pre.name = espece
  pre.position.set(x, 0, z)
  pre.scale.setScalar(taille)
  const corps = modele.corps.clone(),
    tete = modele.tete.clone(),
    queue = modele.queue.clone()
  pre.add(corps)
  corps.position.z = sens * 19
  // Cornes comprises, 16,5 unités du décor contre 22 pour un adulte debout.
  corps.scale.setScalar(0.5)
  corps.add(tete, queue)
  queue.name = `queue de ${espece}`
  tete.name = `tête de ${espece}`
  tete.rotation.order = 'YXZ'
  const pattes: { patte: Group; diagonale: number }[] = []
  for (const x of [-11, 5]) {
    for (const cote of [-1, 1]) {
      const patte = modele.patte.clone()
      patte.position.set(x, 12, cote * 4.6)
      corps.add(patte)
      pattes.push({ patte, diagonale: Math.sign(x) * cote })
    }
  }

  pre.traverse((o) => {
    if (o instanceof Mesh) o.receiveShadow = o.castShadow = true
  })
  const canide = espece === 'loup' || espece === 'renard'
  const observer = attention(200, 0.04 + phase * 0.22)
  const position = new Vector3()
  let instantCourant = 0
  function animer(secondes: number, convoi?: Convoi) {
    instantCourant = secondes
    const t = secondes / periode + phase
    const cycle = Math.floor(t),
      instant = t - cycle
    // Des pattes deux fois plus courtes : six foulées pour parcourir le même arc.
    const pas = MathUtils.smoothstep(instant, 0, 0.3)
    const marche = Math.sin(Math.PI * pas)
    const foulee = 12 * Math.PI * pas
    pre.rotation.y = cap + sens * (cycle + pas) * 1.2
    // Le lapin traverse l’arc en trois bonds ; le mouton trottine.
    if (espece === 'lapin') corps.position.y = 4.5 * Math.abs(Math.sin(3 * Math.PI * pas))
    if (espece === 'mouton') corps.position.y = 0.65 * marche * Math.abs(Math.sin(foulee))
    for (const { patte, diagonale } of pattes) {
      patte.rotation.z = diagonale * 0.21 * Math.sin(foulee)
      patte.position.y = 12 + marche * Math.max(0, diagonale * Math.cos(foulee)) * 1.5
    }
    const broute = MathUtils.smoothstep(instant, 0.33, 0.46) - MathUtils.smoothstep(instant, 0.75, 0.88)
    const rythme = t * Math.PI * 2
    // Le museau regarde vers +X. Partir du cou en mouvement, pas du centre du pré.
    if (convoi) tete.getWorldPosition(position)
    const { intensite, cote, temps } = observer(secondes, position, pre.rotation.y + Math.PI / 2, convoi)
    const repos = -broute * (1 + 0.04 * Math.sin(rythme * 11)) + (1 - broute) * 0.07 * Math.sin(rythme * 3)
    tete.rotation.z = MathUtils.lerp(repos, 0.26 + 0.045 * Math.sin(temps * 6), intensite)
    // Le loup pointe le museau en l’air, le renard flaire les alentours.
    if (espece === 'loup') tete.rotation.z += (1 - intensite) * 0.78 * Math.max(0, Math.cos(rythme)) ** 6
    if (canide) queue.rotation.y = Math.sin(rythme * 3) * (espece === 'renard' ? 0.42 : 0.21)
    const fouille = espece === 'sanglier' ? broute * 0.46 * Math.sin(rythme * 6) :
      espece === 'cochon' ? broute * 0.34 * Math.sin(rythme * 8) : 0
    tete.rotation.y = MathUtils.lerp(0.28 * Math.sin(rythme * 2) + fouille, 1.05 * cote, intensite)
    tete.rotation.x = -0.15 * cote * intensite
    if (espece === 'renard') tete.rotation.x += (1 - intensite) * 0.31 * Math.sin(rythme * 2)
    queue.rotation.x = (canide ? 0.1 : 0.57) * Math.sin(rythme * 5) * (0.65 + 0.35 * Math.cos(rythme * 2))
  }
  function reposer() {
    observer.oublier()
    animer(instantCourant)
    // Même si le mode Éco est activé en plein bond, garder les pattes au sol.
    corps.position.y = 0
  }
  reposer()
  return { pre, rayon, taille, animer, reposer }
}

// Une seule géométrie par robe. Les articulations et le regard sont propres
// à chaque animal, conservés quand une autre parcelle apparaît ou disparaît.
export function troupeau() {
  const groupe = new Group()
  const construire = { vache, brune: () => vache(0xaa4e27), mouton, cochon, lapin, loup, renard, sanglier }
  type Modele = ReturnType<(typeof construire)[keyof typeof construire]>
  const modeles = new Map<string, Modele>()
  const animaux = new Map<string, ReturnType<typeof paturer> | ReturnType<typeof bovin>>()
  function placer(pres: Pre[], decors: { x: number; z: number; modele: string }[] = []) {
    const petits = new Map(pres.flatMap((p) => p.mere ? [[p.mere, p] as const] : []))
    const presents = new Set<string>()
    for (const p of pres) {
      const espece = p.espece === 'veau' ? 'vache' : p.espece
      const robe = espece === 'vache' && (p.mere ?? p).phase > 2 / 3 ? 'brune' : espece
      const id = `${p.x}:${p.z}:${p.espece}:${robe}:${p.angle}:${p.phase}`
      presents.add(id)
      let animal = animaux.get(id)
      if (!animal) {
        if (!modeles.has(robe)) modeles.set(robe, construire[robe]())
        const modele = modeles.get(robe)!
        animal = 'yeux' in modele ? bovin(modele, p) : paturer(modele, p)
        animaux.set(id, animal)
        groupe.add(animal.pre)
      }
      if ('abriter' in animal) animal.abriter(decors, p.mere ?? petits.get(p))
    }
    for (const [id, animal] of animaux) {
      if (presents.has(id)) continue
      groupe.remove(animal.pre)
      animaux.delete(id)
    }
  }
  const zone = new Sphere()
  function animer(secondes: number, champ: Frustum, convoi?: Convoi, conditions?: Climat) {
    let actif = false
    for (const animal of animaux.values()) {
      zone.center.copy(animal.pre.position).y = 9 * animal.taille
      zone.radius = animal.rayon
      if (!champ.intersectsSphere(zone)) continue
      animal.animer(secondes, convoi, conditions)
      actif = true
    }
    return actif
  }
  function reposer() {
    for (const animal of animaux.values()) animal.reposer()
  }
  return { groupe, placer, animer, reposer }
}
