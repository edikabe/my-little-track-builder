import { SphereGeometry, TorusGeometry } from 'three'
import { atelier } from './jouets.ts'

// Le manche rejoint la main du livre ou du moulin. L’autre reste libre pour saluer.
export function vestiaire(enfant: boolean) {
  const { pose, bloc, cyl, groupe } = atelier()
  const x = enfant ? -3.5 : 3.5, couleur = enfant ? 0xf34d84 : 0x1269c9
  const veste = enfant ? 0x00b6b1 : 0xffb413
  bloc(x, 9.2, 0, 2.7, 5, 3, veste, 1)
  bloc(x, 7.8, 1.8, 2.8, 2.8, 4.5, veste, 1)
  cyl(x, 16.9, 4, 0.32, 18, 0x253959, 'y')
  pose(new SphereGeometry(1.45, 10, 8), x, 8, 4, enfant ? 0xb86a42 : 0xffb887)
  const manche = groupe(0, 6)
  for (let i = 0; i < 8; i++) {
    const pan = new SphereGeometry(1, 4, 6, i * Math.PI / 4, Math.PI / 4, 0, Math.PI / 2)
    pose(pan.scale(8.7, 4.5, 8.7), 0, 0, 0, i % 2 ? couleur : 0xffdc57)
  }
  cyl(0, 4.7, 0, 0.57, 1.7, 0x253959, 'y')
  const toile = groupe()
  toile.position.set(x * 0.36, 18, 1.6)
  toile.name = 'parapluie'
  pose(new TorusGeometry(3.35, 1, 6, 14).rotateX(Math.PI / 2), 0, 12.4, 0, couleur)
  bloc(x * 0.5, 10.1, 3, 2.1, 5.4, 1.2, couleur, 0.5, 0.22)
  bloc(x * 0.5 + 0.38, 8.4, 3.1, 2.2, 0.7, 1.3, 0xffdf57, 0.2, 0.22)
  const echarpe = groupe(0, 6)
  echarpe.name = 'écharpe'
  pose(new SphereGeometry(1, 16, 6).scale(7, 0.16, 5.5), 0, 0.09, 0, 0x5ca7d2)
  const flaque = groupe()
  flaque.name = 'flaque'
  return { manche, toile, echarpe, flaque }
}
