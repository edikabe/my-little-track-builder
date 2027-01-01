import { CatmullRomCurve3, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3 } from 'three'
import { atelier } from './jouets.ts'

const creme = 0xfff7df, encre = 0x202236, rose = 0xff9892
const cotes = [-1, 1]

// Les mêmes articulations que la vache : quatre pattes sous le ventre,
// un cou et une queue. Toutes les pièces d’un bloc partagent un maillage.
function figurine(fourrure: number, pied: number) {
  const { bloc, cyl, pose, groupe } = atelier()
  function ovale(
    x: number, y: number, z: number, l: number, h: number, p: number, couleur: number, inclinaison = 0,
  ) {
    pose(new SphereGeometry(1, 12, 8).scale(l, h, p).rotateX(inclinaison), x, y, z, couleur)
  }
  function yeux(x: number, y: number, ecart: number) {
    for (const s of cotes) {
      ovale(x, y, s * ecart, 1.65, 2.15, 1.65, encre)
      ovale(x + 1.16, y + 0.8, s * ecart + 0.3, 0.6, 0.7, 0.6, 0xffffff)
    }
  }
  bloc(0, 7, 0, 4.7, 11, 4.7, fourrure, 2)
  bloc(0.5, 1.85, 0, 5.5, 3.7, 5, pied, 1.7)
  const patte = groupe(0, 12)
  return { patte, yeux, ovale, cyl, pose, groupe }
}

export function mouton() {
  const laine = 0xfffced, visage = 0x624542
  const { ovale, yeux, cyl, groupe, patte } = figurine(visage, encre)
  ovale(-3, 16, 0, 15, 10, 9.5, creme)
  // Mèches de laine en quinconce, lisibles même en vue du dessus.
  for (const x of [-11, -3, 5]) {
    ovale(x, 22, 0, 6.4, 5.8, 6.7, laine)
    for (const s of cotes) ovale(x, 16, 6 * s, 6.3, 7, 5, laine)
  }
  cyl(8, 16, 0, 8.6, 3.5, 0x13b7a3, 'x')
  cyl(9, 8, 0, 1.5, 3, 0xffb52b, 'y', 2.6)
  const corps = groupe()
  ovale(-18, 19, 0, 4, 4, 4, laine)
  const queue = groupe(-15, 19)

  ovale(14, 19.5, 0, 8, 8.8, 8.3, visage)
  for (const s of cotes) {
    ovale(12, 22, s * 9.5, 2.5, 2.4, 5.4, visage, s * 0.48)
    ovale(14, 22, s * 10, 1, 1.4, 3.6, rose, s * 0.48)
    ovale(14, 26.5, s * 4.5, 4.6, 3.8, 4.4, laine)
  }
  ovale(15, 27.5, 0, 5.1, 4.2, 4.9, laine)
  yeux(20.3, 21, 4.1)
  ovale(20, 16.8, 0, 4.3, 3.5, 5.4, 0xe9b58e)
  ovale(23.7, 18, 0, 1.15, 1.05, 2, encre)
  return { corps, tete: groupe(6, 16), patte, queue }
}

export function cochon() {
  const peau = 0xff9990, framboise = 0xe75767
  const { ovale, yeux, pose, groupe, patte } = figurine(peau, 0x78454d)
  ovale(-3, 14, 0, 15.8, 10.2, 10.5, peau)
  const corps = groupe()
  // La queue en tire-bouchon tourne autour de son attache, pas du ventre.
  const boucle = new CatmullRomCurve3([
    new Vector3(-16, 17, 0), new Vector3(-21, 19, 0), new Vector3(-23, 23, 0),
    new Vector3(-20, 24, 0), new Vector3(-20, 20, 1), new Vector3(-25, 19, 1),
  ])
  pose(new TubeGeometry(boucle, 24, 0.95, 7), 0, 0, 0, framboise)
  const queue = groupe(-16, 17)

  ovale(13, 17, 0, 9.6, 9.8, 10.5, 0xffaba0)
  for (const s of cotes) {
    ovale(11, 25, s * 7.3, 2.6, 5.9, 3.4, peau, s * 0.55)
    ovale(12.8, 25.7, s * 7.75, 1.1, 4, 2.3, framboise, s * 0.55)
    ovale(19, 15.5, s * 7, 2, 1.65, 1.9, 0xff787d)
  }
  yeux(20, 19.6, 5.3)
  ovale(21.3, 15.6, 0, 3.6, 4.2, 5.9, 0xff7382)
  for (const s of cotes) ovale(24.5, 15.8, s * 2.25, 0.7, 1.65, 1.05, 0x92394b)
  return { corps, tete: groupe(7.6, 16), patte, queue }
}

