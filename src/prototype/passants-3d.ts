import * as THREE from 'three'
import { portrait, type Portrait } from './voisins.ts'
import { atelier } from './jouets.ts'

const nuit = 0x24334b, creme = 0xfff3cf, or = 0xffbd22
const cotes = [-1, 1]
type Kit = ReturnType<typeof atelier>

// Les roues touchent y = 0 et l’avant du jouet regarde vers +X.
function voiture(peinture: number, feux: Kit, forme: number) {
  const { bloc, cyl, groupe } = atelier()
  bloc(0, 4, 0, 18.4, 5.2, 10.4, peinture, 1.7)
  if (forme === 1) {
    // Fourgonnette bicolore avec portes arrière et bande de livraison.
    bloc(-3.5, 7.2, 0, 10.8, 6.6, 10, creme, 1)
    feux.bloc(4.5, 7.2, 0, 5.5, 5, 9.6, 0x26668c, 1.3)
    bloc(4.3, 9.7, 0, 5, 1.3, 9.3, peinture)
    for (const s of cotes) bloc(-3.4, 7.5, s * 5, 9, 1.3, 0.4, peinture)
    bloc(-8.95, 7, 0, 0.3, 5, 0.4, nuit)
  } else if (forme === 2) {
    // Pick-up : plateau creux, ridelles et petite cabine.
    bloc(-5, 6.65, 0, 7.2, 0.5, 8, nuit)
    for (const s of cotes) bloc(-5, 7, s * 4.65, 8, 1.7, 1, peinture)
    feux.bloc(2.4, 7.3, 0, 7.4, 5.1, 9.3, 0x285574, 1)
    bloc(2.1, 9.8, 0, 6.3, 1.4, 9.3, peinture)
  } else {
    const breakLong = forme === 3
    feux.bloc(-0.9, 7.3, 0, breakLong ? 15.6 : 12.2, 5.1, 9.4, 0x3684ac, breakLong ? 1 : 1.8)
    bloc(-1.3, 9.6, 0, breakLong ? 13 : 9.6, 1.9, 9.2, breakLong ? peinture : creme, 0.95)
    if (breakLong) for (const x of [-5, 2]) bloc(x, 10.45, 0, 0.9, 0.6, 8, nuit)
  }
  bloc(9, 2.8, 0, 1.2, 1, 7, creme)
  for (const s of cotes) {
    if (forme === 0 || forme === 3) bloc(-1.4, 7.5, s * 4.65, 1, 3.4, 0.5, peinture)
    feux.cyl(9.2, 4.6, s * 3, 1.1, 0.8, 0xffec94, 'x')
    bloc(-9.1, 4.3, s * 3.3, 0.8, 1.7, 2, 0xd42837)
    for (const x of [-5.7, 5.7]) {
      cyl(x, 2.3, s * 4.8, 2.3, 1.6, nuit, 'z')
      cyl(x, 2.3, s * 5.6, 1.2, 0.4, creme, 'z')
    }
  }
  return groupe()
}

const cadres = [0xf64e32, 0x08bca8, 0x7347c1, 0x3983e3, 0x68b53c, or]

function tubes({ bloc }: Kit, couleurTube = nuit) {
  return function tige(x: number, y: number, u: number, v: number, z = 0, d = 0.75, couleur = couleurTube) {
    const longueur = Math.hypot(u - x, v - y) + d / 2
    bloc((x + u) / 2, (y + v) / 2, z, longueur, d, d, couleur, d / 2, Math.atan2(v - y, u - x))
  }
}

