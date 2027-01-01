import { Group, Vector3 } from 'three'
import type { Adresse, Visite } from './destinations.ts'
import type { Habitant } from './habitants.ts'
import { relier, stationnement } from './trajets-ville.ts'
import type { Loisirs } from './deplacements.ts'

type Activite = 'travail' | 'pain' | 'déjeuner' | 'maison' | 'train' | 'livraison' | 'service' | 'visite'
const marche = 1.05
const libelles = { Maison: 'à la maison', Gare: 'à la gare', Halte: 'à la halte',
  Boulangerie: 'à la boulangerie', Atelier: 'à l’atelier', 'Chez des amis': 'chez des amis' }
const histoires = {
  travail: ['va travailler', 'au travail'], pain: ['va chercher du pain', 'achète du pain'],
  déjeuner: ['rentre déjeuner', 'déjeune à la maison'], maison: ['rentre chez soi', 'à la maison'],
  train: ['va prendre le train', 'part en train'], livraison: ['va livrer un colis', 'livre un colis'],
  service: ['retour en gare', 'en pause'], visite: ['va voir des amis', 'chez des amis'],
}

// Une journée se construit à partir des adresses effectivement accessibles.
// La gare peut être le lieu de travail. Un autre habitant y prend le train.
export function programme(h: Habitant, jour: number, graine: number) {
  const [emploi, course] = h.visites
  const liste: { visite?: Visite; activite: Activite; attente: number }[] = []
  const ajouter = (visite: Visite | undefined, activite: Activite, duree: number) => {
    const variation = 0.85 + 0.15 * Math.sin(graine + 11 * jour + 7 * liste.length)
    liste.push({ visite, activite, attente: Math.max(3, variation * duree * (h.quartierCalme ? 0.22 : 0.30)) })
  }
  if (h.partage) {
    const i = jour % h.visites.length, motif = h.partage[i]
    ajouter(h.visites[i], motif, motif === 'pain' ? 10 : 24)
    ajouter(undefined, 'maison', 20)
    return liste
  }
  if (emploi.domicile.lieu !== 'maison') {
    ajouter(h.visites[jour % h.visites.length], 'livraison', 21)
    ajouter(undefined, 'service', 42)
    return liste
  }
  const achats = course?.but.lieu === 'maison' ? 'pain' : 'train'
  if ((jour + graine) % 7 === 6 && course) {
    ajouter(course, achats, 16)
    ajouter(undefined, 'déjeuner', 24)
    ajouter(emploi, emploi.but.lieu === 'maison' ? 'livraison' : 'train', 36)
  } else {
    const matin = (jour + graine) % 3 !== 2
    if (course && matin) ajouter(course, achats, 9)
    ajouter(emploi, 'travail', 35)
    if (course && !matin) ajouter(course, achats, 12)
    else if ((jour + graine) % 2 === 0) {
      ajouter(undefined, 'déjeuner', 21)
      ajouter(emploi, 'travail', 28)
    }
  }
  ajouter(undefined, 'maison', 30)
  return liste
}

