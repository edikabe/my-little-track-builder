import { BufferAttribute, Color, Mesh, MeshLambertMaterial, type Group } from 'three'

// Préparer les prototypes avant la création des séries. Les instances, même
// ajoutées plus tard, lisent toutes le même tampon de couleurs du modèle.
export function enneigement(...modeles: Group[]) {
  const blanc = new Color(0xf3fbff)
  const teinte = new Color()
  const couches: ((hiver: boolean) => void)[] = []
  const peint = new MeshLambertMaterial({ vertexColors: true })
  for (const modele of modeles) modele.traverse(objet => {
    if (!(objet instanceof Mesh) || objet.userData.abrite) return
    // Les jouets monochromes partagent leur géométrie avec d’autres objets.
    // Isoler leurs couleurs sans altérer la boule ou le cône d’origine.
    if (!objet.geometry.hasAttribute('color')) {
      const geo = objet.geometry.clone()
      const rgb = new BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
      const { r, g, b } = objet.material.color
      for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, r, g, b)
      objet.geometry = geo.setAttribute('color', rgb)
      objet.material = peint
    }
    const { color, normal } = objet.geometry.attributes
    const ete = color.array.slice()
    const neige = color.clone()
    for (let i = 0; i < normal.count; i++) {
      // Les modèles ne tournent qu’autour de Y. Tenir compte de l’étirement
      // des cimes et des fleurs pour retrouver la pente après mise à l’échelle.
      const x = normal.getX(i) / objet.scale.x
      const y = normal.getY(i) / objet.scale.y
      const z = normal.getZ(i) / objet.scale.z
      if (y <= 0) continue
      const depot = Math.min(1, 2 * y / Math.hypot(x, y, z))
      teinte.fromBufferAttribute(color, i).lerp(blanc, depot)
      neige.setXYZ(i, teinte.r, teinte.g, teinte.b)
    }
    couches.push(hiver => {
      color.array.set(hiver ? neige.array : ete)
      color.needsUpdate = true
    })
  })
  let couvert = false
  return (hiver: boolean) => {
    if (couvert === hiver) return
    couvert = hiver
    for (const appliquer of couches) appliquer(hiver)
  }
}
