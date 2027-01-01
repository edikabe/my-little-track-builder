# Historique de My Little Track Builder

## 0.3.0-beta.1 — Attention au train !

**À essayer :** ouvrir **Le tour du lac**, toucher la chaîne bleue à côté du **+** et vérifier le tracé proposé. Après validation, comparer la place au sol et le budget dans **Commander**. La commande reste une simulation locale, sans paiement.

- **Modifier** remplace une pièce sur place et signale les raccords à défaire. **Relier** peut franchir une boucle à 45° et chercher depuis l’autre extrémité.
- Le plateau indique la largeur, la profondeur et la surface du rectangle englobant les rails. **Commander** distingue le coût du circuit complet de la sélection en crédits.
- Le **Générateur** propose des circuits, complète les tracés ouverts et agrandit le plateau. Les aperçus ne modifient pas le circuit avant validation.
- **Mon train** permet de composer cinq rames, dont le tramway T1. Chaque rame démarre et freine à son rythme.
- Les familles se promènent, les habitants rejoignent leurs destinations et les animaux réagissent au passage du train. La neige couvre la végétation et les berges. Le tracé des rivières et de leurs affluents varie avec le circuit.

- **Réglages → Univers** propose Village, Campagne, Ville, Périphérie et Montagne. Le choix reste indépendant du circuit et de la météo.
- De petites haltes et un réseau de routes avec allées et passages souterrains desservent les quartiers. Voitures, cyclistes et trottinettes circulent sur la maquette.
- Sur les quais et au bord des voies, les habitants lisent ou jouent avec un moulin à vent. Ils se tournent vers la rame dès son approche et ne saluent pas à chaque passage. Les animaux relèvent la tête et suivent la rame du regard, dans les deux sens.
- Des pistes cyclables séparées par une bande d’herbe bordent certaines rues, notamment près des gares. Les vélos et les trottinettes les empruntent en priorité.
- Les voitures descendent sous les rails par des rampes bordées de murets. Les véhicules ne disparaissent plus pour faire demi-tour, même sur la route du passage à niveau.
- **Réglages → Échelle du décor** agrandit ou réduit le paysage avec **−** et **+**, de 40 à 120 % par pas de 5 points. Le nouveau 100 % par défaut correspond au 200 % du premier essai. Les préférences précédentes sont reprises au cran le plus proche, indépendamment de la densité.
- Les vaches et leurs veaux, deux fois plus petits à réglage égal, ne sont plus en nombre fixe. Moutons, cochons et lapins les rejoignent selon l’univers, les voies posées et la densité du décor. À 0 %, les prés se vident.
- Renard et sanglier en Campagne ou en Montagne, loup en Montagne : au plus deux rencontres par circuit à la lisière des bois, loin des habitations.
- Des arbres, des fleurs et des maisons apparaissent autour du circuit à mesure qu’il s’étend. **Réglages → Densité du décor** ajuste leur nombre en direct, de 0 à 100 %. Le navigateur mémorise ce choix.
- **La route du village** propose une boucle de 12 rails avec un passage à niveau. Les feux rouges, les barrières et les deux voitures réagissent au passage de la rame dans les deux sens.
- **Orienter** (R) prévisualise les positions possibles d’un rail déjà posé sans le retirer. Les repères rouges annoncent les raccords perdus avant validation.
- Sur une **Droite** ou une **Longue**, **Passage** installe une route si ses abords sont libres. **Ôter route** laisse le rail en place. Le décor et le finisseur tiennent compte de la place réservée.
- **+ → Aventure** ajoute neuf familles et 45 références compatibles avec la trame d’origine. **Les trois arches** et **Le ruban rouge** permettent de choisir une voie sous un viaduc, de traverser des tunnels et de rouler sur un pont suspendu.
- **Pont → Ajuster** propose une ouverture et des extrémités selon le circuit, réglables avant la pose. La grande arche permet un passage à 45° si le gabarit est dégagé. Les six ponts d’origine restent compatibles.
- Le schéma de sauvegarde 2 conserve les passages. Les circuits et historiques du schéma 1 restent lisibles et sont convertis à la prochaine modification.
- **Circuits → Mes circuits** conserve plusieurs tracés nommés dans ce navigateur, en plus de la reprise automatique. Des miniatures permettent de les reconnaître et de les rouvrir pour les modifier. Le remplacement et la suppression demandent confirmation.
- Après **Démarrer**, monter en cabine avec **Conducteur** ou choisir une fenêtre avec **Passager** à bord du TGV M ou du régional. Revenir au **Plateau** ou appuyer sur **Échap** pour retrouver la vue précédente sans interrompre le trajet.
- Chaque rame a sa propre cabine, avec ses instruments et un essuie-glace sous la pluie. Le regard suit plus progressivement les virages et les pentes.
- Côté fenêtre, voyager avec l’ourson du TGV M ou le lapin photographe du régional. Les sièges et la tablette changent aussi avec la rame.
- **Poursuite** suit la rame de l’extérieur. **Cinéma** alterne trois plans, avec une commande **Plan suivant** utilisable même en pause.

