export const niveaux = ['eleve', 'equilibre', 'eco'] as const
export type Niveau = (typeof niveaux)[number]

export const graphismes = {
  eleve: { ratioMax: 2, ombres: true, animations: true, aide: 'Image détaillée, ombres et décor animé.' },
  equilibre: { ratioMax: 1.5, ombres: false, animations: true, aide: 'Décor animé, sans ombres portées.' },
  eco: { ratioMax: 1, ombres: false, animations: false, aide: 'Sans ombres portées ni animations du décor. Le train continue de rouler.' },
}
