import { Group, MathUtils } from 'three'
import { vache } from './jouets.ts'

// Le pré reste fixe : sa marge couvre toute la promenade, pas seulement la pose courante.
// Tourner le pré déplace l’animal suivant un petit arc, le museau tangent au chemin.
function paturer(
  modele: ReturnType<typeof vache>,
  cap: number,
  sens: 1 | -1,
  periode: number,
  phase: number,
) {
  const pre = new Group()
  const corps = modele.corps.clone(),
    tete = modele.tete.clone(),
    queue = modele.queue.clone()
  pre.add(corps)
  corps.position.z = sens * 19
  corps.add(tete, queue)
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

  function animer(secondes: number) {
    const t = secondes / periode + phase
    const cycle = Math.floor(t),
      instant = t - cycle
    // Trois petites foulées, puis une pause pour brouter et regarder autour de soi.
    const pas = MathUtils.smoothstep(instant, 0, 0.3)
    const marche = Math.sin(Math.PI * pas)
    const foulee = 6 * Math.PI * pas
    pre.rotation.y = cap + sens * (cycle + pas) * 1.2
    for (const { patte, diagonale } of pattes) {
      patte.rotation.z = diagonale * 0.21 * Math.sin(foulee)
      patte.position.y = 12 + marche * Math.max(0, diagonale * Math.cos(foulee)) * 1.5
    }
    const broute = MathUtils.smoothstep(instant, 0.33, 0.46) - MathUtils.smoothstep(instant, 0.75, 0.88)
    const rythme = t * Math.PI * 2
    tete.rotation.z =
      -broute * (1 + 0.04 * Math.sin(rythme * 11)) + (1 - broute) * 0.07 * Math.sin(rythme * 3)
    tete.rotation.y = 0.28 * Math.sin(rythme * 2)
    queue.rotation.x = 0.57 * Math.sin(rythme * 5) * (0.65 + 0.35 * Math.cos(rythme * 2))
  }
  animer(0)
  // Rayon de la promenade + place pour la tête, les oreilles et la queue.
  return { pre, rayon: 43, animer }
}

export function troupeau() {
  const noire = vache()
  return [
    { ...paturer(noire, -1.6, 1, 13, 0.03), x: -161, z: 218, taille: 1 },
    { ...paturer(noire, -1.1, -1, 9, 0.48), x: -86, z: 211, taille: 0.65 },
    { ...paturer(vache(0xaa4e27), -1.32, -1, 15, 0.83), x: 145, z: -232, taille: 0.93 },
  ]
}
