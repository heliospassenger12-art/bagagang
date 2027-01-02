# Sécurité de BagaGang

État au 18 décembre 2026, après un audit complet (base, comptes, app, version web, GitHub) et les
corrections qui ont suivi. Écrit pour être lu sans être développeur.

## En deux mots

- Vos voyages restent d'abord **sur votre téléphone**. Ne part en ligne que ce que vous partagez.
- En ligne, **la base elle-même** vérifie chaque lecture et chaque écriture : même quelqu'un qui
  parlerait directement au serveur, sans passer par l'app, ne voit que ce qu'il a le droit de voir.
- « Mes papiers » (passeport, carte d'identité) ne quittent **jamais** le téléphone.

## Ce qui protège quoi

| Sujet | Protection |
|---|---|
| Lire le voyage d'un autre | Impossible sans en être participant (règles de la base, testées). |
| Entrer dans un voyage | Seulement avec un code d'invitation fait par le serveur : 7 jours de validité, 10 essais ratés par heure au plus, annulé dès qu'une personne quitte le voyage, ou à la main (« Annuler le lien »). |
| Repérer un intrus | « Léa a rejoint le voyage » s'affiche chez chaque participant. « Nouvel appareil connecté », liste des appareils et « Déconnecter les autres » (Réglages › Sécurité). |
| Quelqu'un part | La base lui ferme la porte aussitôt. La suite est en plus fermée avec une nouvelle clé (`docs/CHIFFREMENT-BOUT-EN-BOUT.md`). |
| Élément privé | Lu par son auteur seul ; un élément « pour certains » par ces personnes seulement. Retirer un partage le fait disparaître des autres téléphones. |
| Photos, billets, vidéos en ligne | Dossier privé. Un fichier n'est lisible que par qui voit l'élément qui le cite. On ne peut ni écraser ni s'approprier le fichier d'un autre. Les fichiers devenus inutiles sont effacés automatiquement. |
| Photos et billets partagés depuis le site | Chiffrés dans le navigateur avec la clé du voyage, comme sur iPhone, et sans leur position. Ne partent jamais du site : ce qui est privé ou vu de personne d'autre, les vidéos, et tout fichier d'un voyage d'avant le chiffrement. |
| Compte | Connexion par e-mail, sans mot de passe à voler. Session rangée dans le coffre chiffré du téléphone (Trousseau iOS / Keystore Android), jamais dans une sauvegarde. |
| Lien de connexion (web) | Vérifié auprès du serveur avant d'être accepté ; si ce navigateur ne l'a pas demandé, l'app montre le compte et demande confirmation. |
| Supprimer son compte | Efface aussi ses fichiers en ligne. « Réinitialiser » oublie le compte et la session sur l'appareil. |
| Données reçues | Tout ce qui arrive du serveur est remis en forme avant d'être utilisé : une ligne trafiquée ne peut ni ouvrir un fichier du téléphone ni faire planter l'app des autres. |
| Version web | Liste blanche : la page ne charge de scripts que d'elle-même et ne parle qu'aux services prévus (base, météo, carte, photos Wikimedia). Elle refuse de s'afficher dans le cadre d'un autre site. |
| Abus | Tailles et nombres limités (lignes, fichiers de 50 Mo au plus, types de fichiers autorisés), demandes d'IA et d'événements plafonnées par jour. |
| Statistiques d'usage | Des totaux seulement (comptes, voyages, groupes, activité), jamais un contenu. Lisibles par la propriétaire dans Supabase > SQL Editor : `select * from private.usage_stats();`. Fermées à l'app et aux visiteurs (vérifié). Aucun outil de mesure extérieur. |
| Chat | Signaler et bloquer un message. Les signalements ne sont lisibles que depuis le tableau de bord. |
| Mise en ligne (GitHub) | La construction du site n'a aucun droit de publier ; seuls des outils GitHub figés (par empreinte) publient. Aucune clé secrète dans le dépôt : seule la clé « publishable », faite pour être publique. |

## Ce qui a été vérifié

- **133 tentatives d'attaque** rejouées sur une copie locale de la base (étranger, ex-participant,
  participant indélicat) : toutes refusées. Fichiers dans `supabase/tests/securite/`.
