import type { Climat } from './climat.ts'
import { abri } from './repli.ts'
import { habitation } from './alentours.ts'
import { vestiaire } from './vestiaire.ts'
import { balade } from './promenades.ts'
import { Group, MathUtils, Sphere, Vector3, type Frustum } from 'three'
import type { amenager } from './amenagement.ts'
import { figurine } from './figurines.ts'
import type { Convoi } from './reactions.ts'
import { rencontre, type Approche } from './rencontres.ts'

function saluer(modele: ReturnType<typeof figurine>, indice: number, tenue: ReturnType<typeof vestiaire>) {
  const { main, enfant } = modele
  const bras = modele.bras.clone(), tete = modele.tete.clone(), loisir = modele.loisir.clone()
  const libre = loisir.name === 'main libre'
  const ailes = loisir.getObjectByName('ailes')
  const corps = modele.corps.clone().add(bras, tete, loisir)
  const objet = modele.jambes.clone().add(corps)
  corps.name = 'épaules'
  corps.rotation.order = 'YXZ'
  objet.name = 'spectateur'
  const position = new Vector3()
  const suivre = rencontre(indice, modele.promeneur ? 150 : undefined)
  const phase = indice * 2.4, rythme = 0.78 + (indice * 0.37) % 0.39
  const gauche = objet.getObjectByName('gauche')!, droite = objet.getObjectByName('droite')!
  const manche = tenue.manche.clone(), toile = tenue.toile.clone(), echarpe = tenue.echarpe.clone()
  const flaque = tenue.flaque.clone()
  let tailleInitiale = 1
  let face = 0, sol = 0, origineX = 0, origineZ = 0
  let trajet: ReturnType<typeof balade> | undefined
  function animer(secondes: number, convoi?: Convoi, voie?: Approche, ciel?: Climat) {
    const { pluie = 0, neige = 0, nuit = 0, couvert = 0 } = ciel ?? {}
    const retard = trajet?.retardMeteo ?? (indice * 0.17) % 0.32
    const ouverture = MathUtils.smoothstep(pluie, retard, retard + 0.44)
    if (ouverture > 0 && !toile.parent) corps.add(manche, toile)
    manche.visible = toile.visible = ouverture > 0
    loisir.visible = !manche.visible
    toile.scale.set(Math.max(0.08, ouverture), 1, Math.max(0.08, ouverture))
    if (neige > 0 && !echarpe.parent) corps.add(echarpe)
    echarpe.visible = neige > 0
    echarpe.scale.setScalar(MathUtils.smoothstep(neige, 0, 0.65))
    const retour = MathUtils.smoothstep(nuit, retard, 0.8 + retard * 0.45)
    const dehors = sol > 0 && indice % 3 === 0 ? 1 : 1 - MathUtils.smoothstep(retour, 0.83, 1)
    objet.visible = dehors > 0
    objet.scale.setScalar(tailleInitiale * dehors)
    if (!objet.visible) {
      suivre.oublier()
      return
    }
    const mouvement = trajet && (enfant ? trajet.petit : trajet.adulte)
    const marche = mouvement?.marche ?? 0, distance = mouvement?.distance ?? 0
    const direction = mouvement?.tour ?? 0, recul = mouvement?.recul ?? 0
    objet.position.x = origineX + Math.cos(face) * distance - Math.sin(face) * recul
    objet.position.z = origineZ - Math.sin(face) * distance - Math.cos(face) * recul
    const foulee = (mouvement?.pas ?? 0) * (enfant ? 0.67 : 0.52) + phase
    const pas = marche * Math.sin(foulee)
    gauche.rotation.x = 0.48 * pas
    droite.rotation.x = -gauche.rotation.x
    const leve = marche * Math.cos(foulee)
    gauche.position.y = 6 + Math.max(0, -leve) * 1.15
    droite.position.y = 6 + Math.max(0, leve) * 1.15
    objet.position.y = sol + 0.42 * leve ** 2 * objet.scale.y
    const patauge = enfant && !!trajet && pluie >= 0.95 && retour === 0
    if (patauge && !flaque.parent) objet.add(flaque)
    flaque.visible = patauge
    if (patauge) objet.position.y += 2.8 * Math.max(0, Math.sin(secondes * 3 + phase) - 0.15) ** 2 * objet.scale.y
    if (convoi) objet.localToWorld(position.set(0, 15.7, 0))
    const { regard, angle, hauteur, salut, temps, envie } = suivre(secondes, position, face, convoi, voie)
    trajet?.regarder(regard)
    // À chaque page, lever les yeux un instant. Le petit se penche pour
    // souffler sur son moulin, qui continue de tourner sur sa lancée.
    const t = secondes * rythme + phase
    const souffle = Math.cos(t)
    const occupe = libre ? 0 : (1 - Math.max(marche, ouverture, nuit, couvert * 0.4)) * (1 - regard) * MathUtils.smoothstep(souffle, -0.78, 0.12)
    const paysage = (1 - marche) * (1 - regard - occupe) * Math.sin(t * 0.57)
    const ligne = (t / 1.65) % 1
    const lecture = MathUtils.smoothstep(ligne, 0, 0.83) - MathUtils.smoothstep(ligne, 0.83, 1)
    const regardLibre = enfant ? -0.73 : 0.12 + 0.26 * lecture
    if (ailes) ailes.rotation.z = -(t + Math.sin(t)) * 4.2
    loisir.rotation.x = (enfant ? 0.34 : 0.56) * (1 - occupe) + 0.06 * Math.sin(t * 2)

    if (libre) {
      loisir.rotation.x = -main * pas * 0.55
      loisir.rotation.z = -main * (0.17 + 0.05 * Math.sin(t))
    }

    // Le visage devance un peu les épaules ; au passage, les yeux sont
    // à hauteur des fenêtres, pas braqués sur les traverses.
    const tour = regard * angle
    const epaules = tour * 0.49 * MathUtils.smoothstep(regard, 0.22, 1)
    objet.rotation.y = face + direction + 0.34 * epaules
    corps.rotation.y = 0.66 * epaules + 0.32 * paysage
    corps.rotation.z = main * (0.055 * Math.sin(1.8 * t) + salut * 0.07)
    corps.rotation.x = occupe * 0.08 - salut * 0.05
    tete.rotation.y = tour - epaules + 0.54 * paysage + regardLibre * occupe
    tete.rotation.x = (enfant ? 0.03 : 0.23) * occupe - hauteur * regard + 0.045 * Math.sin(2.7 * t)
    tete.rotation.z = 0.085 * Math.sin(1.4 * t) + main * salut * 0.1

    // Un geste ample, puis de plus petits battements irréguliers. Deux
    // bonds seulement : pas de ressort permanent sur les trains lents.
    const battement = ((enfant ? 11 : 9) + 0.4 * envie) * temps + 0.5 * Math.sin(4 * temps + envie)
    const elan = Math.sin(battement) * (0.44 + 0.16 * Math.cos(3.1 * temps))
    bras.rotation.y = salut * (0.32 * epaules - main * 0.27)
    bras.rotation.x = main * pas * 0.55 - 0.18 * salut + 0.08 * Math.sin(t * 2.4)
    bras.rotation.z = main * (0.18 + 0.06 * Math.sin(t * 1.5) + salut * (2.12 + elan))
    if (enfant) {
      const bond = Math.max(0, Math.sin(10 * temps - 2.7)) ** 2
      objet.position.y += 2.4 * bond * salut * (1 - MathUtils.smoothstep(temps, 0.82, 1.3)) * objet.scale.y
    }
    if (flaque.visible) flaque.position.y = (sol - objet.position.y) / objet.scale.y
  }
  function reposer() {
    suivre.oublier()
    animer(0)
  }
  function placer(x: number, y: number, z: number, angle: number, taille: number, chemin?: ReturnType<typeof balade>) {
    tailleInitiale = taille * (enfant ? 0.83 : 1)
    if (origineX !== x || origineZ !== z || face !== angle || sol !== y || trajet !== chemin) {
      face = angle
      sol = y
      origineX = x
      origineZ = z
      trajet = chemin
      reposer()
    }
  }
  reposer()
  return { objet, placer, animer, reposer, modele }
}

