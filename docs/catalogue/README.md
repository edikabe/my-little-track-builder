# Catalogue des pièces de référence

L’éditeur utilise la **[gamme modulaire](#gamme-modulaire)**, indépendante des maillages. Les fiches ci-dessous conservent les relevés d’origine pour comparaison.

**3 références de jeu · 4 fichiers STL · 2 profils observés · 1 profil cible.** Ce relevé décrit les modèles locaux fournis pour l’étude de la compatibilité avec les trains en bois BRIO. Les identifiants sont propres au projet : ce ne sont ni des références commerciales BRIO ni des cotes officielles.

![Vue de dessus à la même échelle : le croisement a deux tenons et deux encoches, le deux-voies deux tenons et une encoche, le trois-voies quatre encoches.](planche.svg)

[Relevé structuré des pièces et des raccords](pieces.json) · [Détail du mécanisme](mecanisme.md) · [Vocabulaire](../../GLOSSARY.md) · [Le circuit en huit](../../README.md#le-premier-circuit--le-huit)

## Quel rail choisir ?

| Référence interne | Usage | Trajets possibles sur la planche | Encombrement du corps, tenons inclus (X × Y × Z en mm) |
| --- | --- | --- | --- |
| **CRO-90** | Faire se croiser deux lignes sans changer de direction | A–B et G–D : 90 mm chacun | 107,88 × 107,88 × 12 |
| **AIG-2-108** | Ajouter une bifurcation courte, à gauche ou à droite en retournant la pièce | A–B : 108 mm ; A–G : 45° à gauche, rayon 110 mm | 66,51 × 125,88 × 12 |
| **AIG-3-144** | Choisir entre trois directions avec un mécanisme | A–B : 144 mm ; A–G et A–D : 45° de chaque côté, rayon 202 mm | 145,91 × 156,62 × 12 |

**Pour placer une pièce, utiliser les faces de raccordement, pas l’encombrement.** Un tenon entre dans la pièce suivante. Ajouter ses 17,875 mm à la longueur utile du croisement décalerait le circuit dès le premier raccord.

### CRO-90 · Croisement à niveau

Deux lignes droites se coupent à 90°, à 45 mm de chaque face. Le centre est partagé, mais ce n’est pas un aiguillage : le train arrivant par A ressort par B, jamais par G ou D. Seule la face supérieure est rainurée. Pour le huit, relier B à G et D à A par les deux boucles permet d’associer un tenon et une encoche de chaque côté.

### AIG-2-108 · Aiguillage court

Les rainures sont présentes sur **les deux faces**. En gardant l’encoche A en bas, retourner la pièce déplace la déviation de gauche à droite. C’est le même exemplaire dans la boîte. La courbe mesure environ **86,39 mm** sur son axe. Aucun sélecteur mobile n’apparaît dans ce fichier : il reste à tester quelle branche prend une locomotive en arrivant par A.

### AIG-3-144 · Aiguillage mécanique

Le corps seul présente **quatre encoches**. Les deux déviations mesurent environ **158,65 mm** chacune. Une seule face est rainurée ; le dessous reçoit le mécanisme. Les sept éléments du second fichier sont séparés : un cadre, un levier, une languette et **quatre raccords doubles mâles**. Ces derniers peuvent a priori relier deux encoches. Les compter à part évite de considérer à tort les quatre extrémités du corps comme des tenons fixes. Voir [les cotes et hypothèses de montage](mecanisme.md).

## Profil cible

**Entraxe de conception : 25 mm.** La coupe de travail suit les figures 1 et 15 de McMaven, dans `analyse-pieces-brio/doc-technique-rails.pdf`. Il s’agit de relevés indépendants sur quelques rails et non de spécifications d’usine. Voir la [lecture des plans et la comparaison des raccords](source-profil.md).

![Coupe de 40 × 12 mm et détail de la rainure : 8 mm en surface, 5,50 mm au changement de pente, 5 mm au fond.](profil-cible.svg)

| Cote nominale | Valeur |
| --- | ---: |
| Largeur totale | 40 mm |
| Épaisseur | 12 mm |
| Entraxe des rainures | **25 mm** |
| Distance de chaque bord à l’axe de la rainure la plus proche | 7,5 mm |
| Largeur de chaque ouverture en surface | 8 mm |
| Profondeur des rainures | 3 mm |
| Hauteur verticale du chanfrein supérieur, déduite | 1,25 mm |
| Angle du chanfrein par rapport à la surface, déduit | 45° |
| Largeur au changement de pente | 5,50 mm |
| Hauteur des flancs inférieurs | 1,75 mm |
| Largeur au fond | 5 mm |

**Position des rainures.** La largeur se décompose en `7,5 + 25 + 7,5 = 40 mm`. Sur une droite centrée en X = 0, les axes se situent à **−12,5 et +12,5 mm**. Pour des ouvertures symétriques, il reste 3,5 mm de matière sur chaque bord et 17 mm entre les ouvertures. Dans les courbes de rayon d’axe 110 mm du huit, les axes des deux rainures suivent des rayons de **97,5 et 122,5 mm**.

**Attention à la cote de 1,75 mm.** Le texte de la page 5 l’associe au chanfrein. Sur les deux dessins, la cote verticale va du changement de pente au fond. Pour le prototype, on suit les dessins : la hauteur du chanfrein est donc `3 − 1,75 = 1,25 mm`. Cette lecture reste à contrôler sur une pièce réelle.

## Profils observés dans les STL

P40 et P39 désignent les largeurs extérieures des modèles étudiés. Pour rejoindre la cible de 25 mm, il faudrait rapprocher chaque rainure du centre de **0,50 mm** sur P40 et l’en éloigner d’environ **0,38 mm** sur P39, à axe de voie fixe. Les relevés d’origine restent inchangés.

Les mesures portent sur les modèles, avant impression. Les rainures sont relevées sur la branche droite, à 2 mm de la face B et à 10 mm au-dessus de la base. À cette hauteur, la rainure cible ferait environ **5,29 mm** de large, contre 8 mm à son ouverture. On peut ainsi comparer les trois sections au même niveau.

| Cote en mm | P40 · CRO-90 et AIG-2-108 | P39 · AIG-3-144 |
| --- | ---: | ---: |
| Largeur de la voie | 40 | 39 |
| Épaisseur totale | 12 | 12 |
| Entraxe des rainures, de milieu à milieu | 26 | ≈ 24,24 |
| Largeur d’une rainure à Z = 10 | 6 | ≈ 5,79 |
| Profondeur d’une rainure | 3 | 3,10 |
| Passage le plus étroit de l’encoche | 7,50 | 6,92 |
| Diamètre du logement circulaire | ≈ 13,50 | ≈ 13,50 |
| Distance de la face au centre du logement | 11,50 | 10,84 |
| Profondeur axiale de l’encoche | 18,25 | ≈ 17,59 |
| Tenon intégré : largeur du col / diamètre de tête | 6 / 11,25 | Aucun |
| Tenon intégré : distance au centre / saillie totale | 12,25 / 17,875 | Aucun |

### Que se passe-t-il quand on assemble les deux profils ?

On a superposé en coupe horizontale le tenon B de **CRO-90** et l’encoche A de chaque aiguillage, axes alignés et faces en contact.

| Assemblage virtuel | Résultat géométrique | À vérifier en vrai |
| --- | --- | --- |
| Tenon P40 → encoche P40 | Il reste **0,375 mm** dans l’axe au fond de l’encoche : 18,25 − 17,875. | Emboîtement et jeu une fois imprimé. |
| Tenon P40 → encoche P39 | La tête dépasse d’environ **0,29 mm** au fond du logement : 17,875 − 17,588. Les faces ne peuvent pas être jointives dans cette position idéale. | Mesurer l’intervalle entre les faces sans forcer. Vérifier le passage des roues : chaque rainure se décale aussi d’environ **0,88 mm**. |
| Deux encoches reliées par un double mâle | Le demi-raccord centré entre les faces tient dans chacun des deux profils sur les coupes testées. | Essayer la liaison, contrôler la tenue du raccord et le passage du train. |

Un écart au fond de l’encoche ne suffit pas à déclarer deux rails incompatibles. Un petit espace entre les faces peut être acceptable. À l’inverse, des tenons qui s’emboîtent ne garantissent pas que les roues passent bien.

## Repères pour l’éditeur

Dans [gamme.json](gamme.json), `profilCible` décrit la section commune à nos rails. Dans [pieces.json](pieces.json), `raccordsDocumentes` sépare les raccords BRIO relevés par McMaven de ceux de sa variante imprimée. Aucun des deux jeux de cotes n’est encore retenu pour la fabrication. `profils` et `references` restent les relevés des STL.

Les coordonnées sont en millimètres, vues de dessus comme sur la planche. L’origine est le milieu de la face A au niveau de la base. **X** va vers la droite, **Y** vers le haut du plan, **Z** monte en hauteur. Le cap est la direction vers l’extérieur du rail, à partir de +Y, positive dans le sens horaire. Deux faces à assembler doivent se faire face : leurs caps diffèrent de 180°.

- A est en `(0 ; 0)` avec un cap de 180°. B est sur l’axe Y, cap 0°. G et D désignent les branches gauche et droite de la vue illustrée.
- Les trajets relient des paires de raccords, sans imposer de sens de circulation. Sur le trois-voies, la sélection mécanique reste à vérifier. Les coordonnées figurent dans une seule orientation par pièce.
- Pour retrouver les coordonnées dans un STL, ajouter `origineDansStl` aux coordonnées du catalogue. Le corps du trois-voies est décalé dans son fichier ; ses accessoires sont disposés pour l’impression et non pour le montage.

## Sources et méthode de mesure

Les maillages restent dans `analyse-pieces-brio/`, hors du dépôt. Le format STL ne précise pas l’unité : **une unité est interprétée comme un millimètre**. Les décimales décrivent le modèle numérique, pas la précision d’une imprimante.

| Fichier sous `analyse-pieces-brio/` | Référence | Triangles | Solides disjoints |
| --- | --- | ---: | ---: |
| `crossing_90_mf.stl` | CRO-90 | 61 278 | 1 |
| `2_way_switch_short_mf.stl` | AIG-2-108 | 62 194 | 1 |
| `3-path-mechanical_stls/obj_1_track.stl` | AIG-3-144 · corps | 42 676 | 1 |
| `3-path-mechanical_stls/obj_2_Assembly.stl` | AIG-3-144 · compléments | 10 964 | 7 |

- **Mesuré :** limites des maillages, faces planes, rainures, diamètres et positions des raccords. Après regroupement des sommets communs, les dix solides sont fermés. Une coupe à Z = 6 permet de relever les tenons et les encoches hors arrondis. Les essais de superposition ont aussi été contrôlés à d’autres hauteurs.
- **Déduit :** trajets idéalisés, rayons et longueurs des arcs. Le centre et l’orientation des faces obliques, recoupés avec les bords courbes, donnent des rayons d’axe de 110 et 202 mm. La longueur d’un arc de 45° vaut `rayon × π / 4`. La planche est un schéma à échelle commune, pas un gabarit d’impression.
- **Non vérifié :** ajustement sur un véritable rail BRIO, comportement des roues et des aiguillages, sécurité des éléments amovibles, licences et droits de diffusion des fichiers sources.

## Validation avec un train BRIO

**Le critère de compatibilité est le passage du train, pas seulement l’emboîtement des rails.** Premier modèle témoin proposé : la [locomotive rouge BRIO World 33592](train-brio.md). Ses 36 mm de largeur extérieure ne donnent pas l’écartement de ses roues.

Pour comparer les essais, faire d’abord rouler la même locomotive sur des rails BRIO d’origine, par exemple les [droites courtes de 108 mm](https://www.ravensburger.ca/fr/products/short-straight-tracks-63333400) et les [petites courbes réversibles de 90 mm](https://www.ravensburger.ca/fr/products/short-curved-tracks-63333700). BRIO indique une **longueur** de 90 mm, pas un rayon. Le **rayon de 110 mm** du huit provient du STL de l’aiguillage court.

Tester ensuite la jonction BRIO–prototype, le virage du huit et les deux axes du croisement, en roues libres puis au moteur. Noter le modèle, le sens et l’endroit de tout frottement, blocage ou déraillement. Un essai réussi avec la 33592 ne suffit pas à valider toute la gamme.

## Gamme modulaire

Les [paramètres de conception](gamme.json) et le [générateur](../../src/prototype/gamme.ts) remplacent les premières esquisses de 65 et 108 mm. Les 18 familles donnent **165 références** : 42 classiques de base, 78 variantes de pont supplémentaires et 45 références Aventure. On choisit une famille ; la direction et les raccords déterminent les variantes qui peuvent effectivement se monter. Les poses miroir du deux-voies et des virages ne doublent pas les quantités à commander.

| Famille | Axe horizontal ou vertical | Diagonale |
| --- | --- | --- |
| Courte, droite, longue | 1, 2 ou 3 × 50 mm | 1, 2 ou 3 × 50√2 mm |
| Virage | Du raccord axial au raccord diagonal | Même courbe parcourue dans l’autre sens |
| Aiguillages à 2 ou 3 voies | Tronc de 100 mm, déviation(s) à 45° | Tronc de 100√2 mm, déviation(s) à 45° |
| Aiguillage en Y | Deux déviations à ±45° sans voie directe | Même principe depuis une diagonale |
| Croisement passif | Deux traversées de 100 mm | Deux traversées de 100√2 mm |
| Pont monobloc | 400 à 700 mm au sol (8 à 14 pas) | 300√2 à 600√2 mm au sol (6 à 12 pas diagonaux) |

**Virage et déviations.** Les tangentes se rencontrent à un nœud de la grille, à un pas de chaque raccord. Un arc de rayon 110 mm remplace le coin. Sur chaque tangente, retirer `110 × tan(22,5°)` (45,56 mm) : il reste environ 4,44 mm côté axe et 25,15 mm côté diagonale. Le décalage d’un virage partant vers le nord est exactement de 50 mm à droite ou à gauche et de 100 mm vers le nord. La voie ne change pas de largeur dans la courbe. Pour les deux rainures, les rayons sont de 97,5 et 122,5 mm.

**Aiguillages.** Le bouton **Dévier** change le trajet depuis le tronc A, sans changer la référence. Chaque exemplaire a son propre réglage, figuré par une flèche. Dans l’autre sens, chaque branche rejoint A. Il s’agit du choix d’un parcours dans la simulation, pas du dessin d’un mécanisme imprimable.

**Pont monobloc.** Une seule pièce en bois clair, sans barrières ni piliers rapportés. La [forme 3D](../../src/prototype/pont-3d.ts) comporte deux flancs pleins et une arche de 80 mm de large. Sous cette arche standard, la hauteur libre au-dessus d’une droite perpendiculaire centrée est de 60 mm au centre et de 57,3 mm à ses bords, pour un gabarit virtuel de 55 mm.

**Ajustement.** Le pont peut aussi recevoir deux pas de tablier en plus : l’ouverture atteint 180 mm sur axe ou environ 221,42 mm sur diagonale. Le plafond plat entre les deux quarts d’ellipse permet de croiser une voie droite à 45° ou 90° si la hauteur libre atteint 55 mm sur toute la traversée. Les plats au sol s’allongent indépendamment de 0, 1 ou 2 pas. Dans `PONT-A-O2-A0-B1`, le premier A indique l’axe, O2 la grande arche, A0 et B1 les prolongements de chaque côté. Avec des embouts identiques, les deux sens d’un pont asymétrique ne comptent que pour une seule référence.

Les deux raccords restent au sol. Le [profil vertical](../../src/prototype/pont.ts) réserve un plat de 20 mm à chaque extrémité et arrondit les changements de pente sur un rayon de 90 mm. Sur l’axe, le train parcourt 432,4 mm pour 400 mm au sol et une élévation de 72 mm. **La pente atteint 53,3 % (28,1°)** : le pont court est une maquette, pas une garantie de montée au moteur. Tester les essieux, les attelages et la traction d’un convoi réel dans les deux sens avant fabrication en série.

**Embouts fixes.** `F` désigne une encoche, `M` un tenon. Les droites, les courbes et les ponts existent aussi en `-FF` et `-MM` pour fermer un intervalle entre deux bouts identiques. Une courbe standard `CRB-45` a le tenon côté diagonale, la variante `-MF` côté axe. Sur les aiguillages, `-MF` inverse tous les embouts. `-A` et `-D` indiquent l’orientation du tronc ou du croisement. Ces variantes sont des pièces entières, sans petit raccord amovible. Les nouvelles dimensions d’emboîtement sont des hypothèses à essayer, pas une promesse de compatibilité avec les raccords de rails BRIO.

**Vérifications.** `mise run check` coupe le dessin des rainures près de chaque face pour mesurer les deux ouvertures et leur entraxe. Il contrôle aussi les trajectoires, les raccords sur la grille et les sept exemples. Le rendu conserve une ouverture de 8 mm sur 3 mm de profondeur, mais simplifie le fond et les chanfreins du profil cible. Ce n’est pas un modèle prêt à imprimer.

### Coffret Aventure

La trame est la même pour les deux coffrets. Un pas local vaut **50 mm** sur un axe ou **50√2 mm** sur une diagonale. Le tableau compare les raccords d’un trajet, pas son encombrement ni sa longueur développée. Les ponts se comparent en projection sur le tapis, avec le pont classique **sans prolongement**.

| Famille | Raccords équivalents | Particularité |
| --- | --- | --- |
| Grand virage | Courte + virage à 45° + courte | Rayon 220 mm ; une courte sur axe et une en diagonale |
| Quart de tour | Deux virages à 45° du même côté | Rayon 110 mm ; bras de 3 pas sur axe ou 2 pas diagonaux |
| Épingle | Quatre virages à 45° du même côté | Demi-tour sur 6 pas sur axe ou 4 pas diagonaux |
| Chicane | Sur axe : deux virages opposés. En diagonale : intercaler une droite axiale de 100 mm | 4 pas en avant et 2 de côté, cap inchangé |
| Bretelle | Deux droites sur la voie directe ou une chicane sur la branche | **Dévier** sélectionne une des deux sorties parallèles |
| Croisement à 45° | Deux droites sur chaque trajet, l’un axial, l’autre diagonal | Traversées indépendantes, sans bifurcation |
| Tunnel | Deux droites | 200 ou 200√2 mm ; la galerie réserve 88 mm en largeur, hors raccords |
| Viaduc | Droite + pont + droite | Trois ouvertures de 80 mm espacées de deux pas d’axe en axe |
| Pont suspendu | Droite + pont + droite | Même emprise longitudinale que le viaduc, avec une seule ouverture de 80 mm + 4 pas |

Le viaduc et le pont suspendu mesurent donc **600 mm** sur axe et **500√2 mm** en diagonale. Les [tests de substitution](../../tests/aventures.test.mjs) assemblent les rails classiques et comparent les deux bouts de chaque trajet : position, cap, tenon ou encoche. Ils essaient également la repose depuis chaque extrémité et le passage des rames sous les trois arches. Les équivalences s’appliquent en simulation ; la traction, les portées et la compatibilité des pièces physiques restent à tester.

### Essais physiques

**Premier essai conseillé :** sur une droite BRIO, mesurer au même niveau la distance entre les bords intérieurs des deux rainures et celle entre leurs bords extérieurs. La moyenne de ces deux distances donne l’entraxe. Comparer le résultat à la cible de 25 mm et relever le profil du fond, puis imprimer un petit échantillon de voie avec ses deux raccords. Tester les deux sens d’emboîtement et faire rouler le train sur la jonction avant de produire les quatre droites et les douze courbes.
