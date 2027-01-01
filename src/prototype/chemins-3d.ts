import * as THREE from 'three'
import type { Itineraire, Sol } from './chemins.ts'
import { souterrains, type Voirie } from './souterrains.ts'
import { decouperSol, tranchee } from './tranchees-3d.ts'

// Des rubans superposés : les bordures, le revêtement et les pointillés.
// Un seul maillage pour tout le village, y compris les embranchements.
export function allees(scene: THREE.Object3D, sol?: THREE.Mesh) {
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }))
  mesh.receiveShadow = true
  scene.add(mesh)
  return (traces: Itineraire[], plan: Voirie = souterrains(traces), bassins: Sol[][] = []) => {
    const positions: number[] = [], couleurs: number[] = [], indices: number[] = []
    const couleur = new THREE.Color()
    function sommet(x: number, y: number, z: number) {
      couleurs.push(couleur.r, couleur.g, couleur.b)
      positions.push(x, y, z)
    }
    function liaison(p: Sol, rayon: number, y: number) {
      const n = positions.length / 3
      sommet(p.x, y, p.z)
      for (let i = 0; i <= 16; i++) {
        const a = i * Math.PI / 8
        sommet(p.x + Math.cos(a) * rayon, y, p.z + Math.sin(a) * rayon)
        if (i) indices.push(n, n + i + 1, n + i)
      }
    }
    function ruban(points: Sol[], rayon: number, y: number, teinte: number, arrondi = true) {
      couleur.setHex(teinte)
      for (const [i, p] of points.entries()) {
        const a = points[i - 1] ?? p, b = points[i + 1] ?? p
        const dx = b.x - a.x, dz = b.z - a.z
        const k = rayon / (Math.hypot(dx, dz) || 1)
        const n = positions.length / 3
        sommet(p.x - k * dz, y, p.z + k * dx)
        sommet(p.x + k * dz, y, p.z - k * dx)
        if (i) indices.push(n - 2, n, n - 1, n - 1, n, n + 1)
      }
      if (arrondi) {
        liaison(points[0], rayon, y)
        liaison(points[points.length - 1], rayon, y)
      }
    }
    // Pochoir au sol orienté dans l'axe de la piste. Il fait partie du
    // même maillage que les bordures, comme les pointillés de la route.
    function bicyclette(p: Sol, suite: Sol) {
      const angle = Math.atan2(suite.z - p.z, suite.x - p.x)
      const c = Math.cos(angle), s = Math.sin(angle)
      const point = (x: number, z: number) => ({ x: p.x + c * x - s * z, z: p.z + s * x + c * z })
      const trait = (points: Sol[]) => ruban(points, 0.48, 0.18, 0xfffdeb, false)
      for (const x of [-4.6, 4.6]) {
        trait(Array.from({ length: 17 }, (_, i) =>
          point(x + Math.cos(i * Math.PI / 8) * 2.45, 1.4 + Math.sin(i * Math.PI / 8) * 2.45)))
      }
      trait([point(-4.6, 1.4), point(-2, -2.2), point(0, 1.4), point(-4.6, 1.4)])
      trait([point(0, 1.4), point(3, -2.2), point(-2, -2.2)])
      trait([point(4.6, 1.4), point(2.5, -3.8), point(4.6, -3.8)])
      trait([point(-3.8, -3.4), point(-1.3, -3.4)])
    }
    const trous = plan.passages.flatMap((passage) => tranchee(passage, (a, b, c, d, teinte) => {
      couleur.setHex(teinte)
      const n = positions.length / 3
      for (const p of [a, b, c, d]) sommet(p.x, p.y, p.z)
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
    }))
    if (sol) decouperSol(sol, trous.concat(bassins), scene.scale.x)
    for (const { points, route, piste } of plan.surface) {
      if (route) {
        ruban(points, 12, 0.1, 0xe7d9bb)
        ruban(points, 10.5, 0.17, 0x768497)
        for (let i = 2; i < points.length - 2; i += 2)
          ruban([points[i - 1], points[i]], 0.6, 0.23, 0xfff8d9, false)
      } else if (piste) {
        ruban(points, 6.5, 0.02, 0xfaf1d3)
        ruban(points, 5.6, 0.09, 0x139d90)
        const n = points.length
        if (n >= 5) {
          for (const i of n > 42 ? [11, n - 12] : [Math.floor(n / 2)])
            bicyclette(points[i], points[i + 2])
        }
      } else {
        ruban(points, 5.5, 0, 0xd5a36d)
        ruban(points, 4.4, 0.05, 0xf6d69d)
      }
    }
    mesh.geometry.dispose()
    const geo = mesh.geometry = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(couleurs, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh.visible = positions.length > 0
  }
}
