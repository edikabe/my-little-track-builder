import * as THREE from 'three'
import type { Decor } from './alentours.ts'

type Pose = Pick<Decor, 'x' | 'z' | 'angle' | 'taille'> & { y?: number }

// Une série par maillage du modèle. Les vitres et les cimes partagent leurs
// matériaux avec le village, sans créer une lumière ponctuelle par maison.
export function serie(scene: THREE.Object3D, modele: THREE.Group) {
  const parties: { source: THREE.Mesh; locale: THREE.Matrix4 }[] = []
  modele.updateMatrixWorld()
  modele.traverse((objet) => {
    if (objet instanceof THREE.Mesh) parties.push({ source: objet, locale: objet.matrixWorld.clone() })
  })
  let lots: THREE.InstancedMesh[] = []
  let capacite = 0
  const pose = new THREE.Object3D()
  const matrice = new THREE.Matrix4()

  return (poses: Pose[]) => {
    if (poses.length > capacite) {
      // Ne pas reconstruire les tampons à chaque cran du curseur ou aperçu.
      for (const lot of lots) {
        scene.remove(lot)
        lot.dispose()
      }
      capacite = THREE.MathUtils.ceilPowerOfTwo(poses.length)
      lots = parties.map(({ source }) => {
        const lot = new THREE.InstancedMesh(source.geometry, source.material, capacite)
        lot.castShadow = lot.receiveShadow = true
        scene.add(lot)
        return lot
      })
    }
    for (const [k, d] of poses.entries()) {
      pose.position.set(d.x, d.y ?? 0, d.z)
      pose.scale.setScalar(d.taille)
      pose.rotation.y = d.angle
      pose.updateMatrix()
      for (let i = 0; i < lots.length; i++)
        lots[i].setMatrixAt(k, matrice.multiplyMatrices(pose.matrix, parties[i].locale))
    }
    for (const lot of lots) {
      lot.count = poses.length
      lot.visible = lot.count > 0
      lot.instanceMatrix.needsUpdate = true
      lot.boundingSphere = null
    }
  }
}

export function instances(
  scene: THREE.Object3D,
  modeles: Partial<Record<Decor['modele'], THREE.Group>>,
  construire?: (bati: NonNullable<Decor['bati']>) => THREE.Group,
) {
  const series = new Map<string, { afficher: ReturnType<typeof serie>; poses: Decor[] }>()
  return (decors: Decor[]) => {
    for (const lot of series.values()) lot.poses.length = 0
    for (const d of decors) {
      const bati = d.bati
      const cle = bati ? `${bati.forme}:${bati.teinte}:${bati.l}:${bati.p}:${bati.n}:${bati.pignon}` : d.modele
      let lot = series.get(cle)
      if (!lot) {
        const source = bati && construire ? construire(bati) : modeles[d.modele]
        if (!source) throw new Error(`Décor absent : ${cle}`)
        lot = { afficher: serie(scene, source), poses: [] }
        series.set(cle, lot)
      }
      lot.poses.push(d)
    }
    for (const lot of series.values()) lot.afficher(lot.poses)
  }
}
