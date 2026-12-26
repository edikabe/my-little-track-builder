import { defineConfig } from 'vite'

export default defineConfig({
  // Utiliser les mêmes fichiers à la racine en local et sous /my-little-track-builder/ sur Pages.
  base: './',
  plugins: [
    {
      name: 'catalogue-demo',
      enforce: 'pre',
      transform(source, id) {
        if (!id.endsWith('/docs/catalogue/pieces.json')) return
        // Ne pas inclure les métadonnées des documents et des modèles locaux dans le site.
        const catalogue: typeof import('./docs/catalogue/pieces.json') = JSON.parse(source)
        const { largeur, hauteur, rainures } = catalogue.profilCible
        const { encoche, tenonIntegre } = catalogue.profils.P40
        return JSON.stringify({
          profilCible: { largeur, hauteur, rainures },
          profils: { P40: { encoche, tenonIntegre } },
          piecesVirtuelles: catalogue.piecesVirtuelles,
          references: catalogue.references.map(({ id, corps, raccords, trajets, complements }) => ({
            id,
            raccords,
            trajets,
            corps: { facesRainurees: corps.facesRainurees },
            complements: complements && {
              elements: complements.elements.filter((element) => 'diametreTete' in element),
            },
          })),
        })
      },
    },
  ],
  build: {
    license: { fileName: 'THIRD_PARTY_LICENSES.txt' },
    // Conserver les deux modules Three.js en cache entre les itérations sur l'éditeur.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-webgl', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
  server: {
    fs: {
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/analyse-pieces-brio/**'],
    },
  },
})