- La vraie base comparée à la copie testée : mêmes règles, mêmes fonctions, mêmes droits.
- Le conseiller de sécurité de Supabase : aucune alerte inattendue.
- 1 863 tests automatiques de l'app, dont des scénarios à deux téléphones simulés.
- Dépendances : aucune faille grave ou critique connue (7 « modérées » dans des outils de
  construction, sans correctif compatible à ce jour).

## Ajouts du 22 décembre 2026 : chiffrement sur l'appareil

- **Voyages, dépenses, messages, session** : tout ce que l'app garde sur l'appareil est maintenant
  **chiffré** (AES-256, le standard des banques). La clé est dans le coffre du téléphone ; sur le
  site, dans une clé que le navigateur accepte d'utiliser mais refuse de montrer. Quelqu'un qui
  copierait le stockage n'y lirait rien.
- **« Mes papiers »** : la photo du passeport est un fichier chiffré. La clé ne quitte pas CE
  téléphone (ni sauvegarde, ni transfert). Plus de vignette ; l'image n'existe en clair que le temps
  de la regarder.
- **Code d'ouverture du site** : Réglages › Sécurité. 6 chiffres à l'ouverture et après une minute d'absence. Seule une
  empreinte lente du code est gardée, sur ce navigateur ; attente de plus en plus longue après 5 erreurs. Il protège d'un
  téléphone prêté ou trouvé, pas d'un spécialiste qui a l'appareil déverrouillé. Code oublié : tout effacer ici, puis se reconnecter.
- **Verrou de l'app** : Réglages › Sécurité. Face ID ou le code à chaque ouverture ; le contenu
  est caché dans le sélecteur d'apps.
- **« Réinitialiser »** change la clé : les anciennes données deviennent illisibles pour toujours.
- **Jamais de perte silencieuse** : si le téléphone ne donne pas la clé, l'app attend (« Données
  protégées », « Réessayer ») au lieu d'écraser. Un appareil qui ne sait pas chiffrer continue
  comme avant.
- **Fichiers piégés** : un PDF, une carte Wallet ou un texte fabriqués pour bloquer l'app sont
  maintenant arrêtés (trois attaques trouvées par une relecture indépendante, rejouées après
  correction).

Vérifié : 2 100+ tests automatiques, et dans un vrai navigateur (stockage illisible, données de la
veille reprises sans perte, clé perdue = nouveau départ avec copie gardée). **Pas vérifié** : l'app
sur un vrai iPhone (coffre, Face ID, fichiers) — seulement des tests simulés.

Limites : un iPhone protégé par un code chiffre déjà les fichiers des apps ; notre chiffrement
ajoute une protection pour les sauvegardes et les copies. Sur le site, un programme malveillant
qui tournerait DANS la page pourrait se servir de la clé (pas la lire) : d'où l'importance de
mettre le site sur `bagagang.com`, seul sur son adresse. Un voyage resté uniquement sur un
téléphone ne suit pas forcément vers un nouveau téléphone (les voyages en ligne, si).

## Ajouts du 22 décembre 2026 : la base, deuxième durcissement (appliqué en ligne le 22/12)

Une nouvelle relecture indépendante a prouvé onze faiblesses sur une copie locale de la base. Aucune ne
permettait de lire les données d'un autre voyage. Les deux plus sérieuses permettaient de **remplir la
base** (avis envoyés sans compte en trichant sur la date ; aucun plafond de nombre pour un compte).
Les autres sont des détails entre participants d'un même voyage.

Le correctif est `supabase/mise-a-jour-2026-12-22.sql` (aussi reporté dans `schema.sql`). Il ne change
rien pour l'app. Vérifié sur une base neuve ET sur « ancienne base + mise à jour » : 133 + 11 anciens
tests toujours bons, 71 nouveaux tests d'attaque (0 attaque qui passe), 55 tests d'usage normal
(20 personnes très bavardes, 1 000 photos en un jour, téléphone resté une semaine hors ligne).