function deuxRoues(velo: boolean, feux: Kit, indice: number) {
  const kit = atelier()
  const { bloc, cyl, pose, groupe } = kit
  const cadre = cadres[indice], tige = tubes(kit, cadre)
  // Grandes roues à rayons et cadre en losange, ou petites roues sous le marchepied.
  for (const s of cotes) {
    if (velo) {
      pose(new THREE.TorusGeometry(2.4, 0.45, 6, 16), s * 4.7, 2.85, 0, nuit)
      for (const angle of [-Math.PI / 3, 0, Math.PI / 3])
        pose(new THREE.BoxGeometry(4.5, 0.22, 0.22).rotateZ(angle), s * 4.7, 2.85, 0, creme)
      cyl(s * 4.7, 2.85, 0, 0.65, 1.3, or, 'z')
    } else {
      cyl(s * 4.3, 1.15, 0, 1.15, 1.2, nuit, 'z')
      cyl(s * 4.3, 1.15, 0, 0.58, 1.4, or, 'z')
    }
  }
  if (velo) {
    tige(-4.7, 2.85, -0.5, 2.85)
    tige(-4.7, 2.85, -1.8, 6.8)
    tige(-1.8, 6.8, -0.5, 2.85)
    tige(-1.8, 6.8, 3.8, 6.6)
    tige(-0.5, 2.85, 3.8, 6.6)
    tige(4.7, 2.85, 3.4, 8.6)
    bloc(-1.8, 7, 0, 2.8, 1, 1.7, nuit)
  } else {
    bloc(0, 1.45, 0, 8.3, 0.95, 2.3, cadre)
    tige(4.3, 1.15, 3.4, 8.6)
  }
  cyl(3.4, 8.6, 0, 0.43, 5.8, nuit, 'z')
  feux.cyl(3.9, 8.1, 0, 0.72, 1, 0xfff389, 'x')

  if (indice === 2) {
    bloc(5.2, 7.3, 0, 3.2, 2.7, 4.4, 0xc78448)
    for (const z of [-1, 1]) cyl(5.5, 9, z, 0.75, 4.1, or, 'y')
  }
  if (indice === 4) bloc(-5.3, 7, 0, 4.2, 2.3, 4.4, 0xed6e42)
  if (!velo && indice === 3) for (const s of cotes) cyl(-4.3, 1.15, 1.4 * s, 1.15, 0.9, cadre, 'z')
  return groupe()
}

// Même visage en selle et à pied : cheveux, lunettes et casque ne dépendent
// ni du cadre du vélo ni de la couleur du véhicule garé devant la maison.
function visage(kit: Kit, p: Portrait, x: number, y: number) {
  const { pose, bloc, cyl } = kit
  pose(new THREE.SphereGeometry(2.25, 12, 8), x, y, 0, p.peau)
  for (const s of cotes) {
    cyl(x + 2, y - 0.1, s * 0.93, 0.3, 0.35, nuit, 'x')
    if (p.lunettes) pose(new THREE.TorusGeometry(0.82, 0.14, 4, 12).rotateY(Math.PI / 2), x + 2.2, y, s, nuit)
    if (p.coiffure === 'couettes') pose(new THREE.SphereGeometry(1.1, 8, 6), x - 1.7, y, s * 2, p.cheveux)
    if (p.coiffure === 'boucles') for (const dx of [-1.6, -0.5, 0.6])
      pose(new THREE.SphereGeometry(0.85, 8, 6), x + dx, y + 0.45, s * 1.8, p.cheveux)
  }
  if (p.lunettes) bloc(x + 2.2, y, 0, 0.25, 0.23, 0.7, nuit)
  bloc(x - 1.45, y + 0.3, 0, 1.6, 2.6, 3.8, p.cheveux, 0.8)
  if (p.coiffure === 'frange') bloc(x + 1.5, y + 0.85, 0, 1.5, 0.75, 3.5, p.cheveux, 0.35)
  pose(new THREE.SphereGeometry(1, 12, 8).scale(2.55, 1.7, 2.5), x, y + 1.6, 0, p.casque)
  bloc(x + 1.7, y + 1.15, 0, 2.8, 0.6, 3.9, p.casque)
}

