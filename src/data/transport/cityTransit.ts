/**
 * Réseaux de transport en commun des villes hors guide détaillé : site officiel et apps officielles.
 * GÉNÉRÉ par `docs/transports/gen.py` depuis les relevés de `docs/transports/` : ne pas éditer à la main.
 * Chaque lien vient d'un résultat de recherche sur le site de l'exploitant, l'App Store ou Google Play
 * (relevé du 16 décembre 2026). Aucun prix ici.
 */
import type { CityTransit } from '@/domain/transport';

export const CITY_TRANSIT: readonly CityTransit[] = [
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
    "key": "lyon",
    "city": "Lyon",
    "aliases": [
      "lyon"
    ],
    "networks": [
      {
        "name": "TCL",
        "operator": "SYTRAL Mobilités",
        "modes": [
          "metro",
          "tram",
          "bus",
          "funicular"
        ],
        "url": "https://www.tcl.fr/lignes",
        "summary": "Le réseau TCL de Lyon : 4 lignes de métro (A à D), 2 funiculaires (F1, F2), des lignes de tramway, de trambus et de bus.",
        "apps": [
          {
            "name": "TCL",
            "role": "both",
            "ios": "https://apps.apple.com/us/app/tcl/id579379606",
            "android": "https://play.google.com/store/apps/details?id=com.micropole.android.tcl_mobile"
          },
          {
            "name": "TCL E-Ticket",
            "role": "tickets",
            "android": "https://play.google.com/store/apps/details?id=com.tcl.eticket"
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
    "key": "strasbourg",
    "city": "Strasbourg",
    "aliases": [
      "strasbourg",
      "strassburg"
    ],
    "networks": [
      {
        "name": "CTS",
        "operator": "Compagnie des Transports Strasbourgeois",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.cts-strasbourg.eu/en/home/index.html",
        "summary": "Le réseau CTS de l'Eurométropole de Strasbourg : 6 lignes de tram, 2 lignes de BHNS et 35 lignes de bus.",
        "apps": [
          {
            "name": "CTS Transports Strasbourg",
            "role": "both",
            "ios": "https://apps.apple.com/fr/app/cts-transports-strasbourg/id1241895758",
            "android": "https://play.google.com/store/apps/details?id=fr.cts.strasbourg.ugo"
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
  }
];
