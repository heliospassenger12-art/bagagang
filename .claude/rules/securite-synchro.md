---
paths:
  - "supabase/**"
  - "src/services/sync/**"
  - "src/services/account*"
  - "src/services/files.ts"
  - "src/services/webFiles.ts"
  - "src/domain/sharedFiles.ts"
  - "src/services/appLock.ts"
  - "src/services/webLock.ts"
  - "src/services/recovery.ts"
  - "src/services/paperVault.ts"
  - "src/services/onlineTrips.ts"
  - "src/data/storage.ts"
  - "src/data/cipher*"
  - "src/data/syncState.ts"
  - "src/data/session.ts"
  - "src/data/db.ts"
  - "src/domain/sync.ts"
  - "src/domain/seal*"
  - "src/domain/stepMarks.ts"
  - "src/domain/keyBoxes.ts"
  - "src/domain/remoteShape.ts"
  - "src/domain/hiddenLocation.ts"
  - "src/services/locationFreeCopy.ts"
  - "src/services/share.ts"
  - "src/domain/devices.ts"
  - "src/features/account/**"
  - "docs/SECURITE.md"
  - "docs/CHIFFREMENT-BOUT-EN-BOUT.md"
---

# Base Supabase, synchro, chiffrement, session, fichiers en ligne, invitations

- Synchro entre téléphones (`src/services/sync/`, `src/domain/sync.ts`, `src/data/syncState.ts`) : copie complète sur le
  téléphone, file d'envoi (outbox) gardée hors ligne, lecture par `synced_at` ; la dernière version arrivée au SERVEUR gagne (il date lui-même les écritures, l'heure du téléphone peut être fausse : `applyRemote(…, { serverWins: true })`), sauf changement local pas encore envoyé. Conflits d'argent testés dans `engine.test.ts` (« argent : modifications en même temps »).
  Tables synchronisées : `SYNCED_TABLES` ; en ajouter une = mêmes colonnes dans `schema.sql` (test de parité dans
  `sync.test.ts`). Seuls les voyages en ligne (`onlineTripIds`) partent ; jamais avec des voyageurs simulés. On n'agit
  en ligne qu'en son nom (sinon `forbidden`). Ce qui arrive du serveur passe par `db.applyRemote` (jamais
  renvoyé). Compte : `src/services/account.ts` (code par e-mail ; sur le web, lien de l’e-mail lu par `sync/linkSignIn.ts`). Se déconnecter = redevenir un VISITEUR (demande du 27/12) : `accountShelf.ts` met tout à l'abri, chiffré, et le remet à la reconnexion au même compte ; ne jamais effacer une copie sans avoir relu l'autre ; réglages Supabase dans `.env` (clé publishable seulement).
  Ne part que ce que la base accepterait (`canPushRow`, copie des règles RLS) ; favori, réaction et « lu » sur l'élément
  d'un autre partent par des fonctions dédiées (`op: 'mine'`). Fichiers (billets, chat, albums : `FILE_FIELDS`) dans le
  bucket privé `escale`, chemin `<voyage>/<chemin relatif>`, lisibles seulement par qui voit la ligne qui les cite
  (cartes postales : images finales ET photos du recto, `postcardDesignFiles` ; films : vidéo finale) ;
  `uriFor` renvoie `null` tant qu'un fichier n'est pas arrivé (l'écran montre son icône). Liens en boucle (billet ↔
  événement, album ↔ couverture) : `DEFERRED_LINKS`. Cartes postales et films souvenirs : modifiés par leur auteur seul.
  Réglages par média d'un film (légendes…) : JAMAIS dans `montages.edit` en ligne, mais dans `montage_clips`
  (`montageClipRows` / `withMontageClips`), lus seulement par qui voit AUSSI le média. Fiche privée (`profiles`) :
  une par personne, lue par elle seule ; deux téléphones du même compte gardent la plus récente (`sendProfile`).
  Sélection CapCut et « Mes papiers » restent sur le téléphone. Base déjà installée : `supabase/mise-a-jour-2026-12-18.sql`
  puis `supabase/mise-a-jour-2026-12-19.sql` (durcissement, voir « Sécurité »).
  `supabase/mise-a-jour-2026-12-22.sql` (plafonds de nombre, avis, fonctions fermées à PUBLIC ; tests
  `supabase/tests/securite/nuit-2026-12-22-*`) : appliqué en ligne le 22/12.
  Connecté à un compte, un nouveau voyage ne propose aucun voyageur simulé.
  Tests : `src/services/sync/engine.test.ts` (deux téléphones simulés, `fakeRemote.ts`).
