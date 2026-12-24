# Rails Clémence

Nom de travail · Projet privé d’**edikabe** · Phase de conception

Construire un circuit à l’écran, y faire rouler un petit train, puis refaire le même circuit sur le tapis avec les pièces de sa boîte.

## Le premier circuit : le huit

![Un petit train rouge parcourt un huit autour d’un étang et d’une maisonnette. Les deux boucles partagent un croisement à niveau.](docs/le-huit.svg)

Le train traverse le même croisement dans deux directions, sans avoir à manœuvrer d’aiguillage. C’est un premier test pour l’éditeur : les deux boucles doivent se fermer et le train doit toujours aller tout droit au centre. L’illustration est un schéma animé en 2D, pas une simulation mécanique.

| Pièce | Quantité | État |
| --- | ---: | --- |
| Croisement à 90° | 1 | STL de référence disponible en local |
| Droite de 65 mm | 4 | À concevoir, un exemplaire par branche du croisement |
| Courbe à 45°, rayon d’axe 110 mm | 12 | À concevoir, six par boucle, dans les deux sens de courbure |

**Pourquoi ces dimensions ?** En supposant les STL en millimètres, le croisement mesure 90 mm entre faces de raccordement, hors tenons. La sortie courbe de l’aiguillage court suggère un rayon de 110 mm. Avec 45 mm du centre du croisement à chaque face et une droite de 65 mm, on atteint les 110 mm nécessaires pour fermer chaque boucle par un arc de 270°. Chaque boucle relie un tenon du croisement à une encoche. Le tracé fait environ 1,48 m, pour un encombrement théorique de 57 × 26 cm avec des rails de 40 mm de large.

**Avant de fabriquer la série**, vérifier le format du train et des rails existants. Imprimer un raccord d’essai, vérifier le jeu des emboîtements et tester le passage du train en courbe et au croisement. Les cotes ci-dessus sont des hypothèses de conception, pas un plan de fabrication validé.

## Première version envisagée

1. **Construire.** Sur tablette ou ordinateur, choisir une pièce illustrée, toucher une extrémité compatible pour l’aimanter, la retourner ou annuler. Pas de coordonnées à saisir. Commencer par une vue du dessus.
2. **Jouer.** Lancer et arrêter le train, changer sa vitesse, passer de la vue d’ensemble à la poursuite ou à la cabine. Ajouter ensuite les aiguillages actionnables.
3. **Préparer la construction réelle.** Comparer le circuit à la boîte de pièces. En mode « Ma boîte », ne proposer que le stock restant. En mode libre, autoriser les pièces manquantes et en faire la liste. Par exemple, avec huit courbes utilisables sur douze, il reste quatre courbes à fabriquer.

Pour le rendu 3D, la piste envisagée est **Three.js**. Chaque référence du catalogue aura un visuel, des points d’emboîtement orientés, des trajets autorisés pour le train et un lien éventuel vers les fichiers de fabrication. Le stock appartient à l’utilisateur, pas au catalogue. Une pièce de jeu peut demander plusieurs éléments imprimés, comme l’aiguillage mécanique.

## Références locales

Le dossier `pieces-clemences/` n’est pas versionné. Il contient quatre fichiers pour trois références :

- `pieces-clemences/crossing_90_mf.stl` — croisement à niveau ;
- `pieces-clemences/2_way_switch_short_mf.stl` — aiguillage court, voie droite et déviation à 45° ;
- `pieces-clemences/3-path-mechanical_stls/obj_1_track.stl` et `pieces-clemences/3-path-mechanical_stls/obj_2_Assembly.stl` — voie et mécanisme de l’aiguillage à trois sorties.

## À terme : de l’écran au tapis

L’adulte pourrait télécharger gratuitement les pièces manquantes en **3MF** ou demander leur impression à un prestataire. Avant toute diffusion, documenter la provenance et les droits de chaque modèle, en distinguant modification, redistribution numérique et vente d’impressions. Prévoir des modèles originaux si nécessaire. Pour un jouet, vérifier aussi la sécurité des pièces et des mécanismes pour l’âge visé, notamment les petits éléments détachables.
