# Escale — organiser un voyage à plusieurs

App mobile tout-en-un pour voyager à plusieurs : listes de valise et to-do, dépenses partagées, albums photo/vidéo,
partage vers les réseaux sociaux, billets, planning avec rappels, chat de groupe — et, depuis cette version,
**itinéraire jour par jour avec points GPS**, **cartes postales** à envoyer par message ou à imprimer,
**mini-montages vidéo avec CapCut**, **appels entre voyageurs**, espace **Souvenirs** et **tout le voyage disponible
hors ligne**.
Elle fonctionne **sur un seul téléphone, sans aucun compte** : de faux voyageurs (Léa, Malik, Chloé) permettent
de tester ce que chacun voit, grâce au sélecteur **« Je suis… »**.

- Technologie : **Expo (React Native) + TypeScript**, un seul code pour iPhone et Android.
- Suite prévue (comptes, coûts, feuille de route) : [`docs/SUITE.md`](docs/SUITE.md).
- Règles du projet pour Claude Code : [`CLAUDE.md`](CLAUDE.md).

---

## 1. Tester sur votre iPhone (environ 10 minutes)

Vous avez besoin de votre iPhone et d'un ordinateur (Windows ou Mac) **connectés au même Wi-Fi**.
Rien à payer. Un **compte Expo gratuit** est nécessaire : depuis fin 2026, Expo Go l'exige pour ouvrir un projet
sur un vrai iPhone (sinon : « You need to be signed in to Expo Go and Expo CLI »).

### Étape 1 — Sur l'iPhone
Installez l'application gratuite **Expo Go** depuis l'App Store. C'est elle qui affichera Escale.

### Étape 2 — Sur l'ordinateur : installer Node.js (une seule fois)
Allez sur <https://nodejs.org>, téléchargez la version **LTS** (22 ou 24) et installez-la en laissant les choix par défaut.

### Étape 3 — Récupérer le projet
Décompressez le fichier `escale.zip` (clic droit → « Extraire tout… » sur Windows). Vous obtenez un dossier `escale`.

### Étape 4 — Ouvrir un terminal dans ce dossier
- **Windows** : ouvrez le dossier `escale` dans l'Explorateur, cliquez dans la barre d'adresse, tapez `cmd` puis Entrée.
- **Mac** : ouvrez l'app « Terminal », tapez `cd ` (avec l'espace), glissez le dossier `escale` dans la fenêtre, puis Entrée.

### Étape 5 — Installer puis lancer
Tapez ces deux commandes, l'une après l'autre (la première prend quelques minutes) :

```bash
npm install
npx expo start
```

Un grand **QR code** s'affiche dans le terminal.
Si Windows demande d'autoriser Node.js à traverser le pare-feu : cliquez sur **Autoriser** (réseau privé).

### Étape 5 bis — Se connecter au compte Expo (une seule fois)
1. Créez un compte gratuit sur <https://expo.dev/signup> (e-mail, nom d'utilisateur, mot de passe).
2. Dans le terminal, arrêtez Expo (`Ctrl + C`), tapez `npx expo login`, puis votre nom d'utilisateur et votre mot de
   passe (le mot de passe ne s'affiche pas quand on le tape : c'est normal). Relancez `npx expo start`.
3. Sur l'iPhone, ouvrez Expo Go, touchez l'icône de compte en haut à droite et connectez-vous avec **le même compte**.

### Étape 6 — Scanner
Ouvrez l'**appareil photo** de l'iPhone, visez le QR code, touchez le bandeau « Ouvrir dans Expo Go ».
Escale se charge (20 à 60 secondes la première fois).

### Étape 7 — Découvrir
1. Passez l'accueil, choisissez votre prénom.
2. Touchez **« Explorer un voyage de démonstration »** : un week-end à Rome déjà rempli (listes, dépenses, deux
   albums encore vides, planning avec lieux GPS, billet, chat, deux cartes postales). Pour essayer le montage vidéo
   ou une carte postale avec vos propres photos, ajoutez d'abord quelques photos dans l'onglet **Albums**.
   Sur la page du voyage, les raccourcis **Itinéraire**, **Cartes postales**, **Montage vidéo** et **Hors ligne** mènent
   aux nouveautés ; le **cœur** en haut de « Mes voyages » ouvre vos **Souvenirs**.
