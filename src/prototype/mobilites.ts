import * as THREE from 'three'
import { voisin } from './voisins.ts'
import { creneaux } from './creneaux.ts'
import type { Itineraire } from './chemins.ts'
import { habitants, maximum, portionLibre } from './habitants.ts'
import { jalonner, pas, reconnaitre, type Loisirs } from './deplacements.ts'
import { journee } from './journee.ts'
import { enseignes } from './enseignes.ts'
import type { Barrieres } from './passage.ts'
import { passants } from './passants-3d.ts'
import { sectionSeparee } from './pistes.ts'
import { souterrains, type Voirie } from './souterrains.ts'

type Noeud = Itineraire['points'][number] & { voisins: Set<Noeud> }

// Continuer le plus droit possible et ne prendre chaque tronçon qu’une fois,
// même dans une boucle.
function emprunter(ici: Noeud, avant = ici) {
  function alignement(p: Noeud) {
    const x = p.x - ici.x, z = p.z - ici.z
    return ((ici.x - avant.x) * x + (ici.z - avant.z) * z) / Math.hypot(x, z)
  }
  const suite = [...ici.voisins].reduce((a, b) => alignement(a) >= alignement(b) ? a : b)
  ici.voisins.delete(suite)
  suite.voisins.delete(ici)
  return suite
}

// Une rue peut déboucher au milieu d’une autre. Ne relier que les points
// réellement communs, jamais deux bouts simplement proches ni les allées.
function* traversees(rues: Itineraire[]) {
  const noeuds = new Map<string, Noeud>()
  for (const { points } of rues) {
    let precedent: Noeud | undefined
    for (const p of points) {
      const cle = `${p.x}:${p.z}`
      let ici = noeuds.get(cle)
      if (!ici) {
        ici = { ...p, voisins: new Set() }
        noeuds.set(cle, ici)
      }
      if (precedent && precedent !== ici) {
        precedent.voisins.add(ici)
        ici.voisins.add(precedent)
      }
      precedent = ici
    }
  }
  // Partir des impasses pour éviter de couper une traversée en son milieu.
  const departs = [...noeuds.values()].sort((a, b) => a.voisins.size - b.voisins.size)
  for (const depart of departs) {
    while (depart.voisins.size) {
      const points = [depart]
      let ici = depart
      while (ici.voisins.size) {
        ici = emprunter(ici, points.at(-2))
        points.push(ici)
      }
      const jalons = jalonner(points), portee = 420 / pas
      for (let i = 0; i < jalons.length; i += portee) yield jalons.slice(i, i + portee)
    }
  }
}

// Priorité stable aux départs proches du centre, même si les chemins sont réordonnés.
function priorite({ points: a }: Itineraire, { points: b }: Itineraire) {
  const p = a[0], q = b[0], u = a[a.length - 1], v = b[b.length - 1]
  const distance = p.x ** 2 + p.z ** 2 - (q.x ** 2 + q.z ** 2)
  return distance || p.x - q.x || p.z - q.z || u.x - v.x || u.z - v.z
}

