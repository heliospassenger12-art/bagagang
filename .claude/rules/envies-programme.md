---
paths:
  - "src/features/wishes/**"
  - "src/features/planning/**"
  - "src/features/program/**"
  - "src/features/checklists/**"
  - "src/features/common/*genda*"
  - "src/features/discover/*udget*"
  - "src/features/discover/useWishShare*"
  - "src/services/tripBudgets.ts"
  - "src/domain/wishes.ts"
  - "src/domain/interests.ts"
  - "src/domain/programDraft.ts"
  - "src/domain/stayDays.ts"
  - "src/domain/freeSlot.ts"
  - "src/domain/visitHours.ts"
  - "src/domain/gangLegs.ts"
  - "src/features/weather/**"
  - "src/features/common/SaveFor*"
  - "src/features/common/PeopleShare.tsx"
  - "src/domain/rides.ts"
  - "src/services/rides.ts"
  - "src/features/rides/**"
  - "src/domain/dayAgenda.ts"
  - "src/domain/budget.ts"
  - "src/domain/packingPlan.ts"
  - "src/domain/checklist*"
  - "src/domain/aiHints.ts"
  - "src/domain/localEvents.ts"
  - "src/domain/eventPlace.ts"
  - "src/domain/sea.ts"
  - "src/domain/weather.ts"
  - "src/services/discover.ts"
  - "src/services/aiHelp.ts"
  - "src/services/localEvents.ts"
  - "src/services/weather.ts"
  - "src/services/program.ts"
  - "src/services/checklists.ts"
  - "supabase/functions/**"
---

# Envies, « Organiser », agenda, météo, budget du séjour, valises

- **Proposition de séjour, agenda** : un créneau proposé se déplace (appui long puis glisser : autre heure par pas de 15 min, à gauche/droite =
  veille/lendemain, ou lâché sur une date = ce jour aux mêmes heures ; `moveSpan`, `moves` dans `OrganizeScreen`). Téléphone tourné :
  plusieurs jours côte à côte. L'app est verrouillée en portrait au démarrage (`services/orientation.ts`), cet écran seul libère le paysage.

- **Programme pendant le voyage** (essai du 30/12) : il s'ouvre sur AUJOURD'HUI ; le train de ce matin y reste tant qu'il n'est pas arrivé, le
  logement de ce soir est sous aujourd'hui (« Jusqu'au … »), et les raccourcis (`ProgramShortcuts`) passent après les jours. Sans heure, une
  étape n'est passée que le soir de son jour (`eventEnd`) ; à l'agenda, elle est au-dessus de la grille. Décaler le début d'une étape garde sa durée.
- **« Juste moi » ou « Tout le gang »** (essai du 30/12, choix A) : à plusieurs (`useTogether` : le gang est là, ou attendu), le bouton qui ajoute
  devient cette question (`SaveFor` ; `ForWhomSheet` pour un ajout d'un seul toucher). Partout : lieu, étape, excursion, logement, import, liste, album,
  film, proposition. Les deux réponses ont le même poids : on ne pousse pas à partager. Seul, ou en modifiant : bouton simple. Billets, trajets et prix
  restent privés sans question. « Choisir des personnes » (`PeopleShare`) seulement dès trois participants.
- **La bonne heure** (essai du 30/12) : une heure PROPOSÉE est libre et plausible, la personne garde la main. `firstFreeSlot` (`freeSlot.ts`) : rien avant
  mon arrivée ni après mon départ, rien de déjà passé pendant le voyage, rien par-dessus une étape où je vais ; `visitStarts` (`visitHours.ts`) : dans les
  horaires d'OpenStreetMap s'ils sont sûrs, sinon l'heure du genre de lieu (12 h 30 ou 19 h 30 pour un restaurant, le soir pour un bar). MON temps =
  `useMyTime` (étapes, billets, « Mon trajet »). Deux choses à la même heure : une ligne le dit (`SameTimeLine`), sans empêcher. Dans la proposition, le
  premier jour commence à l'arrivée du dernier du gang (`gangLegs.ts`, seulement ce qu'il partage) ; une heure ou une fin inconnue ne s'invente pas.
  L'heure de là-bas (« Lisbonne (UTC+0) », `zoneSuffix`) s'écrit seulement quand elle diffère de celle du téléphone.