- **Ma carte du voyage** (`trip_cards`, la seule ligne à moi que tout le voyage reçoit) porte aussi ce que je dis des étapes des autres (30/12,
  `src/services/sync/stepCards.ts`, `src/domain/stepMarks.ts`) : une carte se lit par TOUS, une étape n'y est donc jamais nommée. Chaque
  marque est fermée avec une clé tirée de celle du voyage ET de l'identifiant de l'étape, taille fixe, fausses marques ajoutées, mélangées et
  refaites à chaque envoi ; 40 au plus. Une ancienne app l'ignore. Cartes relues seulement si une fiche ou une étape a bougé (`noteSeen`).
  Une date de plus de 24 h dans le futur n'est pas crue (`believable`, `stepVoices.ts`) : sinon une montre fausse, ou une app trafiquée, fige l'heure
  pour tout le gang. On compare ce que la carte REND vraiment (`carried`), pas ce qu'on voulait y mettre : sinon elle repart sans fin. Limite connue :
  qui a eu une étape sous les yeux garde son identifiant ; retirée du partage ensuite, il peut encore lire ce qu'on en dit (pas l'étape, ni rien écrire).
  `db.putAside` range ce qui reste sur ce téléphone (`LOCAL_ONLY_FIELDS` : `voices`, `authored`, `heardAt`) sans renvoyer la ligne ;
  `movedBy`/`movedAt`/`movedFrom` d'une étape : chiffrés seulement (`SEALED_ONLY`). Tests : `stepCards.test.ts`.
  File d'envoi : `fresh` = la ligne n'est encore jamais partie d'ici (`enqueue`, `dequeue`).

- **Base** : le bloc « Durcissement » reste à la FIN de `supabase/schema.sql` ; même contenu que
  `supabase/mise-a-jour-2026-12-19.sql` (déjà appliqué en ligne). Toute NOUVELLE table : `grant` explicite à
  `authenticated`, RLS, règles restrictives `_members_only` et `_keep_trip`, limite `_row_size`. Toute NOUVELLE
  fonction SQL est fermée par défaut : `grant execute … to authenticated` explicite. Fonctions internes dans le
  schéma `private`.
- **Compteur discret** : `private.usage_stats()` (totaux seulement : comptes, voyages, groupes, activité ; aucun
  contenu). Lu par la propriétaire dans Supabase > SQL Editor ; fermé à l'app. Pas d'outil de mesure externe.
  Base déjà installée : `supabase/mise-a-jour-2026-12-20.sql` (appliqué en ligne).
- **Invitations** : codes faits par le SERVEUR (`create_invite`, 30 jours, 7 après la mise à jour du 26/12, 10 essais ratés par heure → `too-many`),
  lus par `invite_preview` / `join_trip` ; retirer quelqu'un annule les codes. L'app n'insère jamais de participant
  ni d'invitation elle-même. « Annuler le lien » (`cancelInvite`) efface les codes du voyage. Le lien en cours se RETROUVE à chaque ouverture
  d'« Inviter » (`syncState.invites`, relu par `refreshInvite`, même créé par un ami) ; annulé ou trop vieux, jamais refait tout seul.
