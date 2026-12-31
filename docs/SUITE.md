# Escale — comptes à créer, coûts et feuille de route

Document rédigé le 13 décembre 2026, complété le 14 décembre 2026. Les prix sont des **ordres de grandeur relevés à cette date** :
vérifiez-les sur le site de chaque service avant de vous engager.
Rien de tout cela n'est nécessaire pour tester la version actuelle : elle fonctionne sans aucun compte.

## 1. Comptes et services à créer (par vous, le moment venu)

| Pour quoi faire | Service | Coût indicatif | Quand |
| --- | --- | --- | --- |
| Publier sur l'App Store, TestFlight, notifications push, cartes Wallet, Live Activities | **Apple Developer Program** | 99 $ / an (≈ 99 € / an) | Dès que l'on veut sortir d'Expo Go (version 0.2) |
| Publier sur Google Play | Google Play Console | 25 $ une seule fois | Au moment de la version Android |
| Fabriquer l'app installable dans le cloud (sans Mac) et envoyer des mises à jour | **Expo EAS** (compte Expo) | Gratuit pour démarrer (nombre limité de builds par mois, file d'attente lente) ; formule Starter ≈ 19 $ / mois + usage | Version 0.2 |
| Comptes utilisateurs, base de données, synchro entre téléphones, chat temps réel | **Supabase** | Gratuit pour développer (500 Mo de base, 1 Go de fichiers, projet mis en pause après une semaine sans activité) ; **Pro ≈ 25 $ / mois** pour une vraie utilisation | Version 0.2 |
| Stockage des photos et vidéos | Supabase Storage (inclus dans la formule Supabase) ou **Cloudflare R2** | R2 : ≈ 0,015 $ par Go et par mois, téléchargements gratuits, 10 Go offerts. Vidéo en streaming (Cloudflare Stream) : ≈ 5 $ pour 1 000 minutes stockées + 1 $ pour 1 000 minutes regardées | Version 0.2 (Supabase), R2 si les volumes grossissent |
| Chat de groupe temps réel | **Supabase Realtime** (inclus) | Inclus dans Supabase | Version 0.3 |
| Notifications push | Service push d'Expo + clé Apple (APNs) + Firebase (Android) | Gratuit (nécessite le compte Apple Developer) | Version 0.3 |
| Story Instagram en un geste, publication Instagram / Facebook | **Meta for Developers** (créer une « app » Meta) | Gratuit. La publication automatique exige une validation de l'app par Meta et des comptes Instagram professionnels | Version 0.5 |
| Partage direct et publication TikTok | **TikTok for Developers** | Gratuit. Publication publique soumise à un audit de l'app par TikTok | Version 0.5 |
| Cartes Apple Wallet générées par l'app | Certificat « Pass Type ID » (dans le compte Apple Developer) + petit serveur de signature (fonction Supabase) | Inclus dans les comptes ci-dessus | Version 0.4 |
| Cartes Google Wallet | Google Wallet API (compte émetteur à faire valider par Google) | Gratuit | Version 0.4 (Android) |
| Suivi des vols en direct (retards, portes) | AeroDataBox, FlightAware AeroAPI ou Aviationstack | AeroDataBox : petit quota gratuit puis quelques dollars par mois ; FlightAware AeroAPI : paiement à la requête, ≈ 5 $ offerts par mois ; Aviationstack : 100 requêtes gratuites par mois (usage non commercial), puis ≈ 50 $ / mois | Version 0.6 |
| Vidéo souvenir automatique | Higgsfield (votre abonnement actuel, en crédits) | Selon votre formule | Version 0.5 |
| Liens d'invitation « escale.app/rejoindre/… » | Nom de domaine | ≈ 10 à 15 € / an | Version 0.2 |
| Appel vidéo de groupe **à l'intérieur** d'Escale | Un service d'appels vidéo prêt à l'emploi : **LiveKit Cloud** ou **Daily** (il faut aussi le « development build », car Expo Go ne contient pas le module vidéo nécessaire) | LiveKit : formule gratuite avec un quota mensuel de minutes (≈ 5 000), puis ≈ 50 $ / mois. Daily : 10 000 minutes-participant gratuites par mois, puis ≈ 0,004 $ la minute-participant | Version 0.3 |
| Carte de l'itinéraire sur **Android** (version installable) | Clé **Google Maps Platform** (Maps SDK for Android) | L'affichage d'une carte dans une app mobile n'est en principe pas facturé, mais un compte Google Cloud avec moyen de paiement est exigé ; à confirmer sur la page des tarifs | Version Android |