Appliqué en ligne le 22 décembre 2026 avec l'accord de la propriétaire. Contrôlé juste après : un avis
envoyé comme le fait l'app est accepté, un avis qui triche sur la date est refusé. Reste à regarder sur
téléphone avec un compte : dépôt d'une photo et synchro.

Plafonds posés (par jour) : 2 000 messages ou photos par personne, 50 voyages, 3 000 fichiers,
10 avis. Limites qui restent : c'est un frein, pas un mur (le poids total des fichiers n'est pas
plafonné) ; le plafond commun de l'IA peut encore être vidé par une cinquantaine de comptes.

## Ajouts du 26 décembre 2026 : la Terre en 3D et les transports en direct

Relecture faite à part, par un second lecteur : aucune faille utilisable de l'extérieur, quelques points durcis.

- **Ce que voient les autres** : les serveurs de cartes et le réseau de transport voient l'adresse IP et la zone affichée
  (≈ 800 m au plus précis), jamais un nom, une adresse, un voyage ni un point posé sur la carte.
- **L'adresse d'une étape**, sur le site : elle ne part que si l'on touche « Placer sur la carte », vers le seul service d'adresses de l'État
  (`data.geopf.fr`), en France, sans cookie ni page d'origine. L'app en retire ce qu'elle reconnaît : code de la porte, étage, téléphone, « chez … »,
  « Mme … », ce qui suit la ville (`src/domain/addressSearch.ts`). Un nom écrit autrement au milieu de l'adresse peut encore partir.
  Hors de France, et pour une LOCATION seulement (`rentalStays`), la rue ou le nom de l'endroit et la ville vont à Nominatim (OpenStreetMap), avec le
  nom du site, jamais la page ; ce que l'app ne reconnaît pas ne part pas (`src/domain/foreignAddress.ts`).
- **App iPhone** : la carte y reçoit l'endroit du logement et des étapes. Tout son code est donc rangé DANS l'app
  (`assets/earth/page.html`, fabriqué par `npm run earth`) ; du site ne viennent que des images et des polices. La page
  refuse tout autre code, n'ouvre aucune autre page, et seuls les liens des crédits s'ouvrent, dans Safari.
- **Fichiers des réseaux** (positions, passages, plans) : lus avec des bornes (taille, nombre, longueur des textes, dates
  plausibles). Un fichier abîmé ou trop gros est ignoré.
- Jamais essayé dans l'app sur un vrai téléphone : seulement dans un navigateur et par des tests.

### Le radar et « Qui est en route ? » : seconde relecture, le même jour

Un second lecteur a cherché à les tromper, avec de faux trajets et de fausses réponses. Aucune fuite, aucun code injecté.

Vérifié et juste :

- **Le gang reçoit** le véhicule, deux noms de lieux et leur point à 1 km près (ville, gare ou aéroport connus), les heures, le numéro
  si la personne le laisse, le retard et l'arrivée qu'elle dit elle-même. Jamais le billet, la référence, la place ni une position.
- Seule la personne qui montre un trajet peut le changer ou dire « à bon port », dans l'app comme dans la base. Effacer le
  billet efface le trajet. Quelqu'un de bloqué, ou parti du voyage, n'apparaît plus.
- Un trajet mal formé est refusé ; les noms sont écrits comme du texte, jamais comme du code.
- Le radar est éteint à chaque ouverture, et ne demande rien quand personne ne le regarde.

Corrigé à la suite de cette relecture :

- Une arrivée datée du futur laissait le trajet sur la carte pour toujours, et parlait à la place d'un autre voyageur du même
  vol. Une heure à venir ne compte plus : le trajet s'efface bien trois heures après l'arrivée.
- Quelqu'un pouvait remplir la carte du gang de milliers de trajets : douze par personne, soixante en tout.