export function mobilites(scene: THREE.Object3D) {
  const modeles = passants()
  const panneaux: THREE.Group[] = [], indiquer = enseignes()
  const mobiles: (ReturnType<typeof reconnaitre> & { reposer?: () => void; partage?: number[] })[] = []
  let avance = 0
  let partager: ReturnType<typeof creneaux> | undefined
  function placer(itineraires: Itineraire[], plan: Voirie = souterrains(itineraires), loisirs?: Loisirs, barrieres?: Barrieres) {
    for (const p of panneaux) scene.remove(p)
    panneaux.length = 0
    for (const { objet } of mobiles) scene.remove(objet)
    mobiles.length = 0
    partager = undefined
    avance = 0
    const reserves: THREE.Vector3[] = []
    let autos = 0, doux = 0
    function installer(candidats: Iterator<THREE.Vector3[]>, voiture: boolean, souterrain = false) {
      while (mobiles.length < maximum) {
        const candidat = candidats.next()
        if (candidat.done) break
        const jalons = portionLibre(candidat.value, (p) => reserves.some((q) => p.distanceToSquared(q) < (22 + pas) ** 2))
        if (jalons.length < 7) continue
        // Une autre voiture peut déjà occuper le carrefour de sortie.
        // On peut écourter le plat mais jamais perdre une rampe.
        if (souterrain && (jalons[0].y < 0 || jalons.at(-1)!.y < 0 || !jalons.some((p) => p.y < -13))) continue
        reserves.push(...jalons)
        const objet = modeles.creer(voiture, voiture ? autos++ % 3 : doux++ % 2)
        mobiles.push(reconnaitre(objet, jalons, voiture ? 34 : 18))
        scene.add(objet)
        return true
      }
      return false
    }
    if (loisirs || plan.surface.some((r) => !r.route && r.lieu)) {
      const personnes: ReturnType<typeof journee>[] = []
      const quartier = habitants(plan, itineraires, barrieres)
      const premier = quartier[0]?.visites[0].domicile.point
      const palette = premier ? Math.abs(Math.round((premier.x + 7 * premier.z) / 10)) : 0
      for (const h of quartier) {
        const { point, lieu, logement } = h.visites[0].domicile
        // Une livraison depuis la gare ou une maquette sans décor n’invente
        // pas de logement. Seuls les services ont recours à leur point de départ.
        const profil = voisin(logement ?? `${lieu}:${point.x}:${point.z}`)
        const graine = Math.abs(Math.round(point.x / 10 + 3 * point.z / 10))
        const type = h.voiture ? autos++ : doux++
        const indice = h.voiture ? type + palette : type + 2 * palette
        const objet = modeles.creer(h.voiture, indice, profil.apparence)
        Object.assign(objet.userData, profil, { logement })
        const vitesse = (h.voiture ? 39 : type % 2 ? 19 : 24) * (0.9 + (graine % 6) * 0.04)
        const personne = journee(objet, modeles.marcher(profil.apparence), h, vitesse, loisirs)
        mobiles.push(personne)
        personnes.push(personne)
        scene.add(objet)
        if (loisirs && !h.partage) for (const [i, v] of h.visites.entries()) if (v.but.lieu === 'maison') {
          const panneau = indiquer(v.but, i === 1)
          panneaux.push(panneau)
          scene.add(panneau)
        }
      }
      partager = creneaux(personnes)
      // Dans une rue partagée, ouvrir sur une journée déjà en cours plutôt
      // que sur la première seconde, où tous les voisins sont encore garés.
      if (personnes.some((m) => m.partage)) avance = 40
      partager(avance)
      for (const m of personnes) if (!m.partage && !m.passage) m.avancer(avance)
      return
    }
    // Réseaux sans bâtiments : maquettes de voirie isolées.
    // Une seule voiture par passage inférieur, avec les deux rampes réservées
    // ensemble. Jamais de demi-tour sous le rail ni de passage à plat.
    for (const { points } of plan.passages) {
      if (mobiles.length >= maximum) break
      installer([jalonner(points)].values(), true, true)
    }
    const reseau = (route: boolean) =>
      plan.surface.filter((i) => i.route === route && i.points.length > 1).sort(priorite)
    const rues = traversees(reseau(true))
    const chemins = reseau(false)
    // Ne jamais animer les deux-roues sur les biseaux qui rejoignent la rue.
    // Sur une seule longue piste, garder deux promenades séparées : la
    // réservation de la première laisse la distance de sécurité au milieu.
    const pistes = chemins.filter((r) => r.piste).map((r) => jalonner(sectionSeparee(r.points)))
    if (pistes.length === 1 && pistes[0].length >= 42)
      pistes.push(pistes[0].splice(Math.floor(pistes[0].length / 2)))
    const cycles = pistes.values()
    const sentiers = chemins.filter((r) => !r.piste).map((r) => jalonner(r.points)).values()
    const promener = () => installer(cycles, false) || installer(sentiers, false)
    if (!autos) installer(rues, true)
    for (let i = 0; i < 2; i++) if (!promener() && !pistes.length) installer(rues, false)
    while (mobiles.length < maximum) {
      const auto = installer(rues, true)
      if (!promener() && !auto) break
    }
  }

  const champ = new THREE.Frustum(), projection = new THREE.Matrix4(), zone = new THREE.Sphere()
  function animer(secondes: number, camera: THREE.Camera) {
    if (!mobiles.length) return false
    champ.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(scene.matrixWorld),
    )
    let actif = false
    secondes += avance
    partager?.(secondes)
    for (const { objet, avancer, partage } of mobiles) {
      if (!partage) avancer(secondes)
      zone.center.copy(objet.position).y += 7 * objet.scale.x
      zone.radius = 13 * objet.scale.x
      if (champ.intersectsSphere(zone)) actif = true
    }
    return actif
  }
  function reposer() { for (const m of mobiles) m.reposer?.() }
  return { placer, animer, reposer, cibles: () => mobiles, eclairer: modeles.eclairer }
}
