# Escale — organiser un voyage à plusieurs

Première version (« premier jet ») d'une app mobile tout-en-un : listes de valise et to-do, dépenses partagées,
albums photo/vidéo, partage vers les réseaux sociaux, billets, planning avec rappels et chat de groupe.
Elle fonctionne **sur un seul téléphone, sans aucun compte** : de faux voyageurs (Léa, Malik, Chloé) permettent
de tester ce que chacun voit, grâce au sélecteur **« Je suis… »**.

- Technologie : **Expo (React Native) + TypeScript**, un seul code pour iPhone et Android.
- Suite prévue (comptes, coûts, feuille de route) : [`docs/SUITE.md`](docs/SUITE.md).
- Règles du projet pour Claude Code : [`CLAUDE.md`](CLAUDE.md).

---

## 1. Tester sur votre iPhone (environ 10 minutes)

Vous avez besoin de votre iPhone et d'un ordinateur (Windows ou Mac) **connectés au même Wi-Fi**.
Aucun compte à créer, rien à payer.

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

### Étape 6 — Scanner
Ouvrez l'**appareil photo** de l'iPhone, visez le QR code, touchez le bandeau « Ouvrir dans Expo Go ».
Escale se charge (20 à 60 secondes la première fois).

### Étape 7 — Découvrir
1. Passez l'accueil, choisissez votre prénom.
2. Touchez **« Explorer un voyage de démonstration »** : un week-end à Rome déjà rempli (listes, dépenses, albums, planning, billet, chat).
3. Sur la page du voyage, le bloc **« Je suis… »** (ou la pastille ronde en haut à droite des écrans) permet de devenir
   Léa, Malik ou Chloé : vous voyez alors ce que chacun voit. Un élément privé (cadenas) disparaît pour les autres ; un élément partagé (personnes) reste visible.

Pour arrêter : dans le terminal, `Ctrl + C`. Pour relancer plus tard : `npx expo start` dans le même dossier.

### Si ça ne marche pas

| Problème | Solution |
| --- | --- |
| Le QR code s'ouvre mais l'app ne charge pas (« could not connect ») | Téléphone et ordinateur ne sont pas sur le même Wi-Fi, ou le Wi-Fi isole les appareils. Arrêtez (`Ctrl + C`) puis lancez `npx expo start --tunnel` (acceptez l'installation proposée) et scannez le nouveau QR code. |
| Expo Go affiche « Project is incompatible with this version of Expo Go » | Expo Go a été mis à jour vers une version plus récente que le projet (qui utilise le **SDK 58**). Dans le dossier, lancez `npx expo install expo@latest --fix`, puis de nouveau `npx expo start`. En cas d'erreur, demandez à Claude Code : « mets le projet à niveau vers le dernier SDK Expo ». |
| `npm` n'est pas reconnu | Node.js n'est pas installé, ou le terminal a été ouvert avant l'installation : fermez-le et rouvrez-le. |
| L'écran reste blanc ou une erreur rouge apparaît | Secouez le téléphone → « Reload ». Si l'erreur persiste, faites une capture d'écran : elle indique le fichier en cause. |
| Vous voulez repartir de zéro | Dans l'app : écran « Mes voyages » → Réglages (roue dentée) → « Réinitialiser l’application ». |

> Les notifications de rappel, l'appareil photo, la photothèque et la feuille de partage demandent une autorisation
> la première fois : c'est normal, acceptez pour tester.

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
| Apparence | Thème clair et sombre, tout en français. |

### Simulé dans cette version

- **Les autres voyageurs** : Léa, Malik et Chloé sont de faux participants sur votre téléphone. Leurs réponses dans le
  chat et leurs accusés de lecture sont automatiques.
- **Le « temps réel »** : tout reste sur votre iPhone. La couche de données est prête à être branchée sur un serveur
  (voir `supabase/schema.sql`), mais aucun serveur n'est utilisé.
- **Le mode hors ligne du chat** : un interrupteur de démonstration qui retient les messages puis les envoie.
- **Les taux de change** : valeurs indicatives intégrées, modifiables à la main (pas de taux en direct).

### Marqué « Bientôt » dans l'app (nécessite un compte ou un serveur)

Ajouter à Apple Wallet · Story Instagram en un geste · vidéo souvenir automatique · messages vocaux (le micro du
chat l'annonce quand on le touche).

### Prévu ensuite, pas encore visible dans l'app

Google Wallet · publication directe et statistiques · notifications push · suivi des vols en direct · import de
billets par e-mail · itinéraire, carte, documents, sondages. Détail et ordre : [`docs/SUITE.md`](docs/SUITE.md).

### Limites connues

- Avec la feuille de partage d'iOS, une app ne peut envoyer qu'**un fichier à la fois** depuis Expo Go : pour un
  carrousel, Escale enregistre les images recadrées dans Photos et vous guide (ouvrir Instagram, choisir les photos,
  coller la légende).
- Sur iPhone, la détection dans une image ne reconnaît que les **QR codes** (pas les codes-barres allongés ni Aztec) ;
  le fichier d'origine reste consultable pour être scanné.
- iOS garde au plus 64 notifications programmées par app : Escale programme les 60 plus proches et complète à chaque ouverture.
- Les données ne sont pas sauvegardées ailleurs que sur le téléphone : supprimer Expo Go les efface.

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
  personne qui le voyait déjà — le créateur du voyage de préférence ; ses éléments privés restent à lui.
- Si vous portez le prénom d'un faux voyageur (Léa, Malik, Chloé), celui-ci prend un prénom de rechange (Nora…).
- **Envoyer un élément dans le chat** (dépense, billet, liste, album, événement) demande qu'il soit partagé avec le
  groupe : l'app propose de le partager d'abord.
- Un message en attente d'envoi (mode hors ligne) n'est visible que de son auteur tant qu'il n'est pas parti.

---

## 3. Comment cette version a été vérifiée

Cette version a été construite dans un environnement cloud **sans iPhone ni simulateur**. Ont été réellement exécutés :

- les tests automatiques (`npm test`, 577 tests) — logique des dépenses, des partages privé/partagé, des dates, des
  rappels, des billets, existence de tous les textes affichés… ;
- la vérification TypeScript (`npm run typecheck`) et l'analyse du code (`npm run lint`) ;
- la construction du paquet iPhone (`npx expo export -p ios`) ;
- un tour de l'app dans un navigateur (version web), en thème clair et sombre : 34 écrans, y compris la vue d'une
  autre participante qui ne doit pas voir les éléments privés ;
- des parcours joués « comme un utilisateur » (tout au toucher : onglets, cartes, formulaires) sur les voyages, les
  listes, les dépenses, le chat, le planning, les billets, les albums, le partage et les réglages ;
- deux relectures critiques indépendantes du code (confidentialité, spécificités iPhone, logique des comptes,
  conformité à la demande), dont les défauts trouvés ont été contre-vérifiés, corrigés et couverts par des tests.

**N'ont pas pu être vérifiés ici** et sont donc à tester sur votre iPhone : vibrations, notifications, appareil photo,
photothèque, feuille de partage, import de fichiers, comportement du clavier. Si quelque chose cloche, notez l'écran et
le geste : la correction est en général rapide.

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