- **Le « + » du Programme propose « Activité »** (31/12, `NEW_STEP_TYPE`), jamais « Vol » : un restaurant ajouté sans regarder devenait un avion, avec le
  trajet vers l'aéroport, et comptait comme l'arrivée (les heures proposées ensuite sautaient au lendemain). Trajets et nuits : « Billets », « Logement ».
- **Journées par quartier** (28/12, demande de la personne) : `draftProgram` place d'abord les envies les plus demandées, puis `arrangeStay`
  (`src/domain/stayDays.ts`) déplace et échange les visites tant que le séjour y gagne : trajet de la journée du logement au logement (sinon
  centre de l'étape, `stayBases`), météo, journées trop pleines, deux visites du même genre, heure d'un café, d'un glacier, d'un marché.
  En road trip, une visite se fait le jour où l'on dort dans sa ville. Un repas choisi va là où il fait faire le moins de détour ; un lieu de
  restauration rapide est un repas, pas une visite.
- **La ville du jour** (30/12, road trip) : « Ajouter au programme » propose un jour où l'on est dans la ville du lieu, l'après-midi le jour où l'on y
  arrive (`daysNearPlace`, `firstFreeSlot`) ; il propose, la personne choisit. « Pour mercredi matin » et « Pour le déjeuner de mercredi » ouvrent la
  ville de mercredi (`slotTarget`, `PendingSlot.stop`). Dans la proposition, le jour porte sa ville et SA météo (`useDayWeather`).
- **Comment y aller** (28/12) : entre deux endroits de la proposition (liste et agenda) et du Programme (liste), `RideLine` dit « Métro 12 ou
  Bus 85 ou à pied 26 min », toucher donne où monter, la direction, où descendre (`src/features/rides`, calcul `src/domain/rides.ts` : direct ou
  un changement, trois lignes au plus, jamais une ligne qui fait marcher presque autant). JAMAIS d'horaire ni de durée en bus : on ne les connaît
  pas, seule la marche est estimée. Lignes : `public/stay/trajets/<centre>.json` et `src/data/ridePacks.ts`, GÉNÉRÉS par
  `node scripts/stay/trajets.mjs` ; ailleurs, une demande à OpenStreetMap (lieux arrondis à 100 m, logement à 1 km, rien si
  `catalogAutoOff`). Lignes non lues : on ne dit pas qu'il n'y en a pas, on montre la marche et on renvoie à Plans.

- **Qui voit mes envies** (essai du 30/12 : on aimait 8 lieux sans savoir si les autres les voyaient) : à plusieurs, le PREMIER cœur d'un voyage pose
  « Juste moi / Tout le gang », une seule fois (`useWishShare`, `session.dismissStep(tripId, 'wishes-for')`) ; ensuite chaque ajout dit qui le voit. Dans
  « Ça vous tente ? », la feuille seulement, rien d'écrit sur la page. Tout partage de goûts passe par ce hook : son message dit que le budget reste privé.
- **Dans vos goûts** : la raison d'un lieu vient de `reasonOf` (`discoverDisplay.ts`), partout la même : « Dans les goûts de Camille et vous » (des
  thèmes, pas un avis sur le lieu), « de tout le gang » seulement si tout le gang y est (`useGangSize`, personnes attendues comprises). Un lieu refusé
  dans « Ça vous tente ? » n'est plus dans MES goûts (`InterestProfile.passed`, lu de `session`, jamais envoyé). « Ça plaît à tout le monde » de même :
  sinon « En commun, pour l'instant » et le nombre de personnes (`GroupAgreement.tasters`). Le cœur compte ce que montre la liste (`wishCountOf`).
