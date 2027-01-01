export const univers = ['village', 'campagne', 'ville', 'peripherie', 'montagne'] as const
export type Univers = (typeof univers)[number]