export function lapin() {
  const roux = 0xce804c
  const { ovale, yeux, groupe, patte } = figurine(roux, creme)
  ovale(-3, 14, 0, 14, 10, 9, roux)
  ovale(5, 12, 0, 6, 7.5, 7, creme)
  for (const s of cotes) ovale(-10, 12, s * 5, 7.5, 8.4, 5, roux)
  const corps = groupe()
  ovale(-17, 17, 0, 4.7, 4.7, 4.7, 0xfffefa)
  const queue = groupe(-14, 17)

  ovale(12, 21, 0, 10, 10.5, 10.2, roux)
  for (const s of cotes) {
    ovale(9, 34, s * 6.8, 3, 11.6, 3.7, roux, s * 0.34)
    ovale(11, 34.3, s * 6.9, 1.6, 9.1, 2.3, rose, s * 0.34)
    ovale(20, 18, s * 2.8, 4, 3.7, 4.3, creme)
  }
  yeux(20, 23, 5.4)
  ovale(23.4, 20, 0, 1.3, 1.3, 1.9, 0xf47381)
  return { corps, tete: groupe(6, 17), patte, queue }
}

// Le renard porte son panache haut, le loup a une collerette et une queue basse.
function canide(loup: boolean) {
  const pelage = loup ? 0x8293ae : 0xf66a20, sombre = loup ? 0x435476 : 0x532e2d
  const { ovale, yeux, pose, groupe, patte } = figurine(pelage, sombre)
  ovale(-3, 16, 0, 15, 8.7, 8.2, pelage)
  ovale(5, 15, 0, 7, 8, 7, creme)
  if (loup) {
    ovale(-4, 21, 0, 12, 4.5, 6, sombre)
    for (const s of cotes) ovale(6, 20, s * 4, 6, 9.5, 5, 0xd5dfea, -s * 0.45)
  }
  const corps = groupe()
  const pente = loup ? 0.37 : -0.5
  function panache(d: number, l: number, r: number, couleur: number) {
    const forme = new SphereGeometry(1, 16, 10).scale(l, r, r).rotateZ(pente)
    pose(forme, -14 - d * Math.cos(pente), 17 - d * Math.sin(pente), 0, couleur)
  }
  panache(9, 12, loup ? 4.7 : 6, pelage)
  panache(17, 7, loup ? 4 : 5, loup ? sombre : creme)
  const queue = groupe(-14, 17)

  ovale(13, 22, 0, 10, 9.6, 10, pelage)
  for (const s of cotes) {
    // Oreilles triangulaires à l’intérieur rose, joues claires en pointe.
    cylindreOreille(12, 31, 5.4, 12, sombre)
    cylindreOreille(14.1, 30, 3.8, 9, loup ? 0xffb5ac : 0xffcc99)
    function cylindreOreille(x: number, y: number, r: number, hauteur: number, couleur: number) {
      pose(new CylinderGeometry(0.7, r, hauteur, 8).scale(0.62, 1, 1).rotateX(s * 0.28), x, y, s * 7, couleur)
    }
    ovale(15, 18.5, s * 6, 6.4, 4.2, 6.3, creme, -s * 0.4)
  }
  yeux(20.8, 23, 5.3)
  ovale(21, 19, 0, 6, 4.5, 5, creme)
  ovale(26, 20.6, 0, 2.2, 1.9, 2.6, encre)
  return { corps, tete: groupe(7, 18), patte, queue }
}

export const renard = () => canide(false)
export const loup = () => canide(true)

export function sanglier() {
  const brun = 0x905336, criniere = 0x422934, cuir = 0xcb8052
  const { ovale, yeux, pose, groupe, patte } = figurine(brun, criniere)
  ovale(-3, 16.5, 0, 16.5, 11, 10.5, brun)
  for (let i = 0; i < 6; i++) ovale(-13 + 4 * i, 23 + i * 0.6, 0, 4, 4.5, 3.8, criniere)
  const corps = groupe()
  ovale(-20, 19, 0, 5, 1.3, 1.3, brun)
  ovale(-24, 19, 0, 2.6, 2.3, 2.3, criniere)
  const queue = groupe(-16, 19)

  ovale(13, 19, 0, 10, 10.5, 10.5, brun)
  ovale(19, 17.5, 0, 7, 5, 6.5, cuir)
  ovale(24, 18, 0, 2.4, 4, 5, 0x602f35)
  for (const s of cotes) {
    ovale(10, 27, s * 8, 3, 6, 3.6, criniere, s * 0.65)
    ovale(26, 18, s * 2, 0.75, 1.4, 0.9, encre)
    pose(new CylinderGeometry(0.35, 1.9, 6.6, 9).rotateX(s * 0.43), 20.5, 16.5, s * 6.4, creme)
  }
  yeux(20, 22, 5.2)
  return { corps, tete: groupe(8, 17), patte, queue }
}