3. Sur la page du voyage, le bloc **« Je suis… »** (ou la pastille ronde en haut à droite des écrans) permet de devenir
   Léa, Malik ou Chloé : vous voyez alors ce que chacun voit. Un élément privé (cadenas) disparaît pour les autres ; un élément partagé (personnes) reste visible.

Pour arrêter : dans le terminal, `Ctrl + C`. Pour relancer plus tard : `npx expo start` dans le même dossier.

### Tester le mode hors ligne (mode avion)

Dans Expo Go, l'app est envoyée par votre ordinateur. Pour vérifier que « tout reste accessible sans réseau » :
1. avec le réseau, ouvrez une première fois chaque écran à tester (dont une carte postale, pour charger ses écritures) ;
2. passez l'iPhone en mode avion **sans fermer Expo Go** ;
   (si les écritures d'une carte postale n'ont pas eu le temps de se charger, Escale ne fabrique pas ses images avec
   une mauvaise écriture : la fiche le dit, et les refait d'elle-même au retour du réseau) ;
3. naviguez : voyage, listes, dépenses, albums, itinéraire (en schéma), cartes postales, Souvenirs, carnet PDF.

Si vous relancez Expo Go en mode avion, il affichera « could not connect » : c'est une limite d'Expo Go, pas de l'app.
La version installable (plus tard, voir `docs/SUITE.md`) contiendra tout et démarrera sans réseau.

### Si ça ne marche pas

| Problème | Solution |
| --- | --- |
| Le QR code s'ouvre mais l'app ne charge pas (« could not connect ») | Téléphone et ordinateur ne sont pas sur le même Wi-Fi, ou le Wi-Fi isole les appareils. Arrêtez (`Ctrl + C`) puis lancez `npx expo start --tunnel` (acceptez l'installation proposée) et scannez le nouveau QR code. |
| Expo Go affiche « Project is incompatible with this version of Expo Go » | Expo Go a été mis à jour vers une version plus récente que le projet (qui utilise le **SDK 58**). Dans le dossier, lancez `npx expo install expo@latest --fix`, puis de nouveau `npx expo start`. En cas d'erreur, demandez à Claude Code : « mets le projet à niveau vers le dernier SDK Expo ». |
| `npm` n'est pas reconnu | Node.js n'est pas installé, ou le terminal a été ouvert avant l'installation : fermez-le et rouvrez-le. |
| L'écran reste blanc ou une erreur rouge apparaît | Secouez le téléphone → « Reload ». Si l'erreur persiste, faites une capture d'écran : elle indique le fichier en cause. |
| Vous voulez repartir de zéro | Dans l'app : écran « Mes voyages » → Réglages (roue dentée) → « Réinitialiser l’application ». |

> Les notifications de rappel, l'appareil photo, la photothèque et la position demandent une autorisation la
> première fois : c'est normal, acceptez pour tester. Pour choisir un contact, l'iPhone ouvre sa propre fenêtre :
> aucune autorisation n'est demandée, Escale ne reçoit que le contact que vous touchez, et ne garde jamais le numéro
> d'un destinataire de carte postale.

---

## 2. Ce qui fonctionne, ce qui est simulé, ce qui reste à faire

### Fonctionne réellement (sur le téléphone, données enregistrées en local)

| Fonction | Détail |
| --- | --- |
| Mes voyages | Création (nom, destination, dates, type, devise, participants), voyage d'exemple, suppression. |
| Privé / partagé | Tout ce que vous créez est **privé par défaut**. Un badge (cadenas / personnes) est visible partout ; le propriétaire partage avec tout le groupe ou seulement certains, puis peut revenir en privé (les dépenses, elles, sont soit communes, soit perso). |
| Valise & to-do | Modèles par type de voyage (plage, ski, city-trip, week-end), catégories, case à cocher animée avec vibration, ligne barrée, annulation, barre « 12/20 effectués », masquer les éléments effectués, « coché par… » sur une liste partagée. |
| Dépenses | Qui a payé, partage égal / par parts / par montants, plusieurs devises avec taux modifiable, dépense perso privée, soldes, **« qui doit combien à qui » avec le minimum de virements** (algorithme testé), remboursements. |
| Albums | Plusieurs albums, photos et vidéos depuis la photothèque ou l'appareil photo, compression, grille, visionneuse plein écran avec lecture vidéo, favoris, tri, déplacer / copier, auteur de chaque média, enregistrer dans Photos. |
| Partage réseaux | Bouton Partager → feuille de partage de l'iPhone (Instagram, TikTok, WhatsApp, Snapchat, X, Facebook, AirDrop, Messages, Mail…), recadrage 1:1, 4:5, 9:16, légende pré-remplie et modifiable copiée dans le presse-papiers. Rien ne part sans votre geste ; le média privé d'un autre n'est jamais proposé. |
| Chat | Messages, photos, vidéos, réactions, réponses, accusés de lecture, envoi différé (mode hors ligne de démonstration), partage d'une dépense / liste / album / billet / événement dans la conversation. |
| Planning | Horaires saisis à la main, fuseaux horaires, **rappels par notification locale** (ex. vol : la veille, 3 h avant, 45 min avant). |
| Billets | Import PDF, image (QR code détecté dans l'image) ou carte `.pkpass`, lecture des cartes d'embarquement, privé / partagé, ajout au planning. |
| Itinéraire | Jour par jour (« Jour 2 · sam. 9 janv. ») ou tout le voyage : étapes numérotées avec leurs heures, carte d'Apple sur l'iPhone, distance entre deux étapes et total du jour. Les étapes sont les événements du Planning : on en ajoute avec « Ajouter une étape » ou par un appui long sur la carte. Un point GPS se place sur la carte, avec « Ma position actuelle », en cherchant l'adresse écrite dans le champ Lieu de l'étape, ou en collant des coordonnées ou un lien complet Plans / Google Maps. « Y aller » et « Ouvrir la journée » passent la main à Plans ou Google Maps (à pied, voiture, transports). Sans réseau, un schéma dessiné par l'app remplace la carte. |
| Cartes postales | 10 modèles, 13 mises en page (1 à 6 photos), cadres, 10 filtres, textes avec 8 écritures, autocollants dessinés et émojis, fonds, verso avec message, signature au doigt, timbre, cachet et adresse ; on déplace, agrandit et tourne au doigt, avec annuler / rétablir et « Surprends-moi ». Images haute définition (format A6), **envoi par Messages à un simple numéro** tapé ou choisi dans le répertoire, partage, enregistrement dans Photos, **impression** (A6, recto verso, feuille A4 à découper) et PDF, historique des envois. |
| Montage vidéo | Choix des photos et vidéos dans les albums (30 au plus), ordre, format (9:16, 1:1, 16:9), carton de titre, aperçu animé dans l'app ; puis guide en 3 étapes : Escale range la sélection dans un album de l'app Photos, ouvre CapCut, et vous y rapportez la vidéo finie, qui se lit et se partage depuis Escale. |
| Hors ligne | Tout est enregistré sur le téléphone : un écran vérifie, rubrique par rubrique, que le voyage est complet (éléments, fichiers, place occupée) et liste les seules actions qui demandent du réseau (fond de carte, recherche d'adresse, trajet dans Plans / Google Maps, envoi par message, partage vers une autre app, appels, CapCut) ; bandeau « Hors ligne — tout reste accessible » quand le réseau manque ; **carnet de voyage en PDF** (programme jour par jour, billets, listes, comptes, contacts) à garder ou imprimer. |
| Appels | Sur chaque participant (écran du voyage, en-tête du chat) : appel vidéo FaceTime, appel audio FaceTime, téléphone, WhatsApp ou message. Chacun note son numéro dans les Réglages (ou le choisit dans son répertoire). |
| Souvenirs | Depuis le cœur de « Mes voyages » : toutes vos cartes postales, vidéos et albums, tous voyages confondus (y compris terminés), avec filtres et « À la une » ; tout reste sur le téléphone, même sans réseau. Depuis une photo d'album : « Créer une carte postale » ; depuis un album : « Créer un montage ». |
| Apparence | Thème clair et sombre, tout en français. |

### Simulé dans cette version

- **Les autres voyageurs** : Léa, Malik et Chloé sont de faux participants sur votre téléphone. Leurs réponses dans le
  chat et leurs accusés de lecture sont automatiques. Leur numéro de téléphone est celui que vous notez pour eux,
  comme dans un carnet d'adresses.
- **Le « temps réel »** : tout reste sur votre iPhone. La couche de données est prête à être branchée sur un serveur
  (voir `supabase/schema.sql`), mais aucun serveur n'est utilisé.
- **Le mode hors ligne du chat** : un interrupteur de démonstration qui retient les messages puis les envoie.
- **Les taux de change** : valeurs indicatives intégrées, modifiables à la main (pas de taux en direct).

### Marqué « Bientôt » dans l'app (nécessite un compte, un serveur ou la version installable de l'app)

Ajouter à Apple Wallet · Story Instagram en un geste · vidéo souvenir automatique (fabriquée par Escale sans passer
par CapCut) · **appel vidéo de groupe à l'intérieur d'Escale** · synchronisation entre téléphones et sauvegarde en
ligne · messages vocaux (le micro du chat l'annonce quand on le touche).

### Prévu ensuite, pas encore visible dans l'app

Google Wallet · publication directe et statistiques · notifications push · suivi des vols en direct · import de
billets par e-mail · coffre à documents, sondages. Détail et ordre : [`docs/SUITE.md`](docs/SUITE.md).

### Limites connues

- Avec la feuille de partage d'iOS, une app ne peut envoyer qu'**un fichier à la fois** depuis Expo Go : pour un
  carrousel, Escale enregistre les images recadrées dans Photos et vous guide (ouvrir Instagram, choisir les photos,
  coller la légende).
- Sur iPhone, la détection dans une image ne reconnaît que les **QR codes** (pas les codes-barres allongés ni Aztec) ;
  le fichier d'origine reste consultable pour être scanné.
- iOS garde au plus 64 notifications programmées par app : Escale programme les 60 plus proches et complète à chaque ouverture.
- Les données ne sont pas sauvegardées ailleurs que sur le téléphone : supprimer Expo Go les efface.
- **CapCut** n'offre aucun moyen officiel de recevoir des photos d'une autre app : Escale les range dans un album de
  l'app Photos (« Escale – titre du montage »), vous les choisissez dans CapCut, puis vous rapportez la vidéo finie
  en la choisissant dans votre photothèque. Si l'iPhone ne donne à Escale qu'un accès limité aux photos, l'album ne
  peut pas être créé : les médias arrivent simplement dans « Récents ».
- **Appels** : Escale ouvre FaceTime, Téléphone, WhatsApp ou Messages ; l'appel lui-même se passe dans ces apps.
  WhatsApp s'ouvre sur la conversation (il n'existe pas de lien pour lancer directement l'appel) et demande un numéro
  avec indicatif de pays (+33…).
- **Cartes postales par message** : la carte part comme une image, depuis l'app Messages ; c'est vous qui appuyez sur
  Envoyer. Selon le destinataire et le forfait, elle arrive par iMessage ou par MMS.
- **Itinéraire** : les distances sont « à vol d'oiseau » ; le trajet réel et sa durée sont donnés par Plans ou Google
  Maps une fois ouverts. Le fond de carte demande du réseau (le schéma, lui, marche partout). Plans ne comprend les
  étapes intermédiaires d'une journée qu'à partir d'iOS 18.4. Les liens raccourcis (maps.app.goo.gl…) ne contiennent
  pas de coordonnées : ouvrez-les et copiez les coordonnées ou le lien complet.
- Le partage d'une carte postale ou d'une vidéo envoie **une image ou une vidéo à la fois** (limite d'iOS dans Expo Go).

### Garde-fous volontaires (ce ne sont pas des pannes)

- **Devise du voyage figée** dès qu'une dépense existe (même perso), et **participants cités dans une dépense
  commune non retirables** : sinon les comptes ne tomberaient plus juste.
- **Une dépense est soit commune** (visible de tout le groupe, elle entre dans les comptes), **soit perso** (privée,
  hors comptes) : pas de partage « à certains », sinon chacun verrait des comptes différents. Pour une dépense à deux,
  cochez seulement les personnes concernées dans la répartition.
- **Un album qui contient des photos d'autres participants ne peut pas être montré à plus de monde** par son
  propriétaire : seul l'auteur d'une photo décide de l'élargir (il peut la copier lui-même dans un album partagé).
  Même règle quand on copie la photo d'un autre. À l'inverse, **on ne peut pas retirer du partage l'auteur d'une
  photo présente dans l'album** : il ne verrait plus ses propres photos.
- **Quand un participant est retiré du voyage**, ce qu'il avait partagé (liste, album, événement, billet) passe à une
  personne qui le voyait déjà — le créateur du voyage de préférence ; ses éléments privés restent à lui. Ses **cartes
  postales et montages restent à lui** : les autres les voient toujours en lecture seule, mais personne ne peut les
  modifier ni les envoyer à sa place ; la vidéo terminée d'un de ses montages ne sort du téléphone (Partager,
  Enregistrer dans Photos) que si l'on confirme avoir son accord.
- Si vous portez le prénom d'un faux voyageur (Léa, Malik, Chloé), celui-ci prend un prénom de rechange (Nora…).
- **Envoyer un élément dans le chat** (dépense, billet, liste, album, événement) demande qu'il soit partagé avec le
  groupe : l'app propose de le partager d'abord.
- Un message en attente d'envoi (mode hors ligne) n'est visible que de son auteur tant qu'il n'est pas parti.
- **Une carte postale ou un montage est privé par défaut** ; seul son auteur le modifie, l'envoie, l'imprime, le
  duplique ou le supprime. Les autres ne voient une carte partagée qu'en lecture. Ceux qui voient un montage partagé
  peuvent partager ou enregistrer sa vidéo terminée, après avoir confirmé l'accord de son auteur.
- **Seule la personne qui a créé une étape** de l'itinéraire peut la placer ou la déplacer sur la carte (comme pour
  modifier un événement du planning) : dans le voyage de démonstration, plusieurs étapes sont celles de Malik ou de
  Chloé.
- **Photo d'un autre participant** sur une carte ou dans un montage : seulement s'il l'a partagée, et Escale vous
  demande de confirmer que vous avez son accord. Dans un montage partagé, chacun ne voit que les photos des albums
  qu'on lui a partagés.
- **Le numéro d'un destinataire de carte postale n'est jamais enregistré** : l'historique garde seulement le prénom
  (facultatif), le moyen et la date. En revanche, le nom et l'adresse écrits au dos font partie de la carte : si vous
  la partagez, les personnes choisies les voient.
- **Votre numéro de téléphone** n'est visible que des personnes qui voyagent avec vous ; vous seul pouvez le changer.
  Attention : le carnet PDF (y compris le « Carnet du groupe ») liste les numéros des voyageurs ; envoyé à quelqu'un
  d'extérieur au voyage, il les lui montre.
- **Supprimer un voyage** (réservé à son créateur) efface aussi ses cartes postales et montages vidéo, avec leurs
  fichiers : la confirmation donne le nombre de cartes et de montages que vous voyez et conseille de les enregistrer
  d'abord dans Photos.
- L'écran **Hors ligne**, le **carnet PDF** et les **Souvenirs** ne montrent et ne comptent que ce que la personne
  affichée a le droit de voir ; le « Carnet du groupe » ne contient que ce qui est partagé avec tout le groupe (ni éléments
  privés, ni éléments partagés avec seulement certains).

---

## 3. Comment cette version a été vérifiée

Cette version a été construite dans un environnement cloud **sans iPhone ni simulateur**. Ont été réellement exécutés :

- les tests automatiques (`npm test`, 1 281 tests répartis dans 57 fichiers) : logique des dépenses, des partages
  privé/partagé, des dates, des rappels, des billets, de l'itinéraire (distances, ordre des étapes, points GPS), des
  cartes postales (dessin, envoi, impression, accord des auteurs), des montages, du hors-ligne, des appels, des
  Souvenirs, et l'existence de tous les textes affichés ;
- la vérification TypeScript (`npm run typecheck`) et l'analyse du code (`npm run lint`) ;
- la construction du paquet iPhone (`npx expo export -p ios`) et de la version web (`npx expo export -p web`) ;
- un tour de l'app dans un navigateur (version web), en thème clair et sombre : 34 écrans, y compris la vue d'une
  autre participante qui ne doit pas voir les éléments privés ;
- 14 parcours joués « comme un utilisateur » (tout au toucher : onglets, cartes, formulaires), en clair et en sombre,
  tous réussis, sur les voyages, les listes, les dépenses, le chat, le planning, les billets, les albums, le partage, les réglages,
  et sur les nouveautés : créer un itinéraire jour par jour avec heures et points, composer une carte postale
  (modèles, photos, textes, autocollants, couleurs, dos), la préparer à l'envoi et à l'impression, créer un montage,
  l'écran Hors ligne, les appels, l'espace Souvenirs ;
- des relectures critiques indépendantes du code (confidentialité, spécificités iPhone, logique des comptes,
  conformité à la demande), dont les défauts trouvés ont été contre-vérifiés, corrigés et couverts par des tests.
  Pour les nouveautés : neuf défauts confirmés puis corrigés (par exemple, un participant retiré du voyage perdait
  ses cartes postales ; la photo d'un autre participant entrait sur une carte sans qu'on vous demande de confirmer que vous aviez son
  accord).

**N'ont pas pu être vérifiés ici** et sont donc à tester sur votre iPhone :

- vibrations, notifications, appareil photo, photothèque, feuille de partage, import de fichiers, clavier ;
- **Itinéraire** : la vraie carte (Plans d'Apple), le bouton « Ma position actuelle », la recherche d'adresse, l'ouverture
  de Plans / Google Maps pour le trajet ;
- **Cartes postales** : le choix d'un contact dans le répertoire, l'ouverture de Messages avec l'image jointe,
  l'impression et le PDF, la fabrication de l'image de la carte (sur iPhone, Escale refait seule une image restée
  blanche avec une deuxième méthode, qui ne s'essaie que sur un vrai téléphone ; si une carte sort quand même toute
  blanche, dites-le), les gestes à deux doigts
  (agrandir, tourner un autocollant), les polices décoratives ;
- **Montages** : l'enregistrement de l'album dans Photos et l'ouverture de CapCut ;
- **Appels** : l'ouverture de FaceTime, du téléphone, de WhatsApp et de Messages ;
- **Hors ligne** : l'app en mode avion (après un premier lancement avec réseau, voir plus haut), la fabrication du
  carnet PDF (partage, impression) et l'affichage de la place occupée ;
- la fenêtre d'accord qui s'affiche quand on prend la photo d'un autre participant pour une carte ;
- le défilement d'un album de plusieurs centaines de photos dans le choix de photo d'une carte.

Si quelque chose cloche, notez l'écran et le geste : la correction est en général rapide.

---

## 4. Skills Claude Code

Les « skills » sont des fiches de savoir-faire que Claude Code charge quand il travaille sur le projet.
Chaque candidat a été **lu en entier (SKILL.md et tous ses fichiers) avant toute installation**. Critères : utilité
pour ce projet, dépôt actif depuis moins de 6 mois, licence, qualité du SKILL.md, compatibilité avec le SDK 58 et
Expo Go, pas de doublon. Le nombre d'étoiles GitHub n'a pas pu être relevé (l'API GitHub n'était pas joignable depuis
l'environnement de travail) : la sélection repose sur l'éditeur du dépôt et la lecture du contenu.

### Installés (dans `.claude/skills/`, copies figées, documentation seule)

| Skill | Source | À quoi il sert |
| --- | --- | --- |
| expo-router | expo/skills (officiel Expo) | Navigation, onglets, écrans modaux |
| expo-native-ui | expo/skills | Interface au rendu natif iOS / Android |
| expo-design-system | expo/skills | Thème, composants cohérents |
| expo-animation | expo/skills | Animations (coche, transitions) |
| expo-data-fetching | expo/skills | Appels réseau et cache (pour le futur backend) |
| react-native-best-practices | callstackincubator/agent-skills | Performance React Native |
| react-native-testing | callstack/react-native-testing-library | Tests de composants |
| supabase-postgres-best-practices | supabase/agent-skills (officiel Supabase) | Base de données du futur backend |
| supabase-rls-policies | github/awesome-copilot | Règles d'accès privé / partagé dans la base |
| gdpr-compliant | github/awesome-copilot | Données personnelles (RGPD) |
| expo-security-permissions | itsoltech/agents | Autorisations (photos, caméra, notifications) |

Tous sous licence MIT. Seuls les fichiers `.md` et la licence ont été copiés (aucun script). Dans les skills Expo, le
paragraphe qui proposait d'envoyer un retour à Expo avec des détails du projet a été retiré.
Plugins officiels Anthropic activés : `feature-dev` et `pr-review-toolkit`. Provenance exacte : [`.claude/SKILLS.md`](.claude/SKILLS.md).

### Écartés (sains, mais pas utiles maintenant)

| Skill | Raison |
| --- | --- |
| expo-dev-client, eas-app-stores (expo/skills) | Utiles seulement à la sortie d'Expo Go et à la publication (version 0.2 et 1.0) |
| expo-project-structure | La structure du projet est déjà fixée dans `CLAUDE.md` |
| vercel react-native-skills, swm react-native-best-practices | Doublons de `react-native-best-practices` |
| frontend-design (Anthropic) | Pensé pour le web, pas pour le mobile |
| mobile-accessibility | Ne fonctionne pas seul (dépend d'autres skills absents) |
| i18n-best-practices | Lié à une bibliothèque non utilisée, avec incitation commerciale |
| test-driven-development | Se déclenche à chaque tâche et demande de supprimer le code écrit avant les tests |
| typescript-lsp | Demande des installations globales sur l'ordinateur |
| voltra, expo-apple-targets (widgets, Live Activities), axiom-payments, app-store-review, asc-release-flow, maestro | Hors périmètre de ce premier jet ; à réévaluer plus tard |
| social-media-api, ffmpeg, cloudflare, date-fns | Promotion d'un service ou outil non utilisé |

### À risque — NON installés, à valider par vous

| Skill | Ce qui pose question |
| --- | --- |
| eas-update (expo/skills) | Pré-autorise des commandes de publication sans demander |
| expo-upgrade (expo/skills) | Contient des commandes destructrices (`rm -rf node_modules .expo`) |
| supabase (skill principal) | Crée une connexion à un serveur distant, exécute du SQL directement, va chercher des pages web à chaque tâche. À décider au moment du backend |
| RubenGlez/mobile-design | Le dépôt contient un fichier chiffré illisible ; les fiches elles-mêmes semblent saines et pourraient être copiées une à une avec votre accord |
| security-guidance (Anthropic) | Installe des « hooks » qui s'exécutent automatiquement |
| skill-creator, ui-ux-pro-max, value-objects-money, pdf, powersync / expo-offline-first | Contiennent des scripts exécutables |
| higgsfield-generate | Demande d'installer un outil avec `curl … \| sh` |
| claude-security | Licence propriétaire, 187 fichiers |
| remotion-best-practices | Montage vidéo par code : lance des outils et des téléchargements ; à revoir pour la vidéo souvenir |

---

## 5. Pour les développeurs

```bash
npm test                # tests unitaires
npm run typecheck       # TypeScript
npm run lint            # analyse du code
npx expo export -p ios  # vérifie que le paquet iPhone se construit
npx expo start --web    # version navigateur (pour les tests automatiques)
```

Organisation du code, modèle privé / partagé et conventions : voir [`CLAUDE.md`](CLAUDE.md).
Un écran `/dev/ui` (accessible depuis les Réglages) montre tous les éléments du design system ; aide-mémoire dans `src/ui/README.md`.
