import * as THREE from 'three'
import type { Sol } from './chemins.ts'
import type { Emplacement } from './implantation.ts'

export const pas = 4
const recul = 12

// En dehors des accès identifiés, laisser les seuils libres. Pour les visites,
// conserver les deux débouchés exacts, même entre deux multiples du pas.
export function jalonner(points: (Sol & { y?: number })[], visite = false) {
  const jalons: THREE.Vector3[] = []
  let reste = visite ? 0 : recul
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const dx = b.x - a.x, dz = b.z - a.z
    const dy = (b.y ?? 0) - (a.y ?? 0)
    const longueur = Math.hypot(dx, dy, dz)
    if (!Number.isFinite(longueur)) return []
    if (!longueur) continue
    for (; reste <= longueur; reste += pas) {
      const t = reste / longueur
      jalons.push(new THREE.Vector3(a.x + dx * t, 0.15 + (a.y ?? 0) + dy * t, a.z + dz * t))
    }
    reste -= longueur
  }
  if (!visite) return jalons.slice(0, -recul / pas)
  const fin = points.at(-1)
  if (fin && jalons.length) {
    const dernier = new THREE.Vector3(fin.x, 0.15 + (fin.y ?? 0), fin.z)
    if (dernier.distanceTo(jalons.at(-1)!) < 0.01) jalons.pop()
    jalons.push(dernier)
  }
  return jalons
}

type Lieu = 'lac' | 'pré'
export type Loisirs = { lac?: Emplacement; pres: Emplacement[] }

// Une halte à l’aller seulement, toujours sur le parcours, jamais sur l’herbe.
export function panorama(jalons: THREE.Vector3[], { lac, pres }: Loisirs) {
  let meilleur = 50, arret: { i: number; lieu: Lieu } | undefined
  for (const p of lac ? [lac, ...pres] : pres) {
    for (let i = 12; i < jalons.length - 12; i++) {
      const d = Math.hypot(jalons[i].x - p.x, jalons[i].z - p.z) - p.rayon
      if (d < meilleur) {
        meilleur = d
        arret = { i, lieu: p === lac ? 'lac' : 'pré' }
      }
    }
  }
  return arret
}

// Tracés techniques sans plan de village : une seule reconnaissance de la
// route, puis immobilisation. Le jeu, lui, ne crée que des journées avec adresses.
export function reconnaitre(objet: THREE.Group, jalons: THREE.Vector3[], vitesse: number) {
  const fin = jalons.length - 2, virage = 0.95
  const duree = Math.max(3, (fin - 1) * pas / vitesse)
  const phase = jalons.some((p) => p.y < 0) ? 0 : duree * 0.16
  const avant = new THREE.Vector3(), arriere = new THREE.Vector3()
  function avancer(secondes: number) {
    const t = secondes + phase
    const progression = Math.min(1, t / duree, Math.max(0, (2 * duree + virage - t) / duree))
    const d = 1 + progression * (fin - 1), i = Math.min(fin - 1, Math.floor(d)), f = d - i
    objet.position.lerpVectors(jalons[i], jalons[i + 1], f)
    avant.lerpVectors(jalons[i + 1], jalons[i + 2], f)
    arriere.lerpVectors(jalons[i - 1], jalons[i], f)
    const cap = Math.atan2(arriere.z - avant.z, avant.x - arriere.x)
    const pente = Math.atan2(avant.y - arriere.y, Math.hypot(avant.x - arriere.x, avant.z - arriere.z))
    const angle = Math.PI * THREE.MathUtils.smoothstep(t, duree, duree + virage)
    objet.rotation.set(0, cap + angle, pente * Math.cos(angle), 'YXZ')
  }
  avancer(0)
  return { objet, avancer }
}
