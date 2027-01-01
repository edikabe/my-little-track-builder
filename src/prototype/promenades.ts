import type { Climat } from './climat.ts'
import { MathUtils } from 'three'
import { libre, type Emplacement } from './implantation.ts'

type Place = Emplacement & { angle: number }
type Chemin = { debut: number; fin: number; famille: boolean; profondeur: number }
export type Promeneur = Place & { chemin?: Chemin }

// Une surface et non plus deux lignes : chacun peut s'écarter du rail.
// Grille de pas 6 : hypot(13, 3) < 14 couvre les intervalles du bord.
// Dans le rectangle, chaque point est à moins de 4,25 d’un échantillon.
export function promenades(places: Place[], obstacles: Emplacement[], surRue: (p: Emplacement, marge: number) => boolean) {
  const reserves: Emplacement[] = [...places]
  let familles = 0
  const promeneurs: Promeneur[] = places.map((p, i) => {
    const c = Math.cos(p.angle), s = Math.sin(p.angle)
    function point(d: number, recul: number) {
      return { x: p.x + c * d - s * recul, z: p.z - s * d - c * recul, rayon: 14 }
    }
    const proches = obstacles.concat(reserves).filter(q => q !== p && Math.hypot(q.x - p.x, q.z - p.z) < q.rayon + 120)
    function passe(d: number, recul: number) {
      const q = point(d, recul)
      return libre(proches, q.x, q.z, q.rayon) && !surRue(q, 18)
    }
    let debut = -84, fin = 84, meilleur = 0, chemin: Chemin | undefined
    for (let profondeur = 0; profondeur <= 60; profondeur += 6) {
      if (!passe(0, profondeur)) break
      for (let d = -6; d >= debut; d -= 6) if (!passe(d, profondeur)) { debut = d + 6; break }
      for (let d = 6; d <= fin; d += 6) if (!passe(d, profondeur)) { fin = d - 6; break }
      if (fin - debut < 36) break
      const famille = familles * 2 <= i && profondeur >= 30
      const score = fin - debut + profondeur * 0.9 + (famille ? 42 : 0)
      if (score > meilleur) {
        meilleur = score
        chemin = { debut, fin, profondeur, famille }
      }
    }
    if (!chemin) return p
    if (chemin.famille) familles++
    for (let d = chemin.debut; d <= chemin.fin; d += 6)
      for (let r = 0; r <= chemin.profondeur; r += 6) reserves.push(point(d, r))
    return { ...p, chemin }
  })
  return { promeneurs, reserves }
}

