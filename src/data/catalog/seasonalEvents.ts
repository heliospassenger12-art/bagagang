/**
 * FICHIER GÉNÉRÉ par `docs/destinations/events.py` depuis `events.json` — ne pas l'éditer à la main.
 * Rendez-vous éphémères : 49 fêtes, festivals et marchés dans 27 villes. Texte : début de l'article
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
