---
paths:
  - "src/services/**"
  - "src/domain/permissions.ts"
  - "src/domain/types.ts"
  - "src/domain/subgroups.ts"
  - "src/domain/step*"
  - "src/domain/sharedPlace.ts"
  - "src/domain/itinerary.ts"
  - "src/domain/reminders.ts"
  - "src/domain/chat.ts"
  - "src/features/chat/**"
  - "src/features/albums/**"
  - "src/features/planning/**"
  - "src/features/itinerary/**"
  - "src/features/calls/**"
  - "src/features/offline/**"
  - "src/features/share/**"
  - "supabase/**"
---

# Privé / partagé cas par cas : médias, chat, départ d'un participant, itinéraire, sous-groupes, téléphone

- Médias : **déplacer** = auteur seulement (`canMoveMedia` : le bouton n'apparaît que là) ; **copier** le média d'un autre n'est permis que vers un album vu par les mêmes
  personnes ou moins (sinon `needs-author`). De même, **élargir le partage d'un album** qui contient des médias d'autres
  auteurs est refusé (`needs-author`) : seul l'auteur d'un média décide de le montrer à plus de monde. « Groupe » compte
  toujours comme plus large que « certains » (il s'ouvre aux futurs participants) ; rendre l'album à l'auteur lui-même
  n'élargit rien. À l'inverse, on ne retire pas du partage l'auteur d'un média présent (`invalid`) : il perdrait ses photos.
- Billet ↔ planning : partager un billet partage aussi son événement ; modifier l'un (titre, date, fuseau, lieu, référence)
  met l'autre à jour, dans les deux sens.
- Chat : une pièce jointe (dépense, billet, liste, album, événement) doit appartenir au voyage ET être partagée avec le
  groupe (`sendAttachmentToChat`). Un message `pending`/`failed` n'est visible que de son auteur.
  Une étape y dit son jour et son heure, relus à chaque affichage (`stepWhen`, « Heure à préciser »). Un lieu d'Explorer part avec sa
  fiche (`sendPlaceToChat`, `sharedPlace.ts` : chaque champ vérifié ; jamais de site web, de numéro, de distance ni de position) et s'ouvre
  donc chez tous ; à défaut, d'après une envie que l'on voit (`useGangPlace`, `WishPlace.kind`).
  « Lu » = VU à l'écran (31/12, trois testeurs sur quatre rataient des messages) : `chatReader.ts`, sans React, testé. On s'ouvre sur le premier
  message pas encore vu ; plus haut, le bouton « 2 nouveaux » y mène et la pastille de l'onglet reste. Ce qu'un saut de l'app survole n'est
  pas lu ; au-delà de 50 en retard, les plus vieux comptent comme lus. Pas de `maintainVisibleContentPosition`.
  « En attente » (`useWaitingMessages`) : tant que le message n'a JAMAIS quitté ce téléphone (`OutboxEntry.fresh`) ; en toutes lettres
  seulement si l'envoi ne passe pas.
  Sécurité du chat (`src/services/moderation.ts`, exigée par Apple) : appui long sur le message d'un AUTRE →
  « Signaler » (voyage en ligne, compte connecté, en son nom : `canReportInTrip` ; fonction SQL `report_message`, copie
  dans `message_reports`, illisible depuis l'app, lue dans le tableau de bord Supabase ; sans réseau : `pendingReports`)
  et « Bloquer » (`session.blockedByUser`, sur le téléphone seulement : messages remplacés par `BlockedMessage`,
  toucher = débloquer ; citation masquée). Âge minimum 16 ans : case « J'ai 16 ans ou plus » avant l'e-mail de
  connexion (aucune date de naissance demandée).

- Retirer quelqu'un du voyage : le créateur seul (on peut toujours partir soi-même) ; `requireRemovalRight` dans
  `src/services/trips.ts`, règle `trip_members_delete` en SQL.
- Comptes : la devise d'un voyage ne change plus dès qu'une dépense existe, et un participant cité dans une dépense
  COMMUNE ne peut pas être retiré, une personne prévue non plus (`tripHasExpenses`, `membersWithExpenses` dans `src/services/trips.ts`). Une dépense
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
  même règle pour l'itinéraire et l'écran Hors ligne. Seul le propriétaire d'une étape pose, bouge ou retire
  son point (`updatePlanEvent` vérifie `canManage`), même si elle est partagée avec le groupe. À l'écran, un point se dit avec des mots (« Placé sur
  la carte », « Pas encore placé »), jamais avec ses coordonnées ; seule la feuille « Y aller » les montre, en petit.
- **Ce que chacun dit d'une étape partagée** (30/12, notre conseil, appliqué sans réponse du propriétaire : modifiable ; règles `src/domain/stepVoices.ts`, services `stepVoices.ts`) :
  « J'y vais / Je n'y vais pas » pour SOI (`answerPlanEvent` ; passe avant la liste de l'auteur, compté partout par `attendeesOf`), et un autre
  jour ou une autre heure pour toute personne qui VOIT l'étape (`movePlanEvent`, fiche et agenda ; la durée ne change pas). Jamais une étape
  privée, l'horaire d'un billet ni « chez soi ». Titre, partage et suppression restent à l'auteur. On n'écrit jamais dans l'étape d'un autre :
  cela part dans SA carte scellée (voir securite-synchro), le dernier changement gagne, qu'il vienne de l'auteur ou non (`withVoices`), et le téléphone
  de l'auteur le reprend dans l'étape (`adoptMoves`). La fiche dit qui a décalé, et quand (`StepTimeChange`). Voyage en ligne d'avant le
  chiffrement : rien ne peut le porter, ces choix y sont cachés (`carriesVoices`).

- Numéros de téléphone (`User.phone`) : visibles seulement des personnes qui partagent un voyage avec leur titulaire ;
  on ne modifie que le sien ou celui d'un voyageur simulé (`setUserPhone`).
- Hors ligne, carnet PDF et Souvenirs ne comptent et ne montrent que ce que l'identité affichée voit ; le « Carnet du
  groupe » ne contient que ce qui est partagé avec TOUT le groupe (il liste aussi les numéros des voyageurs). L'écran Hors ligne promet que tout marche sans réseau SAUF la liste `NETWORK_NEEDS`
  (`src/features/offline/offlineText.ts`) : toute nouvelle action qui a besoin d'Internet s'y ajoute.
- « Qui y va ? » (`attendeeMode`… sur `PlanEvent`, `src/domain/subgroups.ts`) : distinct de la visibilité. Sans choix
  explicite, rien n'est enregistré et tous ceux qui voient l'événement y vont (billet ajouté au planning, Découvrir,
  « Où manger ensuite ? ») ; seul le formulaire du planning envoie un choix, et la réponse de chacun passe avant. On n'y inscrit JAMAIS quelqu'un qui ne voit
  pas l'événement (`invalid`, sauf `widenShare: true` annoncé à l'écran) ; les rappels ne sonnent que chez ceux qui y vont.
- Une étape NOUVELLE (30/12) : le partage vient de la question « Juste moi / Tout le gang » (`SaveFor`), et « Qui y va ? » suit (`newStepFor`) ;
  des personnes nommées dans « Qui y va ? » valent réponse. Modifier une étape ne pose jamais la question : son partage a sa pastille, sur la fiche.
- Sous-groupes : visibles SEULEMENT de leur créateur et de leurs membres (`canSeeSubgroup`, `useSubgroups`,
  `subgroupsVisibleTo` ; règle `subgroups_select` en SQL). Un événement qui vise un sous-groupe garde une copie de ses
  membres (`attendeeIds`) : qui voit l'événement sans voir le sous-groupe voit les prénoms, jamais le nom. Si le
  créateur part, le sous-groupe passe au créateur du voyage s'il en est membre, sinon au premier membre restant,
  sinon il est supprimé (`handOverSubgroupsAfterRemoval`).

- Mobilité du voyage (`Trip.mobility`, « propre véhicule ») : seul le créateur du voyage la change (`setTripMobility`).

- Rappels : seuls les événements visibles par l'identité affichée sont programmés (`src/services/reminderSync.ts`,
  relancé par `useBackgroundTasks` au démarrage, au retour dans l'app et au changement d'identité). Texte DISCRET d'office (2/01/2027) : le titre
  dit quoi faire (« Embarquement »), jamais le lieu, l'heure ni le vol, qui se liraient téléphone verrouillé. `session.reminderDetails`
  (Réglages › Sécurité › « Détails dans les rappels ») les remet.
