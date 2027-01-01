import { Group, MathUtils, Mesh, Vector3 } from 'three'
import type { Climat } from './climat.ts'
import type { vache } from './jouets.ts'
import { attention, type Convoi } from './reactions.ts'
import type { Pre } from './pres.ts'

export function bovin(modele: ReturnType<typeof vache>, place: Pre) {
  const { x, z, taille, rayon, espece, phase, angle: cap } = place
  const sens = cap < Math.PI ? 1 : -1
  const periode = (espece === 'veau' ? 9 : 13) + 2 * phase
  const pre = new Group()
  pre.position.set(x, 0, z)
  pre.scale.setScalar(taille)
  pre.name = espece
  const corps = modele.corps.clone(),
    tete = modele.tete.clone(),
    queue = modele.queue.clone()
  pre.add(corps)
  corps.position.z = sens * 19
  // Cornes comprises, 16,5 unités du décor contre 22 pour un adulte debout.
  // Réduire la figurine entière, pas le pré : le tracé des rues reste identique.
  corps.scale.setScalar(0.5)
  const yeux = modele.yeux.clone(), foin = modele.foin.clone(), souffle = modele.souffle.clone()
  yeux.position.set(13, 7, 0)
  yeux.name = 'yeux'
  souffle.name = 'souffle'
  foin.name = 'foin'
  tete.add(yeux, souffle)
  foin.position.set(8, 0, sens * 19)
  pre.add(foin)
  corps.add(tete, queue)
  tete.name = `tête de ${espece}`
  queue.name = `queue de ${espece}`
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

  const observer = attention(200, 0.04 + phase * 0.22)
  const position = new Vector3()
  type Point = { x: number; z: number }
  let refuge = cap, ombre: number | undefined
  function abriter(decors: (Point & { modele: string })[], voisin?: Point) {
    // La mère et le veau se font face. Une vache seule rejoint le bord de son
    // propre pré le plus proche d’une grange ou d’un arbre réellement posé.
    const direction = (d: Point) => Math.atan2(sens * (d.x - pre.position.x), sens * (d.z - pre.position.z))
    let distance = Infinity, arbre = Infinity
    refuge = cap
    ombre = undefined
    for (const d of decors) {
      if (!['grange', 'sapin', 'feuillu', 'erable'].includes(d.modele)) continue
      const ecart = Math.hypot(d.x - pre.position.x, d.z - pre.position.z)
      if (ecart < distance) {
        refuge = direction(d)
        distance = ecart
      }
      if (d.modele !== 'grange' && ecart < arbre) {
        ombre = direction(d)
        arbre = ecart
      }
    }
    if (voisin !== undefined) refuge = direction(voisin)
  }
  let instantCourant = 0, horloge = 0, correction = 0
  let conditions: Climat = { pluie: 0, neige: 0, nuit: 0, couvert: 0 }
  function animer(secondes: number, convoi?: Convoi, ciel = conditions) {
    conditions = ciel
    const dt = Math.max(0, secondes - instantCourant)
    instantCourant = secondes
    const { pluie, neige, nuit, couvert } = ciel
    const mauvaisTemps = MathUtils.smoothstep(Math.max(pluie + neige, nuit), phase * 0.18, 0.72)
    const soleil = Math.max(0, 1 - couvert - pluie - neige - nuit)
    const pause = (secondes / 45 + phase) % 1
    const sieste = ombre === undefined ? 0 : soleil * (
      MathUtils.smoothstep(pause, 0.6, 0.68) - MathUtils.smoothstep(pause, 0.87, 0.95)
    )
    const abri = Math.max(mauvaisTemps, sieste)
    const sommeil = MathUtils.smoothstep(nuit, 0.55 + phase * 0.12, 1)
    horloge += dt * (1 - abri) * (1 + couvert * 0.2)
    const t = horloge / periode + phase
    const cycle = Math.floor(t), instant = t - cycle
    const pas = MathUtils.smoothstep(instant, 0, 0.3)
    const base = cap + sens * (cycle + pas) * 1.2
    // Conserver le décalage au réveil pour ne pas sauter à l’ancien emplacement.
    const cible = sieste > mauvaisTemps && ombre !== undefined ? ombre : refuge
    const ecart = cible - base - correction
    const avance = MathUtils.clamp(Math.atan2(Math.sin(ecart), Math.cos(ecart)), -dt, dt) * abri
    correction += avance
    pre.rotation.y = base + correction
    const rejoint = dt ? Math.abs(avance) / dt : 0
    const marche = Math.sin(Math.PI * pas) * (1 - abri) + rejoint
    const foulee = 12 * Math.PI * pas + (correction % 0.2) * 10 * Math.PI
    const bond = espece === 'veau' ? soleil * marche * Math.abs(Math.sin(12 * Math.PI * pas)) : 0
    corps.position.y = bond - 2.7 * sommeil
    queue.rotation.z = -0.55 * sommeil
    const hiver = MathUtils.smoothstep(neige, 0.72, 1)
    foin.visible = hiver > 0
    foin.scale.setScalar(hiver * 0.5)
    const expiration = (secondes / 2.8 + phase) % 1
    souffle.visible = hiver > 0
    souffle.position.set(23 + expiration * 4, 5 + expiration * 7, 0)
    if (!souffle.visible) souffle.position.set(0, 0, 0)
    souffle.scale.setScalar(hiver * Math.sin(Math.PI * expiration))
    for (const { patte, diagonale } of pattes) {
      patte.scale.y = 1 - 0.45 * sommeil
      patte.rotation.z = diagonale * 0.21 * Math.sin(foulee) * marche
      patte.position.y = 12 + marche * Math.max(0, diagonale * Math.cos(foulee)) * 1.5
    }
    const pature = MathUtils.smoothstep(instant, 0.33, 0.46) - MathUtils.smoothstep(instant, 0.75, 0.88)
    const rythme = (secondes / periode + phase) * Math.PI * 2
    const broute = MathUtils.lerp(pature, 0.16 + neige * (0.46 + 0.08 * Math.sin(rythme * 4)), abri)
    // Le museau regarde vers +X. Partir du cou en mouvement, pas du centre du pré.
    if (convoi) tete.getWorldPosition(position)
    const { intensite: regard, cote, temps } = observer(secondes, position, pre.rotation.y + Math.PI / 2, convoi)
    const intensite = regard * (1 - sommeil * (espece === 'veau' ? 0.25 : 0.85))
    yeux.scale.y = 1 - 0.89 * sommeil * (1 - intensite)
    const repos = -broute * (1 + 0.04 * Math.sin(rythme * 11)) + (1 - broute) * 0.07 * Math.sin(rythme * 3)
    const pose = MathUtils.lerp(repos, -0.42 + 0.03 * Math.sin(rythme * 4), sommeil)
    tete.rotation.z = MathUtils.lerp(pose, 0.26 + 0.045 * Math.sin(temps * 6), intensite)
    tete.rotation.y = MathUtils.lerp(0.28 * (1 - sommeil) * Math.sin(rythme * 2), 1.05 * cote, intensite)
    tete.rotation.x = -0.15 * cote * intensite
    queue.rotation.x = 0.57 * (1 - sommeil) * Math.sin(rythme * 5) * (0.65 + 0.35 * Math.cos(rythme * 2))
  }
  function reposer() {
    observer.oublier()
    animer(instantCourant)
  }
  pre.traverse((o) => { if (o instanceof Mesh) o.receiveShadow = o.castShadow = true })
  animer(0)
  return { pre, rayon, taille, abriter, animer, reposer }
}
