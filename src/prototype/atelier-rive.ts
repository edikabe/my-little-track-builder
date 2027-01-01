import * as T from 'three'
import { atelier } from './jouets.ts'

export function lisse(q: number) {
  return T.MathUtils.smoothstep(q, 0, 1)
}
export function fabrique() {
  const { pose, cyl, bloc, groupe } = atelier()
  function oeuf(x: number, y: number, z: number, l: number, h: number, p: number, c: number, a = 0, b = 0) {
    pose(new T.SphereGeometry(1, 12, 8).scale(l, h, p).rotateZ(a).rotateY(b), x, y, z, c)
  }
  function trait(pts: [number, number, number][], r: number, c: number) {
    pose(
      new T.TubeGeometry(
        new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))),
        Math.max(6, pts.length * 5),
        r,
        10,
      ),
      0,
      0,
      0,
      c,
    )
  }
  return { bloc, pose, cyl, oeuf, trait, groupe }
}
