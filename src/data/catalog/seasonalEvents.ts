/**
 * FICHIER GÉNÉRÉ par `docs/destinations/events.py` depuis `events.json` — ne pas l'éditer à la main.
 * Rendez-vous éphémères : 241 fêtes, festivals et marchés dans 153 villes. Texte : début de l'article
 * Wikipédia (fr), CC BY-SA 4.0. Période : relevée dans le même article, citation vérifiée mot pour mot.
 */
import type { SeasonalEvent } from '@/domain/seasonalEvents';

export const SEASONAL_EVENTS: readonly SeasonalEvent[] = [
 {
  "id": "accra-homowo",
  "city": "accra",
  "name": "Homowo",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "localFood",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8
   },
   "until": {
    "month": 9
   }
  },
  "description": "Homowo est un festival célébré par le peuple Ga au Ghana. Le festival est célébré chaque année en Ga-Mashie (la principale circonscription Ga) entre août et septembre dans le souvenir de la famine qui s'est produite pendant l’histoire précoloniale.",
  "wikipedia": "Homowo",
  "at": [
   5.558,
   -0.2011
  ]
 },
 {
  "id": "addis-abeba-mesqel-fete-de-la-vraie-croix",
  "city": "addis-abeba",
  "name": "Mesqel (fête de la Vraie Croix)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "09-27",
   "until": "09-27"
  },
  "description": "Mesqel (ge'ez: መሰቀል, français: Fête de la Vraie Croix) est une fête célébrée le 27 septembre par l'Église éthiopienne orthodoxe et par l'Église érythréenne orthodoxe. Célébrée depuis plus de 1600 ans en Éthiopie, elle commémore la découverte de la Vraie Croix par l'Impératrice Hélène.",
  "wikipedia": "Mesqel",
  "at": [
   9.03,
   38.74
  ]
 },
 {
  "id": "adelaide-adelaide-fringe",
  "city": "adelaide",
  "name": "Adelaide Fringe",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "mid"
   },
   "until": {
    "month": 3,
    "part": "mid"
   }
  },
  "description": "L'Adelaide Fringe (initialement Adelaide Fringe Festival), créé en 1960, est le deuxième plus grand festival artistique du monde (après l'Edinburgh Festival Fringe), qui se tient chaque année entre la mi-février et la mi-mars en partie dans la capitale sud-australienne Adélaïde.",
  "wikipedia": "Adelaide Fringe",
  "at": [
   -34.9275,
   138.6
  ]
 },
 {
  "id": "adelaide-festival-d-adelaide",
  "city": "adelaide",
  "name": "Festival d'Adélaïde",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Le Festival des arts d'Adélaïde, également connu sous le nom de Festival d'Adélaïde, est un festival artistique qui se déroule chaque année en mars dans la capitale de l'Australie-Méridionale, Adélaïde.",
  "wikipedia": "Festival d'Adélaïde",
  "at": [
   -34.9275,
   138.6
  ]
 },
 {
  "id": "aguascalientes-feria-de-san-marcos",
  "city": "aguascalientes",
  "name": "Feria de San Marcos",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4,
    "part": "mid"
   },
   "until": {
    "month": 5,
    "part": "early"
   }
  },
  "description": "La Feria nationale de San Marcos est une fête nationale mexicaine qui a lieu à Aguascalientes, État de Mexique chaque année à partir de la mi-avril. Elle dure généralement trois semaines. C'est la plus ancienne et la plus importante feria du Mexique. Elle est née en 1604.",
  "wikipedia": "Feria nationale de San Marcos",
  "at": [
   21.8808,
   -102.2961
  ]
 },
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
  "id": "anchorage-depart-de-l-iditarod",
  "city": "anchorage",
  "name": "Départ de l'Iditarod",
  "kind": "sport",
  "themes": [
   "sport",
   "nature"
  ],
  "window": {
   "type": "nth",
   "month": 3,
   "nth": 1,
   "weekday": 6,
   "from": 0,
   "until": 0
  },
  "description": "L'Iditarod Trail Sled Dog Race, souvent raccourci en Iditarod, est une course annuelle de traîneaux à chiens de 1 757 km en Alaska, entre Anchorage et Nome principalement à travers la taïga. Elle commence le premier samedi du mois de mars et dure généralement entre 8 et 15 jours.",
  "wikipedia": "Iditarod Trail Sled Dog Race",
  "at": [
   61.2167,
   -149.8936
  ]
 },
 {
  "id": "antalya-festival-du-film-d-antalya",
  "city": "antalya",
  "name": "Festival du film d'Antalya",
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
    "month": 10
   }
  },
  "description": "Le Festival du film d'Antalya est un festival de cinéma se déroulant à Antalya en Turquie. Il existe depuis 1964 et se déroule en septembre ou octobre. Les prix décernés sont les « Oranges d'or » (« Altın Portakal » en turc).",
  "wikipedia": "Festival international du film d'Antalya",
  "at": [
   36.9,
   30.6833
  ]
 },
 {
  "id": "aparecida-fete-de-notre-dame-d-aparecida",
  "city": "aparecida",
  "name": "Fête de Notre-Dame d'Aparecida",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "10-12",
   "until": "10-12"
  },
  "description": "Son sanctuaire se situe à Aparecida, dans l'État de São Paulo, et sa fête est célébrée tous les ans le 12 octobre.",
  "wikipedia": "Notre-Dame d'Aparecida",
  "at": [
   -22.8515,
   -45.2341
  ]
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
  "id": "austin-south-by-southwest-sxsw",
  "city": "austin",
  "name": "South by Southwest (SXSW)",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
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
  "description": "South by Southwest (abrégé SXSW) est un ensemble de festivals de musique (SXSW Music), de cinéma (SXSW Film) et de médias interactifs (SXSW Interactive) se tenant chaque année depuis 1987 au mois de mars à Austin (Texas, États-Unis), principalement au Austin Convention Center.",
  "wikipedia": "South by Southwest",
  "at": [
   30.3,
   -97.7333
  ]
 },
 {
  "id": "bakou-festival-de-jazz-de-bakou",
  "city": "bakou",
  "name": "Festival de jazz de Bakou",
  "kind": "festival",
  "themes": [
   "nightlife",
   "art"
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
  "description": "Le festival de jazz international de Bakou (en azéri : Bakı Beynəlxalq Caz Festivalı) - est organisé à Bakou dès l’an 2002. Le festival a lieu à Bakou, chaque année au mois d’octobre.",
  "wikipedia": "Festival de jazz de Bakou",
  "at": [
   40.3953,
   49.8822
  ]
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
  "id": "barranquilla-carnaval-de-barranquilla",
  "city": "barranquilla",
  "name": "Carnaval de Barranquilla",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -50,
   "until": -47
  },
  "description": "Le Carnaval de Barranquilla est la fête folklorique et culturelle la plus importante de Barranquilla et de Colombie. Cette tradition remonte au XIXe siècle. Ce carnaval est le troisième au niveau mondial après ceux de Rio de Janeiro et Venise.",
  "wikipedia": "Carnaval de Barranquilla",
  "at": [
   10.9833,
   -74.8019
  ]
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
  "id": "boryeong-fete-de-la-boue-de-boryeong",
  "city": "boryeong",
  "name": "Fête de la boue de Boryeong",
  "kind": "festival",
  "themes": [
   "beaches",
   "family",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 7,
    "part": "late"
   }
  },
  "description": "La Fête de la boue de Boryeong (en hangeul : 보령머드축제), en Corée du Sud, est un festival annuel se tenant chaque été, à la fin du mois de juillet.",
  "wikipedia": "Fête de la boue de Boryeong",
  "at": [
   36.3336,
   126.6128
  ]
 },
 {
  "id": "bourail-foire-de-bourail",
  "city": "bourail",
  "name": "Foire de Bourail",
  "kind": "market",
  "themes": [
   "localFood",
   "family",
   "localCulture"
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
  "description": "La Foire de Bourail est une manifestation agricole et culturelle organisée à Bourail, en Nouvelle-Calédonie. Créée en 1977, elle se tient au mois d’août et constitue l’un des événements les plus populaires du territoire.",
  "wikipedia": "Foire de Bourail",
  "at": [
   -21.568,
   165.4975
  ]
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
  "id": "buenos-aires-bafici",
  "city": "buenos-aires",
  "name": "BAFICI",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4
   },
   "until": {
    "month": 4
   }
  },
  "description": "Le Festival international du cinéma indépendant de Buenos Aires (Buenos Aires Festival Internacional de Cine Independiente, abrégé en BAFICI), est une manifestation culturelle consacrée au cinéma indépendant qui se déroule chaque année au mois d'avril à Buenos Aires, en Argentine, depuis 1999.",
  "wikipedia": "Festival international du cinéma indépendant de Buenos Aires",
  "at": [
   -34.5997,
   -58.3819
  ]
 },
 {
  "id": "buenos-aires-fete-du-25-mai",
  "city": "buenos-aires",
  "name": "Fête du 25 Mai",
  "kind": "celebration",
  "themes": [
   "history",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "05-25",
   "until": "05-25"
  },
  "description": "Le 25 mai, date de la constitution du premier gouvernement patriote, est commémoré chaque année comme un événement patriotique en Argentine, avec le statut de fête nationale, reconnu par la loi 21.329.",
  "wikipedia": "Révolution de Mai",
  "at": [
   -34.5997,
   -58.3819
  ]
 },
 {
  "id": "calgary-stampede-de-calgary",
  "city": "calgary",
  "name": "Stampede de Calgary",
  "kind": "festival",
  "themes": [
   "localCulture",
   "family",
   "sport"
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
  "description": "Le Stampede de Calgary, aussi appelé rodéo de Calgary se vante d'être « le plus grand spectacle extérieur du monde » (The Greatest Outdoor show on Earth).",
  "wikipedia": "Stampede de Calgary",
  "at": [
   51.0475,
   -114.0625
  ]
 },
 {
  "id": "cali-feria-de-cali",
  "city": "cali",
  "name": "Feria de Cali",
  "kind": "festival",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "12-25",
   "until": "12-30"
  },
  "description": "La Feria de Cali, est une fête célébrée depuis 1957 dans la ville de Cali, en Colombie. Elle est considérée par les habitants comme « un des meilleurs festivals musicaux du continent américain ». Elle se déroule annuellement entre le 25 et le 30 décembre.",
  "wikipedia": "Feria de Cali",
  "at": [
   3.44,
   -76.5197
  ]
 },
 {
  "id": "caraquet-festival-acadien-de-caraquet",
  "city": "caraquet",
  "name": "Festival acadien de Caraquet",
  "kind": "festival",
  "themes": [
   "localCulture",
   "art"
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
  "description": "Le Festival acadien de Caraquet a lieu en août depuis 1962 au Nouveau-Brunswick. Il est classé parmi les 100 événements majeurs en Amérique du Nord par le palmarès de l’American Bus Association durant plusieurs années de suite.",
  "wikipedia": "Festival acadien de Caraquet",
  "at": [
   47.7853,
   -64.9592
  ]
 },
 {
  "id": "carthage-festival-international-de-carthage",
  "city": "carthage",
  "name": "Festival international de Carthage",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife",
   "history"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le Festival international de Carthage (arabe : مهرجان قرطاج الدولي) est un festival annuel de musique, théâtre et danse, ayant lieu aux mois de juillet et août, depuis 1964, dans la ville côtière de Carthage (Tunisie).",
  "wikipedia": "Festival international de Carthage",
  "at": [
   36.858,
   10.3309
  ]
 },
 {
  "id": "carthagene-des-indes-festival-du-film-de-carthagene",
  "city": "carthagene-des-indes",
  "name": "Festival du film de Carthagène",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "late"
   },
   "until": {
    "month": 3,
    "part": "early"
   }
  },
  "description": "Le festival international du film de Carthagène (ou FICCI, pour le nom officiel en espagnol : Festival Internacional de Cine de Cartagena de Indias) est un festival de cinéma international fondé en 1960 et basé à Carthagène des Indes en Colombie.",
  "wikipedia": "Festival international du film de Carthagène",
  "at": [
   10.4236,
   -75.5253
  ]
 },
 {
  "id": "casablanca-jazzablanca",
  "city": "casablanca",
  "name": "Jazzablanca",
  "kind": "festival",
  "themes": [
   "nightlife",
   "art"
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
  "description": "Jazzablanca est un festival international de jazz organisé annuellement à Casablanca, au Maroc, depuis 2006.",
  "wikipedia": "Jazzablanca",
  "at": [
   33.5785,
   -7.6066
  ]
 },
 {
  "id": "cayenne-carnaval-de-guyane",
  "city": "cayenne",
  "name": "Carnaval de Guyane",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 3
   }
  },
  "description": "Le carnaval de Guyane est l'un des évènements majeurs de la Guyane. Il se déroule entre l'Épiphanie le premier dimanche de janvier, et le mercredi des Cendres en février ou en mars.",
  "wikipedia": "Carnaval de Guyane",
  "at": [
   4.9386,
   -52.335
  ]
 },
 {
  "id": "cebu-sinulog",
  "city": "cebu",
  "name": "Sinulog",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo",
   "nightlife"
  ],
  "window": {
   "type": "nth",
   "month": 1,
   "nth": 3,
   "weekday": 0,
   "from": 0,
   "until": 0
  },
  "description": "Le Sinulog est un festival organisé chaque année principalement sur l’île de Cebu aux Philippines en l’honneur du Santo Niño de Cebú (l’Enfant Jésus). C’est aussi une danse rituelle, deux pas en avant puis un pas en arrière, au son des percussions.",
  "wikipedia": "Sinulog",
  "at": [
   10.32,
   123.9
  ]
 },
 {
  "id": "cheyenne-cheyenne-frontier-days",
  "city": "cheyenne",
  "name": "Cheyenne Frontier Days",
  "kind": "festival",
  "themes": [
   "localCulture",
   "sport",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 7,
    "part": "late"
   }
  },
  "description": "Les Cheyenne Frontier Days sont un rodéo organisé, chaque année depuis 1897, à Cheyenne dans le Wyoming (États-Unis). Il prétend être l'un des plus grands rodéos en plein air et de la célébration de l'Ouest dans le monde.",
  "wikipedia": "Cheyenne Frontier Days",
  "at": [
   41.1456,
   -104.8019
  ]
 },
 {
  "id": "chiang-mai-loi-krathong",
  "city": "chiang-mai",
  "name": "Loi Krathong",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo",
   "water"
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
  "description": "Loi Krathong (ou Loy Krathong, en thaï : ลอยกระทง ; RTGS : Loi Krathong) est une fête célébrée chaque année dans toute la Thaïlande. Elle a lieu lors de la pleine lune du 12e mois du calendrier thaï lunaire traditionnel ; dans le calendrier occidental, ceci se produit généralement en novembre.",
  "wikipedia": "Loi Krathong",
  "at": [
   18.783,
   98.983
  ]
 },
 {
  "id": "chiang-mai-songkran",
  "city": "chiang-mai",
  "name": "Songkran",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "water",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "04-13",
   "until": "04-15"
  },
  "description": "Songkran (thaï สงกรานต์) est le nom thaïlandais de la fête du nouvel an bouddhique. Le mot est dérivé d'un terme sanskrit signifiant « mouvement (du soleil dans le zodiaque) ».",
  "wikipedia": "Songkran",
  "at": [
   18.783,
   98.983
  ]
 },
 {
  "id": "chicago-lollapalooza",
  "city": "chicago",
  "name": "Lollapalooza",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 8,
    "part": "early"
   }
  },
  "description": "Lollapalooza est un festival de musique annuel de quatre jours qui se tient au Grant Park de Chicago. Les genres musicaux joués incluent, sans s'y limiter, le rock alternatif, le heavy metal, le punk rock, le hip-hop et la musique électronique. Il accueille environ 400 000 participants chaque année.",
  "wikipedia": "Lollapalooza",
  "at": [
   41.8819,
   -87.6278
  ]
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
  "id": "copacabana-fete-de-la-vierge-de-la-candelaria",
  "city": "copacabana",
  "name": "Fête de la Vierge de la Candelaria",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "02-02",
   "until": "02-02"
  },
  "description": "La fête de la Vierge de la Candelaria est célébrée le 2 février.",
  "wikipedia": "Notre-Dame de Copacabana",
  "at": [
   -16.1656,
   -69.0856
  ]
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
  "id": "cuzco-inti-raymi",
  "city": "cuzco",
  "name": "Inti Raymi",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "06-24",
   "until": "06-24"
  },
  "description": "Inti Raymi, la fête du soleil (en langue Quechua : Inti–Soleil et Raymi–fête ou cérémonie), est à l’origine, une cérémonie religieuse Inca en l’honneur du solstice d'hiver dans les pays andins de l’hémisphère Sud.",
  "wikipedia": "Inti Raymi",
  "at": [
   -13.5169,
   -71.9786
  ]
 },
 {
  "id": "cuzco-pelerinage-de-quyllurit-i",
  "city": "cuzco",
  "name": "Pèlerinage de Quyllurit'i",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nature"
  ],
  "window": {
   "type": "easter",
   "from": 58,
   "until": 58
  },
  "description": "Le Quyllurit’i, qui peut être traduit par « festival des neiges », est un pèlerinage au sanctuaire du «Seigneur de Quyllurit’i» qui regroupe chaque année environ 90 000 personnes de la région de Cuzco, cinquante-huit jours après la célébration du dimanche de Pâques.",
  "wikipedia": "Quyllurit'i",
  "at": [
   -13.5169,
   -71.9786
  ]
 },
 {
  "id": "desert-de-black-rock-burning-man",
  "city": "desert-de-black-rock",
  "name": "Burning Man",
  "kind": "festival",
  "themes": [
   "art",
   "photo",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "early"
   }
  },
  "description": "Burning Man (ou le Burning Man), aussi abrégé BM, est un grand rassemblement, qui se tient chaque année dans le désert de Black Rock au Nevada (États-Unis) pendant neuf jours. Il a lieu la dernière semaine d'août, le premier lundi de septembre étant férié aux États-Unis (fête du travail).",
  "wikipedia": "Burning Man",
  "at": [
   40.8831,
   -119.0639
  ]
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
  "id": "el-jem-festival-de-musique-symphonique-d-el-jem",
  "city": "el-jem",
  "name": "Festival de musique symphonique d'El Jem",
  "kind": "festival",
  "themes": [
   "art",
   "history",
   "monuments"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Le Festival international de musique symphonique d'El Jem (arabe : المهرجان الدولي للموسيقى السمفونية بالجم) est un festival de musique symphonique qui se tient chaque été dans la ville tunisienne d'El Jem depuis 1986.",
  "wikipedia": "Festival international de musique symphonique d'El Jem",
  "at": [
   35.3,
   10.71
  ]
 },
 {
  "id": "essaouira-festival-gnaoua-d-essaouira",
  "city": "essaouira",
  "name": "Festival Gnaoua d'Essaouira",
  "kind": "festival",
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
  "description": "Le Festival Gnaoua et Musiques du Monde est un festival de musique marocain créé en 1998 afin de mettre en valeur la culture des Gnaoua.",
  "wikipedia": "Festival Gnaoua et Musiques du monde",
  "at": [
   31.5131,
   -9.7698
  ]
 },
 {
  "id": "fes-festival-de-fes-des-musiques-sacrees-du-monde",
  "city": "fes",
  "name": "Festival de Fès des musiques sacrées du monde",
  "kind": "festival",
  "themes": [
   "localCulture",
   "art",
   "history"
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
  "description": "Le Festival de Fès des musiques sacrées du monde a lieu chaque année au début de juin dans la ville de Fès, au Maroc.",
  "wikipedia": "Festival de Fès des musiques sacrées du monde",
  "at": [
   34.05,
   -4.983
  ]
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
  "id": "fort-de-france-carnaval-de-martinique",
  "city": "fort-de-france",
  "name": "Carnaval de Martinique",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -50,
   "until": -46
  },
  "description": "Le carnaval de Martinique se déroule du samedi au mercredi de la semaine des jours gras précédant le carême ; notamment le dimanche gras (présentation des reines du carnaval), le lundi gras (défilé des mariages burlesques costumés en travestis)…",
  "wikipedia": "Carnaval de Martinique",
  "at": [
   14.6135,
   -61.0644
  ]
 },
 {
  "id": "fort-de-france-tour-des-yoles-rondes",
  "city": "fort-de-france",
  "name": "Tour des yoles rondes",
  "kind": "sport",
  "themes": [
   "water",
   "localCulture",
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 8,
    "part": "early"
   }
  },
  "description": "Le tour de la Martinique des yoles rondes est une course de yoles rondes de plusieurs jours autour de la Martinique. Il a lieu tous les ans entre la fin du mois de juillet et le début du mois d'août.",
  "wikipedia": "Tour de la Martinique des yoles rondes",
  "at": [
   14.6135,
   -61.0644
  ]
 },
 {
  "id": "fukuoka-hakata-gion-yamakasa",
  "city": "fukuoka",
  "name": "Hakata Gion Yamakasa",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "07-01",
   "until": "07-15"
  },
  "description": "Le Hakata Gion yamakasa (博多祇園山笠) est un festival japonais célébré du 1er au 15 juillet dans l'arrondissement de Hakata, Fukuoka.",
  "wikipedia": "Hakata Gion yamakasa",
  "at": [
   33.59,
   130.4017
  ]
 },
 {
  "id": "goa-festival-international-du-cinema-indien",
  "city": "goa",
  "name": "Festival international du cinéma indien",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11,
    "part": "late"
   },
   "until": {
    "month": 12,
    "part": "early"
   }
  },
  "description": "Le Festival international du cinéma indien (anglais : International Film Festival of India ou IFFI ; marathi : भारतीय आंतरराष्ट्रीय चित्रपट महोत्सव) est un festival de cinéma situé à Goa (en Inde). Il se déroule chaque année fin novembre-début décembre.",
  "wikipedia": "Festival international du cinéma indien",
  "at": [
   15.4019,
   74.0433
  ]
 },
 {
  "id": "goroka-goroka-show",
  "city": "goroka",
  "name": "Goroka Show",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "09-16",
   "until": "09-16"
  },
  "description": "Le Goroka Show (rassemblement tribal et événement culturel) a lieu chaque année à l'occasion de la fête de l'Indépendance du pays (le 16 septembre).",
  "wikipedia": "Goroka",
  "at": [
   -6.0833,
   145.3833
  ]
 },
 {
  "id": "gramado-festival-du-film-de-gramado",
  "city": "gramado",
  "name": "Festival du film de Gramado",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Le Festival du cinéma brésilien et latino-américain de Gramado (Festival de Gramado en portugais) est un festival de cinéma latino-américain du Brésil.",
  "wikipedia": "Festival du film de Gramado",
  "at": [
   -29.3789,
   -50.8739
  ]
 },
 {
  "id": "grand-bassin-maha-shivaratri-a-grand-bassin",
  "city": "grand-bassin",
  "name": "Maha Shivaratri à Grand Bassin",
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
    "month": 3
   }
  },
  "description": "Elle a lieu une fois par an, vers février-mars dans le calendrier grégorien, durant le mois de Magha ou Phalguna en Inde. Maha Shivaratri à l'Île Maurice consiste principalement à jeûner et à marcher en procession vers le lac sacré de Grand Bassin.",
  "wikipedia": "Mahashivaratri",
  "at": [
   -20.4181,
   57.4919
  ]
 },
 {
  "id": "grand-bourg-terre-de-blues-marie-galante",
  "city": "grand-bourg",
  "name": "Terre de blues (Marie-Galante)",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "easter",
   "from": 48,
   "until": 50
  },
  "description": "Le festival de Marie-Galante, Terre de blues est un festival de musique français créé en 2000 à Marie-Galante, en Guadeloupe nommé à l'origine Créole Blues. En 2013 il accueillait 13 000 festivaliers.",
  "wikipedia": "Terre de blues",
  "at": [
   15.8833,
   -61.3167
  ]
 },
 {
  "id": "hanga-roa-festival-tapati",
  "city": "hanga-roa",
  "name": "Festival Tapati",
  "kind": "festival",
  "themes": [
   "localCulture",
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "early"
   },
   "until": {
    "month": 2,
    "part": "early"
   }
  },
  "description": "Le festival tapati (semaine de l'Ile de Pâques en rapa nui) est un festival culturel se tenant depuis 1975 chaque année durant les dix premiers jours de février sur l'Ile de Pâques. Le but de ce festival est de conserver la culture et les traditions rapa nui.",
  "wikipedia": "Festival tapati",
  "at": [
   -27.1492,
   -109.4323
  ]
 },
 {
  "id": "hong-kong-nouvel-an-chinois",
  "city": "hong-kong",
  "name": "Nouvel An chinois",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1,
    "part": "late"
   },
   "until": {
    "month": 2,
    "part": "late"
   }
  },
  "description": "Le calendrier chinois étant un calendrier luni-solaire, la date du Nouvel An chinois dans le calendrier grégorien varie d'une année sur l'autre : celle-ci tombe toujours entre le 21 janvier et le 21 février du calendrier grégorien, ce qui correspond à la deuxième nouvelle lune depuis le solstice d'hiver quand le soleil se trouve dans le signe du Verseau.",
  "wikipedia": "Nouvel An chinois",
  "at": [
   22.2783,
   114.1586
  ]
 },
 {
  "id": "indianapolis-500-miles-d-indianapolis",
  "city": "indianapolis",
  "name": "500 miles d'Indianapolis",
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
    "month": 5,
    "part": "late"
   }
  },
  "description": "Les 500 miles d'Indianapolis — aussi appelés Indianapolis 500 ou Indy 500 — sont une compétition automobile américaine disputée chaque année depuis 1911 sur l'Indianapolis Motor Speedway à Speedway (une petite enclave entièrement entourée par la ville d'Indianapolis), dans l'État de l'Indiana…",
  "wikipedia": "500 miles d'Indianapolis",
  "at": [
   39.7686,
   -86.1581
  ]
 },
 {
  "id": "indio-festival-de-coachella",
  "city": "indio",
  "name": "Festival de Coachella",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4,
    "part": "mid"
   },
   "until": {
    "month": 4,
    "part": "late"
   }
  },
  "description": "Le Coachella Valley Music and Arts Festival (en français : « Festival de musique et d'arts de la vallée de Coachella », plus communément appelé « Festival de Coachella » ou « Coachella »), est une manifestation lancée par le groupe de musique Pearl Jam et organisée, depuis 1999…",
  "wikipedia": "Coachella Festival",
  "at": [
   33.72,
   -116.2319
  ]
 },
 {
  "id": "istanbul-festival-des-tulipes-d-istanbul",
  "city": "istanbul",
  "name": "Festival des tulipes d'Istanbul",
  "kind": "festival",
  "themes": [
   "nature",
   "photo",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4
   },
   "until": {
    "month": 4
   }
  },
  "description": "Le Festival des tulipes d'Istanbul, la capitale de la Turquie, a lieu chaque année en avril.",
  "wikipedia": "Festival des tulipes",
  "at": [
   41.0122,
   28.976
  ]
 },
 {
  "id": "jacmel-carnaval-de-jacmel",
  "city": "jacmel",
  "name": "Carnaval de Jacmel",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "art",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -56,
   "until": -56
  },
  "description": "Le carnaval de Jacmel est l'une des festivités populaires d'Haïti.",
  "wikipedia": "Carnaval de Jacmel",
  "at": [
   18.2342,
   -72.5347
  ]
 },
 {
  "id": "joliette-festival-de-lanaudiere",
  "city": "joliette",
  "name": "Festival de Lanaudière",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7
   },
   "until": {
    "month": 8
   }
  },
  "description": "Le Festival de Lanaudière est le plus luxueux et célèbre festival de musique classique au Canada. Il se déroule annuellement au Québec, dans la région de Lanaudière, à une cinquantaine de kilomètres au nord de Montréal.",
  "wikipedia": "Festival de Lanaudière",
  "at": [
   46.0167,
   -73.45
  ]
 },
 {
  "id": "kyoto-aoi-matsuri",
  "city": "kyoto",
  "name": "Aoi matsuri",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "05-15",
   "until": "05-15"
  },
  "description": "Aoi matsuri (葵祭り) est un des trois importants festivals ayant lieu à Kyōto, au Japon. Il se déroule chaque année le 15 mai.",
  "wikipedia": "Aoi matsuri",
  "at": [
   35.017,
   135.767
  ]
 },
 {
  "id": "kyoto-gion-matsuri",
  "city": "kyoto",
  "name": "Gion matsuri",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "07-17",
   "until": "07-24"
  },
  "description": "Gion matsuri (祇園祭), est une fête qui se déroule à Kyōto, au Japon. Cette fête fut instaurée en 869 comme un rite pour lutter contre la peste et autres catastrophes naturelles qui ravageaient la région. Elle est l'un des trois grands festivals du Japon avec Tenjin matsuri et Kanda matsuri.",
  "wikipedia": "Gion matsuri",
  "at": [
   35.017,
   135.767
  ]
 },
 {
  "id": "kyoto-gozan-no-okuribi",
  "city": "kyoto",
  "name": "Gozan no Okuribi",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo",
   "viewpoints"
  ],
  "window": {
   "type": "dates",
   "from": "08-16",
   "until": "08-16"
  },
  "description": "Le Gozan no Okuribi (五山送り火, Gozan no Okuribi), aussi appelé Daimonji no Okuribi (大文字の送り火, Daimonji no Okuribi), est un feu de joie organisé chaque année le 16 août sur le Nyoigatake et quatre autres montagnes environnantes situées dans l'arrondissement de Sakyō à Kyoto, au Japon.",
  "wikipedia": "Gozan no Okuribi",
  "at": [
   35.017,
   135.767
  ]
 },
 {
  "id": "kyoto-jidai-matsuri",
  "city": "kyoto",
  "name": "Jidai matsuri",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "10-22",
   "until": "10-22"
  },
  "description": "Jidai matsuri (時代祭, festival des Âges) est un des trois plus importants festivals traditionnels de Kyōto, l’ancienne capitale impériale du Japon. Il a lieu tous les 22 octobre.",
  "wikipedia": "Jidai matsuri",
  "at": [
   35.017,
   135.767
  ]
 },
 {
  "id": "la-havane-festival-du-nouveau-cinema-latino-americain",
  "city": "la-havane",
  "name": "Festival du nouveau cinéma latino-américain",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 12
   },
   "until": {
    "month": 12
   }
  },
  "description": "Le Festival international du nouveau cinéma latino-américain de La Havane (Festival Internacional del Nuevo Cine Latinoamericano de La Habana) est, depuis sa création en 1979, l'un des plus importants festivals de cinéma latino-américain. Il a lieu en décembre.",
  "wikipedia": "Festival international du nouveau cinéma latino-américain de La Havane",
  "at": [
   23.1388,
   -82.3573
  ]
 },
 {
  "id": "la-nouvelle-orleans-mardi-gras-de-la-nouvelle-orleans",
  "city": "la-nouvelle-orleans",
  "name": "Mardi gras de La Nouvelle-Orléans",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 3
   }
  },
  "description": "Le carnaval de La Nouvelle-Orléans, aussi connu sous le nom de Mardi gras de la Nouvelle-Orléans, est un carnaval qui a lieu chaque année à La Nouvelle-Orléans, en Louisiane. Le carnaval se déroule avant le Carême.",
  "wikipedia": "Carnaval de La Nouvelle-Orléans",
  "at": [
   29.9761,
   -90.0783
  ]
 },
 {
  "id": "la-paz-foire-des-alasitas",
  "city": "la-paz",
  "name": "Foire des Alasitas",
  "kind": "market",
  "themes": [
   "markets",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "01-24",
   "until": "02-23"
  },
  "description": "Les Alasitas ou la foire des Alasitas ou Alacita, Alacitas, Alasita (en espagnol : Feria de las Alasitas) est un événement culturel durant un mois et débutant le 24 janvier à La Paz en Bolivie.",
  "wikipedia": "Alasitas",
  "at": [
   -16.4958,
   -68.1333
  ]
 },
 {
  "id": "lafayette-festival-international-de-louisiane",
  "city": "lafayette",
  "name": "Festival international de Louisiane",
  "kind": "festival",
  "themes": [
   "localCulture",
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4
   },
   "until": {
    "month": 4
   }
  },
  "description": "Le Festival international de Louisiane est un festival musical francophone qui se déroule dans la ville de Lafayette dans la région de l'Acadiane en Louisiane aux États-Unis depuis 1986.",
  "wikipedia": "Festival international de Louisiane",
  "at": [
   30.2431,
   -92.0126
  ]
 },
 {
  "id": "latacunga-mama-negra-novembre",
  "city": "latacunga",
  "name": "Mama Negra (novembre)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 11,
    "part": "early"
   },
   "until": {
    "month": 11,
    "part": "early"
   }
  },
  "description": "Le festival de la Mama Negra est une fête célébrée à Latacunga en Équateur.",
  "wikipedia": "Mama Negra",
  "at": [
   -0.9333,
   -78.6167
  ]
 },
 {
  "id": "latacunga-mama-negra-septembre",
  "city": "latacunga",
  "name": "Mama Negra (septembre)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "early"
   },
   "until": {
    "month": 9,
    "part": "early"
   }
  },
  "description": "Le festival de la Mama Negra est une fête célébrée à Latacunga en Équateur.",
  "wikipedia": "Mama Negra",
  "at": [
   -0.9333,
   -78.6167
  ]
 },
 {
  "id": "le-caire-festival-international-du-film-du-caire",
  "city": "le-caire",
  "name": "Festival international du film du Caire",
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
  "description": "Le festival international du film du Caire (arabe : مهرجان القاهرة السينمائي الدولي ou CIFF pour Cairo International Film Festival) est un festival de cinéma annuel fondé en 1976 qui se déroule en Égypte au Caire pendant dix jours au mois de novembre.",
  "wikipedia": "Festival international du film du Caire",
  "at": [
   30.0446,
   31.2456
  ]
 },
 {
  "id": "le-tampon-florileges",
  "city": "le-tampon",
  "name": "Florilèges",
  "kind": "market",
  "themes": [
   "nature",
   "shopping",
   "family"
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
  "description": "Les Florilèges sont une manifestation commerciale et foraine annuelle, devenue traditionnelle, de la commune réunionnaise du Tampon.",
  "wikipedia": "Florilèges",
  "at": [
   -21.2781,
   55.5153
  ]
 },
 {
  "id": "lima-procession-du-seigneur-des-miracles",
  "city": "lima",
  "name": "Procession du Seigneur des Miracles",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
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
  "description": "En octobre, l'image du Christ crucifié déplace chaque année des millions de fidèles lors d'une extraordinaire procession qui parcourt les rues de Lima depuis 1687, en entraînant des bénédictions d'union, d'espoir, de ferveur catholique et de tradition.",
  "wikipedia": "Seigneur des Miracles",
  "at": [
   -12.06,
   -77.0375
  ]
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
  "id": "louisville-kentucky-derby",
  "city": "louisville",
  "name": "Kentucky Derby",
  "kind": "sport",
  "themes": [
   "sport",
   "localCulture"
  ],
  "window": {
   "type": "nth",
   "month": 5,
   "nth": 1,
   "weekday": 6,
   "from": 0,
   "until": 0
  },
  "description": "Le Kentucky Derby est une course hippique de chevaux se déroulant au mois de mai sur l'hippodrome de Churchill Downs, à Louisville, dans le Kentucky aux États-Unis. Il s'agit d'une course de groupe I réservée aux chevaux de 3 ans.",
  "wikipedia": "Kentucky Derby",
  "at": [
   38.2561,
   -85.7514
  ]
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
  "id": "manille-procession-du-nazareen-noir",
  "city": "manille",
  "name": "Procession du Nazaréen noir",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "01-09",
   "until": "01-09"
  },
  "description": "Elle est spécialement exposée à la vénération des fidèles le jour du nouvel an, le Vendredi saint et le 9 janvier, jour célébrant la translation de la relique en bois (le 9 janvier 1787) au cours duquel des millions de fidèles participent dans les rues de Manille, à la procession du « Nazaréen noir ».",
  "wikipedia": "Nazaréen noir",
  "at": [
   14.583,
   120.967
  ]
 },
 {
  "id": "marigot-carnaval-de-marigot",
  "city": "marigot",
  "name": "Carnaval de Marigot",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 3
   }
  },
  "description": "Le carnaval de Saint-Martin regroupe les fêtes de carnaval de l'île de Saint-Martin, dans les Petites Antilles.",
  "wikipedia": "Carnaval de Saint-Martin",
  "at": [
   18.0729,
   -63.0844
  ]
 },
 {
  "id": "marrakech-festival-international-du-film-de-marrakech",
  "city": "marrakech",
  "name": "Festival international du film de Marrakech",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Ce festival, qui se déroule chaque année sur plusieurs jours dans le courant de l’automne, rassemble de nombreuses personnalités du cinéma de renommée internationale, et a vu à la présidence de son jury des personnes telles que Francis Ford Coppola, Martin Scorsese, Roman Polanski ou encore Emir Kusturica.",
  "wikipedia": "Festival international du film de Marrakech",
  "at": [
   31.6295,
   -7.9811
  ]
 },
 {
  "id": "marrakech-festival-national-des-arts-populaires",
  "city": "marrakech",
  "name": "Festival national des arts populaires",
  "kind": "festival",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Le Festival National des Arts Populaires du Maroc est une manifestation folklorique créée par le roi du Maroc Mohammed V en 1959. Ce festival a pour objectif la mise en lumière des traditions ancestrales de chaque région du pays à l’époque de la décolonisation.",
  "wikipedia": "Festival national des arts populaires de Marrakech",
  "at": [
   31.6295,
   -7.9811
  ]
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
  "id": "mathura-holi",
  "city": "mathura",
  "name": "Holi",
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
    "month": 3
   }
  },
  "description": "La Holi (होली (holī)), parfois appelée Fête des couleurs en français, ou Phalguna, est une fête hindoue originaire de l'Inde célébrée vers l'équinoxe de printemps. Elle trouve son origine dans la Vasantotsava, à la fois un sacre du printemps et célébration de la fertilité.",
  "wikipedia": "Holi",
  "at": [
   27.4935,
   77.6821
  ]
 },
 {
  "id": "melbourne-melbourne-cup",
  "city": "melbourne",
  "name": "Melbourne Cup",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "nth",
   "month": 11,
   "nth": 1,
   "weekday": 2,
   "from": 0,
   "until": 0
  },
  "description": "La Melbourne Cup est une course hippique de plat qui se déroule le premier mardi de novembre à Melbourne. C'est la principale compétition hippique d'Australie. La première édition s'est tenue en 1861.",
  "wikipedia": "Melbourne Cup",
  "at": [
   -37.8142,
   144.9683
  ]
 },
 {
  "id": "merida-feria-del-sol",
  "city": "merida",
  "name": "Feria del Sol",
  "kind": "festival",
  "themes": [
   "localCulture"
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
  "description": "La feria del Sol, aussi connue sous le nom de Carnaval Taurino de America, est un festival culturel à vocation internationale qui se déroule dans la ville de Mérida au Venezuela.",
  "wikipedia": "Feria del Sol (Mérida)",
  "at": [
   8.5702,
   -71.1802
  ]
 },
 {
  "id": "mexico-fete-de-l-independance-grito",
  "city": "mexico",
  "name": "Fête de l'Indépendance (Grito)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "09-15",
   "until": "09-16"
  },
  "description": "Le Jour de l'Indépendance (en espagnol : Día de la independencia) est la fête nationale en Mexique, célébrée chaque année du 16 septembre, bien que les principales célébrations, comme le Grito de Dolores, aient lieu dans la nuit du 15 septembre…",
  "wikipedia": "Jour de l'Indépendance (Mexique)",
  "at": [
   19.4325,
   -99.1316
  ]
 },
 {
  "id": "mexico-fete-de-la-vierge-de-guadalupe",
  "city": "mexico",
  "name": "Fête de la Vierge de Guadalupe",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "12-12",
   "until": "12-12"
  },
  "description": "La Vierge de Guadalupe est une figure du catholicisme en Amérique latine ; sa fête, le 12 décembre, rassemble toutes les nations américaines.",
  "wikipedia": "Notre-Dame de Guadalupe",
  "at": [
   19.4325,
   -99.1316
  ]
 },
 {
  "id": "mexico-jour-des-morts",
  "city": "mexico",
  "name": "Jour des morts",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "10-31",
   "until": "11-02"
  },
  "description": "Le Jour des morts (en espagnol : Día de Muertos), est une forme particulière de fête des morts chrétienne typique de la culture mexicaine actuelle, qui s'observe aussi dans le sud-ouest des États-Unis parmi la communauté hispanique d'origine mexicaine.",
  "wikipedia": "Jour des morts (Mexique)",
  "at": [
   19.4325,
   -99.1316
  ]
 },
 {
  "id": "mexico-las-posadas",
  "city": "mexico",
  "name": "Las Posadas",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family"
  ],
  "window": {
   "type": "dates",
   "from": "12-16",
   "until": "12-24"
  },
  "description": "Las Posadas est une neuvaine (une prière de dévotion de neuf jours) commémorant le pèlerinage de Joseph et Marie de Nazareth à Bethléem. Elle est surtout célèbre en Amérique latine, au Mexique, au Guatemala, à Cuba, en Espagne et dans la communauté hispaniques aux États-Unis.",
  "wikipedia": "Las Posadas",
  "at": [
   19.4325,
   -99.1316
  ]
 },
 {
  "id": "miami-ultra-music-festival",
  "city": "miami",
  "name": "Ultra Music Festival",
  "kind": "festival",
  "themes": [
   "nightlife"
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
  "description": "L'Ultra Music Festival (également connu sous l'acronyme UMF, souvent simplement dit « Ultra ») est un festival américain de musique électronique annuel de plein air organisé chaque mois de mars à Miami, en Floride par Ultra Worldwide.",
  "wikipedia": "Ultra Music Festival",
  "at": [
   25.7742,
   -80.1936
  ]
 },
 {
  "id": "montevideo-defile-des-llamadas",
  "city": "montevideo",
  "name": "Défilé des llamadas",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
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
  "description": "Le Défilé des llamadas est une fête populaire qui a lieu tous les ans au mois de février, pendant le carnaval en Uruguay.",
  "wikipedia": "Défilé des llamadas",
  "at": [
   -34.9059,
   -56.1913
  ]
 },
 {
  "id": "montevideo-fete-de-iemanja",
  "city": "montevideo",
  "name": "Fête de Iemanja",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "beaches"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "early"
   },
   "until": {
    "month": 2,
    "part": "early"
   }
  },
  "description": "Les premiers jours de février sur les plages de Montevideo, en Uruguay, des centaines de milliers de personnes célèbrent Iemanjá, l'Orixá (manifestation divine) la plus populaire de ce pays d'Amérique du Sud.",
  "wikipedia": "Iemanja",
  "at": [
   -34.9059,
   -56.1913
  ]
 },
 {
  "id": "montreal-festival-international-de-jazz-de-montreal",
  "city": "montreal",
  "name": "Festival international de jazz de Montréal",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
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
  "description": "Le Festival international de jazz de Montréal est un festival mettant en vedette des artistes et musiciens surtout issus du jazz, qui se déroule annuellement au mois de juillet à Montréal depuis 1980.",
  "wikipedia": "Festival international de jazz de Montréal",
  "at": [
   45.5033,
   -73.5868
  ]
 },
 {
  "id": "montreal-francos-de-montreal",
  "city": "montreal",
  "name": "Francos de Montréal",
  "kind": "festival",
  "themes": [
   "art",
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
  "description": "Les Francos de Montréal (appelées FrancoFolies de Montréal jusqu'en 2017), fondées en 1989, sont un festival de la chanson francophone qui se déroule annuellement à Montréal.",
  "wikipedia": "Francos de Montréal",
  "at": [
   45.5033,
   -73.5868
  ]
 },
 {
  "id": "montreal-igloofest",
  "city": "montreal",
  "name": "Igloofest",
  "kind": "festival",
  "themes": [
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1,
    "part": "mid"
   },
   "until": {
    "month": 1,
    "part": "late"
   }
  },
  "description": "Igloofest est un festival de musique électronique, qui a lieu annuellement en janvier à Montréal depuis 2007. La caractéristique de ce festival de musique électronique urbain est qu'il propose une programmation hivernale extérieure.",
  "wikipedia": "Igloofest",
  "at": [
   45.5033,
   -73.5868
  ]
 },
 {
  "id": "montreal-montreal-en-lumiere",
  "city": "montreal",
  "name": "Montréal en lumière",
  "kind": "festival",
  "themes": [
   "art",
   "localFood",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "mid"
   },
   "until": {
    "month": 3,
    "part": "mid"
   }
  },
  "description": "Montréal en lumière, fondé en 2000, est un festival annuel se tenant l'hiver dans le Quartier des spectacles à Montréal. Il met en valeur la lumière, les arts et les plaisirs de la table. Il est l'un des plus gros festivals d’hiver au monde. Il est organisé par L'Équipe Spectra.",
  "wikipedia": "Montréal en lumière",
  "at": [
   45.5033,
   -73.5868
  ]
 },
 {
  "id": "montreal-osheaga",
  "city": "montreal",
  "name": "Osheaga",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 8,
    "part": "early"
   }
  },
  "description": "Le Festival musique et arts Osheaga est un festival de musique qui a lieu annuellement à Montréal au Québec (Canada) depuis 2006.",
  "wikipedia": "Osheaga",
  "at": [
   45.5033,
   -73.5868
  ]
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
  "id": "new-delhi-jour-de-la-republique",
  "city": "new-delhi",
  "name": "Jour de la République",
  "kind": "celebration",
  "themes": [
   "history",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "01-26",
   "until": "01-26"
  },
  "description": "Le Jour de la République est une fête nationale en Inde. Elle célèbre chaque 26 janvier l'entrée en vigueur de la Constitution de l'Inde avec la fin du Dominion (Government of India Act de 1935).",
  "wikipedia": "Jour de la République (Inde)",
  "at": [
   28.61,
   77.23
  ]
 },
 {
  "id": "new-york-marathon-de-new-york",
  "city": "new-york",
  "name": "Marathon de New York",
  "kind": "sport",
  "themes": [
   "sport"
  ],
  "window": {
   "type": "nth",
   "month": 11,
   "nth": 1,
   "weekday": 0,
   "from": 0,
   "until": 0
  },
  "description": "Le marathon de New York (en anglais : New York City Marathon) est une course pédestre de 42,195 km empruntant chaque année depuis 1970 les rues de New York. Il fait partie du World Marathon Majors, compétition regroupant sept marathons majeurs.",
  "wikipedia": "Marathon de New York",
  "at": [
   40.7128,
   -74.0061
  ],
  "join": true
 },
 {
  "id": "new-york-marche-des-fiertes",
  "city": "new-york",
  "name": "Marche des fiertés",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "nth",
   "month": 6,
   "nth": -1,
   "weekday": 0,
   "from": 0,
   "until": 0
  },
  "description": "La Marche des Fiertés de New York est un événement annuel célébrant la communauté LGBTQ+ de la ville.",
  "wikipedia": "Marche des fiertés de New York",
  "at": [
   40.7128,
   -74.0061
  ]
 },
 {
  "id": "new-york-mermaid-parade-de-coney-island",
  "city": "new-york",
  "name": "Mermaid Parade de Coney Island",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo",
   "beaches"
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
  "description": "Le défilé des sirènes de Coney Island, ou Mermaid Parade de Coney Island, est un événement estival qui a lieu chaque année, depuis 1983, à Coney Island, dans l'arrondissement de Brooklyn, à New York, aux États-Unis.",
  "wikipedia": "Défilé des sirènes de Coney Island",
  "at": [
   40.7128,
   -74.0061
  ]
 },
 {
  "id": "new-york-nouvel-an-a-times-square",
  "city": "new-york",
  "name": "Nouvel An à Times Square",
  "kind": "celebration",
  "themes": [
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "12-31",
   "until": "01-01"
  },
  "description": "Times Square Ball est une boule horaire lumineuse ayant un diamètre de 3,7 m située à Times Square, symbole de l'événement organisé dans ce célèbre quartier de New York pour le Nouvel An.",
  "wikipedia": "Times Square Ball",
  "at": [
   40.7128,
   -74.0061
  ]
 },
 {
  "id": "new-york-parade-de-thanksgiving-macy-s",
  "city": "new-york",
  "name": "Parade de Thanksgiving Macy's",
  "kind": "celebration",
  "themes": [
   "family",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 11,
   "nth": 4,
   "weekday": 4,
   "from": 0,
   "until": 0
  },
  "description": "La Macy's Thanksgiving Day Parade est un cortège annuel créé par la chaîne de magasins américaine Macy's. Le défilé, d'une durée de trois heures, se tient à New York le jour de Thanksgiving, soit le quatrième jeudi de novembre.",
  "wikipedia": "Macy's Thanksgiving Day Parade",
  "at": [
   40.7128,
   -74.0061
  ]
 },
 {
  "id": "new-york-parade-de-la-saint-patrick",
  "city": "new-york",
  "name": "Parade de la Saint-Patrick",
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
  "description": "La fête de la Saint Patrick (parfois appelée Saint-Patrice en français, Patrick étant l'équivalent anglais de Patrice) est une fête chrétienne qui célèbre saint Patrick, le patron de l’Irlande, chaque 17 mars.",
  "wikipedia": "Fête de la Saint-Patrick",
  "at": [
   40.7128,
   -74.0061
  ]
 },
 {
  "id": "new-york-sapin-de-noel-du-rockefeller-center",
  "city": "new-york",
  "name": "Sapin de Noël du Rockefeller Center",
  "kind": "season",
  "themes": [
   "family",
   "photo"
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
  "description": "Le sapin de Noël du Rockefeller Center est l'un des arbres de Noël les plus célèbres des États-Unis. Il est mis en place chaque année à la fin du mois de novembre sur l'esplanade du Rockefeller Center de New York.",
  "wikipedia": "Sapin de Noël du Rockefeller Center",
  "at": [
   40.7128,
   -74.0061
  ]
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
  "id": "oruro-carnaval-d-oruro",
  "city": "oruro",
  "name": "Carnaval d'Oruro",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -50,
   "until": -47
  },
  "description": "Le carnaval d'Oruro est le plus grand événement culturel annuel de Bolivie. Carnaval célébré dans la ville de Oruro, la capitale du folklore du pays, il fait partie du festival Ito en l'honneur du peuple Uru.",
  "wikipedia": "Carnaval d'Oruro",
  "at": [
   -17.9667,
   -67.1167
  ]
 },
 {
  "id": "osaka-summer-sonic",
  "city": "osaka",
  "name": "Summer Sonic",
  "kind": "festival",
  "themes": [
   "nightlife"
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
  "description": "Le Summer Sonic Festival (サマーソニック, Samā Sonikku) est un festival de musique organisé annuellement un week-end d'août simultanément à Chiba et à Osaka, au Japon. Le festival propose une programmation qui se produit un jour à Osaka puis le lendemain à Chiba et vice-versa.",
  "wikipedia": "Summer Sonic Festival",
  "at": [
   34.6936,
   135.5019
  ]
 },
 {
  "id": "osaka-tenjin-matsuri",
  "city": "osaka",
  "name": "Tenjin matsuri",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "07-24",
   "until": "07-25"
  },
  "description": "Le Tenjin matsuri (天神祭) est un festival important d'Osaka ; il est l'un des trois grands festivals du Japon avec le Gion matsuri et le Kanda matsuri.",
  "wikipedia": "Tenjin matsuri",
  "at": [
   34.6936,
   135.5019
  ]
 },
 {
  "id": "oshkosh-meeting-aerien-d-oshkosh",
  "city": "oshkosh",
  "name": "Meeting aérien d'Oshkosh",
  "kind": "festival",
  "themes": [
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 7,
    "part": "late"
   },
   "until": {
    "month": 7,
    "part": "late"
   }
  },
  "description": "Le meeting aérien d'Oshkosh ou EAA AirVenture Oshkosh est le plus grand meeting aérien annuel des États-Unis. Il a lieu chaque été à l'aéroport régional Wittman à Oshkosh, au Wisconsin. L'événement est géré par l'Experimental Aircraft Association (EAA), un organisme basé à Oshkosh.",
  "wikipedia": "Meeting aérien d'Oshkosh",
  "at": [
   44.0242,
   -88.5611
  ]
 },
 {
  "id": "ottawa-bal-de-neige-winterlude",
  "city": "ottawa",
  "name": "Bal de neige (Winterlude)",
  "kind": "celebration",
  "themes": [
   "family",
   "photo",
   "localCulture"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "early"
   },
   "until": {
    "month": 2,
    "part": "mid"
   }
  },
  "description": "Le Bal de neige (en anglais : Winterlude) est un festival canadien qui se déroule dans la région d'Ottawa/Gatineau en plein cœur de l'hiver, durant les trois premières fin de semaines du mois de février. Ce festival célèbre de diverses façons, la vie hivernale.",
  "wikipedia": "Bal de neige",
  "at": [
   45.4247,
   -75.695
  ]
 },
 {
  "id": "ottawa-festival-canadien-des-tulipes",
  "city": "ottawa",
  "name": "Festival canadien des tulipes",
  "kind": "festival",
  "themes": [
   "nature",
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
  "description": "Le Festival canadien des tulipes (en anglais : Canadian Tulip Festival, en néerlandais : Festival de Canadese van de Tulp ) est un festival des tulipes qui a lieu chaque année en mai à Ottawa, au Canada.",
  "wikipedia": "Festival canadien des tulipes",
  "at": [
   45.4247,
   -75.695
  ]
 },
 {
  "id": "ottawa-fete-du-canada",
  "city": "ottawa",
  "name": "Fête du Canada",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family"
  ],
  "window": {
   "type": "dates",
   "from": "07-01",
   "until": "07-01"
  },
  "description": "La Fête du Canada, anciennement appelée Jour de la Confédération puis Fête du Dominion (jusqu'en 1982), est un jour férié commémorant la date de formation du Canada.",
  "wikipedia": "Fête du Canada",
  "at": [
   45.4247,
   -75.695
  ]
 },
 {
  "id": "ouidah-vodun-days-fete-du-vodoun",
  "city": "ouidah",
  "name": "Vodun Days (fête du vodoun)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 1,
   "nth": 2,
   "weekday": 5,
   "from": 0,
   "until": 0
  },
  "description": "La religion traditionnelle, profondément ancrée dans les pratiques spirituelles du Bénin, est mise à l'honneur à travers les Vodun Days. La première édition de cet événement a eu lieu à Ouidah les 9 et 10 janvier 2024.",
  "wikipedia": "Vodun Days",
  "at": [
   6.3667,
   2.0833
  ]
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
  "id": "papeete-heiva-i-tahiti",
  "city": "papeete",
  "name": "Heiva i Tahiti",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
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
  "description": "Le Heiva i Tahiti est une manifestation culturelle traditionnelle qui a lieu chaque année au mois de juillet à Tahiti. Créé en 1881 sous le nom de Tiurai, il accueille des compétitions de chants et danses traditionnelles polynésiennes. La 130e édition a eu lieu en juillet 2012.",
  "wikipedia": "Heiva i Tahiti",
  "at": [
   -17.535,
   -149.5696
  ]
 },
 {
  "id": "paramaribo-ketikoti",
  "city": "paramaribo",
  "name": "Ketikoti",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "07-01",
   "until": "07-01"
  },
  "description": "Ketikoti (également écrit Keti-koti ou Keti Koti) est une fête du Suriname célébrant l'abolition de l'esclavage dans l'Empire colonial néerlandais. Elle a lieu tous les 1er juillet. Son nom vient du Sranantongo et signifie littéralement « chaînes brisées ».",
  "wikipedia": "Ketikoti",
  "at": [
   5.8667,
   -55.1667
  ]
 },
 {
  "id": "parintins-festival-de-parintins",
  "city": "parintins",
  "name": "Festival de Parintins",
  "kind": "festival",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 6,
   "nth": -1,
   "weekday": 0,
   "from": -1,
   "until": 0
  },
  "description": "Le festival Folklorique de Parintins est une fête populaire annuelle qui se déroule le dernier weekend de juin, à Parintins, en Amazonie, au Brésil.",
  "wikipedia": "Festival folklorique de Parintins",
  "at": [
   -2.6278,
   -56.7358
  ]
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
  "id": "pasadena-rose-parade",
  "city": "pasadena",
  "name": "Rose Parade",
  "kind": "celebration",
  "themes": [
   "family",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1,
    "part": "early"
   },
   "until": {
    "month": 1,
    "part": "early"
   }
  },
  "description": "La parade du Tournoi des Roses (Rose Parade) est un tournoi de chars fleuris organisés annuellement à Pasadena (Californie).",
  "wikipedia": "Parade du Tournoi des Roses",
  "at": [
   34.1634,
   -118.1269
  ]
 },
 {
  "id": "pasto-carnaval-des-noirs-et-blancs",
  "city": "pasto",
  "name": "Carnaval des Noirs et Blancs",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "12-28",
   "until": "01-07"
  },
  "description": "Le Carnaval des Noirs et Blancs (Carnaval de Negros y Blancos en espagnol) de San Juan de Pasto, la capitale du département de Nariño frontalier avec l'Équateur, est un des plus beaux et plus importants carnavals colombien avec celui de Barranquilla et de Riosucio.",
  "wikipedia": "Carnaval des Noirs et Blancs",
  "at": [
   1.21,
   -77.2747
  ]
 },
 {
  "id": "pendleton-pendleton-round-up",
  "city": "pendleton",
  "name": "Pendleton Round-Up",
  "kind": "festival",
  "themes": [
   "localCulture",
   "sport"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 9,
    "part": "early"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Le Pendleton Round-Up est un rodéo tenu à Pendleton (Oregon) aux États-Unis durant la deuxième semaine complète de septembre chaque année depuis 1910. Le rodéo amène approximativement 50 000 personnes chaque année dans la ville.",
  "wikipedia": "Pendleton Round-Up",
  "at": [
   45.6697,
   -118.7914
  ]
 },
 {
  "id": "philipsburg-carnaval-de-sint-maarten",
  "city": "philipsburg",
  "name": "Carnaval de Sint Maarten",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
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
  "description": "Le carnaval de Saint-Martin regroupe les fêtes de carnaval de l'île de Saint-Martin, dans les Petites Antilles.",
  "wikipedia": "Carnaval de Saint-Martin",
  "at": [
   18.029,
   -63.0447
  ]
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
  "id": "pointe-a-pitre-carnaval-de-guadeloupe",
  "city": "pointe-a-pitre",
  "name": "Carnaval de Guadeloupe",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1
   },
   "until": {
    "month": 3
   }
  },
  "description": "Le carnaval est un événement festif et culturel annuel qui se déroule sur deux mois environ, du 1er dimanche de janvier (Épiphanie) au mercredi des Cendres. Chaque dimanche, le carnaval se passe dans une ou plusieurs communes.",
  "wikipedia": "Carnaval de Guadeloupe",
  "at": [
   16.2417,
   -61.5359
  ]
 },
 {
  "id": "popayan-semaine-sainte",
  "city": "popayan",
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
  "description": "La Semaine Sainte à Popayán est un événement religieux catholique qui a lieu durant la semaine sainte à Popayán, en Colombie. Des processions ont lieu durant cette semaine-là qui commémorent la passion et la mort de Jésus-Christ.",
  "wikipedia": "Semaine sainte à Popayán",
  "at": [
   2.4542,
   -76.6092
  ]
 },
 {
  "id": "port-au-prince-carnaval-d-haiti",
  "city": "port-au-prince",
  "name": "Carnaval d'Haïti",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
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
  "description": "Le Carnaval d'Haïti (appelé « Mardi gras » ou « Kanaval » en Créole) est l'un des évènements les plus attendus dans le pays. Cette manifestation culturelle se déroule généralement durant le mois de février dans la capitale ou dans d'autres villes d'Haïti.",
  "wikipedia": "Carnaval d'Haïti",
  "at": [
   18.54,
   -72.3399
  ]
 },
 {
  "id": "port-d-espagne-carnaval-de-trinite-et-tobago",
  "city": "port-d-espagne",
  "name": "Carnaval de Trinité-et-Tobago",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -48,
   "until": -47
  },
  "description": "Le Carnaval de Trinité-et-Tobago, est un événement annuel qui se tient le lundi et le mardi précédant le mercredi des Cendres à Trinité-et-Tobago. Cet événement est réputé pour ses costumes colorés et ses célébrations festives.",
  "wikipedia": "Carnaval de Trinité-et-Tobago",
  "at": [
   10.6555,
   -61.508
  ]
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
  "id": "puebla-cinco-de-mayo",
  "city": "puebla",
  "name": "Cinco de Mayo",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history"
  ],
  "window": {
   "type": "dates",
   "from": "05-05",
   "until": "05-05"
  },
  "description": "Le Cinco de Mayo (« cinq mai » en espagnol) commémore la bataille de Puebla, le 5 mai 1862, victoire des forces du gouvernement républicain mexicain, menées par le général Ignacio Zaragoza, sur les forces du gouvernement conservateur mexicain et du corps expéditionnaire du Second Empire français.",
  "wikipedia": "Cinco de Mayo",
  "at": [
   19.0514,
   -98.2178
  ]
 },
 {
  "id": "pune-ganesh-chaturthi",
  "city": "pune",
  "name": "Ganesh Chaturthi",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "late"
   },
   "until": {
    "month": 9,
    "part": "mid"
   }
  },
  "description": "Ganesh Chaturthi (गणेशचतुर्थी (Gaṇeśacaturthī) en sanskrit, « La quatrième de Ganesh ») est une fête indienne au cours de laquelle le Seigneur Ganesh, fils de Shiva et de Pârvatî, est vénéré.",
  "wikipedia": "Ganesh Chaturthi",
  "at": [
   18.53,
   73.85
  ]
 },
 {
  "id": "punxsutawney-jour-de-la-marmotte",
  "city": "punxsutawney",
  "name": "Jour de la marmotte",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family"
  ],
  "window": {
   "type": "dates",
   "from": "02-02",
   "until": "02-02"
  },
  "description": "Le jour de la marmotte (en anglais : Groundhog Day) est un événement célébré en Amérique du Nord le jour de la Chandeleur, soit le 2 février. Selon la tradition, ce jour-là, on doit observer l'entrée du terrier d'une marmotte sortant de son hibernation.",
  "wikipedia": "Jour de la marmotte",
  "at": [
   40.9456,
   -78.9753
  ]
 },
 {
  "id": "puri-ratha-yatra-fete-des-chars",
  "city": "puri",
  "name": "Ratha Yatra (fête des chars)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "history",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 6,
    "part": "late"
   },
   "until": {
    "month": 7
   }
  },
  "description": "Le Ratha Yatra est le festival des chars en Inde. Transportant des divinités de l'hindouisme, ces chariots peints et décorés sont promenés dans la ville par les fidèles en chantant des hymnes et des mantras.",
  "wikipedia": "Ratha Yatra",
  "at": [
   19.8123,
   85.829
  ]
 },
 {
  "id": "quebec-carnaval-de-quebec",
  "city": "quebec",
  "name": "Carnaval de Québec",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 1,
    "part": "late"
   },
   "until": {
    "month": 2,
    "part": "mid"
   }
  },
  "description": "Le Carnaval de Québec est un carnaval d'hiver qui se tient chaque année dans la Ville de Québec au Québec.",
  "wikipedia": "Carnaval de Québec",
  "at": [
   46.8161,
   -71.2242
  ]
 },
 {
  "id": "quebec-festival-d-ete-de-quebec",
  "city": "quebec",
  "name": "Festival d'été de Québec",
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
  "description": "Le Festival d'été de Québec (FEQ) est un festival musical extérieur majeur présenté depuis 1968 dans la ville de Québec (Canada).",
  "wikipedia": "Festival d'été de Québec",
  "at": [
   46.8161,
   -71.2242
  ]
 },
 {
  "id": "quebec-fete-nationale-du-quebec-saint-jean",
  "city": "quebec",
  "name": "Fête nationale du Québec (Saint-Jean)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "dates",
   "from": "06-24",
   "until": "06-24"
  },
  "description": "La Fête nationale du Québec, encore communément appelée la fête de Saint-Jean-Baptiste, la Saint-Jean-Baptiste ou la Saint-Jean, est la fête nationale des Québécois. Elle est célébrée le 24 juin. À l’origine, cette date était celle de la fête religieuse célébrant la naissance de Jean le Baptiste.",
  "wikipedia": "Fête nationale du Québec",
  "at": [
   46.8161,
   -71.2242
  ]
 },
 {
  "id": "quebec-fetes-de-la-nouvelle-france",
  "city": "quebec",
  "name": "Fêtes de la Nouvelle-France",
  "kind": "celebration",
  "themes": [
   "history",
   "localCulture",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 8,
    "part": "early"
   },
   "until": {
    "month": 8,
    "part": "early"
   }
  },
  "description": "Les Fêtes de la Nouvelle-France est, depuis 1997, un événement annuel de la ville de Québec célébrant la Nouvelle-France, soit l'Amérique des 17e et 18e siècles. Elles ont lieu dans le Vieux-Québec au début du mois d'août.",
  "wikipedia": "Fêtes de la Nouvelle-France",
  "at": [
   46.8161,
   -71.2242
  ]
 },
 {
  "id": "rabat-mawazine",
  "city": "rabat",
  "name": "Mawazine",
  "kind": "festival",
  "themes": [
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5
   },
   "until": {
    "month": 6
   }
  },
  "description": "Le Festival Mawazine est un événement musical majeur qui se tient chaque année à Rabat et Salé, au Maroc, depuis 2001. Créé sous l'impulsion de l'association Maroc Cultures, il célèbre la diversité musicale mondiale en réunissant des artistes de renommée internationale et des talents émergents.",
  "wikipedia": "Festival Mawazine",
  "at": [
   34.0211,
   -6.8414
  ]
 },
 {
  "id": "raiatea-hawaiki-nui-va-a",
  "city": "raiatea",
  "name": "Hawaiki Nui Va'a",
  "kind": "sport",
  "themes": [
   "sport",
   "water",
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
  "description": "Elle se tient en octobre ou novembre, dans l'archipel des îles Sous-le-Vent, en Polynésie française. La première étape relie Huahine à Raiatea : c'est une course de haute mer d'une distance de 44,5 km, sans changement d'équipe.",
  "wikipedia": "Hawaiki nui va'a",
  "at": [
   -16.82,
   -151.44
  ]
 },
 {
  "id": "rio-de-janeiro-carnaval-de-rio",
  "city": "rio-de-janeiro",
  "name": "Carnaval de Rio",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": -60,
   "until": -47
  },
  "description": "Le Carnaval de Rio est l'événement touristique le plus important de la municipalité de Rio et la fête nationale la plus populaire au Brésil, en particulier à Rio de Janeiro. Il est devenu un vrai synonyme de la célébration du carnaval dans le pays et même au monde.",
  "wikipedia": "Carnaval de Rio",
  "at": [
   -22.9111,
   -43.2056
  ]
 },
 {
  "id": "rosario-jour-du-drapeau",
  "city": "rosario",
  "name": "Jour du drapeau",
  "kind": "celebration",
  "themes": [
   "history",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "06-20",
   "until": "06-20"
  },
  "description": "Le jour du drapeau (en espagnol : día de la Bandera) est une fête nationale argentine commémorant le 20 juin de chaque année le drapeau national. Il s'agit d'un jour férié observé par l'État fédéral (en français : État fédéral).",
  "wikipedia": "Jour du drapeau (Argentine)",
  "at": [
   -32.9575,
   -60.6394
  ]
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
  "id": "saint-jean-sur-richelieu-international-de-montgolfieres",
  "city": "saint-jean-sur-richelieu",
  "name": "International de montgolfières",
  "kind": "festival",
  "themes": [
   "family",
   "photo",
   "viewpoints"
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
  "description": "L’International des montgolfières de Saint-Jean-sur-Richelieu est un festival à vocation familiale dont le thème central est la montgolfière. L'événement se tient annuellement au mois d'août et dure neuf jours. En 2010, le festival a attiré 400 000 visiteurs.",
  "wikipedia": "International de montgolfières de Saint-Jean-sur-Richelieu",
  "at": [
   45.3056,
   -73.2536
  ]
 },
 {
  "id": "saint-pierre-de-la-reunion-sakifo",
  "city": "saint-pierre-de-la-reunion",
  "name": "Sakifo",
  "kind": "festival",
  "themes": [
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
  "description": "Le Sakifo Musik Festival est créé en 2004 dans la petite cité balnéaire de Saint-Leu sur l’île de la Réunion. Le festival mélange publics des musiques électroniques, des musiques du monde, du rock, du reggae, de la chanson française, du séga, du maloya.",
  "wikipedia": "Sakifo Musik Festival",
  "at": [
   -21.3419,
   55.4778
  ]
 },
 {
  "id": "saint-tite-festival-western-de-saint-tite",
  "city": "saint-tite",
  "name": "Festival western de Saint-Tite",
  "kind": "festival",
  "themes": [
   "localCulture",
   "family"
  ],
  "window": {
   "type": "nth",
   "month": 9,
   "nth": 1,
   "weekday": 1,
   "from": 4,
   "until": 13
  },
  "description": "Le festival western de Saint-Tite se déroule à Saint-Tite, au Québec (Canada). Événement touristique majeur en Mauricie, il accueille entre autres des épreuves de rodéo, des spectacles de musique country ainsi qu'un défilé.",
  "wikipedia": "Festival western de Saint-Tite",
  "at": [
   46.7269,
   -72.5644
  ]
 },
 {
  "id": "salvador-de-bahia-carnaval-de-salvador",
  "city": "salvador-de-bahia",
  "name": "Carnaval de Salvador",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "easter",
   "from": -50,
   "until": -47
  },
  "description": "Il se tient durant les quatre jours précédant le mercredi des Cendres (le début du Carême). Le carnaval de Salvador organise de grandes célébrations, notamment l'axé, une musique typique de l'État de Bahia.",
  "wikipedia": "Carnaval au Brésil",
  "at": [
   -12.9831,
   -38.4928
  ]
 },
 {
  "id": "salvador-de-bahia-fete-de-iemanja",
  "city": "salvador-de-bahia",
  "name": "Fête de Iemanja",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "beaches"
  ],
  "window": {
   "type": "dates",
   "from": "02-02",
   "until": "02-02"
  },
  "description": "Le 2 février, fête officielle de Iemanja, la célébration a lieu à Salvador de Bahia, sur la plage du Rio Vermelho.",
  "wikipedia": "Iemanja",
  "at": [
   -12.9831,
   -38.4928
  ]
 },
 {
  "id": "san-diego-comic-con-de-san-diego",
  "city": "san-diego",
  "name": "Comic-Con de San Diego",
  "kind": "festival",
  "themes": [
   "games",
   "art",
   "family"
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
  "description": "Le San Diego Comic-Con International, également connu sous les noms Comic-Con International: San Diego (comme indiqué sur son site Internet), Comic-Con ou San Diego Comic-Con, est un festival de bande dessinée, fondé en 1970 par Shel Dorf et un groupe d'habitants de San Diego.",
  "wikipedia": "San Diego Comic-Con",
  "at": [
   32.715,
   -117.1625
  ]
 },
 {
  "id": "san-francisco-de-yare-diables-danseurs-de-yare",
  "city": "san-francisco-de-yare",
  "name": "Diables danseurs de Yare",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "easter",
   "from": 60,
   "until": 60
  },
  "description": "Les diables danseurs du Corpus Christi est une fête du Venezuela, inscrite au patrimoine culturel immatériel de l'humanité par l'Unesco en 2012. Cette fête est animée par 11 confréries une fois par an, le 9ème jeudi après le Jeudi saint, pour commémorer la fête catholique romaine du Corpus Christi.",
  "wikipedia": "Diables danseurs du Corpus Christi",
  "at": [
   10.1833,
   -66.75
  ]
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
  "id": "sao-paulo-carnaval-de-sao-paulo",
  "city": "sao-paulo",
  "name": "Carnaval de São Paulo",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife"
  ],
  "window": {
   "type": "easter",
   "from": -51,
   "until": -50
  },
  "description": "Le Carnaval de São Paulo (portugais : Carnaval de São Paulo) est un carnaval brésilien majeur. Il a lieu au Sambadrome Anhembi de São Paulo le vendredi et samedi soir de la semaine du carnaval.",
  "wikipedia": "Carnaval de São Paulo",
  "at": [
   -23.5504,
   -46.6339
  ]
 },
 {
  "id": "sao-paulo-festival-international-du-film-de-sao-paulo",
  "city": "sao-paulo",
  "name": "Festival international du film de São Paulo",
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
    "month": 10
   }
  },
  "description": "Le Festival international du film de São Paulo (titre officiel en portugais : Mostra Internacional de Cinema de São Paulo) également connu internationalement sous le nom de Mostra, est un festival de cinéma mondial se déroulant à São Paulo, au Brésil, créé en 1977.",
  "wikipedia": "Festival international du film de São Paulo",
  "at": [
   -23.5504,
   -46.6339
  ]
 },
 {
  "id": "sapporo-festival-de-la-neige-de-sapporo",
  "city": "sapporo",
  "name": "Festival de la neige de Sapporo",
  "kind": "festival",
  "themes": [
   "localCulture",
   "photo",
   "family"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "early"
   },
   "until": {
    "month": 2,
    "part": "early"
   }
  },
  "description": "Le festival de la neige de Sapporo (さっぽろ雪祭り, Sapporo yuki matsuri) est un festival qui a lieu début février chaque année depuis 1950 dans trois sites : le parc Ōdōri, Susukino, et à la base des forces japonaises d'autodéfense de Makomanai.",
  "wikipedia": "Festival de la neige de Sapporo",
  "at": [
   43.05,
   141.35
  ]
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
  "id": "stratford-festival-de-stratford",
  "city": "stratford",
  "name": "Festival de Stratford",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Le festival de Stratford du Canada est un important festival de théâtre qui a lieu annuellement au cours de l'été dans la ville ontarienne de Stratford.",
  "wikipedia": "Festival de Stratford",
  "at": [
   43.3667,
   -80.9667
  ]
 },
 {
  "id": "sumpango-festival-des-cerfs-volants-geants",
  "city": "sumpango",
  "name": "Festival des cerfs-volants géants",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "11-01",
   "until": "11-01"
  },
  "description": "Elle est célèbre pour le « festival de barriletes gigantes » (festival de cerfs-volants géants) qui y est organisé pour la Toussaint, chaque 1er novembre.",
  "wikipedia": "Sumpango",
  "at": [
   14.6474,
   -90.7355
  ]
 },
 {
  "id": "sydney-sydney-mardi-gras",
  "city": "sydney",
  "name": "Sydney Mardi Gras",
  "kind": "festival",
  "themes": [
   "nightlife",
   "art",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "early"
   },
   "until": {
    "month": 3,
    "part": "early"
   }
  },
  "description": "Sydney Mardi Gras (aussi appelé Sydney Gay and Lesbian Mardi Gras), est à la fois un festival et aussi un défilé annuel, qui se déroule à Sydney, Australie, ce dernier étant l'équivalent de la « Gay Pride » dans les pays anglophones et à la « Marche des fiertés » en France.",
  "wikipedia": "Sydney Mardi Gras",
  "at": [
   -33.8561,
   151.1925
  ]
 },
 {
  "id": "tamworth-tamworth-country-music-festival",
  "city": "tamworth",
  "name": "Tamworth Country Music Festival",
  "kind": "festival",
  "themes": [
   "nightlife"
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
  "description": "En 1973 eut lieu la première cérémonie des Country Music Awards qui devient vite l'Australian Country Music Festival, organisé chaque année pendant dix jours en janvier.",
  "wikipedia": "Tamworth (Australie)",
  "at": [
   -31.0833,
   150.9167
  ]
 },
 {
  "id": "telluride-festival-du-film-de-telluride",
  "city": "telluride",
  "name": "Festival du film de Telluride",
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
  "description": "Le festival du film de Telluride (Telluride Film Festival) est un festival de cinéma américain créé en 1974 et qui se déroule chaque année à Telluride (Colorado) au mois de septembre.",
  "wikipedia": "Festival du film de Telluride",
  "at": [
   37.9392,
   -107.8163
  ]
 },
 {
  "id": "timgad-festival-de-timgad",
  "city": "timgad",
  "name": "Festival de Timgad",
  "kind": "festival",
  "themes": [
   "nightlife",
   "history"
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
  "description": "Le Festival international de musique de Timgad (en arabe : مهرجان تيمقاد الدولي) est un festival culturel organisé chaque année sur le site archéologique de Timgad dans la wilaya de Batna, en Algérie.",
  "wikipedia": "Festival international de musique de Timgad",
  "at": [
   35.4848,
   6.4687
  ]
 },
 {
  "id": "tokushima-awa-odori",
  "city": "tokushima",
  "name": "Awa-odori",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "nightlife",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "08-12",
   "until": "08-15"
  },
  "description": "Awa-odori (阿波踊り, littéralement « danse d'Awa ») est un festival japonais célébrée à Tokushima, du 12 au 15 août durant la période du O-Bon. Elle est la célébration de ce type la plus animée du Japon.",
  "wikipedia": "Awa-odori",
  "at": [
   34.0697,
   134.5575
  ]
 },
 {
  "id": "tokyo-festival-international-du-film-de-tokyo",
  "city": "tokyo",
  "name": "Festival international du film de Tokyo",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Le Festival international du film de Tokyo (東京国際映画祭, Tōkyō kokusai eiga-sai, en anglais : Tokyo International Film Festival), aussi connu sous l'acronyme TIFF, est un festival cinématographique organisé tous les ans au mois d'octobre à Tokyo, au Japon. Il est créé en 1985.",
  "wikipedia": "Festival international du film de Tokyo",
  "at": [
   35.6897,
   139.6922
  ]
 },
 {
  "id": "tokyo-sanja-matsuri",
  "city": "tokyo",
  "name": "Sanja matsuri",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "nth",
   "month": 5,
   "nth": 3,
   "weekday": 0,
   "from": -2,
   "until": 0
  },
  "description": "Le Sanja matsuri (三社祭) est l'un des trois grands festivals de shinto à Tokyo, avec le Kanda matsuri et Sannō matsuri. On le considère comme le plus coloré et le plus animé.",
  "wikipedia": "Sanja matsuri",
  "at": [
   35.6897,
   139.6922
  ]
 },
 {
  "id": "toronto-festival-international-du-film-de-toronto",
  "city": "toronto",
  "name": "Festival international du film de Toronto",
  "kind": "festival",
  "themes": [
   "art"
  ],
  "window": {
   "type": "nth",
   "month": 9,
   "nth": 1,
   "weekday": 1,
   "from": 3,
   "until": 13
  },
  "description": "Le Festival international du film de Toronto (Toronto International Film Festival ou TIFF) est un festival de cinéma annuel non compétitif qui se tient en septembre à Toronto, dans la province d'Ontario au Canada. Son siège est le TIFF Lightbox.",
  "wikipedia": "Festival international du film de Toronto",
  "at": [
   43.6703,
   -79.3867
  ]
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
  "id": "tunis-journees-cinematographiques-de-carthage",
  "city": "tunis",
  "name": "Journées cinématographiques de Carthage",
  "kind": "festival",
  "themes": [
   "art"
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
  "description": "Les Journées cinématographiques de Carthage (arabe : أيام قرطاج السينمائية) ou JCC sont un festival de cinéma créé en 1966. Il se tient à Tunis, capitale de la Tunisie, et a lieu au mois d'octobre ou de novembre tous les ans depuis 2015.",
  "wikipedia": "Journées cinématographiques de Carthage",
  "at": [
   36.7975,
   10.1659
  ]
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
  "id": "valledupar-festival-de-la-legende-vallenata",
  "city": "valledupar",
  "name": "Festival de la légende vallenata",
  "kind": "festival",
  "themes": [
   "localCulture",
   "art"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 4,
    "part": "late"
   },
   "until": {
    "month": 4,
    "part": "late"
   }
  },
  "description": "Chaque année, fin avril, dans la ville de Valledupar, est célébré le Festival de la Leyenda Vallenata ( Festival des Légendes du Vallenato ).",
  "wikipedia": "Vallenato",
  "at": [
   10.4603,
   -73.2597
  ]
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
 },
 {
  "id": "vina-del-mar-festival-de-la-chanson-de-vina-del-mar",
  "city": "vina-del-mar",
  "name": "Festival de la chanson de Viña del Mar",
  "kind": "festival",
  "themes": [
   "art",
   "nightlife"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 2,
    "part": "late"
   },
   "until": {
    "month": 2,
    "part": "late"
   }
  },
  "description": "Le Festival international de la chanson de Viña del Mar est un festival musical ayant lieu au Chili chaque année en février, habituellement la dernière semaine de celui-ci, pendant une durée de 6 jours. Il existe depuis 1960.",
  "wikipedia": "Festival de Viña del Mar",
  "at": [
   -33.0245,
   -71.5518
  ]
 },
 {
  "id": "waitangi-waitangi-day",
  "city": "waitangi",
  "name": "Waitangi Day",
  "kind": "celebration",
  "themes": [
   "history",
   "localCulture"
  ],
  "window": {
   "type": "dates",
   "from": "02-06",
   "until": "02-06"
  },
  "description": "Waitangi Day est la fête nationale de la Nouvelle-Zélande. C'est un jour férié observé dans tout le pays le 6 février en honneur de la signature du traité de Waitangi le 6 février 1840.",
  "wikipedia": "Waitangi Day",
  "at": [
   -35.2661,
   174.08
  ]
 },
 {
  "id": "washington-festival-des-cerisiers-en-fleurs",
  "city": "washington",
  "name": "Festival des cerisiers en fleurs",
  "kind": "festival",
  "themes": [
   "nature",
   "photo",
   "family"
  ],
  "window": {
   "type": "nth",
   "month": 3,
   "nth": -1,
   "weekday": 6,
   "from": 0,
   "until": 14
  },
  "description": "Le Festival des cerisiers en fleurs de Washington (National Cherry Blossom Festival) est une célébration de printemps à Washington, D.C., commémorant le 27 mars 1912, quand le maire de la ville de Tokyo Yukio Ozaki fit don de cerisiers japonais à la ville de Washington.",
  "wikipedia": "Festival des cerisiers en fleurs de Washington",
  "at": [
   38.8951,
   -77.0366
  ]
 },
 {
  "id": "washington-fete-nationale-du-4-juillet",
  "city": "washington",
  "name": "Fête nationale du 4 Juillet",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "family",
   "photo"
  ],
  "window": {
   "type": "dates",
   "from": "07-04",
   "until": "07-04"
  },
  "description": "Le Jour de l’Indépendance, également appelé 4 juillet (en anglais : Independence Day, July 4 ou Fourth of July), est la fête nationale des États-Unis commémorant la Déclaration d'indépendance du 4 juillet 1776, vis-à-vis de la Grande-Bretagne.",
  "wikipedia": "Jour de l'Indépendance (États-Unis)",
  "at": [
   38.8951,
   -77.0366
  ]
 },
 {
  "id": "winnipeg-festival-du-voyageur",
  "city": "winnipeg",
  "name": "Festival du Voyageur",
  "kind": "festival",
  "themes": [
   "localCulture",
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
  "description": "Le Festival du voyageur est un festival hivernal de 10 jours ayant lieu chaque mois de février à Winnipeg, au Manitoba (Canada). Il se tient depuis 1970 dans le quartier francophone de Saint-Boniface.",
  "wikipedia": "Festival du voyageur",
  "at": [
   49.8956,
   -97.1386
  ]
 },
 {
  "id": "yasothon-fete-des-fusees-bun-bang-fai",
  "city": "yasothon",
  "name": "Fête des fusées (Bun Bang Fai)",
  "kind": "celebration",
  "themes": [
   "localCulture",
   "photo"
  ],
  "window": {
   "type": "usual",
   "from": {
    "month": 5,
    "part": "mid"
   },
   "until": {
    "month": 6,
    "part": "mid"
   }
  },
  "description": "La fête des fusées (thaï : ประเพณีบุญบั้งไฟ, Prapheni Bun Bang Fai, laotien : ບຸນບັ້ງໄຟ, Bun Bang Fai) est une cérémonie bouddhique traditionnelle d'accumulation des mérites pratiquée par les populations d'ethnie Lao au Laos et dans le nord-est de la Thaïlande (en Isan…",
  "wikipedia": "Fête des fusées",
  "at": [
   15.7972,
   104.1431
  ]
 }
];
