import { defineConfig } from 'vite'

export default defineConfig({
  // Utiliser les mêmes fichiers à la racine en local et sous /my-little-track-builder/ sur Pages.
  base: './',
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