### « Où est le gang ? » (partage de position) : relecture du 26 décembre

Un lecteur indépendant a attaqué la fonction, avec de faux serveurs et une copie locale de la base. Aucune position donnée
à quelqu'un de non choisi. Corrigé à la suite :

- **Se déconnecter = redevenir un visiteur** : prénom, voyages, papiers et clés quittent l'écran. Ils sont mis à l'abri,
  chiffrés, sur l'appareil (`src/services/accountShelf.ts`) et reviennent à la reconnexion au même compte, sur CET
  appareil. Un autre compte peut se connecter entre-temps sans rien voir. Limite : ce n'est pas un effacement ; avant de
  donner ou de vendre l'appareil, « Réinitialiser l'application ». Une session fermée à distance ou expirée ne cache rien
  toute seule (bouton « Cacher mes voyages de cet appareil » dans « Mon compte »).
- Se déconnecter arrête tous mes partages, même commencés sur un autre appareil ; sans réseau, l'app le dit avant.
- Bloquer, arrêter ou se déconnecter PENDANT qu'un partage part : il ne commence pas.
- L'âge affiché compte aussi l'âge qu'avait la position en partant.
- Des chiffres absurdes venus de la base sont ignorés ; le GPS reste éteint quand rien ne pourrait partir.

Limites connues : le serveur sait QUI partage avec QUI et jusqu'à quand, jamais où. Une position finie n'est plus donnée à
personne, puis effacée au prochain partage ou à la prochaine lecture. Un participant qui aurait aussi la main sur le serveur
pourrait inventer la position de quelqu'un, pas lire la vraie. Jamais essayé sur un vrai téléphone.
- Une réponse tordue pouvait bloquer le téléphone une minute (route) ou remplir sa mémoire (fichier géant) : le travail et la
  taille sont maintenant bornés (`roadRoute.ts`, `openFiles.ts`).
- Le numéro du vol ou du train n'est plus jamais lu dans la case « référence » d'un billet : c'est souvent celui du dossier.
- La page de confidentialité ne disait pas tout de ce que voient adsb.lol et GitHub : elle est complétée.

Limite acceptée : le relais des avions du site (`supabase/functions/avions`) répond à qui se fait passer pour le site. Il ne
donne que des avions publics, douze demandes par minute au plus ; quelqu'un qui voudrait nuire peut user les 500 demandes du
jour, et le radar des avions du site se tait jusqu'au lendemain. Un compteur plus sûr demanderait une table dans la base.

## Ajouts du 2 janvier 2027 : ce qui se voit ou sort du téléphone

- **Partage vers une autre app** : la position cachée est effacée de la copie qui part (photo, photo brute, vidéo même très
  longue, billet en image, film). Le fichier rangé dans l'app n'est pas touché (`src/services/locationFreeCopy.ts`).
- **« Mes papiers » sur un téléphone sans code** : ils restent fermés, l'écran prévient, et il faut confirmer pour ouvrir.
  Un papier que le téléphone n'a pas pu chiffrer est marqué « Pas chiffré ». La clé ne se lit plus que téléphone déverrouillé.
- **Rappels** : ni lieu, ni heure, ni vol sur l'écran verrouillé. Réglages › Sécurité › « Détails dans les rappels » les remet.
- **Numéro de dossier** : masqué sur un billet et une étape, montré d'un toucher. Un numéro de vol ou de train reste visible.
  Le carnet de voyage en PDF, lui, les écrit en entier : c'est son rôle, il sert sans réseau.

Vérifié par des tests simulés seulement : à essayer sur un vrai iPhone.

## Ce qui reste (limites honnêtes)

- Le chiffrement **de bout en bout** est actif depuis le 25 décembre 2026 (`docs/CHIFFREMENT-BOUT-EN-BOUT.md`).
  Restent visibles du serveur : prénoms, qui participe à quel voyage, dates et heures d'envoi.
