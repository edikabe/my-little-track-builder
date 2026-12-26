# My Little Track Builder

**[Ouvrir la démo sur GitHub Pages](https://edikabe.github.io/my-little-track-builder/)** · Navigateur compatible WebGL 2, sans installation ni compte.

**Concevoir un circuit de train en 3D avec les rails de la maison, puis le construire ensemble sur le tapis.**

My Little Track Builder est le nom de travail d’un éditeur web destiné d’abord aux parents. Avant de sortir la boîte de rails, ils pourront répondre à trois questions : **le circuit tient-il dans l’espace disponible ? Le train peut-il faire un tour complet ? Avons-nous toutes les pièces ?**

L’enfant, autour de 5 ans, pourra participer en choisissant un virage, en plaçant un décor ou en prenant les commandes du train. Les rails doivent permettre aux trains **BRIO World** de rouler sans blocage ni déraillement. La [locomotive rouge BRIO 33592](docs/catalogue/train-brio.md) est proposée pour les premiers essais. La compatibilité des pièces imprimées reste à vérifier sur du matériel réel.

**État du projet :** prototype web d’**Edikabe** · [Nouveautés de la version 0.2.1](CHANGELOG.md). L’éditeur 3D propose neuf familles de rails originaux sur une grille invisible de 50 mm. Les rainures sont espacées de **25 mm d’axe en axe**, y compris sur les aiguillages et les courbes.

## Essayer l’éditeur

**Pour un premier tour de nuit**, ouvrir la [démo](https://edikabe.github.io/my-little-track-builder/), choisir **Circuits → Le petit pont**, sélectionner **Neige** dans le menu météo et toucher la lune. Appuyer sur **Démarrer** pour suivre le train au-dessus puis au-dessous du pont.

**Pour lancer l’éditeur en local** avec [Mise](https://mise.jdx.dev/) et un navigateur compatible WebGL 2, depuis la racine du dépôt :

```sh
mise trust    # première utilisation, après lecture de mise.toml
mise install  # installe la version de Node.js fixée pour le projet
mise run dev
```

Ouvrir l’adresse locale indiquée par Vite. La tâche de développement installe automatiquement les dépendances npm à partir de `package-lock.json`. Les fichiers STL et le PDF locaux ne sont pas nécessaires.

### Visite guidée

Sur le lac de départ, toucher la petite locomotive **Visite guidée** en bas du plateau. On peut aussi lancer la visite à tout moment depuis **? → Aide**. Quatre défis permettent de poser un rail, de fermer la boucle avec **Relier**, de choisir et démarrer un train, puis d’allumer les phares et de faire tomber la neige.

Suivre la main et toucher les boutons entourés de jaune. La baguette **Montre-moi** actionne le bouton indiqué. Pour les enfants qui ne lisent pas encore, le haut-parleur active la lecture des consignes en français si le navigateur propose la synthèse vocale. Le son est désactivé au départ.

L’exercice se déroule sur un lac d’essai, sans utiliser le stock de **Ma boîte**. La croix ou **Échap** permet de quitter la visite en cours. À la fin, toucher **Mon circuit** pour retrouver son plateau, son cadrage, sa rame et son ambiance. Si le train roulait, il reprend son trajet.

### Piloter le train

En bas à gauche, à côté de **Mon train**, toucher **Démarrer** ou **Pause**. Sur le plateau, **Espace** fait la même chose. Quand un bouton a le focus, Espace active ce bouton. Le raccourci reste inactif pendant une construction, dans les menus et pendant la visite.

Toucher **×1** pour passer à **×1,5**, puis **×0,5**, puis revenir à la vitesse normale. Chaque rame conserve sa vitesse de base. On peut régler l’allure avant le départ ou en roulant, sans repartir du début.

Quand le train roule, un pupitre s’ouvre au-dessus de **Pause** :

- **Avant / Arrière** indique le sens actuel. Toucher l’inverseur pour revenir sur ses pas, même après un aiguillage. En bout de voie, la rame repart toute seule dans l’autre sens.
- La **manette jaune** règle les trois allures, comme le bouton de vitesse.
- **Phares** passe de **Auto** (suivre le jour et la nuit) à **Allumés**, puis **Éteints**. L’éclairage des voitures et du village reste lié à la nuit.
- Le **bouton rouge** fait retentir le sifflet de la vapeur ou le klaxon de la rame électrique, si le navigateur prend en charge Web Audio. Maintenir le bouton enfoncé pour prolonger le son, puis relâcher pour le laisser s’éteindre. Au clavier, maintenir **Espace** ou **Entrée** quand le bouton rouge a le focus.

### Construire et jouer librement

1. **Terminer le tour du lac.** Toucher un **+** sur le plateau, choisir la **Droite de 100 mm** et appuyer sur **Poser**. Répéter une fois : la dernière pièce choisie est proposée en premier. Ou, dès le premier **+**, choisir **Relier** et valider les deux pièces proposées. Appuyer sur **Démarrer**.
2. **Inventer un circuit.** Dans **Circuits**, choisir **Plateau vide**, puis toucher le **+** central pour ouvrir le catalogue. Choisir une pièce pour en voir l’aperçu. **Orienter** parcourt les assemblages possibles, y compris les deux faces des pièces réversibles. Un obstacle signalé en rouge empêche la pose. **Changer** rouvre le catalogue au même endroit et **Annuler** ferme le menu sans toucher au réseau.
3. **Corriger.** Toucher un rail posé pour le retirer ou faire partir le train de là. Sur un aiguillage, **Dévier** change la direction indiquée par la flèche verte. La poubelle demande confirmation avant de vider le plateau. Même après **Tout retirer**, un seul **Annuler** restaure le circuit entier.
4. **Explorer.** Le **?** en haut à gauche illustre les commandes. Par défaut, glisser avec le bouton gauche pour déplacer le plateau et avec le droit pour tourner la vue en **3D**. La roue dentée **Réglages** permet d’inverser ces deux gestes sans changer le clic gauche de sélection. La molette règle le zoom. Sur écran tactile, glisser avec un doigt pour se déplacer, pincer pour zoomer ou glisser avec deux doigts pour tourner en 3D. En vue **Dessus**, la rotation est désactivée. Le zoom et la position restent fixes pendant les aperçus, les poses, les retraits et les retours en arrière. Pour revoir tout le circuit, utiliser **Recentrer** sous le zoom. Dans **Circuits**, essayer **Le petit pont** : la rame monte sur le pont, puis repasse dessous au milieu de ce huit de 18 pièces.
5. **Choisir son train.** Toucher la vignette **Mon train** en bas à gauche. Le **TGV M** miniature, avec ses deux motrices et sa voiture à deux niveaux, est sélectionné à la première ouverture. Le navigateur retient ensuite la dernière rame choisie hors visite guidée, même sans modifier le circuit. La vapeur avec ses rondins, le régional et le fret ont chacun leur allure. **Le fret** associe un wagon porte-conteneurs à une locomotive électrique inspirée des BB 27000 de Fret SNCF, en livrée verte, blanche et grise. Ouvrir la galerie suspend la marche ; la fermer reprend le trajet sans changer le circuit ni le zoom. Sur une voie trop courte, les véhicules de queue sont masqués. Les trains ne comptent ni dans le stock ni dans les commandes de rails.
6. **Changer le temps et la lumière.** En haut à droite du plateau, près de **3D / Dessus**, toucher le symbole météo pour choisir **Soleil** (ou **Ciel clair** la nuit), **Couvert**, **Pluie** ou **Neige**. Toucher la **lune** pour passer du jour à la nuit et inversement. Les deux commandes sont indépendantes : changer de météo ne déplace pas la caméra et ne suspend pas le train.
7. **Préparer une commande.** Appuyer sur **Commander** (icône panier) pour voir la liste des rails posés, regroupés par référence. Décocher les modèles déjà disponibles ou diminuer les quantités. **Valider la liste** ouvre le récapitulatif. Revenir avec **Modifier** ou choisir **Confirmer la commande** pour créer un bon local numéroté.

**Aucune commande réelle n’est envoyée et aucun paiement n’est effectué.** Les bons sont consultables via **Commander → Commandes** jusqu’au rechargement de la page. Pour en conserver une copie, télécharger le CSV. Le choix des quantités ne modifie pas le circuit. Chaque aiguillage est compté comme une seule pièce, mécanisme et éventuels raccords compris.

Le train repart en marche arrière en bout de voie. En arrivant par le tronc d’un aiguillage, il emprunte la voie choisie. En venant d’une branche, il rejoint le tronc. L’aiguillage en Y offre deux virages à 45° sans voie directe. Dans **La grande boucle**, avec les réglages par défaut, il parcourt la partie haute puis tourne dans le huit : un circuit sans bout libre ne garantit pas que le train repasse par toutes les voies. C’est une animation sur les axes des rails, pas une simulation mécanique.

### Passages à niveau automatiques

Pour essayer, ouvrir **Circuits → La route du village**, puis **Démarrer**. Sur cette boucle de 12 rails, deux voitures traversent la voie. À l’approche du train, les feux rouges clignotent et les demi-barrières descendent. Les voitures déjà engagées terminent leur traversée. Les autres attendent que le dernier wagon ait dégagé la route et que les barrières soient relevées. Essayer aussi en marche arrière. **Pause** fige la circulation. Avec la réduction des animations, les feux restent fixes pendant l’alerte et les voitures restent garées.

Pour équiper son propre circuit, toucher une **Droite** ou une **Longue** déjà posée, puis **Passage**. Si la route empiète sur un autre rail ou un autre passage, la commande est désactivée. Toucher la route ou le rail puis **Ôter route** pour conserver la voie sans les barrières. **Retirer** supprime le rail et sa route. Ces opérations sont annulables. La route est un accessoire de la maquette : elle ne consomme pas de rail supplémentaire et ne figure pas dans les commandes de pièces.

### Retrouver son circuit

**Chaque modification validée enregistre le plateau dans ce navigateur**, même un changement d’aiguillage, une liaison, un changement de circuit ou un vidage. Recharger la page retrouve le tracé et jusqu’à 20 étapes dans chaque sens (**Annuler** et **Rétablir**). Les aperçus et la visite guidée ne remplacent jamais le plateau. Le train revient à l’arrêt et la vue est recentrée.

Un seul circuit est conservé par navigateur et par origine (protocole, adresse et port). Les adresses locale, réseau et publique ne partagent pas le même stockage. Effacer les données du site supprime le circuit. Un avertissement signale un stockage indisponible, une sauvegarde illisible ou un conflit avec un autre onglet. Le stock et les commandes ne sont pas conservés après rechargement.

| Tâche Mise | Effet |
| --- | --- |
| `mise run install` | Installer les dépendances npm si nécessaire. |
| `mise run dev` | Démarrer Vite avec rechargement à chaud. |
| `mise run check` | Vérifier les types, les cotes des rainures, les assemblages et les parcours. |
| `mise run build` | Vérifier les types et compiler le site dans `dist/`. |
| `mise run preview` | Compiler et servir localement le résultat. |

Pour vérifier le zoom tactile, lancer `node tests/zoom-tactile.mjs http://127.0.0.1:5174/` en adaptant l’adresse au serveur Vite. Le test ouvre un profil temporaire de Chrome (ou de Chromium, chemin configurable avec `CHROME`) et simule un pincement sur les commandes, sur leur marge et sur le plateau, puis deux appuis rapides sur **+**. Seule la maquette doit être agrandie.

Pour contrôler le zoom en conditions réelles, ouvrir `/tests/zoom.html` sur le serveur de développement. Ce [test navigateur](tests/zoom.html) contrôle le cadrage en 3D et en vue du dessus après une pose, une annulation, un rétablissement, l’aperçu d’un pont hors champ et l’inversion des boutons de la souris. Il vérifie aussi que l’aide s’adapte à ce réglage et que les changements de météo et de lumière, la confirmation du vidage et la restauration du circuit préservent le cadrage. Il est indépendant des tests Node et n’est pas livré avec la démo.

Le [test de sauvegarde](tests/sauvegarde.html) recharge le plateau après une pose, une annulation, un rétablissement, une visite, un vidage et le chargement du village. Il utilise un emplacement distinct du circuit du joueur.

Le [test du poste de conduite](tests/conduite.html) vérifie le raccourci Espace, la manette, le sens de marche, les modes de phares, le choix de l’avertisseur et la disposition des commandes sur huit formats d’écran. Ouvrir `/tests/conduite.html`.

Le [test navigateur de la visite guidée](tests/visite.html) se lance de la même façon sur `/tests/visite.html`. Il termine les quatre défis puis interrompt une nouvelle visite pour vérifier la restauration du plateau, de l’historique, du cadrage et de l’aperçu en cours.

Pour comparer les dispositions du catalogue sur ordinateur, ouvrir `/?variant=A` en développement et utiliser les flèches gauche/droite : **A** grille, **B** bandeau, **C** liste avec quantités posées. Les trois menus s’ouvrent au niveau du **+**. Changer de disposition conserve le réseau.

### Publication de la démo

À chaque push sur `main`, [GitHub Actions](.github/workflows/pages.yml) utilise Mise pour installer les outils, vérifier les types et compiler la démo. Seul `dist/` est déployé sur [GitHub Pages](https://edikabe.github.io/my-little-track-builder/). Le déploiement peut aussi être lancé manuellement depuis l’onglet **Actions** du dépôt.

Les ressources utilisent des chemins relatifs. La démo inclut les [licences des dépendances](https://edikabe.github.io/my-little-track-builder/THIRD_PARTY_LICENSES.txt). Le site utilise seulement les paramètres de la gamme originale, pas les relevés des modèles locaux. Les STL et le PDF de référence restent hors du dépôt et du site.

## Une grille invisible, des pièces de longueur fixe

Le **+** adapte les références à la direction du rail. Une **Courte** franchit une case : 50 mm en ligne droite, 50√2 mm (environ 70,71 mm) en diagonale. Une **Droite** en franchit deux et une **Longue** trois. Les virages à 45° et les aiguillages se terminent aussi sur la grille. Les dimensions affichées sont arrondies, pas les calculs.

**Relie ici** indique une pièce qui raccorde deux extrémités en une pose. Si les deux bouts portent chacun un tenon, l’éditeur propose la variante à deux encoches. Deux encoches en vis-à-vis appellent la variante à deux tenons. Chaque variante a sa propre référence dans la commande. Aucun rail posé n’est étiré ou déplacé. Une voie bloquée ou deux bouts mal orientés peuvent toujours empêcher une fermeture.

### Relier deux extrémités

Toucher le **+** de départ puis **Relier**. S’il ne reste qu’un seul autre bout libre, il est choisi automatiquement. Sinon, une **chaîne** marque le départ et le finisseur essaie chaque arrivée, de la plus proche à la plus éloignée. Les **…** indiquent une recherche en cours. Une **coche verte** signale un tracé trouvé, avec son nombre de pièces. Survoler la coche ou la sélectionner au clavier pour voir le trajet, puis cliquer ou toucher pour le choisir. Un **? gris** indique qu’aucun tracé n’a été trouvé : le toucher pour voir la raison ou ajuster **Ma boîte**. Chaque option est calculée avec le même stock disponible.

Le tracé vert est un aperçu : **Poser** ajoute toutes les pièces en une fois, **Annuler** l’abandonne. Une seule annulation après la pose retire tout le raccord. Pour voir une grande proposition sans perdre son zoom de travail par surprise, utiliser **Recentrer**.

Au clic sur **Relier**, une aide rappelle la marche à suivre. Cocher **Ne pas ré-afficher** puis toucher **OK j’ai compris** pour la masquer sur ce navigateur. Pour la relire, ouvrir **? → Revoir l’aide de Relier**. Pour la réactiver, utiliser **Réglages → Afficher l’aide de Relier**. Si le stockage local est disponible, le navigateur mémorise ce choix, l’inversion des boutons de la souris, la météo et le mode nuit et le circuit, mais pas le stock.

Le [finisseur](src/prototype/relier.ts) cherche parmi les droites, virages et ponts, avec leurs variantes diagonales et leurs embouts réels. Il évite les collisions avec le circuit et avec son propre tracé, sans déplacer l’existant ni utiliser une autre extrémité libre. Les aiguillages et croisements restent à poser manuellement. La recherche privilégie les trajets courts et les voies au sol. Elle s’arrête à 18 pièces par tracé et 2 400 étapes de recherche ; un échec ne prouve pas qu’il n’existe aucune solution.

**Ma boîte**, dans l’aperçu ou le message d’échec, limite uniquement les propositions de **Relier**. Pour chaque référence, saisir le total possédé, y compris les exemplaires déjà posés. Une case vide vaut zéro. **Utiliser ma boîte** relance la recherche en déduisant les exemplaires en place. Par exemple, sur le lac initial, quatre courtes de 50 mm suffisent à la place des deux droites de 100 mm. **Sans limite** revient à la création libre. Ni les aperçus ni les commandes ne changent les quantités. Ces réglages ne durent que le temps de la session.

**À essayer :** dans **Circuits → La grande boucle**, retirer la courte à deux encoches sur la ligne du haut. Toucher l’un des deux **+**, choisir **Courte** puis **Poser** : les 31 pièces forment de nouveau 33 jonctions. La ligne de 600 mm contient trois longues de 150 mm et trois courtes de 50 mm.

## Le premier circuit : le huit

![Un petit train rouge parcourt un huit autour d’un étang et d’une maisonnette. Les deux boucles partagent un croisement à niveau.](docs/le-huit.svg)

Le train passe deux fois par le centre à chaque tour, dans deux directions différentes. Au croisement, il continue tout droit : impossible de tourner à 90° comme à un carrefour. Ce circuit permet donc de tester à la fois la fermeture des boucles et le trajet de la locomotive, sans avoir à actionner d’aiguillage.

### Exemple : préparer la boîte pour le huit

Pour ce tracé de **17 pièces**, imaginons une famille qui possède déjà le croisement, les quatre droites et huit courbes, quatre de chaque variante.

| Pièce | Nécessaires | Dans la boîte | Manquantes |
| --- | ---: | ---: | ---: |
| Croisement diagonal à 90° | 1 | 1 | 0 |
| Courte diagonale de 50√2 mm | 4 | 4 | 0 |
| Virage à 45°, tenon côté diagonale | 6 | 4 | **2** |
| Virage à 45°, tenon côté axe | 6 | 4 | **2** |

Le parent peut alors modifier le tracé pour utiliser uniquement son stock ou garder le huit et prévoir quatre courbes supplémentaires. Ces quantités illustrent le fonctionnement attendu de l’éditeur, pas le contenu d’un coffret BRIO.

## Du plan au tapis

Voici le parcours envisagé pour l’éditeur sur ordinateur et tablette.

1. **Préparer l’espace.** Indiquer la taille du tapis ou de la table, puis partir d’un plan vierge ou d’un circuit comme le huit. Afficher l’encombrement réel du tracé au fil de la construction.
2. **Choisir les pièces.** En mode **Ma boîte**, proposer uniquement les pièces encore disponibles. En **Création libre**, laisser le parent expérimenter et compter les pièces manquantes par référence.
3. **Dessiner le réseau.** En vue du dessus, sélectionner un rail illustré et prévisualiser son emplacement. Les raccords compatibles s’alignent automatiquement. On peut retourner une courbe, déplacer une pièce ou annuler la dernière action.
4. **Vérifier le parcours.** Signaler les raccords ouverts, les chevauchements et les sorties de la zone de jeu. Distinguer une impasse volontaire, par exemple une voie de garage, d’une interruption sur le parcours choisi.
5. **Faire circuler le train.** Démarrer, arrêter ou changer la vitesse de la locomotive. Passer de la vue d’ensemble à la caméra de poursuite ou à la vue depuis la cabine. Avec les aiguillages, choisir la prochaine direction.
6. **Construire ensemble.** Enregistrer le circuit, retrouver le plan de montage et préparer les rails à sortir de la boîte. Conserver l’inventaire d’un circuit à l’autre et l’enrichir au fil des achats et des impressions.

### Feuille de route

[Consulter la feuille de route](ROADMAP.md) pour les fonctionnalités réalisées, le poste de conduite en cours et les prochaines étapes, jusqu’aux essais des rails imprimés.

## Direction artistique et commandes

La maquette garde son style **cartoon, coloré et mignon** : trains aux formes arrondies, gare, arbres et étang. Deux vaches et un veau se promènent et broutent de part et d’autre du circuit, même quand le train est à l’arrêt. Si la réduction des animations est activée sur l’appareil, les animaux, les gouttes et les flocons restent immobiles. Le train roule toujours à la demande.

Dès l’aperçu, les animaux, les maisons, la gare, l’étang, les arbres et les fleurs qui gênent la voie se déplacent vers un emplacement libre à proximité. Les animaux gardent assez de place pour marcher. Annuler l’aperçu ou la pose rétablit la disposition précédente.

Un trait brun suit les rainures et les flancs du bois à chaque jonction. Il permet de distinguer les pièces sans les écarter. Le même repère, en vert foncé, distingue les pièces d’un raccord en aperçu.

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

Dans `src/prototype/`, `gamme.ts` calcule les références à partir de [gamme.json](docs/catalogue/gamme.json). `reseau.ts` sélectionne les variantes, aligne les raccords et crée les circuits d’exemple. `train.ts` suit les trajets de chaque exemplaire, sans dépendance au rendu. `rames.ts` définit les modèles originaux en style jouet, les distances entre véhicules et leurs vitesses d’animation. Ce ne sont pas des reproductions à l’échelle. `rails.ts` construit les volumes à partir des faces et des axes de voie, et contrôle le recouvrement des corps hors tenons. Le huit sert de cas de vérification : la locomotive doit traverser le centre deux fois par tour et revenir au point de départ dans le même sens.

## Pièces physiques et fabrication

### Catalogue des pièces de référence

[![Les trois pièces étudiées : croisement à 90°, aiguillage court et aiguillage mécanique à trois voies.](docs/catalogue/planche.svg)](docs/catalogue/README.md)

**[Consulter les fiches et les mesures](docs/catalogue/README.md)** · [Lecture des plans de McMaven](docs/catalogue/source-profil.md) · [Données des raccords et des trajets](docs/catalogue/pieces.json) · [Vocabulaire](GLOSSARY.md)

**Nos rails auront un entraxe nominal de 25 mm**, des droites aux aiguillages. Le [profil cible et sa coupe cotée](docs/catalogue/README.md#profil-cible) prévoient une section de 40 × 12 mm. Les profils P40 et P39 décrivent uniquement les quatre STL du dossier local `analyse-pieces-brio/`. Leurs mesures sont conservées pour comparaison. La compatibilité avec les trains BRIO World reste à tester sur les pièces imprimées.

### Dimensions du huit

Les quatre bras du croisement et les quatre courtes mesurent chacun 50√2 mm. Chacun des douze virages comporte un arc de 45° de rayon 110 mm et deux segments tangents. Pour un tour complet, le train emprunte les deux axes du croisement et parcourt environ **1,96 m**. Le huit mesure environ **74 × 34 cm** dans la vue du dessus, hors décors. La grande boucle mesure **94 × 64 cm**.

Ces dimensions décrivent la maquette numérique, pas des cotes BRIO certifiées. Avant de fabriquer une série, comparer les rainures à celles d’un rail BRIO, imprimer un raccord d’essai, puis tester le roulement en courbe, sur les raccords, au croisement et aux aiguillages. Voir [la géométrie des rails modulaires](docs/catalogue/README.md#gamme-modulaire).

### À terme : compléter sa boîte

À partir de la liste des références manquantes, l’adulte pourra choisir entre **télécharger gratuitement les fichiers 3MF** pour imprimer chez soi et **commander les pièces imprimées** auprès d’un prestataire. Une référence de jeu pourra nécessiter plusieurs éléments imprimés, comme l’aiguillage mécanique.

Avant toute diffusion, documenter la provenance et les droits de chaque modèle en distinguant modification, redistribution numérique et vente d’impressions. Prévoir des modèles originaux si nécessaire. Pour un jouet, vérifier aussi la sécurité des pièces et des mécanismes pour l’âge visé, notamment les petits éléments détachables.