## 0.2.1 — 27 décembre 2026 — Démarrage et zoom tactile

[Ouvrir la démo](https://edikabe.github.io/my-little-track-builder/)

- Au démarrage, une petite locomotive accompagne le chargement jusqu’au premier affichage complet du plateau.
- Sur écran tactile, le pincement et les doubles appuis n’agrandissent plus l’interface. Le zoom de la maquette reste disponible à deux doigts et avec les boutons **+** et **−**.

## 0.2.0 — 26 décembre 2026 — Aux commandes !

[Ouvrir la démo](https://edikabe.github.io/my-little-track-builder/) · [Feuille de route](https://github.com/edikabe/my-little-track-builder/blob/v0.2.0/ROADMAP.md)

**À essayer :** choisir **Circuits → Le petit pont**, puis **Mon train → La vapeur**. Toucher **Démarrer** et maintenir le bouton rouge pour faire siffler la locomotive.

- Le navigateur sauvegarde le circuit après chaque modification validée et restaure jusqu’à 20 étapes d’annulation et de rétablissement. Il retrouve aussi la dernière rame choisie. La visite guidée ne modifie ni le circuit enregistré ni la rame préférée.
- Une visite guidée propose quatre défis sur un lac d’essai, avec lecture facultative des consignes et retour au circuit initial.
- Le poste de conduite réunit **Mon train**, **Démarrer / Pause** et trois allures en bas à gauche. Sur le plateau, **Espace** démarre ou suspend le trajet.
- En marche, une manette règle la vitesse et un inverseur permet de rebrousser chemin. Les phares peuvent suivre la nuit ou être commandés manuellement. Chaque train a son avertisseur sonore, qui sonne tant que le bouton rouge reste enfoncé.

La sauvegarde locale utilise son premier format (schéma 1). La version 0.1.0 ne conservait pas le plateau. Les préférences existantes restent disponibles. Les circuits ne sont pas synchronisés entre appareils.

## 0.1.0 — 26 décembre 2026

Première version numérotée du prototype. [Ouvrir la démo](https://edikabe.github.io/my-little-track-builder/) dans un navigateur compatible WebGL 2, sans compte ni installation.

**À essayer :** choisir **Circuits → Le petit pont**, sélectionner **Neige**, toucher la lune puis **Jouer**. Les phares suivent la pente du pont et le train repasse sous l’arche au même endroit.

### Construire le circuit

- La gamme comprend 9 familles et 42 références sur une grille invisible de 50 mm. Les joints entre les pièces restent visibles sans écarter les rails.
- **Dévier** change la direction de chaque aiguillage, y compris les modèles en Y. **La grande boucle** et **Le petit pont** rejoignent les exemples du lac et du huit.
- **Relier** cherche comment raccorder deux extrémités, indique les arrivées possibles et montre le tracé avant la pose. **Ma boîte** permet de limiter cette recherche aux rails disponibles. Une seule annulation retire toute la liaison.
- Le cadrage reste stable pendant la construction. L’aide illustre les gestes tactiles et les commandes de la souris, dont les boutons de navigation peuvent être inversés. La poubelle demande confirmation avant de vider le plateau.

### Faire rouler le train

- **Mon train** propose quatre rames : le TGV M, la vapeur, le régional et le fret. Changer de rame conserve le circuit et le zoom.
- Le soleil, le temps couvert, la pluie et la neige se combinent avec le jour ou la nuit. Les phares, les voitures voyageurs, les maisons, la gare et les lampadaires s’éclairent la nuit.
- Deux vaches et un veau se promènent et broutent. Les éléments du décor se déplacent pour laisser passer les voies dès l’aperçu.
- Le train conserve son sens de circulation lorsqu’il rejoint une boucle après un premier trajet différent.

### À savoir

Seules les préférences d’interface sont mémorisées dans le navigateur. Le circuit, le stock et les commandes simulées sont réinitialisés au rechargement. Les bons restent exportables en CSV. La compatibilité des rails imprimés avec les trains BRIO reste à vérifier sur du matériel réel.