**Budget réaliste pour une première vraie version partagée avec des amis :** Apple Developer (≈ 99 € / an) + Supabase Pro
(≈ 25 $ / mois) ; le reste peut rester gratuit au début.

Je ne crée aucun de ces comptes et ne saisis aucune clé à votre place : vous les créez, puis vous fournissez les clés
dans un fichier `.env` local (jamais dans le dépôt Git).

## 2. Feuille de route

**Version 0.1 — cette version : prototype sur un seul téléphone.**
Tout fonctionne en local, avec de faux voyageurs pour tester les vues privées et partagées. Depuis le 14 décembre :
itinéraire jour par jour avec points GPS, cartes postales (envoi par Messages, impression), montages vidéo avec
CapCut, appels et messages via FaceTime, Téléphone, WhatsApp ou Messages, espace Souvenirs, contrôle hors ligne et
carnet PDF.
Version 0.2 du prototype (même principe, toujours sur un seul téléphone) : dépenses en graphiques (Moi / Chacun /
Voyage), film monté et joué dans l'app avec transitions, effets et musiques libres de droits (CapCut en option),
« Activités proches de la vôtre » avec centres d'intérêt et « Où manger ensuite ? », programmes par sous-groupe et
« Qui y va ? », « Comment se déplacer ici ? », plan simplifié de l'itinéraire, Souvenirs en dossiers, pastilles des
listes.

**Version 0.2 — vrais comptes et synchronisation**
- Créer le projet Supabase, appliquer `supabase/schema.sql` (les règles privé / partagé y sont déjà écrites pour la base).
  Fait le 16 décembre 2026 : quand un participant quitte le voyage, la base donne, comme l'app, ses éléments partagés
  (listes, albums, événements, billets) à quelqu'un qui les voyait déjà, le créateur du voyage de préférence.
  Les nouvelles tables (sous-groupes, centres d'intérêt, réglages du film, mobilité du voyage) et leurs règles sont
  dans le schéma ; il se charge sans erreur dans Postgres 16, et les règles des sous-groupes ont été essayées avec deux
  personnes simulées. À traiter en branchant la base : la légende qu'un auteur écrit sur un média de son film est
  gardée dans les réglages du montage, lisibles par tous ceux qui voient le montage, même s'ils ne voient pas ce
  média (l'app la masque à l'écran ; en base, il faudra la ranger avec la visibilité du média).
- Connexion (e-mail « lien magique », « Se connecter avec Apple »), invitation des participants par lien.
- Moteur de synchronisation branché sur `db.subscribe` / `db.applyRemote` ; envoi des photos, vidéos, billets, images
  de cartes postales et vidéos de montage vers le stockage en ligne. Le téléphone garde une copie de tout : le
  voyage reste consultable sans réseau (c'est déjà le cas aujourd'hui, puisque tout est local).
- Passage d'Expo Go à un « development build » (EAS) ; distribution aux amis par TestFlight.

**Version 0.3 — chat temps réel et notifications push**
- Transport temps réel du chat (remplace `localChatTransport`), accusés de lecture synchronisés, file d'envoi hors ligne réelle.
- Notifications push (nouveau message, dépense ajoutée, liste partagée), messages vocaux.
- Appel vidéo de groupe dans Escale (LiveKit ou Daily, voir le tableau) : aujourd'hui, Escale passe la main à
  FaceTime, Téléphone, WhatsApp ou Messages.

**Version 0.4 — billets et Wallet**
- Génération de cartes Apple Wallet (serveur de signature) et bouton « Ajouter à Wallet » actif ; Google Wallet.
- Import par transfert d'e-mail, lecture automatique des PDF (horaires, références), scan en direct d'un code-barres dans le viseur de l'appareil
  photo (codes Aztec, PDF417). Aujourd'hui, Escale lit déjà le QR code d'une photo ou d'une capture d'écran du billet.

**Version 0.5 — réseaux sociaux**
- Story Instagram en un geste, partage TikTok direct, carrousel multi-photos en un seul partage.
- Vidéo souvenir automatique (voir ci-dessous), statistiques de publication. Toujours sur action explicite.

**Version 0.6 — vols en direct**
- Suivi des vols (retard, porte, tapis bagages), rappels intelligents recalculés, Live Activities sur l'écran verrouillé.

**Version 0.7 et suivantes** : coffre à documents, sondages, fonds de carte téléchargés à l'avance (aujourd'hui, sans
réseau, l'itinéraire s'affiche en schéma), réordonner les médias d'un montage en les faisant glisser.

