# Profil et raccords : lecture des plans de McMaven

Source : McMaven, *Notes on Wooden Train Track Dimensions*, 19 pages. Exemplaire consulté : `analyse-pieces-brio/doc-technique-rails.pdf`, conservé localement hors du dépôt. [Copie en ligne, p. 5](https://manuals.plus/m/ce7a4901b5dde596251b6986e26af5b48a4c01b0edac64b64978c26890b7e1fa.pdf#page=5).

**Portée des mesures (p. 4).** L’auteur a mesuré quelques exemplaires de chaque marque au pied à coulisse numérique et indique avoir arrondi ses mesures au quart de millimètre. Il ne dispose pas des plans d’usine. Les décimales des dessins ne constituent donc ni des tolérances ni une garantie de compatibilité.

## La rainure, du haut vers le bas

La figure 1 (p. 5, rail BRIO étudié) et la figure 15 (p. 15, conception imprimable de McMaven) donnent la même section de roulement. Sur une voie de **40 × 12 mm**, les axes sont espacés de **25 mm**, soit `(40 − 25) / 2 = 7,5 mm` du bord le plus proche. La [coupe du projet](profil-cible.svg) reprend ces cotes.

| Niveau | Profondeur depuis la surface | Z depuis la base | Largeur entre les flancs |
| --- | ---: | ---: | ---: |
| Ouverture | 0 mm | 12 mm | 8 mm |
| Changement de pente | 1,25 mm | 10,75 mm | 5,50 mm |
| Fond | 3 mm | 9 mm | 5 mm |

**Pourquoi la hauteur de chanfrein passe de 1,75 à 1,25 mm.** Le tableau initial reprenait la mention « 1.75mm chamfer » du texte p. 5 comme une hauteur verticale. Sur les deux dessins, les flèches de 1,75 mm relient le changement de pente au fond. On retient donc la lecture suivante pour le prototype :

- Le chanfrein supérieur descend de `3 − 1,75 = 1,25 mm`. Il avance aussi de `(8 − 5,50) / 2 = 1,25 mm` par côté, soit **45°** par rapport à la surface. Sa longueur oblique vaut environ 1,77 mm. Le texte ne précise pas si c’est cette longueur que désigne « 1.75mm ».
- Chaque flanc inférieur se resserre encore de `(5,50 − 5) / 2 = 0,25 mm` sur **1,75 mm** de hauteur. Il n’est donc pas vertical.
- À **Z = 10 mm**, niveau de comparaison des STL, la largeur théorique est `5,50 − (0,75 / 1,75) × 0,50 ≈ 5,29 mm`. Elle se compare aux **6 mm** du profil P40 et **5,79 mm** du P39, pas aux 8 mm de l’ouverture.

Les quatre **arêtes extérieures** du rail ont leur propre chanfrein, absent des deux dessins : l’auteur indique **1,25 mm** sur ses rails BRIO (p. 5) et **1 mm** sur sa variante imprimée (p. 15). Il ne s’agit pas du chanfrein des rainures. Les pages 9 à 14 traitent d’autres marques et ne définissent pas notre profil.

## Raccords : deux dessins, deux usages

Les figures 2 et 3 (p. 6) décrivent les pièces BRIO observées. Les figures 16 et 17 (p. 16) décrivent le compromis de McMaven pour s’emboîter avec plusieurs marques. Les deux colonnes sont des **références d’essai**, pas des paramètres d’impression approuvés. Cotes en mm, vues de dessus.

| Cote | BRIO observé · p. 6 | Variante imprimée · p. 16 |
| --- | ---: | ---: |
| Tenon : diamètre de tête | 11,50 | 12,25 |
| Tenon : largeur du col | 6 | 6,50 |
| Tenon : longueur du col jusqu’au cercle | 7 | 6,80 |
| Tenon : face → centre de la tête | 11,91 | 11,99 |
| Encoche : diamètre du logement | 13 | 13 |
| Encoche : largeur du passage étroit | 7 | 7,25 |
| Encoche : face → début du cercle au bord du passage | 5,50 | 5,60 |
| Encoche : face → centre du logement | 10,98 | 11 |
| Encoche : chanfreins latéraux à l’entrée | 0,75 × 0,75 | 1 × 1 |

**Contrôle axial, faces supposées jointives.** Avec les cotes p. 6, la saillie du tenon est `11,91 + 11,50 / 2 = 17,66 mm` et la profondeur de l’encoche `10,98 + 13 / 2 = 17,48 mm`. La différence de 0,18 mm est indicative compte tenu des arrondis. Ce calcul ne donne pas une tolérance d’impression.

Pour notre [croisement P40](README.md#profils-observés-dans-les-stl), le sens de la jonction compte :

- **Tenon P40 → encoche BRIO du dessin** : le tenon de 17,875 mm dépasse de près de **0,40 mm** la profondeur de 17,48 mm si les faces sont jointives.
- **Tenon BRIO du dessin → encoche P40** : il reste environ **0,59 mm** jusqu’au fond (`18,25 − 17,66`).

Le système dit « Vario » (p. 17–19) désigne le léger jeu angulaire qui aide à fermer un circuit. L’auteur montre que celui-ci varie selon la paire de raccords et le sens d’assemblage. Il ne donne pas d’angle maximal universel. Avant de fixer nos raccords, essayer les deux sens sur une droite BRIO, sans forcer, et contrôler le jeu, l’alignement des rainures et le roulage. Ne pas ajouter automatiquement les écarts calculés aux longueurs de l’éditeur.

## Repères pour le catalogue

Les planches des pages 7 et 8 donnent des familles de pièces, pas des plans de fabrication. La p. 7 recense notamment des droites de **54, 72, 108, 144 et 216 mm**. La p. 8 reproduit un tableau de 2000 avec certaines longueurs différentes et indique **46 mm entre les axes de deux voies parallèles**, à distinguer des 25 mm entre les deux rainures d’une voie.

La droite de **65 mm** du huit est une pièce sur mesure. Le « 90 mm » de la petite courbe E1 n’est pas une cote de rayon. Le rayon d’axe de 110 mm du huit vient de l’analyse de notre aiguillage court, pas du tableau du PDF.

## Autre comparaison : le dessin de Dave Barber

Dans [*Dimensions of train cars and track*, figure 3](http://tamivox.org/dave/train/traincar/index.html#trackspec) (2 décembre 2006), Dave Barber décrit un profil type de **40 × 12 mm** et de **3 mm** de profondeur. Ses rainures de 7 mm, sa bande centrale de 18 mm et ses rebords de 4 mm donnent aussi **25 mm** d’entraxe et **7,5 mm** du bord à l’axe. L’auteur précise que ce dessin ne reproduit pas une marque en particulier. Il ne sert donc pas à fixer la section détaillée de nos rainures.
