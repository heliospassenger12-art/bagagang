# BagaGang — app mobile de voyage à plusieurs

@AGENTS.md

BagaGang (toujours écrit ainsi, B et G majuscules ; ancien nom : Escale) organise un voyage à plusieurs : listes (valise, to-do), dépenses partagées, albums photo/vidéo,
partage vers les réseaux sociaux, billets, planning avec rappels, chat de groupe, itinéraire GPS jour par jour,
cartes postales (envoi par Messages, impression), films souvenirs montés dans l'app (CapCut en option), appels, Souvenirs,
hors ligne, activités proches selon les goûts, programmes par sous-groupe, « Comment se déplacer ici ? ».
iPhone d'abord, Android ensuite, avec le même code. Le propriétaire du projet n'est pas développeur
professionnel : expliquer simplement, écrire les commentaires et les textes d'interface **en français**.

Nom : tout ce que l'utilisateur voit dit « BagaGang » (textes, nom et icône de l'app, permissions iOS, hashtag).
Les noms INTERNES gardent « escale » et ne doivent pas changer : clés de stockage (`escale.db.v1`, `escale.session.v1`),
dossier des fichiers (`escale`), dossier du projet, polices `Escale…`, composant `EscaleStars`. Les renommer ferait
perdre les voyages déjà enregistrés sur le téléphone.

## Stack

- **Expo SDK 58** (React Native 0.88, React 19, TypeScript strict), **Expo Router** (routes dans `src/app/`).
- **Appui long puis glisser sur le site** : toujours `useLongPressDrag` + `useHoldScroll` (`src/ui/useHoldScroll.ts`), sinon la page ne défile
  plus sous le doigt.
- **Proposition de séjour, agenda** : un créneau proposé se déplace (appui long puis glisser : autre heure par pas de 15 min, à gauche/droite =
  veille/lendemain, ou lâché sur une date = ce jour aux mêmes heures ; `moveSpan`, `moves` dans `OrganizeScreen`). Téléphone tourné :
  plusieurs jours côte à côte. L'app est verrouillée en portrait au démarrage (`services/orientation.ts`), cet écran seul libère le paysage.
