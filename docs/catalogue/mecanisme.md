# Aiguillage à trois voies — mécanisme et raccords

**Sept éléments séparés : trois pièces de commande probables et quatre raccords identiques.** Le fichier [A] les présente côte à côte, tous posés à Z = 0, et non en position de fonctionnement. Cotes en mm supposés.

| Élément [A] | Qté | Cotes et indices de fonction |
| --- | ---: | --- |
| Cadre à crans | 1 | 43 × 32 × 6 ; pivot Ø 5,8 sur un fond de 1. Deux bras en zigzag portent un profil à trois creux, probablement pour maintenir les trois positions. |
| Levier | 1 | Encombrement 46,1 × 21,3 × 10 ; bras épais de 5, alésage Ø 6, moyeu Ø 15. Un ergot Ø 6 à 34,1 de l’axe permettrait la commande latérale ; la pointe ferait face aux crans. |
| Languette de guidage | 1 | Environ 41,6 × 19,9 après réorientation ; plaque épaisse de 2,7, hauteur totale 5,9. Son tenon à bout arrondi de 9 × 6 reprend la forme de l’empreinte du moyeu. |
| Raccord double mâle | 4 | Environ 34 × 11,5 × 12 ; deux têtes Ø 11,5 d’entraxe 22,5 reliées par un col de largeur 5,9. |

**Recoupement avec la voie [B].** Sous la voie, le logement de 43,1 × 32,2, profond de 6,3 et ouvert sur le côté, correspond au cadre. Le passage Ø 15,3 correspond au moyeu. Ces concordances suggèrent que le levier fait pivoter la languette au-dessus de la voie.

Les quatre extrémités de [B] sont **femelles** : logement Ø 13,5, ouverture 6,92, centre à 10,84 du bord. Les doubles têtes serviraient donc à joindre deux voies femelles, pas à actionner l’aiguillage. Voies identiques bord à bord, les centres seraient distants de 21,68, soit 0,82 de moins que l’entraxe du raccord. Le jeu autour des têtes peut absorber cet écart ; il n’impose pas un espace de 0,82 entre voies.

## Sources et méthode

STL binaires locaux dans `analyse-pieces-brio/3-path-mechanical_stls/` : **[A]** `obj_2_Assembly.stl` (10 964 triangles) ; **[B]** `obj_1_track.stl` (42 676 triangles). Regroupement par arêtes communes à coordonnées identiques, mesure des enveloppes et des coupes horizontales, ajustement de cercles aux sommets des arcs. Le STL ne précise ni l’unité ni le montage. Le mouvement, la tenue des crans et les jeux après impression restent à vérifier sur pièces.