function conducteur(velo: boolean, p: Portrait) {
  const kit = atelier()
  const { bloc, cyl, groupe } = kit, tige = tubes(kit)
  const { veste, peau } = p
  // Le cycliste se penche sur le guidon. À trottinette, on pousse du pied.
  const hanche = velo ? -1.7 : -0.6
  bloc(hanche / 2, 9.2, 0, 3.4, 4.7, 3.7, veste, 1, velo ? -0.4 : -0.13)
  for (const s of cotes) {
    tige(0, 10.5, 3.4, 8.6, s * 1.9, 1.3, veste)
    cyl(3.4, 8.6, s * 1.9, 0.73, 1.3, peau, 'z')
    const z = s * (velo ? 1.1 : 0.8)
    const [pied, hauteur] = velo ? [-0.5 + z, 3.4 + s] : s > 0 ? [0, 2.35] : [-5, 4]
    if (velo) {
      tige(hanche, 7.6, 0.6, 6.1 + s, z, 1.35, nuit)
      tige(0.6, 6.1 + s, pied, hauteur, z, 1.2, nuit)
    } else tige(hanche, 7.6, pied, hauteur, z, 1.25, nuit)
    bloc(pied, hauteur, z, 2.3, 1, 1.4, creme)
  }
  visage(kit, p, velo ? 1 : 0.3, 13)
  const pilote = groupe()
  pilote.name = 'pilote'
  return pilote
}

// Même tenue à pied et en selle. Le véhicule reste visible devant la porte.
function pieton(p: Portrait) {
  const kit = atelier(), { veste } = p
  const { bloc, cyl, groupe } = kit
  for (const s of cotes) {
    bloc(s * 0.6, 2, s, 1.6, 4, 1.45, nuit, 0.6, -s * 0.28)
    bloc(s, 0.55, s, 2.2, 1, 1.5, creme)
    cyl(0, 6, s * 2.15, 0.7, 3.7, veste, 'y')
  }
  bloc(0, 6, 0, 3.2, 5.3, 4, veste, 1.2)
  visage(kit, p, 0, 10.1)
  const marcheur = groupe()
  bloc(1.7, 6, 2.5, 1.6, 8, 1.6, or, 0.8, -0.5)
  marcheur.add(groupe())
  marcheur.name = 'piéton'
  marcheur.visible = false
  return marcheur
}

export function passants() {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb837, emissiveIntensity: 0 })
  // Corps, vitres et éventuel pilote partagés entre les clones.
  function serie(nom: string, construire: (feux: Kit) => THREE.Group) {
    let modele: THREE.Group
    return () => {
      if (!modele) {
        const feux = atelier(mat)
        modele = construire(feux).add(feux.groupe())
        modele.name = nom
        modele.traverse((o) => {
          if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true
        })
      }
      return modele.clone()
    }
  }
  const autos = [0xef4138, or, 0x10bda9, 0x327ed3, 0x8853d3, 0xf88336, 0x83bf32, 0xc44170]
    .map((c, i) => serie('voiture', (feux) => voiture(c, feux, i % 4)))
  const doux = cadres.map((_, i) => serie(i % 2 ? 'trottinette' : 'vélo', (feux) => deuxRoues(i % 2 === 0, feux, i)))
  const marcheurs = new Map<Portrait, THREE.Group>()
  const pilotes = [new Map<Portrait, THREE.Group>(), new Map<Portrait, THREE.Group>()]
  return {
    creer(route: boolean, indice: number, apparence = indice) {
      const choix = route ? autos : doux
      const objet = choix[indice % choix.length]()
      if (!route) {
        const versions = pilotes[indice % 2], p = portrait(apparence)
        if (!versions.has(p)) {
          const modele = conducteur(indice % 2 === 0, p)
          modele.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true })
          versions.set(p, modele)
        }
        objet.add(versions.get(p)!.clone())
      }
      objet.userData.variante = indice % choix.length
      return objet
    },
    marcher(indice: number) {
      const p = portrait(indice)
      if (!marcheurs.has(p)) marcheurs.set(p, pieton(p))
      return marcheurs.get(p)!.clone()
    },
    eclairer(nuit: boolean) {
      mat.emissiveIntensity = nuit ? 1 : 0
    },
  }
}