- La position GPS cachée dans les photos et vidéos est effacée avant l'envoi au groupe (25 décembre 2026) et avant tout
  partage vers une autre app (2 janvier 2027). Si elle n'a pas pu être effacée, rien ne part.
- Un album ou un billet partagé depuis le site puis repassé en privé : son fichier chiffré reste en ligne, mais plus personne
  d'autre ne peut le lire. Il s'efface avec la photo ou le billet (ménage une fois par jour).
- Sur le web, la session est gardée par le navigateur (chiffrée, mais sans vrai coffre). Sur un
  ordinateur partagé : se déconnecter. Tant que le site est sur `github.io`, ne publier AUCUN autre
  site sur le même compte GitHub : il partagerait le même stockage.
- Un compte supprimé peut rester utilisable jusqu'à 1 h sur un appareil déjà connecté (durée de vie
  de la session).
- Le code d'invitation figure dans l'adresse du lien : qui reçoit le lien peut entrer (c'est le but).
  Retirer quelqu'un annule les codes.
- Quelqu'un qui a quitté un voyage garde ce qui était déjà sur son téléphone, et peut encore effacer
  les fichiers qu'il avait lui-même déposés.
- Un participant peut tricher sur des détails sans gravité (cocher une case « au nom » d'un autre).
- Les fichiers d'une personne qui ne rouvre jamais l'app restent en ligne jusqu'à la suppression de
  son compte (un ménage automatique côté serveur est à prévoir).
- Offre gratuite de Supabase : pas de sauvegarde restaurable à la demande.
- Pas encore testé à deux vraies personnes, ni sur un vrai iPhone pour le coffre du téléphone.

## À faire par le propriétaire (personne d'autre ne peut le faire)

1. ✅ **Double authentification** sur Supabase, GitHub, Gmail, Proton (contact) et OVH (nom de domaine),
   faite le 18/12/2026.
2. **Révoquer le jeton Supabase** donné à l'assistant dès la fin des tests (Account → Access Tokens →
   Revoke) et retirer l'entrée `api.supabase.com` des « Secrets réseau ». Tant qu'il existe, c'est le
   plus gros risque : il donne tous les droits sur le projet.
3. ✅ Supabase → Authentication : durée de validité du code / lien de connexion à **10 minutes**
   (faite le 18/12/2026, vérifiée : 600 secondes).
4. Supabase → Database → Settings : **imposer SSL** ; plus tard, CAPTCHA à la connexion et service
   d'envoi d'e-mails dédié.
5. ✅ GitHub → Settings → Code security : **alertes Dependabot** activées (18/12/2026). Reste à
   protéger `master` (Settings → Branches).
6. ✅ **Adresse de contact publique** `contact@bagagang.com` (boîte OVH, testée le 18/12/2026).
   `bagagang@proton.me` (double validation) reste l'adresse de secours des comptes, jamais publiée.
7. Nom de domaine `bagagang.com` acheté chez OVH le 18/12/2026. Reste à y installer la version web : tout est prêt, voir
   `docs/SUITE.md` (« Passer sur bagagang.com »). Aujourd'hui elle partage son
   adresse avec tout autre site du même compte GitHub.

## Pour qui modifie le code

Règles dans `CLAUDE.md` (section « Sécurité ») et `.claude/rules/securite-synchro.md`. L'essentiel :

- nouvelle table : droits explicites, RLS, règles `_members_only` / `_keep_trip`, limite de taille ;
- nouvelle fonction SQL : fermée par défaut, `grant execute` explicite ;
- nouveau champ JSON ou fichier synchronisé : l'ajouter à `sanitizeRemoteRow` ;
- nouvel hôte réseau : l'ajouter à `scripts/web-security.mjs` (et à `scripts/earth/page.html` pour la carte) ; s'il donne des IMAGES
  (photos du ciel), aussi à `img-src` dans les deux : MapLibre les charge comme des images, `connect-src` ne suffit pas (un test le vérifie) ;
- après tout changement de `supabase/schema.sql` : rejouer `supabase/tests/securite/`.