const pose = () => ({ distance: 0, recul: 0, marche: 0, tour: 0, pas: 0 })
const lisser = (x: number) => MathUtils.smoothstep(x, 0, 1)
const tourner = (a: number, b: number, t: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t

// Petites étapes, longues flâneries et rendez-vous. La même graine permet
// de retrouver la scène après un aperçu, sans tirage à chaque image.
export function balade({ debut, fin, profondeur, famille }: Chemin, indice: number, abri?: { distance: number; recul: number }) {
  let graine = 731 + indice * 983
  function hasard() {
    graine = (Math.imul(graine, 1664525) + 1013904223) >>> 0
    return graine / 2 ** 32
  }
  const largeur = fin - debut, marge = famille ? profondeur - 26 : profondeur
  const haltes = [0.07, 0.46, 0.87, 0.28, 0.67, 0.14, 0.92, 0.53].map((x, i) => ({
    x: debut + largeur * (x + (hasard() - 0.5) * 0.12),
    z: marge * (0.25 + 0.5 * hasard()),
    pause: 2 + hasard() * (i % 3 ? 4 : 9),
    discuter: famille && i % 3 !== 0,
    vue: hasard() * 2.6 - 1.3,
  }))
  let periode = 0
  const etapes = haltes.map((a, i) => {
    const b = haltes[(i + 1) % haltes.length]
    const longueur = Math.hypot(b.x - a.x, b.z - a.z)
    const duree = longueur / (10 + 5 * hasard()) + 0.7
    const courbe = Math.min(marge / 4, longueur / 6) * (i % 2 ? 1 : -1)
    const depart = periode
    periode += duree + b.pause
    return { a, b, depart, duree, courbe, longueur, retard: i % 2 ? Math.min(1.25, duree * 0.3) : -0.55 }
  })
  const adulte = pose(), petit = pose()
  let horloge = 0, precedent = 0, attention = 0
  const retardMeteo = indice * 0.17 % 0.32
  let ancienRepli = 0
  function avancer(secondes: number, ciel?: Climat) {
    const dt = Math.max(0, secondes - precedent)
    const retour = MathUtils.smoothstep(ciel?.nuit ?? 0, retardMeteo, 0.8 + retardMeteo * 0.45)
    const pluie = MathUtils.smoothstep(ciel?.pluie ?? 0, retardMeteo, 0.95)
    const repli = abri ? Math.max(retour, pluie) : 0
    const variation = repli - ancienRepli
    ancienRepli = repli
    horloge += dt * (1 - attention) * (1 - repli)
    precedent = secondes
    const t = (horloge + 1.35 + indice * 17.31) % periode
    let i = etapes.length - 1
    while (i > 0 && etapes[i].depart > t) i--
    const { a, b, depart, duree, courbe, longueur, retard } = etapes[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const attente = famille ? Math.abs(retard) : 0
    const avanceEnfant = famille ? Math.min(0.65, duree * 0.16) : 0
    // La courbe commune n'avance que lorsque les deux marchent : le
    // premier arrivé ne glisse pas de côté en attendant le second.
    const commun = lisser((t - depart - attente) / (duree - attente - avanceEnfant))
    const recul = a.z + dz * commun + courbe * Math.sin(Math.PI * commun)
    function promener(p: typeof adulte, enfant: boolean) {
      // L'enfant part parfois avant le parent, parfois après. Il rejoint
      // le même point de rendez-vous en trottinant sur la fin du trajet.
      const delai = enfant === (retard > 0) ? attente : 0
      const dureeMarche = duree - delai - (enfant ? avanceEnfant : 0)
      const u = MathUtils.clamp((t - depart - delai) / dureeMarche, 0, 1)
      const avance = lisser(u)
      p.distance = a.x + dx * avance
      p.recul = enfant ? recul + 26 + Math.min(5, marge - recul) * Math.sin(Math.PI * avance) : recul
      p.pas = longueur * avance
      p.marche = Math.min(1, 5 * u * (1 - u)) * (1 - attention)
      const cap = Math.atan2(dx, -dz - courbe * Math.PI * Math.cos(Math.PI * avance))
      const discussion = enfant ? 0 : Math.PI
      const avant = a.discuter ? discussion : a.vue
      const apres = b.discuter ? discussion : b.vue
      const sortie = lisser((t - depart) / 0.68)
      const arrivee = lisser((t - depart - dureeMarche - delai + 0.35) / 0.95)
      const sens = tourner(tourner(avant, cap, sortie), apres, arrivee)
      p.tour = tourner(sens, 0, attention)
      if (abri && repli > 0) {
        // Le rectangle est convexe : aucune diagonale ne sort de la zone réservée.
        const cible = abri.recul + (enfant ? 26 : 0)
        const x = abri.distance - p.distance, z = cible - p.recul
        const longueur = Math.hypot(x, z)
        const marche = Math.min(1, Math.abs(variation) * longueur / Math.max(dt, 0.001) / 8)
        p.distance = MathUtils.lerp(p.distance, abri.distance, repli)
        p.recul = MathUtils.lerp(p.recul, cible, repli)
        p.pas += longueur * repli
        p.marche = Math.max(p.marche * (1 - repli), marche)
        const direction = variation > 0 ? Math.atan2(x, -z) : Math.atan2(-x, z)
        p.tour = tourner(p.tour, direction, marche * (1 - attention))
      }
    }
    promener(adulte, false)
    if (famille) promener(petit, true)
    attention = 0
  }
  return { adulte, petit, avancer, retardMeteo, regarder: (r: number) => { attention = Math.max(attention, r) },
    reposer: () => { horloge = precedent = attention = 0; avancer(0) } }
}
