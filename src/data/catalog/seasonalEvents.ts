/**
 * FICHIER GÉNÉRÉ par `docs/destinations/events.py` depuis `events.json` — ne pas l'éditer à la main.
 * Rendez-vous éphémères : 92 fêtes, festivals et marchés dans 38 villes. Texte : début de l'article
 * Wikipédia (fr), CC BY-SA 4.0. Période : relevée dans le même article, citation vérifiée mot pour mot.
 */
import type { SeasonalEvent } from '@/domain/seasonalEvents';

export const SEASONAL_EVENTS: readonly SeasonalEvent[] = [
 {
  "id": "amsterdam-fete-du-roi-koningsdag",
  "city": "amsterdam",
  "name": "Fête du Roi (Koningsdag)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "markets"
  ],
  "window": {
   "type": "dates",
   "from": "04-26",
   "until": "04-27"
  },
  "description": "La fête du Roi ou le jour du Roi (en néerlandais : Koningsdag), précédemment la fête de la Reine ou le jour de la Reine (Koninginnedag), est la fête nationale du royaume des Pays-Bas, marquant l'anniversaire du monarque.",
  "wikipedia": "Fête du Roi (Pays-Bas)"
 },
 {
  "id": "arezzo-giostra-del-saracino-juin",
  "city": "arezzo",
  "name": "Giostra del Saracino (juin)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "mid"
   },
   "until": {
    "month": 6,
    "part": "late"
   }
  },
  "description": "La Giostra del Saracino (Joute du Sarrasin), est une reconstitution historique médiévale majeure en Toscane. Elle se déroule à Arezzo l’avant-dernier samedi de juin et le premier dimanche de septembre. Elle oppose les quatre quartiers de la ville : Porta Santo Spirito, Porta S.",
  "wikipedia": "Giostra del Saracino"
 },
 {
  "id": "arezzo-giostra-del-saracino-septembre",
  "city": "arezzo",
  "name": "Giostra del Saracino (septembre)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "nth",
   "month": 9,
   "nth": 1,
   "weekday": 0,
   "from": 0,
   "until": 0
  },
  "description": "La Giostra del Saracino (Joute du Sarrasin), est une reconstitution historique médiévale majeure en Toscane. Elle se déroule à Arezzo l’avant-dernier samedi de juin et le premier dimanche de septembre. Elle oppose les quatre quartiers de la ville : Porta Santo Spirito, Porta S.",
  "wikipedia": "Giostra del Saracino"
 },
 {
  "id": "athens-festival-d-athenes-epidaure",
  "city": "athens",
  "name": "Festival d'Athènes-Épidaure",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 9,
    "part": "early"
   }
  },
  "description": "Le festival d'Athènes-Épidaure, en grec moderne : Φεστιβάλ Αθηνών-Επιδαύρου, nom officiel festival grec est une évolution du festival d'Athènes, qui a débuté en 1955, à la suite des actions du ministre de la présidence de l'époque, Geórgios Rállis (gouvernement d'Aléxandros Papágos).",
  "wikipedia": "Festival d'Athènes-Épidaure"
 },
 {
  "id": "barcelona-la-merce",
  "city": "barcelona",
  "name": "La Mercè",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "late"
   }
  },
  "description": "Tous les 24 septembre, Barcelone fête la Mercè.",
  "wikipedia": "La Mercè"
 },
 {
  "id": "barcelona-sant-jordi",
  "city": "barcelona",
  "name": "Sant Jordi",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "shopping"
  ],
  "window": {
   "type": "dates",
   "from": "04-23",
   "until": "04-23"
  },
  "description": "La Diada de Sant Jordi (en catalan, Fête de Saint-Georges en français, Día de San Jorge en espagnol, Día de Sant Chorche en aragonais) est une fête qui se déroule le 23 avril, jour de la saint Georges, patron de la Catalogne et de l'Aragon.",
  "wikipedia": "Sant Jordi"
 },
 {
  "id": "barcelona-sonar",
  "city": "barcelona",
  "name": "Sónar",
  "kind": "festival",
  "themes": [
   "nightlife",
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 6
   }
  },
  "description": "Sónar est un festival de musique électronique, organisé annuellement à Barcelone, en Espagne. Il promeut les arts numériques, l'art du mix et la musique électronique.",
  "wikipedia": "Sónar"
 },
 {
  "id": "berlin-berlinale",
  "city": "berlin",
  "name": "Berlinale",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2
   },
   "until": {
    "month": 2
   }
  },
  "description": "La Berlinale est un festival de cinéma compétitif, créé en 1951. Il se tient chaque année début février, à Berlin. Un important marché de films, des rétrospectives et des sections parallèles complètent la manifestation, portée par la compétition internationale de longs métrages.",
  "wikipedia": "Berlinale"
 },
 {
  "id": "berlin-carnaval-des-cultures",
  "city": "berlin",
  "name": "Carnaval des cultures",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": 48,
   "until": 50
  },
  "description": "Le carnaval des cultures (Karneval der Kulturen) est un carnaval multiethnique fêté tous les ans depuis 1994 pendant le week-end de la pentecôte à Berlin-Kreuzberg en Allemagne.",
  "wikipedia": "Carnaval des cultures"
 },
 {
  "id": "berlin-marathon-de-berlin",
  "city": "berlin",
  "name": "Marathon de Berlin",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "late"
   }
  },
  "description": "Le marathon de Berlin est une course pédestre de 42,195 kilomètres empruntant chaque année depuis 1974 les rues de Berlin.",
  "wikipedia": "Marathon de Berlin",
  "join": true
 },
 {
  "id": "bilbao-aste-nagusia",
  "city": "bilbao",
  "name": "Aste Nagusia",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "mid"
   },
   "until": {
    "month": 8,
    "part": "late"
   }
  },
  "description": "L'Aste Nagusia (ou Semana Grande en espagnol) est la principale fête organisée chaque année pendant neuf jours à partir du samedi suivant le 15 août, jour de la fête de l'Assomption de Notre-Dame, à Bilbao, en Espagne.",
  "wikipedia": "Aste Nagusia"
 },
 {
  "id": "bordeaux-fete-de-la-musique",
  "city": "bordeaux",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "bruges-procession-du-saint-sang",
  "city": "bruges",
  "name": "Procession du Saint-Sang",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "easter",
   "from": 39,
   "until": 39
  },
  "description": "La procession du Saint-Sang est une grande procession religieuse, datant du Moyen Âge, qui a lieu chaque année le jour de l'Ascension à Bruges, en Belgique.",
  "wikipedia": "Procession du Saint-Sang"
 },
 {
  "id": "brussels-ommegang",
  "city": "brussels",
  "name": "Ommegang",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "early"
   },
   "until": {
    "month": 7,
    "part": "early"
   }
  },
  "description": "L'Ommegang de Bruxelles est un cortège folklorique bruxellois qui a lieu actuellement deux fois, les premiers mercredi et vendredi du mois de juillet, sur la Grand-Place de Bruxelles.",
  "wikipedia": "Ommegang de Bruxelles"
 },
 {
  "id": "brussels-plaisirs-d-hiver",
  "city": "brussels",
  "name": "Plaisirs d'hiver",
  "kind": "season",
  "themes": [
   "markets",
   "family",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11,
    "part": "late"
   },
   "until": {
    "month": 1,
    "part": "early"
   }
  },
  "description": "Les Plaisirs d'Hiver (en néerlandais : Winterpret ; en anglais : Winter Wonders) sont un événement bruxellois alliant un marché de Noël, des activités foraines et une patinoire temporaire.",
  "wikipedia": "Plaisirs d'hiver"
 },
 {
  "id": "brussels-plantation-du-meyboom",
  "city": "brussels",
  "name": "Plantation du Meyboom",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "08-09",
   "until": "08-09"
  },
  "description": "La plantation du Meyboom (ou Meiboom en néerlandais, arbre de joie) est la plus ancienne tradition bruxelloise, attestée depuis 1308.",
  "wikipedia": "Meyboom"
 },
 {
  "id": "brussels-tapis-de-fleurs",
  "city": "brussels",
  "name": "Tapis de fleurs",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "mid"
   },
   "until": {
    "month": 8,
    "part": "mid"
   }
  },
  "description": "Le Tapis de fleurs (en néerlandais : Bloementapijt) est un tapis de fleurs réalisé tous les deux ans sur la Grand'Place de Bruxelles. Il a lieu le weekend du 15 août des années paires. Le motif, qui change à chaque édition, prend la forme d'un tapis coloré qui vient décorer la place.",
  "wikipedia": "Tapis de fleurs (Bruxelles)",
  "years": "even"
 },
 {
  "id": "budapest-sziget-festival",
  "city": "budapest",
  "name": "Sziget Festival",
  "kind": "festival",
  "themes": [
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "early"
   },
   "until": {
    "month": 8,
    "part": "mid"
   }
  },
  "description": "Le Sziget Festival (en hongrois : Sziget Fesztivál) est un festival de musique hongrois, fondé en 1993 à Budapest. Il est l'héritier de l'Île des étudiants (Diáksziget) (1993-1996), de l'Île Pepsi (Pepsi Sziget) (1996-2001). Sziget signifie « île » en hongrois.",
  "wikipedia": "Sziget Festival"
 },
 {
  "id": "cologne-carnaval-de-cologne",
  "city": "cologne",
  "name": "Carnaval de Cologne",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -52,
   "until": -46
  },
  "description": "Le carnaval de Cologne est une fête de la ville de Cologne en Allemagne s'inscrivant dans le contexte du carnaval rhénan, considérée par ses participants comme la cinquième saison de l'année et comme la fête la plus importante après Noël.",
  "wikipedia": "Carnaval de Cologne"
 },
 {
  "id": "copenhagen-copenhagen-jazz-festival",
  "city": "copenhagen",
  "name": "Copenhagen Jazz Festival",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7
   },
   "until": {
    "month": 7
   }
  },
  "description": "Le Copenhagen Jazz Festival est un festival de jazz qui se déroule à Copenhague au Danemark chaque été, au mois de juillet, depuis 1979.",
  "wikipedia": "Copenhagen Jazz Festival"
 },
 {
  "id": "cordoba-fete-des-patios-de-cordoue",
  "city": "cordoba",
  "name": "Fête des patios de Cordoue",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5
   },
   "until": {
    "month": 5
   }
  },
  "description": "La fête des patios de Cordoue est un concours de cours intérieures célébré à Cordoue (Espagne) pendant la deuxième et troisième semaine du mois de mai. Les habitants ouvrent gratuitement leurs cours à la visite.",
  "wikipedia": "Fête des patios de Cordoue"
 },
 {
  "id": "dublin-bloomsday",
  "city": "dublin",
  "name": "Bloomsday",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "06-16",
   "until": "06-16"
  },
  "description": "Bloomsday, en irlandais Lá Bloom, est une fête irlandaise qui se tient chaque 16 juin (à Dublin notamment) et qui a pour objet de célébrer la vie de l'écrivain James Joyce.",
  "wikipedia": "Bloomsday"
 },
 {
  "id": "dublin-fete-de-la-saint-patrick",
  "city": "dublin",
  "name": "Fête de la Saint-Patrick",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "03-17",
   "until": "03-17"
  },
  "description": "La fête de la Saint Patrick (parfois appelée Saint-Patrice en français, Patrick étant l'équivalent anglais de Patrice) est une fête chrétienne qui célèbre saint Patrick, le patron de l’Irlande, chaque 17 mars. Cette fête est célébrée par les Irlandais du monde entier.",
  "wikipedia": "Fête de la Saint-Patrick"
 },
 {
  "id": "dusseldorf-carnaval-de-dusseldorf",
  "city": "dusseldorf",
  "name": "Carnaval de Düsseldorf",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -52,
   "until": -46
  },
  "description": "Le carnaval de Düsseldorf est une fête de la ville de Düsseldorf en Allemagne. Variante de la « cinquième saison », ce carnaval commence chaque année le 11 novembre avec le réveil symbolique du Hoppeditz (bouffon) et se termine le mercredi des Cendres avec son inhumation.",
  "wikipedia": "Carnaval de Düsseldorf"
 },
 {
  "id": "edinburgh-edinburgh-festival-fringe",
  "city": "edinburgh",
  "name": "Edinburgh Festival Fringe",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le Edinburgh Festival Fringe (EFF) ou simplement The Fringe, est un festival artistique inauguré en 1947 qui a lieu chaque année en août à Édimbourg (Écosse) pendant trois semaines.",
  "wikipedia": "Edinburgh Festival Fringe"
 },
 {
  "id": "edinburgh-festival-international-d-edimbourg",
  "city": "edinburgh",
  "name": "Festival international d'Édimbourg",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le festival international d'Édimbourg (Edinburgh International Festival ou EIF), est un festival artistique inauguré en 1947 qui a lieu chaque année en août à Édimbourg (Écosse) pendant trois semaines.",
  "wikipedia": "Festival international d'Édimbourg"
 },
 {
  "id": "edinburgh-hogmanay",
  "city": "edinburgh",
  "name": "Hogmanay",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "12-31",
   "until": "01-01"
  },
  "description": "Hogmanay est le mot écossais désignant le dernier jour de l'année et il est synonyme de célébration du Nouvel An dans la tradition écossaise. Sa date officielle est le 31 décembre.",
  "wikipedia": "Hogmanay"
 },
 {
  "id": "edinburgh-royal-edinburgh-military-tattoo",
  "city": "edinburgh",
  "name": "Royal Edinburgh Military Tattoo",
  "kind": "festival",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le Royal Edinburgh Military Tattoo, ou simplement Military Tattoo, est un festival international de fanfares militaires (« tattoo ») ayant lieu chaque année depuis 1950 au château d'Édimbourg, en Écosse. Il fait partie des festivals d'Édimbourg qui se déroulent en août.",
  "wikipedia": "Edinburgh Military Tattoo"
 },
 {
  "id": "florence-calcio-storico",
  "city": "florence",
  "name": "Calcio storico",
  "kind": "sport",
  "themes": [
   "sport",
   "localCulture",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 6
   }
  },
  "description": "Le calcio florentin (appelé calcio in costume, calcio in livrea ou calcio storico fiorentino en italien) est un sport collectif florentin de la Renaissance. Disparu au cours du XVIIIe siècle, il fut relancé à Florence dans les années 1930.",
  "wikipedia": "Calcio florentin"
 },
 {
  "id": "florence-scoppio-del-carro",
  "city": "florence",
  "name": "Scoppio del Carro",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": 0,
   "until": 0
  },
  "description": "Le Scoppio del Carro (explosion du char) est une manifestation folklorique de la ville de Florence, capitale de la Toscane, une tradition chrétienne datant de la première croisade, dont le but était de délivrer le Saint-Sépulcre des Infidèles.",
  "wikipedia": "Scoppio del Carro"
 },
 {
  "id": "london-carnaval-de-notting-hill",
  "city": "london",
  "name": "Carnaval de Notting Hill",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 8,
   "nth": -1,
   "weekday": 1,
   "from": -1,
   "until": 0
  },
  "description": "Le Carnaval de Notting Hill est un carnaval très populaire qui se déroule le week-end précédant le dernier lundi d'août, le dimanche et le lundi (férié au Royaume-Uni), dans le quartier de Notting Hill à Londres.",
  "wikipedia": "Carnaval de Notting Hill"
 },
 {
  "id": "london-the-proms",
  "city": "london",
  "name": "The Proms",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7
   },
   "until": {
    "month": 9
   }
  },
  "description": "Les Proms (The Proms), plus souvent appelées les BBC Proms, ou encore les Henry Wood Promenade Concerts (d'où leur nom), présentés et diffusés par la British Broadcasting Corporation (BBC) en Grande-Bretagne, se déroulent tous les ans durant huit semaines pendant la saison estivale…",
  "wikipedia": "The Proms"
 },
 {
  "id": "london-tournoi-de-wimbledon",
  "city": "london",
  "name": "Tournoi de Wimbledon",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 7,
    "part": "early"
   }
  },
  "description": "Le tournoi de Wimbledon ou The Championships, souvent abrégé par métonymie en Wimbledon, est un tournoi de tennis se déroulant annuellement dans le quartier éponyme du borough londonien de Merton dans la banlieue sud-ouest de Londres.",
  "wikipedia": "Tournoi de Wimbledon"
 },
 {
  "id": "london-trooping-the-colour",
  "city": "london",
  "name": "Trooping the Colour",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 6
   }
  },
  "description": "Trooping the Colour (« salut aux couleurs » en français, à l'origine « ralliement au drapeau ») est un rassemblement militaire datant de 1748 et visant à célébrer l'anniversaire officiel du souverain britannique.",
  "wikipedia": "Trooping the Colour"
 },
 {
  "id": "lucca-lucca-comics-games",
  "city": "lucca",
  "name": "Lucca Comics & Games",
  "kind": "festival",
  "themes": [
   "games",
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 10,
    "part": "late"
   },
   "until": {
    "month": 11,
    "part": "early"
   }
  },
  "description": "Le Festival de bande dessinée de Lucques (Lucca Comics & Games) est le plus grand festival de bande dessinée d'Europe et d'Italie et le deuxième du monde après le Comiket à Tokyo.",
  "wikipedia": "Lucca Comics and Games"
 },
 {
  "id": "lyon-festival-cinema-telerama",
  "city": "lyon",
  "name": "Festival Cinéma Télérama",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 1
   }
  },
  "description": "Le Festival Cinéma Télérama a été créé en 1998.",
  "wikipedia": "Festival Cinéma Télérama"
 },
 {
  "id": "lyon-festival-lumiere",
  "city": "lyon",
  "name": "Festival Lumière",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 10
   },
   "until": {
    "month": 10
   }
  },
  "description": "Le Festival Lumière, également appelé Grand Lyon Film Festival, est un festival de cinéma organisé par l'Institut Lumière et la métropole de Lyon (anciennement le Grand Lyon). Il a lieu chaque année au mois d'octobre, depuis l'année de sa création en 2009.",
  "wikipedia": "Festival Lumière"
 },
 {
  "id": "lyon-foire-de-lyon",
  "city": "lyon",
  "name": "Foire de Lyon",
  "kind": "market",
  "themes": [
   "shopping",
   "markets"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 3
   },
   "until": {
    "month": 3
   }
  },
  "description": "La foire de Lyon ou foire internationale de Lyon est une manifestation annuelle se déroulant traditionnellement au mois de mars. Aujourd'hui, elle est une exposition commerciale sur l'univers de la maison et du shopping.",
  "wikipedia": "Foire de Lyon"
 },
 {
  "id": "lyon-fete-de-la-musique",
  "city": "lyon",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "lyon-fete-des-lumieres",
  "city": "lyon",
  "name": "Fête des Lumières",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 12,
    "part": "early"
   },
   "until": {
    "month": 12,
    "part": "early"
   }
  },
  "description": "La Fête des Lumières est une manifestation populaire, devenue événement médiatique et touristique, lancée par la ville de Lyon (France) en 1999, et qui se tient chaque année pendant quatre jours autour du 8 décembre, date traditionnelle de l'événement.",
  "wikipedia": "Fête des Lumières (Lyon)"
 },
 {
  "id": "lyon-hallucinations-collectives",
  "city": "lyon",
  "name": "Hallucinations collectives",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "easter",
   "from": -6,
   "until": 1
  },
  "description": "Le festival Hallucinations collectives, dont la première édition date de 2008, est un festival de cinéma français créé par l'association lyonnaise ZoneBis. Il se déroule chaque année lors de la semaine du week-end de Pâques au Comœdia à Lyon.",
  "wikipedia": "Hallucinations collectives"
 },
 {
  "id": "lyon-journees-europeennes-du-patrimoine",
  "city": "lyon",
  "name": "Journées européennes du patrimoine",
  "kind": "celebration",
  "themes": [
   "monuments",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "mid"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Les Journées européennes du patrimoine (JEP) sont des manifestations nationales et internationales annuelles qui permettent au public la découverte de nombreux édifices et autres lieux qui ne sont souvent qu'exceptionnellement ouverts au public, ou de musées qui vont alors modifier leur offre…",
  "wikipedia": "Journées européennes du patrimoine"
 },
 {
  "id": "lyon-lyon-bd-festival",
  "city": "lyon",
  "name": "Lyon BD Festival",
  "kind": "festival",
  "themes": [
   "art",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 6
   }
  },
  "description": "Le Lyon BD Festival est un festival de bande dessinée créé à Lyon en 2006. Depuis 2008, le festival se tient chaque année durant deux jours en juin à l'Hôtel de Ville de Lyon.",
  "wikipedia": "Lyon BD festival"
 },
 {
  "id": "lyon-mois-des-fiertes",
  "city": "lyon",
  "name": "Mois des fiertés",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 6
   }
  },
  "description": "Le mois des fiertés ou mois des fiertés LGBTQIA+, en français québécois mois de la Fierté, est une célébration internationale qui a lieu en juin de chaque année afin de rappeler le combat pour les droits LGBT+.",
  "wikipedia": "Mois des fiertés"
 },
 {
  "id": "lyon-nuit-europeenne-des-musees",
  "city": "lyon",
  "name": "Nuit européenne des musées",
  "kind": "celebration",
  "themes": [
   "museums"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5,
    "part": "mid"
   },
   "until": {
    "month": 5,
    "part": "mid"
   }
  },
  "description": "La Nuit européenne des musées est l'ouverture exceptionnelle, simultanée et le plus souvent gratuite de musées européens durant une soirée afin d’inciter de nouveaux publics, notamment les familles, les jeunes et les plus défavorisés, à se rendre dans les musées.",
  "wikipedia": "Nuit européenne des musées"
 },
 {
  "id": "lyon-nuits-de-fourviere",
  "city": "lyon",
  "name": "Nuits de Fourvière",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 8
   }
  },
  "description": "Les Nuits de Fourvière sont un festival culturel pluridisciplinaire (théâtre, musique, danse, cinéma, cirque) se déroulant chaque été (en juin, juillet et août) depuis 1946 au Théâtre antique de Fourvière (de 2 600 à 4 500 places), dans le 5e arrondissement de Lyon…",
  "wikipedia": "Nuits de Fourvière"
 },
 {
  "id": "lyon-nuits-sonores",
  "city": "lyon",
  "name": "Nuits sonores",
  "kind": "festival",
  "themes": [
   "nightlife",
   "art"
  ],
  "window": {
   "type": "easter",
   "from": 39,
   "until": 42
  },
  "description": "Nuits sonores est un festival annuel de musique électronique et musiques indépendantes se déroulant sur cinq jours à Lyon en France. Il est organisé par l'association Arty Farty depuis 2003.",
  "wikipedia": "Nuits sonores"
 },
 {
  "id": "lyon-saintelyon",
  "city": "lyon",
  "name": "SaintéLyon",
  "kind": "sport",
  "themes": [
   "sport",
   "fitness"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 12,
    "part": "early"
   },
   "until": {
    "month": 12,
    "part": "early"
   }
  },
  "description": "La SaintéLyon est un « running raid nocturne » entre les villes de Saint-Étienne et de Lyon. C'est une course à pied très populaire, en individuel ou en relais par équipes de 2, 3 ou 4 personnes. Il est également possible de la faire en randonnée.",
  "wikipedia": "SaintéLyon",
  "join": true
 },
 {
  "id": "lyon-soldes-d-hiver",
  "city": "lyon",
  "name": "Soldes d'hiver",
  "kind": "season",
  "themes": [
   "shopping"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 1
   }
  },
  "description": "Les soldes sont une pratique commerciale consistant à vendre avec une réduction de prix des produits invendus et proposés à la vente depuis plus d'un mois, notamment dans le cas de vêtements.",
  "wikipedia": "Soldes"
 },
 {
  "id": "lyon-vogue-des-marrons-croix-rousse",
  "city": "lyon",
  "name": "Vogue des marrons (Croix-Rousse)",
  "kind": "celebration",
  "themes": [
   "funParks",
   "family",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 10
   },
   "until": {
    "month": 11
   }
  },
  "description": "Une vogue est l'appellation utilisée dans l'aire francoprovençale (correspondant en France à la majeure partie de la région Rhône-Alpes), dans le Velay et en Suisse dans le canton de Genève pour désigner les fêtes votives (ou fêtes patronales) annuelles de chaque commune.",
  "wikipedia": "Vogue (fête)"
 },
 {
  "id": "madrid-fete-de-san-isidro",
  "city": "madrid",
  "name": "Fête de San Isidro",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "05-11",
   "until": "05-15"
  },
  "description": "La feria de San Isidro est une fête célébrée dans plusieurs régions de l'Espagne, en l'honneur de Saint Isidore. La plus grande d'entre elles a lieu à Madrid du 11 au 15 mai, notamment dans le quartier de Carabanchel.",
  "wikipedia": "Fête de San Isidro (Madrid)"
 },
 {
  "id": "marseille-fete-de-la-musique",
  "city": "marseille",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "munich-oktoberfest",
  "city": "munich",
  "name": "Oktoberfest",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "mid"
   },
   "until": {
    "month": 10,
    "part": "early"
   }
  },
  "description": "L'Oktoberfest (« fête d'octobre » en allemand, souvent désignée par les Munichois par die Wiesen, en référence au site sur lequel elle a lieu, la Theresienwiese (cf. ci-après)) est une fête populaire connue dans les pays francophones sous le nom de fête de la bière…",
  "wikipedia": "Oktoberfest"
 },
 {
  "id": "nice-carnaval-de-nice",
  "city": "nice",
  "name": "Carnaval de Nice",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2
   },
   "until": {
    "month": 2
   }
  },
  "description": "Le carnaval de Nice est le plus grand carnaval de France et l'un des plus célèbres du monde. Il se déroule chaque hiver à Nice, au mois de février pendant deux semaines incluant trois week-ends, et attire plusieurs centaines de milliers de participants.",
  "wikipedia": "Carnaval de Nice"
 },
 {
  "id": "nice-fete-de-la-musique",
  "city": "nice",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "palermo-fete-de-sainte-rosalie",
  "city": "palermo",
  "name": "Fête de Sainte-Rosalie",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "07-10",
   "until": "07-15"
  },
  "description": "La fête de Sainte-Rosalie (en italien : Festino di Santa Rosalia ; en sicilien : Fistinu di Santa Rusulia) est une fête religieuse annuelle célébrée à Palerme chaque année du 10 au 15 juillet depuis 1624.",
  "wikipedia": "Fête de Sainte-Rosalie"
 },
 {
  "id": "paris-defile-du-14-juillet",
  "city": "paris",
  "name": "Défilé du 14 Juillet",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "07-14",
   "until": "07-14"
  },
  "description": "Le défilé militaire du 14 Juillet est une parade militaire organisée chaque année depuis 1880 à Paris à l'occasion de la fête nationale française. Le gouverneur militaire de Paris est responsable de l'organisation générale du défilé.",
  "wikipedia": "Défilé militaire du 14 Juillet"
 },
 {
  "id": "paris-foire-du-trone",
  "city": "paris",
  "name": "Foire du Trône",
  "kind": "celebration",
  "themes": [
   "funParks",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4
   },
   "until": {
    "month": 5
   }
  },
  "description": "La foire du Trône est une fête foraine française et parisienne, dans le 12e arrondissement, autrefois également appelée « foire aux Pains d’épices » avant son déplacement sur la pelouse de Reuilly dans le bois de Vincennes. Son organisateur est la mairie de Paris.",
  "wikipedia": "Foire du Trône"
 },
 {
  "id": "paris-fete-de-la-musique",
  "city": "paris",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "paris-nuit-blanche",
  "city": "paris",
  "name": "Nuit blanche",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "early"
   },
   "until": {
    "month": 6,
    "part": "early"
   }
  },
  "description": "Nuit blanche est une manifestation artistique annuelle qui se tient pendant toute une nuit.",
  "wikipedia": "Nuit blanche (manifestation culturelle)"
 },
 {
  "id": "paris-paris-plages",
  "city": "paris",
  "name": "Paris Plages",
  "kind": "season",
  "themes": [
   "family",
   "beaches"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "mid"
   },
   "until": {
    "month": 9,
    "part": "early"
   }
  },
  "description": "Paris Plages est une opération estivale menée par la mairie de Paris depuis 2002.",
  "wikipedia": "Paris Plages"
 },
 {
  "id": "paris-roland-garros",
  "city": "paris",
  "name": "Roland-Garros",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5,
    "part": "late"
   },
   "until": {
    "month": 6,
    "part": "early"
   }
  },
  "description": "Les Internationaux de France, ou tournoi de Roland-Garros, ou plus simplement Roland-Garros par métonymie, est un tournoi de tennis annuel sur terre battue, créé en 1891 sous le nom de Championnat de France de tennis, dans sa forme actuelle depuis 1925 et qui se tient depuis 1928 à Paris…",
  "wikipedia": "Internationaux de France de tennis"
 },
 {
  "id": "pisa-gioco-del-ponte",
  "city": "pisa",
  "name": "Gioco del Ponte",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "nth",
   "month": 6,
   "nth": -1,
   "weekday": 6,
   "from": 0,
   "until": 0
  },
  "description": "Le Gioco del Ponte (« jeu du pont ») est une fête traditionnelle qui a lieu à Pise (Italie), sur le Ponte di Mezzo, le dernier samedi de juin.",
  "wikipedia": "Gioco del Ponte"
 },
 {
  "id": "prague-printemps-de-prague",
  "city": "prague",
  "name": "Printemps de Prague",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5,
    "part": "mid"
   },
   "until": {
    "month": 5,
    "part": "mid"
   }
  },
  "description": "Le festival international de musique du Printemps de Prague (Pražské jaro) et le Concours international de musique du Printemps de Prague ont lieu tous les ans au printemps, à partir du 12 mai (anniversaire de la mort de Bedřich Smetana).",
  "wikipedia": "Festival et concours du Printemps de Prague"
 },
 {
  "id": "rotterdam-north-sea-jazz-festival",
  "city": "rotterdam",
  "name": "North Sea Jazz Festival",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "nth",
   "month": 7,
   "nth": 2,
   "weekday": 6,
   "from": -1,
   "until": 1
  },
  "description": "Le North Sea Jazz Festival (« Festival de jazz de la mer du Nord » en français) est un festival de musique annuel qui a lieu le deuxième weekend de juillet à Rotterdam.",
  "wikipedia": "North Sea Jazz Festival"
 },
 {
  "id": "san-sebastian-festival-international-du-film-de-saint-sebastien",
  "city": "san-sebastian",
  "name": "Festival international du film de Saint-Sébastien",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9
   },
   "until": {
    "month": 9
   }
  },
  "description": "Le Festival international du film de Saint-Sébastien (en espagnol Festival Internacional de Cine de San Sebastián ; en basque Donostiako Nazioarteko Zinemaldia), aussi connu sous le nom de Zinemaldia, est un festival de cinéma qui se tient chaque année, au mois de septembre…",
  "wikipedia": "Festival international du film de Saint-Sébastien"
 },
 {
  "id": "san-sebastian-tamborrada",
  "city": "san-sebastian",
  "name": "Tamborrada",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "01-20",
   "until": "01-20"
  },
  "description": "La tamborrada de Saint-Sébastien, ou danborrada (basque), est une manifestation festive organisée annuellement le 20 janvier lors de la Saint-Sébastien à Saint-Sébastien, en Espagne.",
  "wikipedia": "Tamborrada de Saint-Sébastien"
 },
 {
  "id": "seville-semaine-sainte",
  "city": "seville",
  "name": "Semaine sainte",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "easter",
   "from": -7,
   "until": 0
  },
  "description": "La Semaine sainte (Semana santa) de Séville, en Andalousie est la célébration religieuse la plus importante de la ville, et l'une des plus célèbres d'Espagne.",
  "wikipedia": "Semaine sainte à Séville"
 },
 {
  "id": "siena-palio-de-sienne-16-aout",
  "city": "siena",
  "name": "Palio de Sienne (16 août)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "08-16",
   "until": "08-16"
  },
  "description": "Le Palio de Sienne (en italien : Palio delle Contrade) est le plus connu des Palii (pluriel de Palio) italiens.",
  "wikipedia": "Palio de Sienne"
 },
 {
  "id": "siena-palio-de-sienne-2-juillet",
  "city": "siena",
  "name": "Palio de Sienne (2 juillet)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "07-02",
   "until": "07-02"
  },
  "description": "Le Palio de Sienne (en italien : Palio delle Contrade) est le plus connu des Palii (pluriel de Palio) italiens.",
  "wikipedia": "Palio de Sienne"
 },
 {
  "id": "strasbourg-festival-augenblick",
  "city": "strasbourg",
  "name": "Festival Augenblick",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11
   },
   "until": {
    "month": 11
   }
  },
  "description": "Le Festival Augenblick est un festival de cinéma français basé à Strasbourg, qui se déroule chaque année depuis 2005 dans la région Grand Est et présente des films en langue allemande.",
  "wikipedia": "Festival Augenblick"
 },
 {
  "id": "strasbourg-festival-cinema-telerama",
  "city": "strasbourg",
  "name": "Festival Cinéma Télérama",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 1
   }
  },
  "description": "Le Festival Cinéma Télérama a été créé en 1998.",
  "wikipedia": "Festival Cinéma Télérama"
 },
 {
  "id": "strasbourg-festival-jazzdor",
  "city": "strasbourg",
  "name": "Festival Jazzdor",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11
   },
   "until": {
    "month": 11
   }
  },
  "description": "Jazzdor est une scène de musiques actuelles jazz. Elle est labellisée en janvier 2013 par le Ministère de la Culture. Dirigée jusqu'en septembre 2025 par Philippe Ochem, elle est aujourd'hui dirigée par Vincent Bessières.",
  "wikipedia": "Jazzdor"
 },
 {
  "id": "strasbourg-festival-musica",
  "city": "strasbourg",
  "name": "Festival Musica",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "late"
   },
   "until": {
    "month": 12,
    "part": "mid"
   }
  },
  "description": "Musica (Festival international des musiques d'aujourd'hui) est un festival de musique contemporaine et de musique expérimentale organisé chaque automne depuis 1982 à Strasbourg, Bas-Rhin, à l'initiative de Maurice Fleuret et Jack Lang.",
  "wikipedia": "Festival Musica"
 },
 {
  "id": "strasbourg-festival-europeen-du-film-fantastique",
  "city": "strasbourg",
  "name": "Festival européen du film fantastique",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9
   },
   "until": {
    "month": 9
   }
  },
  "description": "Le Festival européen du film fantastique de Strasbourg (FEFFS), dont la première édition date de 2008, est un événement annuel consacré au cinéma fantastique créé par l'association les Films du Spectre. Il se déroule chaque année au mois de septembre à Strasbourg dans plusieurs cinémas de la ville.",
  "wikipedia": "Festival européen du film fantastique de Strasbourg"
 },
 {
  "id": "strasbourg-foire-saint-jean",
  "city": "strasbourg",
  "name": "Foire Saint-Jean",
  "kind": "celebration",
  "themes": [
   "funParks",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 7,
    "part": "mid"
   }
  },
  "description": "La foire Saint-Jean est une fête foraine qui se déroule chaque année à Strasbourg depuis le XVe siècle et qui débute toujours le samedi de la Saint-Jean, entre la fin juin et la mi-juillet.",
  "wikipedia": "Foire Saint-Jean"
 },
 {
  "id": "strasbourg-foire-europeenne",
  "city": "strasbourg",
  "name": "Foire européenne",
  "kind": "market",
  "themes": [
   "shopping",
   "markets"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9
   },
   "until": {
    "month": 9
   }
  },
  "description": "La Foire européenne est une manifestation commerciale qui se tient chaque année en septembre au Parc des expositions de Strasbourg en France et qui offre aux visiteurs une grande variété de produits de consommation, ainsi que des animations tout au long de la journée.",
  "wikipedia": "Foire européenne"
 },
 {
  "id": "strasbourg-fete-de-la-musique",
  "city": "strasbourg",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "strasbourg-internationaux-de-strasbourg",
  "city": "strasbourg",
  "name": "Internationaux de Strasbourg",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5
   },
   "until": {
    "month": 5
   }
  },
  "description": "Les Internationaux de Strasbourg (Bas-Rhin, France) sont un tournoi de tennis féminin du circuit professionnel WTA, faisant partie des tournois WTA 500 depuis l'édition 2024, et précédemment des tournois WTA 250.",
  "wikipedia": "Tournoi de tennis de Strasbourg"
 },
 {
  "id": "strasbourg-journees-europeennes-du-patrimoine",
  "city": "strasbourg",
  "name": "Journées européennes du patrimoine",
  "kind": "celebration",
  "themes": [
   "monuments",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "mid"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Les Journées européennes du patrimoine (JEP) sont des manifestations nationales et internationales annuelles qui permettent au public la découverte de nombreux édifices et autres lieux qui ne sont souvent qu'exceptionnellement ouverts au public, ou de musées qui vont alors modifier leur offre…",
  "wikipedia": "Journées européennes du patrimoine"
 },
 {
  "id": "strasbourg-marche-de-noel-christkindelsmarik",
  "city": "strasbourg",
  "name": "Marché de Noël (Christkindelsmärik)",
  "kind": "market",
  "themes": [
   "markets",
   "localCulture",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11,
    "part": "late"
   },
   "until": {
    "month": 12,
    "part": "late"
   }
  },
  "description": "Le Christkindelsmärik, ou « marché de l’enfant Jésus », est le nom donné en dialecte alsacien au traditionnel marché de Noël qui se tient depuis 1570 à Strasbourg, en Alsace, et a été longtemps le seul en France. Il débute le premier samedi de l’Avent pour s’achever le 24 décembre au soir.",
  "wikipedia": "Christkindelsmärik"
 },
 {
  "id": "strasbourg-nuit-europeenne-des-musees",
  "city": "strasbourg",
  "name": "Nuit européenne des musées",
  "kind": "celebration",
  "themes": [
   "museums"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5,
    "part": "mid"
   },
   "until": {
    "month": 5,
    "part": "mid"
   }
  },
  "description": "La Nuit européenne des musées est l'ouverture exceptionnelle, simultanée et le plus souvent gratuite de musées européens durant une soirée afin d’inciter de nouveaux publics, notamment les familles, les jeunes et les plus défavorisés, à se rendre dans les musées.",
  "wikipedia": "Nuit européenne des musées"
 },
 {
  "id": "strasbourg-soldes-d-hiver",
  "city": "strasbourg",
  "name": "Soldes d'hiver",
  "kind": "season",
  "themes": [
   "shopping"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 1
   }
  },
  "description": "Les soldes sont une pratique commerciale consistant à vendre avec une réduction de prix des produits invendus et proposés à la vente depuis plus d'un mois, notamment dans le cas de vêtements.",
  "wikipedia": "Soldes"
 },
 {
  "id": "strasbourg-strasbourg-mon-amour",
  "city": "strasbourg",
  "name": "Strasbourg mon amour",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2
   },
   "until": {
    "month": 2
   }
  },
  "description": "Strasbourg mon amour est un événement qui se déroule à Strasbourg chaque année depuis 2013. Pour fêter la Saint-Valentin et mettre l'amour à l'honneur, des événements sont organisés dans toute la ville durant une dizaine de jours au mois de février.",
  "wikipedia": "Strasbourg mon amour"
 },
 {
  "id": "toulouse-fete-de-la-musique",
  "city": "toulouse",
  "name": "Fête de la musique",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-21",
   "until": "06-21"
  },
  "description": "La Fête de la musique a lieu à travers le monde le 21 juin (date qui coïncide le plus souvent avec le solstice d'été dans l'hémisphère nord et le jour le plus long), principalement le soir et la nuit jusqu'au lendemain matin.",
  "wikipedia": "Fête de la musique"
 },
 {
  "id": "valencia-fallas",
  "city": "valencia",
  "name": "Fallas",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "03-15",
   "until": "03-19"
  },
  "description": "Les fallas (en castillan et couramment en français ; en valencien falles) sont une fête populaire célébrée dans les rues et places de Valence (Espagne) et une centaine de villes de la Communauté valencienne, dont l'apogée se situe entre le 15 et le 19 mars, jour de la saint Joseph…",
  "wikipedia": "Fallas"
 },
 {
  "id": "venice-carnaval-de-venise",
  "city": "venice",
  "name": "Carnaval de Venise",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -56,
   "until": -47
  },
  "description": "Le carnaval de Venise est une fête traditionnelle italienne remontant au Moyen Âge. Il commence dix jours avant le mercredi des Cendres et se poursuit jusqu'au mardi gras. Connu pour ses costumes et ses masques, il attire des foules considérables.",
  "wikipedia": "Carnaval de Venise"
 },
 {
  "id": "venice-fete-du-redempteur",
  "city": "venice",
  "name": "Fête du Rédempteur",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 7,
   "nth": 3,
   "weekday": 0,
   "from": -1,
   "until": 0
  },
  "description": "La Fête du Rédempteur (en italien, Festa del Redentore) est une fête tenue chaque année à Venise, en Italie, les troisièmes samedi et dimanche du mois de juillet, pour commémorer la fin de la grande épidémie de peste de 1575-1576.",
  "wikipedia": "Fête du Rédempteur"
 },
 {
  "id": "verona-festival-de-verone",
  "city": "verona",
  "name": "Festival de Vérone",
  "kind": "festival",
  "themes": [
   "art",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le Festival de Vérone est un festival d'opéra qui a lieu chaque été dans l'amphithéâtre romain de Vérone, en Italie. Quatre opéras sont, en général, représentés chaque année, parfois accompagnés de concerts de musique symphonique ou de ballets.",
  "wikipedia": "Festival de Vérone"
 },
 {
  "id": "vienna-bal-de-l-opera-de-vienne",
  "city": "vienna",
  "name": "Bal de l'opéra de Vienne",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "easter",
   "from": -52,
   "until": -52
  },
  "description": "Le bal de l'opéra de Vienne est l'évènement le plus important de la saison des bals de Vienne chaque année, avec le bal du Philharmonique. Il a toujours lieu à l'opéra d'État de Vienne, généralement le dernier jeudi avant le mercredi des Cendres.",
  "wikipedia": "Bal de l'opéra de Vienne"
 },
 {
  "id": "vienna-donauinselfest",
  "city": "vienna",
  "name": "Donauinselfest",
  "kind": "festival",
  "themes": [
   "nightlife",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 6,
    "part": "late"
   }
  },
  "description": "Le Donauinselfest est un festival en plein air organisé annuellement par le SPÖ sur l'île du Danube, à Vienne, en Autriche, depuis 1984 vers la fin juin (jusqu'en 1990 : fin mai) pendant un week-end.",
  "wikipedia": "Donauinselfest"
 },
 {
  "id": "vienna-marche-de-noel-de-vienne",
  "city": "vienna",
  "name": "Marché de Noël de Vienne",
  "kind": "market",
  "themes": [
   "markets",
   "localCulture",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11,
    "part": "late"
   },
   "until": {
    "month": 12,
    "part": "late"
   }
  },
  "description": "Le marché de Noël de Vienne (Christkindlmärkt Vienna en allemand, ou marché de l'Avent, ou marché de l’Enfant Jésus) est un marché de Noël chrétien traditionnel de 1294, de la Saint-Nicolas (fête) et de Noël, à Vienne en Autriche.",
  "wikipedia": "Marché de Noël de Vienne"
 }
];