- **Sons et vibrations** : tout passe par `services/haptics.ts` (vibration + son assorti) et `services/sounds.ts`. Les sons sont
  fabriqués par `scripts/sons/fabriquer.py` (un piano feutré, très doux ; rien ne vient d'ailleurs), jamais
  ajoutés à la main ; le niveau est DANS le fichier (Safari sur iPhone ignore le volume) ; un simple choix vibre sans sonner ; réglages `session.sounds` / `session.vibrations` ; ils suivent le bouton silencieux de l'iPhone.
- Testée dans **Expo Go** : n'utiliser QUE des modules inclus dans Expo Go (liste = `node_modules/expo/bundledNativeModules.json`).
  Tout module natif hors de cette liste est interdit tant qu'on n'a pas de « development build ».
- État local : **Zustand** enregistré dans AsyncStorage. Backend prévu : **Supabase** (Postgres + RLS + Realtime + Storage), voir `supabase/schema.sql`.
- Tests : **Jest** (`jest-expo`). Lint : `expo lint`.

### Documentation Expo (les API changent à chaque SDK — ne pas se fier à sa mémoire)

`docs.expo.dev` n'est pas toujours joignable depuis un environnement cloud. Sources fiables, dans l'ordre :
1. Les types installés : `node_modules/<paquet>/build/*.d.ts` (vérité absolue pour la version installée).
2. La doc versionnée sur GitHub : `https://raw.githubusercontent.com/expo/expo/sdk-58/docs/pages/versions/v58.0.0/sdk/<module>.mdx`
   (ex. `sharing.mdx`, `image-picker.mdx`, `video.mdx`, `notifications.mdx`, `filesystem.mdx`) et
   `https://raw.githubusercontent.com/expo/expo/sdk-58/docs/pages/router/...` pour Expo Router.

Pièges connus du SDK 58 : `Stack` vient de `expo-router/stack`, `Tabs` de `expo-router/js-tabs`
(l'export `Tabs` de `expo-router` est déprécié) ; `expo-file-system` s'utilise avec les classes `File`, `Directory`, `Paths` ;
`expo-sharing` ne partage qu'UN fichier à la fois ; pour installer un paquet hors ligne, prendre la version dans
`node_modules/expo/bundledNativeModules.json` puis `npm install paquet@version`.
`expo-contacts` et `expo-media-library` : les anciennes fonctions de l'import principal lèvent une erreur à
l'exécution ; les importer depuis `expo-contacts/legacy` / `expo-media-library/legacy` (ou utiliser la nouvelle API objet).
Dans Expo Go, `Linking.canOpenURL('capcut://' | 'whatsapp://' | 'facetime://')` répond `false` même si l'app est
installée : ne JAMAIS conditionner dessus, tenter `Linking.openURL` dans un `try/catch` avec un repli.
`react-native-maps` et `react-native-view-shot` ne se chargent pas dans un navigateur : jamais importés dans un fichier
chargé sur le web ; un fichier jumeau `.web.tsx` / `.web.ts` aux mêmes exports (ex. `FlatPointPicker.web.tsx`,
`src/services/capture.web.ts`). `npx expo export -p web` doit toujours réussir.

## Commandes

```bash
npx expo start          # lancer l'app (QR code à scanner avec l'iPhone)
npx expo start --tunnel # si le téléphone et l'ordinateur ne sont pas sur le même Wi-Fi
npm test                # tests unitaires
npm run typecheck       # vérification TypeScript
npm run lint            # lint
npx expo export -p ios  # vérifie que le bundle iOS se construit
npx expo export -p web  # vérifie que la version navigateur se construit (jumeaux .web des cartes et captures)
```

Avant de déclarer une tâche terminée : `npm run typecheck` et `npm test` doivent passer.
Tests de composants (`*.test.tsx`) : `test-renderer` ; Reanimated ne se charge pas sous Jest, on remplace donc `@/ui`
par des composants simples (modèle : `src/features/itinerary/PointPickerSheet.test.tsx`).

## Architecture

```
src/app/         Routes Expo Router. Fichiers FINS : ils importent un écran depuis src/features et l'exportent.
src/features/    Un dossier par fonctionnalité (écrans, composants, hooks) : home, trip, checklists, expenses,
                 albums, share, chat, planning, tickets, onboarding, settings, itinerary, postcards, montage, discover, transport,
                 offline, calls, memories, profile (fiche personnelle, « Mon profil »), airport (« Aller à l'aéroport »), arrival (« Je suis arrivé »), partners (mention « Partenaire », page de transparence), live (« En direct » : bus et trams d'une ville, et « Plan des lignes » en 3D), journey (« Qui est en route ? »), radar (avions et trains en direct, sur le globe), payments (Rembourser : PayPal, Wero), launch (animation d'ouverture BagaGang, couleurs de marque dans `src/ui/brand.ts`).
src/domain/      Logique métier PURE (aucun import React/Expo) + types. Tout y est testé (fichiers *.test.ts à côté).
src/data/        Base locale : db.ts (tables + hooks de lecture), session.ts (identité, préférences), ids.ts.
src/services/    Seul endroit qui ÉCRIT dans la base et qui parle aux API du téléphone (fichiers, médias,
                 partage, notifications, haptique). Fonctions async, comme de futurs appels réseau.
src/ui/          Design system : thème clair/sombre, composants réutilisables (dont le badge privé/partagé).
src/i18n/        Textes. `t('section.cle')`, dictionnaires dans src/i18n/fr/<section>.ts.
supabase/        Schéma SQL et règles RLS du futur backend (pas encore branché).
```

Sens des dépendances : `app → features → (ui, services, data, domain)` ; `services → (data, domain)` ; `domain → rien`.

### Règles de la couche données

- Les écrans **lisent** avec `useRows` / `useRow` (`src/data/db.ts`) et `useCurrentUserId` (`src/data/session.ts`).
- Les écrans **n'écrivent jamais** dans la base : ils appellent une fonction de `src/services/*` (toujours `async`).
- Chaque service d'écriture reçoit **explicitement l'identité qui agit** (`actorId`), revérifie les droits et lève une
  `ServiceError` (`src/services/errors.ts` : `not-found`, `forbidden`, `invalid`, `needs-author`). L'écran l'attrape et
  affiche `errorMessage(error)` (`src/features/common/errorMessage.ts`) dans un toast. Demain, ces mêmes contrôles
  seront faits par la base (RLS) : ne jamais compter sur l'écran seul pour protéger une donnée privée.
- Les règles privé/partagé sont décrites par des tests : `src/services/dataServices.test.ts` pour les services historiques,
  et le fichier de test de chaque nouveau service (`postcards.test.ts`, `postcardDelivery.test.ts`, `montage.test.ts`,
  `calls.test.ts`, `offline.test.ts`, `tripBooklet.test.ts`, `planningPlaces.test.ts`, `planningGroups.test.ts`,
  `discover.test.ts`, `transport.test.ts`, `payments.test.ts`, `profile.test.ts`, `airportAccess.test.ts`, `tripCatalog.test.ts`, `journeys.test.ts`, `livePositions.test.ts`). Compléter le bon fichier à chaque nouvelle règle.
- API du téléphone partagées : `src/services/capture.ts` (seul import autorisé de `react-native-view-shot`),
  `src/services/contacts.ts` (`pickContact()`, répertoire), `src/services/network.ts` (`useIsOffline()`),
  `src/services/places.ts` (position, adresses, ouverture de Plans / Google Maps ; aucune fonction ne lève d'erreur).
- Une table = une interface de `src/domain/types.ts` = une future table Postgres. Ne pas ajouter de champ sans mettre à jour `supabase/schema.sql`.
- Montants : entiers en centimes (`amountMinor`). Dates : ISO UTC (`ISODateTime`) ou `YYYY-MM-DD` (`ISODate`).
- Fichiers (photos, vidéos, billets) : chemins **relatifs** via `src/services/files.ts`. Jamais d'URI absolue en base.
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

## Modèle privé / partagé (principe transversal, à respecter partout)

- Tout élément créé par un utilisateur porte `ownerId`, `visibility` (`'private' | 'group' | 'custom'`) et `sharedWith`.
  **Privé par défaut** (`PRIVATE` dans `src/domain/permissions.ts`). Exceptions partagées d'office : dépenses communes, chat.
- Toute liste affichée est filtrée avec `canView(item, currentUserId, trip)`. Un média hérite de la visibilité de son album (`canViewMedia`).
- Seul le propriétaire change le partage, renomme ou supprime (`canManage`). Voir = pouvoir contribuer (`canContribute`).
- L'état privé/partagé est **toujours visible** : composant `VisibilityBadge` (cadenas / personnes) sur chaque carte et en-tête,
  `VisibilityPicker` pour le modifier.
- Diffusion externe (réseaux sociaux) : passer par `canBroadcastMedia`. Rien n'est publié sans action explicite ;
  un média privé d'un autre participant n'est jamais diffusable.
- **Personne ne voit l'app à la place d'un autre** : le sélecteur « Je suis… » a été RETIRÉ (demande du 25/12), ne pas le remettre.
  `currentUserId` = `deviceUserId`, forcé à l'ouverture (`merge` de `src/data/session.ts`). Les tests seuls changent d'identité.
- Médias : **déplacer** = auteur seulement ; **copier** le média d'un autre n'est permis que vers un album vu par les mêmes
  personnes ou moins (sinon `needs-author`). De même, **élargir le partage d'un album** qui contient des médias d'autres
  auteurs est refusé (`needs-author`) : seul l'auteur d'un média décide de le montrer à plus de monde. « Groupe » compte
  toujours comme plus large que « certains » (il s'ouvre aux futurs participants) ; rendre l'album à l'auteur lui-même
  n'élargit rien. À l'inverse, on ne retire pas du partage l'auteur d'un média présent (`invalid`) : il perdrait ses photos.
- Billet ↔ planning : partager un billet partage aussi son événement ; modifier l'un (titre, date, fuseau, lieu, référence)
  met l'autre à jour, dans les deux sens.
- Chat : une pièce jointe (dépense, billet, liste, album, événement) doit appartenir au voyage ET être partagée avec le
  groupe (`sendAttachmentToChat`). Un message `pending`/`failed` n'est visible que de son auteur.
  Sécurité du chat (`src/services/moderation.ts`, exigée par Apple) : appui long sur le message d'un AUTRE →
  « Signaler » (voyage en ligne, compte connecté, en son nom : `canReportInTrip` ; fonction SQL `report_message`, copie
  dans `message_reports`, illisible depuis l'app, lue dans le tableau de bord Supabase ; sans réseau : `pendingReports`)
  et « Bloquer » (`session.blockedByUser`, sur le téléphone seulement : messages remplacés par `BlockedMessage`,
  toucher = débloquer ; citation masquée). Âge minimum 16 ans : case « J'ai 16 ans ou plus » avant l'e-mail de
  connexion (aucune date de naissance demandée).
- Changement d'identité (connexion à un compte) : tout état d'écran lié à une personne (brouillon de message, case de consentement
  cochée, sélection) doit être remis à zéro — donner `key={me.id}` au composant qui le porte.
- Retirer quelqu'un du voyage : le créateur seul (on peut toujours partir soi-même) ; `requireRemovalRight` dans
  `src/services/trips.ts`, règle `trip_members_delete` en SQL.
- Comptes : la devise d'un voyage ne change plus dès qu'une dépense existe, et un participant cité dans une dépense
  COMMUNE ne peut pas être retiré (`tripHasExpenses`, `membersWithExpenses` dans `src/services/trips.ts`). Une dépense
  perso (privée) ne bloque personne et ne doit jamais se deviner depuis un écran d'un autre participant.
- Participant retiré du voyage : ses éléments partagés passent à quelqu'un qui les voyait déjà (créateur du voyage de
  préférence), ses éléments privés restent à lui (`tidySharesAfterRemoval`). Exception : ses cartes postales, montages
  et dépenses restent à lui (on retire seulement la personne des partages « à certains » ; une dépense commune reste
  modifiable par tous et la base refuse d'en changer l'auteur). Le déclencheur SQL `tidy_shares_after_member_removal`
  fait la même chose (testé sur Postgres 16 avec trois personnes).
- Voyageurs simulés : jamais d'homonyme avec un vrai utilisateur (`simulatedTravelersFor` dans `src/domain/users.ts`).
- Itinéraire : les étapes SONT les événements du planning (`PlanEvent` + `latitude`/`longitude`, et `endLatitude`/
  `endLongitude` pour un transport) ; points toujours par paires, sinon `invalid`. Tout part des seuls événements
  visibles (`buildItinerary` filtre avec `canView`) : une étape privée d'un autre n'est ni affichée, ni numérotée, ni
  comptée dans les distances. Une étape est « sur la carte » dès qu'elle a un point de départ OU d'arrivée (`isPlaced`) :
  même règle pour l'itinéraire et l'écran Hors ligne. Seul le propriétaire d'une étape la place, la déplace ou retire
  son point (`updatePlanEvent` vérifie `canManage`), même si elle est partagée avec le groupe.
- Cartes postales : privées par défaut ; seul l'auteur modifie, envoie, imprime, enregistre, duplique, supprime ou
  partage ; un participant qui voit la carte l'ouvre en lecture seule. Un dessin lu en base passe toujours par
  `normalizeDesign`. Une photo d'album n'entre sur une carte que si `canBroadcastMedia` l'autorise ; photo d'un autre
  participant : confirmation explicite à l'écran (`askAlbumPhotoConsent`, `src/features/postcards/albumPhotoConsent.ts`)
  puis `importPostcardPhotoFromMedia(…, { authorConsent: true })`, sinon `needs-author` et rien n'est copié. La photo est
  COPIÉE dans le dossier `postcards`. Images finales : jamais enregistrées sans les polices dont la carte a besoin
  (`postcardRenderFonts`) ; si elles manquent, statut d'échec et nouvelle tentative automatique à leur arrivée. Le numéro d'un destinataire n'est JAMAIS enregistré
  (`PostcardSend` ne garde que prénom facultatif, moyen et date).
- Montages : privés par défaut ; seul l'auteur modifie, envoie vers Photos ou supprime un montage. Un média n'y entre
  que si `canBroadcastMedia` l'autorise (sinon `forbidden`) ; le média d'un autre participant demande
  `authorConsent: true` (sinon `needs-author`). Dans un montage partagé, chacun ne voit que les médias qu'il a le droit de voir
  (ni affichés, ni comptés) ; la vidéo finale est vue par tous ceux qui voient le montage ; la sortir du téléphone
  (partage, Photos) quand elle est d'un autre demande son accord.
- Numéros de téléphone (`User.phone`) : visibles seulement des personnes qui partagent un voyage avec leur titulaire ;
  on ne modifie que le sien ou celui d'un voyageur simulé (`setUserPhone`).
- Hors ligne, carnet PDF et Souvenirs ne comptent et ne montrent que ce que l'identité affichée voit ; le « Carnet du
  groupe » ne contient que ce qui est partagé avec TOUT le groupe (il liste aussi les numéros des voyageurs). L'écran Hors ligne promet que tout marche sans réseau SAUF la liste `NETWORK_NEEDS`
  (`src/features/offline/offlineText.ts`) : toute nouvelle action qui a besoin d'Internet s'y ajoute.
- « Qui y va ? » (`attendeeMode`… sur `PlanEvent`, `src/domain/subgroups.ts`) : distinct de la visibilité. Sans choix
  explicite, rien n'est enregistré et tous ceux qui voient l'événement y vont (billet ajouté au planning, Découvrir,
  « Où manger ensuite ? ») ; seul le formulaire du planning envoie un choix. On n'y inscrit JAMAIS quelqu'un qui ne voit
  pas l'événement (`invalid`, sauf `widenShare: true` annoncé à l'écran) ; les rappels ne sonnent que chez ceux qui y vont.
- Sous-groupes : visibles SEULEMENT de leur créateur et de leurs membres (`canSeeSubgroup`, `useSubgroups`,
  `subgroupsVisibleTo` ; règle `subgroups_select` en SQL). Un événement qui vise un sous-groupe garde une copie de ses
  membres (`attendeeIds`) : qui voit l'événement sans voir le sous-groupe voit les prénoms, jamais le nom. Si le
  créateur part, le sous-groupe passe au créateur du voyage s'il en est membre, sinon au premier membre restant,
  sinon il est supprimé (`handOverSubgroupsAfterRemoval`).
- Centres d'intérêt (`TripInterests`) : privés par défaut ; seuls les goûts PARTAGÉS comptent dans l'accord du groupe.
  Synchronisés (`tripInterests`, chacun n'écrit que SA ligne). Envies en vrac (`ideas`, `src/domain/wishes.ts`, écran
  `src/features/wishes/`) : même partage que les goûts ; « Moi aussi » COPIE l'envie dans sa propre ligne (jamais
  d'écriture dans celle d'un autre). « Organiser » (`draftProgram`, `src/domain/programDraft.ts`) ne fait qu'un
  BROUILLON (arrivée comptée seulement le 1er jour du voyage, `tripStart` ; « pour le groupe » coché d'office sauf
  si les envies choisies ne sont pas partagées) : rien n'entre au planning sans « Ajouter au planning » (`addDraftToPlanning`). Deux vues au choix : AGENDA de 6 h à minuit, un jour à la fois (`DayAgenda` et `AgendaBoard` dans `features/common`, partagés avec l'onglet Programme ; `src/domain/dayAgenda.ts`, par défaut) ou Liste ; choix gardé sur le téléphone (`session.organizeView`). Accès : l'étape Programme du fil et l'onglet Programme (`ProgramShortcuts`), pas l'écran Envies. C'est la « Proposition de séjour » : elle s'ouvre même SANS envie (aussi depuis un programme vide) et montre des cases vides à toucher (`DraftDay.free`, `FreeRow` : matin, après-midi, soirée libres → Idées) ; un repas reste « libre » (pas forcément un resto). Le budget se donne dès la création, question 3 « Quel budget ? » (`BudgetStep`, `BudgetEditor`). Repas réservés « à choisir » :
  jamais de restaurant, d'événement ou de prix inventé. Météo (`src/services/weather.ts`, Open-Meteo) : prévisions à
  15 jours sinon l'an dernier aux mêmes dates, toujours étiquetées ; n'envoie que le point arrondi, le nom et les dates.
  La mer (`src/domain/sea.ts`, `tripSea`, Open-Meteo Marine) : eau et vagues, 8 jours de prévisions puis l'an dernier,
  seulement pour un voyage « Plage » ou « Bateau » (`wantsSea`).
  « Affiner avec l'IA » (`src/services/aiHelp.ts`, `src/domain/aiHints.ts`, fonction serveur
  `supabase/functions/organiser`, clé Claude en SECRET Supabase, jamais dans l'app) : connecté, voyage en ligne, en son
  nom ; n'envoie que ville, mois et titres d'envies ; l'IA ne fait que CLASSER (durée, moment, dehors), ne place ni
  n'invente rien, et tout ce qui revient passe par `sanitizeHints`. Limite `use_ai_credit` : 20 demandes/personne/jour.
  Événements locaux (`src/domain/localEvents.ts`, `src/services/localEvents.ts`, fonction `supabase/functions/evenements`,
  clé Ticketmaster en SECRET) : mêmes conditions que l'IA ; n'envoie que le point arrondi (≈ 1 km) et les dates ; tout
  passe par `sanitizeEvents` (lien officiel Ticketmaster/Live Nation obligatoire, jamais d'événement inventé) ; un
  événement coché devient un créneau fixe du brouillon (`fixed`, `clashes`), sans heure annoncée il n'est pas placé.
  Heure : `startsAt` (instant UTC Ticketmaster) prioritaire ; reportés et dates à confirmer écartés ; au plus
  `max(2, 60/jours)` événements par jour ; domaines officiels exacts seulement (pas de sosie).
  Limite `use_events_credit` : 30 recherches/personne/jour. Sans compte : recherche web neutre (ville + mois).
  Les fonctions serveur (Deno) sont hors de `tsconfig.json` et du lint.
- Budget du séjour (`TripInterests.budget`, `src/domain/budget.ts`, `setMyBudget`, `src/features/discover/BudgetEditor.tsx`) :
  min et max PAR PERSONNE pour tout le séjour sur place, en devise du voyage, réglés par un curseur à deux poignées
  (`RangeSlider` de `@/ui`, crans de `budgetScale` dans la devise du voyage : de 10 en 10 € jusqu'à 1 000 €, de 50 en 50
  jusqu'à 5 000 €, de 100 en 100 jusqu'à 30 000 €, puis « sans limite » ; cran 0 = pas de minimum). Le curseur montre
  TOUTE l'échelle d'un coup, avec ses repères (une testeuse croyait qu'il s'arrêtait à 1 000 €). Sans budget enregistré, rien n'est fixé avant d'y toucher ; même partage que les goûts (privé par
  défaut, seuls les budgets PARTAGÉS comptent pour le groupe : fourchette commune = plus haut des minimums, plus bas des
  maximums ; enveloppe = sommes). Il écarte des Activités et de « Où manger ensuite ? » les lieux plus chers que le
  niveau visé (« Tout voir » les remontre ; même règle pour tous les lieux, partenaires compris) et donne le niveau
  des repas dans « Organiser ». Logement : simple repère « ≈ X la nuit » (l'app ne liste pas de logements). Événements
  non filtrés (Ticketmaster ne donne pas de prix). Tous les repères sont des estimations BagaGang marquées « ≈ ».
- Personnes prévues (`Trip.plannedGuests`, `src/domain/plannedGuests.ts`, `setPlannedGuests`, `PlannedGuestsCard`,
  écran Inviter et « Modifier le voyage ») : prénoms ou surnoms donnés par le CRÉATEUR seul (`forbidden` sinon ; en base,
  déclencheur `trip_planned_guests_by_creator` qui garde l'ancienne liste). En rejoignant, on peut dire « C'est moi »
  (`join_trip(code, guest_id)`) : le nom sort de la liste, chacun garde le prénom de SON compte. Nombre de personnes du
  voyage = `useParty` / `partyOf` : le plus grand des participants + personnes prévues (`tripHeadcount`) et de ce qui est
  dit dans « Qui vient ? », jamais la somme (personne compté deux fois) ; valise et budget du groupe (sans les bébés).
  Budget estimé du voyage (`teamEstimate`, `TeamEstimateCard`, Dépenses › « Voyage » et « Mes goûts ») : budgets
  PARTAGÉS (plus le sien, même privé, vu par soi seul) ; les autres comptent à la moyenne ; sur place, hors trajet, « ≈ ».
- Valise sur mesure (`src/domain/packingPlan.ts`, `usePackingContext`, `createChecklist({ packing })`) : le modèle
  du type de voyage est proposé d'abord ; ses quantités suivent le nombre de jours (`per`/`max` des modèles, lessive au-delà
  d'une semaine), puis on ajoute saison (mois des dates ; pays chauds toute l'année) et activités (goûts de la personne
  et étapes du planning qu'elle voit ET où elle va : rando, bivouac, concerts/festivals, visites…), sans doublon.
  Type « Rando » (`trek`) = randonnée + bivouac. « Matériel commun » (`audience: 'group'`, `perPeople`) : quantités
  selon le nombre de participants (tentes, réchauds…). To-do « Préparatifs » : démarches des activités et, dès
  8 personnes, celles d'un grand groupe. Les raisons sont affichées avant de créer la liste.
- Photos des lieux (`src/domain/placePhotos.ts`, `src/services/placePhotos.ts`, `PlaceThumb`, `PlacePhotoHeader`) :
  Wikimedia Commons SEULEMENT (licence libre, auteur et licence obligatoires, `sanitizePlacePhoto`), crédit affiché
  sous la photo sur la fiche du lieu (lien vers la page Commons). Lieux du catalogue : `src/data/placePhotos.ts`,
  GÉNÉRÉ par `docs/photos/gen.py` (article Wikipédia proche ET au nom correspondant, sinon photo Commons prise à
  moins de 150 m dont le nom de fichier contient le nom du lieu ; relu à la main) : ne jamais l'éditer à la main.
  Lieux OpenStreetMap : photo seulement par leurs étiquettes `wikimedia_commons` / `image` (fichier Commons) ou
  `wikidata`, jamais deviner par le nom. Sans photo sûre :
  le dessin BagaGang de son genre (27/12, demande du propriétaire : `docs/activites/`, `src/data/kindArt.ts` GÉNÉRÉ par `installer.py`,
  `src/domain/kindDrawing.ts`, `kindDrawing()`), toujours marqué « Illustration » ; l'icône seulement si aucun dessin ne dirait juste.
  Restaurant, café ou bar du catalogue sans photo de lui : ILLUSTRATION de ce qu'on y sert (`illustration`,
  `DISHES`/`ILLUSTRATED` de `gen.py`, chaque photo regardée), toujours marquée « Illustration » sur la vignette et
  « ce n'est pas une photo du lieu » sur la fiche ; jamais pour un monument ou un marché. Demande réseau (liste `NETWORK_NEEDS`), mémorisée sur le téléphone ; adresses réécrites vers
  `upload.wikimedia.org`. Jamais de photo Google (payant, compte requis).
- Photographes partenaires (`src/domain/partnerPhotos.ts`, `PARTNER_PHOTOS` dans `src/data/partners/`, livrée VIDE) :
  une photo prêtée par licence ÉCRITE et datée (`docs/legal/CONTRAT-PHOTOGRAPHE.md`) remplace la photo libre d'une
  destination de « Où partir ? » pendant la licence, puis l'app revient seule à la photo libre. Les écrans lisent
  `INSPIRATION` dans `src/data/inspirationThemes.ts` (jamais dans le fichier généré). Crédit « nom · photographe
  partenaire » (`photoCredit`, `PlacePhoto.partner`), nom et lien dans la page `/suggestions`. Un fichier sous
  licence n'entre JAMAIS dans le dépôt (il est public) ; son hôte s'ajoute à `img-src` de `scripts/web-security.mjs`.
- Mobilité du voyage (`Trip.mobility`, « propre véhicule ») : seul le créateur du voyage la change (`setTripMobility`).
- Montage : `Montage.edit` est lu par tous ceux qui voient le montage ; la dernière sélection CapCut reste sur le
  téléphone de l'auteur (`session.capcutSelectionByMontage`), et une légende n'est lue que pour les médias que l'on voit.
- Partenaires et réservations (`src/domain/partners.ts`, `src/data/partners/`) : tout reste GRATUIT pour l'utilisateur.
  Un lien n'est « partenaire » que si un programme est signé (`tracking` renseigné) ; sinon lien neutre, sans mention.
  Un partenariat ne change JAMAIS le classement (`rankPlaces` ne connaît pas les partenaires) ni les étoiles ; un lieu
  partenaire n'apparaît que dans UN encart séparé (`featuredPartnerPlace`), s'il est déjà parmi les suggestions et plaît
  au groupe. Toute rémunération est signalée JUSTE À CÔTÉ par `PartnerMention` ; la page `/suggestions` explique le
  classement (art. L111-7 du Code de la consommation). Aucune donnée personnelle dans un lien de réservation. Listes
  livrées VIDES : n'y ajouter un partenaire qu'à la demande du propriétaire, contrat signé. Voir `docs/legal/`.
- Remboursements PayPal / Wero (`src/domain/payments.ts`, `src/services/payments.ts`, `src/features/payments/`) :
  BagaGang ne touche JAMAIS à l'argent et n'appelle aucune API de paiement (ni compte, ni clé). L'app ouvre un lien
  PayPal.Me avec le montant (`paypal.me/<identifiant>/12.50EUR`, rien sur le payeur dans le lien) ou donne le numéro et le
  montant à coller dans Wero (euros seulement) ; le payeur confirme lui-même dans PayPal ou sa banque, puis « C'est
  payé » appelle `recordSettlement`. Seul celui qui DOIT l'argent voit « Rembourser » (`forbidden` sinon).
  `User.paypalMe` suit les règles de `User.phone` : vu des seuls compagnons de voyage, réglé par soi ou pour un
  voyageur simulé (`setUserPaypalMe`). Tests : `src/services/payments.test.ts`.
- Fiche personnelle (`src/domain/profile.ts`, `src/services/profile.ts`, `src/features/profile/`) : `User.lastName` et
  `User.email` suivent les règles de `User.phone` (`setUserLastName`, `setUserEmail`). La devise habituelle et les goûts
  par défaut sont dans `UserProfile` (table `profiles`), PRIVÉE : lue et écrite par son titulaire seul (`forbidden`
  sinon, même pour un voyageur simulé) ; ne la lire qu'avec l'identité affichée (`useMyProfile(me.id)`). Dans un
  voyage, tant que la personne n'a rien réglé, ses goûts de fiche comptent en privé (`withProfileThemes`, jamais dans
  l'accord du groupe) ; sa première retouche crée sa ligne `TripInterests` à partir de la fiche. Tests :
  `src/services/profile.test.ts`.
- « Mon compte » : toucher son avatar en haut à droite (`CurrentUserChip` → `AccountMenu`, `src/features/trip/`) ouvre
  tout ce qu'on a donné à l'app : « Mon profil » (`/profile`), « Mes goûts » (ceux du voyage affiché, sinon `/tastes`,
  goûts de la fiche), « Mes papiers » (`/papers`, `PapersScreen` ; sans pays, les autorisations déjà rangées s'affichent
  aussi), Réglages. Le menu ne lit que les données de l'identité affichée.
- « Aller à l'aéroport » / « Aller au port » (`src/domain/airportAccess.ts`, `src/data/airports.ts`, `src/services/airportAccess.ts`,
  `src/features/airport/`, carte sur la fiche d'un vol) : heure de départ conseillée, essence, péages, parking, taxi.
  Ce sont des ESTIMATIONS (distance × 1,3, prix moyens) toujours marquées « ≈ » et expliquées derrière un « i » ;
  jamais de prix, numéro ou lien inventé pour un aéroport (`AIRPORTS` = noms, pays et coordonnées ; liens =
  Plans / Google Maps ou recherche neutre). Les infos OFFICIELLES (navettes, taxis, VTC, loueurs, parkings, téléphone)
  sont dans `src/data/airportInfo.ts`, GÉNÉRÉ depuis les sites des aéroports avec citation vérifiée mot pour mot
  (`docs/aeroports/`) : ne jamais l'éditer à la main ni le compléter de mémoire ; `AirportInfoCard` rappelle la date. Le trajet ajouté au planning est PRIVÉ et ne concerne que la personne
  (`addAccessTripToPlanning`, sur un vol qu'elle voit, arrivée au plus tard au décollage). Point de départ et voiture
  sont retenus dans la fiche PRIVÉE (`setTravelDefaults`, titulaire seul), comme « Je connais le trajet »
  (`airportAccessOff` : la carte n'est plus proposée, interrupteur dans « Mon profil » pour la remettre). Tests : `src/services/airportAccess.test.ts`.
  Bateau : même écran ; le port = point de départ de l'événement (ou placé à l'écran, pour le calcul seulement, sans
  modifier l'événement) ; aucune info officielle de port (`PORT_BUFFERS`, rappeler l'heure limite du billet).
- « Je suis arrivé » (`src/domain/arrival.ts`, `src/data/phrases.ts`, `src/features/arrival/`, carte sur la fiche d'un
  vol, train ou bateau) : « On se débrouille » range la carte (rien n'est enregistré), « Aide-moi » ouvre l'aide :
  itinéraire vers le logement (logement PLACÉ et visible, `lodgingAfter`), « Montrer au chauffeur », options de
  « Comment se déplacer ici ? » (`?arrival=`), Google Traduction, phrases utiles EMBARQUÉES (marchent sans réseau,
  langue du pays d'arrivée), et le 112 seulement là où il répond (`has112`). Aucun numéro ni lien inventé.
- Rappels : seuls les événements visibles par l'identité affichée sont programmés (`src/services/reminderSync.ts`,
  relancé par `useBackgroundTasks` au démarrage, au retour dans l'app et au changement d'identité).
- `useTripContext()` renvoie `null` si l'identité affichée ne participe pas au voyage : l'écran affiche alors un état vide.
- Identifiant du voyage : toujours `useTripIdParam()` / `useTripContext()` (`src/data/hooks.ts`), jamais
  `useLocalSearchParams().tripId` directement. Un onglet ouvert depuis la barre d'onglets ne reçoit PAS les paramètres
  de l'adresse ; c'est `TripIdProvider`, posé dans les mises en page `src/app/trip/[tripId]/`, qui le lui transmet.

- **Explorer = une question et de grandes images** (29/12, choix du propriétaire ; « Activités » / « Découvrir » dans ce document = cet onglet) :
  « Envie de quoi à Annecy ? » (`DiscoverScreen`), une recherche, « Surprends-moi ! » (les idées une par une), puis une image par FAMILLE (`src/domain/families.ts` :
  À voir, Bien manger, Nature, S'amuser, Sortir, Se détendre, Shopping, « Ça se passe » ; Neige, « Pour le gang » et « Avec un enfant » seulement s'il y a lieu).
  Des couleurs franches (demande du 28/12, « trop fade ») : haut de page Lagon, « Surprends-moi ! » Soleil, une couleur par famille (`src/ui/familyColors.ts`, contraste testé).
  Les anciens volets (Idées, Agenda, Pratique, Envies) perdaient les gens : ne pas les remettre, ni rien ajouter à cette page. Une image ouvre SA page
  (`FamilyScreen`, `/discover/family?f=see&around=…`) : pastilles par genre, liste, « Filtres » derrière une icône. En haut à droite : la CARTE (`ExplorerMap`, dans
  l'onglet : la ville en 3D, une famille à la fois, une carte par épingle en bas) et le CŒUR (`/wishes`, avec l'accord du gang). `useExplorer` donne les lieux aux trois.
  Tout nouveau genre de lieu doit avoir sa famille (test). « Sur place » est dans le menu du voyage, les transports aussi.

- **« Que faire à Annecy ? »** (28/12, `WhatToDo`) : juste sous la couverture du voyage, avant « Préparer le voyage », des raccourcis vers les
  familles d'Explorer qui ont vraiment des lieux ici (`familyPath`, mêmes noms et icônes). Les activités doivent se voir SANS descendre ni chercher.
- **Toutes les villes** (28/12, `docs/villes/README.md`) : `public/villes/` (toutes les communes de France, villes du monde de plus de 1 000
  habitants ; `src/domain/towns.ts`, `src/services/towns.ts`, retenues dans `src/data/townBook.ts` pour que `knownDestination` les trouve) et
  `public/lieux/` (lieux connus avec photo, `src/domain/sights.ts`, `useAround`). GÉNÉRÉS : ne pas les éditer. Autour d'une ville on montre
  30 km, et une AUTRE ville n'est jamais une activité (Genève n'est pas « à ne pas manquer » à Annecy).
- **« Je cherche des idées »** (28/12, `/ideas`, `src/features/ideas/`, `src/domain/ideas.ts`, `src/services/ideas.ts`) : la pochette ouvre le
  monde entier. Une recherche (pays, villes), UNE rangée de continents, puis des rangées de photos : à ne pas manquer, insolite, pays, tops 100,
  « Où partir ? ». Page d'un pays (`/ideas/JP`), d'une ville (`/ideas/city`), listes entières ; tout mène à « Nouveau voyage », destination écrite.
  `public/pays/` est GÉNÉRÉ (`docs/villes/pays.py`). Numéro = nombre d'articles, jamais une note ; l'insolite n'est pas numéroté (`Place.odd`).
- **Dessins des villes** (`townArt(nom, pays)`, `src/services/townArt.ts`) : celui de l'app, sinon celui du site (`public/villes-dessins/`, vingt
  par pays, et pour la France les 200 plus grandes et 52 villes de vacances : `docs/villes/france.json`) ; « Illustration », jamais une photo. Couverture d'un voyage : `TripCoverImage` (l'image de l'app dessous, donc jamais de trou sans réseau).

- **« Ça vous tente ? »** (`SwipeScreen`, `/trip/<id>/discover/swipe`, `src/domain/swipe.ts`) : les idées une par une, en
  grand (paquet de 100 lieux, demande du 29/12, ceux avec photo d'abord, tiré à l'ouverture ; petite ville : complété par le catalogue du séjour
  et par des cartes sans photo, `useSwipeCandidates`). MES thèmes d'abord, autour du logement placé (`swipePool`, `swipeCenter`, 15 km), sinon du centre, puis les
  autres idées jusqu'à remplir le paquet (`fullSwipeDeck` ; ni en pleine nature, ni pour des envies à dates : là, « Voir aussi les autres idées »). « J'aime » (glisser à droite ou cœur) = `addWish`
  (même partage que les goûts) ; « Passer » = `skipPlace`, gardé sur CE téléphone (`session.skippedPlacesByKey`),
  jamais synchronisé : personne ne voit ce qu'un autre a refusé. Toujours deux boutons en plus du geste (web,
  accessibilité) et « Revenir ». Crédit de la photo affiché sur la carte. Le paquet sert CHAQUE thème choisi à son
  tour (`swipeDeck`), le genre le moins vu d'abord ; un thème sans photo (bars…) montre l'icône du lieu (`iconOnly`), un thème sans aucun
  lieu est dit à la fin (`themesWithoutIdeas`). Jamais un resto de chaîne (`withoutFoodChains`). On y revient par « Continuer les idées » (Envies). Grand Nord : `polarIdeas.ts` (activités,
  jamais un lieu ni une agence), photos `polarPhotos.ts` marquées « Illustration ». Hors catalogue (Laponie, Islande…) : lieux de
  `catalog/tops/around/`, GÉNÉRÉ par `docs/tops/autour.py`. « Mes envies » liste aussi ses lieux.
  Rien au-dessus de la carte (ni familles, ni thèmes, ni phrase : retirés le 29/12, « aucun intérêt ») ; « Changer mes thèmes » est à la fin du paquet. Carte un peu penchée sur une carte jaune.
  La photo prend toute la carte ; nom, infos et crédit posés dessus (`colors.overlay`, texte `colors.onMedia`).
- **La loupe des thèmes** (`src/domain/themeSearch.ts`, « Pour votre séjour ») : un mot du quotidien (« chien », « bière ») mène au
  thème. Mots dans `discover.themeSearch.words` ; tout nouveau thème doit avoir les siens (test).
- **Dates : on repart toujours de la dernière date vue** (`src/ui/dateAnchor.ts`, `DateField`) : valeur, sinon `openAt`, sinon la dernière
  choisie dans CE voyage, sinon son début ; jamais aujourd'hui. Une fin s'ouvre au lendemain du début. Billet importé avec plusieurs
  dates sans libellé : `dateChoices`, on demande « Laquelle est la bonne ? » (`DateChoices`) ; les dates d'achat sont écartées.
- **« À ne pas manquer »** (`MustSeeStrip`, page du voyage, avant et pendant le séjour) : 5 lieux en grandes photos à
  faire défiler, les mieux classés pour le groupe parmi ceux qui ont une photo (même classement qu'Activités). Placé juste après « Quoi de neuf », avant le menu.

- **Supprimer un voyage** : le bouton est en bas de « Modifier le voyage » (créateur seulement), plus sur la page du voyage. `TripForm` accepte une prop `bottom` pour ça.

- **« Quoi de neuf »** (`NewsCard`, `src/domain/news.ts`) : en haut de la page du voyage, ce que les AUTRES ont ajouté depuis ma dernière lecture (envies, programme, dépenses, photos, billets), 3 lignes au plus, seulement ce que j'ai le droit de voir. « Vu » enregistre la date sur le téléphone (`newsSeenByKey`, jamais synchronisé). Ce n'est pas une notification push. Le total est aussi écrit sur la carte du voyage à l'accueil (« 3 nouveautés », `useTripNews`).

- **Incontournable et « Pourquoi pas »** (dans « Ça vous tente ? », `src/domain/swipe.ts`, `addWish(…, { must })`, `addMaybe`) :
  glisser vers le HAUT (ou l'étoile) = incontournable (`WishPlace.must`), UN PAR JOUR DE VOYAGE au plus par personne
  (`mustQuota`, refus `invalid` « no must left » ; la limite garde le signal rare, elle n'impose rien au programme).
  Glisser vers le BAS = « Pourquoi pas » (`TripInterests.maybes`, colonne `maybes`) : ce n'est PAS une envie, ça ne
  compte que pour un lieu que quelqu'un d'autre veut (départage dans `groupAgreement` et `collectDraftWishes`).
  Ordre partout : incontournables, puis voix, puis « pourquoi pas ». Même partage que les goûts. Ne jamais écrire
  « super like ». Quatre gestes = toujours quatre boutons légendés. Base déjà installée : `supabase/mise-a-jour-2026-12-21.sql`.
- **« Résumé du voyage »** (`src/features/recap/`, `src/domain/recap.ts`, `/trip/<id>/recap`, entrée dans Souvenirs et sur
  la page d'un voyage terminé) : UNE image 4:5 à partager. Seulement des NOMBRES (jours, voyageurs, étapes, souvenirs)
  comptés sur ce que la personne voit : jamais de prénom, de montant ni de titre. Fond = illustration du voyage ou une
  de SES photos (jamais celle d'un autre). Petite carte du trajet (`useRecapMap`, `recapMap`) : le dessin d'abord, remplacé par une
  image de la Terre en 3D dès qu'elle est prête (`recapView.ts`, `EarthMap onPicture` ; ville connue = vue de biais, plusieurs
  étapes = le trajet, région = le pays autour) ; crédits des cartes écrits dessus. Les étapes de la
  destination, plus MON point de départ (`recapDeparture` : premier trajet que je vois ET où je vais, arrondi à ~10 km) ;
  jamais un logement ni une adresse. Téléphone : `captureView` ; site : dessinée d'avance dans un canvas
  (`recapImage.web.ts`, à garder pareil que `RecapMap`), car Safari n'ouvre le partage que juste après le toucher.
- **Photos du Programme** (`placeOfEvent`, `src/domain/eventPlace.ts`) : une étape montre la photo d'un lieu du catalogue
  seulement si le NOM et le POINT concordent. Transports : la ville sur son illustration (`CityBanner`), sinon son nom seul.

- **Destinations générées** (`docs/destinations/`, `src/data/catalog/generated.ts` GÉNÉRÉ par `gen.py`, liste dans
  `top100.json`, lots de 10) : lieux connus lus sur Wikidata et Wikipédia. Étoiles = notoriété (nombre de langues de
  Wikipédia), libellé « Lieu célèbre » ; texte = début de l'article Wikipédia fr, crédité sur la fiche (CC BY-SA 4.0) ;
  photo = fichier Commons de la fiche Wikidata, lue en ligne avec son crédit. JAMAIS de prix, d'horaires, d'adresse
  ni de durée pour ces lieux (les sources ne les donnent pas) ; pas de restaurants. Les lieux écrits à la main passent
  d'abord, sans doublon. Un faux lieu se retire dans `REJECTED_NAMES` de `gen.py`, jamais dans le fichier généré.
  Relevé approfondi d'une ville (`"deep": true`, `perCity`, `capScale`, `minLangs` dans `top100.json`, `DEST_ONLY=clé,clé`) :
  Lyon et Strasbourg ; `KEEP_ANYWAY` garde un lieu relu à la main malgré `minLangs`.

- **Parcs de loisirs** (`FUN_PARK_KINDS`, `FUN_PARK_THEMES` dans `src/domain/places.ts`) : genres `themePark`
  (parc d'attractions), `waterPark` (parc aquatique), `zoo`, `aquarium`, tous avec le goût `funParks` (« Parcs de
  loisirs ») : c'est lui qui les fait remonter ou les filtre dans Activités. Mêmes genres pour OpenStreetMap
  (`osmKind`) et pour le catalogue généré (`KINDS`, `park_kind` de `gen.py` reclasse les anciens relevés sans
  réseau ; `KIND_FIXES` pour un genre relu à la main). Dehors ou à l'abri : `OUTDOOR_KINDS` / `INDOOR_KINDS`.

- **Loisirs** (`LEISURE_KINDS`, `LEISURE_THEMES` dans `src/domain/places.ts`) : genres `bowling`, `miniGolf`,
  `escapeGame`, `arcade` (goût `games`, « Jeux entre amis »), `golf`, `spa` (spas, hammams, saunas), `themedShop`
  (boutique à thème) et `gym` (goût `fitness`, « Salle de sport »). Ils ne viennent QUE d'OpenStreetMap, par une
  SECONDE demande (`buildLeisureQuery`) : elle ne prend pas la place des musées et restos, et son échec ne casse
  pas la recherche (`searchOsmPlaces` garde le reste). L'enseigne (`Place.brand`) = étiquette `brand`
  d'OpenStreetMap, JAMAIS devinée d'après le nom ; filtre « Enseigne » dans Filtres dès qu'un thème précis en
  montre plusieurs (`brandsOf`, `hasBrand`). Boutique à thème = boutique de fans (`FAN_SHOPS`) ou enseigne d'un
  univers connu (`THEMED_BRANDS`, mots entiers) : la liste ne fait que TRIER ce qu'OpenStreetMap contient.
  Aucune enseigne ne paie pour apparaître (dit dans `/suggestions`).

- **« Plats typiques »** (24/12) : un restaurant d'OpenStreetMap n'a le goût `localFood` que si son étiquette `cuisine` dit
  la cuisine du coin (`isRegionalCuisine`, `REGIONAL_CUISINES` : regional, local, une région nommée ; « french » ou « italian »
  ne suffisent pas ; jamais d'après le nom). Les autres restaurants n'ont aucun goût et restent sous « Tous ». Le catalogue du
  séjour les demande À PART (`regionalFood`, 80 au plus) pour qu'ils ne cèdent pas leur place. Limite : à l'étranger, une
  trattoria étiquetée « italian » n'y entre pas.

- **Thèmes rangés et adaptés au voyage** (23/12) : `src/domain/themeGroups.ts` range les goûts en sept catégories
  repliables (`ThemePicker`) et met devant celles du style du voyage (`tripStyle`, déduit du type et du nom ; « Pour votre
  bivouac », bouton « Changer ») ; les autres sous « Autres envies ». Rien n'est coché d'avance. En pleine nature (`isWildStyle` : rando, bivouac), AUCUNE
  sortie en ville nulle part (`kindFits`, `fittingThemes`, pas d'« Autres envies ») : thèmes, « Ça vous tente ? », Activités ;
  un goût de la fiche reste gardé, pas appliqué. Partout, un thème sans aucun lieu à 15 km du séjour n'est pas proposé
  (`nearbyFromCatalog`, `useNearby`), seulement quand le catalogue est arrivé EN ENTIER ; en ville, une carte presque vide
  n'est pas crue (`trustsNearby`). Un choix déjà coché reste visible. Les
  sous-catégories d'« Événements » (matchs, concerts, festivals, spectacles, cinéma) restent sur le téléphone
  (`session.eventTastesByKey`) : la base ne connaît que `themes`. Ne pas en ajouter sans vraie source (avant-premières,
  expositions temporaires, salons : écartés). Moins de cinq vraies idées (`FEW_IDEAS`) : on le dit et on propose le
  programme. « Nouveau billet » ne parle que de transports ; l'invitation aux concerts et musées est dans Programme.
- **Sensations fortes, activités polaires, bébé / enfant / animal** (23/12) : genres venus d'OpenStreetMap par leurs
  ÉTIQUETTES seulement (`THRILL_THEMES`, `PISTE_KINDS`, `KID_TAGS` dans `src/domain/places.ts`), goût `thrills`
  (25 km, `THRILL_RADIUS_KM`) ; le polaire enrichit le groupe neige (`snow`, demandé seulement pour un séjour au ski,
  une station ou le filtre). Aucune règle connue (âge, poids, prix) : `needsOnSiteCheck` → « à vérifier sur place ».
  Catalogue du séjour : partie `extra`.
  « Qui vient ? » (`src/domain/companions.ts`, `CompanionCounters`, `session.companionsByKey`) : trois lignes toujours
  affichées, Adultes (− et +), Enfants et Animaux (« + » déplie). Enfants : bébé (2 ans au plus), enfant (11), adolescent
  (17) : `KID_MAX_AGE`, nos repères, pas ceux des lieux. Animaux : chien, chat, lapin, petit rongeur, oiseau, « autre » (nom
  écrit par l'utilisateur). Des NOMBRES, SUR LE TÉLÉPHONE seulement. Ancienne case cochée = 1 ; ancien « animal » =
  `unknownPet` : on demande lequel, sans deviner. Une valise par sorte (modèles `companion`, catégories existantes :
  `checklist_category` est un type fermé en base) ; `packing-other` est VIDE exprès, à compléter ; aucun conseil de soin. Seules
  les lignes `each` se multiplient par le nombre. Pastilles « Avec un bébé / un enfant / un
  animal » (genres choisis par la rédaction, jamais « adapté à »), vétérinaires et animaleries dans « Sur place ».
  Seuls faits affichés : `changing_table=yes` et `dog=yes|no|leashed`. Écartés faute d'étiquette sûre : rafting,
  canyoning, motoneige, pêche sur glace, aurores, fermes pédagogiques.

- **Rendez-vous éphémères** (`src/domain/seasonalEvents.ts`, `SeasonalEventsBlock`, `SeasonalEventCard`) : fêtes,
  festivals, marchés de Noël, compétitions… rangés À PART des lieux « Toute l'année », avec l'étiquette
  « Éphémère » : « Pendant votre séjour » (ceux qui croisent les dates ; Explorer › « Ça se passe ») et « Dans l'année »
  (bloc rangé). `src/data/catalog/seasonalEvents.ts` est GÉNÉRÉ par `docs/destinations/events.py` depuis
  `events.json` : chaque ligne cite MOT POUR MOT la phrase de l'article Wikipédia (fr) qui donne la période, et
  le programme refuse la ligne si la phrase n'y est pas. Ne jamais l'éditer à la main ni écrire une période de
  mémoire (article flou = pas de ligne ; on peut être moins précis que l'article, jamais plus). L'app ne connaît
  que la RÈGLE (jours fixes, Pâques, « 3e dimanche de juillet », ou « D'habitude : fin septembre » sans jour
  inventé) : elle dit toujours « à vérifier » et « Vérifier les dates » ouvre une recherche web neutre.
  Compétition où le public peut s'inscrire : `join` (« À regarder ou à faire »). Ce qui change chaque semaine
  (boutiques éphémères, matchs, courses) n'a pas de source libre : carte « Sur le moment » (`LiveSearchCard`) =
  recherches web neutres (sujet, lieu, mois ; rien sur la personne), jamais une boutique ou un match inventé.

- **Parcs à une journée** (`docs/parcs/`, `src/data/catalog/farParks.ts` GÉNÉRÉ par `gen.py`, `src/domain/farParks.ts`,
  `FarParksSheet`) : 151 grands parcs d'Europe (attractions, aquatiques, zoos, aquariums) connus d'au moins
  8 Wikipédia, avec article français. Explorer montre en bas « À une journée d'ici » : au plus 6 parcs entre 25 et
  150 km À VOL D'OISEAU du point choisi, les plus connus d'abord, jamais un lieu déjà proposé pour la ville.
  « Ouvert » = aucun signe de fermeture sur Wikidata le jour du relevé. Un parc douteux s'écarte dans `REJECTED`
  de `gen.py` (jamais à la main dans le fichier généré). Ni prix, ni horaires, ni durée de trajet.
- **Illustrations des destinations** (`docs/couvertures/`, `src/data/destinationArt.ts` GÉNÉRÉ par `installer.py` depuis
  `liste.json`, images dans `assets/images/destinations/`) : dessins faits par IA à la charte BagaGang, jamais présentés
  comme des photos. `tripCover()` choisit à l'affichage : une illustration choisie à la main est toujours respectée ; un
  lieu non dessiné reçoit une image sans lieu reconnaissable, jamais une autre ville.
- **Stations de ski** (`docs/ski/`, `src/data/ski/resorts.ts` GÉNÉRÉ par `gen.py`, `src/domain/skiResorts.ts`,
  `src/data/ski/index.ts`) : stations d'Europe lues sur Wikidata (fiches « station de sports d'hiver ») et dans les
  catégories de Wikipédia (villages-stations, montagnes où l'on skie ; règles dans `docs/ski/README.md`). Faits STABLES seulement : nom, pays,
  point GPS, altitude, site officiel (jamais l'accueil d'une mairie). JAMAIS de prix de forfait ou de logement,
  d'enneigement ni de nombre de pistes : la carte « Station de ski » (`SkiResortCard`, Activités) ouvre le site
  officiel ou des recherches web neutres. Proposées dans « Où allez-vous ? » (clé `ski-Q…`) et sur le globe
  (pastille « Ski ») ; un voyage vers une station (ou de type Ski) ajoute au catalogue du séjour les lieux
  « neige » d'OpenStreetMap (loueurs, écoles de ski, luge). Ne jamais écrire « toutes les stations » : c'est ce que
  Wikidata et Wikipédia référencent, et l'app le dit. Fiche fausse → `REJECTED` dans `gen.py` (on écarte, on ne corrige pas).
  Pays d'une station : dans `DESTINATION_COUNTRIES` ; sans relevé de papiers, dans `ENTRY_RULES_PENDING` (l'app dit
  « pas encore de relevé » et renvoie au site officiel). Test : `src/data/ski/resorts.test.ts`.
- **Catalogue du séjour** (`src/domain/tripCatalog.ts`, `src/services/tripCatalog.ts`, `src/features/stay/`) : dès
  qu'un voyage est prévu, l'app télécharge D'AVANCE ce qu'OpenStreetMap connaît autour de chaque étape (visites,
  restos, loisirs, stades, commerces utiles) et le garde sur le téléphone (`escale.trip-catalog.v1`, 30 jours, puis
  rafraîchi) : Activités s'en sert sans réseau. Tant qu'il en manque, la carte dit « Revenez plus tard pour avoir
  l'ensemble du catalogue de votre séjour ! » (`CatalogStatus`, page du voyage et Activités). Le serveur Overpass
  est gratuit et partagé : UNE demande à la fois, une pause entre deux, attente après un échec (30 s, 2 min,
  10 min), jamais de boucle (`downloadTripCatalog`) ; deux serveurs publics (`OVERPASS_URLS`, aussi dans
  `scripts/web-security.mjs` ; le dernier qui a répondu passe d'abord). Ils refusent (406) une demande anonyme : l'app
  donne donc l'adresse du SITE, jamais la page (`IDENTITY`, `referrerPolicy: 'origin'`), pour ce service seulement ;
  sur téléphone, `User-Agent: BagaGang/1.0`. Demandes légères (« visites » en quatre), une partie refusée ne bloque
  pas les suivantes, raison du refus affichée sous la carte (`lastOverpassIssue`) ; une réponse coupée (`remark`) n'est jamais gardée. Ne part du
  téléphone que le centre de l'étape et, pour les commerces, le logement ARRONDI à ~1 km (`dailySearchPoint`) : le
  point exact reste sur le téléphone, et seuls les événements que la personne VOIT servent à trouver son logement.
  Réglages › « Catalogue du séjour » coupe le téléchargement automatique (`session.catalogAutoOff` ; un bouton
  « Télécharger » reste). Si la place manque, le catalogue cède la sienne, jamais les voyages. Les réponses
  d'Overpass ne se testent pas depuis le cloud (hôte fermé) : tests avec de fausses réponses seulement, à dire.
- **Destinations préparées d'avance** (27/12) : `public/stay/<centre>.json` (les 7 parties du catalogue) et `public/stay/lignes/<centre>.json`
  (lignes de « Transports »), avec `src/data/stayPacks.ts` et `transitPacks.ts` : GÉNÉRÉS par `node scripts/stay/preparer.mjs` et
  `node scripts/stay/lignes.mjs` (code même de l'app, serveur d'OpenStreetMap France, une ville écrite seulement si tout est arrivé).
  L'app lit d'abord ce fichier (`src/domain/stayPack.ts`) : rien n'est demandé à Overpass, sauf « Mettre à jour », un séjour au ski,
  un logement à plus de 4 km du centre ou une destination hors liste. À refaire de temps en temps (rien d'automatique).
- **Toute la France d'avance** (28/12, `docs/villes/README.md`) : `public/france/` = ce qu'OpenStreetMap connaît dans tout le pays (outre-mer
  compris), par cases d'un demi-degré coupées en quatre quand elles sont lourdes ; `sorties/` (visites, loisirs, stades, sensations, guides) et
  `table/` (restos, commerces). GÉNÉRÉ par `node scripts/stay/france.mjs`, contrôlé par `france-verifier.mjs`. Après le fichier de la destination,
  l'app lit ces cases (`src/domain/franceCatalog.ts` : jusqu'où aller et combien garder, `src/services/franceCatalog.ts`) ; une case manque = rien,
  jamais une moitié. « Que faire à… » (`/ideas/city`) s'en sert aussi (`franceAround`). Changer une étiquette dans `places.ts` = refaire le relevé.
- **La vie d'une petite commune** (`EVERYDAY_THEMES`) : piscine, bibliothèque, centre culturel, centre équestre, domaine viticole, vente à la ferme ;
  un bassin privé n'est jamais proposé (`leisure=swimming_pool` seulement si la carte le dit ouvert à tous).
- **« Sur place »** (`DailyScreen`, `/trip/<id>/discover/daily`) : supermarchés et épiceries, boulangeries, pharmacies
  dans un rayon de 15 km (`DAILY_RADIUS_KM`, cercles de 2, 5 puis 15 km tant qu'une famille a moins de trois
  adresses), du plus proche au plus loin, depuis le logement placé sinon le centre (c'est écrit). Horaires
  d'OpenStreetMap traduits mot pour mot (`src/domain/osmHours.ts`), téléphone et site seulement s'ils y sont
  écrits. « Pharmacie de garde » = recherche web neutre (l'app ne connaît pas les gardes). Ce n'est PAS une
  notification : une alerte à l'approche demanderait la position en arrière-plan (hors Expo Go).
- **« Où dormez-vous ? »** (`StayHomeCard`, « Sur place ») : tout le monde ne réserve pas (amis, famille). Sans
  logement visible (adresse écrite ou point), la carte ouvre l'écran « Où dormez-vous ? » (`/planning/new?stay=1`, `StayForm`, refait le 24/12) :
  DEUX choix (« Chez moi, chez des proches » / « Location »), puis un menu de la sorte de logement (`KINDS` : elle ne donne que le
  TITRE, aucune colonne en base). Chez soi ou des proches : l'ADRESSE, « Enregistrer », AUCUN rappel (le « check-in » ne vaut que pour une location). Sa fiche ne montre alors ni dates ni rappels (`isHomeStay` : logement sans rappel ni billet ; carte du Programme : « Tout le séjour » ; en road trip, les dates demandées restent affichées), et on n'y est pas envoyé après « Enregistrer ». Location : « Ajouter ma réservation »
  (capture, PDF, mail : le même import que les billets, `ImportBookingSheet`), ou l'adresse à la main. Voyage à UN endroit : AUCUNE
  date demandée (tout le séjour) ; road trip : arrivée et départ. Étape privée. Le point GPS n'est plus demandé nulle part pour un
  logement (ni ici, ni dans le fil : `lodgingMissing` = lieu et fin, ni sur sa fiche) ; sur le téléphone, l'adresse est cherchée
  ensuite sans attendre (`placeImportedEvent`) ; sur le site, pas de recherche d'adresse : sans point, « Sur place » part du centre. Ce logement sert ensuite à « Sur place » (15 km), aux transports et à
  « Je suis arrivé ». L'adresse exacte ne part jamais : dans un navigateur, on place le point sur la carte (pas de
  recherche d'adresse en ligne tant que la propriétaire n'a pas choisi un service).
- **Plans des lignes (mise à jour du 23/12)** : tous les réseaux fixes (métro, train léger, tram, funiculaire,
  monorail, trolleybus, bus, bateau), avec les ARRÊTS de chaque ligne dans l'ordre (un sens, le plus complet) :
  toucher une ligne déroule son plan. Deux demandes : tout sauf les bus (15 km), puis les bus (10 km) ; si les
  bus échouent, le reste est gardé (`busMissing`). Téléchargés aussi tout seuls avec le catalogue du séjour
  (`downloadMissingTransitLines` dans `useStayCatalog`, une fois les lieux arrivés). 5 villes gardées au plus.
  Une ville hors catalogue a pour centre (0, 0) dans `genericTransportCity` : passer par `useTransportCenters`, jamais `city.center`.
  Pas de trains de grandes lignes, pas de tracé ici (il est dans « Plan des lignes », en 3D), pas de plan officiel (droits d'auteur).
  Serveurs Overpass : trois (`OVERPASS_URLS`). Essai RÉEL du catalogue du séjour le 24/12 depuis le cloud (Lyon, Strasbourg :
  les 7 parties arrivées, ~25 s par ville, par `overpass.openstreetmap.fr` ; les deux autres serveurs ne répondaient pas d'ici).
  Les plans des lignes n'ont pas été essayés ce jour-là.
- **« Lignes de métro et tram »** (`TransitLinesCard` dans Transports, `src/domain/transitLines.ts`,
  `src/services/transitLines.ts`) : téléchargées à la demande depuis OpenStreetMap (relations « route », étiquettes
  seulement) et gardées sur le téléphone (`escale.transit-lines.v1`, 12 villes) : numéro, terminus, couleur officielle.
  Ni horaires, ni prix, ni plan dessiné. Seul le centre de la VILLE part. Billets : liens officiels déjà dans les
  options de transport (`CITY_TRANSIT`, apps `tickets`).
- **« Matchs à voir »** (`MatchesScreen`, `/trip/<id>/discover/matches`, `src/domain/sports.ts`) : 25 sports, chacun
  ouvre une recherche web neutre (sport, lieu, mois du séjour, « billets » ; rien sur la personne). L'app n'a pas
  de calendrier et n'invente JAMAIS un match. « Stades et salles » vient d'OpenStreetMap (stade ; salle ou
  patinoire seulement avec au moins 1 000 places écrites), du plus grand au plus petit, avec le site officiel s'il
  y est écrit. « Avec billets » = événements Ticketmaster de catégorie sport, par la fonction `evenements` (mêmes
  conditions que les événements locaux : compte, voyage en ligne, clé posée par la propriétaire).
- **Excursions guidées** (23/12 ; `src/domain/excursion.ts`, `ExcursionForm`, `ExcursionSummary`, `ExcursionsScreen`) : bateau, safari,
  randonnée guidée, motoneige, traîneau, visite à la journée. RANGEMENT : la base n'a ni type « excursion » (enum fermé) ni colonne
  pour le prestataire, donc c'est un `planEvents` de type `activity` : `startsAt` / `location` / point GPS = le RENDEZ-VOUS, `endsAt` =
  le retour, `reference` ; le reste est un bloc lisible en tête de `notes` (« [Excursion · Safari] », « Prestataire : … », « Départ : … »,
  « À emporter : … »), écrit et relu UNIQUEMENT par `writeExcursionNotes` / `readExcursion` (ne jamais changer ces mots : les excursions
  déjà enregistrées ne seraient plus reconnues). Une ancienne version affiche ce texte en notes. Ne jamais montrer `event.notes` brut.
  Heure du rendez-vous jamais inventée : inconnue = 0 h sans rappel, affichée « Heure à préciser » (`meetingTimeKnown`, `planEventWhen`).
  Rendez-vous → retour est toujours réservé (jamais « en fond », même au-delà de 12 h ; plusieurs jours : chaque jour). Billet relié par
  `attachTicketToEvent` (`/tickets/new?event=<id>`) : il garde son propre partage. « À emporter » → sa valise (`addToPackingList`, sans
  doublon). Prix : `/expense/new?event=<id>`. Itinéraire : ouvert seulement au toucher. « Trouver une excursion »
  (`/trip/<id>/discover/excursions` ; entrées : Programme, Explorer › « Ça se passe », thèmes « Dehors » et « Sensations ») : recherches web
  neutres, et `office=guide` / `shop=travel_agency` d'OpenStreetMap (part `guide` du catalogue du séjour), jamais déduit d'un nom.
  Import : genre `excursion` dans `bookingImport.ts`, seulement ce qui est écrit.
- **« Les tops »** (`src/features/tops/`, `src/domain/tops.ts`, `/tops`, ligne sur l'accueil) : 32 catégories en tuiles
  photo (`TOP_GROUPS`), puis `/tops/<genre>` : 100 lieux au plus par région, pays, continent et monde, rangés par notoriété (nombre de
  Wikipédia, sans ceux des robots) ; sans article, pas de numéro. Jamais « meilleurs ». `src/data/catalog/tops/` est GÉNÉRÉ par
  `docs/tops/gen.py` (méthode : `docs/tops/README.md`) : ne pas l'éditer. Un fichier par genre, chargé à son ouverture (`loadTopRows`) :
  ne jamais importer `rows/*` directement, l'app deviendrait énorme.
- **Photos relevées à l'avance** (`CommonsPhoto`, `decodeCommonsPhoto`, `thumbUrl` dans `src/domain/placePhotos.ts`) : tops, lieux générés
  du catalogue, fêtes et stations de ski (`src/data/catalog/photoCredits.ts`, GÉNÉRÉ par `docs/photos/catalogue.py`). Auteur et licence
  toujours écrits près de la grande photo ; vignette de liste en 250 px, tuile en 500 px, jamais l'image entière.
  Photo venue d'Internet : toujours `RemoteImage` (`src/ui`), jamais `Image` seule (il réessaie quand Wikimedia dit « trop de demandes » : dix secondes d'attente demandées, donc l'icône est dessous dès le début ;
  vignette `thumbUrl` 250 ou 500, et seules les cartes proches de l'écran sont montées).
- **« Où partir ? »** (`src/features/inspiration/`, `src/domain/inspiration.ts`, `/inspiration`, entrée sur l'accueil) :
  10 envies, 100 destinations d'Europe hors du « top 100 », une par une en plein écran (« Ça me tente » / « Passer »,
  geste ET boutons). Refait le 27/12 (« très laide, très peu de couleurs ») : une envie = une AFFICHE plein écran (`EnviePage`), dessinée par IA
  (`assets/images/envies/`, `docs/envies/`), jamais présentée comme une photo ; chaque envie a son monde de couleurs (`envieColors.ts`, contraste testé ;
  `envieLook.ts`), gardé dans ses cartes (`DeckCard`) et dans « Mes idées » (`IdeaCard`). `src/data/inspiration.ts` est GÉNÉRÉ par `docs/destinations/inspiration.py` depuis
  `inspiration.json` (photo = fiche Wikidata, créditée ; sans photo sûre, icône) : ne pas l'éditer à la main.
  « Mes idées de voyage » reste sur le téléphone (`session.inspirationLikedByUser`, jamais synchronisé) :
  UN seul bouton « Créer un voyage » en bas, on COCHE les idées à y mettre (`toggleTripIdea`, 5 au plus,
  une seule idée = cochée d'office) ; il ouvre `/trip/new?destination=…` (noms cochés, modifiables).

- **La Terre en 3D** (`src/earth/` = le moteur, `src/features/earth/EarthMap` = le composant ; 26/12) : UNE carte pour toute l'app, de
  l'espace à la rue, sans clé ni compte. Moteur bâti sur MapLibre GL et fabriqué à part : après TOUTE modification de `src/earth/`,
  `src/ui/earthColors.ts` ou `cinemaColors.ts`, lancer `npm run earth` et committer `public/earth/` ET `assets/earth/` (`page.html`, `cinema.html` ; un test le vérifie). Il ne
  connaît ni l'app ni ses textes : on lui parle par `protocol.ts` (`EarthOptions`, `EarthEvent`). App iPhone : une WebView ouvre
  `assets/earth/page.html`, rangée DANS l'app avec tout le code du moteur (`services/earthPage.ts`) : elle reçoit le logement et les étapes, elle ne doit JAMAIS
  exécuter un code venu d'Internet ; ses messages passent par `readPageNews`. Site : `EarthMap.web.tsx` charge `earth.js` à la première
  carte. Toujours un `fallback` (dessin de l'app) : sans WebGL ou sans réseau, l'écran reste utilisable. La carte ne vit que sur l'écran
  regardé (`useEarthLife`). MapLibre ne redemande jamais une tuile perdue : `holes.ts` s'en charge (métro, tunnel), de moins en moins souvent. Petite carte dans une page qui défile : `gestures="shared"`. Sources, licences et ce qui est dessiné (arbres, toits,
  clochers) : `docs/globe/terre/README.md` ; crédits toujours visibles. Nouvel hôte : `scripts/web-security.mjs` ET `scripts/earth/page.html`
  (des images : `img-src` aussi) ET la page confidentialité. Vie privée : tuiles plafonnées (≈ 800 m de côté) sauf photos du ciel, réservées au globe ;
  jamais une épingle, une adresse ni un nom envoyés. Photos du ciel EOX : 2016 seulement (les suivantes interdisent l'usage commercial).
- **Mettre une carte dans un écran** (26/12) : toujours `EarthCard` (`src/features/earth/`), jamais une autre carte. Une petite carte dans son
  cadre, « Carte en grand » (même endroit gardé), boutons `MapButtons`, bulle du bas `MapCallout`, cadrages `frames.ts` (de près, la ville est vue de
  biais ; `flat` = du dessus), épingle d'un lieu `placePin` (mêmes icônes et couleurs que le globe). Une NOUVELLE `frame` recadre, la même ne bouge
  rien : la mémoriser. `about` = ce que la carte montre (recherche, thème) : tant qu'il ne change pas, une liste qui se complète ne reprend
  pas une carte que l'on a bougée. `shared` si la page défile et que la carte est grande ; `lazy` en bas de page (chargée si l'on descend jusqu'à elle).
  Obligatoire : un `fallback` dessiné par l'app (`null` seulement si l'écran dit déjà la même chose en liste : le cadre se referme). Branchés :
  fiche d'un lieu (`PlaceMap`), « Sur place » (`DailyMap`, icônes de `dailyLook.ts`), itinéraire
  (`ItineraryMap`, repli `RouteSchema`), aperçus, « Placer sur la carte » (`PointPickerMap`, repli `FlatPointPicker`), Explorer (`ExplorerMap`, `EarthMap` plein écran,
  repli `DiscoverSchema`), road trip (`RouteScreen`, repli `GlobeView`). Numéros regroupés : « 2–5 », jamais un total qui
  ressemblerait à une étape (`groupText`). Essais : pas de WebGL dans Jest ; parcours Playwright avec le vrai site exporté.
- **« En direct »** (`src/features/live/`, `/live/<réseau>`, `/trip/<id>/live` ; 26/12) : les bus, trams et bateaux d'une ville sur la Terre en 3D :
  Bordeaux, Brest, Rennes, Dijon, Le Mans, Amiens, Cannes, Valence (Drôme, `valence-drome`), Vannes, 20 autres par le relais national (de Metz à Saint-Pierre de La Réunion), et cinq à leur propre adresse (Avignon, Tignes, Val-d'Isère, Alpe d'Huez, Valmorel), puis Prague, Sofia et cinq villes de Norvège (Entur : l'app y donne son nom, `headers`), Kuala Lumpur et Penang (data.gov.my : quatre demandes par minute au plus, `everyMs` ; deux fichiers de positions, `moreVehicles`). Réseaux : `LIVE_NETWORKS` (`src/data/transport/liveNetworks.ts`), données OUVERTES du réseau lui-même, sans compte, lues
  directement (aucun relais) ; ajouter une ville : `docs/transports/direct/README.md`. Plan des lignes `public/transit/<réseau>.json` GÉNÉRÉ par
  `docs/transports/direct/gen.py` (sa date de fin est dans le README ; refait TOUT SEUL avant cette date par `renouveler.py`, dans `web.yml` à chaque mise en ligne et deux fois par semaine : le plan refait part avec le site, jamais dans le dépôt). Règles pures : `src/domain/gtfsRealtime.ts` (lecteur), `liveTransit.ts`
  (véhicule recalé sur son tracé, arrêts, places), `stopTimes.ts` (passages). Jamais de position inventée : le véhicule avance entre deux positions
  REÇUES, jamais au-delà de la dernière ; « en direct » jusqu'à 100 s, puis « vu il y a… », puis il disparaît (10 min) ; chaque départ dit « temps
  réel » ou « horaire prévu ». Un réseau peut en dire moins (Brest : ni heure des positions, ni sens, ni destination ; `dated`, `times`, `sure`) : on déduit ce
  qui est sûr, sinon on le dit (« position non datée », « Destination non annoncée »), on ne complète jamais ; le texte joint au véhicule est souvent son numéro (`headsigns`) et un
  bout de course qui contredit le sens est ignoré (`endsThere`) ; un véhicule rentré au dépôt que son
  réseau cite encore (`parked` : course finie, immobile) n'est ni montré ni compté. Un plan peut ne garder que la ville d'un réseau régional (`partial`, Prague), et un réseau ne
  publier que des retards (`delaysOnly`) : pas de départs, et c'est écrit, sauf si un autre service les donne (`planner`, Entur). Demandes seulement écran regardé, app ouverte et réseau présent (`useWatching`), toutes les 15 s (`everyMs` si le service en veut moins), espacées si le réseau se tait. Ne part que
  l'arrêt touché (hors Bordeaux, rien : un seul fichier pour tout le réseau). Moteur : `src/earth/vehicles/` (`EarthOptions.vehicles`, `stops`, commande `follow`). Repli sans 3D : `LiveSketch`. Entrées : `LiveCard` dans
  Transports (à la place du bandeau de la ville), bouton sur la fiche de ville du globe. Carte d'accès : une image de
  notre carte (`scripts/earth/affiches.cjs`, Bordeaux), sinon le réseau dessiné (`NetworkPicture`).
- **« Plan des lignes » en 3D** (`PlanScreen`, mêmes adresses et mêmes entrées ; 26/12) : les villes sans direct. Métros, trams, trains de
  banlieue (réseaux nommés dans `trains`, « RER », « S-Bahn » ; jamais les grandes lignes), funiculaires,
  téléphériques et bateaux sur la Terre en 3D, SANS véhicules et sans bus, et c'est écrit : ne jamais y dessiner un véhicule. Fichiers
  `public/transit/<ville>.json` et `src/data/transport/linePlans.ts` GÉNÉRÉS par `docs/transports/direct/osm.py` depuis OpenStreetMap (villes :
  `villes.json` ; plans dérivés sous ODbL ; ligne fausse → `REJECTED`, on écarte, on ne corrige pas). `cityNetworkOf` / `cityNetworkAt` (`planNetworks.ts`)
  donnent le direct d'une ville, sinon son plan. Toucher une ligne, encore pour la suivante au même endroit (`touchedLine`) ; `LiveScreen` et
  `PlanScreen` partagent `TransitFrame` et `useTransitStage`. Carte d'accès `PlanCard` : le vrai réseau dessiné (`networkArt.ts`), pas une photo.
  Les lignes restent visibles derrière les immeubles (`src/earth/trace.ts`, toutes les cartes à trajets).
- **« Le globe »** (`src/features/globe/`, `src/domain/globe.ts`, `/globe`, entrée sur l'accueil) : ouvre DIRECTEMENT la Terre en 3D, plein
  écran (`GlobeEarth`) ; repli : l'ancien globe dessiné (`GlobeView`, SVG). « On va où ? » (`GlobeSearch`) cherche d'abord dans l'app, puis le monde entier
  (`services/worldPlaces.ts`, Open-Meteo : seul le mot tapé part) ; le vol monte, traverse les nuages et pose le nom en lettres géantes.
  Villes et idées de loin, lieux par famille de près (`FAMILY_OF_KIND`, `GLOBE_FILTERS`). Dire que les hauteurs sont mesurées en France, estimées
  ailleurs, et le décor dessiné (`globe.helpSource`). Contours de l'ancien globe : Natural Earth, `src/data/globe/world.ts` GÉNÉRÉ par `docs/globe/gen.py`.
  Couleurs dans `src/ui/globeColors.ts` et `earthColors.ts`.
  Aucune donnée personnelle sur le globe ; « Ça me tente » range l'idée comme « Où partir ? » (sur le téléphone).
  Le point d'une idée vient de sa fiche Wikidata (`point`, ou `pointFrom` dans `inspiration.json`).

- **« Qui est en route ? »** (`src/features/journey/`, `/trip/<id>/journey` ; 26/12) : chacun choisit, BILLET PAR BILLET, de montrer un trajet
  au gang. Rien d'office : on le demande après un billet de transport (`JourneyOfferSheet`), sur sa fiche, ou dans « Mes trajets ». On montre le
  VÉHICULE en 3D, jamais la personne : sa place est CALCULÉE d'après les horaires (`journeyPath.ts`), jamais lue sur un téléphone, et c'est écrit
  (« personne ne doit se sentir fliqué »). Tout ce qui part tient dans `Journey` (`src/domain/journey.ts`) : véhicule, deux villes à 1 km près, heures,
  numéro si la personne le laisse, retard qu'elle dit elle-même ; JAMAIS référence, place, nom, notes ni adresse. RANGEMENT : un message du chat
  (pièce jointe `journey`), donc chiffré, sans colonne nouvelle ; écrit par `services/journeys.ts` seul (tests `journeys.test.ts`). Un même billet montré
  deux fois se corrige ; il suit les heures de son événement (`syncJourneysForCurrentUser`) et part avec lui. Il quitte la carte 3 h après l'arrivée ;
  « Sans doute à bon port » tant que la personne n'a pas touché « À bon port ». Ce qui vient d'un autre téléphone est borné (`readJourney`,
  `sharedJourneys` : 12 trajets par personne, une heure à venir ne dit rien). Ciel : le soleil vrai de l'heure et du lieu, et la météo
  d'Open-Meteo (`journeySkies`, points arrondis à 10 km) ; sans réponse, ciel clair sans rien affirmer. Chemin : grand cercle, vrais rails (`rails.json`),
  route de l'IGN en France, sinon une ligne dessinée. Repli sans 3D : `SkyScene` et les portraits d'`assets/images/vehicles/`.
- **« À bord »** (`AboardView`, `CinemaView`, `aboard.ts` ; moteur `src/earth/cinema/` ; 27/12) : toucher le véhicule choisi, ou « À bord », ouvre une
  scène 3D en plein écran (WebGL2 écrit pour l'app, aucune bibliothèque) : on tourne autour au doigt, deux doigts pour la distance, puis « Revenir à la
  carte » ; la carte dort pendant ce temps (`resting`). Avion : mer de nuages ; bateau : océan ; train, car, voiture : route ou voie, montagnes, forêts.
  Trajet EN COURS seulement (`canBoard`). Dans un vrai trajet, heure, soleil, lune et météo ne se choisissent JAMAIS (`sceneOf`), et une météo non reçue donne un ciel
  dégagé sans rien affirmer ; l'EXEMPLE laisse seulement changer de véhicule (`AboardChooser`), jamais le ciel non plus. Le paysage est DESSINÉ, écrit derrière le « i » : ne jamais laisser croire que
  c'est la vraie route. Fluidité : quatre niveaux (`levels.ts`), l'image s'allège seule (`CinemaGovernor`) et ne remonte pas ; rien ne tourne écran
  caché ; « Réduire les animations » : image posée, le doigt tourne encore. Orage : lueurs douces, jamais de flash. App iPhone : `assets/earth/cinema.html`
  (WebView, aucun hôte réseau, messages lus par `readCinemaNews`) ; site : `public/earth/cinema.js`, chargé au premier « À bord ». Repli : `SkyScene`.
  Couleurs : `src/ui/cinemaColors.ts` seul. Essais : `cinema.test.ts`, `aboard.test.ts`.
- **« Où est le gang ? »** (`src/features/position/`, `/trip/<id>/where` ; 26/12) : partager SA position, avec des personnes choisies et pour une durée
  choisie (1 heure, la journée, le voyage). RIEN par défaut, personne n'est coché d'avance, et on ne peut PAS demander la position de quelqu'un
  (« je ne veux pas que les gens aient la sensation d'être fliqué »). Règles pures `src/domain/livePosition.ts` ; service `src/services/livePositions.ts`
  (tests à côté) ; table `live_positions` et ses quatre fonctions (`supabase/mise-a-jour-2026-12-26-position.sql`), attaques `10-position.sql`. Une ligne PAR
  PERSONNE choisie, avec sa fin tenue par le serveur ; la position est scellée pour elle seule (`sealLetter` : son adresse, puis la clé du voyage), donc
  seulement dans un voyage chiffré et en ligne. Que la DERNIÈRE position, jamais d'historique ; reçue, elle reste en mémoire. Seul l'appareil où le partage
  a commencé envoie, seulement app ouverte (`PositionSender`, à la racine) : jamais de position en arrière-plan. Toujours montrer l'ÂGE d'une position.
  Bloquer, se déconnecter ou réinitialiser arrête le partage, où qu'il ait commencé ; sans réseau, on le DIT avant (`confirmHidden`). Partages et arrêts partent dans l'ordre (`inLine`). Base en ligne à jour depuis le 26/12. Entrées : l'épingle de l'onglet Groupe, et une carte sur la page du voyage quand quelqu'un partage.
- **Les véhicules en 3D** (`src/earth/travellers/` ; formes `public/earth/vehicles/`, portraits) : GÉNÉRÉS par `docs/vehicules/` (Higgsfield, puis nos
  couleurs). Des dessins : ni livrée ni logo d'une compagnie. « BagaGang » sur leurs flancs est le nom de l'APP, écrit à
  l'affichage, partout sauf sur le radar (vrais trains et avions) : police et place dans `src/earth/cinema/nameplate.ts`, seul endroit à changer
  (`docs/vehicules/README.md`).
- **Le radar** (`src/features/radar/`, filtres « Avions » et « Trains » du globe ; sources et règles : `docs/radar/README.md`) : ÉTEINT par défaut, un seul à
  la fois ; toucher un véhicule = sa fiche, puis « Monter à bord ». `useGlobeRadar` tient la caméra et la météo ; `useTrainRadar` et `usePlaneRadar`, les
  véhicules. Trains : horaires en direct de la SNCF, position CALCULÉE, toujours dit. Avions : positions VRAIES d'adsb.lol, 75 s de retard, jamais au-delà
  de la dernière reçue ; avions de ligne seulement (`planes.json`) ; le trajet est celui que ce numéro fait d'habitude, demandé si l'on touche l'avion,
  écrit s'il colle avec sa position, sans heure d'arrivée. Ne part que la case regardée (200 km), jamais la position. Sur le SITE, les avions passent par le
  relais `supabase/functions/avions` (`EXPO_PUBLIC_PLANE_RELAY` dans `web.yml` ; sans lui, pas de tuile). `public/radar/*.json` GÉNÉRÉS par `docs/radar/*.py`.
- **Road trip** (`src/domain/roadTrip.ts`, `src/features/roadtrip/`, `/trip/<id>/route`) : un voyage à plusieurs étapes.
  Les étapes sont ÉCRITES DANS LA DESTINATION (« Lisbonne (2 nuits) → Porto → Braga ») : aucune colonne en base, rien
  à migrer. Ne jamais afficher `trip.destination` brut : `routeLabel(…)` (sans les nuits). Formulaire : bascule
  « Un endroit / Road trip » (`WhereField`, `RouteStopsEditor` ; 2 étapes au moins, 8 au plus). Ce qui veut UNE ville
  prend la première étape (`mainDestination`, déjà dans `findDestination`, `destinationCityName`, `matchCity`) ou
  l'étape regardée (`useFocusDestination` : choisie sur ce téléphone avec `StopSwitcher`, sinon celle du jour, sinon
  la première) pour Activités, Organiser et la météo ; Transports liste toutes les étapes. Distances TOUJOURS « à vol
  d'oiseau » (`routeLegs`), jamais de temps de route inventé : « Voir la route » ouvre Plans / Google Maps. Point
  d'une étape : ville du catalogue ou idée connue, sinon cherché par son nom (Open-Meteo, comme la météo). La route
  est tracée sur la Terre en 3D (`EarthCard`, étapes numérotées ; toucher une étape y vole). Valise : activité `roadTrip` (papiers,
  chargeur… ; les règles d'un pays ne sont jamais affirmées, ce sont des vérifications à faire). Plusieurs idées
  cochées dans « Mes idées » donnent un road trip.

## Sécurité (durcissement de décembre 2026 — détail dans `docs/SECURITE.md`)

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
  ni d'invitation elle-même. « Annuler le lien » (`cancelInvite`) efface les codes du voyage.
- **Fichiers en ligne** : chemin `^(media|thumbnails|tickets|chat|postcards|montages)/nom` seulement
  (`isSharedFilePath`, `src/domain/remoteShape.ts`) ; seul l'auteur d'une ligne dépose ses fichiers
  (`FILE_AUTHOR_FIELD`) ; une ligne ne peut citer que le fichier déposé par son auteur (`protect_file_citation`) ;
  fichiers orphelins effacés une fois par jour (`my_orphan_files`) ; supprimer son compte efface d'abord ses fichiers.
- **Ce qui arrive du serveur** passe par `sanitizeRemoteRow` (dans `fromRemoteRow`) : champs JSON remis en forme,
  chemins de fichiers inattendus vidés. Tout nouveau champ JSON ou fichier synchronisé s'y ajoute.
  `uriFor` n'ouvre jamais une adresse Internet ni un chemin hors des dossiers de l'app (`isSafeRelativePath`).
- **Session** : rangée dans le coffre du téléphone (`src/services/sync/sessionStore.ts`, `expo-secure-store`) ;
  stockage du site, chiffré, sur le web. Lien de connexion (web) : vérifié avant d'être accepté, confirmation si ce
  navigateur ne l'a pas demandé (`completeLinkSignIn`). « Réinitialiser » oublie aussi le compte et la session.
- **Version web** : `scripts/web-security.mjs` ajoute la liste blanche des sites contactés (CSP) à la mise en
  ligne. Tout NOUVEL hôte réseau de l'app s'y ajoute, sinon le navigateur le bloque. Outils GitHub du workflow
  épinglés par commit.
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
- **Site installable** (27/12) : icône sur l'écran d'accueil et plein écran. `scripts/web-app.mjs` (après `web-security.mjs`) ajoute les balises ;
  fiche, icônes et `plein-ecran.js` dans `public/app/` ; chemins relatifs (même fiche sous `/bagagang` et sur bagagang.com). La barre du haut suit l'écran : `useBarColor` (`src/ui/barColor.ts`), à poser sur tout écran dont le haut
  a sa couleur. Mode d'emploi : `InstallRow` (accueil, navigateur d'un téléphone seulement ; `services/webApp.ts`). Sur iPhone, l'appli installée a son PROPRE
  stockage : elle démarre de zéro, et un lien (e-mail, invitation) s'ouvre dans Safari, pas dans elle. D'où le CODE dans l'e-mail
  (`supabase/emails/connexion.html` : le code seul, sans lien ; envoi par la boîte OVH `contact@bagagang.com` depuis le 27/12) et le lien d'invitation à coller dans « Rejoindre un voyage ».
  L'iPhone recharge souvent l'appli pendant qu'on lit l'e-mail : l'écran du code revient tout seul (`pendingLogin`, 10 min, `domain/loginCode.ts`) et
  l'accueil y ramène (`LoginCodeRow`).
- **Site sans réseau** (27/12) : `scripts/web-app/sw.js` (posé à la racine par `web-app.mjs`, inscrit par `public/app/hors-ligne.js`) garde les fichiers
  de l'app, jamais les données. La page vient toujours du réseau d'abord : ne pas inverser, sinon d'anciennes versions restent sur les téléphones.
  Pour tout arrêter : publier un `sw.js` qui vide `caches` et appelle `self.registration.unregister()` (le supprimer ne suffit pas).
- **Fichiers ouverts lus sur Internet** (direct, radar, trajets) : toujours par `readOpen` (`services/openFiles.ts` : ni cookie, ni adresse de
  page, délai et taille bornés) ; un calcul sur ces données a toujours une limite (`MOST_…`).
- **Position cachée** des photos et vidéos : effacée avant tout envoi (`src/domain/hiddenLocation.ts`, appelée par
  `outgoingCopyOf`, seul passage des fichiers vers le serveur). L'original du téléphone n'est pas touché.
- **Chiffrement de bout en bout** (`docs/CHIFFREMENT-BOUT-EN-BOUT.md`) : ACTIF en ligne depuis le 25/12
  (`supabase/mise-a-jour-2026-12-25.sql`) ; l'app exige `sealing_version()`. Toute NOUVELLE colonne synchronisée se classe dans `src/domain/sealing.ts` (en clair, ou chiffrée
  avec sa valeur neutre) ET dans `src/domain/sealedShape.ts` (vérification à la réception), sinon les tests échouent.
  Le moteur passe toujours par `sealedRemote` ; ne jamais appeler `supabaseRemote` directement pour des lignes.
  Jamais de repli « en clair en attendant ». Une ligne illisible est ignorée, jamais effacée du téléphone. La clé du
  lien (`#k=`) ne va ni dans un journal, ni dans une adresse affichée, ni dans une demande au serveur.
- **Quitter un voyage** (`leaveTrip`, `onlineTrips.ts`) : voyage rejoint et en ligne seulement ; « − » de l'accueil ou bas de
  « Modifier le voyage ». Refusé si l'on est cité dans une dépense du groupe ; sans réseau, rien ne change. Le créateur supprime.
  « Modifier le voyage » : « Inviter le gang » (`onInvite`) ; ajouter un voyageur simulé seulement s'il y en a déjà un (voyage d'exemple).
- **Nouvelle clé au départ de quelqu'un** (`src/domain/keyBoxes.ts`, `services/sync/tripKeys.ts`) : seul le créateur la
  change. ÉCRIRE avec `vault.tripKey` (la dernière), LIRE avec `vault.readingKeys` (toutes). On ne change jamais la clé
  tant qu'un participant n'a pas d'adresse de boîte. SQL : `supabase/mise-a-jour-2026-12-26.sql`, APPLIQUÉE en ligne le 25/12 ; toute nouvelle modification de la base demande l'accord du
  propriétaire.
- **Alertes** : `ArrivalsCard` (quelqu'un a rejoint, sans base), `NewDeviceCard` et `DevicesRow` (`my_devices()`, sans adresse IP).
- **Fichiers importés piégés** : lecteur PDF borné (`MAX_TOTAL_DECODED`, `MAX_SCANNED`, `MAX_FORMS`), carte Wallet
  limitée à 2 Mo décompressés par texte (`readEntry`), mail collé tronqué (`MAX_IMPORT_TEXT`). Garder ces bornes.
- **Pastille rouge de l'avatar** (`useProfileAlerts`, `AlertDot`) : code de secours à noter, ou e-mail à ajouter une fois un
  premier voyage créé. Jamais pour le téléphone (facultatif). Pas de rappel du code sur l'accueil (demande du 25/12).
- Un écran qui plante affiche `AppErrorScreen` (jamais de page blanche).
- Tests d'attaque de la base : rejoués sur un Postgres local (procédure dans `docs/SECURITE.md`).

## Conventions

- TypeScript strict, pas de `any` (sauf frontière avec une lib, commentée). Alias `@/` = `src/`, `@/assets/` = `assets/`.
- Composants en fonctions, un composant par fichier, nommage `PascalCase.tsx` ; hooks `useXxx`.
- Styles : `StyleSheet.create` + couleurs/espacements du thème (`useTheme()`). **Aucune couleur en dur** dans les écrans. Clair ET sombre.
- Identité visuelle : couleurs de marque (`src/ui/brand.ts` : lagon, corail, soleil, sable), police Fredoka (`BrandTitle`,
  `Wordmark`), voyageurs illustrés, avion en papier (`PlaneTrail`). Réservée aux moments de marque : ouverture,
  bienvenue, haut de l'accueil, les trois questions de la création (« Où allez-vous ? »…). Ailleurs, le thème.
- Typographie : Fredoka pour la marque, la police du téléphone ailleurs. Choix définitif du propriétaire (27/12), trois autres comparées puis retirées.
- Titres de marque : `KineticTitle` (mot à mot) ; montants principaux des Dépenses : `CountUp` (compte jusqu'à la vraie valeur).
- Textes : toujours via `t()` ; jamais de chaîne française en dur dans un composant.
- Un seul mot par chose à l'écran : « Programme » (jamais « planning » ; « itinéraire » = seulement le chemin à suivre dans
  Plans), « Envies », « Papiers ». « Nouvelle liste » ne montre d'abord que le modèle du voyage, ceux de « Qui vient ? » et
  « Liste vide » ; les autres se déplient.
- Peu de texte à l'écran : titres de 1 à 3 mots, au plus une ligne d'aide courte, boutons = verbe. Une explication
  longue va derrière un « i » (`InfoButton` de `@/ui`) ou dans un bloc dépliable ; elle reste dans `accessibilityLabel`
  pour VoiceOver. Le voyage a CINQ onglets : Voyage, Programme, Explorer, Dépenses, Groupe (le chat). Tout le
  reste s'ouvre depuis la page Voyage, dans cet ordre : couverture, « Préparer le voyage » (avant le départ), « Quoi de
  neuf » s'il y en a (`NewsCard` ; pendant et après, sinon UNE suggestion, `NextStepCard`), puis le menu en lignes.
  « Préparer le voyage » = LE FIL (`PrepCard`, `PrepThread`, règles dans `src/domain/prepThread.ts`) : SIX étapes dans
  l'ordre choisi par le propriétaire (gang, billets, logement, envies, programme, valises : 25/12 ; ne pas le changer), l'avion
  sur l'étape en cours, UNE question et un bouton vers un écran EXISTANT, « Pas besoin » pour passer (rien n'est bloqué).
  Une étape n'est FAITE que COMPLÈTE (`prepMissing`) ; sinon elle est « commencée » (trois points, ni autocollant ni fête) et
  le fil écrit ce qu'il manque, sans alarme. Gang : 2 personnes, dites dans « Qui vient ? » (`/trip/<id>/who`), sans inviter ;
  l'INVITATION vient à la fin, quand tout est réglé (« Inviter le gang », `hasGuestsToInvite`), ou par le « + » de la couverture. Valises : tout coché. Billets : un billet de
  TRANSPORT, un trajet avec sa référence, ou « On se débrouille » (`setPrepByCar`, sur le
  téléphone) : plus aucun bouton « Ajouter un billet », et `OwnWayPicker` demande le moyen (facultatif, `ownWay.ts`) puis ouvre une dépense
  commune déjà nommée (péages, essence…), montant à écrire. Logement : une date de
  fin suffit (un document sans adresse compte ; illisible, il prend les dates du voyage, `asStay`), puis on enchaîne sur les ENVIES. Envies : une envie à moi
  (thèmes seuls = commencée). Programme : une chose prévue hors transport et logement. Ajouter une étape = donner son critère.
  Une étape ouverte depuis le fil montre une COCHE en bas à droite (`PrepReturnFab`, posée dans la mise en page du voyage, `prepReturn.ts` :
  retenu en mémoire seulement) : elle passe DIRECTEMENT à l'étape suivante qui reste à faire (`useNextPrepStep` ; après la dernière, la page
  du voyage) ; cachée sur les onglets et sur les écrans qui ont déjà leur bouton (`OWN_BUTTON` : formulaires « Nouveau… », thèmes, proposition de séjour) ;
  « Où dormez-vous ? » et « Ajouter au programme » enchaînent d'eux-mêmes ; dans « Ça vous tente ? » la coche est dans l'en-tête (`PrepNextButton`).
  La progression se CALCULE ; seuls « Pas besoin » et les moments déjà fêtés sont gardés, sur le téléphone
  (`session.prepByKey`, clé `voyage:personne`). Envies = thèmes (`/discover/interests?then=ideas`) puis « Ça vous
  tente ? » ; Programme = « Proposition de séjour » ou « Le faire moi-même » (calculée dans l'app : ne jamais écrire
  « IA » ici). LA VALISE (`PrepSuitcase`) porte un autocollant par étape faite ; étape finie = son autocollant posé sur la petite valise,
  RIEN d'autre (demande du 28/12 : une animation à chaque étape cassait le rythme) ; la fête (`PrepMomentModal`) n'a lieu qu'UNE fois, les six étapes
  réglées : « Prêt à partir ! » (seul) ou « Le gang est prêt ! » (2 et plus), les étapes passées en autocollants pointillés.
  « Billets et papiers » = le TRANSPORT (`isTransportTicket`), les papiers à part ; concerts, musées, hôtels s'ajoutent depuis
  Programme (`/tickets/new?for=program`) et restent lisibles sous « Autres billets ». Un seul bouton d'ajout par écran.
  « Placer sur la carte » (`PointChooser`, le même partout) ouvre la Terre en 3D vue du dessus (`PointPickerMap` ; seul
  le quartier affiché part, jamais l'adresse ni le point ; repli à plat `FlatPointPicker`, carreaux OpenStreetMap sur le site, zoom plafonné à 16) ; les
  coordonnées à la main sont en second. Chercher une adresse n'existe que sur le téléphone (`ADDRESS_SEARCH_AVAILABLE`).
  Menu (`TripMenu`, `tripMenu`) : « Billets et papiers » (pastille rouge « ! » s'il manque un papier), « Listes et
  valises », « Transports », « Sur place », « Hors ligne », et « Photos et souvenirs » : une ligne avant le départ, en tête et déplié
  (Photos, Films, Cartes) dès le premier jour. Ne pas y répéter un onglet ni empiler d'autres cartes ; nouvelle fonction = la ranger dans un
  onglet ou un écran existant.
  « Programme » (`src/features/program/ProgramTab.tsx`) = planning ET carte, bascule `ProgramSwitch` dans l'onglet ;
  `/itinerary` reste un écran à part pour les liens vers une étape. « Souvenirs » = photos, films et cartes postales
  (`MemoriesSwitch`, par `router.replace`). Depuis un écran ouvert par-dessus, on va vers un onglet avec
  `router.dismissTo` (jamais `push` : il empilerait une seconde barre d'onglets). Participants : pastilles sur la photo, sous
  les dates (`CoverParticipants` ; toucher = menu « Appel vocal » / « Appel vidéo » et rien d'autre, « + » = inviter ;
  l'appel de groupe reste dans le chat).
  « Dépenses » (`MyTab`) : UNE carte colorée dit où j'en suis et avec qui le régler, trois chiffres, le calcul rangé sous
  « Voir le détail », puis la liste ; une catégorie garde partout sa couleur (`CategoryBubble`). Vide : quatre catégories
  à toucher (`ExpensesEmpty`, `/expense/new?category=`). « Groupe » : visages et « Inviter » sous le titre (`GroupBar`) ;
  vide, trois phrases qui remplissent le champ SANS rien envoyer (`ChatEmpty`). La coupure de réseau simulée est dans
  Réglages › Démonstration (`OfflineDemoSetting`).
  Formulaires : l'essentiel visible, les champs facultatifs rangés dans `MoreOptions` (« Plus d'options », de `@/ui`),
  ouvert d'office quand l'élément modifié en a de remplis ; un champ rangé en erreur rouvre le bloc.
  Destination (« Où allez-vous ? », `DestinationField`) : propositions des villes connues (`DESTINATIONS`,
  `src/data/destinations.ts`, recherche dans `src/domain/destinations.ts`) ; une ville reconnue règle fuseau et devise
  (jamais une devise que l'app ne gère pas) ; une ville INCONNUE ne bloque jamais la création.
  Papiers d'entrée (`src/domain/entryRules.ts`, `src/data/entryRules.ts`, `src/features/entry/`) : pour un voyageur
  FRANÇAIS, relevés sur diplomatie.gouv.fr / service-public.gouv.fr (date affichée, « à vérifier avant de partir »,
  source officielle) ; liens de demande (ETA, ESTA, AVE, TDAC) = sites officiels seulement, jamais d'intermédiaire.
  Rien ne surgit pendant la création (fenêtre retirée le 23/12 : la pastille rouge suffit) ; page « Papiers » (`/trip/<id>/documents`,
  écrite en grand, « Voir un autre pays » pour vérifier n'importe quel pays connu) ouverte par la carte « Papiers » de
  « Billets et papiers » (`EntryDocsCard`, toujours là ; l'ancien bouton rose sur la photo est retiré, accord
  du propriétaire le 23/12). « Mes papiers » (`src/domain/papers.ts`,
  `src/services/papers.ts`, `PapersCard`) : photo ou PDF de la carte d'identité, du passeport et de l'autorisation
  demandée (ESTA…), rangés dans `session.papersByUser` et le dossier `papers` : SUR CE TÉLÉPHONE SEULEMENT, jamais
  synchronisés ni partagés, chacun ne range et ne retire que les siens (`forbidden`). Photos cachées derrière Face ID
  ou le code du téléphone (`usePapersLock`, `src/services/deviceLock.ts`), refermé quand l'app passe en arrière-plan ;
  si le téléphone ne sait pas dire s'il a un verrou, on fait comme s'il en avait un (une panne n'ouvre jamais). Pastille rouge « ! »
  (`AlertDot`, `usePapersAlert`) sur la ligne du menu et sur cette carte tant qu'il manque un papier demandé par le pays (`missingPapers` ; sans relevé, aucune alerte). Pays sans relevé ou ville
  inconnue : rien d'inventé (choix du pays proposé). Ne jamais compléter de mémoire.
  « Déjà réservé ? » (sous les dates de « Nouveau voyage » ; `ImportBookingBlock`, `src/domain/bookingImport.ts`,
  `src/services/bookingImport.ts`) : on choisit TOUS ses documents d'un coup (PDF, captures, photos, cartes Wallet ;
  `pickDocuments`, 30 au plus) et/ou on colle un mail ; l'app les lit un par un SUR LE TÉLÉPHONE (rien n'est envoyé) et
  en fait une liste de réservations (`PendingItem`, `importBookingModel.ts` ; carte `ImportItemCard`, toucher =
  corriger). Seul ce qui est ÉCRIT est repris (dates, heures, prix total, adresse, référence, site) ; rien d'inventé ;
  un document illisible est gardé et marqué « À compléter ». Documents réunis s'ils ont la même référence ET des jours
  qui vont ensemble (`addItem`) ; aller et retour en deux documents restent deux réservations, le même total n'est
  compté qu'une fois ; deux billets pour le même départ = une ligne au programme. Destination (`destinationOf`) : où
  l'on DORT (plusieurs villes = road trip avec les nuits), puis les activités, puis l'ARRIVÉE du premier trajet ; jamais
  la ville de départ, et dans une adresse la ville vient après la rue. Dates : du premier au dernier jour réservé, sans
  un vieux billet éloigné de plus de 60 jours. Texte d'un PDF : `src/domain/pdfText.ts` (lecteur écrit pour l'app, même
  code partout ; `src/services/pdfText.ts`, décompression `pako`) ; un PDF scanné ou protégé n'est pas lu.
  Texte d'une IMAGE : version web seulement (`src/services/imageText.web.ts`, Tesseract hébergé avec le site dans
  `public/ocr/`, chargé à la première image ; ne JAMAIS le laisser prendre ses fichiers par défaut sur un autre site) ;
  dans l'app, `imageText.ts` ne lit rien (module natif absent d'Expo Go) et l'écran le dit. « Nouveau billet » lit de la
  même façon (`detectFromPdf`, `detectFromImage`). CODE-BARRES d'une image (`src/services/imageBarcode.ts`, caméra d'Expo ;
  `imageBarcode.web.ts` : zxing hébergé avec le site dans `public/codes/`, mêmes règles que Tesseract). CODE-BARRES d'un PDF
  (23/12, SITE seulement : `pdfBarcode.web.ts`) : `extractPdfImages` (`src/domain/pdfText.ts`) sort les images rangées dans
  le fichier (JPEG, ou pixels gris/couleur/palette), données au même lecteur. Un code DESSINÉ en traits ou en police n'est
  pas vu ; dans l'app iPhone rien n'est lu (`pdfBarcode.ts` rend une liste vide). Essayé sur deux PDF fabriqués, aucun vrai billet. Dans un trajet, « Départ » est le début et « Arrivée » la fin
  (l'inverse d'un logement) ; un second départ un autre jour est le retour. Un billet de l'import dont le jour ET
  l'heure sont lus dans son document est daté (à l'heure du lieu du voyage : on ne connaît pas le fuseau de départ)
  et mis au planning, sauf si la réservation importée y est déjà pour lui (même sorte, même jour : pas de doublon).
  L'import remplit destination (ville connue citée), nom (s'il est vide) et dates ; à « Suivant » (question 1),
  il ajoute en PRIVÉ l'événement du planning (sans heure écrite : 0 h et aucun rappel ; trajet avec deux dates = un
  « aller » et un « retour »), une dépense PERSO et les billets. Chaque élément est ajouté indépendamment (un échec
  n'annule pas le reste, `failed` le compte ; le fichier d'un billet non créé est effacé). Ensuite, sans faire attendre
  l'écran, l'adresse est cherchée par le téléphone (`placeImportedEvent`, comme « Placer sur la carte ») pour poser
  l'étape sur la carte ; introuvable ou sans réseau : rien ne change. Même import dans un voyage existant : carte
  « Importer une réservation » en tête de Billets (`saveImport`).
  Écran de démarrage de l'app (`expo-splash-screen` dans `app.json`) : fond crème `#FEF3E7`, comme la vidéo et comme l'icône (le nom écrit, rien d'autre : `docs/logo/`).
  Sur le site, c'est `LaunchVideo.web.tsx` : la balise vidéo du navigateur, muette dès sa création (Safari sur iPhone ne lance rien sinon).
  Ouverture (24/12, rythme refait le 27/12) : VIDÉO de 3 s (`LaunchVideo`, `assets/videos/ouverture.mp4`, dessin animé fait par IA depuis l'illustration
  d'accueil, consignes dans `docs/kling-ouverture/` ; pauses, charge et propulsion de la valise montées par `rythme.py`), muette, un toucher la passe ; « Réduire les animations », vidéo qui ne démarre pas en 3 s
  ou en erreur : l'animation dessinée (`LaunchAnimation`) reprend. Jamais plus de 6 s. Sur le site : à chaque ouverture (`?launch=0` la saute ; un navigateur piloté par un programme ne la joue qu'avec `?launch=1`).
  Le début, court : animation d'ouverture → le prénom, seul et FACULTATIF (`OnboardingScreen` ; pas d'e-mail) → TROIS
  façons de commencer (`src/features/start/StartChoice` : organiser, importer, chercher des idées) et, discret,
  « Découvrir l'app en 1 minute » (`/tutorial`, aussi dans « Mon compte »). Le carrousel se retrouve toujours (27/12, demande du
  propriétaire) : `/start` (`StartScreen`), par le chevron en haut de l'accueil et par « retour » depuis l'écran d'une pochette. Dès le
  premier voyage il a CINQ pochettes (`START_WAYS`) : « Mes futurs voyages » (= l'accueil, et la première pochette pendant un voyage) et « Mes anciens voyages » (`/past`,
  `PastTripsScreen`, avec Souvenirs) en plus. L'app S'OUVRE dessus à chaque lancement (`OpeningGate`, `opening.ts`), sauf lien vers un écran précis ou alerte à voir sur l'accueil
  (`useUrgentNews` : code attendu, appareil inconnu, arrivée, voyages fermés). RIEN d'écrit au-dessus des pochettes : ni prénom, ni titre, ni « Accueil » (demande du 27/12) ; sans voyage, « Plus tard » est tout en bas. L'accueil reste ÉPURÉ : ne pas y remettre ce qui a sa pochette. Une seule fois (`onboardingDone`). Prénom passé :
  « Moi » (`UNNAMED`), redemandé avant d'inviter ou de rejoindre (`useNameGate`), et jamais envoyé par-dessus le prénom du
  compte. L'écran des choix (27/12, demande du propriétaire) = TROIS POCHETTES illustrées (coins ronds et cadre de la couleur du thème, jamais de bord dentelé), une par une en grand, sur un manège sans fin (`ring.ts` ; glisser, toucher une voisine, « Ouvrir ») ; dessin
  de la pochette `Pack.tsx`, images et couleurs `packLook.ts` (illustrations IA, consignes dans `docs/pochettes/`), jamais rien de
  repris d'une marque de cartes. Au toucher, `StartVeil` (posé à la racine) : la pochette gonfle, tremble et EXPLOSE vers
  nous, son décor inonde l'écran, voyageurs et éclats (`shards.ts`, fabriqués par `docs/pochettes/eclats.py`) nous arrivent dessus, puis l'écran suivant ;
  surtout pas une ouverture de paquet de cartes (demande du propriétaire). Une seule horloge. Transform et opacité seulement ; avec
  « Réduire les animations », rien ne tourne tout seul et l'on passe directement. Sur le site, le toucher qui suit un glissement est ignoré
  (`dragged`). Titres qui arrivent mot à mot : `KineticTitle` (`@/ui`), pour les moments de marque. Accueil : « Nouveau voyage » (`HomeHero` ; la destination n'est demandée qu'une fois, sur l'écran suivant),
  mes voyages (`TripList` ; par dates, du plus proche au plus lointain ; appui long comme sur l'iPhone : les cartes tremblent, on les glisse,
  on les épingle en haut, « − » supprime pour le créateur seul après « Êtes-vous sûr ? » ; ordre et épingles sur ce téléphone seulement :
  `session.tripOrder`, `pinnedTripIds`, règles dans `tripOrder.ts`), puis des lignes (rejoindre, exemple avant le premier
  voyage, tops, globe ; l'avis est dans « Mon compte ») → TROIS QUESTIONS, une
  par écran (`StepScreen` : bandeau Lagon, trois traits, un seul bouton, « Passer » si utile) : 1 « Où et quand ? »
  (`NewTripForm` : destination et dates, RIEN d'autre ; le nom est celui de la destination et se change dans « Modifier le
  voyage », seul usage de `TripForm` ; dates : UN calendrier pour les deux, `TripDatesCard` +
  `TripDatesSheet`, règles dans `dateRange.ts`, aussi dans « Modifier le voyage » : il reste ouvert entre le départ et le
  retour, qui est au plus tôt le lendemain ; le DÉPART SEUL suffit, « Sans date de retour » : c'est un ALLER SIMPLE, `Trip.oneWay`, `src/domain/oneWay.ts` ; ne jamais inventer ni
  réclamer un retour, ne jamais montrer `endDate` ni une durée dans ce cas : `formatTripDates` partout ; `endDate` n'est alors que la fin de la période à
  organiser ; en ligne `end_date` = `OPEN_END`, sans nouvelle colonne ; rangé avec les anciens voyages 30 jours après le départ) ; le voyage est CRÉÉ ici, puis `/trip/<id>/start?step=who|budget|where` (`TripStartScreen`) :
  2 « Qui vient ? » (`WhoStep` : adultes, enfants, animaux ; chacun est dessiné, `TravelersStage` ; aucune invitation ici) ; 3 « Quel budget ? » (`BudgetStep`). Tout est enregistré au fur et à mesure : le
  chevron revient en arrière sans rien perdre (`where` = la question 1 remplie, elle modifie le voyage). « Je pars en solo »
  règle l'étape Gang du fil ; « Passer » la laisse à faire. Fin : la page du voyage, directement, sans animation (28/12). Ne pas rajouter de question. `/trip/new?import=1` ouvre l'import d'emblée (« J'ai déjà réservé »). Ensuite, le fil « Préparer le voyage » guide
  jusqu'au départ ; pendant et après, UNE suggestion (`NextStepCard`, `nextTripStep`), fermée pour de bon par sa croix.
- Accessibilité : `accessibilityLabel` + `accessibilityRole` sur tout élément tactile, zone de toucher ≥ 44 pt.
  Une couleur n'est jamais annoncée par son code (« #F2603F ») : nom approché via `colorNameOf` (`src/domain/colorNames.ts`).
- API natives (haptique, notifications, caméra, partage…) : toujours via un service, avec `try/catch` et garde `Platform.OS === 'web'`
  pour que l'app démarre aussi dans un navigateur (utile pour les tests automatiques).
- Fonction non disponible sans compte développeur (Wallet, Story Instagram directe…) : bouton présent mais marqué « Bientôt » (`SoonBadge`).
- Animations : Reanimated ; retour haptique via `src/services/haptics.ts`.
- Commits : messages courts en français, à l'impératif (« Ajoute l'écran des dépenses »).

## Vérifier sans iPhone branché (environnement cloud)

Pas de simulateur iOS dans le cloud. La vérification se fait en cinq temps :
`npm run typecheck`, `npm test`, `npx expo export -p ios` (le bundle iPhone se construit),
`npx expo export -p web` (la version navigateur se construit), puis l'app lancée en version web (`npx expo start --web`) et pilotée avec Playwright.
Dans ces parcours, **toucher** les onglets, cartes et boutons comme un utilisateur : ouvrir chaque écran par son adresse
ne suffit pas (un défaut des onglets est passé inaperçu ainsi).
Ce qui ne se vérifie **que sur un vrai téléphone** : haptique, notifications, appareil photo, photothèque,
feuille de partage, clavier, zones sûres, Terre en 3D et vue « À bord » dans l'app (WebView) et leur fluidité, position et adresses, répertoire, Messages (SMS),
impression et PDF, capture d'image des cartes postales, ouverture de FaceTime / WhatsApp / CapCut, gestes à deux doigts.
Le dire clairement dans tout compte rendu.

## Qui fait quoi

Avant chaque tâche, demande-toi : collecte ou réflexion ?
- Collecte (lire des pages ou plusieurs fichiers, chercher, extraire, lister) : délègue à haiku-collecte, plusieurs en parallèle s'il y a beaucoup à lire.
- Fouiller du code ou croiser des sources : délègue à sonnet-verif.
- Réfléchir, résumer, décider, me répondre : garde-le pour toi.

Ne relis pas ce qu'un sous-agent a déjà lu, sauf un passage précis à vérifier. Pour une question courte ou un seul petit fichier, ne délègue rien.
Exceptions : la sécurité et le visuel gardent leurs modèles habituels (choix du propriétaire) ; le code, lui, n'est jamais écrit par ces deux assistants.

## Skills Claude Code

Les skills du projet sont dans `.claude/skills/` (copies figées, documentation seule) ; provenance et règles dans
`.claude/SKILLS.md`. Avant d'en ajouter un : lire son `SKILL.md` **et tous ses fichiers**, refuser tout script,
`curl | bash`, lecture de `.env` ou de clés, appel réseau inconnu, commande destructrice ; ne copier que les `.md`.
En cas de contradiction entre un skill et ce fichier, ce fichier l'emporte.

## Ce que l'assistant ne fait jamais sans demander

Créer un compte (développeur, réseau social, service payant), saisir une clé API, publier quoi que ce soit,
installer un module natif absent d'Expo Go, ajouter un skill non audité.
