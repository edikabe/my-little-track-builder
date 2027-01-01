# Le réseau de train jouet

## La boîte de pièces

**Référence** : modèle de pièce de jeu du catalogue. Un aiguillage mécanique est une seule référence, même si son montage demande plusieurs éléments.

**Exemplaire** : pièce individuelle d’une **référence**. Retourner un aiguillage réversible ne crée pas un second exemplaire.

**Inventaire** : nombre d’**exemplaires** possédés pour chaque **référence**, indépendamment du circuit en cours.

## La géométrie des voies

**Raccord** : extrémité de voie où l’on assemble deux pièces, avec un tenon ou une encoche. Un raccord double mâle amovible peut relier deux encoches compatibles.

**Face de raccordement** : surface d’appui en bout de voie, de part et d’autre du tenon ou de l’encoche.

**Entraxe des rainures** : distance entre les centres des deux rainures de roulement, mesurée perpendiculairement à la voie à une même hauteur. C’est la cote retenue pour décrire l’écartement dans le catalogue.

**Profil de voie** : ensemble des dimensions de la section du rail et de ses **raccords**, notamment la largeur extérieure, l’épaisseur et l’**entraxe des rainures**.

**Trajet** : chemin possible du train entre deux **raccords** d’une même pièce. Un croisement à niveau offre deux trajets rectilignes, sans virage entre eux.

**Longueur utile** : distance parcourue sur l’axe d’un **trajet** entre deux **faces de raccordement**, sans ajouter les tenons.

**Rayon d’axe** : rayon de la courbe au milieu des deux rainures de roulement, et non au bord intérieur ou extérieur du rail.

## La vie du village

**Lieu** : endroit du village où l’on peut habiter, travailler, faire une course ou s’arrêter. Une maison peut abriter à la fois un logement et une boutique.

**Accès** : liaison entre la porte d’un **lieu** et la rue. Un changement d’accès ne change pas le lieu.

**Foyer** : ensemble des **habitants** qui partagent un même **domicile**, même s’il n’y en a qu’un.

**Domicile** : logement où vit un **foyer**. Un immeuble peut abriter plusieurs domiciles.

**Habitant** : personne du village rattachée à un **foyer**, qu’elle soit chez elle, à pied ou à bord d’un véhicule.

**Sortie** : suite de **déplacements** et d’activités entre le départ du **domicile** et le retour chez soi.

**Déplacement** : partie d’une **sortie** qui relie deux **lieux** pour un motif précis. Aller de la boulangerie à la gare constitue un seul déplacement, même s’il faut finir à pied.
_Avoid_: trajet (réservé à la géométrie des voies).