- Centres d'intérêt (`TripInterests`) : privés par défaut ; seuls les goûts PARTAGÉS comptent dans l'accord du groupe.
  Synchronisés (`tripInterests`, chacun n'écrit que SA ligne). Envies en vrac (`ideas`, `src/domain/wishes.ts`, écran
  `src/features/wishes/`) : même partage que les goûts ; « Moi aussi » COPIE l'envie, ou le lieu voulu par un autre (31/12), dans sa propre ligne (jamais
  d'écriture dans celle d'un autre). « Organiser » (`draftProgram`, `src/domain/programDraft.ts`) ne fait qu'un
  BROUILLON (arrivée comptée seulement le 1er jour du voyage, `tripStart` ; si les envies choisies ne
  sont pas partagées avec tous, la question « Juste moi / Tout le gang » le dit) : rien n'entre au planning sans « Ajouter au planning » (`addDraftToPlanning`). Deux vues au choix : AGENDA de 6 h à minuit, un jour à la fois (`DayAgenda` et `AgendaBoard` dans `features/common`, partagés avec l'onglet Programme ; `src/domain/dayAgenda.ts`, par défaut) ou Liste ; choix gardé sur le téléphone (`session.organizeView`). Accès : l'étape Programme du fil et l'onglet Programme (`ProgramShortcuts`), pas l'écran Envies. C'est la « Proposition de séjour » : elle s'ouvre même SANS envie (aussi depuis un programme vide) et montre des cases vides à toucher (`DraftDay.free`, `FreeRow` : matin, après-midi, soirée libres → Idées) ; un repas reste « libre » (pas forcément un resto). Le budget se donne dès la création, question 3 « Quel budget ? » (`BudgetStep`, `BudgetEditor`). Repas réservés « à choisir » :
  jamais de restaurant, d'événement ou de prix inventé. Météo (`src/services/weather.ts`, Open-Meteo) : prévisions à
  15 jours sinon l'an dernier aux mêmes dates, toujours étiquetées ; n'envoie que le point arrondi, le nom et les dates.
  `src/features/weather/` la montre à côté du jour dans le Programme, et sur la couverture pendant le voyage : prévisions seulement (`useForecast`).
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
- **Mon budget est à moi** (essai du 30/12 : partager ses envies montrait son budget sans le dire). Il vit dans la fiche privée
  (`UserProfile.tripBudgets`, champ SCELLÉ seulement, `keepTripBudget`) ; partager goûts ou envies ne le montre JAMAIS. Le montrer est un geste à part :
  « Montrer au gang » dans `BudgetEditor`, « Montrer le mien » dans `GroupBudgetCard` (`shareMyBudget`), qui en pose une COPIE dans `TripInterests.budget`
  et seulement si les envies sont partagées ; repasser ses envies en privé la retire. Toujours lire le sien par `myBudgetOf`, et ce que voit le gang
  par `budgetShared` : `row.budget` seul ne dit rien (une ligne privée d'avant le 31/12 peut encore le porter). Budget montré par une ancienne version,
  sans l'avoir choisi : repris une fois la synchro passée (`takeBackOldBudgets`), reconnu à ce qu'il manque dans la fiche.
- Budget du séjour (`src/domain/budget.ts`, `setMyBudget`, `src/features/discover/BudgetEditor.tsx`) :
  min et max PAR PERSONNE pour tout le séjour sur place, en devise du voyage, réglés par un curseur à deux poignées
  (`RangeSlider` de `@/ui`, crans de `budgetScale` dans la devise du voyage : de 10 en 10 € jusqu'à 1 000 €, de 50 en 50
  jusqu'à 5 000 €, de 100 en 100 jusqu'à 30 000 €, puis « sans limite » ; cran 0 = pas de minimum). Le curseur montre
  TOUTE l'échelle d'un coup, avec ses repères (une testeuse croyait qu'il s'arrêtait à 1 000 €). Sans budget enregistré, rien n'est fixé avant d'y toucher ; seuls les
  budgets MONTRÉS comptent pour le groupe (fourchette commune = plus haut des minimums, plus bas des maximums ; enveloppe = sommes). Il écarte des Activités et de « Où manger ensuite ? » les lieux plus chers que le
  niveau visé (« Tout voir » les remontre ; même règle pour tous les lieux, partenaires compris) et donne le niveau
  des repas dans « Organiser ». Logement : simple repère « ≈ X la nuit » (l'app ne liste pas de logements). Événements
  non filtrés (Ticketmaster ne donne pas de prix). Tous les repères sont des estimations BagaGang marquées « ≈ ».

- Valise sur mesure (`src/domain/packingPlan.ts`, `usePackingContext`, `createChecklist({ packing })`) : le modèle
  du type de voyage est proposé d'abord ; ses quantités suivent le nombre de jours (`per`/`max` des modèles, lessive au-delà
  d'une semaine), puis on ajoute saison et activités (goûts de la personne
  et étapes du planning qu'elle voit ET où elle va : rando, bivouac, concerts/festivals, visites…), sans doublon.
  COURTE (30/12 : 47 lignes pour Annecy en janvier, dont un anti-moustiques) : une ligne qui ne sert pas là-bas est retirée (`when` dans les modèles,
  `needlessFor` de `packingNeeds.ts`, vu de France : adaptateur, carte de santé, billets, crème solaire…), la saison REMPLACE une ligne au lieu d'en ajouter
  (`instead` : « Pull » → « Pull chaud »), et un goût hors saison ne compte pas (plage en hiver), une étape du programme si. Saison d'après le mois ET la
  latitude. Dans le doute, la ligne reste. Une ligne de plus dans un modèle = dire quand elle ne sert pas.
  Type « Rando » (`trek`) = randonnée + bivouac. « Matériel commun » (`audience: 'group'`, `perPeople`) : quantités
  selon le nombre de participants (tentes, réchauds…). To-do « Préparatifs » : démarches des activités et, dès
  8 personnes, celles d'un grand groupe. Les raisons sont affichées avant de créer la liste.

- **Sous le titre d'une étape**, le lieu ou le trajet, jamais ce que le titre dit déjà (`routeLabel`, `planModel.ts`, 31/12) : « Brasserie Le Stern »
  ne s'écrit pas deux fois, et « Le Stern, 1 rue du Dôme » laisse l'adresse seule.
- **Le site d'une étape** (31/12, `EventPlaceLinks`) : une étape ajoutée depuis un lieu montre ses liens. L'étape ne garde ni lien ni identifiant (rien de neuf en
  base) : le lieu est retrouvé au même NOM et au même POINT. Une étape écrite à la main ne montre rien. Ce que le gang envoie n'a jamais de site
  (il pourrait être inventé) : la fiche le reprend dans nos fichiers (`useFullPlace`).
- Un texte écrit en arabe ou en hébreu reste rangé à gauche (`Text` de `@/ui`).
- **Photos du Programme** (`placeOfEvent`, `src/domain/eventPlace.ts`) : une étape montre la photo d'un lieu du catalogue
  seulement si le NOM et le POINT concordent. Transports : la ville sur son illustration (`CityBanner`), sinon son nom seul.
- **Mobilité réduite** (31/12) : valise `packing-reduced` (papiers, matériel, traitements), proposée seulement si quelqu'un est coché dans « Qui vient ? ».
- **Proposition de séjour réaliste** (1/01/2027) : jamais à une heure où le lieu est fermé ; sans horaires connus, musée ou monument avant 16 h (`mayStartAt`). Gorges, grottes, parcs de
  plein air à la mauvaise saison : « à vérifier », jamais « fermé » (`oftenShutThen`). Sans aucune envie : les incontournables, deux par jour, jamais gardés comme envies.
