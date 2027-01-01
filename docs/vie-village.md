# Qui habite ici ?

Proposition de modélisation pour la vie du village, à partir de la version DEV `6265ef9`. Le premier lot DEV relie un habitant à chaque bâtiment résidentiel et affiche son portrait et son activité au survol ou au toucher uniquement en développement (désactivable avec `?bulles=0`). La suite, dont les foyers multiples et les commerces indépendants des sorties, reste une proposition. [Vocabulaire](../GLOSSARY.md#la-vie-du-village).

**La maison permet de retrouver ses habitants. La circulation décide seulement quand ils peuvent sortir.** On doit pouvoir répondre à « qui vit ici ? » même si aucun véhicule ne bouge.

## Une histoire à observer

Inès et Tiago vivent dans le chalet bleu. Inès travaille à la gare et aime le vélo. Ce matin, elle s’arrête chercher du pain avant son service. Tiago reste à la maison. Demain, c’est lui qui va à la boulangerie : Inès file directement à la gare. En touchant le chalet, on lirait « Inès · à la gare — Tiago · à la maison ». Sur le vélo, on retrouverait la même Inès et le motif de son déplacement.

Il suffit pour cela d’une seule course à faire par le foyer, d’une préférence personnelle et d’un horaire. Pas besoin de simuler le contenu du frigo, les salaires ou la parenté.

## Ce qui existe indépendamment du trafic

| Élément | Information dont il est responsable | Ne décide pas de… |
| --- | --- | --- |
| Lieu | Identité du bâtiment, logements et services proposés (pain, travail, train…) | Qui vient aujourd’hui |
| Foyer | Un domicile, ses habitants, les moyens de transport disponibles et les courses communes | La forme de la rue |
| Habitant | Identité, prénom, apparence, habitudes, lieux familiers et préférences | La disponibilité d’une voie |
| Journée | Obligations et envies du jour, horaires souples, pauses et retours | La position de chaque roue |
| Circulation | Chemins praticables, places, créneaux, barrières et progression réelle | L’identité des personnes et la fonction des bâtiments |

Un bâtiment peut avoir un logement à l’étage et une boulangerie au rez-de-chaussée. Tous voient la même enseigne, même si personne n’achète de pain ce jour-là. Une gare sans logement n’a pas d’habitant : une livraison qui en part est un service, pas un voisin domicilié sur le quai. Les spectateurs du train et les pêcheurs restent des figurants autonomes tant qu’on ne raconte pas leur journée.

## Retrouver la même personne

Dans la version de départ, `habitants.ts` choisit des visites puis `mobilites.ts` donne un prénom selon le premier domicile retenu et l’ordre des véhicules. `journee.ts` déduit en partie le nom du commerce du rang de la visite. Il faut inverser ces dépendances, pas créer une nouvelle simulation à côté de la première.

1. Donner son identité au bâtiment **à la création du décor** : univers et origine logique (emplacement initial ou parcelle et emplacement dans celle-ci). Transmettre cette identité à l’accès. Ne pas utiliser la position finale de la porte, la couleur du toit, l’ordre des rues ou la liste des mobiles. Un futur bâtiment placé à la main aura besoin de sa propre identité conservée lors d’un déplacement.
2. Dans ce lieu, distinguer les logements puis les membres par des numéros stables, jamais par leur rang parmi les personnes sorties. Deux voisins peuvent porter le même prénom. Un changement de véhicule ne change ni le visage ni le prénom.
3. Pour le décor automatique, retrouver les profils par tirages reproductibles et indépendants pour le prénom, l’apparence, les préférences et la journée. Aucune origine à déduire du nom ou à utiliser pour choisir un métier. De nouvelles coiffures ne doivent pas changer les horaires. Garder stables les correspondances déjà attribuées lors de l’extension d’un catalogue.
4. Ne pas modifier les sauvegardes pour le premier essai. À univers et emplacement logique identiques, deux circuits peuvent partager les mêmes voisins. Rouvrir le circuit restitue la distribution des rôles, pas la seconde exacte du voyage. Des habitants personnalisables ou uniques à chaque copie demanderaient une décision de sauvegarde distincte.

**Vérification exploratoire sur `6265ef9`.** À échelle affichée 100 %, sur cinq exemples et cinq univers, en passant de 50 à 100 % de densité par pas de cinq points, 199 des 1 635 comparaisons de domiciles actifs au même seuil ont donné un autre prénom. Sur 375 plans (mêmes exemples et univers, densités 25/50/100, échelles internes 0,8/1/1,5/2/2,4), distinguer les deux emplacements initiaux des parcelles a donné des clés distinctes dans chaque plan et cohérentes pour les 3 078 réapparitions d’un même bâtiment à position et modèle inchangés entre deux densités. C’est une vérification de faisabilité sur la génération actuelle, pas une garantie pour de futures formes de décor.

## Faire varier les journées sans improviser sur la route

- Au début d’une journée, choisir les obligations, puis quelques envies pondérées par les habitudes. Par exemple : jour de travail à la gare, une course de pain pour le foyer, visite facultative à un voisin disponible. Un seul membre prend en charge la course. Le hasard porte sur les choix possibles, jamais sur les règles de sécurité.
- Avant le départ, vérifier les accès, l’aller **et** le retour, le véhicule et la place à destination. Réserver la sortie entière ou la différer. Si la boulangerie est inaccessible, supprimer la course mais conserver le travail si possible. Si le quartier est isolé, rester chez soi.
- Une fois parti, suivre le programme engagé. Une barrière fermée retarde le déplacement, elle ne provoque pas un nouveau tirage. Un véhicule reste là où il a été garé ; au début, ne changer de moyen de transport qu’au domicile. Une visite chez un voisin ne devient une rencontre que si ce voisin est présent.
- La bulle de la maison et celle du mobile lisent la même activité réelle. Ne pas annoncer « à la gare » quand la personne est encore aux barrières. Ne pas créer un deuxième personnage au passage de la marche au vélo.
- Un aperçu de rail est provisoire. Ne pas réattribuer les logements ni consommer les décisions du lendemain. Après annulation, retrouver le village et son programme à l’heure de simulation correspondante. Si une maison disparaît réellement, retirer les sorties associées lors de la reconstruction du quartier, sans réaffecter ses habitants au voisin le plus proche.

## Garder le jeu léger et animé

La population n’est pas le nombre de véhicules. Réserver les modèles 3D aux personnes visibles et conserver le budget actuel de douze mobiles pour le premier essai. Répartir les départs compatibles dans les moments calmes ; ne pas annuler une sortie en cours pour libérer une place. Les habitants restés à la maison n’ont pas besoin d’être animés à chaque image. Une maison sans accès ne doit pas faire disparaître les personnes d’une autre maison.

### Ordre proposé

1. **Reconnaître son voisin.** Un logement et un habitant par lieu résidentiel pour commencer. Identité stable, apparences variées, services cohérents et lecture du domicile au toucher. Réutiliser les sorties actuelles. Tester changement de densité, nouvel accès, aperçu annulé, rechargement et deux homonymes.
2. **Changer ses habitudes.** Plusieurs habitants par foyer, courses partagées, choix du jour et moyens de transport disponibles. Tester un seul vélo pour deux départs, une boutique inaccessible et une visite reportée. Vérifier les pauses et la continuité d’identité à pied et en selle.
3. **Se croiser sur la chaussée.** Chantier de circulation indépendant : sens de marche, largeur utile, gabarits en courbe, croisements et attentes. Ne pas le simuler en faisant partir deux voitures l’une vers l’autre sur l’axe actuel.

À chaque étape, rejouer les contrôles d’activité de `tests/activite.test.mjs` sur six minutes : mouvements en surface, périodes vides et pistes utilisées. Garder les contrôles de séparation, les barrières, les souterrains et la réduction des animations. Le premier bénéfice attendu est de retrouver son voisin, sans vider les rues pour autant.