**Version 1.0 — publication** : politique de confidentialité (RGPD), fiche App Store, revue Apple, version Android sur Google Play.

Android : le code est commun. À chaque étape, prévoir un passage de vérification sur un téléphone Android.

## 3. Montage vidéo : le film dans Escale, CapCut en option

Depuis la version 0.2, le film se règle et se joue **dans Escale** (styles, transitions, effets, légendes, musiques).
Il ne devient pas un fichier vidéo dans Expo Go, faute d'encodeur vidéo : il faudra un « development build » pour
l'enregistrer dans Photos. CapCut reste l'option pour obtenir un fichier ou aller plus loin.
Sur le **site**, c'est « Bientôt » aussi : enregistrer l'écran du film avec `MediaRecorder` perd des images ou du son
dans Safari ; la piste sérieuse est WebCodecs (image depuis Safari 16.4, son depuis Safari 26), en redessinant le film
image par image, à essayer sur un vrai iPhone avant de l'annoncer.

Les musiques du film sont libres de droits. Les morceaux définitifs sont générés avec **ACE-Step 1.5** (modèle
ouvert, licence MIT), sur l'ordinateur de développement ; aucun service payant ni compte n'est utilisé. Pour changer
une musique, il suffit de déposer un fichier `.m4a` du même nom dans `assets/music/`.