- **Qui invite, avant toute connexion** (essai du 30/12) : le lien d'un voyage chiffré porte aussi une ANNONCE (`…/rejoindre/CODE#i=…&k=…`,
  `src/domain/inviteCard.ts` : prénom de qui invite, nom, lieu, dates), à côté de la clé et toujours AVANT elle : comme elle, jamais envoyée au
  serveur, effacée de l'adresse. N'importe qui peut fabriquer un lien : l'annonce est du texte court et nettoyé, jamais une preuve ; elle ne parle
  jamais au nom de BagaGang et ne donne aucune adresse où aller (`honest`) ; le vrai voyage la remplace dès la connexion (le prénom, lui, reste celui
  du lien : la base ne dit pas qui invite). L'ordre de « Rejoindre » (`JoinTripScreen`) : qui m'invite et où, mon e-mail (`SignIn`, sur la même page), « C'est
  vous ? » (mon prénom déjà choisi s'il est dans la liste, sinon RIEN de coché), et c'est fait.
  Un lien coupé par une messagerie, dans son code ou dans sa clé (`isCutInvite`), se DIT tout de suite (« Ce lien est incomplet »), avant de demander
  un e-mail pour rien : `isBrokenInvite`, puis `/join?broken=1` (`joinHref`) ; `noteBrokenInvite` le retient en mémoire le temps de la première
  ouverture (`rememberInvite.ts`). Même coupée, la clé quitte l'adresse. Un lien sans aucune fin reste bon : un voyage d'avant, en clair.
- **« Vous connaissez cette personne ? »** (`ArrivalsCard`) : « Oui » / « Non ». « Non » : qui a créé le voyage la retire ici même
  (`removeMember`) ; les autres lisent à qui le dire.
- **Fichiers en ligne** : chemin `^(media|thumbnails|tickets|chat|postcards|montages)/nom` seulement
  (`isSharedFilePath`, `src/domain/remoteShape.ts`) ; seul l'auteur d'une ligne dépose ses fichiers
  (`FILE_AUTHOR_FIELD`) ; une ligne ne peut citer que le fichier déposé par son auteur (`protect_file_citation`) ;
  fichiers orphelins effacés une fois par jour (`my_orphan_files`) ; supprimer son compte efface d'abord ses fichiers.

- **Session** : rangée dans le coffre du téléphone (`src/services/sync/sessionStore.ts`, `expo-secure-store`) ;
  stockage du site, chiffré, sur le web. Lien de connexion (web) : vérifié avant d'être accepté, confirmation si ce
  navigateur ne l'a pas demandé (`completeLinkSignIn`). « Réinitialiser » oublie aussi le compte et la session.

- **Chiffrement sur l'appareil** (22 décembre 2026) : `src/data/storage.ts` chiffre (AES-256-GCM, texte `bg1:…`)
  les trois magasins `SEALED_KEYS` (`escale.db.v1`, `escale.session.v1`, `escale.sync.v1`) ; les caches publics
  (catalogue, photos, OpenStreetMap) restent en clair. Clés : `src/data/cipher.ts` (coffre du téléphone,
  `expo-crypto` + `expo-secure-store`) et `cipher.web.ts` (clé NON exportable du navigateur, IndexedDB
  `bagagang-coffre`). Une ancienne base en clair est relue puis réécrite chiffrée. Règle d'or : ne JAMAIS écraser
  des données qu'on n'a pas su relire — coffre muet = `StorageLockedScreen` (« Réessayer » / « Repartir de zéro »),
  clé perdue = copie gardée sous `<clé>.illisible`. Appareil qui ne sait pas chiffrer : enregistre comme avant.
  « Réinitialiser » change les clés (`renewStorageKeys`). « Mes papiers » : fichiers chiffrés `papers/….bgc`
  (`src/services/paperVault.ts`, clé « cet appareil seulement »), jamais de vignette, copie en clair seulement le
  temps de l'aperçu (effacée en arrière-plan). Session du site chiffrée aussi (`sealedBrowserStorage`). Verrou de
  l'app : Réglages › Sécurité (`AppLockGate`, `src/services/appLock.ts`, téléphone seulement). Tout nouveau magasin
  de données personnelles s'ajoute à `SEALED_KEYS`. Limite à dire : sur le web, du code tournant DANS la page peut
  se servir de la clé (pas la lire) ; l'app native n'a été vérifiée que par tests simulés.
  Code d'ouverture du SITE : `services/webLock.ts` + `WebLockGate` (dans un `Modal`, au-dessus des feuilles), réglé par `WebLockSetting`.

- **Position cachée** des photos et vidéos : effacée avant tout envoi (`src/domain/hiddenLocation.ts`, appelée par
  `outgoingCopyOf`, seul passage des fichiers vers le serveur). L'original du téléphone n'est pas touché. Sur le site, une photo est redessinée
  dès l'ajout (appareil et date disparaissent aussi) ; un billet en image part tel quel, sans sa position, pour que son code-barres reste lisible.
  Partage vers une AUTRE APP (2/01/2027) : `eraseLocationInCopy` (`src/services/locationFreeCopy.ts`) sur une copie, `shareOnWeb` sur le site. Échec =
  rien ne part : ne jamais remettre le repli « on partage le fichier de l'app ». Tout nouveau partage de photo, vidéo ou billet passe par là.
- **Contenu piégé** : tout ce qui arrive (ligne, contenu déchiffré, valise) et dépasse `MOST_LEVELS` niveaux d'imbrication (`src/domain/depth.ts`)
  est ignoré AVANT d'être parcouru : quelques milliers de tableaux l'un dans l'autre bloquaient l'app de tout le gang à chaque ouverture. Une nouvelle
  lecture de JSON venu d'ailleurs passe par `tooDeep` ; un parcours récursif a une limite.

- **Nouvelle clé au départ de quelqu'un** (`src/domain/keyBoxes.ts`, `services/sync/tripKeys.ts`) : seul le créateur la
  change. ÉCRIRE avec `vault.tripKey` (la dernière), LIRE avec `vault.readingKeys` (toutes). On ne change jamais la clé
  tant qu'un participant n'a pas d'adresse de boîte. SQL : `supabase/mise-a-jour-2026-12-26.sql`, APPLIQUÉE en ligne le 25/12 ; toute nouvelle modification de la base demande l'accord du
  propriétaire.
- **Alertes** : `ArrivalsCard` (quelqu'un a rejoint, sans base), `NewDeviceCard` et `DevicesRow` (`my_devices()`, sans adresse IP).

- **La carte d'une personne** (prénom, couleur, coordonnées, avatar) arrive scellée par un autre participant : la base n'a rien vérifié.
  `checkedCard` (`src/domain/sealedShape.ts`) refait les contrôles des colonnes de `users` : une coordonnée fausse devient `null` ; un prénom
  ou une couleur faux MANQUENT, et la valeur de la base reste. La couleur entre dans le dessin de l'avatar : `backdropShapes` ne laisse passer
  que `#RRVVBB`. Une nouvelle colonne de la carte s'ajoute à `CARD`.
- **Champs que la base ne connaît pas** (`SEALED_ONLY`, `src/domain/sealedShape.ts`, 30/12/2026 ; dépenses : `guests`, `edited_by`,
  `edited_at` ; fiche personnelle : `trip_budgets`) : la façon d'ajouter une donnée SANS toucher à la base. Ils ne voyagent que dans le contenu chiffré ; un voyage en clair s'en passe
  (`withoutSealedOnly`), sinon la file d'envoi se bloquerait. Jamais dans `NEUTRAL_VALUES` ni dans les colonnes. Absents ou faux, ils sont laissés
  de côté et la ligne reste bonne ; une app plus ancienne les ignore (et les perd si elle modifie la ligne) : rien d'indispensable
  n'y va. Écrits par l'app d'un participant, ils sont DÉCLARATIFS : la base ne les vérifie pas (« modifiée par » n'est pas une preuve).
  `guestPlaces` (`syncState`) : la place de personne prévue que j'ai prise ; `authorsOf` ne demande jamais au serveur la fiche d'un ami sans l'app.

- Tests d'attaque de la base : rejoués sur un Postgres local (procédure dans `docs/SECURITE.md`).

- **Fichiers dans le navigateur** (29 décembre 2026) : `src/services/webFiles.ts` garde photos, billets et images de cartes
  dans IndexedDB (`bagagang-fichiers`), toujours chiffrés (clé des données) ; sans clé, le fichier ne vit que le temps de
  la page et l'écran le dit. « Mes papiers » n'y vont JAMAIS. Photos réduites et sans position (`photoShrink.web.ts`).
  Affichage : `useFilesArrival` dans tout composant qui appelle `uriFor` ; action : `await localUri(...)`. « Réinitialiser »
  vide tout. Safari peut effacer un site après 7 jours de navigation sans y toucher, sauf s'il est posé sur l'écran d'accueil ; à dire, avec
  le changement d'adresse (rien ne suit vers `bagagang.com`).
- **« Mes logements »** (31 décembre 2026) : `session.staysByUser`, écrit par `services/savedStays.ts` (chacun les siens). Une adresse où l'on dort est
  sensible : sur l'appareil seulement, chiffrée avec la session, jamais synchronisée ni emportée par la valise, cachée à la déconnexion
  (`accountShelf`, qui réunit ensuite ceux du visiteur) et effacée par la réinitialisation. Au premier `linkAccount`, tout ce que la session range
  au nom de la personne prend l'identifiant du compte (`replaceIdEverywhere`) : avant, « Mes papiers », les goûts et le fil restaient à l'ancien.
- **La valise, de Safari à l'icône** (30 décembre 2026) : `domain/luggage.ts` (pur) et `services/luggage.ts`. Les voyages passent par le presse-papiers du téléphone,
  chiffrés (XChaCha20) avec un code de 8 caractères tiré à chaque fois et étiré par PBKDF2 (2 000 000 de tours : ne pas baisser). N'y vont JAMAIS : la session
  du compte, les clés des voyages, « Mes papiers », le code d'ouverture, un fichier. Le code de secours y est, chiffré avec le reste ; à l'arrivée il va dans
  `pendingRecoveryCode` (essayé une fois), jamais dans `recoveryCode`. Ce qui revient est relu ligne par ligne (`readLuggage`), comme une ligne du serveur. Le code de la
  valise passe par un cookie d'un jour (`leaveForIcon` : l'iPhone recopie les cookies en posant l'icône), le seul du site : inutile sans le texte copié, effacé dès la reprise ;
  s'il n'arrive pas, on le tape. Ne rien y mettre d'autre : un cookie part aussi vers l'hébergeur du site. Avec un code d'ouverture sur Safari, le code de
  la valise n'y va pas : il se tape. Une valise est une VIEILLE copie : elle n'apporte rien à un voyage déjà en ligne ici (`withoutTrips`), sinon elle en
  retirait les amis arrivés depuis ; l'écran dit lesquels n'ont pas changé.
- **Voyage fermé** : le code de secours OU le lien d'invitation du gang le rouvre (`RecoveryRow`, `RecoverySheet` ; le lien porte la clé, prouvé par `sealedSync.test.ts`).
  Il n'existe pas d'accord donné depuis un autre appareil : ne pas le promettre.
- **Photos et billets partagés DEPUIS LE SITE** (30 décembre 2026 : notre conseil, appliqué sans réponse du propriétaire, modifiable).
  Ce qui part : `src/domain/sharedFiles.ts` (pur, testé). Seulement ce que QUELQU'UN D'AUTRE voit (album ou billet partagé, photo du chat, carte
  partagée), d'un voyage chiffré dont on a la clé ; jamais un voyage en clair, une vidéo, un son ou un film. La place est comptée (1 Go en ligne,
  5 Go relus par mois) : photo 1 600 px en JPEG 0,75 (1,5 Mo au plus), billet 5 Mo, 300 photos partagées par voyage. L'app du téléphone, elle,
  envoie tout, comme avant. L'échange : `fileTransport.ts` et son jumeau `.web.ts`, même chiffre des deux côtés (`fileSeal.ts`).
  `siteFiles.ts` : ce qui est partagé après coup part au passage suivant (`lateRows`), puis sa ligne est renvoyée pour prévenir les autres ; un
  fichier reçu est demandé par l'écran qui le montre (`webFiles.asked`), les billets d'office. Les photos partent EN DERNIER et par petits
  passages (`SENT_LAST`, dix secondes) : un message ne les attend pas. Aucune règle de la base n'a changé.
  L'écran dit toujours vrai : `useFilesReach`, `useMissingFile` (`features/common/useSharedFiles.ts`), `useAlbumNote`. Une nouvelle phrase
  « tout le groupe voit… » passe par eux (voyage pas en ligne, voyage en clair).
- **Une ligne relue à l'identique n'est PAS réécrite** (`sameContent`, `db.applyRemote`) : sinon chaque passage de synchro change toutes les
  références, le livre se défait et la carte d'Explorer se recadre. Un écran qui calcule longtemps compare un contenu (`useSteady`), jamais une référence.
- **Brouillon et fichiers en attente** (1/01/2027) : `session.draft` et `session.leavingFiles` sont chiffrés avec la session, jamais synchronisés, jamais dans la valise ni la copie.
