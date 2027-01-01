/**
 * Réseaux de transport en commun des villes hors guide détaillé : site officiel et apps officielles.
 * GÉNÉRÉ par `docs/transports/gen.py` depuis les relevés de `docs/transports/` : ne pas éditer à la main.
 * Chaque lien vient d'un résultat de recherche sur le site de l'exploitant, l'App Store ou Google Play
 * (relevés du 16 décembre 2026, et du 1er janvier 2027 pour l'Amérique). Aucun prix ici.
 */
import type { CityTransit } from '@/domain/transport';

export const CITY_TRANSIT: readonly CityTransit[] = [
  {
    "key": "ajaccio",
    "city": "Ajaccio",
    "aliases": [
      "aiacciu",
      "ajaccio"
    ],
    "networks": [
      {
        "name": "CAPAMOVE (bus Muvistrada)",
        "operator": "Communauté d'Agglomération du Pays Ajaccien (CAPA), exploité par Muvitarra (SPL)",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.capamove.corsica/",
        "summary": "Réseau du Pays Ajaccien : bus urbains Muvistrada, lignes des villages, navettes, transport à la demande, navette maritime Muvimare et téléphérique urbain Angelo.",
        "apps": []
      }
    ]
  },
  {
    "key": "alicante",
    "city": "Alicante",
    "aliases": [
      "alacant",
      "alicante"
    ],
    "networks": [
      {
        "name": "Bus urbain d'Alicante (TAM / Vectalia)",
        "operator": "UTE MIA (Vectalia, Subús, Masatusa)",
        "modes": [
          "bus"
        ],
        "url": "https://alicante.vectalia.es/linea/linea-01-san-gabriel-ciudad-elegida/",
        "summary": "Les bus urbains d'Alicante, exploités depuis 2023 par l'UTE MIA (Vectalia, Subús, Masatusa), avec des lignes de jour et de nuit.",
        "apps": [
          {
            "name": "Alicante Bus - App Oficial",
            "role": "both",
            "ios": "https://apps.apple.com/gb/app/alicante-bus/id1040157627",
            "android": "https://play.google.com/store/apps/details?id=com.cuatroochenta.subusalicante"
          }
        ]
      },
      {
        "name": "TRAM d'Alacant",
        "operator": "Ferrocarrils de la Generalitat Valenciana (FGV)",
        "modes": [
          "tram",
          "train"
        ],
        "url": "https://www.tramalacant.es/es/",
        "summary": "Le tramway d'Alicante (lignes 2 à 5 vers Sant Vicent, El Campello, Playa de San Juan) et le tren-tram L1 vers Benidorm, plus la ligne 9 Benidorm–Dénia.",
        "apps": [
          {
            "name": "TRAM d'Alacant",
            "role": "both",
            "ios": "https://apps.apple.com/es/app/tram-dalacant/id1323984276",
            "android": "https://play.google.com/store/apps/details?id=com.fgv.tram"
          }
        ]
      }
    ]
  },
  {
    "key": "asuncion",
    "city": "Asunción",
    "aliases": [
      "asuncion"
    ],
    "country": "PY",
    "at": [
      -25.286,
      -57.647
    ],
    "networks": [
      {
        "name": "Buses eléctricos (MOPC)",
        "operator": "Viceministerio de Transporte (MOPC)",
        "modes": [
          "bus"
        ],
        "url": "https://mopc.gov.py/te-recordamos-los-itinerarios-de-los-buses-electricos-que-conectan-asuncion-san-lorenzo-y-luque/",
        "summary": "Les bus électriques reliant Asunción, San Lorenzo et Luque.",
        "apps": []
      }
    ]
  },
  {
    "key": "athenes",
    "city": "Athènes",
    "aliases": [
      "athenes",
      "athens",
      "athina"
    ],
    "networks": [
      {
        "name": "OASA",
        "operator": "OASA (Athens Urban Transport Organization) ; bus et trolleybus exploités par OSY S.A., métro et tram par STASY S.A.",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.oasa.gr/en/",
        "summary": "L'OASA organise le réseau urbain d'Athènes : métro, tramway, bus et trolleybus.",
        "apps": [
          {
            "name": "OASA Telematics",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/oasa-telematics/id1104863353",
            "android": "https://play.google.com/store/apps/details?id=com.att.android.tfa"
          },
          {
            "name": "ATH.ENA GO",
            "role": "tickets",
            "ios": "https://apps.apple.com/cy/app/ath-ena-go/id6736513161",
            "android": "https://play.google.com/store/apps/details?id=gr.oasa.athenago.user"
          }
        ]
      },
      {
        "name": "STASY",
        "operator": "STASY S.A. (Urban Rail Transport S.A.)",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://www.stasy.gr/en/",
        "summary": "STASY exploite les trois lignes de métro d'Athènes et les lignes de tramway T6 et T7.",
        "apps": []
      }
    ]
  },
  {
    "key": "atlanta",
    "city": "Atlanta",
    "aliases": [
      "atlanta"
    ],
    "country": "US",
    "at": [
      33.749,
      -84.388
    ],
    "networks": [
      {
        "name": "MARTA",
        "operator": "Metropolitan Atlanta Rapid Transit Authority",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://itsmarta.com/airport",
        "summary": "Le métro (Red, Gold, Blue, Green) et les bus d'Atlanta.",
        "apps": [
          {
            "name": "Breeze Mobile",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/breeze-mobile/id6755238198",
            "android": "https://play.google.com/store/apps/details?id=com.marta.init"
          }
        ]
      }
    ]
  },
  {
    "key": "austin",
    "city": "Austin",
    "aliases": [
      "austin"
    ],
    "country": "US",
    "at": [
      30.267,
      -97.743
    ],
    "networks": [
      {
        "name": "CapMetro",
        "operator": "CapMetro",
        "modes": [
          "bus",
          "train"
        ],
        "url": "https://www.capmetro.org/airport",
        "summary": "Bus et trains d'Austin ; la ligne 20 dessert l'aéroport.",
        "apps": [
          {
            "name": "Umo Mobility",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/umo-mobility/id1540611257",
            "android": "https://play.google.com/store/apps/details?id=com.cubic.ctp.app"
          }
        ]
      }
    ]
  },
  {
    "key": "bale-mulhouse",
    "city": "Bâle-Mulhouse",
    "aliases": [
      "bale",
      "bale-mulhouse",
      "basel",
      "euroairport",
      "mulhausen",
      "mulhouse"
    ],
    "networks": [
      {
        "name": "BVB",
        "operator": "Basler Verkehrs-Betriebe",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.bvb.ch/de/",
        "summary": "Le réseau des Basler Verkehrs-Betriebe : plus de 188 km de lignes de tram et de bus à Bâle-Ville et dans les environs.",
        "apps": [
          {
            "name": "Basel & Regio",
            "role": "planner",
            "ios": "https://apps.apple.com/ch/app/basel-regio/id509514142",
            "android": "https://play.google.com/store/apps/details?id=com.mdv.BVBCompanion"
          }
        ]
      },
      {
        "name": "Soléa",
        "operator": "Mulhouse Alsace Agglomération (m2A)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.solea.info/se-deplacer/nos-moyens-de-transport",
        "summary": "Le réseau Soléa de Mulhouse Alsace Agglomération : 3 lignes de tramway, 1 ligne de tram-train vers Thann et 25 lignes de bus et cars.",
        "apps": [
          {
            "name": "Soléa",
            "role": "planner",
            "ios": "https://apps.apple.com/fr/app/sol%C3%A9a/id557849277",
            "android": "https://play.google.com/store/apps/details?id=fr.nartex.solea"
          },
          {
            "name": "m2A Mobilités",
            "role": "tickets",
            "ios": "https://apps.apple.com/fr/app/m2a-mobilit%C3%A9s/id6796633237",
            "android": "https://play.google.com/store/apps/details?id=m2a.mobilites"
          }
        ]
      }
    ]
  },
  {
    "key": "bariloche",
    "city": "Bariloche",
    "aliases": [
      "bariloche",
      "san carlos de bariloche"
    ],
    "country": "AR",
    "at": [
      -41.146,
      -71.308
    ],
    "networks": [
      {
        "name": "TUP",
        "operator": "Municipalidad de Bariloche",
        "modes": [
          "bus"
        ],
        "url": "https://www.bariloche.gov.ar/tup/",
        "summary": "Les bus de Bariloche ; la ligne 72 dessert l'aéroport.",
        "apps": []
      }
    ]
  },
  {
    "key": "bastia",
    "city": "Bastia",
    "aliases": [
      "bastia"
    ],
    "networks": [
      {
        "name": "ViaBastia",
        "operator": "Communauté d'Agglomération de Bastia (CAB)",
        "modes": [
          "bus"
        ],
        "url": "https://bastia-agglomeration.corsica/viabastia-cab",
        "summary": "Réseau de bus de la Communauté d'Agglomération de Bastia : lignes régulières, ligne de nuit et navettes, avec horaires par arrêt et par ligne et carte en temps réel.",
        "apps": []
      }
    ]
  },
  {
    "key": "belgrade",
    "city": "Belgrade",
    "aliases": [
      "belgrade",
      "beograd"
    ],
    "networks": [
      {
        "name": "GSP Beograd",
        "operator": "JKP GSP Beograd (Sekretarijat za javni prevoz, Ville de Belgrade)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.gsp.rs/dnevne_linije.aspx",
        "summary": "Le réseau urbain de Belgrade : lignes de tramway, de trolleybus et de bus de jour, plus des bus de nuit.",
        "apps": []
      }
    ]
  },
  {
    "key": "belo-horizonte",
    "city": "Belo Horizonte",
    "aliases": [
      "belo horizonte"
    ],
    "country": "BR",
    "at": [
      -19.921,
      -43.938
    ],
    "networks": [
      {
        "name": "Metrô BH",
        "operator": "Metrô BH",
        "modes": [
          "metro"
        ],
        "url": "https://www.metrobh.com.br/",
        "summary": "La ligne 1 du métro, entre Belo Horizonte et Contagem.",
        "apps": []
      }
    ]
  },
  {
    "key": "berlin",
    "city": "Berlin",
    "aliases": [
      "berlin"
    ],
    "networks": [
      {
        "name": "BVG",
        "operator": "Berliner Verkehrsbetriebe (BVG)",
        "modes": [
          "metro",
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://www.bvg.de/en/company/about-us",
        "summary": "La BVG exploite le métro (U-Bahn), le tramway, les bus et les ferries de Berlin ; le S-Bahn est exploité par la Deutsche Bahn.",
        "apps": [
          {
            "name": "BVG Fahrinfo",
            "role": "both",
            "ios": "https://apps.apple.com/de/app/bvg-fahrinfo-%C3%B6pnv-berlin/id284971745",
            "android": "https://play.google.com/store/apps/details?id=de.eos.uptrade.android.fahrinfo.berlin"
          },
          {
            "name": "BVG Tickets",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/bvg-tickets-train-bus-tram/id1232772818",
            "android": "https://play.google.com/store/apps/details?id=de.bvg.ticket"
          }
        ]
      }
    ]
  },
  {
    "key": "berne",
    "city": "Berne",
    "aliases": [
      "bern",
      "berne"
    ],
    "networks": [
      {
        "name": "BERNMOBIL",
        "operator": "BERNMOBIL AG",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.bernmobil.ch/de/fahrplan-netz/fahrplan-nach-linien",
        "summary": "Le réseau BERNMOBIL : trams, trolleybus et bus sur 34 lignes et 336 arrêts dans la ville de Berne et son agglomération.",
        "apps": [
          {
            "name": "öV Plus",
            "role": "tickets",
            "ios": "https://apps.apple.com/ch/app/%C3%B6v-plus/id342335298",
            "android": "https://play.google.com/store/apps/details?id=ch.glue.android.mezi"
          }
        ]
      }
    ]
  },
  {
    "key": "bilbao",
    "city": "Bilbao",
    "aliases": [
      "bilbao",
      "bilbo"
    ],
    "networks": [
      {
        "name": "Metro Bilbao",
        "operator": "Metro Bilbao",
        "modes": [
          "metro"
        ],
        "url": "https://www.metrobilbao.eus/en/home",
        "summary": "Le métro de Bilbao : ligne 1 (Plentzia–Etxebarri) et ligne 2 (Kabiezes–Basauri), 42 stations.",
        "apps": []
      },
      {
        "name": "Bilbobus",
        "operator": "Ayuntamiento de Bilbao (exploité par Biobide)",
        "modes": [
          "bus"
        ],
        "url": "https://www.bilbao.eus/cs/Satellite/bilbobus/es/que-es-bilbobus",
        "summary": "Les bus municipaux de Bilbao : lignes classiques, Auzolineas et lignes de nuit Gautxori.",
        "apps": [
          {
            "name": "Bilbobus",
            "role": "planner",
            "ios": "https://apps.apple.com/es/app/bilbobus/id454427933",
            "android": "https://play.google.com/store/apps/details?id=net.bilbao.bilbobusapp"
          }
        ]
      }
    ]
  },
  {
    "key": "birmingham",
    "city": "Birmingham",
    "aliases": [
      "birmingham"
    ],
    "networks": [
      {
        "name": "TfWM (Swift)",
        "operator": "Transport for West Midlands (West Midlands Combined Authority)",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.tfwm.org.uk/swift-and-tickets/",
        "summary": "Transport for West Midlands coordonne les bus et le tramway (West Midlands Metro) de Birmingham et des West Midlands, avec la carte Swift.",
        "apps": [
          {
            "name": "TfWM - Information & Tickets",
            "role": "both",
            "ios": "https://apps.apple.com/gb/app/tfwm-information-tickets/id6738204545",
            "android": "https://play.google.com/store/apps/details?id=com.wmca.tfwmapp"
          }
        ]
      }
    ]
  },
  {
    "key": "bogota",
    "city": "Bogotá",
    "aliases": [
      "bogota"
    ],
    "country": "CO",
    "at": [
      4.61,
      -74.082
    ],
    "networks": [
      {
        "name": "TransMilenio",
        "operator": "TRANSMILENIO S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.transmilenio.gov.co/viaje-en-transmi/como-utilizar-transmi/planea-el-viaje-con-transmi-app",
        "summary": "Les bus rapides et bus de Bogotá.",
        "apps": [
          {
            "name": "TransMi App",
            "role": "planner",
            "ios": "https://apps.apple.com/co/app/transmi-app/id1195720094",
            "android": "https://play.google.com/store/apps/details?id=com.nexura.transmilenio"
          }
        ]
      }
    ]
  },
  {
    "key": "bologne",
    "city": "Bologne",
    "aliases": [
      "bologna",
      "bologne"
    ],
    "networks": [
      {
        "name": "TPER",
        "operator": "TPER - Trasporto Passeggeri Emilia-Romagna S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.tper.it/",
        "summary": "Réseau de bus urbains de Bologne (aussi Ferrare et Imola), avec calcul d'itinéraire, horaires et arrivées en temps réel (Hellobus).",
        "apps": [
          {
            "name": "Roger",
            "role": "both",
            "ios": "https://apps.apple.com/it/app/roger-emilia-romagna/id1444734244",
            "android": "https://play.google.com/store/apps/details?id=net.pluservice.roger"
          }
        ]
      }
    ]
  },
  {
    "key": "bordeaux",
    "city": "Bordeaux",
    "aliases": [
      "bordeaux"
    ],
    "networks": [
      {
        "name": "TBM",
        "operator": "Bordeaux Métropole (exploité par Keolis Bordeaux Métropole Mobilités)",
        "modes": [
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://www.infotbm.com/en/visit/tickets-and-fares-visitors.html",
        "summary": "Le réseau TBM de Bordeaux Métropole : tramway, bus et navette fluviale (Bat³) dans les 28 communes de la métropole.",
        "apps": [
          {
            "name": "TBM mobilités",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/tbm-mobilit%C3%A9s/id1492096341",
            "android": "https://play.google.com/store/apps/details?id=com.infotbm.tbm"
          }
        ]
      }
    ]
  },
  {
    "key": "boston",
    "city": "Boston",
    "aliases": [
      "boston"
    ],
    "country": "US",
    "at": [
      42.358,
      -71.06
    ],
    "networks": [
      {
        "name": "MBTA",
        "operator": "Massachusetts Bay Transportation Authority",
        "modes": [
          "metro",
          "bus",
          "train",
          "ferry"
        ],
        "url": "https://www.mbta.com/destinations/logan-airport",
        "summary": "Métro, bus, trains de banlieue et ferries de Boston.",
        "apps": [
          {
            "name": "MBTA mTicket",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/mbta-mticket/id560487958",
            "android": "https://play.google.com/store/apps/details?id=com.mbta.mobileapp"
          }
        ]
      }
    ]
  },
  {
    "key": "brasilia",
    "city": "Brasília",
    "aliases": [
      "brasilia"
    ],
    "country": "BR",
    "at": [
      -15.78,
      -47.93
    ],
    "networks": [
      {
        "name": "Metrô-DF",
        "operator": "Companhia do Metropolitano do Distrito Federal",
        "modes": [
          "metro"
        ],
        "url": "https://www.metro.df.gov.br/enderecos",
        "summary": "Le métro de Brasília, en Y vers Samambaia et Ceilândia.",
        "apps": [
          {
            "name": "Metrô DF",
            "role": "planner",
            "ios": "https://apps.apple.com/br/app/metr%C3%B4-df/id1451328757",
            "android": "https://play.google.com/store/apps/details?id=br.gov.df.metroapp"
          }
        ]
      }
    ]
  },
  {
    "key": "bratislava",
    "city": "Bratislava",
    "aliases": [
      "bratislava",
      "presbourg",
      "pressburg"
    ],
    "networks": [
      {
        "name": "MHD Bratislava (DPB) – IDS BK",
        "operator": "Dopravný podnik Bratislava, a.s. (DPB, ville de Bratislava) ; intégration tarifaire : Bratislavská integrovaná doprava, a.s. (IDS BK)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://dpb.sk/",
        "summary": "Tramways, trolleybus et bus urbains de Bratislava, intégrés au réseau régional IDS BK (un billet pour trains, bus et trams de la région).",
        "apps": [
          {
            "name": "IDS BK Cestujeme jednoduchšie",
            "role": "tickets",
            "ios": "https://apps.apple.com/sk/app/ids-bk-cestujeme-jednoduch%C5%A1ie/id1360894243",
            "android": "https://play.google.com/store/apps/details?id=com.casperise.urbi.online.bid"
          }
        ]
      }
    ]
  },
  {
    "key": "bruxelles",
    "city": "Bruxelles",
    "aliases": [
      "brussel",
      "brussels",
      "bruxelles"
    ],
    "networks": [
      {
        "name": "STIB-MIVB",
        "operator": "Société des Transports Intercommunaux de Bruxelles (STIB-MIVB)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.stib-mivb.be/home",
        "summary": "Le réseau de la STIB à Bruxelles : 4 lignes de métro, 18 lignes de tram et 53 lignes de bus, avec un seul titre de transport pour tous les modes.",
        "apps": [
          {
            "name": "STIB-MIVB",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/stib-mivb/id1325048789",
            "android": "https://play.google.com/store/apps/details?id=be.stib.mivb.mobile"
          }
        ]
      }
    ]
  },
  {
    "key": "bucarest",
    "city": "Bucarest",
    "aliases": [
      "bucarest",
      "bucharest",
      "bucuresti"
    ],
    "networks": [
      {
        "name": "STB",
        "operator": "Societatea de Transport Bucuresti STB SA",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.stbsa.ro/eng/unitati_exploatare_eng",
        "summary": "La STB exploite le réseau de surface de Bucarest : bus, tramways et trolleybus.",
        "apps": [
          {
            "name": "Info Transport București",
            "role": "planner",
            "ios": "https://apps.apple.com/ro/app/info-transport-bucharest/id1454773234",
            "android": "https://play.google.com/store/apps/details?id=ro.stbsa"
          },
          {
            "name": "Bilet TB",
            "role": "tickets",
            "ios": "https://apps.apple.com/ro/app/bilet-tb/id1642922884",
            "android": "https://play.google.com/store/apps/details?id=ro.stbsa.ticketing"
          }
        ]
      },
      {
        "name": "Metrorex",
        "operator": "Metrorex",
        "modes": [
          "metro"
        ],
        "url": "https://www.metrorex.ro/",
        "summary": "Metrorex exploite le métro de Bucarest et ses magistrales.",
        "apps": []
      }
    ]
  },
  {
    "key": "budapest",
    "city": "Budapest",
    "aliases": [
      "budapest"
    ],
    "networks": [
      {
        "name": "BKK – Budapesti Közlekedési Központ",
        "operator": "BKK (Municipalité de Budapest) ; exploitants : BKV Zrt., ArrivaBus Kft., VOLÁNBUSZ Zrt.",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://bkk.hu/en/",
        "summary": "Quatre lignes de métro, tramways, trolleybus et bus (bus de nuit numérotés en 9xx) dans toute la ville ; billets numériques via l'app BudapestGO.",
        "apps": [
          {
            "name": "BudapestGO",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/budapestgo/id916193835",
            "android": "https://play.google.com/store/apps/details?id=hu.webvalto.bkkfutar"
          }
        ]
      }
    ]
  },
  {
    "key": "buenos-aires",
    "city": "Buenos Aires",
    "aliases": [
      "buenos aires"
    ],
    "country": "AR",
    "at": [
      -34.613,
      -58.377
    ],
    "networks": [
      {
        "name": "Subte",
        "operator": "Gobierno de la Ciudad de Buenos Aires",
        "modes": [
          "metro"
        ],
        "url": "https://buenosaires.gob.ar/jefaturadegabinete/innovacion/aplicacionesmoviles/ba-subte",
        "summary": "Le métro (subte) de Buenos Aires.",
        "apps": [
          {
            "name": "BA Subte",
            "role": "planner",
            "ios": "https://apps.apple.com/ar/app/ba-subte/id702871385",
            "android": "https://play.google.com/store/apps/details?id=com.iphoideas.subte"
          }
        ]
      }
    ]
  },
  {
    "key": "calgary",
    "city": "Calgary",
    "aliases": [
      "calgary"
    ],
    "country": "CA",
    "at": [
      51.05,
      -114.085
    ],
    "networks": [
      {
        "name": "Calgary Transit",
        "operator": "The City of Calgary",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.calgary.ca/content/transit/en/home/fares---passes/my-fare.html",
        "summary": "Le CTrain et les bus de Calgary.",
        "apps": [
          {
            "name": "My Fare",
            "role": "tickets",
            "ios": "https://apps.apple.com/ca/app/my-fare/id1469349669"
          }
        ]
      }
    ]
  },
  {
    "key": "cali",
    "city": "Cali",
    "aliases": [
      "cali"
    ],
    "country": "CO",
    "at": [
      3.431,
      -76.52
    ],
    "networks": [
      {
        "name": "MIO",
        "operator": "Metro Cali S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://metrocali.gov.co/busca-rutas-mio/",
        "summary": "Le réseau de bus MIO de Cali, avec recherche d'itinéraires sur le site officiel.",
        "apps": [
          {
            "name": "Mio App",
            "role": "planner",
            "ios": "https://apps.apple.com/co/app/mio-app/id1437647799",
            "android": "https://play.google.com/store/apps/details?id=co.gov.metrocalitransporte.mio_app"
          }
        ]
      }
    ]
  },
  {
    "key": "cancun",
    "city": "Cancún",
    "aliases": [
      "cancun"
    ],
    "country": "MX",
    "at": [
      21.174,
      -86.847
    ],
    "networks": [
      {
        "name": "MOBI",
        "operator": "IMOVEQROO (Gouvernement du Quintana Roo)",
        "modes": [
          "bus"
        ],
        "url": "https://movilidaddelbienestar.org.mx/",
        "summary": "Les bus publics MOBI, sur une partie des lignes de Cancún.",
        "apps": [
          {
            "name": "MOBI App",
            "role": "both",
            "ios": "https://apps.apple.com/mx/app/mobi-app/id6773121475",
            "android": "https://play.google.com/store/apps/details?id=mx.org.movilidaddelbienestar"
          }
        ]
      }
    ]
  },
  {
    "key": "carthagene-des-indes",
    "city": "Carthagène des Indes",
    "aliases": [
      "cartagena",
      "cartagena de indias",
      "carthagene",
      "carthagene des indes"
    ],
    "country": "CO",
    "at": [
      10.398,
      -75.493
    ],
    "networks": [
      {
        "name": "Transcaribe",
        "operator": "Transcaribe S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://transcaribe.gov.co/",
        "summary": "Le réseau de bus de Carthagène : lignes principales en site propre et lignes de rabattement.",
        "apps": [
          {
            "name": "MiBus Transcaribe",
            "role": "planner",
            "ios": "https://apps.apple.com/co/app/mibus-transcaribe/id6740913227",
            "android": "https://play.google.com/store/apps/details?id=br.com.m2m.meuonibus.transcaribe"
          }
        ]
      }
    ]
  },
  {
    "key": "catane",
    "city": "Catane",
    "aliases": [
      "catane",
      "catania"
    ],
    "networks": [
      {
        "name": "AMTS Catania",
        "operator": "AMTS - Azienda Metropolitana Trasporti e Sosta Catania",
        "modes": [
          "bus"
        ],
        "url": "https://www.amts.ct.it/percorsi-e-orari",
        "summary": "Réseau de bus urbain de Catane et de quelques communes voisines, avec la navette aéroport Alibus et le bus AMTS Metro Shuttle.",
        "apps": [
          {
            "name": "AMTS Smart Ticketing",
            "role": "tickets",
            "ios": "https://apps.apple.com/it/app/amts-smart-ticketing/id6474297769",
            "android": "https://play.google.com/store/apps/details?id=it.amts.mobile.customer"
          }
        ]
      },
      {
        "name": "Metropolitana di Catania (FCE)",
        "operator": "Ferrovia Circumetnea (FCE)",
        "modes": [
          "metro"
        ],
        "url": "https://www.circumetnea.it/le-nostre-linee/",
        "summary": "Le métro de Catane, exploité par la Ferrovia Circumetnea, qui gère aussi des lignes extra-urbaines.",
        "apps": [
          {
            "name": "FCE Catania",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/fce-catania/id1640516969",
            "android": "https://play.google.com/store/apps/details?id=it.fce.mobile.customer"
          }
        ]
      }
    ]
  },
  {
    "key": "cayenne",
    "city": "Cayenne",
    "aliases": [
      "cayenne"
    ],
    "country": "GF",
    "at": [
      4.939,
      -52.335
    ],
    "networks": [
      {
        "name": "Agglo'bus",
        "operator": "CACL",
        "modes": [
          "bus"
        ],
        "url": "https://www.cacl-guyane.fr/actualites-etiquette/transport-en-commun/",
        "summary": "Les bus de l'agglomération de Cayenne.",
        "apps": [
          {
            "name": "SMART MOOV",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/smart-moov/id6596763717",
            "android": "https://play.google.com/store/apps/details?id=prod.maasify.cayenne"
          },
          {
            "name": "Smart Pass",
            "role": "tickets",
            "ios": "https://apps.apple.com/fr/app/smart-pass/id1480510789",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.guyane"
          }
        ]
      }
    ]
  },
  {
    "key": "charleroi",
    "city": "Charleroi",
    "aliases": [
      "charleroi"
    ],
    "networks": [
      {
        "name": "TEC Charleroi",
        "operator": "Opérateur de Transport de Wallonie (TEC)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.letec.be/View/Plans_du_reseau/1068",
        "summary": "Le réseau TEC de Charleroi : lignes de métro léger M1 à M4 et lignes de bus urbaines, dont les navettes Aérobus vers l'aéroport.",
        "apps": [
          {
            "name": "TEC",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/tec/id1438618535",
            "android": "https://play.google.com/store/apps/details?id=be.otw.tecmobile"
          }
        ]
      }
    ]
  },
  {
    "key": "chicago",
    "city": "Chicago",
    "aliases": [
      "chicago"
    ],
    "country": "US",
    "at": [
      41.85,
      -87.65
    ],
    "networks": [
      {
        "name": "CTA",
        "operator": "Chicago Transit Authority",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.transitchicago.com/airports/",
        "summary": "Le métro « L » et les bus de Chicago.",
        "apps": [
          {
            "name": "Ventra",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/ventra/id1005645256",
            "android": "https://play.google.com/store/apps/details?id=com.ventrachicago.riderapp"
          }
        ]
      }
    ]
  },
  {
    "key": "chisinau",
    "city": "Chișinău",
    "aliases": [
      "chisinau",
      "kichinev",
      "kishinev"
    ],
    "networks": [
      {
        "name": "RTEC",
        "operator": "Regia Transport Electric Chișinău (RTEC)",
        "modes": [
          "bus"
        ],
        "url": "https://rtec.md/",
        "summary": "La RTEC exploite le réseau de trolleybus de Chișinău, y compris la ligne 30 vers l'aéroport international.",
        "apps": []
      },
      {
        "name": "Parcul Urban de Autobuze (Autourban)",
        "operator": "Întreprinderea Municipală Parcul Urban de Autobuze",
        "modes": [
          "bus"
        ],
        "url": "https://autourban.md/en/despre-noi",
        "summary": "L'entreprise municipale Parcul Urban de Autobuze exploite les lignes de bus urbaines et suburbaines de Chișinău.",
        "apps": []
      }
    ]
  },
  {
    "key": "ciudad-de-panama",
    "city": "Ciudad de Panamá",
    "aliases": [
      "ciudad de panama",
      "panama",
      "panama city",
      "ville de panama"
    ],
    "country": "PA",
    "at": [
      8.994,
      -79.52
    ],
    "networks": [
      {
        "name": "Metro de Panamá",
        "operator": "Metro de Panamá S.A.",
        "modes": [
          "metro"
        ],
        "url": "https://elmetrodepanama.com/todo-listo-para-la-puesta-en-operacion-del-ramal-linea-2/",
        "summary": "Le métro de Panama, avec un embranchement de la ligne 2 jusqu'à l'aéroport de Tocumen.",
        "apps": []
      },
      {
        "name": "MiBus",
        "operator": "Transporte Masivo de Panamá S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.mibus.com.pa/",
        "summary": "Les bus urbains de Panama.",
        "apps": [
          {
            "name": "MiBus Maps Panamá",
            "role": "planner",
            "ios": "https://apps.apple.com/do/app/mibus-maps-panam%C3%A1/id1389808925",
            "android": "https://play.google.com/store/apps/details?id=com.mibus.bis"
          }
        ]
      }
    ]
  },
  {
    "key": "cologne-bonn",
    "city": "Cologne-Bonn",
    "aliases": [
      "bonn",
      "cologne",
      "cologne-bonn",
      "koeln",
      "koln"
    ],
    "networks": [
      {
        "name": "KVB",
        "operator": "Kölner Verkehrs-Betriebe AG",
        "modes": [
          "tram",
          "metro",
          "bus"
        ],
        "url": "https://www.kvb.koeln/unternehmen/die_kvb/index.html",
        "summary": "La KVB exploite le métro léger (Stadtbahn, dont une partie souterraine) et les bus de Cologne, avec des lignes vers Bonn et Frechen.",
        "apps": [
          {
            "name": "KVB-App",
            "role": "both",
            "ios": "https://apps.apple.com/de/app/kvb-app/id1441639226",
            "android": "https://play.google.com/store/apps/details?id=koeln.kvb.ticket.app"
          }
        ]
      },
      {
        "name": "SWB Bus und Bahn",
        "operator": "Stadtwerke Bonn (SWB Bus und Bahn)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.swb-busundbahn.de/index.php",
        "summary": "SWB Bus und Bahn exploite les bus, le métro léger (Stadtbahn) et le tramway de Bonn.",
        "apps": [
          {
            "name": "SWB easy.GO",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/swb-easy-go/id498927125",
            "android": "https://play.google.com/store/apps/details?id=de.easygo.swb"
          },
          {
            "name": "BONNmobil",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=de.baumgardt.bonnmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "copenhague",
    "city": "Copenhague",
    "aliases": [
      "copenhagen",
      "copenhague",
      "kobenhavn"
    ],
    "networks": [
      {
        "name": "Metro de Copenhague",
        "operator": "Metroselskabet",
        "modes": [
          "metro"
        ],
        "url": "https://m.dk/en/?direct=1",
        "summary": "Le métro de Copenhague compte 4 lignes (M1 à M4), dont la M2 vers l'aéroport.",
        "apps": []
      },
      {
        "name": "DOT – Din Offentlige Transport",
        "operator": "DOT (partenariat DSB, Metro et Movia)",
        "modes": [
          "bus",
          "train",
          "metro"
        ],
        "url": "https://dinoffentligetransport.dk/en/changeapp",
        "summary": "DOT réunit les bus, trains et métro de Copenhague et du Seeland ; l'app DOT Billetter a fermé fin 2025 au profit de Rejsebillet.",
        "apps": [
          {
            "name": "Rejsebillet",
            "role": "tickets",
            "ios": "https://apps.apple.com/dk/app/rejsebillet/id1664432486",
            "android": "https://play.google.com/store/apps/details?id=dk.rejsekort.rejsebillet"
          },
          {
            "name": "rejsekort",
            "role": "tickets",
            "android": "https://play.google.com/store/apps/details?id=dk.rejsekort.digitalrejsekort"
          }
        ]
      }
    ]
  },
  {
    "key": "cordoba",
    "city": "Córdoba",
    "aliases": [
      "cordoba"
    ],
    "country": "AR",
    "at": [
      -31.406,
      -64.189
    ],
    "networks": [
      {
        "name": "Transporte urbano de Córdoba",
        "operator": "Municipalidad de Córdoba",
        "modes": [
          "bus"
        ],
        "url": "https://turismo.cordoba.gob.ar/servicios-de-transporte-y-movilidad-en-la-ciudad-de-cordoba/",
        "summary": "Les bus et trolleybus de Córdoba, dont l'Aerobus de l'aéroport.",
        "apps": [
          {
            "name": "Tu Bondi Cba",
            "role": "planner",
            "ios": "https://apps.apple.com/ar/app/tu-bondi-cba/id1644625643",
            "android": "https://play.google.com/store/apps/details?id=com.twa_cbaciudad.app"
          }
        ]
      }
    ]
  },
  {
    "key": "cracovie",
    "city": "Cracovie",
    "aliases": [
      "cracovie",
      "cracow",
      "krakow"
    ],
    "networks": [
      {
        "name": "KMK – Komunikacja Miejska w Krakowie (MPK Kraków)",
        "operator": "Zarząd Transportu Publicznego (ZTP) Kraków ; exploité par MPK S.A. w Krakowie (et Mobilis pour une partie des bus)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://mpk.krakow.pl/rozklady-jazdy",
        "summary": "Tramways et bus de Cracovie : horaires, planificateur d'itinéraire et positions des véhicules en direct sur le site de MPK.",
        "apps": [
          {
            "name": "mobilna KKM",
            "role": "tickets",
            "ios": "https://apps.apple.com/pl/app/mobilna-kkm/id1549872541",
            "android": "https://play.google.com/store/apps/details?id=pl.krakow.kkm.m"
          }
        ]
      }
    ]
  },
  {
    "key": "curitiba",
    "city": "Curitiba",
    "aliases": [
      "curitiba"
    ],
    "country": "BR",
    "at": [
      -25.428,
      -49.273
    ],
    "networks": [
      {
        "name": "Rede Integrada de Transporte (URBS)",
        "operator": "URBS",
        "modes": [
          "bus"
        ],
        "url": "https://www.urbs.curitiba.pr.gov.br/portal/horario-de-onibus/",
        "summary": "Les bus de Curitiba : lignes et horaires sur le site de l'URBS.",
        "apps": []
      }
    ]
  },
  {
    "key": "dallas",
    "city": "Dallas",
    "aliases": [
      "dallas"
    ],
    "country": "US",
    "at": [
      32.783,
      -96.807
    ],
    "networks": [
      {
        "name": "DART",
        "operator": "Dallas Area Rapid Transit",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.dart.org/Airports",
        "summary": "Le métro léger et les bus de Dallas.",
        "apps": [
          {
            "name": "GoPass",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/gopass/id673970506"
          }
        ]
      }
    ]
  },
  {
    "key": "denver",
    "city": "Denver",
    "aliases": [
      "denver"
    ],
    "country": "US",
    "at": [
      39.739,
      -104.985
    ],
    "networks": [
      {
        "name": "RTD",
        "operator": "Regional Transportation District",
        "modes": [
          "bus",
          "train"
        ],
        "url": "https://www.rtd-denver.com/community/news/2026/rtd-celebrates-10-years-of-a-line-service",
        "summary": "Bus et trains de la région de Denver.",
        "apps": [
          {
            "name": "RTD MyRide",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/rtd-myride/id1302195466",
            "android": "https://play.google.com/store/apps/details?id=com.justride.rtddenver"
          }
        ]
      }
    ]
  },
  {
    "key": "dublin",
    "city": "Dublin",
    "aliases": [
      "baile atha cliath",
      "dublin"
    ],
    "networks": [
      {
        "name": "Transport for Ireland (Dublin Bus, Luas, DART)",
        "operator": "National Transport Authority (TFI)",
        "modes": [
          "bus",
          "tram",
          "train"
        ],
        "url": "https://www.transportforireland.ie/plan-a-journey/network-maps/dublin-area-train-tram-services/",
        "summary": "Transport for Ireland regroupe à Dublin les bus (Dublin Bus, Go-Ahead Ireland), le tramway Luas et le train DART, avec la carte Leap.",
        "apps": [
          {
            "name": "TFI Live",
            "role": "planner",
            "ios": "https://apps.apple.com/ie/app/tfi-live/id1581820088",
            "android": "https://play.google.com/store/apps/details?id=com.trapezegroup.TFILive.nta"
          }
        ]
      }
    ]
  },
  {
    "key": "dubrovnik",
    "city": "Dubrovnik",
    "aliases": [
      "dubrovnik",
      "ragusa",
      "raguse"
    ],
    "networks": [
      {
        "name": "Libertas Dubrovnik",
        "operator": "Libertas-Dubrovnik d.o.o.",
        "modes": [
          "bus"
        ],
        "url": "https://www.libertasdubrovnik.hr/en/bus-transport",
        "summary": "Bus urbains et suburbains de Dubrovnik et des communes voisines (Župa dubrovačka, Konavle/Cavtat, Dubrovačko primorje, Ston).",
        "apps": [
          {
            "name": "Libertas App",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/libertas-app/id6460891309",
            "android": "https://play.google.com/store/apps/details?id=com.enumsoftware.libertasapp"
          }
        ]
      }
    ]
  },
  {
    "key": "dusseldorf",
    "city": "Düsseldorf",
    "aliases": [
      "duesseldorf",
      "dusseldorf"
    ],
    "networks": [
      {
        "name": "Rheinbahn",
        "operator": "Rheinbahn AG",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.rheinbahn.de/fahren/verbindungen/netzplaene",
        "summary": "La Rheinbahn exploite le métro léger (Stadtbahn/U-Bahn), le tramway et les bus de Düsseldorf ; la ligne U80 relie la gare centrale à l'aéroport.",
        "apps": [
          {
            "name": "Rheinbahn App & eezy.nrw",
            "role": "both",
            "ios": "https://apps.apple.com/de/app/rheinbahn-app-eezy-nrw/id1583017950",
            "android": "https://play.google.com/store/apps/details?id=mentz.net.rheinbahn_journey_planner"
          }
        ]
      }
    ]
  },
  {
    "key": "edimbourg",
    "city": "Édimbourg",
    "aliases": [
      "edimbourg",
      "edinburgh"
    ],
    "networks": [
      {
        "name": "Lothian Buses / Edinburgh Trams",
        "operator": "Lothian Buses et Edinburgh Trams",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.lothianbuses.com/about-us/",
        "summary": "Lothian Buses et Edinburgh Trams assurent les bus et le tramway d'Édimbourg (dont la desserte de l'aéroport).",
        "apps": [
          {
            "name": "Bus & Tram",
            "role": "both",
            "ios": "https://apps.apple.com/gb/app/bus-tram/id6468092588",
            "android": "https://play.google.com/store/apps/details?id=travel.ticketless.app.lothian"
          }
        ]
      }
    ]
  },
  {
    "key": "edmonton",
    "city": "Edmonton",
    "aliases": [
      "edmonton"
    ],
    "country": "CA",
    "at": [
      53.55,
      -113.469
    ],
    "networks": [
      {
        "name": "Edmonton Transit Service",
        "operator": "City of Edmonton",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.edmonton.ca/ets/edmonton-international-airport",
        "summary": "Le LRT et les bus d'Edmonton.",
        "apps": []
      }
    ]
  },
  {
    "key": "eindhoven",
    "city": "Eindhoven",
    "aliases": [
      "eindhoven"
    ],
    "networks": [
      {
        "name": "Hermes (Bravo)",
        "operator": "Hermes (Transdev), sous la marque Bravo de la province du Brabant",
        "modes": [
          "bus"
        ],
        "url": "https://www.hermes.nl/nl/nieuws/hermes-rijdt-door-in-zuidoost-brabant-tot-de-zomer-van-2029",
        "summary": "Hermes exploite les bus urbains d'Eindhoven (lignes 2 à 10, 12 et 14 à 17) et les bus régionaux du sud-est du Brabant sous la marque Bravo.",
        "apps": [
          {
            "name": "Hermes OV",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/hermes-ov/id623491684",
            "android": "https://play.google.com/store/apps/details?id=com.equatior.hermes"
          }
        ]
      }
    ]
  },
  {
    "key": "faro",
    "city": "Faro",
    "aliases": [
      "faro"
    ],
    "networks": [
      {
        "name": "Próximo – Transportes Urbanos de Faro",
        "modes": [
          "bus"
        ],
        "url": "https://www.proximo.pt/pt/schedule/circuito-2/",
        "summary": "Les bus urbains de Faro, avec horaires par ligne et informations en temps réel sur le site.",
        "apps": []
      }
    ]
  },
  {
    "key": "florence",
    "city": "Florence",
    "aliases": [
      "firenze",
      "florence"
    ],
    "networks": [
      {
        "name": "Autolinee Toscane (at bus)",
        "operator": "Autolinee Toscane S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.at-bus.it/it/linee-e-orari/firenze",
        "summary": "Bus urbains de Florence ; le même billet Autolinee Toscane est valable dans les bus et le tramway.",
        "apps": [
          {
            "name": "at bus",
            "role": "both",
            "ios": "https://apps.apple.com/it/app/at-bus/id1636455849",
            "android": "https://play.google.com/store/apps/details?id=com.ratp.toscane"
          }
        ]
      },
      {
        "name": "Tramvia di Firenze",
        "operator": "GEST S.p.A.",
        "modes": [
          "tram"
        ],
        "url": "https://en.gestramvia.com/orari",
        "summary": "Tramway de Florence : ligne T1 (Villa Costanza à Scandicci – Careggi Ospedale) et ligne T2 (aéroport de Peretola – San Marco Università).",
        "apps": []
      }
    ]
  },
  {
    "key": "florianopolis",
    "city": "Florianópolis",
    "aliases": [
      "florianopolis"
    ],
    "country": "BR",
    "at": [
      -27.597,
      -48.549
    ],
    "networks": [
      {
        "name": "Consórcio Fênix",
        "operator": "Consórcio Fênix",
        "modes": [
          "bus"
        ],
        "url": "https://www.consorciofenix.com.br/horarios",
        "summary": "Les bus de Florianópolis : horaires officiels.",
        "apps": [
          {
            "name": "Floripa no Ponto 2.0",
            "role": "both",
            "ios": "https://apps.apple.com/au/app/floripa-no-ponto-2-0/id1659716692",
            "android": "https://play.google.com/store/apps/details?id=br.mobilibus.floripanoponto"
          }
        ]
      }
    ]
  },
  {
    "key": "fort-de-france",
    "city": "Fort-de-France",
    "aliases": [
      "fort de france"
    ],
    "country": "MQ",
    "at": [
      14.6,
      -61.067
    ],
    "networks": [
      {
        "name": "Martinique Transport",
        "operator": "Martinique Transport",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.martiniquetransport.mq/",
        "summary": "Les bus (dont le TCSP, bus en site propre) et les navettes maritimes de Martinique.",
        "apps": [
          {
            "name": "Martinique Mobilités",
            "role": "planner",
            "ios": "https://apps.apple.com/fr/app/martinique-mobilit%C3%A9s/id1606131591",
            "android": "https://play.google.com/store/apps/details?id=mq.martinique.rtm"
          }
        ]
      }
    ]
  },
  {
    "key": "fortaleza",
    "city": "Fortaleza",
    "aliases": [
      "fortaleza"
    ],
    "country": "BR",
    "at": [
      -3.717,
      -38.543
    ],
    "networks": [
      {
        "name": "Metrofor",
        "operator": "Companhia Cearense de Transportes Metropolitanos",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://www.metrofor.ce.gov.br/sistema-metroviario/",
        "summary": "Le métro et les VLT (trains légers) de Fortaleza.",
        "apps": [
          {
            "name": "Metrofor App",
            "role": "planner",
            "ios": "https://apps.apple.com/br/app/metrofor-app/id1660096571",
            "android": "https://play.google.com/store/apps/details?id=br.gov.ce.metrofor.app"
          }
        ]
      }
    ]
  },
  {
    "key": "francfort",
    "city": "Francfort",
    "aliases": [
      "francfort",
      "frankfurt",
      "frankfurt am main"
    ],
    "networks": [
      {
        "name": "traffiQ / RMV",
        "operator": "traffiQ (U-Bahn et tram exploités par VGF), dans le Rhein-Main-Verkehrsverbund (RMV)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.traffiq.de/index.html",
        "summary": "traffiQ organise l'ensemble des bus et trains urbains de Francfort ; le métro (U-Bahn) et le tramway sont exploités par la VGF.",
        "apps": [
          {
            "name": "RMVgo",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/rmvgo/id1621720603",
            "android": "https://play.google.com/store/apps/details?id=com.cubic.rmvgo"
          }
        ]
      }
    ]
  },
  {
    "key": "geneve",
    "city": "Genève",
    "aliases": [
      "geneve",
      "genf",
      "ginevra"
    ],
    "networks": [
      {
        "name": "tpg",
        "operator": "Transports publics genevois",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.tpg.ch/de",
        "summary": "Le réseau des Transports publics genevois : 74 lignes, dont 5 de tram, 6 de trolleybus et 63 de bus, plus le réseau de nuit Noctambus et des lignes transfrontalières vers la France.",
        "apps": [
          {
            "name": "tpg+",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/tpg/id1449846800",
            "android": "https://play.google.com/store/apps/details?id=ch.tpg.boldor"
          },
          {
            "name": "tpg",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/tpg/id421132153",
            "android": "https://play.google.com/store/apps/details?id=ch.tpg.android"
          }
        ]
      }
    ]
  },
  {
    "key": "goteborg",
    "city": "Göteborg",
    "aliases": [
      "goteborg",
      "gothenburg"
    ],
    "networks": [
      {
        "name": "Västtrafik",
        "operator": "Västtrafik AB",
        "modes": [
          "tram",
          "bus",
          "ferry",
          "train"
        ],
        "url": "https://www.vasttrafik.se/",
        "summary": "Västtrafik gère les tramways, bus, bateaux et trains de Göteborg et de la région Västra Götaland.",
        "apps": [
          {
            "name": "Västtrafik To Go",
            "role": "both",
            "ios": "https://apps.apple.com/se/app/v%C3%A4sttrafik-to-go/id424903083",
            "android": "https://play.google.com/store/apps/details?id=com.vaesttrafik.vaesttrafik"
          }
        ]
      }
    ]
  },
  {
    "key": "guadalajara",
    "city": "Guadalajara",
    "aliases": [
      "guadalajara"
    ],
    "country": "MX",
    "at": [
      20.677,
      -103.347
    ],
    "networks": [
      {
        "name": "SITEUR (Mi Tren / Mi Macro)",
        "operator": "Sistema de Tren Eléctrico Urbano (Gouvernement du Jalisco)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.siteur.gob.mx/index.php/sistemas-de-transporte/mi-transporte-tren-ligero",
        "summary": "Le train léger (lignes 1 à 4) et les bus en site propre Mi Macro de Guadalajara.",
        "apps": []
      }
    ]
  },
  {
    "key": "guatemala",
    "city": "Guatemala Ciudad",
    "aliases": [
      "ciudad de guatemala",
      "guatemala",
      "guatemala city",
      "guatemala ciudad"
    ],
    "country": "GT",
    "at": [
      14.641,
      -90.513
    ],
    "networks": [
      {
        "name": "Transmetro",
        "operator": "Municipalidad de Guatemala",
        "modes": [
          "bus"
        ],
        "url": "https://www.muniguate.com/movilidadurbana/linea-1/",
        "summary": "Les bus en site propre Transmetro de la ville de Guatemala.",
        "apps": [
          {
            "name": "MuniGuate 2.0",
            "role": "planner",
            "ios": "https://apps.apple.com/gt/app/muniguate-2-0/id1458306702"
          }
        ]
      }
    ]
  },
  {
    "key": "guayaquil",
    "city": "Guayaquil",
    "aliases": [
      "guayaquil"
    ],
    "country": "EC",
    "at": [
      -2.196,
      -79.886
    ],
    "networks": [
      {
        "name": "Metrovía",
        "operator": "ATM Guayaquil (autorité)",
        "modes": [
          "bus"
        ],
        "url": "https://atm.gob.ec/wp-content/uploads/2026/09/Metrovia-Mapa-Actualizado-Semi-Geografico-del-Sistema-Metrovia-2026_G.pdf",
        "summary": "Les bus en site propre de la Metrovía (plan officiel 2026).",
        "apps": []
      }
    ]
  },
  {
    "key": "halifax",
    "city": "Halifax",
    "aliases": [
      "halifax"
    ],
    "country": "CA",
    "at": [
      44.643,
      -63.577
    ],
    "networks": [
      {
        "name": "Halifax Transit",
        "operator": "Halifax Regional Municipality",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.halifax.ca/transportation/halifax-transit/routes-schedules",
        "summary": "Bus et ferries d'Halifax.",
        "apps": [
          {
            "name": "HFXGO Transit Passes",
            "role": "tickets",
            "ios": "https://apps.apple.com/ca/app/hfxgo-transit-passes/id6467422156",
            "android": "https://play.google.com/store/apps/details?id=com.justride.halifax"
          }
        ]
      }
    ]
  },
  {
    "key": "hambourg",
    "city": "Hambourg",
    "aliases": [
      "hambourg",
      "hamburg"
    ],
    "networks": [
      {
        "name": "HOCHBAHN (réseau hvv)",
        "operator": "Hamburger Hochbahn AG",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.hochbahn.de/en/transport",
        "summary": "La Hochbahn exploite les 4 lignes de métro (U1 à U4) et plus d'une centaine de lignes de bus de Hambourg, au sein du réseau tarifaire hvv.",
        "apps": [
          {
            "name": "hvv switch",
            "role": "both",
            "ios": "https://apps.apple.com/de/app/hvv-switch-tickets-sharing/id1489283392",
            "android": "https://play.google.com/store/apps/details?id=de.hochbahn.hvvswitch"
          }
        ]
      }
    ]
  },
  {
    "key": "helsinki",
    "city": "Helsinki",
    "aliases": [
      "helsingfors",
      "helsinki"
    ],
    "networks": [
      {
        "name": "HSL",
        "operator": "Helsingin seudun liikenne (HSL)",
        "modes": [
          "bus",
          "tram",
          "metro",
          "train",
          "ferry"
        ],
        "url": "https://www.hsl.fi/en/travelling/visitors",
        "summary": "HSL gère les bus, tramways, métro, trains de banlieue et ferries (dont Suomenlinna) de la région d'Helsinki, avec un billet unique.",
        "apps": [
          {
            "name": "HSL",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/hsl/id1340229182",
            "android": "https://play.google.com/store/apps/details?id=fi.hsl.app"
          }
        ]
      }
    ]
  },
  {
    "key": "honolulu",
    "city": "Honolulu",
    "aliases": [
      "honolulu",
      "waikiki"
    ],
    "country": "US",
    "at": [
      21.307,
      -157.858
    ],
    "networks": [
      {
        "name": "TheBus",
        "operator": "City and County of Honolulu (Oahu Transit Services)",
        "modes": [
          "bus"
        ],
        "url": "https://www.thebus.org/Route/Routes.asp",
        "summary": "Les bus de l'île d'Oahu.",
        "apps": [
          {
            "name": "DaBus2 - The Oahu Bus App",
            "role": "planner",
            "ios": "https://apps.apple.com/mx/app/dabus2-the-oahu-bus-app/id1117179614",
            "android": "https://play.google.com/store/apps/details?id=gov.honolulu.dabus2"
          }
        ]
      },
      {
        "name": "Skyline",
        "operator": "City and County of Honolulu",
        "modes": [
          "metro"
        ],
        "url": "https://www.honolulu.gov/dts/skyline/skyline-and-airport/",
        "summary": "Le train automatique Skyline dessert l'aéroport mais pas encore Waikiki.",
        "apps": []
      }
    ]
  },
  {
    "key": "houston",
    "city": "Houston",
    "aliases": [
      "houston"
    ],
    "country": "US",
    "at": [
      29.763,
      -95.363
    ],
    "networks": [
      {
        "name": "METRO",
        "operator": "Metropolitan Transit Authority of Harris County",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.ridemetro.org/riding-metro/transit-services/overview",
        "summary": "Les bus et trains de Houston.",
        "apps": [
          {
            "name": "RideMETRO",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/ridemetro/id532621754",
            "android": "https://play.google.com/store/apps/details?id=com.ridemetro.houstontrip"
          }
        ]
      }
    ]
  },
  {
    "key": "istanbul",
    "city": "Istanbul",
    "aliases": [
      "istanbul"
    ],
    "networks": [
      {
        "name": "Metro İstanbul",
        "operator": "Metro İstanbul San. ve Tic. A.Ş.",
        "modes": [
          "metro",
          "tram",
          "funicular"
        ],
        "url": "https://www.metro.istanbul/",
        "summary": "Metro İstanbul exploite les lignes de métro (M1 à M9), de tramway, les funiculaires et les téléphériques d'Istanbul.",
        "apps": [
          {
            "name": "Metro İstanbul",
            "role": "planner",
            "ios": "https://apps.apple.com/tr/app/metro-i-stanbul/id570644574",
            "android": "https://play.google.com/store/apps/details?id=com.spexco.flexcoder.ulasim.activities"
          },
          {
            "name": "İstanbulkart - Dijital Hesabım (İstanbulkart Mobil)",
            "role": "tickets",
            "ios": "https://apps.apple.com/tr/app/i-stanbulkart-dijital-hesab%C4%B1m/id1352307391",
            "android": "https://play.google.com/store/apps/details?id=com.belbim.istanbulkart"
          }
        ]
      },
      {
        "name": "İETT",
        "operator": "İETT (İstanbul Elektrik Tramvay ve Tünel İşletmeleri Genel Müdürlüğü)",
        "modes": [
          "bus"
        ],
        "url": "https://iett.istanbul/icerik/Metrobus-Lines",
        "summary": "L'İETT exploite les bus et le Metrobüs d'Istanbul.",
        "apps": [
          {
            "name": "Otobüsüm Nerede",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/otob%C3%BCs%C3%BCm-nerede/id1600651996",
            "android": "https://play.google.com/store/apps/details?id=com.iett.otobusumnerede"
          }
        ]
      }
    ]
  },
  {
    "key": "la-havane",
    "city": "La Havane",
    "aliases": [
      "havana",
      "la habana",
      "la havane"
    ],
    "country": "CU",
    "at": [
      23.133,
      -82.383
    ],
    "networks": [
      {
        "name": "Empresa Provincial de Transporte de La Habana",
        "operator": "Empresa Provincial de Transporte de La Habana",
        "modes": [
          "bus"
        ],
        "url": "https://www.lahabana.gob.cu/entity_detalles/es/24/empresa-provinicial-del-transporte-de-la-habana",
        "summary": "Les bus urbains de La Havane.",
        "apps": []
      }
    ]
  },
  {
    "key": "la-nouvelle-orleans",
    "city": "La Nouvelle-Orléans",
    "aliases": [
      "la nouvelle orleans",
      "new orleans",
      "nouvelle orleans"
    ],
    "country": "US",
    "at": [
      29.955,
      -90.075
    ],
    "networks": [
      {
        "name": "RTA",
        "operator": "New Orleans Regional Transit Authority",
        "modes": [
          "bus",
          "tram",
          "ferry"
        ],
        "url": "https://www.norta.com/servicechange",
        "summary": "Bus, tramways et ferries de La Nouvelle-Orléans.",
        "apps": [
          {
            "name": "Le Pass",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/rta-le-pass/id1628335040",
            "android": "https://play.google.com/store/apps/details?id=com.norta.lepass"
          }
        ]
      }
    ]
  },
  {
    "key": "la-paz",
    "city": "La Paz",
    "aliases": [
      "la paz"
    ],
    "country": "BO",
    "at": [
      -16.5,
      -68.15
    ],
    "networks": [
      {
        "name": "Mi Teleférico",
        "operator": "Empresa Estatal de Transporte por Cable Mi Teleférico",
        "modes": [
          "funicular"
        ],
        "url": "https://www.miteleferico.bo/",
        "summary": "Le réseau de téléphériques urbains de La Paz et El Alto : dix lignes.",
        "apps": [
          {
            "name": "Mi Teleférico",
            "role": "planner",
            "ios": "https://apps.apple.com/bo/app/mi-telef%C3%A9rico/id1322097850"
          },
          {
            "name": "Yala Mi Teleférico",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/yala-mi-telef%C3%A9rico/id1557459355",
            "android": "https://play.google.com/store/apps/details?id=bo.miteleferico.mobiletelefericovirtual"
          }
        ]
      }
    ]
  },
  {
    "key": "larnaca",
    "city": "Larnaca",
    "aliases": [
      "larnaca",
      "larnaka"
    ],
    "networks": [
      {
        "name": "Cyprus Public Transport (CPT)",
        "operator": "Cyprus Public Transport Services and Operations Ltd",
        "modes": [
          "bus"
        ],
        "url": "https://publictransport.com.cy/whoweare/page/who-we-are",
        "summary": "Cyprus Public Transport exploite depuis 2020 le réseau de bus de Nicosie et de Larnaca.",
        "apps": [
          {
            "name": "Pame App",
            "role": "both",
            "ios": "https://apps.apple.com/cy/app/pame-app/id1517815656",
            "android": "https://play.google.com/store/apps/details?id=app.meep.cyprus.pame"
          },
          {
            "name": "Cyprus Bus",
            "role": "planner",
            "ios": "https://apps.apple.com/cy/app/cyprus-bus/id1384885081",
            "android": "https://play.google.com/store/apps/details?id=com.gmv.cyprusbus2"
          }
        ]
      }
    ]
  },
  {
    "key": "las-vegas",
    "city": "Las Vegas",
    "aliases": [
      "las vegas",
      "vegas"
    ],
    "country": "US",
    "at": [
      36.175,
      -115.137
    ],
    "networks": [
      {
        "name": "RTC",
        "operator": "Regional Transportation Commission of Southern Nevada",
        "modes": [
          "bus"
        ],
        "url": "https://www.rtcsnv.com/transit/routes/",
        "summary": "Les bus de Las Vegas, dont les lignes du Strip et du centre.",
        "apps": [
          {
            "name": "rideRTC",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/ridertc/id909691507",
            "android": "https://play.google.com/store/apps/details?id=com.rtcsnv.rideRTC"
          }
        ]
      }
    ]
  },
  {
    "key": "lille",
    "city": "Lille",
    "aliases": [
      "lille",
      "rijsel"
    ],
    "networks": [
      {
        "name": "ilévia",
        "operator": "Métropole Européenne de Lille (exploité par Keolis Lille Métropole)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.ilevia.fr/?noredirection=true",
        "summary": "Le réseau ilévia de la Métropole Européenne de Lille : 2 lignes de métro, 2 lignes de tramway (R et T) vers Roubaix et Tourcoing, et des lignes de bus.",
        "apps": [
          {
            "name": "ilévia",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/il%C3%A9via/id429143032",
            "android": "https://play.google.com/store/apps/details?id=com.transpole.mobi"
          }
        ]
      }
    ]
  },
  {
    "key": "lima",
    "city": "Lima",
    "aliases": [
      "lima"
    ],
    "country": "PE",
    "at": [
      -12.043,
      -77.028
    ],
    "networks": [
      {
        "name": "Línea 1 del Metro de Lima",
        "operator": "Tren Urbano de Lima S.A.",
        "modes": [
          "metro"
        ],
        "url": "https://www.lineauno.pe/",
        "summary": "La ligne 1 du métro de Lima.",
        "apps": [
          {
            "name": "Línea 1 del Metro de Lima",
            "role": "both",
            "ios": "https://apps.apple.com/pe/app/l%C3%ADnea-1-del-metro-de-lima/id6743181228",
            "android": "https://play.google.com/store/apps/details?id=com.lineauno.pe"
          }
        ]
      },
      {
        "name": "Metropolitano",
        "operator": "Autoridad de Transporte Urbano para Lima y Callao (ATU)",
        "modes": [
          "bus"
        ],
        "url": "https://www.atu.gob.pe/metropolitano/",
        "summary": "Les bus en site propre Metropolitano.",
        "apps": [
          {
            "name": "ATU Destino",
            "role": "planner",
            "ios": "https://apps.apple.com/pe/app/atu-destino/id6462346173"
          }
        ]
      },
      {
        "name": "AeroDirecto",
        "operator": "Autoridad de Transporte Urbano para Lima y Callao (ATU)",
        "modes": [
          "bus"
        ],
        "url": "https://www.gob.pe/institucion/atu/campa%C3%B1as/104650-rutas-del-aerodirecto",
        "summary": "Les bus AeroDirecto de l'aéroport Jorge Chávez.",
        "apps": []
      }
    ]
  },
  {
    "key": "ljubljana",
    "city": "Ljubljana",
    "aliases": [
      "laibach",
      "ljubljana"
    ],
    "networks": [
      {
        "name": "LPP – Ljubljanski potniški promet",
        "operator": "LPP d.o.o. (Javni holding Ljubljana)",
        "modes": [
          "bus"
        ],
        "url": "https://ljubljana.si/en/ljubljana-for-you/transport-in-ljubljana/ljubljana-public-transport",
        "summary": "Bus urbains de Ljubljana et de ses environs ; paiement par carte sans contact Urbana ou via l'app Urbana, correspondances dans les 90 minutes.",
        "apps": [
          {
            "name": "Urbana",
            "role": "both",
            "ios": "https://apps.apple.com/si/app/urbana/id1608543324",
            "android": "https://play.google.com/store/apps/details?id=com.margento.urbanaplus"
          }
        ]
      }
    ]
  },
  {
    "key": "los-angeles",
    "city": "Los Angeles",
    "aliases": [
      "los angeles"
    ],
    "country": "US",
    "at": [
      34.052,
      -118.244
    ],
    "networks": [
      {
        "name": "LA Metro",
        "operator": "Los Angeles County Metropolitan Transportation Authority",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.metro.net/riding/airport-routes/",
        "summary": "Le métro (lignes ferrées) et les bus du comté de Los Angeles.",
        "apps": [
          {
            "name": "LA Metro - Official",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/la-metro-official/id6759013582"
          },
          {
            "name": "TAP LA",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/tap-la/id1505839730",
            "android": "https://play.google.com/store/apps/details?id=net.metro.taprider"
          }
        ]
      }
    ]
  },
  {
    "key": "luxembourg",
    "city": "Luxembourg",
    "aliases": [
      "letzebuerg",
      "luxembourg",
      "luxemburg"
    ],
    "networks": [
      {
        "name": "AVL",
        "operator": "Ville de Luxembourg (Autobus de la Ville de Luxembourg)",
        "modes": [
          "bus"
        ],
        "url": "https://www.vdl.lu/en/getting-around/bus/routes-and-maps/luxembourg-city-buses",
        "summary": "Le réseau de bus de la Ville de Luxembourg : 30 lignes régulières, dont 21 exploitées directement par les AVL, plus des lignes de nuit, reliant chaque quartier à la Gare ou à la Ville-Haute.",
        "apps": [
          {
            "name": "Mobilitéit (ex-mobiliteit.lu)",
            "role": "planner",
            "ios": "https://apps.apple.com/lu/app/mobiliteit-lu/id434829995",
            "android": "https://play.google.com/store/apps/details?id=de.hafas.android.cdt"
          }
        ]
      },
      {
        "name": "Luxtram",
        "operator": "Luxtram",
        "modes": [
          "tram"
        ],
        "url": "https://www.luxtram.lu/a-propos-de-luxtram/",
        "summary": "Une ligne de tramway de 16 km et 24 stations, de Luxexpo au centre-ville jusqu'à l'aéroport du Findel.",
        "apps": [
          {
            "name": "Mobilitéit (ex-mobiliteit.lu)",
            "role": "planner",
            "ios": "https://apps.apple.com/lu/app/mobiliteit-lu/id434829995",
            "android": "https://play.google.com/store/apps/details?id=de.hafas.android.cdt"
          }
        ]
      }
    ]
  },
  {
    "key": "madrid",
    "city": "Madrid",
    "aliases": [
      "madrid"
    ],
    "networks": [
      {
        "name": "Metro de Madrid",
        "operator": "Metro de Madrid, S.A.",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://www.metromadrid.es/en",
        "summary": "Le métro de Madrid : lignes 1 à 12 et Ramal Ópera–Príncipe Pío, plus les lignes de Metro Ligero ML1 à ML3 ; la ligne 8 dessert l'aéroport (T4).",
        "apps": [
          {
            "name": "Metro de Madrid Oficial",
            "role": "planner",
            "ios": "https://apps.apple.com/fr/app/officielle-metro-de-madrid/id481638277",
            "android": "https://play.google.com/store/apps/details?id=es.metromadrid.metroandroid"
          }
        ]
      },
      {
        "name": "EMT Madrid",
        "operator": "Empresa Municipal de Transportes de Madrid, S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.emtmadrid.es/Home.aspx?lang=eng",
        "summary": "Les bus urbains de la ville de Madrid (plus de 200 lignes), dont la ligne Exprés Aeropuerto.",
        "apps": [
          {
            "name": "EMT Madrid",
            "role": "planner",
            "ios": "https://apps.apple.com/co/app/emt-madrid/id332237215",
            "android": "https://play.google.com/store/apps/details?id=com.emtmadrid.emt"
          },
          {
            "name": "Madrid Mobility 360",
            "role": "both",
            "ios": "https://apps.apple.com/es/app/madrid-mobility-360/id1540600891",
            "android": "https://play.google.com/store/apps/details?id=es.emtmadrid.mobility360"
          }
        ]
      }
    ]
  },
  {
    "key": "malaga",
    "city": "Malaga",
    "aliases": [
      "malaga"
    ],
    "networks": [
      {
        "name": "EMT Málaga",
        "operator": "Empresa Malagueña de Transportes, S.A.M.",
        "modes": [
          "bus"
        ],
        "url": "https://www.emtmalaga.es/emt-mobile/lineas.html",
        "summary": "Les bus urbains de Málaga : lignes numérotées, circulaires, nocturnes et ligne express A vers l'aéroport.",
        "apps": [
          {
            "name": "EMT Málaga",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/emt-m%C3%A1laga/id742179220",
            "android": "https://play.google.com/store/apps/details?id=es.ingenia.emt"
          }
        ]
      },
      {
        "name": "Metro de Málaga",
        "operator": "Metro de Málaga, S.A. (concessionnaire de la Junta de Andalucía)",
        "modes": [
          "metro"
        ],
        "url": "https://metromalaga.es/en/lines-maps/",
        "summary": "Deux lignes de métro léger (L1 Andalucía Tech–Atarazanas, L2 Palacio de los Deportes–Guadalmedina) qui se croisent à El Perchel, correspondance avec la gare.",
        "apps": [
          {
            "name": "Metro de Málaga Oficial",
            "role": "both",
            "ios": "https://apps.apple.com/es/app/metro-de-m%C3%A1laga-oficial/id1016412900",
            "android": "https://play.google.com/store/apps/details?id=com.metromalaga"
          }
        ]
      }
    ]
  },
  {
    "key": "malte",
    "city": "Malte",
    "aliases": [
      "malta",
      "malte"
    ],
    "networks": [
      {
        "name": "Malta Public Transport",
        "operator": "Malta Public Transport Services (Operations) Limited",
        "modes": [
          "bus"
        ],
        "url": "https://www.publictransport.com.mt/",
        "summary": "Le réseau national de bus qui dessert toute l'île de Malte et Gozo.",
        "apps": [
          {
            "name": "Tallinja",
            "role": "both",
            "ios": "https://apps.apple.com/mu/app/tallinja-plan-your-bus-trip/id1074287322",
            "android": "https://play.google.com/store/apps/details?id=com.mpt.tallinjaapp"
          }
        ]
      }
    ]
  },
  {
    "key": "manaus",
    "city": "Manaus",
    "aliases": [
      "manaus"
    ],
    "country": "BR",
    "at": [
      -3.102,
      -60.025
    ],
    "networks": [
      {
        "name": "Transporte coletivo de Manaus",
        "operator": "Prefeitura de Manaus / Sinetram",
        "modes": [
          "bus"
        ],
        "url": "https://www.manaus.am.gov.br/transporte/",
        "summary": "Les bus urbains de Manaus.",
        "apps": [
          {
            "name": "Cadê Meu Ônibus - Manaus",
            "role": "planner",
            "ios": "https://apps.apple.com/br/app/cad%C3%AA-meu-%C3%B4nibus-manaus/id1146645203",
            "android": "https://play.google.com/store/apps/details?id=solucoes.zeno.sinetram"
          }
        ]
      }
    ]
  },
  {
    "key": "manchester",
    "city": "Manchester",
    "aliases": [
      "manchester"
    ],
    "networks": [
      {
        "name": "Bee Network (Metrolink + bus)",
        "operator": "Transport for Greater Manchester (TfGM)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://tfgm.com/",
        "summary": "Le Bee Network de TfGM réunit le tramway Metrolink (8 lignes, 99 arrêts) et les bus de l'agglomération de Manchester.",
        "apps": [
          {
            "name": "Bee Network",
            "role": "both",
            "ios": "https://apps.apple.com/gb/app/bee-network/id1669705230",
            "android": "https://play.google.com/store/apps/details?id=com.tfgm.beenetwork"
          }
        ]
      }
    ]
  },
  {
    "key": "marseille",
    "city": "Marseille",
    "aliases": [
      "marseille"
    ],
    "networks": [
      {
        "name": "RTM",
        "operator": "Régie des Transports Métropolitains",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.rtm.fr/",
        "summary": "Le réseau RTM de Marseille : 2 lignes de métro (M1, M2), des lignes de tramway et environ 90 lignes de bus.",
        "apps": [
          {
            "name": "RTM",
            "role": "planner",
            "ios": "https://apps.apple.com/fr/app/rtm/id734548463",
            "android": "https://play.google.com/store/apps/details?id=com.c4mprod.rtm"
          },
          {
            "name": "La Métropole Mobilité",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/la-m%C3%A9tropole-mobilite/id1516283411",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.maas.leticket"
          }
        ]
      }
    ]
  },
  {
    "key": "medellin",
    "city": "Medellín",
    "aliases": [
      "medellin"
    ],
    "country": "CO",
    "at": [
      6.245,
      -75.572
    ],
    "networks": [
      {
        "name": "Metro de Medellín",
        "operator": "Empresa de Transporte Masivo del Valle de Aburrá",
        "modes": [
          "metro",
          "funicular",
          "tram",
          "bus"
        ],
        "url": "https://www.metrodemedellin.gov.co/en/users/integrated-system",
        "summary": "Le système intégré de Medellín : métro, Metrocable (téléphérique), tramway et bus.",
        "apps": [
          {
            "name": "Metro de Medellín (Oficial)",
            "role": "planner",
            "ios": "https://apps.apple.com/co/app/metro-de-medell%C3%ADn/id853477965",
            "android": "https://play.google.com/store/apps/details?id=co.gov.metrodemedellin"
          }
        ]
      }
    ]
  },
  {
    "key": "mendoza",
    "city": "Mendoza",
    "aliases": [
      "mendoza"
    ],
    "country": "AR",
    "at": [
      -32.889,
      -68.846
    ],
    "networks": [
      {
        "name": "MendoTran",
        "operator": "Gobierno de Mendoza",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://mendotran.mendoza.gov.ar/site/mendotran",
        "summary": "Les bus et le métrotranvía de Mendoza.",
        "apps": [
          {
            "name": "MendoTran",
            "role": "planner",
            "ios": "https://apps.apple.com/ar/app/mendotran/id1554868168",
            "android": "https://play.google.com/store/apps/details?id=com.ar.mendotran.MendoTran"
          }
        ]
      }
    ]
  },
  {
    "key": "merida",
    "city": "Mérida",
    "aliases": [
      "merida"
    ],
    "country": "MX",
    "at": [
      20.967,
      -89.623
    ],
    "networks": [
      {
        "name": "Va y Ven",
        "operator": "Agencia de Transporte de Yucatán",
        "modes": [
          "bus"
        ],
        "url": "https://transporteyucatan.org.mx/ietram",
        "summary": "Les bus Va y Ven de Mérida.",
        "apps": [
          {
            "name": "Va-y-Ven",
            "role": "both",
            "ios": "https://apps.apple.com/ca/app/va-y-ven/id1578026677",
            "android": "https://play.google.com/store/apps/details?id=gob.yucatan.vayven"
          }
        ]
      }
    ]
  },
  {
    "key": "mexico",
    "city": "Mexico",
    "aliases": [
      "cdmx",
      "ciudad de mexico",
      "mexico",
      "mexico city"
    ],
    "country": "MX",
    "at": [
      19.428,
      -99.128
    ],
    "networks": [
      {
        "name": "Metro CDMX",
        "operator": "Sistema de Transporte Colectivo",
        "modes": [
          "metro"
        ],
        "url": "https://metro.cdmx.gob.mx/la-red/mapa-de-la-red",
        "summary": "Le métro de Mexico (lignes 1 à 9, A, B et 12).",
        "apps": [
          {
            "name": "App CDMX",
            "role": "planner",
            "ios": "https://apps.apple.com/gb/app/app-cdmx/id1457920040",
            "android": "https://play.google.com/store/apps/details?id=mx.gob.cdmx.adip.apps"
          }
        ]
      },
      {
        "name": "Metrobús",
        "operator": "Metrobús CDMX",
        "modes": [
          "bus"
        ],
        "url": "https://www.metrobus.cdmx.gob.mx/mapas-de-sistema/mapa-linea-4/L4-estaciones",
        "summary": "Les bus en site propre de Mexico ; la ligne 4 dessert les deux terminaux de l'aéroport.",
        "apps": [
          {
            "name": "App CDMX",
            "role": "planner",
            "ios": "https://apps.apple.com/gb/app/app-cdmx/id1457920040",
            "android": "https://play.google.com/store/apps/details?id=mx.gob.cdmx.adip.apps"
          }
        ]
      }
    ]
  },
  {
    "key": "miami",
    "city": "Miami",
    "aliases": [
      "miami"
    ],
    "country": "US",
    "at": [
      25.774,
      -80.194
    ],
    "networks": [
      {
        "name": "Miami-Dade Transit",
        "operator": "Miami-Dade County",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.miamidade.gov/transit/Metrorail.asp",
        "summary": "Metrorail, Metrobus et le Metromover du centre de Miami.",
        "apps": [
          {
            "name": "GO Miami-Dade Transit",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/go-miami-dade-transit/id464426407",
            "android": "https://play.google.com/store/apps/details?id=gov.miamidade.MDTTracker"
          }
        ]
      }
    ]
  },
  {
    "key": "milan",
    "city": "Milan",
    "aliases": [
      "milan",
      "milano"
    ],
    "networks": [
      {
        "name": "ATM Milano",
        "operator": "Azienda Trasporti Milanesi S.p.A.",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.atm.it/",
        "summary": "Le réseau de Milan : 5 lignes de métro (M1 à M5, la M4 reliant le centre à l'aéroport de Linate), trams, bus, trolleybus et bus de nuit.",
        "apps": [
          {
            "name": "ATM Milano Official App",
            "role": "both",
            "ios": "https://apps.apple.com/it/app/atm-milano-official-app/id415637297",
            "android": "https://play.google.com/store/apps/details?id=it.atm.appmobile"
          }
        ]
      }
    ]
  },
  {
    "key": "monterrey",
    "city": "Monterrey",
    "aliases": [
      "monterrey"
    ],
    "country": "MX",
    "at": [
      25.684,
      -100.317
    ],
    "networks": [
      {
        "name": "Metrorrey",
        "operator": "Gobierno de Nuevo León",
        "modes": [
          "metro"
        ],
        "url": "https://www.nl.gob.mx/metrorrey",
        "summary": "Le métro de Monterrey (lignes 1, 2 et 3).",
        "apps": []
      }
    ]
  },
  {
    "key": "montevideo",
    "city": "Montevideo",
    "aliases": [
      "montevideo"
    ],
    "country": "UY",
    "at": [
      -34.903,
      -56.188
    ],
    "networks": [
      {
        "name": "STM",
        "operator": "Intendencia de Montevideo",
        "modes": [
          "bus"
        ],
        "url": "https://montevideo.gub.uy/tipo/area-tematica/sistema-de-transporte-metropolitano/como-ir",
        "summary": "Les bus de Montevideo.",
        "apps": [
          {
            "name": "Cómo ir",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=uy.gub.imm.stm.mobile.comoir"
          },
          {
            "name": "Intendencia de Montevideo",
            "role": "planner",
            "ios": "https://apps.apple.com/uy/app/intendencia-de-montevideo/id1130550991",
            "android": "https://play.google.com/store/apps/details?id=uy.gub.imm.mobile.mimvd"
          }
        ]
      }
    ]
  },
  {
    "key": "montpellier",
    "city": "Montpellier",
    "aliases": [
      "montpellier"
    ],
    "networks": [
      {
        "name": "TaM",
        "operator": "Transports de Montpellier Méditerranée Métropole",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.tam-voyages.com/en",
        "summary": "Le réseau TaM de Montpellier Méditerranée Métropole : tramway et bus, avec vélos en libre-service, autopartage et parkings.",
        "apps": [
          {
            "name": "TaM - Transports de Montpellier",
            "role": "planner",
            "ios": "https://apps.apple.com/ml/app/tam-transports-de-montpellier/id1109993682",
            "android": "https://play.google.com/store/apps/details?id=com.micropole.android.tam"
          },
          {
            "name": "M'Ticket - Ticket mobile TaM",
            "role": "tickets",
            "ios": "https://apps.apple.com/fr/app/tam/id1454637089",
            "android": "https://play.google.com/store/apps/details?id=com.tam_way.mobiletickets"
          }
        ]
      }
    ]
  },
  {
    "key": "montreal",
    "city": "Montréal",
    "aliases": [
      "montreal"
    ],
    "country": "CA",
    "at": [
      45.509,
      -73.588
    ],
    "networks": [
      {
        "name": "STM",
        "operator": "Société de transport de Montréal",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.stm.info/fr/infos/conseils/visiteurs",
        "summary": "Le métro et les bus de Montréal.",
        "apps": [
          {
            "name": "Chrono",
            "role": "both",
            "ios": "https://apps.apple.com/ca/app/chrono-trips-and-fares/id1261397728",
            "android": "https://play.google.com/store/apps/details?id=quebec.artm.chrono"
          }
        ]
      }
    ]
  },
  {
    "key": "munich",
    "city": "Munich",
    "aliases": [
      "muenchen",
      "munchen",
      "munich"
    ],
    "networks": [
      {
        "name": "MVG",
        "operator": "Münchner Verkehrsgesellschaft (MVG), filiale de Stadtwerke München (SWM)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.mvg.de/ueber-die-mvg.html?lang=en",
        "summary": "La MVG gère le métro (U-Bahn), le tramway et les bus de Munich.",
        "apps": [
          {
            "name": "MVGO",
            "role": "both",
            "ios": "https://apps.apple.com/de/app/mvgo/id991757585",
            "android": "https://play.google.com/store/apps/details?id=de.mvg.more"
          }
        ]
      }
    ]
  },
  {
    "key": "nantes",
    "city": "Nantes",
    "aliases": [
      "nantes"
    ],
    "networks": [
      {
        "name": "Naolib",
        "operator": "Nantes Métropole (exploité par Semitan)",
        "modes": [
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://naolib.fr/fr/transports-en-commun",
        "summary": "Le réseau Naolib de Nantes : 3 lignes de tramway, 2 lignes de busway, des bus et 3 lignes de navibus sur la Loire et l'Erdre.",
        "apps": [
          {
            "name": "Naolib",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/naolib/id502653639",
            "android": "https://play.google.com/store/apps/details?id=com.semitan.tan"
          }
        ]
      }
    ]
  },
  {
    "key": "naples",
    "city": "Naples",
    "aliases": [
      "naples",
      "napoli"
    ],
    "networks": [
      {
        "name": "ANM",
        "operator": "ANM - Azienda Napoletana Mobilità S.p.A.",
        "modes": [
          "metro",
          "funicular",
          "tram",
          "bus"
        ],
        "url": "https://www.anm.it/",
        "summary": "Réseau urbain de Naples : métro lignes 1 et 6, quatre funiculaires, tramways, bus et trolleybus.",
        "apps": [
          {
            "name": "ANM GO",
            "role": "both",
            "ios": "https://apps.apple.com/it/app/anm-go/id6450173718",
            "android": "https://play.google.com/store/apps/details?id=it.anm.anm"
          }
        ]
      }
    ]
  },
  {
    "key": "nashville",
    "city": "Nashville",
    "aliases": [
      "nashville"
    ],
    "country": "US",
    "at": [
      36.166,
      -86.784
    ],
    "networks": [
      {
        "name": "WeGo Public Transit",
        "operator": "WeGo Public Transit",
        "modes": [
          "bus"
        ],
        "url": "https://www.wegotransit.com/ride/transit-services/airport/",
        "summary": "Les bus de Nashville.",
        "apps": [
          {
            "name": "QuickTicket by WeGo",
            "role": "tickets",
            "ios": "https://apps.apple.com/au/app/quickticket-by-wego/id1514822198",
            "android": "https://play.google.com/store/apps/details?id=co.bytemark.nash"
          }
        ]
      }
    ]
  },
  {
    "key": "nice",
    "city": "Nice",
    "aliases": [
      "nice",
      "nizza"
    ],
    "networks": [
      {
        "name": "Lignes d'Azur",
        "operator": "Régie Ligne d'Azur (Métropole Nice Côte d'Azur)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.lignesdazur.com/en/",
        "summary": "Le réseau de bus et de tramway de Nice et de la Métropole Nice Côte d'Azur : 4 lignes de tram (1, 2, 3 et B) et plus de 130 lignes de bus.",
        "apps": [
          {
            "name": "Lignes d'Azur Mobile",
            "role": "planner",
            "ios": "https://apps.apple.com/fr/app/lignes-dazur-mobile/id423316741",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android.st2n"
          },
          {
            "name": "Lignes d'Azur Tickets",
            "role": "tickets",
            "ios": "https://apps.apple.com/fr/app/lignes-dazur-tickets/id6447002359",
            "android": "https://play.google.com/store/apps/details?id=eu.mobeepass.nfcniceticket"
          }
        ]
      }
    ]
  },
  {
    "key": "orlando",
    "city": "Orlando",
    "aliases": [
      "orlando"
    ],
    "country": "US",
    "at": [
      28.538,
      -81.379
    ],
    "networks": [
      {
        "name": "LYNX",
        "operator": "Central Florida Regional Transportation Authority",
        "modes": [
          "bus"
        ],
        "url": "https://www.golynx.com/tripapps/",
        "summary": "Les bus de la région d'Orlando.",
        "apps": [
          {
            "name": "LYNX Paw Pass",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/lynx-paw-pass/id6479250050",
            "android": "https://play.google.com/store/apps/details?id=com.genfare.mobile2.golynx"
          }
        ]
      }
    ]
  },
  {
    "key": "oslo",
    "city": "Oslo",
    "aliases": [
      "oslo"
    ],
    "networks": [
      {
        "name": "Ruter",
        "operator": "Ruter",
        "modes": [
          "metro",
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://ruter.no/en/about-our-tickets/tourist-ticket",
        "summary": "Ruter organise le métro (T-bane), le tramway, les bus et les bateaux d'Oslo et de l'Akershus.",
        "apps": [
          {
            "name": "Ruter",
            "role": "both",
            "ios": "https://apps.apple.com/no/app/ruter/id993620197",
            "android": "https://play.google.com/store/apps/details?id=no.ruter.reise"
          }
        ]
      }
    ]
  },
  {
    "key": "ottawa",
    "city": "Ottawa",
    "aliases": [
      "ottawa"
    ],
    "country": "CA",
    "at": [
      45.411,
      -75.698
    ],
    "networks": [
      {
        "name": "OC Transpo",
        "operator": "OC Transpo",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.octranspo.com/en/o-train-extension/ride/how-it-works/",
        "summary": "L'O-Train et les bus d'Ottawa.",
        "apps": [
          {
            "name": "Ottawa Transit (OC Transpo)",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/ottawa-transit-oc-transpo/id1436639405"
          }
        ]
      }
    ]
  },
  {
    "key": "palma",
    "city": "Palma de Majorque",
    "aliases": [
      "palma",
      "palma de majorque",
      "palma de mallorca"
    ],
    "networks": [
      {
        "name": "EMT Palma",
        "operator": "Empresa Municipal de Transports Urbans de Palma, S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.emtpalma.cat/",
        "summary": "Les bus urbains de Palma et des communes voisines (Marratxí, Calvià, Llucmajor), avec les lignes A1 et A2 vers l'aéroport et des lignes de nuit.",
        "apps": [
          {
            "name": "EMT Palma App",
            "role": "planner",
            "ios": "https://apps.apple.com/es/app/emt-palma-app/id6739418294",
            "android": "https://play.google.com/store/apps/details?id=es.emtpalma.app"
          }
        ]
      }
    ]
  },
  {
    "key": "philadelphie",
    "city": "Philadelphie",
    "aliases": [
      "philadelphia",
      "philadelphie"
    ],
    "country": "US",
    "at": [
      39.952,
      -75.164
    ],
    "networks": [
      {
        "name": "SEPTA",
        "operator": "Southeastern Pennsylvania Transportation Authority",
        "modes": [
          "metro",
          "bus",
          "tram",
          "train"
        ],
        "url": "https://www.septa.org/",
        "summary": "Les transports de Philadelphie, dont le train Airport Line entre l'aéroport et Center City.",
        "apps": [
          {
            "name": "SEPTA",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/septa/id724915219",
            "android": "https://play.google.com/store/apps/details?id=org.septa.android.app"
          }
        ]
      }
    ]
  },
  {
    "key": "phoenix",
    "city": "Phoenix",
    "aliases": [
      "phoenix"
    ],
    "country": "US",
    "at": [
      33.448,
      -112.074
    ],
    "networks": [
      {
        "name": "Valley Metro",
        "operator": "Valley Metro",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.valleymetro.org/how-to-ride/airports",
        "summary": "Le métro léger et les bus de l'agglomération de Phoenix.",
        "apps": [
          {
            "name": "Valley Metro",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/valley-metro/id1569217165",
            "android": "https://play.google.com/store/apps/details?id=org.valleymetro.app"
          }
        ]
      }
    ]
  },
  {
    "key": "pise",
    "city": "Pise",
    "aliases": [
      "pisa",
      "pise"
    ],
    "networks": [
      {
        "name": "Autolinee Toscane (at bus)",
        "operator": "Autolinee Toscane S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.at-bus.it/it/linee-e-orari/pisa",
        "summary": "Bus urbains et suburbains de Pise, dont la ligne vers le littoral (Tirrenia, Calambrone).",
        "apps": [
          {
            "name": "at bus",
            "role": "both",
            "ios": "https://apps.apple.com/it/app/at-bus/id1636455849",
            "android": "https://play.google.com/store/apps/details?id=com.ratp.toscane"
          }
        ]
      },
      {
        "name": "Pisamover",
        "operator": "Pisamover S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://m.pisa-mover.com/en/about-us/",
        "summary": "Navette automatique (people mover) entre l'aéroport Galileo Galilei et la gare centrale de Pise.",
        "apps": []
      }
    ]
  },
  {
    "key": "podgorica",
    "city": "Podgorica",
    "aliases": [
      "podgorica"
    ],
    "networks": [
      {
        "name": "Gradski saobraćaj Podgorica",
        "operator": "RJ Linijski prevoz Glavnog grada (Glavni grad Podgorica)",
        "modes": [
          "bus"
        ],
        "url": "https://podgorica.me/stranice/gradski-saobracaj",
        "summary": "Lignes de bus urbaines et suburbaines exploitées par la ville de Podgorica.",
        "apps": []
      }
    ]
  },
  {
    "key": "pointe-a-pitre",
    "city": "Pointe-à-Pitre",
    "aliases": [
      "pointe a pitre"
    ],
    "country": "GP",
    "at": [
      16.241,
      -61.533
    ],
    "networks": [
      {
        "name": "Karu'lis",
        "operator": "Syndicat Mixte des Transports du Petit Cul de Sac Marin",
        "modes": [
          "bus"
        ],
        "url": "https://www.karulis.com/vos-lignes/",
        "summary": "Les bus de Pointe-à-Pitre et des communes voisines (Abymes, Baie-Mahault, Gosier).",
        "apps": [
          {
            "name": "KARULIS",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/karulis/id1509009176",
            "android": "https://play.google.com/store/apps/details?id=sg.emsystem.eM_USR_Android_KARULIS"
          }
        ]
      }
    ]
  },
  {
    "key": "portland",
    "city": "Portland",
    "aliases": [
      "portland"
    ],
    "country": "US",
    "at": [
      45.523,
      -122.676
    ],
    "networks": [
      {
        "name": "TriMet",
        "operator": "TriMet",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://trimet.org/schedules/maxredline",
        "summary": "Le tramway express MAX et les bus de Portland.",
        "apps": [
          {
            "name": "Hop Fastpass",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/hop-fastpass/id1213574689",
            "android": "https://play.google.com/store/apps/details?id=org.trimet.mt.accounts"
          }
        ]
      }
    ]
  },
  {
    "key": "porto-alegre",
    "city": "Porto Alegre",
    "aliases": [
      "porto alegre"
    ],
    "country": "BR",
    "at": [
      -30.033,
      -51.23
    ],
    "networks": [
      {
        "name": "Trensurb",
        "operator": "Trensurb",
        "modes": [
          "train"
        ],
        "url": "https://www.trensurb.gov.br/acesso-a-informacao/perguntas-frequentes",
        "summary": "Le train urbain Trensurb, avec une station Aeroporto.",
        "apps": []
      },
      {
        "name": "EPTC (bus)",
        "operator": "EPTC",
        "modes": [
          "bus"
        ],
        "url": "https://prefeitura.poa.br/eptc/transporte",
        "summary": "Les bus de Porto Alegre.",
        "apps": []
      }
    ]
  },
  {
    "key": "porto",
    "city": "Porto",
    "aliases": [
      "oporto",
      "porto"
    ],
    "networks": [
      {
        "name": "Metro do Porto",
        "operator": "Metro do Porto",
        "modes": [
          "metro"
        ],
        "url": "https://www.metrodoporto.pt/pages/285",
        "summary": "Le métro de Porto : 6 lignes (A Azul, B Vermelha, C Verde, D Amarela, E Violeta, F Laranja), environ 70 km sur 7 communes.",
        "apps": [
          {
            "name": "Anda",
            "role": "tickets",
            "ios": "https://apps.apple.com/gb/app/anda/id6480051027",
            "android": "https://play.google.com/store/apps/details?id=pt.opt.anda"
          }
        ]
      },
      {
        "name": "STCP",
        "operator": "STCP",
        "modes": [
          "bus"
        ],
        "url": "https://stcp.pt/",
        "summary": "Les bus urbains de Porto (réseaux de jour et de nuit).",
        "apps": []
      }
    ]
  },
  {
    "key": "prague",
    "city": "Prague",
    "aliases": [
      "prag",
      "prague",
      "praha"
    ],
    "networks": [
      {
        "name": "PID – Pražská integrovaná doprava",
        "operator": "ROPID (organisateur, ville de Prague) ; métro, tramways, trolleybus, la plupart des bus et funiculaire de Petřín exploités par DPP",
        "modes": [
          "metro",
          "tram",
          "bus",
          "train",
          "funicular",
          "ferry"
        ],
        "url": "https://pid.cz/en/",
        "summary": "Réseau intégré de Prague et de la Bohême centrale : métro, tramways, bus, trains, funiculaire et bacs avec un même titre de transport.",
        "apps": [
          {
            "name": "PID Lítačka",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/pid-l%C3%ADta%C4%8Dka/id983071129",
            "android": "https://play.google.com/store/apps/details?id=cz.dpp.praguepublictransport"
          }
        ]
      }
    ]
  },
  {
    "key": "pristina",
    "city": "Pristina",
    "aliases": [
      "prishtina",
      "prishtine",
      "pristina"
    ],
    "networks": [
      {
        "name": "Trafiku Urban",
        "operator": "Trafiku Urban (Municipalité de Pristina)",
        "modes": [
          "bus"
        ],
        "url": "https://trafikurban-pr.com/2022/",
        "summary": "La compagnie municipale Trafiku Urban exploite les lignes de bus de Pristina, dont la ligne 1A vers l'aéroport.",
        "apps": []
      }
    ]
  },
  {
    "key": "puebla",
    "city": "Puebla",
    "aliases": [
      "puebla"
    ],
    "country": "MX",
    "at": [
      19.048,
      -98.207
    ],
    "networks": [
      {
        "name": "RUTA",
        "operator": "Gouvernement de l'État de Puebla (Carreteras de Cuota-Puebla)",
        "modes": [
          "bus"
        ],
        "url": "https://ruta.puebla.gob.mx/nosotros",
        "summary": "Les bus en site propre RUTA de Puebla (4 lignes).",
        "apps": []
      }
    ]
  },
  {
    "key": "quebec",
    "city": "Québec",
    "aliases": [
      "quebec",
      "quebec city"
    ],
    "country": "CA",
    "at": [
      46.812,
      -71.215
    ],
    "networks": [
      {
        "name": "RTC",
        "operator": "Réseau de transport de la Capitale",
        "modes": [
          "bus"
        ],
        "url": "https://www.rtcquebec.ca/en/schedules-and-routes/bus-schedule/all-routes/7305",
        "summary": "Les bus de Québec.",
        "apps": [
          {
            "name": "RTC Nomade temps réel",
            "role": "planner",
            "ios": "https://apps.apple.com/ca/app/rtcs-real-time-nomade/id1052318118",
            "android": "https://play.google.com/store/apps/details?id=ca.rtcquebec.nomade"
          },
          {
            "name": "RTC Nomade paiement",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/rtc-nomade-paiement/id1515533599"
          }
        ]
      }
    ]
  },
  {
    "key": "quito",
    "city": "Quito",
    "aliases": [
      "quito"
    ],
    "country": "EC",
    "at": [
      -0.23,
      -78.525
    ],
    "networks": [
      {
        "name": "Metro de Quito",
        "operator": "Empresa Pública Metropolitana Metro de Quito",
        "modes": [
          "metro"
        ],
        "url": "https://metrodequito.gob.ec/estaciones/",
        "summary": "Le métro de Quito, de Quitumbe à El Labrador.",
        "apps": [
          {
            "name": "Metro de Quito",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/metro-de-quito/id6467857949",
            "android": "https://play.google.com/store/apps/details?id=com.quitoapp"
          },
          {
            "name": "Quito Nos Mueve",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/quito-nos-mueve/id6760207210",
            "android": "https://play.google.com/store/apps/details?id=com.busmatick.busapp_quito"
          }
        ]
      }
    ]
  },
  {
    "key": "recife",
    "city": "Recife",
    "aliases": [
      "recife"
    ],
    "country": "BR",
    "at": [
      -8.054,
      -34.881
    ],
    "networks": [
      {
        "name": "Metrô do Recife",
        "operator": "CBTU",
        "modes": [
          "metro",
          "train"
        ],
        "url": "https://www.cbtu.gov.br/index.php/pt/recife/244",
        "summary": "Le métro de Recife, dont la ligne Sud avec une station Aeroporto.",
        "apps": []
      },
      {
        "name": "Grande Recife",
        "operator": "Grande Recife Consórcio de Transporte",
        "modes": [
          "bus"
        ],
        "url": "https://www.granderecife.pe.gov.br/transporte/sistema-estrutural-integrado/terminais/",
        "summary": "Les bus de la métropole de Recife et leurs terminaux intégrés.",
        "apps": []
      }
    ]
  },
  {
    "key": "reykjavik",
    "city": "Reykjavik",
    "aliases": [
      "reykjavik"
    ],
    "networks": [
      {
        "name": "Strætó",
        "operator": "Strætó bs.",
        "modes": [
          "bus"
        ],
        "url": "https://www.straeto.is/en/fares/buy-tickets-and-passes",
        "summary": "Strætó exploite les bus de la région de Reykjavik ; les billets se paient via l'app Klappið (plus d'espèces à bord).",
        "apps": [
          {
            "name": "Klappið",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/klappi%C3%B0/id1522675092",
            "android": "https://play.google.com/store/apps/details?id=is.klappid"
          }
        ]
      }
    ]
  },
  {
    "key": "riga",
    "city": "Riga",
    "aliases": [
      "riga"
    ],
    "networks": [
      {
        "name": "Rīgas satiksme",
        "operator": "RP SIA Rīgas satiksme",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.rigassatiksme.lv/en/for-riga-guests/public-transport-riga/",
        "summary": "Rīgas satiksme exploite le réseau unifié de tramways, trolleybus et bus de Riga.",
        "apps": [
          {
            "name": "Rīgas satiksmes koda biļete",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/r%C4%ABgas-satiksmes-koda-bi%C4%BCete/id1584070455",
            "android": "https://play.google.com/store/apps/details?id=com.flutter.rspassenger"
          }
        ]
      }
    ]
  },
  {
    "key": "rio-de-janeiro",
    "city": "Rio de Janeiro",
    "aliases": [
      "rio",
      "rio de janeiro"
    ],
    "country": "BR",
    "at": [
      -22.906,
      -43.182
    ],
    "networks": [
      {
        "name": "VLT Carioca",
        "operator": "VLT Rio",
        "modes": [
          "tram"
        ],
        "url": "https://www.vltrio.com.br/",
        "summary": "Le tramway (VLT) du centre de Rio.",
        "apps": [
          {
            "name": "VLT Carioca",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=br.com.vltrio.vltcarioca"
          }
        ]
      },
      {
        "name": "MetrôRio",
        "operator": "Concessão Metroviária do Rio de Janeiro S/A",
        "modes": [
          "metro"
        ],
        "url": "https://www.metrorio.com.br/",
        "summary": "Le métro de Rio : trois lignes (1, 2 et 4) et 41 stations.",
        "apps": [
          {
            "name": "MetrôRio",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=com.thera.metrofacil"
          }
        ]
      }
    ]
  },
  {
    "key": "rosario",
    "city": "Rosario",
    "aliases": [
      "rosario"
    ],
    "country": "AR",
    "at": [
      -32.947,
      -60.639
    ],
    "networks": [
      {
        "name": "Movi",
        "operator": "Ente de la Movilidad de Rosario",
        "modes": [
          "bus"
        ],
        "url": "https://www.rosario.gob.ar/inicio/transporte-urbano-de-pasajeros",
        "summary": "Les bus de Rosario.",
        "apps": [
          {
            "name": "MOVI Rosario",
            "role": "planner",
            "ios": "https://apps.apple.com/ar/app/movi-rosario/id1340406528",
            "android": "https://play.google.com/store/apps/details?id=com.emr.movirosario"
          }
        ]
      }
    ]
  },
  {
    "key": "saint-domingue",
    "city": "Saint-Domingue",
    "aliases": [
      "saint domingue",
      "santo domingo"
    ],
    "country": "DO",
    "at": [
      18.472,
      -69.892
    ],
    "networks": [
      {
        "name": "Metro y Teleférico de Santo Domingo",
        "operator": "OPRET",
        "modes": [
          "metro",
          "funicular"
        ],
        "url": "https://www.opret.gob.do/Servicios/Transportaci%C3%B3n",
        "summary": "Le métro et le téléphérique de Saint-Domingue.",
        "apps": [
          {
            "name": "MetroRD",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.opret.metro.metrord"
          }
        ]
      }
    ]
  },
  {
    "key": "salvador-de-bahia",
    "city": "Salvador de Bahia",
    "aliases": [
      "salvador",
      "salvador de bahia"
    ],
    "country": "BR",
    "at": [
      -12.976,
      -38.491
    ],
    "networks": [
      {
        "name": "Metrô Bahia",
        "operator": "CCR Metrô Bahia (Motiva)",
        "modes": [
          "metro"
        ],
        "url": "https://trilhos.motiva.com.br/metrobahia/",
        "summary": "Le métro de Salvador : deux lignes, dont la ligne 2 jusqu'à la station Aeroporto.",
        "apps": [
          {
            "name": "Motiva Trilhos",
            "role": "tickets",
            "ios": "https://apps.apple.com/pt/app/motiva-trilhos/id1596353450",
            "android": "https://play.google.com/store/apps/details?id=br.com.grupoccr.viamobilidade"
          }
        ]
      }
    ]
  },
  {
    "key": "san-antonio",
    "city": "San Antonio",
    "aliases": [
      "san antonio"
    ],
    "country": "US",
    "at": [
      29.424,
      -98.494
    ],
    "networks": [
      {
        "name": "VIA",
        "operator": "VIA Metropolitan Transit",
        "modes": [
          "bus"
        ],
        "url": "https://viainfo.net/bus-schedules",
        "summary": "Les bus de San Antonio.",
        "apps": [
          {
            "name": "VIA goMobile+",
            "role": "tickets",
            "android": "https://play.google.com/store/apps/details?id=com.justride.viatx"
          }
        ]
      }
    ]
  },
  {
    "key": "san-diego",
    "city": "San Diego",
    "aliases": [
      "san diego"
    ],
    "country": "US",
    "at": [
      32.716,
      -117.165
    ],
    "networks": [
      {
        "name": "MTS",
        "operator": "San Diego Metropolitan Transit System",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://sdmts.com/airport",
        "summary": "Le trolley (tramway) et les bus de San Diego.",
        "apps": [
          {
            "name": "Pronto - San Diego",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/pronto-san-diego/id1577230742",
            "android": "https://play.google.com/store/apps/details?id=org.sdmts.pronto"
          }
        ]
      }
    ]
  },
  {
    "key": "san-francisco",
    "city": "San Francisco",
    "aliases": [
      "san francisco"
    ],
    "country": "US",
    "at": [
      37.775,
      -122.419
    ],
    "networks": [
      {
        "name": "Muni",
        "operator": "SFMTA",
        "modes": [
          "bus",
          "metro",
          "tram"
        ],
        "url": "https://www.sfmta.com/getting-around/muni/routes-stops",
        "summary": "Bus, Muni Metro, tramway historique F et cable cars de San Francisco.",
        "apps": [
          {
            "name": "MuniMobile",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/munimobile/id6466818495"
          }
        ]
      },
      {
        "name": "BART",
        "operator": "San Francisco Bay Area Rapid Transit District",
        "modes": [
          "metro"
        ],
        "url": "https://www.bart.gov/guide/airport/sfo",
        "summary": "Le train métropolitain de la baie, qui dessert les aéroports SFO et Oakland.",
        "apps": [
          {
            "name": "BART Official",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.app.bart"
          }
        ]
      }
    ]
  },
  {
    "key": "san-jose",
    "city": "San José",
    "aliases": [
      "san jose"
    ],
    "country": "CR",
    "at": [
      9.934,
      -84.085
    ],
    "networks": [
      {
        "name": "INCOFER (train urbain)",
        "operator": "Instituto Costarricense de Ferrocarriles",
        "modes": [
          "train"
        ],
        "url": "https://www.incofer.go.cr/transporte-de-personas/",
        "summary": "Le train urbain vers Cartago, Heredia, Alajuela, Pavas et Belén.",
        "apps": [
          {
            "name": "Incofer CR",
            "role": "planner",
            "ios": "https://apps.apple.com/cr/app/incofer-cr/id1632487842",
            "android": "https://play.google.com/store/apps/details?id=app.incofer.tren"
          }
        ]
      }
    ]
  },
  {
    "key": "san-juan",
    "city": "San Juan",
    "aliases": [
      "san juan"
    ],
    "country": "PR",
    "at": [
      18.466,
      -66.106
    ],
    "networks": [
      {
        "name": "Tren Urbano / ATI",
        "operator": "Autoridad de Transporte Integrado",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.ati.pr.gov/transportacion-urbana",
        "summary": "Le métro Tren Urbano (Sagrado Corazón – Cupey) et les bus de l'agglomération.",
        "apps": []
      },
      {
        "name": "AMA",
        "operator": "Autoridad Metropolitana de Autobuses",
        "modes": [
          "bus"
        ],
        "url": "https://www.dtop.pr.gov/ama",
        "summary": "Les bus de San Juan et des communes voisines.",
        "apps": [
          {
            "name": "AMA Móvil",
            "role": "planner",
            "ios": "https://apps.apple.com/us/app/ama-m%C3%B3vil/id6502606261",
            "android": "https://play.google.com/store/apps/details?id=com.e3ama.amatrack_rider"
          }
        ]
      }
    ]
  },
  {
    "key": "santiago-du-chili",
    "city": "Santiago du Chili",
    "aliases": [
      "santiago",
      "santiago de chile",
      "santiago du chili"
    ],
    "country": "CL",
    "at": [
      -33.457,
      -70.648
    ],
    "networks": [
      {
        "name": "Metro de Santiago",
        "operator": "Empresa de Transporte de Pasajeros Metro S.A.",
        "modes": [
          "metro"
        ],
        "url": "https://www.metro.cl/",
        "summary": "Le métro de Santiago.",
        "apps": [
          {
            "name": "Metro de Santiago Oficial",
            "role": "both",
            "ios": "https://apps.apple.com/cl/app/metro-de-santiago-oficial/id719638629",
            "android": "https://play.google.com/store/apps/details?id=cl.metro.mobile"
          }
        ]
      },
      {
        "name": "Red Metropolitana de Movilidad",
        "operator": "Red Movilidad",
        "modes": [
          "bus"
        ],
        "url": "https://red.cl/en/red-communicates/red-movilidad-lanza-nuevo-servicio-al-aeropuerto-de-santiago-desde-estacion-la-cisterna",
        "summary": "Les bus de Santiago (carte bip!).",
        "apps": []
      }
    ]
  },
  {
    "key": "sao-paulo",
    "city": "São Paulo",
    "aliases": [
      "sao paulo"
    ],
    "country": "BR",
    "at": [
      -23.547,
      -46.636
    ],
    "networks": [
      {
        "name": "Metrô de São Paulo",
        "operator": "Companhia do Metropolitano de São Paulo",
        "modes": [
          "metro"
        ],
        "url": "https://www.metro.sp.gov.br/sua-viagem/linhas-estacoes/",
        "summary": "Le métro de São Paulo : lignes, stations et plan du réseau.",
        "apps": []
      },
      {
        "name": "CPTM",
        "operator": "Companhia Paulista de Trens Metropolitanos",
        "modes": [
          "train"
        ],
        "url": "https://www.cptm.sp.gov.br/cptm/sua-viagem/linhas-e-estacoes/linha-11-coral",
        "summary": "Les trains de banlieue de São Paulo, dont la ligne 13-Jade vers l'aéroport de Guarulhos.",
        "apps": []
      }
    ]
  },
  {
    "key": "sarajevo",
    "city": "Sarajevo",
    "aliases": [
      "sarajevo"
    ],
    "networks": [
      {
        "name": "GRAS",
        "operator": "KJKP GRAS Sarajevo",
        "modes": [
          "tram"
        ],
        "url": "https://gras.ba/sektori/",
        "summary": "La compagnie municipale GRAS exploite les lignes de tramway et de trolleybus de Sarajevo.",
        "apps": [
          {
            "name": "Javni Prevoz KS",
            "role": "tickets",
            "ios": "https://apps.apple.com/ba/app/javni-prevoz-ks/id1642530373",
            "android": "https://play.google.com/store/apps/details?id=org.msks.ticketsMobileApp"
          }
        ]
      }
    ]
  },
  {
    "key": "seattle",
    "city": "Seattle",
    "aliases": [
      "seattle"
    ],
    "country": "US",
    "at": [
      47.606,
      -122.332
    ],
    "networks": [
      {
        "name": "Sound Transit",
        "operator": "Sound Transit",
        "modes": [
          "tram",
          "train",
          "bus"
        ],
        "url": "https://www.soundtransit.org/ride-with-us/popular-destinations/sea-tac-airport",
        "summary": "Le métro léger Link relie l'aéroport SeaTac au centre de Seattle.",
        "apps": [
          {
            "name": "Transit GO Ticket",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/transit-go-ticket/id1131345078",
            "android": "https://play.google.com/store/apps/details?id=co.bytemark.tgt"
          }
        ]
      },
      {
        "name": "King County Metro",
        "operator": "King County",
        "modes": [
          "bus"
        ],
        "url": "https://kingcounty.gov/en/dept/metro",
        "summary": "Les bus de Seattle et du comté de King.",
        "apps": []
      }
    ]
  },
  {
    "key": "seville",
    "city": "Séville",
    "aliases": [
      "sevilla",
      "seville"
    ],
    "networks": [
      {
        "name": "TUSSAM",
        "operator": "Transportes Urbanos de Sevilla, SAM",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.tussam.es/en",
        "summary": "Les bus urbains de Séville (lignes de jour, circulaires, de nuit, express) et le tram, dont la navette EA vers l'aéroport.",
        "apps": [
          {
            "name": "AppTUSSAM",
            "role": "planner",
            "ios": "https://apps.apple.com/es/app/apptussam/id570963740",
            "android": "https://play.google.com/store/apps/details?id=com.geoactio.tussam"
          }
        ]
      },
      {
        "name": "Metro de Sevilla",
        "operator": "Metro de Sevilla Sociedad Concesionaria de la Junta de Andalucía S.A.",
        "modes": [
          "metro"
        ],
        "url": "https://www.metro-sevilla.es/horarios-y-tarifas?section=titulosMetro",
        "summary": "La ligne 1 du métro (Ciudad Expo – Olivar de Quintos), qui relie Mairena del Aljarafe, San Juan de Aznalfarache, Séville et Dos Hermanas.",
        "apps": [
          {
            "name": "Metro de Sevilla",
            "role": "both",
            "ios": "https://apps.apple.com/es/app/metro-de-sevilla/id1524252691",
            "android": "https://play.google.com/store/apps/details?id=com.opinno.metrosevilla"
          }
        ]
      }
    ]
  },
  {
    "key": "skopje",
    "city": "Skopje",
    "aliases": [
      "skopje",
      "skoplje"
    ],
    "networks": [
      {
        "name": "JSP Skopje",
        "operator": "JSP Skopje (Javno soobraḱajno pretprijatie Skopje)",
        "modes": [
          "bus"
        ],
        "url": "https://skopjebus.mk/en/linii/",
        "summary": "L'entreprise publique JSP exploite les lignes de bus urbaines, suburbaines et de nuit de Skopje.",
        "apps": [
          {
            "name": "Skopska",
            "role": "both",
            "ios": "https://apps.apple.com/mk/app/skopska/id1616849096",
            "android": "https://play.google.com/store/apps/details?id=com.margento.jsp"
          }
        ]
      }
    ]
  },
  {
    "key": "sofia",
    "city": "Sofia",
    "aliases": [
      "sofia",
      "sofiya"
    ],
    "networks": [
      {
        "name": "Sofia Traffic (Centre de mobilité urbaine)",
        "operator": "Centre de mobilité urbaine (Център за градска мобилност / Sofia Urban Mobility Centre)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://sofiatraffic.bg/en/common",
        "summary": "Le Centre de mobilité urbaine gère le transport public de Sofia : métro, tramways, trolleybus et bus, avec horaires sur sofiatraffic.bg.",
        "apps": [
          {
            "name": "Sofia2Go",
            "role": "both",
            "ios": "https://apps.apple.com/bg/app/sofia2go/id6747072901",
            "android": "https://play.google.com/store/apps/details?id=com.sofiatraffic.sofiago"
          }
        ]
      }
    ]
  },
  {
    "key": "split",
    "city": "Split",
    "aliases": [
      "spalato",
      "split"
    ],
    "networks": [
      {
        "name": "Promet Split",
        "operator": "Promet Split d.o.o.",
        "modes": [
          "bus"
        ],
        "url": "https://promet-split.hr/en/about-us",
        "summary": "Bus urbains et suburbains de Split (jusqu'à Trogir, Omiš et l'île de Šolta) ; billets et horaires via le portail et l'app Moj Promet / Promet Split.",
        "apps": [
          {
            "name": "Promet Split",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/promet-split/id1609058919",
            "android": "https://play.google.com/store/apps/details?id=hr.prometsplit.mobile"
          }
        ]
      }
    ]
  },
  {
    "key": "stockholm",
    "city": "Stockholm",
    "aliases": [
      "stockholm"
    ],
    "networks": [
      {
        "name": "SL",
        "operator": "AB Storstockholms Lokaltrafik (SL)",
        "modes": [
          "metro",
          "train",
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://sl.se/",
        "summary": "SL gère le métro (tunnelbana), les trains de banlieue (pendeltåg), les tramways, les bus et les bateaux de Stockholm.",
        "apps": [
          {
            "name": "SL",
            "role": "both",
            "ios": "https://apps.apple.com/se/app/sl-reseplanerare-och-biljetter/id918418291",
            "android": "https://play.google.com/store/apps/details?id=com.sl.SLBiljetter"
          }
        ]
      }
    ]
  },
  {
    "key": "stuttgart",
    "city": "Stuttgart",
    "aliases": [
      "stuttgart"
    ],
    "networks": [
      {
        "name": "SSB",
        "operator": "Stuttgarter Straßenbahnen AG (SSB)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.ssb-ag.de/unternehmen/die-ssb/",
        "summary": "La SSB exploite le métro léger (Stadtbahn, 16 lignes), les bus et le train à crémaillère (Zacke) de Stuttgart.",
        "apps": [
          {
            "name": "polygo",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/polygo-mobility/id302190083",
            "android": "https://play.google.com/store/apps/details?id=at.upstream.stuttgartmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "tallinn",
    "city": "Tallinn",
    "aliases": [
      "tallinn"
    ],
    "networks": [
      {
        "name": "Tallinna Linnatransport (TLT)",
        "operator": "Aktsiaselts Tallinna Linnatransport (TLT), lignes organisées par la Ville de Tallinn",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://tlt.ee/en/",
        "summary": "TLT exploite les bus, tramways et trolleybus de Tallinn.",
        "apps": [
          {
            "name": "Pilet.ee",
            "role": "tickets",
            "ios": "https://apps.apple.com/ee/app/pilet-ee/id1518803712",
            "android": "https://play.google.com/store/apps/details?id=com.pilet.ee.live"
          }
        ]
      }
    ]
  },
  {
    "key": "thessalonique",
    "city": "Thessalonique",
    "aliases": [
      "salonique",
      "thessaloniki",
      "thessalonique"
    ],
    "networks": [
      {
        "name": "OASTH",
        "operator": "OASTH (Organization of Urban Transportation of Thessaloniki), autorité : OSETH (Transport Authority of Thessaloniki S.A.)",
        "modes": [
          "bus"
        ],
        "url": "https://www.oasth.gr/en/",
        "summary": "L'OASTH exploite les lignes de bus urbaines et suburbaines de Thessalonique, dont les liaisons vers l'aéroport et le port.",
        "apps": [
          {
            "name": "OSETH Bus",
            "role": "both",
            "ios": "https://apps.apple.com/gr/app/oseth-bus/id6748433667",
            "android": "https://play.google.com/store/apps/details?id=com.amco.city.thessaloniki"
          }
        ]
      },
      {
        "name": "Métro de Thessalonique",
        "modes": [
          "metro"
        ],
        "url": "https://www.thessmetro.gr/en/?p=416",
        "summary": "Le métro de Thessalonique compte 18 stations souterraines : 13 sur la ligne 1 et 5 sur l'extension vers Kalamaria.",
        "apps": []
      }
    ]
  },
  {
    "key": "toronto",
    "city": "Toronto",
    "aliases": [
      "toronto"
    ],
    "country": "CA",
    "at": [
      43.653,
      -79.384
    ],
    "networks": [
      {
        "name": "TTC",
        "operator": "Toronto Transit Commission",
        "modes": [
          "metro",
          "bus",
          "tram"
        ],
        "url": "https://www.ttc.ca/riding-the-ttc/Service-to-the-airport/Toronto-Pearson-International-Airport",
        "summary": "Métro, bus et tramways de Toronto.",
        "apps": [
          {
            "name": "PRESTO",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/presto/id1437927882",
            "android": "https://play.google.com/store/apps/details?id=com.metrolinx.presto.android.consumerapp"
          }
        ]
      }
    ]
  },
  {
    "key": "toulon",
    "city": "Toulon",
    "aliases": [
      "toulon"
    ],
    "networks": [
      {
        "name": "Réseau Mistral",
        "operator": "Métropole Toulon Provence Méditerranée (exploité par RD TPM, filiale RATP Dev)",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.reseaumistral.com/",
        "summary": "Le réseau de bus et de bateaux-bus de la Métropole Toulon Provence Méditerranée, avec des lignes maritimes vers La Seyne-sur-Mer, Les Sablettes et Saint-Mandrier.",
        "apps": [
          {
            "name": "réseau Mistral",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/r%C3%A9seau-mistral/id429896529",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android.rmtt"
          }
        ]
      }
    ]
  },
  {
    "key": "toulouse",
    "city": "Toulouse",
    "aliases": [
      "toulouse"
    ],
    "networks": [
      {
        "name": "Tisséo",
        "operator": "Tisséo Collectivités (exploité par Tisséo Voyageurs)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.tisseo.fr/?profil=Particulier",
        "summary": "Le réseau Tisséo de Toulouse : 2 lignes de métro, 1 ligne de tram, le téléphérique Téléo, 13 Linéos et plus de 100 lignes de bus.",
        "apps": [
          {
            "name": "Tisséo : Métro, Tram, Bus",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/tiss%C3%A9o-m%C3%A9tro-tram-bus/id818553522",
            "android": "https://play.google.com/store/apps/details?id=fr.tisseo.android"
          }
        ]
      }
    ]
  },
  {
    "key": "valence",
    "city": "Valence",
    "aliases": [
      "valence",
      "valencia",
      "valencia espagne"
    ],
    "networks": [
      {
        "name": "EMT València",
        "operator": "Empresa Municipal de Transportes de València",
        "modes": [
          "bus"
        ],
        "url": "https://www.emtvalencia.es/wp/en/breaking-news/",
        "summary": "Les bus urbains de la ville de Valence.",
        "apps": [
          {
            "name": "EMT Valencia",
            "role": "planner",
            "ios": "https://apps.apple.com/qa/app/emt-valencia/id563794473",
            "android": "https://play.google.com/store/apps/details?id=es.emtvalencia.emt"
          }
        ]
      },
      {
        "name": "Metrovalencia",
        "operator": "Ferrocarrils de la Generalitat Valenciana (FGV)",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://www.metrovalencia.es/es/consulta-mapas/",
        "summary": "Le métro et le tramway de Valence (quatre lignes de tram), avec correspondances entre métro et tram, notamment à Marítim.",
        "apps": [
          {
            "name": "Metrovalencia oficial",
            "role": "both",
            "ios": "https://apps.apple.com/es/app/metrovalencia-oficial/id1321451717",
            "android": "https://play.google.com/store/apps/details?id=com.fgv.metrovalencia"
          }
        ]
      }
    ]
  },
  {
    "key": "valparaiso",
    "city": "Valparaíso",
    "aliases": [
      "valparaiso"
    ],
    "country": "CL",
    "at": [
      -33.036,
      -71.63
    ],
    "networks": [
      {
        "name": "EFE Valparaíso",
        "operator": "Metro Regional de Valparaíso (EFE)",
        "modes": [
          "train"
        ],
        "url": "https://www.efe.cl/nuestros-servicios/limache-puerto/estaciones/vina-del-mar/",
        "summary": "Le train urbain Limache-Puerto (Valparaíso, Viña del Mar).",
        "apps": [
          {
            "name": "EFE Trenes de Chile",
            "role": "both",
            "ios": "https://apps.apple.com/cl/app/efe-trenes-de-chile/id1612686997",
            "android": "https://play.google.com/store/apps/details?id=com.efe_mobile"
          }
        ]
      }
    ]
  },
  {
    "key": "vancouver",
    "city": "Vancouver",
    "aliases": [
      "vancouver"
    ],
    "country": "CA",
    "at": [
      49.25,
      -123.119
    ],
    "networks": [
      {
        "name": "TransLink",
        "operator": "TransLink",
        "modes": [
          "metro",
          "bus",
          "ferry"
        ],
        "url": "https://www.translink.ca/rider-guide/visiting-vancouver",
        "summary": "SkyTrain, bus et SeaBus de Vancouver.",
        "apps": []
      }
    ]
  },
  {
    "key": "varsovie",
    "city": "Varsovie",
    "aliases": [
      "varsovie",
      "warsaw",
      "warszawa"
    ],
    "networks": [
      {
        "name": "Warszawski Transport Publiczny (WTP) – ZTM Warszawa",
        "operator": "Zarząd Transportu Miejskiego (ZTM) ; exploitants : Metro Warszawskie, Tramwaje Warszawskie, MZA, SKM",
        "modes": [
          "metro",
          "tram",
          "bus",
          "train"
        ],
        "url": "https://www.ztm.waw.pl/",
        "summary": "Un seul billet ZTM vaut pour les bus, tramways, le métro (lignes M1 et M2) et les trains urbains SKM de Varsovie.",
        "apps": [
          {
            "name": "mobiWAWA",
            "role": "tickets",
            "ios": "https://apps.apple.com/pl/app/mobiwawa/id1556439538",
            "android": "https://play.google.com/store/apps/details?id=pl.xentivo.ummobiwawa"
          }
        ]
      }
    ]
  },
  {
    "key": "venise",
    "city": "Venise",
    "aliases": [
      "venezia",
      "venice",
      "venise"
    ],
    "networks": [
      {
        "name": "ACTV",
        "operator": "ACTV (groupe AVM, Azienda Veneziana della Mobilità S.p.A.)",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://actv.avmspa.it/it/content/home-actv",
        "summary": "Réseau de Venise : bateaux (vaporetti) vers le centre historique et les îles de la lagune, bus urbains (Mestre, Lido, Pellestrina, Aerobus), trams T1 et T2 entre Mestre, Venise et Marghera.",
        "apps": [
          {
            "name": "AVM Venezia Official App",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/avm-venezia-official-app/id1051672947",
            "android": "https://play.google.com/store/apps/details?id=net.pluservice.Actv"
          }
        ]
      }
    ]
  },
  {
    "key": "vienne",
    "city": "Vienne",
    "aliases": [
      "vienna",
      "vienne",
      "wien"
    ],
    "networks": [
      {
        "name": "Wiener Linien",
        "operator": "Wiener Linien (filiale des Wiener Stadtwerke)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.wienerlinien.at/die-wiener-oeffis-in-zahlen",
        "summary": "Les Wiener Linien exploitent le métro (U-Bahn), l'un des plus grands réseaux de tramway au monde et les bus de Vienne.",
        "apps": [
          {
            "name": "WienMobil",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/wienmobil/id1107918142",
            "android": "https://play.google.com/store/apps/details?id=at.wienerlinien.wienmobillab"
          }
        ]
      }
    ]
  },
  {
    "key": "vilnius",
    "city": "Vilnius",
    "aliases": [
      "vilna",
      "vilnius"
    ],
    "networks": [
      {
        "name": "Vilniaus viešasis transportas (JUDU)",
        "operator": "UAB Vilniaus viešasis transportas ; organisation et billettique : SĮ Susisiekimo paslaugos (JUDU)",
        "modes": [
          "bus"
        ],
        "url": "https://judu.lt/en/?p=5443",
        "summary": "Réseau de bus et de trolleybus de Vilnius ; billets et itinéraires dans l'app JUDU, paiement sans contact par carte bancaire à bord.",
        "apps": [
          {
            "name": "JUDU",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/judu/id6477285112",
            "android": "https://play.google.com/store/apps/details?id=com.judu"
          }
        ]
      }
    ]
  },
  {
    "key": "washington",
    "city": "Washington",
    "aliases": [
      "washington",
      "washington dc"
    ],
    "country": "US",
    "at": [
      38.895,
      -77.036
    ],
    "networks": [
      {
        "name": "Metro (WMATA)",
        "operator": "Washington Metropolitan Area Transit Authority",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.wmata.com/ride/guides/airports-and-train-stations.html",
        "summary": "Le métro de Washington et de sa région, qui dessert les aéroports Reagan National et Dulles.",
        "apps": [
          {
            "name": "MetroPulse",
            "role": "planner",
            "ios": "https://apps.apple.com/na/app/metropulse/id6737127867",
            "android": "https://play.google.com/store/apps/details?id=com.wmata.metropulse"
          },
          {
            "name": "SmarTrip",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/smartrip/id1516539463",
            "android": "https://play.google.com/store/apps/details?id=com.wmata.smartrip"
          }
        ]
      }
    ]
  },
  {
    "key": "winnipeg",
    "city": "Winnipeg",
    "aliases": [
      "winnipeg"
    ],
    "country": "CA",
    "at": [
      49.884,
      -97.147
    ],
    "networks": [
      {
        "name": "Winnipeg Transit",
        "operator": "City of Winnipeg",
        "modes": [
          "bus"
        ],
        "url": "https://info.winnipegtransit.com/en/schedules-maps-tools/transittools/app",
        "summary": "Les bus de Winnipeg.",
        "apps": [
          {
            "name": "Winnipeg Transit",
            "role": "planner",
            "ios": "https://apps.apple.com/ca/app/winnipeg-transit/id1546897937",
            "android": "https://play.google.com/store/apps/details?id=com.winnipegtransit.busguide"
          }
        ]
      }
    ]
  },
  {
    "key": "zagreb",
    "city": "Zagreb",
    "aliases": [
      "zagrab",
      "zagreb"
    ],
    "networks": [
      {
        "name": "ZET – Zagrebački električni tramvaj",
        "operator": "ZET d.o.o. (100 % Ville de Zagreb)",
        "modes": [
          "tram",
          "bus",
          "funicular"
        ],
        "url": "https://www.zet.hr/home/581",
        "summary": "Tramways, bus, funiculaire et télécabine de Zagreb ; horaires de chaque arrêt en ligne sur zet.hr.",
        "apps": [
          {
            "name": "Moj ZET",
            "role": "tickets",
            "ios": "https://apps.apple.com/us/app/moj-zet/id6447687095",
            "android": "https://play.google.com/store/apps/details?id=com.zetmobile"
          }
        ]
      }
    ]
  },
  {
    "key": "zurich",
    "city": "Zurich",
    "aliases": [
      "zuerich",
      "zuri",
      "zurich"
    ],
    "networks": [
      {
        "name": "VBZ (ZVV)",
        "operator": "Verkehrsbetriebe Zürich (VBZ), au sein du Zürcher Verkehrsverbund (ZVV)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.stadt-zuerich.ch/vbz/de.html",
        "summary": "Le réseau des VBZ à Zurich : lignes de tram, de trolleybus, de bus urbains et de bus de quartier, en correspondance avec les bus régionaux, les CarPostal et le S-Bahn.",
        "apps": [
          {
            "name": "ZVV",
            "role": "both",
            "ios": "https://apps.apple.com/ch/app/zvv/id1446767437",
            "android": "https://play.google.com/store/apps/details?id=ch.mnc.zvv.oneapp"
          }
        ]
      }
    ]
  }
];