CapCut ne propose ni interface de programmation ni moyen officiel de recevoir des fichiers d'une autre app. Le pont
actuel passe donc par l'app Photos : Escale y crée un album « Escale – titre du montage » avec les médias dans l'ordre
(si vous lui donnez l'accès complet à Photos ; sinon ils sont simplement ajoutés à Photos), puis ouvre CapCut. Depuis le
site, les médias passent par la feuille de partage du téléphone (« Enregistrer les images »). Une fois
le film exporté, vous le rapportez dans Escale en le choisissant dans votre photothèque. Exporter le film d'Escale en fichier est marqué « Bientôt » dans l'app ; la piste Higgsfield ci-dessous reste possible.

## 4. Vidéo souvenir avec Higgsfield (plus tard)

Les visuels de cette version (icône, illustrations d'accueil, couvertures d'albums) ont été générés avec Higgsfield.
Pour la vidéo souvenir, Higgsfield propose déjà les briques utiles :

- **image vers vidéo** : animer quelques photos choisies de l'album (léger mouvement de caméra) ;
- **salle de montage** (« editing room ») : assembler les séquences sur une ligne de temps, avec des coupes calées, puis exporter en 9:16 ;
- **musique et son** : générer une bande-son libre de droits, ou choisir un son tendance pour TikTok ;
- **amélioration** : agrandir la définition, recadrer en 9:16 ou 1:1.

Parcours envisagé : l'utilisateur choisit un album → l'app propose une sélection (favoris d'abord) → les médias partent
vers un petit serveur qui pilote Higgsfield → la vidéo revient dans l'album, **privée par défaut**, et l'utilisateur décide
ensuite de la partager. Deux règles à garder : seuls les médias que l'utilisateur a le droit de diffuser sont envoyés
(`canBroadcastMedia`), et l'envoi de photos vers un service extérieur demande un accord explicite.

## Vidéo d'ouverture BagaGang (en attente de crédits Higgsfield)

Tout est prêt dans `docs/kling-ouverture/` (images de départ et d'arrivée, prompt final, paramètres exacts).
Directive validée : les personnages de l'illustration d'accueil, identiques, aspirés par la valise corail dans un
tourbillon, la valise décolle, BagaGang apparaît dans le nuage de fumée. Catchy, fun, dynamique, 2 s maximum dans l'app.
Coût : 3 crédits (brouillon 480p) puis 7,5 crédits (1080p). Dès la recharge : lancer le brouillon et le montrer.

## Partenaires et revenus (prêt, inactif)

Tout est prêt et livré INACTIF : boutons « Réserver » (recherche neutre), mention « Partenaire », encart de lieu
partenaire, page « Suggestions et partenaires ». Avant le premier euro : micro-entreprise, documents de
`docs/legal/` complétés et relus, inscription aux programmes d'affiliation, puis ajout des identifiants dans
`src/data/partners/index.ts`. Guide pas à pas : `docs/legal/MONETISATION-ET-REGLES.md`.

## Remboursements PayPal et Wero (fait, sans compte)

- « Rembourser » (écran des soldes, pour celui qui doit l'argent) ouvre PayPal avec le montant déjà rempli
  (lien PayPal.Me), ou affiche le numéro et le montant à coller dans Wero. Puis « C'est payé » met les comptes à jour.
- Chacun ajoute son PayPal dans Réglages → « Mon PayPal » ; Wero utilise le numéro (« Mon numéro »).
- Pas de virement automatique : cela demanderait un statut d'établissement de paiement (ou d'agent) et des
  contrats avec PayPal / Wero, et la loi européenne (DSP2) impose que le payeur confirme lui-même.
- Plus tard, si Wero publie un lien de paiement entre particuliers, le brancher dans `src/domain/payments.ts`.
- À vérifier sur iPhone : le lien PayPal.Me ouvre bien l'app PayPal avec le montant (certains utilisateurs
  signalent un montant vide dans l'app quand la devise est dans le lien ; repli : retirer « EUR » du lien).

## Fiche personnelle (fait, sans compte)

À l'accueil : prénom (obligatoire), nom, puis « Plus d'options » (devise habituelle devinée d'après le
téléphone, téléphone, e-mail), puis « Vos goûts ». Tout se modifie dans Réglages → « Mon profil ».
Les goûts de la fiche sont repris dans chaque nouveau voyage (en privé) et s'ajustent voyage par voyage ;
la devise est proposée pour chaque nouveau voyage.

Reste à faire avec le serveur (Supabase) : transformer la fiche en vrai compte (connexion par e-mail avec
un code reçu), vérifier l'adresse, et synchroniser la table `profiles` (déjà décrite dans `supabase/schema.sql`,
lue par son titulaire seul).

## Aller à l'aéroport (fait, sans compte)

Sur la fiche d'un vol : « Aller à l'aéroport ». L'app reconnaît l'aéroport (code MRS, nom ou point GPS), demande
d'où l'on part (retenu pour les prochains vols), puis selon le mode (ma voiture, on me dépose, taxi, transports)
donne l'heure de départ conseillée (marge 1 h 30, 2 h ou 3 h), la distance, et des estimations d'essence, de
péages, de parking et de taxi. « Ajouter au planning » crée un trajet privé avec ces estimations en notes.

Limites assumées : pas de bouchons, péages et parkings approximatifs (boutons « Calculer les péages » et
« Comparer les parkings » vers une recherche web). 89 aéroports connus (`src/data/airports.ts`) : France, voisins, capitales et grandes villes d'Europe ;
noms, pays et coordonnées seulement.

« Je connais le trajet » masque la carte sur tous les vols (à réactiver dans « Mon profil »).

## Je suis arrivé (fait, sans compte)

Sur la fiche d'un vol, d'un train ou d'un bateau : « Aide-moi » ou « On se débrouille ». L'aide donne :
- l'itinéraire jusqu'au logement (en transports, en voiture / taxi, à pied) et « Montrer au chauffeur » (adresse en
  grand + « À cette adresse, s'il vous plaît » dans la langue d'ici) ;
- « Taxis, VTC, trains » : l'écran « Comment se déplacer ici ? », arrivée mise en avant (liens officiels du catalogue) ;
- « Traduire avec l'appareil photo » : ouvre Google Traduction (le mode caméra est dans l'app) ;
- 12 phrases utiles SANS réseau, en 17 langues : anglais, espagnol, italien, portugais, allemand, néerlandais,
  polonais, tchèque (aussi pour la Slovaquie), hongrois, roumain (aussi Moldavie), croate (aussi Bosnie, Serbie,
  Monténégro), grec (aussi Chypre), turc, suédois, danois, norvégien, finnois. L'écran propose la langue d'ici et
  l'anglais ; les autres sont derrière « Autres langues » ;
- le 112 dans les pays où il répond.

Limites : la langue et le 112 ne sont devinés que pour les vols vers un aéroport connu (sinon anglais, pas de 112) ;
la traduction en direct DANS BagaGang demandera un « development build » (module natif absent d'Expo Go).

## Infos officielles des aéroports (fait le 15 décembre 2026)

68 aéroports sur 89 (dont Bruxelles, Rome, Zagreb, Nantes, Ajaccio, Bastia et Varsovie, ajoutés le 17 décembre) ont leurs navettes, trains, bus, taxis (forfaits), VTC, loueurs, parkings officiels et téléphone,
recopiés depuis leur site et vérifiés (voir `docs/aeroports/README.md`). Visibles dans « Aller à l'aéroport »
(« Rejoindre l'aéroport ») et « Je suis arrivé » (« Depuis l'aéroport »).
Manquent (sites protégés ou injoignables) : Paris-CDG, Orly, Bruxelles, Rome, Lisbonne, Nantes, Ajaccio, Bastia,
Amsterdam, Copenhague, Riga, Vilnius, Varsovie, Bratislava, Zagreb, Belgrade, Skopje, Pristina, Sofia, Athènes, Chișinău,
Stuttgart, Édimbourg, Birmingham, Milan (Malpensa, Linate), Venise, Porto, Faro, Split, Dubrovnik.
Les phrases utiles restent en anglais là où la langue n'est pas embarquée (pays baltes, Slovénie, Bulgarie, Albanie,
Macédoine du Nord, Islande). Traductions faites sans locuteur natif : à faire relire si possible.
À refaire une fois par an : les prix changent.

## Importer un billet depuis Wallet (fait, sans compte)

« Nouveau billet » → « Depuis Apple Wallet » : un guide en trois étapes (dans Cartes, « ••• » → « Partager la carte » →
« Enregistrer dans Fichiers »), puis « Choisir le fichier ». BagaGang lit la carte .pkpass sur le téléphone et remplit
le billet (trajet, date, place, n° de vol, porte, passager, QR code). Le vol ajouté au planning a aussitôt « Aller à
l'aéroport » et « Je suis arrivé ». Repli si la compagnie interdit le partage : capture d'écran (le QR code est lu).

Limite d'Apple, même AVEC un compte développeur : aucune app ne peut lire les cartes rangées dans Wallet, sauf celles
qu'elle a créées. Pour aller plus vite plus tard (development build) : recevoir directement la carte via « Partager →
BagaGang » (extension de partage) et créer NOS cartes Wallet (compte Apple Developer + serveur de signature, voir plus haut).

## À reprendre plus tard : test à deux (en attente d'un ami disponible)

État au 17 décembre 2026 : Supabase est branché, la version web
(https://heliospassenger12-art.github.io/bagagang) est en ligne, et la connexion par le lien de
l'e-mail marche sur l'iPhone (compte créé, fiche arrivée sur le serveur). Le test à deux personnes
reste à faire, quand quelqu'un pourra essayer.

1. Inviter l'ami dans l'équipe Supabase (sinon il ne reçoit pas l'e-mail de connexion) :
   https://supabase.com/dashboard/org/_/team → Invite, rôle le plus limité.
2. Créer un voyage, le partager en ligne, envoyer le lien d'invitation.
3. L'ami ouvre le lien dans Safari, se connecte avec son e-mail, rejoint le voyage.
4. Vérifier : dépenses, messages, photos partagées visibles des deux côtés ; rien de privé ne passe.
5. Depuis le durcissement du 18 décembre (voir `docs/SECURITE.md`), vérifier aussi : le lien d'invitation
   (créé par le serveur), l'envoi puis l'arrivée d'une vraie photo et d'un billet, retirer un partage
   (l'élément disparaît chez l'autre), « Signaler » dans le chat, et sur le web la question de
   confirmation quand on ouvre un lien de connexion demandé depuis un autre appareil.

Limites : 2 e-mails de connexion par heure pour tout le projet ; e-mail en anglais, lien seulement
(pas de code) tant qu'aucun service d'envoi d'e-mails n'est branché.

Après les tests (sécurité) : révoquer le jeton Supabase donné à Claude (Account → Access Tokens →
Revoke) et supprimer l'entrée api.supabase.com des « Secrets réseau » de l'environnement Claude.

## Partage entre téléphones (en cours, décembre 2026)

Prêt dans le code : compte par code reçu par e-mail, invitation par code ou lien, et partage entre téléphones
des voyages, participants, dépenses, listes, planning, billets (avec leur PDF), chat (photos comprises), albums
photo, cartes postales, films souvenirs et fiche personnelle (sur vos autres téléphones seulement, personne d'autre ne la lit).
La légende d'une photo dans un film ne se voit que par ceux qui voient aussi cette photo.
Hors ligne, les changements attendent et partent au retour du réseau.
Restent sur le téléphone : « Mes papiers » et la dernière sélection pour CapCut. Une fois connecté, un nouveau voyage ne contient plus de voyageurs de démonstration.
Limite de l'offre gratuite Supabase : 1 Go de fichiers et 50 Mo par fichier (une longue vidéo ne partira pas).

**À faire par vous, une seule fois :**

> **Sans ordinateur :** suivre le guide « Brancher BagaGang depuis l'iPhone » (page créée dans la conversation le
> 17 décembre 2026) : Supabase dans Safari, puis version web sur GitHub Pages. La version test dans Claude ne peut
> joindre aucun site extérieur : elle ne se connectera jamais à Supabase.


1. Supabase : créer le projet `bagagang` (région Europe).
2. SQL Editor : coller tout `supabase/schema.sql`, puis **Run** (déjà collé ? d'abord `supabase/reinitialiser.sql`).
   Base déjà installée AVANT le 17 décembre 2026 et que vous voulez garder : coller plutôt
   `supabase/mise-a-jour-2026-12-17.sql`, puis **Run** (sans risque si on le relance).
3. Authentication > Emails : dans les modèles « Confirm signup » ET « Magic Link », ajouter `{{ .Token }}` dans le texte
   (c'est le code à 6 chiffres ; le premier sert à la toute première connexion, le second aux suivantes).
   Sans cela, l'e-mail ne contient qu'un lien et l'app ne peut pas se connecter.
4. Project Settings > API : copier l'adresse du projet et la clé **publishable** (ou « anon »).
5. Sur l'ordinateur : copier `.env.example` en `.env` et y coller ces deux valeurs.
   Jamais la clé « secret » / « service_role », jamais le mot de passe de la base.
6. Relancer `npx expo start`. Réglages > Compte : se connecter.
7. Les avis « Donner mon avis » (anonymes) se lisent dans Supabase : Table Editor > `feedback`.

**Comment ça marche (pour mémoire) :** chaque téléphone garde tout son voyage ; seuls les voyages pour lesquels on
a créé une invitation partent en ligne. Un voyage avec des voyageurs de démonstration ne peut pas partir en ligne.
En cas de modification au même moment, la dernière arrivée au serveur gagne, et tous les téléphones finissent avec les mêmes comptes (testé, même avec un téléphone à l'heure fausse). Les règles de la base (RLS) décident de qui voit quoi :
une dépense perso ne quitte jamais son auteur.

## Version web pour les amis (prête, à publier par vous)

Le lien d'invitation ouvre la version web : vos amis rejoignent le voyage depuis leur navigateur, iPhone ou Android,
sans rien installer. La publication se fait sur GitHub Pages (gratuit), par vous :

1. Créer un dépôt GitHub (par exemple `bagagang`) et y envoyer le projet.
2. Dans le dépôt : Settings > Pages > Source : « GitHub Actions ».
3. Settings > Secrets and variables > Actions > onglet « Variables » : ajouter `EXPO_PUBLIC_SUPABASE_URL` et
   `EXPO_PUBLIC_SUPABASE_KEY` (la clé publishable, jamais la clé secret).
4. Chaque envoi sur `master` republie le site : `https://<votre-compte>.github.io/bagagang`.
5. Dans votre `.env` : `EXPO_PUBLIC_WEB_URL=https://<votre-compte>.github.io/bagagang` (les invitations envoyées
   depuis l'iPhone utiliseront ce lien).

Dans le navigateur, les fichiers (photos, PDF des billets) des autres ne s'affichent pas encore : seulement dans l'app.
Les vôtres y restent, chiffrés, même page fermée.

## Passer sur bagagang.com (prêt depuis le 26 décembre 2026, à faire par vous)

Le site prend l'adresse réglée dans GitHub (`actions/configure-pages` dans `web.yml`) : aucun code à changer ce jour-là.

**Attention, avant de commencer.** Sur le site, un voyage est rangé dans le navigateur, pour UNE adresse. Sur
`bagagang.com`, on repart d'un navigateur vide : seuls reviennent les voyages en ligne (compte + code de secours), sans leurs photos. L'ancienne
adresse renvoie vers la nouvelle dès l'étape 3 : mettre AVANT en ligne les voyages à garder, et noter le code de secours.

1. **GitHub** (profil → Settings → Pages → Add a domain) : prouver que `bagagang.com` est à vous. GitHub donne une ligne TXT.
2. **OVH** (Noms de domaine → bagagang.com → Zone DNS). Ne pas toucher aux lignes MX, ni aux TXT de l'e-mail (`contact@`) :
   - ajouter la ligne TXT de l'étape 1, puis finir la vérification dans GitHub ;
   - enlever les cinq lignes posées par OVH (relevées le 26/12) : domaine seul, A `51.91.236.255` et AAAA `2001:41d0:301::29` ;
     `www`, A `51.91.236.255`, AAAA `2001:41d0:301::29` et TXT `3|welcome` (un CNAME n'accepte aucune autre ligne à côté) ;
   - ajouter quatre lignes A, sous-domaine vide : 185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153 ;
   - ajouter une ligne CNAME : `www` → `<votre-compte>.github.io.` (avec le point final).
3. **GitHub** (dépôt → Settings → Pages → Custom domain) : `bagagang.com`, Save. Puis, aussitôt, Actions → « Version web » →
   Run workflow : entre les deux, le site s'affiche mal.
4. Quand le certificat est prêt (jusqu'à 24 h) : cocher « Enforce HTTPS ».
5. **Supabase** (Authentication → URL Configuration) : Site URL `https://bagagang.com/`.

Revenir en arrière : enlever le nom à l'étape 3 et relancer « Version web » ; les voyages de l'ancienne adresse sont encore là,
si le navigateur ne les a pas effacés entre-temps (Safari le fait pour un site non visité pendant plusieurs jours).

## Avant l'App Store : compte et confidentialité (prêt dans le code)

- **Supprimer mon compte** (Réglages > Compte) : exigé par Apple. Vos photos, éléments privés, coordonnées et
  compte sont effacés du serveur ; les dépenses et messages communs restent au groupe sous « Compte supprimé ».
  Si `supabase/schema.sql` a déjà été collé : suivre `docs/JOURNEE-ORDI.md`, partie 1 (remise à zéro puis schéma).
- **Politique de confidentialité** : complétée le 16 décembre 2026 (« l'équipe BagaGang », contact
  contact@bagagang.com, serveurs dans l'Union européenne : choisir une région Europe en créant le projet
  Supabase). Au premier envoi sur GitHub, elle apparaît à
  `https://<votre-compte>.github.io/bagagang/confidentialite.html`. C'est ce lien à donner à Apple ; il s'ouvre
  aussi depuis Réglages > Confidentialité. Avant l'App Store : Apple affiche le nom légal du développeur ; décider
  alors de garder « l'équipe BagaGang » ou d'y mettre ce nom.

## Envies et « Organiser le séjour » (étape 1)

Dans un voyage, tuile « Envies » : chacun écrit ses envies en vrac (une par ligne), touche « Moi aussi » sur
celles des autres, puis « Organiser le séjour » propose un programme jour par jour (envies les plus demandées
d'abord, dehors les jours de beau temps, déjeuner et dîner réservés sans inventer de restaurant). On décoche ce
qui ne va pas, puis « Ajouter au planning ». Les envies passent d'un téléphone à l'autre (si elles sont partagées).

- Météo : Open-Meteo, gratuit **pour un usage non commercial**. BagaGang reste gratuite ; mais dès qu'un partenaire
  rémunère l'app (commission), relire leurs conditions et, si besoin, prendre leur abonnement avant de signer.
- Base Supabase : la colonne `ideas` a été ajoutée à `trip_interests`. Si le schéma a déjà été collé :
  `docs/JOURNEE-ORDI.md`, partie 1 (remise à zéro avec `supabase/reinitialiser.sql`, puis `schema.sql`).
- Étape 2 : « Affiner avec l'IA », voir la section suivante.

## « Affiner avec l'IA » (étape 2) : à brancher depuis l'ordinateur

Dans « Organiser », le bouton « Affiner avec l'IA » demande à Claude, pour chaque envie, la durée, le meilleur moment
de la journée et si cela se fait dehors. Il n'apparaît que connecté, dans un voyage en ligne. Rien n'est inventé :
l'IA ne fait que classer les envies écrites par le groupe, l'app revérifie tout.

À faire par vous (je ne crée aucun compte et ne saisis aucune clé) :
1. Créer un compte sur la console Claude (platform.claude.com), ajouter un peu de crédit, **fixer une limite de
   dépense mensuelle**, puis créer une clé API. Ne jamais l'envoyer dans le chat.
2. Supabase → Edge Functions → « Deploy a new function » → « Via Editor », nom `organiser`, coller le contenu de
   `supabase/functions/organiser/index.ts`, puis Deploy.
3. Supabase → Edge Functions → Secrets : ajouter `ANTHROPIC_API_KEY` avec la clé.
4. Recoller `schema.sql` (il contient la limite de 20 demandes par personne et par jour).

Coût indicatif : quelques centimes par demande avec le modèle par défaut (`claude-opus-5-5`). Pour payer encore moins,
ajouter le secret `AI_MODEL` = `claude-haiku-5-5` (moins fin, nettement moins cher). Une même liste d'envies n'est
demandée qu'une fois par séance.

## Événements locaux (étape 3) : à brancher depuis l'ordinateur

Dans « Organiser », section « Pendant votre séjour » : « Trouver des événements » liste les concerts, spectacles et
matchs proches pendant le séjour, trouvés sur **Ticketmaster** (rien n'est inventé ; « Voir » ouvre la page
officielle avec billets et prix). Cocher un événement le met au brouillon à son heure ; s'il correspond à une envie
(« Concert », « Match de foot »…), elle n'est plus placée ailleurs. Le bouton n'apparaît que connecté, dans un voyage
en ligne. Pour tout le monde, « Chercher sur le web » ouvre une recherche neutre (ville + mois), utile pour les
expositions temporaires, peu présentes sur Ticketmaster.

À faire par vous (je ne crée aucun compte et ne saisis aucune clé) :
1. Créer un compte développeur gratuit sur developer.ticketmaster.com, créer une « app », copier sa
   **Consumer Key**. Ne jamais l'envoyer dans le chat.
2. Supabase → Edge Functions → « Deploy a new function » → « Via Editor », nom `evenements`, coller le contenu de
   `supabase/functions/evenements/index.ts`, puis Deploy.
3. Supabase → Edge Functions → Secrets : ajouter `TICKETMASTER_API_KEY` avec la clé.
4. Recoller `schema.sql` (il contient la limite de 30 recherches par personne et par jour).

À savoir :
- Quota gratuit : 5 000 appels par jour pour toute l'app (au-delà, Ticketmaster demande de respecter ses conditions et
  sa charte graphique pour l'augmenter). Une même recherche n'est faite qu'une fois par séance.
- Conditions Ticketmaster (relues sur leur documentation publique, copie de 2018 : à relire sur leur site avant
  d'ouvrir l'app au public) : citer la source (fait : « Source : Ticketmaster »), ne garder les événements que le temps
  utile (fait : rien n'est enregistré, sauf ce que vous ajoutez au planning), retirer sous 24 h un événement à la
  demande de son organisateur, et **ne pas tirer de revenus de leur API** sans accord : avant tout partenaire payant,
  leur demander.
- Aucun appel réel n'a pu être testé ici (pas de clé, site injoignable depuis le cloud) : premier essai à faire
  avec Expo Go une fois la clé posée.

