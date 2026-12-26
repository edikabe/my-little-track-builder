# My Little Track Builder

**[Ouvrir la démo sur GitHub Pages](https://edikabe.github.io/my-little-track-builder/)** · Navigateur compatible WebGL 2, sans installation ni compte.

**Concevoir un circuit de train en 3D avec les rails de la maison, puis le construire ensemble sur le tapis.**

My Little Track Builder est le nom de travail d’un éditeur web destiné d’abord aux parents. Avant de sortir la boîte de rails, ils pourront répondre à trois questions : **le circuit tient-il dans l’espace disponible ? Le train peut-il faire un tour complet ? Avons-nous toutes les pièces ?**

L’enfant, autour de 5 ans, pourra participer en choisissant un virage, en plaçant un décor ou en prenant les commandes du train. Les rails doivent permettre aux trains **BRIO World** de rouler sans blocage ni déraillement. La [locomotive rouge BRIO 33592](docs/catalogue/train-brio.md) est proposée pour les premiers essais. La compatibilité des pièces imprimées reste à vérifier sur du matériel réel.

**État du projet :** prototype web d’**Edikabe**. L’éditeur 3D permet d’assembler six références et de faire rouler un train miniature. Le schéma ci-dessous reste une illustration en 2D.

## Essayer l’éditeur

Avec [Mise](https://mise.jdx.dev/) et un navigateur compatible WebGL 2, depuis la racine du dépôt :

```sh
mise trust    # première utilisation, après lecture de mise.toml
mise install  # installe la version de Node.js fixée pour le projet
mise run dev
```

Ouvrir l’adresse locale indiquée par Vite. La tâche de développement installe automatiquement les dépendances npm à partir de `package-lock.json`. Les fichiers STL et le PDF locaux ne sont pas nécessaires.

1. **Terminer le tour du lac.** Toucher un **+** sur le plateau, choisir la **Droite de 108 mm** et appuyer sur **Poser**. Répéter une fois : la dernière pièce choisie est proposée en premier. Appuyer sur **Jouer**.
2. **Inventer un circuit.** Dans **Circuits**, choisir **Plateau vide**, puis toucher le **+** central pour ouvrir le catalogue. Choisir une pièce pour en voir l’aperçu. **Orienter** parcourt les assemblages possibles, y compris les deux faces des pièces réversibles. Un obstacle signalé en rouge empêche la pose. **Changer** rouvre le catalogue au même endroit et **Annuler** ferme le menu sans toucher au réseau.
3. **Corriger.** Toucher un rail posé pour le retirer ou faire partir le train de là. **Annuler** et **Rétablir** fonctionnent aussi après avoir vidé le plateau.
4. **Explorer.** Passer de **3D** à **Dessus**, faire glisser le tapis, zoomer avec la molette ou deux doigts. En 3D, faire pivoter avec le bouton droit ou deux doigts. Dans **Circuits**, essayer **Le grand huit**.
5. **Préparer une commande.** Appuyer sur **Commander** (icône panier) pour voir la liste des rails posés, regroupés par référence. Décocher les modèles déjà disponibles ou diminuer les quantités. **Valider la liste** ouvre le récapitulatif. Revenir avec **Modifier** ou choisir **Confirmer la commande** pour créer un bon local numéroté.

**Aucune commande réelle n’est envoyée et aucun paiement n’est effectué.** Les bons sont consultables via **Commander → Commandes** jusqu’au rechargement de la page. Pour en conserver une copie, télécharger le CSV. Le choix des quantités ne modifie pas le circuit. Chaque aiguillage est compté comme une seule pièce, mécanisme et éventuels raccords compris.

Le train repart en marche arrière en bout de voie et privilégie la voie directe en arrivant par le tronc d’un aiguillage. C’est une animation sur les axes des rails, pas une simulation mécanique. **Recharger la page réinitialise le circuit.** Il n’y a pas encore de sauvegarde du tracé, d’inventaire familial ni d’export pour l’impression.

| Tâche Mise | Effet |
| --- | --- |
| `mise run install` | Installer les dépendances npm si nécessaire. |
| `mise run dev` | Démarrer Vite avec rechargement à chaud. |
| `mise run check` | Vérifier les types TypeScript. |
| `mise run build` | Vérifier les types et compiler le site dans `dist/`. |
| `mise run preview` | Compiler et servir localement le résultat. |

Pour comparer les dispositions du catalogue sur ordinateur, ouvrir `/?variant=A` en développement et utiliser les flèches gauche/droite : **A** grille, **B** bandeau, **C** liste avec quantités posées. Les trois menus s’ouvrent au niveau du **+**. Changer de disposition conserve le réseau.

### Publication de la démo

À chaque push sur `main`, [GitHub Actions](.github/workflows/pages.yml) utilise Mise pour installer les outils, vérifier les types et compiler la démo. Seul `dist/` est déployé sur [GitHub Pages](https://edikabe.github.io/my-little-track-builder/). Le déploiement peut aussi être lancé manuellement depuis l’onglet **Actions** du dépôt.

Les ressources utilisent des chemins relatifs. La démo inclut les [licences des dépendances](https://edikabe.github.io/my-little-track-builder/THIRD_PARTY_LICENSES.txt). La compilation ne conserve du catalogue que les données utiles à l’éditeur. Les STL et le PDF de référence restent hors du dépôt et du site.

## Le premier circuit : le huit

![Un petit train rouge parcourt un huit autour d’un étang et d’une maisonnette. Les deux boucles partagent un croisement à niveau.](docs/le-huit.svg)

Le train passe deux fois par le centre à chaque tour, dans deux directions différentes. Au croisement, il continue tout droit : impossible de tourner à 90° comme à un carrefour. Ce circuit permet donc de tester à la fois la fermeture des boucles et le trajet de la locomotive, sans avoir à actionner d’aiguillage.

### Exemple : préparer la boîte pour le huit

Pour ce tracé de **17 pièces**, imaginons une famille qui possède déjà le croisement, les quatre droites et huit courbes utilisables dans les deux sens.

| Pièce | Nécessaires | Dans la boîte | Manquantes |
| --- | ---: | ---: | ---: |
| Croisement à 90° | 1 | 1 | 0 |
| Droite de 65 mm | 4 | 4 | 0 |
| Courbe à 45°, rayon d’axe 110 mm | 12 | 8 | **4** |

Le parent peut alors modifier le tracé pour utiliser uniquement son stock ou garder le huit et prévoir quatre courbes supplémentaires. Ces quantités illustrent le fonctionnement attendu de l’éditeur, pas le contenu d’un coffret BRIO.

## Du plan au tapis

Voici le parcours envisagé pour l’éditeur sur ordinateur et tablette.

1. **Préparer l’espace.** Indiquer la taille du tapis ou de la table, puis partir d’un plan vierge ou d’un circuit comme le huit. Afficher l’encombrement réel du tracé au fil de la construction.
2. **Choisir les pièces.** En mode **Ma boîte**, proposer uniquement les pièces encore disponibles. En **Création libre**, laisser le parent expérimenter et compter les pièces manquantes par référence.
3. **Dessiner le réseau.** En vue du dessus, sélectionner un rail illustré et prévisualiser son emplacement. Les raccords compatibles s’alignent automatiquement. On peut retourner une courbe, déplacer une pièce ou annuler la dernière action.
4. **Vérifier le parcours.** Signaler les raccords ouverts, les chevauchements et les sorties de la zone de jeu. Distinguer une impasse volontaire, par exemple une voie de garage, d’une interruption sur le parcours choisi.
5. **Faire circuler le train.** Démarrer, arrêter ou changer la vitesse de la locomotive. Passer de la vue d’ensemble à la caméra de poursuite ou à la vue depuis la cabine. Avec les aiguillages, choisir la prochaine direction.
6. **Construire ensemble.** Enregistrer le circuit, retrouver le plan de montage et préparer les rails à sortir de la boîte. Conserver l’inventaire d’un circuit à l’autre et l’enrichir au fil des achats et des impressions.

## Direction artistique et commandes

La première version prend la forme d’une **maquette cartoon, colorée et mignonne** : locomotive rouge aux formes arrondies, gare, arbres et étang. Les décors proches d’une voie s’effacent pour ne pas gêner la construction.

- **Pour le parent :** une vue du dessus lisible, des dimensions précises et un compteur de pièces accessibles sans quitter le plan.
- **Pour l’enfant :** de grands boutons illustrés, des gestes simples utilisables au doigt ou à la souris et une action « Annuler » toujours visible. Pas besoin de savoir lire pour lancer le train.
- **Pour les deux :** montrer où une pièce peut s’emboîter avec sa silhouette et un symbole, sans se fier uniquement à la couleur.

## Socle technique

| Technologie retenue | Rôle |
| --- | --- |
| [Three.js](https://threejs.org/) | Afficher la maquette 3D, sélectionner les pièces dans la scène, animer le train et gérer les caméras. |
| [TypeScript](https://www.typescriptlang.org/) | Décrire les pièces, calculer les raccordements et les parcours, comparer le réseau à l’inventaire. |
| [Vite](https://vite.dev/) | Lancer le serveur de développement et produire la version web distribuable. |

Le calcul du circuit doit pouvoir être testé sans afficher la scène 3D. Une référence du **catalogue** décrit les dimensions, les raccords orientés, les trajets autorisés, le visuel et les éventuels fichiers de fabrication. Le **réseau** indique où chaque exemplaire est posé. L’**inventaire** indique combien d’exemplaires la famille possède. Poser un rail sur le plan ne modifie donc pas le stock réel.

Dans `src/prototype/`, `reseau.ts` instancie les références de [pieces.json](docs/catalogue/pieces.json), aligne les raccords et crée les circuits d’exemple. `train.ts` suit les trajets de chaque exemplaire, sans dépendance au rendu. `rails.ts` construit les volumes à partir des faces et des axes de voie, et contrôle le recouvrement des corps hors tenons. Le huit sert de cas de vérification : la locomotive doit traverser le centre deux fois par tour et revenir au point de départ dans le même sens.

## Pièces physiques et fabrication

### Catalogue des pièces de référence

[![Les trois pièces étudiées : croisement à 90°, aiguillage court et aiguillage mécanique à trois voies.](docs/catalogue/planche.svg)](docs/catalogue/README.md)

**[Consulter les fiches et les mesures](docs/catalogue/README.md)** · [Lecture des plans de McMaven](docs/catalogue/source-profil.md) · [Données des raccords et des trajets](docs/catalogue/pieces.json) · [Vocabulaire](GLOSSARY.md)

**Nos rails auront un entraxe nominal de 25 mm**, des droites aux aiguillages. Le [profil cible et sa coupe cotée](docs/catalogue/README.md#profil-cible) prévoient une section de 40 × 12 mm. Les profils P40 et P39 décrivent uniquement les quatre STL du dossier local `analyse-pieces-brio/`. Leurs mesures sont conservées pour comparaison. La compatibilité avec les trains BRIO World reste à tester sur les pièces imprimées.

### Dimensions du huit à valider

La droite et la courbe simples existent dans l’éditeur, mais leurs versions imprimables restent à concevoir. En interprétant les coordonnées des STL en millimètres, le croisement mesure 90 mm entre faces de raccordement, hors tenons. La déviation de l’aiguillage court donne un rayon d’axe de 110 mm. Du centre du croisement au début du virage, on obtient donc **45 mm + 65 mm = 110 mm**. Six courbes de 45° forment ensuite les 270° de chaque boucle. Chaque boucle relie un tenon du croisement à une encoche.

Avec des rails de 40 mm de large, le tracé ferait environ **1,48 m de long** et occuperait **57 × 26 cm** dans l’orientation du schéma, hors décors. Ce sont des hypothèses de conception, pas des cotes BRIO certifiées. Avant de fabriquer une série, comparer les raccords et les rainures à ceux d’un rail BRIO, imprimer un raccord d’essai, puis tester le passage du train en courbe et au croisement.

### À terme : compléter sa boîte

À partir de la liste des références manquantes, l’adulte pourra choisir entre **télécharger gratuitement les fichiers 3MF** pour imprimer chez soi et **commander les pièces imprimées** auprès d’un prestataire. Une référence de jeu pourra nécessiter plusieurs éléments imprimés, comme l’aiguillage mécanique.

Avant toute diffusion, documenter la provenance et les droits de chaque modèle en distinguant modification, redistribution numérique et vente d’impressions. Prévoir des modèles originaux si nécessaire. Pour un jouet, vérifier aussi la sécurité des pièces et des mécanismes pour l’âge visé, notamment les petits éléments détachables.
