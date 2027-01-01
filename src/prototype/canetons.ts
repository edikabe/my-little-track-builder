import { Group, Mesh, SphereGeometry } from 'three'
import { atelier } from './jouets.ts'

// Le petit étang reste animé même si la place manque pour une rivière.
// Les trois nageurs suivent la même ellipse, entre les deux nénuphars.
export function canetons() {
  const { pose, bloc, groupe } = atelier()
  function canard(petit: boolean) {
    const plumage = petit ? 0xffcd32 : 0xf9eee1
    function ovale(x: number, y: number, z: number, l: number, h: number, p: number, couleur: number) {
      pose(new SphereGeometry(1, 12, 8).scale(l, h, p), x, y, z, couleur)
    }
    ovale(0, 1.2, 0, 3.15, 2.3, 4.4, plumage)
    ovale(0, 4.1, 2.4, 2.32, 2.38, 2.38, petit ? plumage : 0x136b59)
    for (const s of [-1, 1]) {
      ovale(s * 2.55, 1.55, -0.4, 0.94, 1.35, 2.7, petit ? 0xfca328 : 0xb77a47)
      ovale(s * 1.45, 4.52, 4, 0.39, 0.43, 0.39, 0x24223e)
      ovale(s * 2.2, 0.03, -2.6, 1.83, 0.12, 3.3, 0xabf9ec)
    }
    bloc(0, 3.64, 4.84, 2.7, 0.9, 2.6, 0xff8014)
    const objet = groupe()
    objet.scale.setScalar(petit ? 0.64 : 1)
    objet.traverse((o) => {
      if (o instanceof Mesh) o.receiveShadow = o.castShadow = true
    })
    return objet
  }
  const famille = new Group()
  const petit = canard(true)
  famille.add(canard(false), petit, petit.clone())
  famille.name = 'canetons'
  function animer(t: number) {
    for (const [i, o] of famille.children.entries()) {
      // Décaler en distance plutôt qu’en angle dans les virages serrés.
      const u = t * 0.36 - i * 0.77
      const a = u + 0.13 * Math.sin(2 * u)
      const x = Math.cos(a), z = Math.sin(a)
      o.position.set(19 * x, 0.79 + 0.12 * Math.sin(3 * t + i), 8 * z + 1)
      o.rotation.y = Math.atan2(-19 * z, 8 * x)
      o.rotation.z = 0.07 * Math.cos(t * 3 + i)
    }
  }
  animer(0)
  return { famille, animer }
}