export function spectateurs() {
  const groupe = new Group()
  const modeles = [0, 1, 2].map(tenue => [figurine(false, tenue), figurine(true, tenue)])
  const seuls = [figurine(false, 3), figurine(false, 4)]
  const tenues = [vestiaire(false), vestiaire(true)]
  const foule: ReturnType<typeof saluer>[] = []
  const sorties: ReturnType<typeof balade>[] = []
  function placer({ gare, decors, promeneurs }: ReturnType<typeof amenager>) {
    sorties.length = 0
    let nombre = 0
    function inviter(x: number, y: number, z: number, angle: number, taille = 1, trajet?: ReturnType<typeof balade>, variante?: ReturnType<typeof figurine>) {
      const i = nombre++
      const modele = variante ?? modeles[0][i % 2]
      if (foule[i]?.modele !== modele) {
        if (foule[i]) groupe.remove(foule[i].objet)
        foule[i] = saluer(modele, i, tenues[Number(modele.enfant)])
        groupe.add(foule[i].objet)
      }
      foule[i].placer(x, y, z, angle, taille, trajet)
    }
    // Sur le quai, entre les portes et les lampadaires, ou devant le banc.
    for (const x of [-23, 23]) inviter(gare.x + x * 1.04, 4.3 * 1.04, gare.z + 20 * 1.04, 0, 1.04)
    for (const h of decors) {
      if (h.modele !== 'halte' || nombre >= 10) continue
      const s = Math.sin(h.angle), c = Math.cos(h.angle)
      inviter(h.x + 23 * c + 15.4 * s, 5, h.z - 23 * s + 15.4 * c, h.angle)
    }
    const batiments = [gare, ...decors.filter(d => habitation(d.modele) || d.modele === 'halte')]
    let familles = 0, solos = 0
    for (const [i, { x, z, angle, chemin }] of promeneurs.entries()) {
      const trajet = chemin && balade(chemin, i, abri(promeneurs[i], batiments))
      if (trajet) {
        trajet.reposer()
        sorties.push(trajet)
      }
      if (chemin?.famille) {
        const [parent, petit] = modeles[1 + familles++ % 2]
        inviter(x, 0, z, angle, 1, trajet, parent)
        inviter(x, 0, z, angle, 1, trajet, petit)
      } else inviter(x, 0, z, angle, 1, trajet, trajet && seuls[solos++ % seuls.length])
    }
    while (foule.length > nombre) groupe.remove(foule.pop()!.objet)
  }
  const zone = new Sphere()
  function animer(secondes: number, champ: Frustum, convoi?: Convoi, voie?: Approche, ciel?: Climat) {
    for (const sortie of sorties) sortie.avancer(secondes, ciel)
    let actif = false
    for (const personne of foule) {
      personne.animer(secondes, convoi, voie, ciel)
      zone.center.copy(personne.objet.position).y += 11
      zone.radius = 23
      if (champ.intersectsSphere(zone)) actif = true
    }
    return actif
  }
  function reposer() {
    for (const sortie of sorties) sortie.reposer()
    for (const personne of foule) personne.reposer()
  }
  return { groupe, placer, animer, reposer }
}
