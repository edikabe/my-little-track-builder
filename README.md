# My Little Track Builder

**[Ouvrir la démo sur GitHub Pages](https://edikabe.github.io/my-little-track-builder/)** · Navigateur compatible WebGL 2, sans installation ni compte.

**Concevoir un circuit de train en 3D avec les rails de la maison, puis le construire ensemble sur le tapis.**

My Little Track Builder est le nom de travail d’un éditeur web destiné d’abord aux parents. Avant de sortir la boîte de rails, ils pourront répondre à trois questions : **le circuit tient-il dans l’espace disponible ? Le train peut-il faire un tour complet ? Avons-nous toutes les pièces ?**

L’enfant, autour de 5 ans, pourra participer en choisissant un virage, en plaçant un décor ou en prenant les commandes du train. Les rails doivent permettre aux trains **BRIO World** de rouler sans blocage ni déraillement. La [locomotive rouge BRIO 33592](docs/catalogue/train-brio.md) est proposée pour les premiers essais. La compatibilité des pièces imprimées reste à vérifier sur du matériel réel.

**État du projet :** bêta web d’**Edikabe** · [Nouveautés de la version 0.3.0-beta.1](CHANGELOG.md). L’éditeur 3D propose 18 familles de rails originaux sur une grille invisible de 50 mm. Les rainures sont espacées de **25 mm d’axe en axe**, y compris sur les aiguillages et les courbes.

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

### Composer son train

Dans **Mon train**, toucher **−** ou **+** sur la carte d’un train pour le raccourcir ou l’allonger. Son aperçu change aussitôt. On peut préparer plusieurs trains sans changer celui qui roule. Toucher la photo du train à faire rouler, ou fermer la galerie pour garder le train actuel avec sa nouvelle longueur.

- **TGV M** : de 1 à 8 voitures à deux niveaux entre les deux motrices. Les motrices ne comptent pas dans le nombre affiché.
- **La vapeur** et **Le fret** : de 0 à 8 wagons de rondins ou de conteneurs. À zéro, la locomotive roule seule.
- **Le régional** : de 1 à 8 voitures, y compris celles qui ont une cabine.
- **Le tramway T1** : de 3 à 8 caisses articulées, avec un seul pantographe.

Le navigateur retient le train choisi et la longueur de **chaque** modèle, indépendamment du circuit. Les essais pendant la visite guidée ne remplacent pas ces choix. Si la galerie indique **Rame raccourcie ici**, les véhicules de queue qui ne tiennent pas sur la voie restent au dépôt. Ils reviennent sur un trajet assez long, sans avoir à refaire le réglage.

### Piloter le train

En bas à gauche, à côté de **Mon train**, toucher **Démarrer** ou **Pause**. Sur le plateau, **Espace** fait la même chose. Quand un bouton a le focus, Espace active ce bouton. Le raccourci reste inactif pendant une construction, dans les menus et pendant la visite.

Toucher **×1** pour passer à **×1,5**, puis **×0,5**, puis revenir à la vitesse normale. Chaque rame conserve sa vitesse de base. On peut régler l’allure avant le départ ou en roulant, sans repartir du début.

Le **tramway** démarre et freine le plus vite, suivi du **régional**. Le **TGV M** monte progressivement en vitesse, la **vapeur** prend davantage son temps et le **fret** est le plus lourd. Avec **Pause**, la rame roule encore un peu avant de s’immobiliser. Relancer pendant le freinage lui fait reprendre de la vitesse sans arrêt complet.

Quand le train roule, un pupitre s’ouvre au-dessus de **Pause** :

- **Avant / Arrière** indique le sens demandé. Toucher l’inverseur pour freiner puis revenir sur ses pas, même après un aiguillage. La rame ralentit aussi avant le bout de voie et repart toute seule dans l’autre sens.
- La **manette jaune** règle les trois allures, comme le bouton de vitesse.
- **Phares** passe de **Auto** (suivre le jour et la nuit) à **Allumés**, puis **Éteints**. L’éclairage des voitures et du village reste lié à la nuit.
- Le **bouton rouge** actionne la cloche du tramway, le sifflet de la vapeur ou le klaxon des autres rames si le navigateur prend en charge Web Audio. Maintenir le bouton enfoncé pour répéter le « ding-ding » ou prolonger le sifflet ou le klaxon. Au clavier, maintenir **Espace** ou **Entrée** quand le bouton rouge a le focus.

### Monter à bord

Choisir par exemple **Circuits → Le petit pont**, puis **Démarrer**. En bas du plateau, choisir une caméra :

- **Conducteur** : regarder la voie depuis la cabine. Toucher **Mon train** pour passer de l’écran du **TGV M** au volant de la **vapeur**, au levier à boule du **régional**, au pupitre en acier du **fret** ou à la console violette du **tramway**. Chaque poste indique l’allure, le sens et l’état des phares. Sous la pluie, deux balais essuient les vitres du régional, un seul balaie la baie du TGV M, du fret ou du tramway. Sur la vapeur, les gouttes ruissellent sur les vitres. La vue anticipe les virages et suit les pentes. En marche arrière, on reste face au nez de la locomotive.
- **Passager** : regarder par la fenêtre avec l’ourson à l’étage du **TGV M**, le lapin photographe dans le **régional** ou le chat et son ticket dans le **tramway**. **Autre côté** change de fenêtre. Sur une voie trop courte pour la voiture du TGV, ce choix disparaît. Le régional et le tramway accueillent des voyageurs dès la première voiture.
- **Poursuite** : suivre la rame de derrière et en hauteur. La caméra suit les virages sans se retourner en marche arrière.
- **Cinéma** : regarder passer le train depuis le bord de la voie, le suivre de trois quarts puis le survoler. **Plan suivant** change de plan même en pause. Quand la réduction des animations est activée sur l’appareil, le changement de plan est uniquement manuel.

**Pause** garde la caméra choisie. Les commandes de conduite, la météo et **Mon train** restent disponibles. Choisir la vapeur ou le fret depuis une fenêtre ramène en cabine. Pour retrouver le cadrage du plateau sans changer l’état de marche, toucher **Plateau** ou appuyer sur **Échap**.

### Construire et jouer librement

1. **Terminer le tour du lac.** Toucher un **+** sur le plateau, choisir la **Droite de 100 mm** et appuyer sur **Poser**. Répéter une fois : la dernière pièce choisie est proposée en premier. Ou, dès le premier **+**, choisir **Relier** et valider les deux pièces proposées. Appuyer sur **Démarrer**.
2. **Inventer un circuit.** Dans **Circuits**, choisir **Plateau vide**, puis toucher le **+** central pour ouvrir le catalogue. Choisir une pièce pour en voir l’aperçu. **Orienter** parcourt les assemblages possibles, y compris les deux faces des pièces réversibles. Un obstacle signalé en rouge empêche la pose. **Changer** rouvre le catalogue au même endroit et **Annuler** ferme le menu sans toucher au réseau.
3. **Corriger.** Toucher un rail posé, puis **Orienter** (ou **R**) pour parcourir ses positions possibles sans le retirer. L’aperçu donne la priorité aux raccords conservés. Les repères rouges signalent les raccords qui seront défaits : les autres pièces resteront en place. **Valider** enregistre une seule étape, **Annuler** ou **Échap** abandonne l’aperçu. Pour remplacer le rail sans le retirer au préalable, toucher **Modifier**, choisir une autre pièce et vérifier les raccords avant de valider. Le menu du rail permet aussi de le retirer ou de faire partir le train de là. Sur un aiguillage, **Dévier** change la direction indiquée par la flèche verte. La poubelle demande confirmation avant de vider le plateau. Même après **Tout retirer**, un seul **Annuler** restaure le circuit entier.
4. **Explorer.** Le **?** en haut à gauche illustre les commandes. Par défaut, glisser avec le bouton gauche pour déplacer le plateau et avec le droit pour tourner la vue en **3D**. La roue dentée **Réglages** permet d’inverser ces deux gestes sans changer le clic gauche de sélection. La molette règle le zoom. Sur écran tactile, glisser avec un doigt pour se déplacer, pincer pour zoomer ou glisser avec deux doigts pour tourner en 3D. En vue **Dessus**, la rotation est désactivée. Le zoom et la position restent fixes pendant les aperçus de pose, les poses, les retraits et les retours en arrière. Pour revoir tout le circuit, utiliser **Recentrer** sous le zoom. Dans **Circuits**, essayer **Le petit pont** : la rame monte sur le pont, puis repasse dessous au milieu de ce huit de 18 pièces.
5. **Choisir son train.** Toucher la vignette **Mon train** en bas à gauche pour [composer sa rame](#composer-son-train). À la première ouverture, le **TGV M** a une voiture à deux niveaux entre ses deux motrices. Pour transporter des conteneurs, choisir **Le fret** avec sa locomotive verte, blanche et grise inspirée des BB 27000 de Fret SNCF. Ouvrir la galerie suspend la marche ; la fermer reprend le trajet sans changer le circuit ni le zoom. Les trains ne comptent ni dans le stock ni dans les commandes de rails.
6. **Changer le temps et la lumière.** En haut à droite du plateau, près de **3D / Dessus**, toucher le symbole météo pour choisir **Soleil** (ou **Ciel clair** la nuit), **Couvert**, **Pluie** ou **Neige**. Toucher la **lune** pour passer du jour à la nuit et inversement. Les deux commandes sont indépendantes : changer de météo ne déplace pas la caméra et ne suspend pas le train.
7. **Préparer une commande.** Appuyer sur **Commander** (icône panier) pour voir la liste des rails posés, regroupés par référence. Décocher les modèles déjà disponibles ou diminuer les quantités. **Valider la liste** ouvre le récapitulatif. Revenir avec **Modifier** ou choisir **Confirmer la commande** pour créer un bon local numéroté.

**Place au sol.** Sous le nombre de pièces, lire la largeur et la profondeur en centimètres, puis la surface du rectangle en m². Le calcul inclut les espaces entre les voies, les tenons libres et les passages à niveau, mais pas de marge pour circuler autour du circuit.

**Budget en crédits.** Le tarif de chaque référence dépend de sa longueur et de sa complexité. Le coût du circuit complet reste fixe pendant la sélection. Le total de la commande suit les quantités choisies. À partir de 1 000 crédits, les totaux affichés sont arrondis à la centaine ; **≈** signale un arrondi. Les sous-totaux restent exacts.

**Aucune commande réelle n’est envoyée et aucun paiement n’est effectué.** Les bons sont consultables via **Commander → Commandes** jusqu’au rechargement de la page. Pour en conserver une copie, télécharger le CSV. Le choix des quantités ne modifie pas le circuit. Chaque aiguillage est compté comme une seule pièce, mécanisme et éventuels raccords compris.

Le train repart en marche arrière en bout de voie. En arrivant par le tronc d’un aiguillage, il emprunte la voie choisie. En venant d’une branche, il rejoint le tronc. L’aiguillage en Y offre deux virages à 45° sans voie directe. Dans **La grande boucle**, avec les réglages par défaut, il parcourt la partie haute puis tourne dans le huit : un circuit sans bout libre ne garantit pas que le train repasse par toutes les voies. C’est une animation sur les axes des rails, pas une simulation mécanique.

### Générer en un clic

Ouvrir le **Générateur** dans la barre du jeu, à côté de **Circuits**. Sur un plateau vide, le premier aperçu apparaît directement. Sinon, **Surprends-moi !** propose un circuit complet, sans réglages ni limite liée au stock. Il combine virages, diagonales, croisements, ponts et parfois plusieurs itinéraires. Il compare les formes aux douze dernières idées pour varier les trajets. Le décor s’adapte aux rails, sans changer l’univers, la météo ou la rame sélectionnés.

Le panneau propose aussi une action selon le tracé affiché :

- **Complète** sur un tracé ouvert. Essayer sur le lac de départ ou après avoir posé un seul rail. Les pièces existantes restent en place, les ajouts sont verts. Contrairement à **Relier**, la recherche vise l’ensemble du circuit, pas seulement deux extrémités.
- **Agrandis** sur un circuit fermé. Essayer sur **Le grand huit** : la voie verte peut partir d’un côté et rejoindre l’autre. Deux aiguillages orange remplacent des droites ou des virages. Leur réglage initial garde l’ancien trajet. Après adoption, toucher un de ces aiguillages puis **Dévier** pour explorer la nouvelle voie.

**Agrandis** ajoute un itinéraire au circuit affiché, même sur un aperçu. En répétant l’action, on peut relier des branches éloignées, explorer de nouveaux espaces ou franchir une voie sur un pont. **Encore !** repart du même circuit et essaie aussi de changer les deux raccordements : on compare les déviations au lieu de les cumuler. Les flèches et les miniatures retrouvent les idées sans recalcul. **Mon plateau** revient au circuit en cours sans effacer ces idées.

**Je le garde !** adopte le tracé en une seule étape, même après plusieurs détours. Le panneau reste ouvert sur ce nouveau plateau : on peut l’agrandir, inventer un autre circuit, **Annuler** une adoption ou **Démarrer le train**. La croix ou **Échap** ferme le générateur et abandonne seulement l’aperçu en cours. **Circuits** reste dédié aux copies nommées et aux exemples.

Les propositions utilisent les raccords du catalogue et les contrôles d’obstacles de l’éditeur. Elles doivent être bouclées et leurs voies accessibles au train en jouant avec les aiguillages. Le générateur ne modifie pas **Ma boîte**. La recherche est bornée : **Complète** traite jusqu’à huit bouts libres et tente au plus six liaisons, avec une temporisation d’une seconde ; **Agrandis** privilégie les raccordements éloignés par le rail et sur le plateau. Il essaie au plus 24 assemblages par recherche et garde les tracés proches des voies existantes en secours. Une recherche infructueuse ne modifie rien et n’exclut pas d’autres solutions.

### Passages à niveau automatiques

Pour essayer, ouvrir **Circuits → La route du village**, puis **Démarrer**. Sur cette boucle de 12 rails, le passage ne crée pas de voitures : un habitant doit avoir une raison de traverser. Avec les réglages par défaut, la route intérieure est une impasse sans bâtiment. Essaie **Village**, densité **50 %**, échelle **50 %** pour relier les deux quartiers. À l’approche du train, les feux rouges clignotent et les demi-barrières descendent. Les voitures déjà engagées terminent leur traversée. Les autres attendent que le dernier wagon ait dégagé la route et que les barrières soient relevées. Essayer aussi en marche arrière. **Pause** ralentit le train jusqu’à l’arrêt, pas les habitants. Avec la réduction des animations, les feux restent fixes pendant l’alerte et les voitures restent garées.

Pour équiper son propre circuit, toucher une **Droite** ou une **Longue** déjà posée, puis **Passage**. Si la route empiète sur un autre rail ou un autre passage, la commande est désactivée. Toucher la route ou le rail puis **Ôter route** pour conserver la voie sans les barrières. **Retirer** supprime le rail et sa route. Ces opérations sont annulables. La route est un accessoire de la maquette : elle ne consomme pas de rail supplémentaire et ne figure pas dans les commandes de pièces.

### Retrouver son circuit

**Chaque modification validée enregistre le plateau dans ce navigateur**, même un changement d’aiguillage, une liaison, un changement de circuit ou un vidage. Recharger la page retrouve le tracé et jusqu’à 20 étapes dans chaque sens (**Annuler** et **Rétablir**). Les aperçus et la visite guidée ne remplacent jamais le plateau. Le train revient à l’arrêt et la vue est recentrée.

### Mes circuits

1. Ouvrir **Circuits** (icône carte sur petit écran), donner un nom au plateau et toucher **Enregistrer**. La liste montre les tracés les plus récents en premier, avec leur miniature, le nombre de pièces et la date.
2. Toucher un tracé pour le rouvrir dans l’éditeur. Comme pour les exemples, **Annuler** ramène au plateau précédent. Seuls les rails validés, les aiguillages et les passages font partie de la copie, pas l’aperçu ni l’historique.
3. Après une modification, **Enregistrer** sous le même nom puis **Remplacer** met à jour la copie. Un autre nom garde les deux versions. La reprise automatique du plateau ne modifie jamais les copies nommées.
4. Toucher la poubelle à côté d’un nom puis **Supprimer** pour retirer uniquement cette copie. Le plateau et les autres circuits ne changent pas.

Les circuits restent dans ce navigateur, à la même adresse (protocole, hôte et port). Il n’y a pas de synchronisation entre appareils. Effacer les données du site supprime le plateau et les copies. Un avertissement signale un stockage indisponible, une sauvegarde illisible ou un conflit avec un autre onglet. Le stock et les commandes ne sont pas conservés après rechargement.

### Vérifier le prototype

| Tâche Mise | Effet |
| --- | --- |
| `mise run install` | Installer les dépendances npm si nécessaire. |
| `mise run dev` | Démarrer Vite avec rechargement à chaud. |
| `mise run check` | Vérifier les types, les cotes des rainures, les assemblages et les parcours. |
| `mise run build` | Vérifier les types et compiler le site dans `dist/`. |
| `mise run preview` | Compiler et servir localement le résultat. |

Pour vérifier le zoom tactile, lancer `node tests/zoom-tactile.mjs http://127.0.0.1:5174/` en adaptant l’adresse au serveur Vite. Le test ouvre un profil temporaire de Chrome (ou de Chromium, chemin configurable avec `CHROME`) et simule un pincement sur les commandes, sur leur marge et sur le plateau, puis deux appuis rapides sur **+**. Seule la maquette doit être agrandie.

Pour contrôler le zoom en conditions réelles, ouvrir `/tests/zoom.html` sur le serveur de développement. Ce [test navigateur](tests/zoom.html) contrôle le cadrage en 3D et en vue du dessus après une pose, une annulation, un rétablissement, l’aperçu d’un pont hors champ et l’inversion des boutons de la souris. Il vérifie aussi que l’aide s’adapte à ce réglage et que les changements d’échelle et de densité du décor, de météo et de lumière, la confirmation du vidage et la restauration du circuit préservent le cadrage. Il est indépendant des tests Node et n’est pas livré avec la démo.

Le [test d’orientation](tests/orienter.html) vérifie la prévisualisation, l’avertissement de déconnexion et l’historique sur un rail déjà posé.

Le [test de sauvegarde](tests/sauvegarde.html) recharge le plateau après une pose, une annulation, un rétablissement, une visite, un vidage et le chargement du village. Le [test de Mes circuits](tests/mes-circuits.html) vérifie les copies nommées, leur réouverture, l’édition, les confirmations et les conflits de stockage. Ces tests utilisent des emplacements distincts de ceux du joueur.

Le [test du générateur](tests/generateur.html) vérifie l’accès direct, les trois actions dans un même panneau, les aperçus, l’agrandissement avant et après adoption, l’annulation, la reprise du train et la sauvegarde sans écrasement des copies nommées.

Le [test du poste de conduite](tests/conduite.html) vérifie le raccourci Espace, la manette, le sens de marche, les modes de phares, le choix de l’avertisseur et la disposition des commandes sur huit formats d’écran. Ouvrir `/tests/conduite.html`.

Le [test de fluidité](tests/fluidite.html) simule les rafraîchissements de l’écran. Il vérifie que le décor visible reste animé à chaque image, même après **Pause**, et que le plateau cesse de se redessiner quand les animations sont réduites et le train à l’arrêt.

Le [test des caméras du train](tests/embarquement.html) vérifie les cinq pupitres, les trois compartiments, le changement de fenêtre, la poursuite, les plans cinéma, la pause, la galerie, le retour au cadrage précédent et les commandes sur neuf formats d’écran.

Le [test navigateur de la visite guidée](tests/visite.html) se lance de la même façon sur `/tests/visite.html`. Il termine les quatre défis puis interrompt une nouvelle visite pour vérifier la restauration du plateau, de l’historique, du cadrage et de l’aperçu en cours.

Pour comparer les dispositions du catalogue sur ordinateur, ouvrir `/?variant=A` en développement et utiliser les flèches gauche/droite : **A** grille, **B** bandeau, **C** liste avec quantités posées. Les trois menus s’ouvrent au niveau du **+**. Changer de disposition conserve le réseau.

### Publication de la démo

À chaque push sur `main`, [GitHub Actions](.github/workflows/pages.yml) utilise Mise pour installer les outils, vérifier les types et compiler la démo. Seul `dist/` est déployé sur [GitHub Pages](https://edikabe.github.io/my-little-track-builder/). Le déploiement peut aussi être lancé manuellement depuis l’onglet **Actions** du dépôt.

Les ressources utilisent des chemins relatifs. La démo inclut les [licences des dépendances](https://edikabe.github.io/my-little-track-builder/THIRD_PARTY_LICENSES.txt). Le site utilise seulement les paramètres de la gamme originale, pas les relevés des modèles locaux. Les STL et le PDF de référence restent hors du dépôt et du site.

## Une grille invisible, des pièces de longueur fixe

Le **+** adapte les références à la direction du rail. Une **Courte** franchit une case : 50 mm en ligne droite, 50√2 mm (environ 70,71 mm) en diagonale. Une **Droite** en franchit deux et une **Longue** trois. Les virages à 45° et les aiguillages se terminent aussi sur la grille. Les dimensions affichées sont arrondies, pas les calculs.

**Relie ici** indique une pièce qui raccorde deux extrémités en une pose. Si les deux bouts portent chacun un tenon, l’éditeur propose la variante à deux encoches. Deux encoches en vis-à-vis appellent la variante à deux tenons. Chaque variante a sa propre référence dans la commande. Aucun rail posé n’est étiré ou déplacé. Une voie bloquée ou deux bouts mal orientés peuvent toujours empêcher une fermeture.

### Le coffret Aventure

Pour finir **Le tour du lac** autrement, touche un **+**, choisis **Aventure → Tunnel** puis **Poser**. Le tunnel occupe les 200 mm laissés libres pour deux droites. Le menu revient sur le coffret du dernier choix ; **Classiques** retrouve les neuf familles d’origine.

![Les neuf pièces Aventure et leurs équivalences de raccords](docs/catalogue/aventure.webp)

Une épingle peut remplacer quatre virages successifs du même côté. Les **raccords** restent au même endroit et dans le même sens, pas forcément le bord du rail. Vérifie toujours l’aperçu : les murs du tunnel, une courbe plus large ou une pile du viaduc peuvent manquer de place. Voir les [équivalences sur la grille](docs/catalogue/README.md#coffret-aventure).

Dans **Circuits**, essaie deux nouveaux tracés fermés :

- **Les trois arches** : le train franchit le viaduc puis passe sous l’arche centrale. En vue **Dessus**, touche la première bretelle en remontant depuis le bas du circuit, puis **Dévier** pour prendre l’arche gauche. Remets-la tout droit et dévie la suivante pour prendre l’arche droite.
- **Le ruban rouge** : en vue **Conducteur**, traverse les tunnels et le pont suspendu. Le train repasse au croisement à 45° sur l’autre axe sans changer de voie. Pour essayer une variante, retire le pont suspendu et remplace-le par le viaduc sans déplacer les rails voisins.

[Voir les deux tracés](docs/catalogue/parcours.webp)

### Ajuster un pont

Avec **+ → Pont**, le jeu cherche d’abord un pont qui raccorde le second bout libre sans obstacle. Il privilégie ensuite la longueur et l’ouverture les plus petites qui conviennent. **Ajuster** permet de comparer l’ouverture et les plats de départ et d’arrivée avant de poser. **Auto** retrouve le choix proposé. Un aperçu rouge reste impossible à poser.

La grande ouverture accepte une droite décalée ou en biais à 45° si toute la voie passe sous la voûte. Sur l’axe, prévoir au moins 250 mm entre le départ et le centre du croisement à 45° : par exemple, laisser 500 mm entre les raccords pour un passage centré. Les plats s’allongent de zéro, un ou deux pas chacun, sans modifier la pente. Ce sont des [variantes de pièce](docs/catalogue/README.md), pas des rails étirés à la souris. **Relier** considère aussi le meilleur pont direct ou les variantes disponibles dans **Ma boîte**.

### Relier deux extrémités

Toucher la **chaîne bleue** à côté du **+** de départ, ou passer par **+ → Relier**. S’il ne reste qu’un seul autre bout libre, il est choisi automatiquement. Sinon, une **chaîne** marque le départ et le finisseur essaie chaque arrivée, de la plus proche à la plus éloignée. Les **…** indiquent une recherche en cours. Une **coche verte** signale un tracé trouvé, avec son nombre de pièces. Survoler la coche ou la sélectionner au clavier pour voir le trajet, puis cliquer ou toucher pour le choisir. Un **? gris** indique qu’aucun tracé n’a été trouvé : le toucher pour voir la raison ou ajuster **Ma boîte**. Chaque option est calculée avec le même stock disponible.

Le tracé vert est un aperçu : **Poser** ajoute toutes les pièces en une fois, **Annuler** l’abandonne. Une seule annulation après la pose retire tout le raccord. Pour voir une grande proposition sans perdre son zoom de travail par surprise, utiliser **Recentrer**.

Au clic sur **Relier**, une aide rappelle la marche à suivre. Cocher **Ne pas ré-afficher** puis toucher **OK j’ai compris** pour la masquer sur ce navigateur. Pour la relire, ouvrir **? → Revoir l’aide de Relier**. Pour la réactiver, utiliser **Réglages → Afficher l’aide de Relier**. Si le stockage local est disponible, le navigateur mémorise ce choix, l’inversion des boutons de la souris, la météo et le mode nuit et le circuit, mais pas le stock.

**Relier** peut franchir un virage classique, y compris au milieu d’un trajet. Le jeu vérifie que toute la portion sous le pont passe sous la voûte, avec une marge supplémentaire en courbe. Il essaie aussi les grandes ouvertures et, si la recherche atteint sa limite, repart de l’autre extrémité. Aucun rail posé n’est retiré.

Le [finisseur](src/prototype/relier.ts) cherche parmi les droites, virages et ponts, avec leurs variantes diagonales et leurs embouts réels. Les courbes Aventure peuvent aussi fermer un intervalle en une pose. Avec **Ma boîte**, les sept familles Aventure à deux bouts sont disponibles sur tout le trajet. Sans stock, le tunnel, le viaduc et le pont suspendu restent un choix manuel. Il évite les collisions avec le circuit et avec son propre tracé, sans déplacer l’existant ni utiliser une autre extrémité libre. Les aiguillages et croisements restent à poser manuellement. La recherche privilégie les trajets courts et les voies au sol. Elle s’arrête à 18 pièces par tracé et 2 400 étapes par essai ; un échec ne prouve pas qu’il n’existe aucune solution.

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
5. **Faire circuler le train.** Démarrer, arrêter ou changer la vitesse de la locomotive. Passer du plateau à la cabine, à la fenêtre d’une voiture voyageurs, à la poursuite ou au cinéma. Avec les aiguillages, choisir la prochaine direction.
6. **Construire ensemble.** Enregistrer le circuit, retrouver le plan de montage et préparer les rails à sortir de la boîte. Conserver l’inventaire d’un circuit à l’autre et l’enrichir au fil des achats et des impressions.

### Feuille de route

[Consulter la feuille de route](ROADMAP.md) pour les fonctionnalités réalisées, le poste de conduite en cours et les prochaines étapes, jusqu’aux essais des rails imprimés.

## Direction artistique et commandes

La maquette garde son style **cartoon, coloré et mignon** : trains aux formes arrondies, gare, arbres et étang. Les animaux apparaissent dans les prés libres à mesure que tu poses des rails. Au **Village**, tu peux croiser des vaches avec leur veau, des moutons, des cochons et des lapins. En **Campagne**, les animaux de la ferme sont plus fréquents. La **Montagne** accueille des moutons, des vaches et des lapins. En **Périphérie**, cherche les moutons et les lapins ; en **Ville**, seuls les lapins s’aventurent entre les immeubles.

**La météo des habitants.** Sous la pluie, le livre et le moulin laissent place à des parapluies. Les enfants sur l’herbe sautent dans les flaques, ceux du quai restent au sec. La neige fait apparaître des écharpes. À la tombée de la nuit, les promeneurs se rapprochent du côté de leur clairière le plus proche d’un bâtiment, puis disparaissent progressivement. Parents et enfants restent ensemble. Il reste des voyageurs sur les quais. Au matin, les promeneurs reprennent leur balade. Les déplacements sont symboliques : ils s’arrêtent avant les obstacles et ne vont pas de porte en porte.

**La vie du troupeau.** Par beau temps, le veau gambade et les animaux font des pauses du côté des arbres. Sous un ciel couvert, ils parcourent leur pré plus vite. Choisis **Pluie** : la mère et son veau se rapprochent, chacun dans son pré. Une vache sans veau se dirige vers le bord le plus proche d’un arbre ou d’une grange, s’il y en a. Sous la **Neige**, repère le foin et les petits nuages de vapeur. Touche la lune et attends sept secondes : les vaches se couchent. Une rame à proximité peut faire ouvrir les yeux au veau. Reviens au jour et au soleil pour les voir repartir. Ces changements de posture nécessitent les animations du décor.

**À la lisière des bois.** En **Campagne** et en **Montagne**, cherche une queue rousse à pointe blanche ou un sanglier qui fouille le sol. Le loup, lui, ne se montre qu’en **Montagne**. Ces animaux restent loin des maisons, des gares et des rues. Tu peux en croiser au maximum deux par circuit, toujours d’espèces différentes. Dans **Réglages → Voir de près**, touche le nom d’un animal présent pour cadrer son pré. **Recentrer** te ramène au circuit. Pour découvrir les trois espèces, règle l’échelle et la densité à 100 % : essaie **La grande boucle** et **Les trois arches** en Campagne pour le renard et le sanglier, puis **Le tour du lac** en Montagne pour le loup.

**Coucou au train !** Sur **Le tour du lac**, repère le livre de la casquette rouge et le moulin à vent du bonnet rose. Même à l’arrêt, le lecteur suit les lignes puis lève les yeux et l’enfant fait tourner les ailes de son moulin. Touche **Démarrer** et observe plusieurs allers-retours : en voyant la rame arriver, certains se tournent et font coucou, d’autres la suivent du regard ou restent absorbés par leur jeu. Les plus enthousiastes sautillent. Essaie aussi en marche arrière ! Les animaux lèvent la tête au passage des wagons. Même à l’arrêt du train, les vaches broutent, les moutons trottinent, les cochons fouillent l’herbe du groin et les lapins font des bonds.

Si la réduction des animations est activée sur l’appareil, les personnages, les animaux, les gouttes et les flocons restent immobiles. Le train roule toujours à la demande.

**Réglages → Univers** change le décor sans toucher au circuit. Le **Village** garde ses petites maisons colorées. En **Campagne**, les granges côtoient de grands champs de blé et des rangées de cultures vertes. Les sillons suivent les axes du plateau. La **Ville** ajoute des immeubles et des tours, la **Périphérie** des pavillons et la **Montagne** des chalets et des sapins entre les reliefs. Les rails ne sont pas déformés : les reliefs s’écartent du tracé.

**Un tour en tramway ?** Choisis **Réglages → Univers → Ville**, puis **Mon train → Le tramway**. Démarre la ligne **T1 · Centre-ville** et touche **Cinéma** pour voir les caisses violettes s’articuler dans les virages. La nuit, les fenêtres et les panneaux T1 s’éclairent. Le tramway emprunte les rails habituels, dans tous les univers. Changer de paysage ne remplace pas le train choisi.

**Au fil de l’eau.** Le tracé des rails détermine l’emplacement de l’étang et la présence d’un cours d’eau. Certains circuits n’ont que l’étang. Ailleurs, la rivière peut longer un bord du plateau, traverser la voie, se resserrer ou recevoir un ou deux affluents. Rouvre le même circuit avec les mêmes réglages pour retrouver le même paysage. Pour voir les confluences, essaie **Le grand huit** en **Montagne**, en vue **Dessus**, et dézoome.

Essaie **Le tour du lac** en **Ville** et dézoome un peu : suis les quais du canal jusqu’à la passerelle et cherche la péniche. La nuit, ses hublots et les lanternes s’allument. En **Village**, une passerelle en bois enjambe le ruisseau. La rivière serpente entre les champs en **Campagne**, s’élargit en bassins en **Périphérie** et devient un torrent écumant entre les rochers en **Montagne**.

Sur **La grande boucle**, regarde le train franchir l’eau. Le lit est creusé dans le tapis : là où une voie ou une rue le traverse, un petit pont plat la soutient sans changer la pente ni ajouter de pièce au circuit. Le tracé et les accessoires s’adaptent à la place disponible. Sur une berge libre, le pêcheur relève sa canne quand son bouchon s’agite. Regarde à côté du fil : un petit poisson orange bondit puis replonge dans un rond d’eau. Sur l’étang, deux canetons suivent leur parent entre les nénuphars.

**La vie de l’étang.** Avec au moins un rail posé et une densité d’au moins 25 %, zoome sur les nénuphars. Deux grenouilles sautent de feuille en feuille. Une libellule bleue et une autre couleur corail survolent les canetons. En vue **Dessus**, cherche les trois poissons sous les reflets : deux nagent ensemble et le troisième longe l’autre rive.

**Le moulin et la cascade.** Sur **Le tour du lac**, garde l’échelle à 100 % et la densité à 50 %. En **Village**, suis le ruisseau jusqu’au moulin aux volets verts. Ses douze pales tournent dans l’eau et ses fenêtres s’allument la nuit. En **Campagne**, cherche le moulin entre les parcelles que la rivière contourne. En **Montagne**, une cascade jaillit entre deux sapins et rejoint le torrent. Le moulin ou la cascade apparaît à partir de 25 % de densité, si la berge est dégagée.

**Le héron et l’écluse.** À partir de 25 % de densité, si la place le permet, un héron guette les poissons en **Montagne**. Sur **La route du village**, regarde son bec effleurer le courant à gauche de la cascade. En **Ville**, sur **Le tour du lac**, les portes de l’écluse pivotent près de la péniche. Les feux passent au vert après l’ouverture et au rouge avant la fermeture. La péniche reste amarrée et le niveau du canal ne change pas.

**Réglages → Échelle du décor** change la taille du paysage par rapport au train. Chaque appui sur **−** ou **+** enlève ou ajoute 5 points, de 40 à 120 %. **100 %** est la taille par défaut (200 % dans le premier essai). À **50 %**, les bâtiments retrouvent leur taille d’origine. Les vaches et le veau ont été réduits de moitié à tous les réglages. Les bâtiments, les arbres, les animaux, l’étang, le relief, les rues et leurs véhicules changent de taille. Le décor se replace si nécessaire pour dégager les voies. Le train, les rails, leurs passages à niveau et le zoom ne changent pas.

**Densité du décor** règle le nombre d’éléments de 0 à 100 % par pas de 5 %. À 0 %, il ne reste que le circuit et le train. Avec au moins un rail posé, l’étang apparaît à 15 %. Remonte la densité pour retrouver les mêmes prés. Sur **Le tour du lac** en **Village**, à l’échelle de 100 %, dézoome de quelques crans puis passe de 50 à 100 % de densité : d’autres vaches et leurs veaux apparaissent. Un rail en aperçu peut masquer une famille, mais ne fait pas apparaître d’animaux avant la pose. Les deux réglages agissent en direct, même en marche. Le navigateur mémorise l’univers (Village par défaut), l’échelle et la densité (50 % par défaut) indépendamment du circuit.

Dans **Réglages → Détails graphiques**, choisis **Élevé** (par défaut), **Équilibré** (sans ombres portées) ou **Éco** (sans ombres portées, avec un décor fixe). Sur les écrans haute densité, la résolution du plateau est plafonnée respectivement à ×2, ×1,5 et ×1. Le choix reste mémorisé sur cet appareil, sans modifier le circuit, le zoom ni la vitesse du train.

À chaque extension, les alentours se peuplent et de petites haltes peuvent apparaître le long des voies. Les allées des maisons et des gares débouchent sur un réseau de rues commun. Essaie **Circuits → La grande boucle** en vue **Dessus** et dézoome pour voir les quartiers à l’intérieur et à l’extérieur du tracé. Si une boucle fermée les sépare, le réseau utilise les passages à niveau disponibles. À défaut, là où il y a assez de place, la chaussée descend entre deux murets, passe sous les rails puis remonte. Zoome sur une rampe pour suivre la même voiture d’un quartier à l’autre. Les rues, les haltes et le relief sont décoratifs et ne comptent pas dans le stock.

Sur certaines rues, une **piste cyclable turquoise** marquée de petits vélos blancs longe la chaussée, séparée des voitures par une bande d’herbe. Les pistes privilégient les abords des gares et les grands axes dégagés. Elles sont plus fréquentes en ville qu’à la campagne. Pour en repérer une, essaie **Le tour du lac** en **Village** à **50 %**, devant la gare.

Chaque bâtiment résidentiel représente un logement et un habitant. Certains restent chez eux. Le même logement garde son voisin quand on change la densité ou qu’on rouvre le circuit. Chaque univers a sa propre population ; revenir à l’univers initial permet de retrouver ses voisins. Ce sont les identités qui se conservent, pas l’heure exacte de la journée.

Suis un habitant depuis sa porte : il rejoint à pied sa voiture, son vélo ou sa trottinette, emprunte les rues et les pistes disponibles puis se gare dans l’allée et entre dans le bâtiment. Les véhicules restent garés pendant le travail, le déjeuner ou les courses.

**En développement uniquement** (`npm run dev`), survole ou touche une maison ou un véhicule pour voir le portrait et l’activité du voisin. Ajoute `?bulles=0` à l’adresse de l’aperçu pour jouer sans ces fiches. Le jeu compilé les désactive toujours.

Repère les enseignes : pain sur fond rouge pour la boulangerie, roue dentée sur fond bleu pour l’atelier. Selon les adresses disponibles, un habitant peut acheter son pain en allant au travail ou sur le chemin du retour. Certains rentrent déjeuner, d’autres rejoignent une gare. Les cyclistes et les utilisateurs de trottinettes peuvent s’arrêter près du lac ou des prés. Ces journées raccourcies se déroulent indépendamment du train et du réglage jour/nuit.

Les trajets sont réservés pour éviter les collisions : un petit quartier peut rester tranquille. Seules les voitures empruntent les souterrains et les passages à niveau. Sans adresse accessible à desservir, une rue reste vide. La réduction des animations immobilise les véhicules.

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
