export type Hasard = (min: number, max: number) => number

// Les choix d'une génération ne dépendent ni de la cadence, ni du tirage du décor.
export function hasard(graine: number): Hasard {
  let n = graine >>> 0
  return (min, max) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return min + Math.floor((n / 2 ** 32) * (max - min + 1))
  }
}

export function melanger<T>(valeurs: readonly T[], tirer: Hasard): T[] {
  const copie = [...valeurs]
  for (let i = copie.length - 1; i > 0; i--) {
    const j = tirer(0, i)
    ;[copie[i], copie[j]] = [copie[j], copie[i]]
  }
  return copie
}