// Les roues restent garées. Un piéton sort réellement par l'allée, rejoint
// le véhicule puis le quitte à destination et entre dans le bâtiment.
export function journee(objet: Group, pieton: Group, h: Habitant, vitesse: number, loisirs?: Loisirs) {
  const [emploi] = h.visites
  const { domicile } = emploi
  function nom(a: Adresse) {
    if (a.lieu !== 'maison') return a.lieu === 'gare' ? 'Gare' : 'Halte'
    if (a === domicile) return 'Maison'
    const motif = h.partage?.[h.visites.findIndex((v) => v.but === a)]
    if (motif === 'visite') return 'Chez des amis'
    return (motif ? motif === 'pain' : a !== emploi.but) ? 'Boulangerie' : 'Atelier'
  }
  const graine = Math.abs(Math.round((domicile.point.x * 17 + domicile.point.z * 31) / 10))
  const pilote = objet.getObjectByName('pilote')
  objet.add(pieton)
  const adresses = [undefined, ...h.visites]
  const chemins = adresses.map((de) => adresses.map((vers) =>
    de === vers ? undefined : relier(de, vers, h.voiture, vitesse, h.voiture ? undefined : loisirs)))
  const trajet = (de?: Visite, vers?: Visite) => chemins[adresses.indexOf(de)][adresses.indexOf(vers)]!
  const departPied = objet.name === 'voiture' ? 'Rejoint sa voiture' : objet.name === 'vélo' ? 'Rejoint son vélo' : 'Rejoint sa trottinette'
  function horaire(jour: number) {
    let ici: Visite | undefined, heure = 0
    const etapes = programme(h, jour, graine).map(({ visite, activite, attente }) => {
      const route = trajet(ici, visite)
      const debut = heure, depart = heure + marche, arrivee = depart + route.duree
      const de = ici?.but ?? domicile, vers = visite?.but ?? domicile
      heure = arrivee + marche + attente
      ici = visite
      const but = nom(vers), itineraire = `${nom(de)} → ${but}`
      const arrive = activite === 'travail' ? `Travaille ${libelles[but]}` : activite === 'pain' ? 'À la boulangerie' :
        activite === 'visite' ? 'Chez des amis' : activite === 'livraison' ? `Livre un colis ${libelles[but]}` :
        activite === 'train' ? 'En voyage en train' : 'En pause'
      return { debut, depart, arrivee, fin: heure, de, vers, route, activite, itineraire, arrive,
        enRoute: `En route · ${but}`, aPied: `Arrive ${libelles[but]}` }
    })
    return { jour, etapes, fin: heure }
  }
  // Une date absolue pour les rues libres, même si on annule un aperçu. Une
  // traversée surveillée a sa propre horloge : un feu peut retarder la suite.
  // Les cycles de 2, 3 et 7 jours se recoupent après six semaines. Chaque
  // journée va jusqu'au retour du soir, même si les rues sont très longues.
  const debuts = [0]
  const jours = h.partage ? h.visites.length : 42
  for (let j = 0; j < jours; j++) debuts.push(debuts[j] + horaire(j).fin)
  const duree = debuts.at(-1)!
  let agenda = horaire(0)
  const premier = agenda.etapes[0]
  // Pour les souterrains, commencer la première journée à l'approche du rail.
  const service = agenda.etapes.find((e) => e.vers === emploi.but)!
  const phase = emploi.tunnel ? service.depart + service.route.entreeTunnel :
    emploi.passage ? 0 : (graine % 47) / 47 * (premier.arrivee + 8)
  let horloge = 0, precedent: number | undefined
  const porte = new Vector3(), place = new Vector3()
  function marcher(adresse: Adresse, t: number, sortie: boolean, pain: boolean) {
    const { seuil } = adresse
    const parking = stationnement(adresse, h.voiture)
    porte.set(seuil.x, 0.15, seuil.z)
    place.set(parking.x, 0.15, parking.z)
    // Aller jusqu’au flanc plutôt que passer à travers le capot.
    const dx = place.x - porte.x, dz = place.z - porte.z
    const cote = (h.voiture ? 7 : 4) / Math.hypot(dx, dz)
    place.x -= dz * cote
    place.z += dx * cote
    pieton.visible = true
    pieton.position.lerpVectors(porte, place, sortie ? t : 1 - t)
    pieton.position.y += 0.55 * Math.abs(Math.sin(t * Math.PI * 4))
    pieton.position.sub(objet.position).applyAxisAngle(verticale, -objet.rotation.y)
    pieton.rotation.y = Math.atan2(porte.z - place.z, place.x - porte.x) + (sortie ? 0 : Math.PI) - objet.rotation.y
    pieton.children[1].visible = pain
  }
  function situer(secondes: number, choix = 0) {
    const date = h.partage ? Math.min(debuts[choix + 1] - 1e-8, debuts[choix] + secondes) :
      (emploi.passage ? horloge : secondes + phase) % duree
    const jour = debuts.findIndex((t) => t > date) - 1, heure = date - debuts[jour]
    if (jour !== agenda.jour) agenda = horaire(jour)
    const i = agenda.etapes.findIndex((e) => e.fin > heure)
    return { heure, i, e: agenda.etapes[i] ?? agenda.etapes.at(-1)! }
  }
  function prevoir(t: number, point: Vector3, choix = 0) {
    const { heure, e } = situer(t, choix)
    e.route.situer(point, heure - e.depart)
  }
  function avancer(secondes: number, choix = 0) {
    let attend = false
    if (emploi.passage) {
      const dt = precedent === undefined ? 0 : Math.max(0, Math.min(0.06, secondes - precedent))
      precedent = secondes
      const heure = horloge % duree - debuts[agenda.jour]
      const etape = agenda.etapes.find((e) => e.fin > heure)
      const feu = etape?.route.feu
      const limite = etape && feu !== undefined ? etape.depart + feu : Infinity
      attend = heure <= limite + 1e-8 && heure + dt >= limite && !emploi.passage.libre()
      horloge += attend ? limite - heure : dt
    }
    const { heure, i, e } = situer(secondes, choix)
    const avant = heure < e.depart, apres = heure >= e.arrivee
    const halte = e.route.placer(objet, heure - e.depart)
    if (pilote) pilote.visible = !avant && !apres
    pieton.visible = false
    if (avant) marcher(e.de, (heure - e.debut) / marche, true, agenda.etapes[i - 1]?.activite === 'pain')
    if (apres && heure < e.arrivee + marche) marcher(e.vers, (heure - e.arrivee) / marche, false, false)
    const lieu = e.vers === domicile || e.vers.lieu !== 'maison' ? e.vers.lieu :
      e.activite === 'pain' ? 'boulangerie' : e.activite === 'visite' ? 'maison' : 'atelier'
    objet.userData.destination = halte ?? lieu
    objet.userData.activite = halte ?? e.activite
    objet.userData.enPause = apres || avant || !!halte
    objet.userData.itineraire = e.itineraire
    objet.userData.chezSoi = apres && e.vers === domicile && !pieton.visible
    objet.userData.histoire = attend ? 'attend au passage à niveau' : halte === 'lac' ? 'regarde le lac' : halte ? 'observe les animaux' :
      histoires[e.activite][apres ? 1 : 0]
    objet.userData.situation = attend ? 'Attend au passage à niveau' : halte === 'lac' ? 'Au bord du lac' : halte ? 'Observe les animaux' :
      avant ? departPied : !apres ? e.enRoute : pieton.visible ? e.aPied : e.arrive
  }
  function reposer() {
    if (!emploi.passage) return
    horloge = 0
    agenda = horaire(0)
    precedent = undefined
    avancer(0)
    precedent = undefined
  }
  avancer(0)
  precedent = undefined
  const partage = h.partage?.map((_, i) => debuts[i + 1] - debuts[i])
  return { objet, avancer, reposer, prevoir, partage, passage: emploi.passage }
}
const verticale = new Vector3(0, 1, 0)
