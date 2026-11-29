# 11 — Une publication, un seul endroit à mettre à jour

Le travail courant se fait dans **Strapi → Content Manager → Publication**.
Une information, un rendez-vous et un compte rendu avec photos utilisent la même
fiche. Il n’y a plus d’album à créer séparément pour raconter une sortie.

## Publier une information ou des photos

1. Créer une **Publication** et saisir son **Titre**.
2. Ajouter le **Texte**, si nécessaire.
3. Ajouter éventuellement des **Photos** et des **Documents joints** dans la médiathèque.
4. Enregistrer puis **Publier**.

Dans **Photos**, on peut mélanger photos et vidéos. À partir de deux éléments,
la publication apparaît dans [La vie du club](http://localhost:3000/vie-du-club).
Les trois albums les plus récents apparaissent aussi dans **La vie au sommet** sur l’accueil.
Le classement suit le premier jour de l’activité, du plus récent au plus ancien.
Pour un album sans rendez-vous dans l’agenda, renseigner **Date de l’activité**.
Cette date peut être corrigée après la publication. Pour un rendez-vous, le site
reprend automatiquement sa date de début.
La première photo ou vidéo de la galerie fournit la vignette. Pour en changer,
placer le média souhaité en premier et enregistrer l’ordre.
Les vidéos s’ouvrent dans le diaporama avec les commandes de lecture du navigateur.
Une publication sans photo affiche simplement son texte ; aucun visuel n’est requis.
Plusieurs photos constituent une galerie avec visionneuse et téléchargement de l’original.

Pour les prochains albums, téléverser les fichiers originaux dans **Photos**.
Le site sélectionne automatiquement un aperçu assez grand pour le cadre et utilise
l’original quand les versions réduites sont trop petites. Le navigateur adapte
la résolution à l’écran. Le filigrane du club occupe 13 % de la largeur des
couvertures et des vignettes. La visionneuse ouvre le fichier original.
Dans le diaporama, tirer le coin inférieur droit du cadre ou utiliser les boutons
**−** et **+** en haut à droite pour régler sa taille. Le cadre peut occuper presque
toute la hauteur de la fenêtre. Les flèches sur les côtés permettent de changer de
photo en gardant la taille choisie. Sur une photo, la molette permet de zoomer
sur un détail dans le cadre. Faire glisser la photo agrandie pour explorer les
détails. La photo suivante s’ouvre en vue entière.

La date de publication et l’adresse de la page sont générées automatiquement.
L’adresse reste stable lorsqu’on change le titre. Il n’y a pas de résumé à
rédiger séparément : l’aperçu est extrait du texte. **Catégorie** est obligatoire :
choisir **Cours**, **Compétition**, **Sortie**, **Stage** ou **Vie du club**.
La valeur par défaut est **Vie du club**. **Autre photo de couverture** permet
d’illustrer un rendez-vous ou une publication sans galerie.

## Ajouter un rendez-vous à l’agenda

La liste **Publication** affiche séparément **Date de publication** et
**Date de l’événement**. Cliquer sur l’en-tête de cette dernière colonne pour
trier les rendez-vous par date croissante ou décroissante. Elle reprend
automatiquement le début du rendez-vous et reste vide pour les fiches sans
rendez-vous. Pour la modifier, changer le début dans le bloc agenda de la fiche.
Si le navigateur conserve une ancienne sélection de colonnes, la mise à jour
ajoute cette colonne au prochain chargement complet de l’admin. On peut aussi la
cocher dans la roue dentée **Paramètres de la vue → Champs affichés**.

Dans la même fiche, ajouter le bloc facultatif **Rendez-vous dans l’agenda**.
Ce bloc est l’option d’ajout à l’agenda : aucune seconde fiche n’est créée.

- Renseigner le **Début du rendez-vous** et éventuellement la **Fin** et le **Lieu**.
- Cocher **Toute la journée** si les heures ne sont pas utiles. Pour plusieurs journées, la fin désigne le dernier jour inclus.
- Si besoin, ajouter un **Lien pour participer** : HelloAsso, Framadate ou autre service, avec une clôture facultative.
- L’**État du rendez-vous** peut être prévu, complet, annulé ou reporté.

Après publication, la même fiche est visible dans l’agenda et, si elle contient
au moins deux photos ou vidéos au total, dans La vie du club. Les prochains
rendez-vous de l’accueil, les exports ICS et les abonnements lisent cette donnée.
Les horaires s’affichent dans le fuseau **Europe/Paris**. Sans heure de fin, aucune
durée n’est inventée. Les fins antérieures au début et les liens de participation
sans protocole HTTP(S) sont refusés.

Pour retirer seulement un rendez-vous de l’agenda, supprimer ce bloc et republier.
La fiche et ses photos restent dans La vie du club. Pour annuler une sortie, choisir
**annulé** et republier : le rendez-vous reste consultable avec son état et le
bouton de participation est désactivé.

## Après une sortie

Rouvrir la même publication, compléter le texte et ajouter les photos, puis
republier. Le rendez-vous passé reste accessible dans l’agenda historique.
Le compte rendu et ses photos sont sur la même page, sans nouvel article ni album.
La date de première publication reste conservée ; une mise à jour ne fait pas
remonter artificiellement toutes les anciennes sorties en tête du fil.

**Enregistrer** prépare un brouillon ; seule la version **publiée** apparaît dans
le fil, l’agenda et les fichiers accessibles par le site. Retirer la publication
retire ces accès. Modifier directement un fichier ou sa légende dans la médiathèque
met toutefois à jour ses usages publiés : pour préparer une nouvelle version en
brouillon, téléverser un nouveau fichier dans le brouillon de la publication.

## Navigation des visiteurs

Le menu principal contient **Le club**, **L’agenda**, **La vie du club**, avec le
bouton **Rejoindre le club**. Les trois activités restent mises en avant sur
l’accueil. La vie du club propose une recherche parmi les albums et en
affiche 24 à la fois,
puis un bouton pour les précédentes. Il n’y a pas d’onglet séparé pour les photos.

Les horaires/UFRAPS, documents officiels, activités et pages du club gardent leurs
formulaires dédiés, pour les mises à jour occasionnelles. Voir le
[guide des médias et horaires](10-administration-medias-et-horaires.md).

## Reprise de l’existant

Une sauvegarde SQL a été faite avant migration. **116 publications** ont été reprises :
31 actualités, 30 événements et 55 albums, dont les 1 105 photos historiques.
Les fichiers restent dans le même volume `uploads` ; ils ne sont pas dupliqués.
Les documents déjà repris et les 38 pages restent disponibles.

Les versions publiées et brouillons sont copiées séparément. La reprise est
transactionnelle par document, identifiée par sa source et marquée en base ; un
redémarrage ne réimporte pas les archives et n’écrase pas les modifications.
Les anciennes collections restent en base comme archives, mais sont masquées dans
l’administration et ne pilotent plus les API publiques. Les médias liés uniquement
à ces archives ne sont pas exposés par le site.

Les URL `/actualites/<slug>`, `/agenda/<slug>` et `/albums/<slug>` redirigent vers
`/vie-du-club/<slug>`, en conservant les liens directs de photos. Les anciennes
adresses Piwigo et les UID d’abonnement ICS restent utilisables. La collision
historique « contest-de-rentree » utilise `event-contest-de-rentree` pour le
rendez-vous ; chaque ancienne adresse mène à la bonne publication.

Les articles/albums proches ne sont pas fusionnés automatiquement : leurs textes,
photos et brouillons peuvent différer. Cette séparation concerne seulement les
archives ; les nouvelles publications n’exigent aucune ressaisie.

Pour les archives, le site utilise aussi les dates explicites dans les titres.
Un album daté au mois figure dans ce mois, avec le mois et l’année pour libellé.
Un sous-album peut reprendre la date de son album parent. Les publications sans
date d’activité identifiable viennent à la fin. La mention « Publié le » indique
alors la date de publication, si elle est connue.

La source de **baby-escalade-3** indiquait un début le 25 avril 2026 et une fin le
18 avril 2026. La nouvelle fiche laisse la fin non précisée ; la valeur originale
reste conservée dans l’ancienne collection. L’UID ICS historique est inchangé.

Le HTML importé est conservé tant que le texte d’une archive n’est pas modifié.
Lorsqu’on corrige ce texte dans le formulaire simplifié, le site affiche la nouvelle
version en texte, avec sa galerie et ses pièces jointes ; il ne continue pas
d’afficher silencieusement l’ancien HTML.

## Vérifications

Un [assistant de publication facultatif](12-assistant-administration.md) permet
aussi de créer ces mêmes publications à partir de texte libre, avec aperçu et
confirmation. Les formulaires décrits ici restent disponibles sans IA.

La recette utilise une base isolée. Elle vérifie la création sans adresse manuelle,
la couverture automatique et l’ordre des photos, les légendes, les brouillons,
l’ajout/retrait d’un rendez-vous, les journées entières au changement d’heure,
les exports ICS, la reprise des versions et son caractère rejouable.
Les parcours navigateur contrôlent aussi les anciennes adresses, la recherche,
la galerie et les fichiers. Les instructions de lancement des tests isolés sont
dans le [guide Docker et médias](10-administration-medias-et-horaires.md#recette-et-ci).
