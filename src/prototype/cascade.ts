import {
  DodecahedronGeometry, InstancedMesh, MeshLambertMaterial, Object3D,
  QuadraticBezierCurve3, Sphere, SphereGeometry, TubeGeometry, Vector3,
} from 'three'
import { surface } from './berges-3d.ts'
import { atelier } from './jouets.ts'

// Une source latérale : seule la corniche est en hauteur. Le torrent qui
// reçoit la chute reste au même niveau sous tous les tabliers.
export function cascade() {
  const { pose, cyl, groupe } = atelier()
  const schiste = 0x667591, granit = 0x96a1b4, givre = 0xedfaff
  function roc(x: number, y: number, z: number, l: number, h: number, p: number, couleur: number) {
    const forme = new DodecahedronGeometry(1).rotateY(x).rotateZ(0.13).scale(l, h, p)
    pose(forme, x, y, z, couleur)
  }
  roc(0, 7, -1, 29, 19, 22, schiste)
  roc(1, 21, -6, 25, 16, 20, granit)
  roc(-6, 30, -12, 14, 17, 12, 0x7787a0)
  roc(-6, 43, -12, 10.6, 5.2, 9.5, givre)
  for (const s of [-1, 1]) {
    const h = s === 1 ? 0 : 6
    roc(s * 18, 8, 8, 13, 16, 12, granit)
    roc(s * 15, 23 + h, 5, 10, 15, 10, schiste)
    roc(s * 15, 34 + h, 5, 8, 5.1, 8, 0x91bd57)
    roc(s * 16, 1, 16, 9, 8, 8, 0x788ca2)
    roc(s * 12, -1, 20, 6, 6, 6, 0xa2b4c0)
    roc(s * 24, 1, 13, 5, 5, 5, 0x697b87)
    // Sapins plantés sur les replats rocheux.
    const x = 16 * s, z = 2, y = 38 + h
    cyl(x, y, z, 1.65, 11, 0x793f2a, 'y')
    for (let i = 0; i < 3; i++)
      cyl(x, y + 9 + 5.5 * i, z, 0.25, 12.5, [0x166458, 0x198569, 0x39aa70][i], 'y', 8 - 1.5 * i)
  }

  // La même courbe décrit la nappe turquoise et ses filets blancs.
  const chute = new QuadraticBezierCurve3(
    new Vector3(0, 35, -4), new Vector3(0, 38, 21), new Vector3(0, surface - 2, 24),
  )
  const teintes = [0x89e7f2, 0x38c6ee, 0x229ed9, 0x44cdee, 0x75edf6]
  for (let i = 0; i < teintes.length; i++)
    pose(new TubeGeometry(chute, 18, 2.45, 10), (i - 2) * 3.55, 0, 0, teintes[i])
  const objet = groupe()
  objet.name = 'cascade'
  for (let i = 0; i < 11; i++) {
    const r = 2.25 + 1.4 * Math.cos(i * 2.3) ** 2
    pose(new SphereGeometry(r, 10, 6), 2 * i - 10, 0.5 * Math.sin(i), 25 + 2.3 * Math.sin(2 * i), 0xd8ffff)
  }
  const ecume = groupe()
  const filets = new InstancedMesh(new SphereGeometry(1, 7, 5), new MeshLambertMaterial({ color: givre }), 18)
  filets.name = 'filets de la cascade'
  filets.boundingSphere = new Sphere(new Vector3(0, 15, 12), 36)
  const trait = new Object3D()
  // Dérivée de la Bézier, sans rééchantillonner la courbe ni allouer
  // deux points temporaires par filet à chaque image.
  const amont = new Vector3().subVectors(chute.v1, chute.v0)
  const aval = new Vector3().subVectors(chute.v2, chute.v1)
  const tangente = new Vector3()
  function animer(t: number) {
    ecume.position.y = surface + 0.5 * Math.sin(t * 7)
    ecume.scale.y = 1.1 + 0.16 * Math.sin(t * 4)
    for (let i = 0; i < 10; i++) {
      const u = (t * 0.84 + i * 0.31) % 1
      chute.getPoint(u, trait.position)
      tangente.lerpVectors(amont, aval, u).normalize()
      trait.position.x = (i % 5 - 2) * 3.55
      trait.position.y += tangente.z * 2.35
      trait.position.z -= tangente.y * 2.35
      trait.rotation.x = Math.atan2(tangente.z, tangente.y)
      trait.scale.set(0.62, 0.01 + (2.1 + u * 3) * Math.sin(Math.PI * u), 0.38)
      trait.updateMatrix()
      filets.setMatrixAt(i, trait.matrix)
    }
    // Les gouttelettes et les filets partagent le même maillage.
    trait.rotation.x = 0
    for (let i = 10; i < filets.count; i++) {
      const u = (t * 1.65 + i * 0.43) % 1
      const x = (i - 13.5) * 2.45
      trait.position.set(x * (1 + 0.25 * u), surface + (20 + 6 * Math.cos(i)) * u * (1 - u), 25 + u * 4)
      trait.scale.setScalar(0.18 + 0.65 * Math.sin(Math.PI * u))
      trait.updateMatrix()
      filets.setMatrixAt(i, trait.matrix)
    }
    filets.instanceMatrix.needsUpdate = true
  }
  objet.add(ecume, filets)
  return { objet, animer }
}
