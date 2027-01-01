/**
 * Réseaux de transport en commun des villes hors guide détaillé : site officiel et apps officielles.
 * GÉNÉRÉ par `docs/transports/gen.py` depuis les relevés de `docs/transports/` : ne pas éditer à la main.
 * Chaque lien vient d'un résultat de recherche sur le site de l'exploitant, l'App Store ou Google Play
 * (relevés du 16 décembre 2026, et du 1er janvier 2027 pour les autres continents et 90 villes d'Europe). Aucun prix ici.
 */
import type { CityTransit } from '@/domain/transport';

export const CITY_TRANSIT: readonly CityTransit[] = [
  {
    "key": "aarhus",
    "city": "Aarhus",
    "aliases": [
      "aarhus"
    ],
    "country": "DK",
    "at": [
      56.157,
      10.211
    ],
    "networks": [
      {
        "name": "Midttrafik - Aarhus",
        "operator": "Midttrafik",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.midttrafik.dk/rejsemuligheder/bybusser/aarhus/",
        "summary": "Bus urbains et tramway léger (Letbanen L1, L2) d’Aarhus, exploités par Midttrafik, avec horaires et plans.",
        "apps": [
          {
            "name": "Midttrafik",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1101101559",
            "android": "https://play.google.com/store/apps/details?id=dk.midttrafik.mobilbillet"
          }
        ]
      }
    ]
  },
  {
    "key": "abidjan",
    "city": "Abidjan",
    "aliases": [
      "abidjan"
    ],
    "country": "CI",
    "at": [
      5.354,
      -4.002
    ],
    "networks": [
      {
        "name": "SOTRA",
        "operator": "SOTRA (Société des Transports Abidjanais)",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://enrolement.sotra.ci/",
        "summary": "Réseau de bus urbains d’Abidjan : monbus, express, monbato et wibus, avec carte MonPass.",
        "apps": [
          {
            "name": "SOTRA MOBILE",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6443695261",
            "android": "https://play.google.com/store/apps/details?id=com.asis.sotraandroid"
          }
        ]
      }
    ]
  },
  {
    "key": "abou-dabi",
    "city": "Abou Dabi",
    "aliases": [
      "abou dabi",
      "abou dhabi",
      "abu dhabi"
    ],
    "country": "AE",
    "at": [
      24.451,
      54.397
    ],
    "networks": [
      {
        "name": "AD Mobility",
        "operator": "AD Mobility (ex-Integrated Transport Centre)",
        "modes": [
          "bus"
        ],
        "url": "https://admobility.gov.ae/en/about-itc",
        "summary": "Réseau de bus d’Abou Dhabi et informations de transport gérés par AD Mobility (ex-ITC).",
        "apps": [
          {
            "name": "Darbi",
            "role": "both",
            "ios": "https://apps.apple.com/app/id840100351"
          }
        ]
      }
    ]
  },
  {
    "key": "adelaide",
    "city": "Adélaïde",
    "aliases": [
      "adelaide"
    ],
    "country": "AU",
    "at": [
      -34.929,
      138.599
    ],
    "networks": [
      {
        "name": "Adelaide Metro",
        "modes": [
          "bus",
          "train",
          "tram"
        ],
        "url": "https://www.adelaidemetro.com.au/",
        "summary": "Réseau de bus, trains et tramways d’Adélaïde, géré par le gouvernement de l’Australie-Méridionale.",
        "apps": [
          {
            "name": "Adelaide Metro Buy & Go",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1624406203",
            "android": "https://play.google.com/store/apps/details?id=au.gov.sa.adelaidemetroapp"
          }
        ]
      }
    ]
  },
  {
    "key": "agadir",
    "city": "Agadir",
    "aliases": [
      "agadir"
    ],
    "country": "MA",
    "at": [
      30.42,
      -9.598
    ],
    "networks": [
      {
        "name": "Bus urbains d'Agadir (Amal Way BHNS)",
        "modes": [
          "bus"
        ],
        "url": "https://agadir.ma/en/sustainable-agadir/transportation-and-roads/",
        "summary": "Bus urbains d’Agadir, dont la ligne de bus à haut niveau Amal Way, présentés par le portail de la commune.",
        "apps": []
      }
    ]
  },
  {
    "key": "ahmedabad",
    "city": "Ahmedabad",
    "aliases": [
      "ahmedabad",
      "amdavad"
    ],
    "country": "IN",
    "at": [
      23.026,
      72.587
    ],
    "networks": [
      {
        "name": "BRTS Janmarg",
        "operator": "Ahmedabad Janmarg Limited (filiale de la municipalité)",
        "modes": [
          "bus"
        ],
        "url": "https://www.ahmedabadbrts.org/about-us/",
        "summary": "Réseau BRTS Janmarg d’Ahmedabad, géré par Ahmedabad Janmarg Limited.",
        "apps": []
      }
    ]
  },
  {
    "key": "aix-en-provence",
    "city": "Aix-en-Provence",
    "aliases": [
      "aix en provence"
    ],
    "country": "FR",
    "at": [
      43.528,
      5.446
    ],
    "networks": [
      {
        "name": "Aix en Bus (Pays d'Aix)",
        "modes": [
          "bus"
        ],
        "url": "https://www.lepilote.com/",
        "summary": "Réseau de bus urbain Aix en Bus, avec fiches horaires par ligne en téléchargement.",
        "apps": [
          {
            "name": "Aix-en-Bus",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id848907035"
          }
        ]
      }
    ]
  },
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
    "key": "alexandrie",
    "city": "Alexandrie",
    "aliases": [
      "alexandria",
      "alexandrie"
    ],
    "country": "EG",
    "at": [
      31.202,
      29.916
    ],
    "networks": [
      {
        "name": "Tramway et bus d’Alexandrie (APTA)",
        "operator": "Alexandria Passengers Transportation Authority (APTA)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://alexapta.org/",
        "summary": "Autorité des transports de voyageurs d’Alexandrie : tramway Raml, lignes de bus.",
        "apps": []
      }
    ]
  },
  {
    "key": "alger",
    "city": "Alger",
    "aliases": [
      "alger",
      "algiers"
    ],
    "country": "DZ",
    "at": [
      36.773,
      3.059
    ],
    "networks": [
      {
        "name": "Métro d'Alger",
        "operator": "SEMA (Métro d'Alger)",
        "modes": [
          "metro"
        ],
        "url": "https://metro-eldjazair.dz/",
        "summary": "Métro d’Alger exploité par la SEMA : tarifs, abonnements, cartes à unités et règlement.",
        "apps": []
      },
      {
        "name": "Tramway d'Alger (SETRAM)",
        "operator": "SETRAM",
        "modes": [
          "tram"
        ],
        "url": "https://www.setram.dz/",
        "summary": "Tramway d’Alger exploité par la SETRAM : tarifs, abonnements et points de vente.",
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
    "key": "almaty",
    "city": "Almaty",
    "aliases": [
      "alma ata",
      "almaty"
    ],
    "country": "KZ",
    "at": [
      43.252,
      76.912
    ],
    "networks": [
      {
        "name": "Transports publics d'Almaty (département des transports)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.gov.kz/org/transport-almaty?lang=en",
        "summary": "Métro et bus d’Almaty, suivis par le département des transports de la ville.",
        "apps": []
      }
    ]
  },
  {
    "key": "amiens",
    "city": "Amiens",
    "aliases": [
      "amiens"
    ],
    "country": "FR",
    "at": [
      49.892,
      2.298
    ],
    "networks": [
      {
        "name": "Ametis (Amiens Métropole)",
        "operator": "Keolis Amiens",
        "modes": [
          "bus"
        ],
        "url": "https://www.ametis.fr/le-reseau-ametis/",
        "summary": "Réseau de bus Ametis d’Amiens Métropole, dont la ligne BHNS Nemo, avec horaires par ligne et plan.",
        "apps": [
          {
            "name": "Ametis",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id970368214",
            "android": "https://play.google.com/store/apps/details?id=com.canaltp.ametis"
          }
        ]
      }
    ]
  },
  {
    "key": "amman",
    "city": "Amman",
    "aliases": [
      "amman"
    ],
    "country": "JO",
    "at": [
      31.955,
      35.945
    ],
    "networks": [
      {
        "name": "Amman Bus",
        "operator": "Amman Bus (Ray'a)",
        "modes": [
          "bus"
        ],
        "url": "https://www.ammanbus.jo/",
        "summary": "Réseau de bus d’Amman (BRT et lignes urbaines) : tracés, cartes et tarifs officiels.",
        "apps": []
      }
    ]
  },
  {
    "key": "angers",
    "city": "Angers",
    "aliases": [
      "angers"
    ],
    "country": "FR",
    "at": [
      47.471,
      -0.552
    ],
    "networks": [
      {
        "name": "Irigo (Angers Loire Métropole)",
        "operator": "RD Angers",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.irigo.fr/",
        "summary": "Réseau de tramways et de bus d’Angers Loire Métropole, avec horaires et fiches par ligne.",
        "apps": [
          {
            "name": "Irigo",
            "role": "both",
            "ios": "https://apps.apple.com/app/id598934011",
            "android": "https://play.google.com/store/apps/details?id=fr.irigo.mobile"
          }
        ]
      }
    ]
  },
  {
    "key": "ankara",
    "city": "Ankara",
    "aliases": [
      "ankara"
    ],
    "country": "TR",
    "at": [
      39.92,
      32.854
    ],
    "networks": [
      {
        "name": "EGO Genel Müdürlüğü (métro, Ankaray, bus)",
        "operator": "EGO Genel Müdürlüğü",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://ego.gov.tr/",
        "summary": "Bus, métro et Ankaray d’Ankara, exploités par EGO Genel Müdürlüğü (direction générale).",
        "apps": [
          {
            "name": "EGO CEP'TE",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id501322549"
          }
        ]
      }
    ]
  },
  {
    "key": "annecy",
    "city": "Annecy",
    "aliases": [
      "annecy"
    ],
    "country": "FR",
    "at": [
      45.899,
      6.129
    ],
    "networks": [
      {
        "name": "Sibra (Grand Annecy)",
        "operator": "SIBRA (Société intercommunale des bus de la région annécienne)",
        "modes": [
          "bus"
        ],
        "url": "https://www.sibra.fr/",
        "summary": "Réseau de bus urbains, complémentaires et interurbains du Grand Annecy, avec horaires et plans.",
        "apps": [
          {
            "name": "Sibra",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1047139539",
            "android": "https://play.google.com/store/apps/details?id=com.is.android.instantannecy"
          }
        ]
      }
    ]
  },
  {
    "key": "antalya",
    "city": "Antalya",
    "aliases": [
      "antalya"
    ],
    "country": "TR",
    "at": [
      36.908,
      30.696
    ],
    "networks": [
      {
        "name": "Antalya Ulaşım",
        "operator": "Antalya Büyükşehir Belediyesi (Antalya Ulaşım A.Ş.)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://ulasim.antalya.bel.tr/",
        "summary": "Transports urbains d’Antalya (bus et tramway) gérés par la municipalité métropolitaine : tarifs et horaires.",
        "apps": [
          {
            "name": "Antalyakart Mobil",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=kentkart.mobile.antalyakart"
          }
        ]
      }
    ]
  },
  {
    "key": "antibes",
    "city": "Antibes",
    "aliases": [
      "antibes"
    ],
    "country": "FR",
    "at": [
      43.58,
      7.123
    ],
    "networks": [
      {
        "name": "Envibus (Communauté d'agglomération Sophia Antipolis)",
        "modes": [
          "bus"
        ],
        "url": "https://www.envibus.fr/",
        "summary": "Réseau de bus Envibus d’Antibes et de Sophia Antipolis, avec horaires par ligne et plans.",
        "apps": []
      }
    ]
  },
  {
    "key": "anvers",
    "city": "Anvers",
    "aliases": [
      "antwerp",
      "antwerpen",
      "anvers"
    ],
    "country": "BE",
    "at": [
      51.22,
      4.4
    ],
    "networks": [
      {
        "name": "De Lijn - Anvers",
        "operator": "De Lijn",
        "modes": [
          "tram",
          "bus",
          "metro"
        ],
        "url": "https://www.delijn.be/",
        "summary": "Réseau de bus, tramways et prémétro d’Anvers exploité par De Lijn, avec billets et horaires en ligne.",
        "apps": [
          {
            "name": "De Lijn",
            "role": "both",
            "ios": "https://apps.apple.com/app/id456910787",
            "android": "https://play.google.com/store/apps/details?id=com.themobilecompany.delijn"
          }
        ]
      }
    ]
  },
  {
    "key": "arles",
    "city": "Arles",
    "aliases": [
      "arles"
    ],
    "country": "FR",
    "at": [
      43.677,
      4.629
    ],
    "networks": [
      {
        "name": "Envia (Arles) - réseau ZOU! Région Sud",
        "modes": [
          "bus"
        ],
        "url": "https://zou.maregionsud.fr/",
        "summary": "Réseau de bus Envia d’Arles, lignes gérées via le portail régional ZOU!, avec fiches horaires.",
        "apps": [
          {
            "name": "ENVIA",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6612028427",
            "android": "https://play.google.com/store/apps/details?id=fr.transdev.envia"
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
    "key": "auckland",
    "city": "Auckland",
    "aliases": [
      "auckland"
    ],
    "country": "NZ",
    "at": [
      -36.849,
      174.763
    ],
    "networks": [
      {
        "name": "AT Metro (Auckland Transport)",
        "modes": [
          "bus",
          "train",
          "ferry"
        ],
        "url": "https://at.govt.nz/",
        "summary": "Bus, trains et ferries de Auckland, sous la marque AT Metro d’Auckland Transport.",
        "apps": [
          {
            "name": "AT Mobile",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1207704356",
            "android": "https://play.google.com/store/apps/details?id=nz.govt.at.atmobile"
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
    "key": "avignon",
    "city": "Avignon",
    "aliases": [
      "avignon"
    ],
    "country": "FR",
    "at": [
      43.949,
      4.808
    ],
    "networks": [
      {
        "name": "Orizo (Grand Avignon)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://itineraires.orizo.fr/",
        "summary": "Réseau de bus Orizo du Grand Avignon, avec horaires par ligne et recherche d’itinéraire.",
        "apps": [
          {
            "name": "ORIZO",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1484926018"
          }
        ]
      }
    ]
  },
  {
    "key": "bakou",
    "city": "Bakou",
    "aliases": [
      "bakou",
      "baku",
      "bakı"
    ],
    "country": "AZ",
    "at": [
      40.378,
      49.892
    ],
    "networks": [
      {
        "name": "Métro de Bakou",
        "operator": "Baku Metropoliten (Bakı metropoliteni)",
        "modes": [
          "metro"
        ],
        "url": "https://metro.gov.az/en",
        "summary": "Métro de Bakou, exploité par la société Baku Metropoliten, avec informations officielles en anglais.",
        "apps": []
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
    "key": "bangalore",
    "city": "Bangalore",
    "aliases": [
      "bangalore",
      "bengaluru"
    ],
    "country": "IN",
    "at": [
      12.972,
      77.594
    ],
    "networks": [
      {
        "name": "BMTC (bus urbains)",
        "operator": "Bengaluru Metropolitan Transport Corporation",
        "modes": [
          "bus"
        ],
        "url": "https://mybmtc.karnataka.gov.in/",
        "summary": "Bus urbains de Bangalore (BMTC) : stations, lignes et services feeder du métro.",
        "apps": [
          {
            "name": "Namma BMTC 2.0",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6808674938",
            "android": "https://play.google.com/store/apps/details?id=com.bmtc.bmtcavls.two"
          }
        ]
      }
    ]
  },
  {
    "key": "bangkok",
    "city": "Bangkok",
    "aliases": [
      "bangkok",
      "krung thep"
    ],
    "country": "TH",
    "at": [
      13.754,
      100.501
    ],
    "networks": [
      {
        "name": "BTS Skytrain",
        "operator": "Bangkok Mass Transit System Public Company Limited",
        "modes": [
          "train",
          "metro"
        ],
        "url": "https://www.bts.co.th/",
        "summary": "Réseau ferré aérien BTS de Bangkok : lignes Sukhumvit et Silom, avec extensions.",
        "apps": [
          {
            "name": "THE SKYTRAINs",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6446191311"
          },
          {
            "name": "BTS SkyTrain",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.bts.skytrain"
          }
        ]
      }
    ]
  },
  {
    "key": "bari",
    "city": "Bari",
    "aliases": [
      "bari"
    ],
    "country": "IT",
    "at": [
      41.121,
      16.87
    ],
    "networks": [
      {
        "name": "AMTAB Bari",
        "operator": "AMTAB",
        "modes": [
          "bus"
        ],
        "url": "https://www.amtab.it/",
        "summary": "Réseau urbain de bus de Bari, géré par AMTAB, société en régie du Comune di Bari.",
        "apps": [
          {
            "name": "MUVT",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1456106022",
            "android": "https://play.google.com/store/apps/details?id=net.pluservice.muvt"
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
    "key": "batoumi",
    "city": "Batoumi",
    "aliases": [
      "batoumi",
      "batumi"
    ],
    "country": "GE",
    "at": [
      41.641,
      41.631
    ],
    "networks": [
      {
        "name": "Bus de Batoumi",
        "operator": "Batumi Avtotransporti (municipal)",
        "modes": [
          "bus"
        ],
        "url": "https://batauto.ge/index.php?lang=ka",
        "summary": "Bus municipaux de Batoumi exploités par Batumi Avtotransporti : lignes et informations de la régie.",
        "apps": []
      }
    ]
  },
  {
    "key": "bayonne",
    "city": "Bayonne",
    "aliases": [
      "bayonne"
    ],
    "country": "FR",
    "at": [
      43.493,
      -1.475
    ],
    "networks": [
      {
        "name": "Txik Txak",
        "operator": "Syndicat des Mobilités Pays Basque-Adour",
        "modes": [
          "bus"
        ],
        "url": "https://www.txiktxak.fr/",
        "summary": "Réseau de bus Txik Txak du Pays basque (lignes tram-bus T1 et T2, urbaines, navettes), avec fiches horaires.",
        "apps": [
          {
            "name": "TXIK TXAK",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1669454925",
            "android": "https://play.google.com/store/apps/details?id=fr.txiktxak.paysbasque"
          }
        ]
      }
    ]
  },
  {
    "key": "belfast",
    "city": "Belfast",
    "aliases": [
      "belfast"
    ],
    "country": "GB",
    "at": [
      54.597,
      -5.925
    ],
    "networks": [
      {
        "name": "Translink Metro - Belfast",
        "operator": "Translink",
        "modes": [
          "bus"
        ],
        "url": "https://www.translink.co.uk/",
        "summary": "Réseau de bus Metro de Belfast exploité par Translink, avec horaires et services de nuit.",
        "apps": [
          {
            "name": "Translink Planner",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id648823280",
            "android": "https://play.google.com/store/apps/details?id=com.mdv.TranslinkCompanion"
          }
        ]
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
    "key": "bergen",
    "city": "Bergen",
    "aliases": [
      "bergen"
    ],
    "country": "NO",
    "at": [
      60.393,
      5.324
    ],
    "networks": [
      {
        "name": "Skyss (Bergen)",
        "operator": "Skyss (Vestland fylkeskommune)",
        "modes": [
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://www.skyss.no/",
        "summary": "Réseau de bus, de tramway léger Bybanen et de ferries de Bergen, géré par Skyss pour le comté de Vestland.",
        "apps": [
          {
            "name": "Skyss",
            "role": "both",
            "ios": "https://apps.apple.com/app/id740517682",
            "android": "https://play.google.com/store/apps/details?id=no.skyss.planner"
          }
        ]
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
    "key": "besancon",
    "city": "Besançon",
    "aliases": [
      "besancon"
    ],
    "country": "FR",
    "at": [
      47.242,
      6.021
    ],
    "networks": [
      {
        "name": "Ginko (Grand Besançon)",
        "operator": "Keolis Besançon Mobilités",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.ginko.voyage/",
        "summary": "Réseau de tramway et de bus du Grand Besançon (Ginko), avec horaires et calendrier voyageurs.",
        "apps": [
          {
            "name": "Ginko Mobilités",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1399493025",
            "android": "https://play.google.com/store/apps/details?id=voyage.ginko.app"
          }
        ]
      }
    ]
  },
  {
    "key": "bichkek",
    "city": "Bichkek",
    "aliases": [
      "bichkek",
      "bishkek"
    ],
    "country": "KG",
    "at": [
      42.87,
      74.59
    ],
    "networks": [
      {
        "name": "Transports urbains de Bichkek (mairie)",
        "modes": [
          "bus"
        ],
        "url": "https://bishkek.gov.kg/en/post/21328",
        "summary": "Bus, trolleybus et minibus de Bichkek ; la mairie publie les informations et contacts des transports urbains.",
        "apps": []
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
    "key": "bombay",
    "city": "Bombay",
    "aliases": [
      "bombay",
      "mumbai"
    ],
    "country": "IN",
    "at": [
      18.94,
      72.835
    ],
    "networks": [
      {
        "name": "BEST (bus)",
        "operator": "BEST Undertaking",
        "modes": [
          "bus"
        ],
        "url": "https://www.bestundertaking.com/",
        "summary": "Bus municipaux de Mumbai (BEST), avec lignes en ville et dans les zones urbaines voisines.",
        "apps": [
          {
            "name": "BEST Prawas",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1479505664",
            "android": "https://play.google.com/store/apps/details?id=com.dimts.best.bestapplication"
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
    "key": "braga",
    "city": "Braga",
    "aliases": [
      "braga"
    ],
    "country": "PT",
    "at": [
      41.551,
      -8.423
    ],
    "networks": [
      {
        "name": "TUB - Transportes Urbanos de Braga",
        "operator": "Transportes Urbanos de Braga E.M.",
        "modes": [
          "bus"
        ],
        "url": "https://tub.pt/",
        "summary": "Réseau de bus urbains de Braga exploité par la régie TUB, avec horaires par ligne et par arrêt.",
        "apps": [
          {
            "name": "TUB App",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1280499795",
            "android": "https://play.google.com/store/apps/details?id=pt.tub.smartapp"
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
    "key": "brasov",
    "city": "Brașov",
    "aliases": [
      "brasov"
    ],
    "country": "RO",
    "at": [
      45.649,
      25.606
    ],
    "networks": [
      {
        "name": "RATBV Brașov",
        "operator": "RATBV S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.ratbv.ro/",
        "summary": "Réseau de bus urbains et métropolitains de Brașov, exploité par la RATBV, avec tracés et horaires.",
        "apps": []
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
    "key": "breme",
    "city": "Brême",
    "aliases": [
      "breme",
      "bremen"
    ],
    "country": "DE",
    "at": [
      53.076,
      8.807
    ],
    "networks": [
      {
        "name": "BSAG - Bremen",
        "operator": "Bremer Strassenbahn AG (BSAG)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.bsag.de/",
        "summary": "Réseau de tramways et de bus de Brême exploité par BSAG, avec billets et abonnements.",
        "apps": [
          {
            "name": "ABOS IM VBN",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1671807047",
            "android": "https://play.google.com/store/apps/details?id=de.hansecom.bsag"
          }
        ]
      }
    ]
  },
  {
    "key": "brest",
    "city": "Brest",
    "aliases": [
      "brest"
    ],
    "country": "FR",
    "at": [
      48.39,
      -4.486
    ],
    "networks": [
      {
        "name": "Bibus (Brest métropole)",
        "operator": "RD Brest",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.bibus.fr/",
        "summary": "Réseau de tramways, de bus et de BHNS de Brest métropole (Bibus), avec horaires et plans par ligne.",
        "apps": [
          {
            "name": "Bibus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1469372029"
          }
        ]
      }
    ]
  },
  {
    "key": "brisbane",
    "city": "Brisbane",
    "aliases": [
      "brisbane"
    ],
    "country": "AU",
    "at": [
      -27.468,
      153.028
    ],
    "networks": [
      {
        "name": "TransLink (Queensland Government)",
        "modes": [
          "bus",
          "train",
          "ferry",
          "tram"
        ],
        "url": "https://translink.com.au/travel-with-us/bus-train-ferry-tram",
        "summary": "Réseau de bus, trains, ferries et tramways du Queensland, géré par TransLink (gouvernement du Queensland).",
        "apps": [
          {
            "name": "Translink",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6504676908"
          }
        ]
      }
    ]
  },
  {
    "key": "bristol",
    "city": "Bristol",
    "aliases": [
      "bristol"
    ],
    "country": "GB",
    "at": [
      51.455,
      -2.597
    ],
    "networks": [
      {
        "name": "First Bus (Bristol)",
        "operator": "First Bus",
        "modes": [
          "bus"
        ],
        "url": "https://www.westofengland-ca.gov.uk/what-we-do/transport/bus/",
        "summary": "Réseau de bus de Bristol, exploité par First Bus, décrit par l’autorité des transports West of England.",
        "apps": [
          {
            "name": "First Bus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id566586379"
          }
        ]
      }
    ]
  },
  {
    "key": "brno",
    "city": "Brno",
    "aliases": [
      "brno"
    ],
    "country": "CZ",
    "at": [
      49.195,
      16.608
    ],
    "networks": [
      {
        "name": "DPMB - Dopravní podnik města Brna",
        "operator": "Dopravní podnik města Brna, a.s.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.dpmb.cz/en/timetables",
        "summary": "Tramways, trolleybus et bus urbains de Brno, exploités par le DPMB, avec horaires par ligne.",
        "apps": [
          {
            "name": "DPMBinfo",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1269475431",
            "android": "https://play.google.com/store/apps/details?id=cz.dpmb.dpmbinfo"
          },
          {
            "name": "IDS JMK Poseidon",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id871192147",
            "android": "https://play.google.com/store/apps/details?id=cz.devsoft.poseidon"
          }
        ]
      }
    ]
  },
  {
    "key": "bruges",
    "city": "Bruges",
    "aliases": [
      "bruges",
      "brugge"
    ],
    "country": "BE",
    "at": [
      51.209,
      3.224
    ],
    "networks": [
      {
        "name": "De Lijn - Bruges",
        "operator": "De Lijn",
        "modes": [
          "bus"
        ],
        "url": "https://www.delijn.be/",
        "summary": "Réseau de bus de Bruges et de sa région exploité par De Lijn, avec lignes urbaines et soirée.",
        "apps": [
          {
            "name": "De Lijn",
            "role": "both",
            "ios": "https://apps.apple.com/app/id456910787",
            "android": "https://play.google.com/store/apps/details?id=com.themobilecompany.delijn"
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
    "key": "busan",
    "city": "Busan",
    "aliases": [
      "busan",
      "pusan"
    ],
    "country": "KR",
    "at": [
      35.102,
      129.03
    ],
    "networks": [
      {
        "name": "Busan Metro",
        "operator": "Busan Transportation Corporation",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://www.busan.go.kr/eng/public-transportation",
        "summary": "Métro de Busan (lignes 1 à 4) et tramway léger de Gimhae, exploités par la Busan Transportation Corporation.",
        "apps": [
          {
            "name": "부산도시철도 - Busan Subway",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id6451433140",
            "android": "https://play.google.com/store/apps/details?id=kr.busan.humetro"
          }
        ]
      }
    ]
  },
  {
    "key": "caen",
    "city": "Caen",
    "aliases": [
      "caen"
    ],
    "country": "FR",
    "at": [
      49.181,
      -0.364
    ],
    "networks": [
      {
        "name": "Twisto (Caen la mer)",
        "operator": "RATP Dev Caen La Mer",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.twisto.fr/",
        "summary": "Réseau de tramway et de bus de Caen la mer, avec fiches horaires par ligne et plans.",
        "apps": [
          {
            "name": "Twisto",
            "role": "both",
            "ios": "https://apps.apple.com/app/id592996452",
            "android": "https://play.google.com/store/apps/details?id=com.actigraph.twisto.tabbarapp"
          }
        ]
      }
    ]
  },
  {
    "key": "cagliari",
    "city": "Cagliari",
    "aliases": [
      "cagliari"
    ],
    "country": "IT",
    "at": [
      39.231,
      9.119
    ],
    "networks": [
      {
        "name": "CTM Cagliari",
        "operator": "CTM S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.ctmcagliari.it/",
        "summary": "Réseau de bus urbains de Cagliari exploité par CTM S.p.A., avec points de vente et application CTM BusFinder.",
        "apps": [
          {
            "name": "CTM BusFinder",
            "role": "both",
            "ios": "https://apps.apple.com/app/id537254928",
            "android": "https://play.google.com/store/apps/details?id=biz.zetesis.busfinderdroid"
          }
        ]
      }
    ]
  },
  {
    "key": "cairns",
    "city": "Cairns",
    "aliases": [
      "cairns"
    ],
    "country": "AU",
    "at": [
      -16.924,
      145.766
    ],
    "networks": [
      {
        "name": "Sunbus (réseau TransLink)",
        "operator": "Sunbus",
        "modes": [
          "bus"
        ],
        "url": "https://translink.com.au/",
        "summary": "Réseau de bus de Cairns opéré par Sunbus, intégré à TransLink.",
        "apps": [
          {
            "name": "MyTranslink",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id927289966",
            "android": "https://play.google.com/store/apps/details?id=au.com.translink.mytranslink"
          }
        ]
      }
    ]
  },
  {
    "key": "calcutta",
    "city": "Calcutta",
    "aliases": [
      "calcutta",
      "kolkata"
    ],
    "country": "IN",
    "at": [
      22.563,
      88.363
    ],
    "networks": [
      {
        "name": "Kolkata Metro (Metro Railway Kolkata)",
        "operator": "Metro Railway, Kolkata (Indian Railways)",
        "modes": [
          "metro"
        ],
        "url": "https://mtp.indianrailways.gov.in/",
        "summary": "Métro de Kolkata, exploité par Metro Railway Kolkata : horaires et grille tarifaire.",
        "apps": []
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
    "key": "canberra",
    "city": "Canberra",
    "aliases": [
      "canberra"
    ],
    "country": "AU",
    "at": [
      -35.283,
      149.128
    ],
    "networks": [
      {
        "name": "Transport Canberra",
        "operator": "Transport Canberra and City Services",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://transport.act.gov.au/",
        "summary": "Réseau de bus et de tramway léger de Canberra, géré par Transport Canberra.",
        "apps": [
          {
            "name": "MyWay+",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6737500620"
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
    "key": "cannes",
    "city": "Cannes",
    "aliases": [
      "cannes"
    ],
    "country": "FR",
    "at": [
      43.553,
      7.021
    ],
    "networks": [
      {
        "name": "Palm Bus (Pays de Lérins)",
        "modes": [
          "bus"
        ],
        "url": "https://www.palmbus.fr/",
        "summary": "Réseau de bus Palm Bus de l’agglomération Cannes Pays de Lérins, avec fiches horaires par ligne.",
        "apps": []
      }
    ]
  },
  {
    "key": "canton",
    "city": "Canton",
    "aliases": [
      "canton",
      "guangzhou",
      "kanton"
    ],
    "country": "CN",
    "at": [
      23.117,
      113.25
    ],
    "networks": [
      {
        "name": "Guangzhou Metro",
        "operator": "Guangzhou Metro Corporation",
        "modes": [
          "metro"
        ],
        "url": "https://gz.gov.cn/guangzhouinternational/visitors/howtogo/howtogetaround/content/post_2998247.html",
        "summary": "Métro de Canton (Guangzhou), présenté dans les informations officielles de la municipalité pour les visiteurs.",
        "apps": [
          {
            "name": "广州地铁官方APP",
            "role": "both",
            "ios": "https://apps.apple.com/app/id580097761"
          }
        ]
      }
    ]
  },
  {
    "key": "carcassonne",
    "city": "Carcassonne",
    "aliases": [
      "carcassonne"
    ],
    "country": "FR",
    "at": [
      43.216,
      2.351
    ],
    "networks": [
      {
        "name": "RTCA (Carcassonne Agglo)",
        "operator": "Régie des Transports de Carcassonne Agglo",
        "modes": [
          "bus"
        ],
        "url": "https://rtca.carcassonne-agglo.fr/lignes-horaires/",
        "summary": "Réseau de bus RTCA de Carcassonne Agglo (lignes urbaines, non urbaines et scolaires), avec fiches horaires.",
        "apps": [
          {
            "name": "RTCA",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1266715566",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.carcassone"
          }
        ]
      }
    ]
  },
  {
    "key": "cardiff",
    "city": "Cardiff",
    "aliases": [
      "cardiff"
    ],
    "country": "GB",
    "at": [
      51.48,
      -3.18
    ],
    "networks": [
      {
        "name": "Cardiff Bus",
        "operator": "Cardiff City Transport Services Ltd",
        "modes": [
          "bus"
        ],
        "url": "https://www.cardiffbus.com/",
        "summary": "Réseau de bus de Cardiff exploité par Cardiff Bus, avec billets mobiles et horaires par ligne.",
        "apps": [
          {
            "name": "Cardiff Bus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id670910962",
            "android": "https://play.google.com/store/apps/details?id=com.buscms.cardiffbus.iphone"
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
    "key": "casablanca",
    "city": "Casablanca",
    "aliases": [
      "casablanca",
      "dar al-baida"
    ],
    "country": "MA",
    "at": [
      33.588,
      -7.611
    ],
    "networks": [
      {
        "name": "Casabus (Alsa)",
        "operator": "Alsa (Al Baida)",
        "modes": [
          "bus"
        ],
        "url": "https://www.casabus.ma/en/casabus-operated-by-alsa/",
        "summary": "Réseau de bus Casabus de Casablanca, exploité par Alsa pour le territoire Al Baida.",
        "apps": []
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
    "key": "chambery",
    "city": "Chambéry",
    "aliases": [
      "chambery"
    ],
    "country": "FR",
    "at": [
      45.566,
      5.921
    ],
    "networks": [
      {
        "name": "Synchro mobilités (Grand Chambéry)",
        "operator": "Transdev",
        "modes": [
          "bus"
        ],
        "url": "https://synchro.grandchambery.fr/",
        "summary": "Réseau de bus du Grand Chambéry (Synchro mobilités) : lignes Chronos, complémentaires, locales et montagne.",
        "apps": [
          {
            "name": "Synchro Chambéry",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1459356697",
            "android": "https://play.google.com/store/apps/details?id=fr.stac.chambery"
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
    "key": "chennai",
    "city": "Chennai",
    "aliases": [
      "chennai",
      "madras"
    ],
    "country": "IN",
    "at": [
      13.088,
      80.278
    ],
    "networks": [
      {
        "name": "MTC (bus urbains)",
        "operator": "Metropolitan Transport Corporation (Chennai) Ltd",
        "modes": [
          "bus"
        ],
        "url": "https://mtcbus.tn.gov.in/",
        "summary": "Bus urbains de Chennai exploités par la MTC, société d’État du Tamil Nadu.",
        "apps": [
          {
            "name": "MTC Chennai",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6590614996"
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
    "key": "chongqing",
    "city": "Chongqing",
    "aliases": [
      "chongqing"
    ],
    "country": "CN",
    "at": [
      29.56,
      106.558
    ],
    "networks": [
      {
        "name": "Chongqing Rail Transit",
        "operator": "重庆市轨道交通(集团)有限公司",
        "modes": [
          "metro"
        ],
        "url": "https://www.cqmetro.cn/",
        "summary": "Métro de Chongqing (Chongqing Rail Transit) : plan des lignes, premiers et derniers trains, tarifs.",
        "apps": [
          {
            "name": "渝畅行 (Yuchangxing)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1491110313"
          }
        ]
      }
    ]
  },
  {
    "key": "christchurch",
    "city": "Christchurch",
    "aliases": [
      "christchurch"
    ],
    "country": "NZ",
    "at": [
      -43.533,
      172.633
    ],
    "networks": [
      {
        "name": "Metro Christchurch",
        "operator": "Environment Canterbury (ECan)",
        "modes": [
          "bus"
        ],
        "url": "https://www.metroinfo.co.nz/",
        "summary": "Réseau de bus de Christchurch et de sa région, avec horaires et plans, géré par Environment Canterbury.",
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
    "key": "clermont-ferrand",
    "city": "Clermont-Ferrand",
    "aliases": [
      "clermont ferrand"
    ],
    "country": "FR",
    "at": [
      45.78,
      3.087
    ],
    "networks": [
      {
        "name": "T2C (SMTC de l'agglomération clermontoise)",
        "operator": "Régie T2C",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.t2c.fr/",
        "summary": "Réseau de tramway (ligne A) et de bus de l’agglomération clermontoise, avec horaires et plans.",
        "apps": [
          {
            "name": "T2C",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=fr.t2c.t2c"
          }
        ]
      }
    ]
  },
  {
    "key": "cluj-napoca",
    "city": "Cluj-Napoca",
    "aliases": [
      "cluj",
      "cluj-napoca"
    ],
    "country": "RO",
    "at": [
      46.767,
      23.6
    ],
    "networks": [
      {
        "name": "CTP Cluj-Napoca",
        "operator": "Compania de Transport Public Cluj-Napoca SA",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://ctpcj.ro/index.php/ro/orare-linii/linii-urbane",
        "summary": "Tramway, trolleybus et bus urbains de Cluj-Napoca, exploités par la CTP, avec horaires par ligne et lignes de nuit.",
        "apps": [
          {
            "name": "CTP Online",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id6761008999"
          }
        ]
      }
    ]
  },
  {
    "key": "coimbra",
    "city": "Coimbra",
    "aliases": [
      "coimbra"
    ],
    "country": "PT",
    "at": [
      40.207,
      -8.42
    ],
    "networks": [
      {
        "name": "SMTUC - Coimbra",
        "operator": "Serviços Municipalizados de Transportes Urbanos de Coimbra (SMTUC)",
        "modes": [
          "bus"
        ],
        "url": "https://www.smtuc.pt/",
        "summary": "Réseau de bus urbains de Coimbra exploité par la régie SMTUC, avec la Linha Azul du centre.",
        "apps": [
          {
            "name": "SMTUC",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6630385756",
            "android": "https://play.google.com/store/apps/details?id=pt.smtuc.move_me3"
          }
        ]
      }
    ]
  },
  {
    "key": "colmar",
    "city": "Colmar",
    "aliases": [
      "colmar"
    ],
    "country": "FR",
    "at": [
      48.081,
      7.355
    ],
    "networks": [
      {
        "name": "Trace (Colmar Agglomération)",
        "modes": [
          "bus"
        ],
        "url": "https://www.trace-colmar.fr/",
        "summary": "Réseau de bus Trace de Colmar Agglomération, avec fiches horaires PDF par ligne.",
        "apps": [
          {
            "name": "Trace Colmar",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1557668936",
            "android": "https://play.google.com/store/apps/details?id=fr.monkeyfactory.trace"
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
    "key": "cordoue",
    "city": "Cordoue",
    "aliases": [
      "cordoba",
      "cordoue"
    ],
    "country": "ES",
    "at": [
      37.892,
      -4.773
    ],
    "networks": [
      {
        "name": "Aucorsa - Córdoba",
        "operator": "Autobuses de Córdoba, S.A. (AUCORSA)",
        "modes": [
          "bus"
        ],
        "url": "https://aucorsa.es/",
        "summary": "Réseau de bus urbains de Cordoue exploité par AUCORSA, avec horaires par ligne.",
        "apps": [
          {
            "name": "AUCORSA",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=es.aucorsa.pwa"
          }
        ]
      }
    ]
  },
  {
    "key": "cork",
    "city": "Cork",
    "aliases": [
      "cork"
    ],
    "country": "IE",
    "at": [
      51.898,
      -8.471
    ],
    "networks": [
      {
        "name": "Bus Éireann (Cork)",
        "operator": "Bus Éireann",
        "modes": [
          "bus"
        ],
        "url": "https://www.buseireann.ie/",
        "summary": "Lignes de bus de Cork, exploitées par Bus Éireann, avec horaires par ligne.",
        "apps": [
          {
            "name": "TFI Live",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1581820088",
            "android": "https://play.google.com/store/apps/details?id=com.trapezegroup.TFILive.nta"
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
    "key": "da-nang",
    "city": "Da Nang",
    "aliases": [
      "da nang",
      "danang"
    ],
    "country": "VN",
    "at": [
      16.068,
      108.221
    ],
    "networks": [
      {
        "name": "DanaBus (bus urbains de Da Nang)",
        "modes": [
          "bus"
        ],
        "url": "https://www.danangbus.vn/home.html",
        "summary": "Réseau de bus urbains et interurbains de Da Nang, avec lignes et horaires.",
        "apps": [
          {
            "name": "DanaBus",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1213733363",
            "android": "https://play.google.com/store/apps/details?id=asia.vietnam.danabus.danang"
          }
        ]
      }
    ]
  },
  {
    "key": "dacca",
    "city": "Dacca",
    "aliases": [
      "dacca",
      "dhaka"
    ],
    "country": "BD",
    "at": [
      23.71,
      90.407
    ],
    "networks": [
      {
        "name": "Réseau de bus de Dhaka (DTCA)",
        "operator": "Dhaka Transport Coordination Authority (DTCA)",
        "modes": [
          "bus"
        ],
        "url": "https://dtca.portal.gov.bd/site/page/0244ed27-aa00-4ea3-98f0-557ede5d4102/List-of-Maps-",
        "summary": "Autorité de coordination des transports de Dhaka : cartes des lignes de bus de la ville.",
        "apps": []
      }
    ]
  },
  {
    "key": "daegu",
    "city": "Daegu",
    "aliases": [
      "daegu"
    ],
    "country": "KR",
    "at": [
      35.871,
      128.601
    ],
    "networks": [
      {
        "name": "Daegu Metro",
        "operator": "Daegu Transportation Corporation",
        "modes": [
          "metro"
        ],
        "url": "https://www.dtro.or.kr/eng/index.do",
        "summary": "Métro de Daegu exploité par la Daegu Transportation Corporation : lignes, horaires par station et tarifs.",
        "apps": []
      }
    ]
  },
  {
    "key": "dakar",
    "city": "Dakar",
    "aliases": [
      "dakar"
    ],
    "country": "SN",
    "at": [
      14.694,
      -17.444
    ],
    "networks": [
      {
        "name": "CETUD (Conseil exécutif des transports urbains de Dakar)",
        "modes": [
          "bus",
          "train"
        ],
        "url": "https://cetud.sn/",
        "summary": "Autorité des transports urbains de Dakar : TER, BRT et bus.",
        "apps": [
          {
            "name": "CETUD Mobilités",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=sn.cetud.move"
          }
        ]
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
    "key": "dar-es-salam",
    "city": "Dar es Salam",
    "aliases": [
      "dar es salaam",
      "dar es salam"
    ],
    "country": "TZ",
    "at": [
      -6.823,
      39.27
    ],
    "networks": [
      {
        "name": "DART",
        "modes": [
          "bus"
        ],
        "url": "https://www.dart.go.tz/",
        "summary": "Système de bus à haut niveau de service de Dar es Salaam : lignes troncales et express.",
        "apps": []
      }
    ]
  },
  {
    "key": "darwin",
    "city": "Darwin",
    "aliases": [
      "darwin"
    ],
    "country": "AU",
    "at": [
      -12.461,
      130.842
    ],
    "networks": [
      {
        "name": "Darwin et Palmerston (bus publics)",
        "operator": "CDC Northern Territory",
        "modes": [
          "bus"
        ],
        "url": "https://nt.gov.au/public-transport",
        "summary": "Réseau de bus publics de Darwin et Palmerston, horaires et plans publiés par le gouvernement du NT.",
        "apps": [
          {
            "name": "NT Bus Tracker",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6747743057"
          }
        ]
      }
    ]
  },
  {
    "key": "delhi",
    "city": "Delhi",
    "aliases": [
      "delhi",
      "new delhi"
    ],
    "country": "IN",
    "at": [
      28.652,
      77.231
    ],
    "networks": [
      {
        "name": "Delhi Metro (DMRC)",
        "operator": "Delhi Metro Rail Corporation (DMRC)",
        "modes": [
          "metro"
        ],
        "url": "https://delhimetrorail.com/",
        "summary": "Métro de Delhi exploité par DMRC : horaires, tarifs et planificateur d’itinéraire.",
        "apps": [
          {
            "name": "DMRC Travel",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6449244414"
          }
        ]
      }
    ]
  },
  {
    "key": "denpasar",
    "city": "Denpasar",
    "aliases": [
      "bali",
      "denpasar"
    ],
    "country": "ID",
    "at": [
      -8.65,
      115.217
    ],
    "networks": [
      {
        "name": "Trans Metro Dewata (Sarbagita)",
        "operator": "Dinas Perhubungan Provinsi Bali (autorité)",
        "modes": [
          "bus"
        ],
        "url": "https://dishub.baliprov.go.id/?cat=5",
        "summary": "Bus Trans Metro Dewata, réseau BRT de l’agglomération de Denpasar (Sarbagita).",
        "apps": []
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
    "key": "dijon",
    "city": "Dijon",
    "aliases": [
      "dijon"
    ],
    "country": "FR",
    "at": [
      47.323,
      5.042
    ],
    "networks": [
      {
        "name": "DiviaMobilités",
        "operator": "Keolis Dijon Mobilités",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.divia.fr/",
        "summary": "Réseau de tramway (T1, T2) et de bus Lianes de Dijon Métropole, avec horaires et plan interactif.",
        "apps": [
          {
            "name": "Divia Mobilités",
            "role": "both",
            "ios": "https://apps.apple.com/app/id488672431",
            "android": "https://play.google.com/store/apps/details?id=com.dklik.divia"
          }
        ]
      }
    ]
  },
  {
    "key": "djeddah",
    "city": "Djeddah",
    "aliases": [
      "djeddah",
      "jeddah"
    ],
    "country": "SA",
    "at": [
      21.49,
      39.186
    ],
    "networks": [
      {
        "name": "SAPTCO",
        "operator": "Saudi Public Transport Company (SAPTCO)",
        "modes": [
          "bus"
        ],
        "url": "https://saptco.com.sa/en/public-transport",
        "summary": "Réseau de bus urbains de Djeddah exploité par SAPTCO, en plusieurs lignes couvrant la ville.",
        "apps": []
      }
    ]
  },
  {
    "key": "doha",
    "city": "Doha",
    "aliases": [
      "ad-dawha",
      "al-dawha",
      "doha"
    ],
    "country": "QA",
    "at": [
      25.285,
      51.531
    ],
    "networks": [
      {
        "name": "Karwa (Mowasalat)",
        "operator": "Mowasalat",
        "modes": [
          "bus"
        ],
        "url": "https://mowasalat.com/",
        "summary": "Bus publics de Doha et du Qatar (marque Karwa) exploités par Mowasalat.",
        "apps": [
          {
            "name": "Karwa Journey Planner",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=com.mowasalat.karwabus"
          }
        ]
      }
    ]
  },
  {
    "key": "dresde",
    "city": "Dresde",
    "aliases": [
      "dresde",
      "dresden"
    ],
    "country": "DE",
    "at": [
      51.051,
      13.738
    ],
    "networks": [
      {
        "name": "DVB - Dresden",
        "operator": "Dresdner Verkehrsbetriebe AG",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://dvb.de/",
        "summary": "Réseau de tramways et de bus de Dresde exploité par DVB, avec horaires par ligne et billets.",
        "apps": [
          {
            "name": "DVB mobil",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1174905421",
            "android": "https://play.google.com/store/apps/details?id=de.dvb.dvbmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "dubai",
    "city": "Dubaï",
    "aliases": [
      "dubai",
      "dubayy"
    ],
    "country": "AE",
    "at": [
      25.2,
      55.28
    ],
    "networks": [
      {
        "name": "Roads and Transport Authority (RTA)",
        "operator": "Roads and Transport Authority (RTA)",
        "modes": [
          "metro",
          "tram",
          "bus",
          "ferry"
        ],
        "url": "https://rta.ae/wps/portal/rta/ae/public-transport",
        "summary": "Métro, tram, bus et transport maritime de Dubaï, gérés par la RTA.",
        "apps": [
          {
            "name": "RTA Dubai",
            "role": "tickets",
            "android": "https://play.google.com/store/apps/details?id=com.rta.rtadubai"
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
    "key": "dunedin",
    "city": "Dunedin",
    "aliases": [
      "dunedin"
    ],
    "country": "NZ",
    "at": [
      -45.874,
      170.504
    ],
    "networks": [
      {
        "name": "Orbus Dunedin",
        "modes": [
          "bus"
        ],
        "url": "https://www.orc.govt.nz/orbus/dunedin-bus-timetables",
        "summary": "Réseau de bus Orbus de Dunedin, horaires et plan publiés par l’Otago Regional Council.",
        "apps": []
      }
    ]
  },
  {
    "key": "dunkerque",
    "city": "Dunkerque",
    "aliases": [
      "dunkerque",
      "dunkirk"
    ],
    "country": "FR",
    "at": [
      51.038,
      2.376
    ],
    "networks": [
      {
        "name": "Dk'Bus (Communauté urbaine de Dunkerque)",
        "modes": [
          "bus"
        ],
        "url": "https://www.dkbus.com/",
        "summary": "Réseau de bus Dk’Bus de la Communauté urbaine de Dunkerque, avec horaires par ligne et temps réel.",
        "apps": [
          {
            "name": "DKBUS",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.transdev.dkbuslive"
          }
        ]
      }
    ]
  },
  {
    "key": "durban",
    "city": "Durban",
    "aliases": [
      "durban"
    ],
    "country": "ZA",
    "at": [
      -29.858,
      31.029
    ],
    "networks": [
      {
        "name": "GO!Durban",
        "operator": "GO!Durban",
        "modes": [
          "bus"
        ],
        "url": "https://godurban.co.za/",
        "summary": "Réseau de bus de Durban : People Mover en centre-ville, lignes Umlazi, Newlands et autres.",
        "apps": []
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
    "key": "erevan",
    "city": "Erevan",
    "aliases": [
      "erevan",
      "erivan",
      "yerevan"
    ],
    "country": "AM",
    "at": [
      40.178,
      44.513
    ],
    "networks": [
      {
        "name": "Transports publics d'Erevan (municipalité)",
        "operator": "Mairie d'Erevan (Yerevan Municipality)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.yerevan.am/en/transport-department/",
        "summary": "Métro, bus et trolleybus d’Erevan, encadrés par la direction des transports de la mairie.",
        "apps": []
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
    "key": "fukuoka",
    "city": "Fukuoka",
    "aliases": [
      "fukuoka"
    ],
    "country": "JP",
    "at": [
      33.6,
      130.417
    ],
    "networks": [
      {
        "name": "Fukuoka City Subway",
        "operator": "Fukuoka City Transportation Bureau",
        "modes": [
          "metro"
        ],
        "url": "https://subway.city.fukuoka.lg.jp/eng/how/",
        "summary": "Métro municipal de Fukuoka, trois lignes (aéroport, Hakozaki, Nanakuma), exploité par le Bureau des transports de la ville.",
        "apps": []
      }
    ]
  },
  {
    "key": "funchal",
    "city": "Funchal",
    "aliases": [
      "funchal"
    ],
    "country": "PT",
    "at": [
      32.666,
      -16.925
    ],
    "networks": [
      {
        "name": "Horários do Funchal (HF)",
        "operator": "Horários do Funchal - Transportes Públicos S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.horariosdofunchal.pt/",
        "summary": "Réseau de bus urbains et interurbains de Funchal, exploité par Horários do Funchal.",
        "apps": [
          {
            "name": "GiroBus",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1665166010"
          }
        ]
      }
    ]
  },
  {
    "key": "galway",
    "city": "Galway",
    "aliases": [
      "galway"
    ],
    "country": "IE",
    "at": [
      53.272,
      -9.051
    ],
    "networks": [
      {
        "name": "Bus Éireann (Galway)",
        "operator": "Bus Éireann",
        "modes": [
          "bus"
        ],
        "url": "https://www.buseireann.ie/",
        "summary": "Lignes de bus de Galway, exploitées par Bus Éireann, avec horaires par ligne.",
        "apps": [
          {
            "name": "TFI Live",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1581820088",
            "android": "https://play.google.com/store/apps/details?id=com.trapezegroup.TFILive.nta"
          }
        ]
      }
    ]
  },
  {
    "key": "gand",
    "city": "Gand",
    "aliases": [
      "gand",
      "gent",
      "ghent"
    ],
    "country": "BE",
    "at": [
      51.05,
      3.717
    ],
    "networks": [
      {
        "name": "De Lijn - Gand",
        "operator": "De Lijn",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.delijn.be/",
        "summary": "Réseau de bus et de tramways de Gand exploité par De Lijn, avec billets et lignes en ligne.",
        "apps": [
          {
            "name": "De Lijn",
            "role": "both",
            "ios": "https://apps.apple.com/app/id456910787",
            "android": "https://play.google.com/store/apps/details?id=com.themobilecompany.delijn"
          }
        ]
      }
    ]
  },
  {
    "key": "gdansk",
    "city": "Gdańsk",
    "aliases": [
      "gdansk"
    ],
    "country": "PL",
    "at": [
      54.352,
      18.649
    ],
    "networks": [
      {
        "name": "ZTM Gdańsk",
        "operator": "ZTM w Gdańsku",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://ztm.gda.pl/rozklady",
        "summary": "Tramways et bus urbains de Gdańsk, avec horaires par ligne et par arrêt, publiés par le ZTM.",
        "apps": []
      }
    ]
  },
  {
    "key": "genes",
    "city": "Gênes",
    "aliases": [
      "genes",
      "genova"
    ],
    "country": "IT",
    "at": [
      44.405,
      8.944
    ],
    "networks": [
      {
        "name": "AMT Genova",
        "operator": "AMT Genova S.p.A.",
        "modes": [
          "bus",
          "metro",
          "funicular",
          "ferry",
          "train"
        ],
        "url": "https://www.amt.genova.it/amt/",
        "summary": "Réseau de bus, métro, funiculaires et navette maritime Navebus de Gênes, exploité par AMT.",
        "apps": [
          {
            "name": "AMT Genova",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1460252262",
            "android": "https://play.google.com/store/apps/details?id=it.genova.amt.app"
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
    "key": "george-town",
    "city": "George Town",
    "aliases": [
      "george town",
      "georgetown",
      "penang",
      "pulau pinang"
    ],
    "country": "MY",
    "at": [
      5.411,
      100.335
    ],
    "networks": [
      {
        "name": "Rapid Penang",
        "operator": "Rapid Bus Sdn Bhd (Prasarana)",
        "modes": [
          "bus"
        ],
        "url": "https://myrapid.com.my/bus-train/rapid-penang",
        "summary": "Bus urbains Rapid Penang à George Town et dans l’île, exploités par Rapid Bus.",
        "apps": [
          {
            "name": "MyRapid PULSE",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6736607730",
            "android": "https://play.google.com/store/apps/details?id=com.prasarana.pulse.v4"
          }
        ]
      }
    ]
  },
  {
    "key": "glasgow",
    "city": "Glasgow",
    "aliases": [
      "glasgow"
    ],
    "country": "GB",
    "at": [
      55.865,
      -4.258
    ],
    "networks": [
      {
        "name": "SPT - Glasgow Subway",
        "operator": "Strathclyde Partnership for Transport (SPT)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.spt.co.uk/travel-with-spt/",
        "summary": "Métro de Glasgow (Subway) exploité par SPT, avec bus subventionnés et titres de transport communs.",
        "apps": []
      }
    ]
  },
  {
    "key": "gold-coast",
    "city": "Gold Coast",
    "aliases": [
      "gold coast"
    ],
    "country": "AU",
    "at": [
      -28.0,
      153.431
    ],
    "networks": [
      {
        "name": "TransLink (Gold Coast : bus et G:link)",
        "operator": "Kinetic Gold Coast (bus) ; G:link exploité par Keolis Downer",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://translink.com.au/",
        "summary": "Réseau de bus et du tramway G:link de la Gold Coast, intégré au réseau TransLink du Queensland.",
        "apps": [
          {
            "name": "Translink",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6504676908"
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
    "key": "graz",
    "city": "Graz",
    "aliases": [
      "graz"
    ],
    "country": "AT",
    "at": [
      47.067,
      15.442
    ],
    "networks": [
      {
        "name": "Graz Linien (Holding Graz)",
        "operator": "Holding Graz - Kommunale Dienstleistungen GmbH",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.holding-graz.at/de/mobilitaet/linien/",
        "summary": "Tramways et bus urbains de Graz, exploités par Holding Graz (Graz Linien), avec fiches et horaires par ligne.",
        "apps": [
          {
            "name": "GrazMobil",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1368430213",
            "android": "https://play.google.com/store/apps/details?id=at.upstream.grazmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "grenade",
    "city": "Grenade",
    "aliases": [
      "granada",
      "grenade"
    ],
    "country": "ES",
    "at": [
      37.188,
      -3.607
    ],
    "networks": [
      {
        "name": "Metro de Granada",
        "operator": "Junta de Andalucía",
        "modes": [
          "metro"
        ],
        "url": "https://www.juntadeandalucia.es/presidencia/portavoz/122880/especial/metro/granada/horarios",
        "summary": "Métro léger de Grenade (ligne 1), géré par la Junta de Andalucía.",
        "apps": [
          {
            "name": "Metropolitano de Granada",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=io.metropolitano.granada"
          }
        ]
      }
    ]
  },
  {
    "key": "grenoble",
    "city": "Grenoble",
    "aliases": [
      "grenoble"
    ],
    "country": "FR",
    "at": [
      45.187,
      5.726
    ],
    "networks": [
      {
        "name": "M Réso (TAG)",
        "operator": "SPL M TAG",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.tag.fr/",
        "summary": "Réseau de tramways et de bus de l’agglomération grenobloise, avec plans et fiches horaires.",
        "apps": [
          {
            "name": "L'Appli M",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id966169282"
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
    "key": "haifa",
    "city": "Haïfa",
    "aliases": [
      "haifa"
    ],
    "country": "IL",
    "at": [
      32.813,
      34.999
    ],
    "networks": [
      {
        "name": "Carmelit (métro de Haïfa)",
        "operator": "Carmelit",
        "modes": [
          "metro"
        ],
        "url": "https://www.carmelithaifa.co.il/",
        "summary": "Carmelit, le seul métro souterrain d’Israël, à Haïfa : horaires, tarifs et informations voyageurs.",
        "apps": []
      },
      {
        "name": "Metronit (bus à haut niveau de service de Haïfa)",
        "operator": "Superbus",
        "modes": [
          "bus"
        ],
        "url": "https://metronit.co.il/en/",
        "summary": "Metronit, réseau de bus à haut niveau de service de l’agglomération de Haïfa : lignes, horaires et accès.",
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
    "key": "hangzhou",
    "city": "Hangzhou",
    "aliases": [
      "hangzhou"
    ],
    "country": "CN",
    "at": [
      30.242,
      120.164
    ],
    "networks": [
      {
        "name": "Hangzhou Metro",
        "operator": "Hangzhou Metro Group Co., Ltd.",
        "modes": [
          "metro"
        ],
        "url": "https://wx.hzmetro.com/index/index/details.html?id=12",
        "summary": "Métro de Hangzhou exploité par Hangzhou Metro Group : plan des lignes et informations voyageurs.",
        "apps": [
          {
            "name": "杭州地铁-官方APP (Hangzhou Metro Official APP)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1131121104"
          }
        ]
      }
    ]
  },
  {
    "key": "hanoi",
    "city": "Hanoï",
    "aliases": [
      "ha noi",
      "hanoi"
    ],
    "country": "VN",
    "at": [
      21.024,
      105.841
    ],
    "networks": [
      {
        "name": "Metro Hanoi",
        "modes": [
          "metro"
        ],
        "url": "https://metrohanoi.vn/",
        "summary": "Métro urbain de Hanoï : billets à l’unité et passes journaliers, hebdomadaires ou mensuels.",
        "apps": []
      }
    ]
  },
  {
    "key": "hanovre",
    "city": "Hanovre",
    "aliases": [
      "hannover",
      "hanovre"
    ],
    "country": "DE",
    "at": [
      52.371,
      9.733
    ],
    "networks": [
      {
        "name": "ÜSTRA - Hannover",
        "operator": "ÜSTRA Hannoversche Verkehrsbetriebe",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://gvh.de/",
        "summary": "Réseau de tramways (Stadtbahn) et de bus de Hanovre exploité par ÜSTRA, avec billets en ligne.",
        "apps": [
          {
            "name": "ÜSTRA",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1521719281",
            "android": "https://play.google.com/store/apps/details?id=de.hafas.android.gvh"
          }
        ]
      }
    ]
  },
  {
    "key": "heidelberg",
    "city": "Heidelberg",
    "aliases": [
      "heidelberg"
    ],
    "country": "DE",
    "at": [
      49.408,
      8.691
    ],
    "networks": [
      {
        "name": "RNV - Heidelberg",
        "operator": "Rhein-Neckar-Verkehr GmbH",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.rnv-online.de/",
        "summary": "Réseau de tramways et de bus de Heidelberg exploité par RNV, avec plans et tickets.",
        "apps": [
          {
            "name": "rnv Start.Info",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id421102619",
            "android": "https://play.google.com/store/apps/details?id=de.taf.rnv"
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
    "key": "heraklion",
    "city": "Héraklion",
    "aliases": [
      "heraklion",
      "irakleio",
      "iraklio"
    ],
    "country": "GR",
    "at": [
      35.328,
      25.143
    ],
    "networks": [
      {
        "name": "CityBus Heraklion",
        "operator": "Δήμος Ηρακλείου (Municipality of Heraklion)",
        "modes": [
          "bus"
        ],
        "url": "https://www.heraklion.gr/ourplace/citybus/citybus.html",
        "summary": "Réseau de bus urbain CityBus de Héraklion, géré par la municipalité, avec lignes et horaires.",
        "apps": [
          {
            "name": "Heraklion Go",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=com.ktel.goheraklion.android"
          }
        ]
      }
    ]
  },
  {
    "key": "hiroshima",
    "city": "Hiroshima",
    "aliases": [
      "hiroshima"
    ],
    "country": "JP",
    "at": [
      34.4,
      132.45
    ],
    "networks": [
      {
        "name": "Hiroden (Hiroshima Electric Railway)",
        "operator": "Hiroshima Electric Railway Co., Ltd.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.hiroden.co.jp/",
        "summary": "Tramway de Hiroshima et réseau de bus de Hiroden, exploités par la compagnie Hiroshima Electric Railway.",
        "apps": []
      }
    ]
  },
  {
    "key": "ho-chi-minh-ville",
    "city": "Hô Chi Minh-Ville",
    "aliases": [
      "ho chi minh",
      "ho chi minh city",
      "ho chi minh-ville",
      "saigon"
    ],
    "country": "VN",
    "at": [
      10.777,
      106.701
    ],
    "networks": [
      {
        "name": "Bus de Hô Chi Minh-Ville (MCPT)",
        "operator": "Ho Chi Minh City Management Centre of Public Transport (MCPT)",
        "modes": [
          "bus"
        ],
        "url": "https://buyttphcm.com.vn/",
        "summary": "Bus urbains de Hô Chi Minh-Ville, publiés par le centre de gestion des transports publics (MCPT).",
        "apps": []
      }
    ]
  },
  {
    "key": "hobart",
    "city": "Hobart",
    "aliases": [
      "hobart"
    ],
    "country": "AU",
    "at": [
      -42.879,
      147.329
    ],
    "networks": [
      {
        "name": "Metro Tasmania",
        "operator": "Metro Tasmania",
        "modes": [
          "bus"
        ],
        "url": "https://www.metrotas.com.au/",
        "summary": "Réseau de bus de Hobart exploité par Metro Tasmania, avec horaires et planificateur de trajets.",
        "apps": []
      }
    ]
  },
  {
    "key": "hong-kong",
    "city": "Hong Kong",
    "aliases": [
      "hong kong",
      "hongkong",
      "xianggang"
    ],
    "country": "HK",
    "at": [
      22.278,
      114.175
    ],
    "networks": [
      {
        "name": "MTR (Hong Kong)",
        "operator": "MTR Corporation Limited",
        "modes": [
          "metro",
          "tram",
          "bus",
          "train"
        ],
        "url": "https://www.mtr.com.hk/en/customer/services/our_network_introduction.html",
        "summary": "Réseau ferroviaire MTR de Hong Kong : métro, Light Rail, Airport Express et réseau de bus de rabattement.",
        "apps": [
          {
            "name": "MTR Mobile",
            "role": "both",
            "ios": "https://apps.apple.com/app/id369295276",
            "android": "https://play.google.com/store/apps/details?id=com.mtr.mtrmobile"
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
    "key": "hyderabad",
    "city": "Hyderabad",
    "aliases": [
      "hyderabad"
    ],
    "country": "IN",
    "at": [
      17.384,
      78.456
    ],
    "networks": [
      {
        "name": "Hyderabad Metro (HMRL)",
        "operator": "Hyderabad Metro Rail Limited (HMRL)",
        "modes": [
          "metro"
        ],
        "url": "https://hmrl.co.in/",
        "summary": "Métro de Hyderabad (lignes Rouge, Verte et Bleue) : horaires, tarifs et services.",
        "apps": [
          {
            "name": "TSavaari",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1315061836",
            "android": "https://play.google.com/store/apps/details?id=com.minfy.tsavaari"
          }
        ]
      }
    ]
  },
  {
    "key": "innsbruck",
    "city": "Innsbruck",
    "aliases": [
      "innsbruck"
    ],
    "country": "AT",
    "at": [
      47.263,
      11.395
    ],
    "networks": [
      {
        "name": "IVB Innsbrucker Verkehrsbetriebe",
        "operator": "Innsbrucker Verkehrsbetriebe und Stubaitalbahn GmbH",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.ivb.at/fahrgast/linien/linienuebersicht/",
        "summary": "Tramways et bus urbains d’Innsbruck, ainsi que lignes régionales, exploités par l’IVB et la Stubaitalbahn.",
        "apps": [
          {
            "name": "IVB Tickets",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1396488878",
            "android": "https://play.google.com/store/apps/details?id=at.ivb.tickets"
          },
          {
            "name": "IVB-Scout",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=at.ivb.scout"
          }
        ]
      }
    ]
  },
  {
    "key": "islamabad",
    "city": "Islamabad",
    "aliases": [
      "islamabad"
    ],
    "country": "PK",
    "at": [
      33.721,
      73.043
    ],
    "networks": [
      {
        "name": "Pakistan Metrobus",
        "operator": "Punjab Mass Transit Authority (PMA)",
        "modes": [
          "bus"
        ],
        "url": "https://pma.punjab.gov.pk/",
        "summary": "Metrobus Islamabad-Rawalpindi, bus à haut niveau de service, exploité par la PMA.",
        "apps": []
      },
      {
        "name": "Réseau de bus CDA Islamabad",
        "operator": "Capital Development Authority (CDA)",
        "modes": [
          "bus"
        ],
        "url": "https://www.cda.gov.pk/cdaTransitMap",
        "summary": "Lignes de bus de la CDA à Islamabad (FR, ST), avec plan de transit officiel.",
        "apps": [
          {
            "name": "CDA Metro App",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6748020370",
            "android": "https://play.google.com/store/apps/details?id=com.kentkart.cdamobile"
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
    "key": "izmir",
    "city": "Izmir",
    "aliases": [
      "izmir",
      "smyrna",
      "smyrne"
    ],
    "country": "TR",
    "at": [
      38.413,
      27.138
    ],
    "networks": [
      {
        "name": "ESHOT et métro d'Izmir (municipalité)",
        "operator": "Izmir Metropolitan Municipality",
        "modes": [
          "bus",
          "metro"
        ],
        "url": "https://www.izmir.bel.tr/en/transportation-guide/494/17",
        "summary": "Bus ESHOT et métro d’Izmir, transports urbains gérés par la municipalité métropolitaine.",
        "apps": []
      }
    ]
  },
  {
    "key": "jakarta",
    "city": "Jakarta",
    "aliases": [
      "djakarta",
      "jakarta"
    ],
    "country": "ID",
    "at": [
      -6.215,
      106.845
    ],
    "networks": [
      {
        "name": "Transjakarta",
        "operator": "PT Transportasi Jakarta",
        "modes": [
          "bus"
        ],
        "url": "https://transjakarta.co.id/",
        "summary": "Bus à haut niveau de service (BRT) de Jakarta, avec lignes Feeder et Mikrotrans.",
        "apps": [
          {
            "name": "TJ:Transjakarta",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6502437836",
            "android": "https://play.google.com/store/apps/details?id=com.transjakmobile"
          }
        ]
      }
    ]
  },
  {
    "key": "jeju",
    "city": "Jeju",
    "aliases": [
      "cheju",
      "jeju"
    ],
    "country": "KR",
    "at": [
      33.51,
      126.522
    ],
    "networks": [
      {
        "name": "Jeju Bus",
        "operator": "Jeju Special Self-Governing Province",
        "modes": [
          "bus"
        ],
        "url": "https://bus.jeju.go.kr/",
        "summary": "Réseau de bus de l’île de Jeju, géré par la province et son système d’information sur les bus.",
        "apps": []
      }
    ]
  },
  {
    "key": "jerusalem",
    "city": "Jérusalem",
    "aliases": [
      "al-quds",
      "jerusalem",
      "yerushalayim"
    ],
    "country": "IL",
    "at": [
      31.769,
      35.216
    ],
    "networks": [
      {
        "name": "Jerusalem Light Rail (ligne rouge)",
        "modes": [
          "tram"
        ],
        "url": "https://jet.gov.il/en/information",
        "summary": "Tramway léger de Jérusalem (ligne rouge), avec informations officielles sur les transports de la ville.",
        "apps": []
      }
    ]
  },
  {
    "key": "johannesburg",
    "city": "Johannesburg",
    "aliases": [
      "joburg",
      "johannesburg"
    ],
    "country": "ZA",
    "at": [
      -26.202,
      28.044
    ],
    "networks": [
      {
        "name": "Rea Vaya",
        "modes": [
          "bus"
        ],
        "url": "https://reavaya.org.za/",
        "summary": "Réseau de bus à haut niveau de service de Johannesburg : lignes troncales, complémentaires et feeder.",
        "apps": []
      }
    ]
  },
  {
    "key": "johor-bahru",
    "city": "Johor Bahru",
    "aliases": [
      "johor bahru"
    ],
    "country": "MY",
    "at": [
      1.466,
      103.758
    ],
    "networks": [
      {
        "name": "BAS.MY Johor Bahru",
        "operator": "Handal Indah Sdn Bhd (Causeway Link)",
        "modes": [
          "bus"
        ],
        "url": "https://www.causewaylink.com.my/routes-schedules/bas-my-johor-bahru/",
        "summary": "Réseau de bus urbains BAS.MY à Johor Bahru, exploité par Causeway Link.",
        "apps": []
      }
    ]
  },
  {
    "key": "kanazawa",
    "city": "Kanazawa",
    "aliases": [
      "kanazawa"
    ],
    "country": "JP",
    "at": [
      36.564,
      136.659
    ],
    "networks": [
      {
        "name": "Hokutetsu (Hokuriku Railroad) bus",
        "operator": "北陸鉄道株式会社",
        "modes": [
          "bus"
        ],
        "url": "https://www.hokutetsu.co.jp/en/highway/",
        "summary": "Réseau de bus de Kanazawa exploité par Hokutetsu (北鉄), avec la navette Loop Bus et les lignes vers l’aéroport.",
        "apps": [
          {
            "name": "のりまっし金沢 (Norimasshi Kanazawa)",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=jp.ishikawa.kanazawa.city.norimasshi"
          }
        ]
      }
    ]
  },
  {
    "key": "kaohsiung",
    "city": "Kaohsiung",
    "aliases": [
      "gaoxiong",
      "kaohsiung"
    ],
    "country": "TW",
    "at": [
      22.616,
      120.313
    ],
    "networks": [
      {
        "name": "Kaohsiung MRT",
        "operator": "Kaohsiung Rapid Transit Corporation",
        "modes": [
          "metro",
          "tram"
        ],
        "url": "https://gojet.krtco.com.tw/",
        "summary": "Métro et tramway léger de Kaohsiung (Kaohsiung Rapid Transit) : cartes, pass et tarifs.",
        "apps": [
          {
            "name": "Kaohsiung GO!",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6757413402",
            "android": "https://play.google.com/store/apps/details?id=travel.kaohsiung.app"
          }
        ]
      }
    ]
  },
  {
    "key": "katmandou",
    "city": "Katmandou",
    "aliases": [
      "kathmandou",
      "kathmandu",
      "katmandou"
    ],
    "country": "NP",
    "at": [
      27.702,
      85.321
    ],
    "networks": [
      {
        "name": "Sajha Yatayat",
        "operator": "Sajha Yatayat (coopérative)",
        "modes": [
          "bus"
        ],
        "url": "https://sajhayatayat.com.np/",
        "summary": "Coopérative de bus Sajha Yatayat : lignes de la vallée de Katmandou et longue distance.",
        "apps": []
      }
    ]
  },
  {
    "key": "kaunas",
    "city": "Kaunas",
    "aliases": [
      "kaunas"
    ],
    "country": "LT",
    "at": [
      54.902,
      23.909
    ],
    "networks": [
      {
        "name": "Kauno viešasis transportas (KVT)",
        "operator": "Kauno autobusai",
        "modes": [
          "bus"
        ],
        "url": "https://www.kaunas.lt/kvt/",
        "summary": "Réseau de bus et trolleybus urbains de Kaunas, géré par la municipalité, avec horaires publiés sur stops.lt.",
        "apps": [
          {
            "name": "Žiogas",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1435882547",
            "android": "https://play.google.com/store/apps/details?id=com.kvt.ziogas"
          },
          {
            "name": "Transport Voice",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.kvt.voice.app"
          }
        ]
      }
    ]
  },
  {
    "key": "kobe",
    "city": "Kobe",
    "aliases": [
      "kobe"
    ],
    "country": "JP",
    "at": [
      34.691,
      135.183
    ],
    "networks": [
      {
        "name": "Kobe City Subway and Bus",
        "operator": "Kobe City Transportation Bureau",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://kotsu.city.kobe.lg.jp/english/en-subway/",
        "summary": "Métro et bus municipaux de Kobe, exploités par le Bureau des transports de la ville de Kobe.",
        "apps": [
          {
            "name": "KOBE Transit Search",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=jp.kobe.kotsu.kobenoritsugi"
          }
        ]
      }
    ]
  },
  {
    "key": "kochi",
    "city": "Kochi",
    "aliases": [
      "cochin",
      "kochi"
    ],
    "country": "IN",
    "at": [
      9.94,
      76.26
    ],
    "networks": [
      {
        "name": "Kochi Metro (KMRL) et Water Metro",
        "operator": "Kochi Metro Rail Limited (KMRL)",
        "modes": [
          "metro",
          "ferry"
        ],
        "url": "https://corporate.kochimetro.org/",
        "summary": "Métro de Kochi et ferries Water Metro, exploités par KMRL au Kerala.",
        "apps": [
          {
            "name": "Kochi1",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1573540630",
            "android": "https://play.google.com/store/apps/details?id=com.transitfe"
          }
        ]
      }
    ]
  },
  {
    "key": "kosice",
    "city": "Košice",
    "aliases": [
      "kosice"
    ],
    "country": "SK",
    "at": [
      48.714,
      21.258
    ],
    "networks": [
      {
        "name": "DPMK Košice",
        "operator": "Dopravný podnik mesta Košice, a.s.",
        "modes": [
          "bus"
        ],
        "url": "https://www.dpmk.sk/",
        "summary": "Réseau de bus et trolleybus urbains de Košice (MHD), exploité par le DPMK, avec horaires par ligne.",
        "apps": []
      }
    ]
  },
  {
    "key": "koweit",
    "city": "Koweït",
    "aliases": [
      "al-kuwait",
      "koweit",
      "kuwait"
    ],
    "country": "KW",
    "at": [
      29.367,
      47.974
    ],
    "networks": [
      {
        "name": "Kuwait Public Transport Company (KPTC)",
        "operator": "Kuwait Public Transport Company (KPTC)",
        "modes": [
          "bus"
        ],
        "url": "https://www.kptc.com.kw",
        "summary": "Réseau de bus publics du Koweït exploité par la KPTC, société publique de transport.",
        "apps": []
      }
    ]
  },
  {
    "key": "kuala-lumpur",
    "city": "Kuala Lumpur",
    "aliases": [
      "kuala lumpur"
    ],
    "country": "MY",
    "at": [
      3.141,
      101.687
    ],
    "networks": [
      {
        "name": "Rapid KL",
        "operator": "Prasarana Malaysia Berhad",
        "modes": [
          "metro",
          "train",
          "bus"
        ],
        "url": "https://myrapid.com.my/bus-train/rapid-kl",
        "summary": "Réseau Rapid KL de Kuala Lumpur : bus, rail et monorail, exploités par Prasarana.",
        "apps": [
          {
            "name": "MyRapid PULSE",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6736607730",
            "android": "https://play.google.com/store/apps/details?id=com.prasarana.pulse.v4"
          }
        ]
      }
    ]
  },
  {
    "key": "kyoto",
    "city": "Kyoto",
    "aliases": [
      "kyoto"
    ],
    "country": "JP",
    "at": [
      35.021,
      135.754
    ],
    "networks": [
      {
        "name": "Kyoto City Bus & Subway",
        "operator": "Kyoto Municipal Transportation Bureau",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www2.city.kyoto.lg.jp/kotsu/webguide/en/",
        "summary": "Bus et métro municipaux de Kyoto, avec plans, horaires et guide d’utilisation du Bureau des transports de la ville.",
        "apps": []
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
    "key": "la-haye",
    "city": "La Haye",
    "aliases": [
      "den haag",
      "la haye",
      "the hague"
    ],
    "country": "NL",
    "at": [
      52.077,
      4.299
    ],
    "networks": [
      {
        "name": "HTM - La Haye",
        "operator": "HTM Personenvervoer N.V.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.htm.nl/",
        "summary": "Réseau de tramways et de bus de La Haye exploité par HTM, avec planificateur et billets.",
        "apps": [
          {
            "name": "HTM info & tickets",
            "role": "both",
            "ios": "https://apps.apple.com/app/id977928458",
            "android": "https://play.google.com/store/apps/details?id=nl.infoplazamob.htm"
          }
        ]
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
    "key": "la-rochelle",
    "city": "La Rochelle",
    "aliases": [
      "la rochelle"
    ],
    "country": "FR",
    "at": [
      46.159,
      -1.151
    ],
    "networks": [
      {
        "name": "Yélo (CDA La Rochelle)",
        "modes": [
          "bus"
        ],
        "url": "https://www.yelo-larochelle.fr/",
        "summary": "Réseau de bus Yélo de la Communauté d’agglomération de La Rochelle, avec fiches horaires et plans.",
        "apps": [
          {
            "name": "Yélo",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1266717164",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.rochelle"
          }
        ]
      }
    ]
  },
  {
    "key": "lagos",
    "city": "Lagos",
    "aliases": [
      "lagos"
    ],
    "country": "NG",
    "at": [
      6.454,
      3.395
    ],
    "networks": [
      {
        "name": "LAMATA (Lagos Metropolitan Area Transport Authority)",
        "modes": [
          "bus"
        ],
        "url": "https://lamata-ng.com",
        "summary": "Autorité de l’État de Lagos qui planifie et régule les transports publics, dont le BRT.",
        "apps": []
      }
    ]
  },
  {
    "key": "lahore",
    "city": "Lahore",
    "aliases": [
      "lahore"
    ],
    "country": "PK",
    "at": [
      31.583,
      74.323
    ],
    "networks": [
      {
        "name": "Lahore Metrobus",
        "operator": "Punjab Masstransit Authority (PMA)",
        "modes": [
          "bus"
        ],
        "url": "https://pma.punjab.gov.pk/node/12",
        "summary": "Metrobus de Lahore (BRT), exploité par la Punjab Masstransit Authority.",
        "apps": []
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
    "key": "las-palmas",
    "city": "Las Palmas de Gran Canaria",
    "aliases": [
      "las palmas",
      "las palmas de gran canaria"
    ],
    "country": "ES",
    "at": [
      28.102,
      -15.416
    ],
    "networks": [
      {
        "name": "Guaguas Municipales",
        "operator": "Guaguas Municipales S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.guaguas.com/",
        "summary": "Réseau de bus municipal de Las Palmas de Gran Canaria (Guaguas Municipales), avec horaires et arrêts par ligne.",
        "apps": [
          {
            "name": "GuaguasLPA",
            "role": "both",
            "ios": "https://apps.apple.com/app/id915709667",
            "android": "https://play.google.com/store/apps/details?id=com.desicsl.milinea"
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
    "key": "lausanne",
    "city": "Lausanne",
    "aliases": [
      "lausanne"
    ],
    "country": "CH",
    "at": [
      46.516,
      6.633
    ],
    "networks": [
      {
        "name": "tl - Transports publics lausannois",
        "operator": "Transports publics de la région lausannoise SA (tl)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.t-l.ch/",
        "summary": "Métro m2 et bus urbains de Lausanne, exploités par les tl, avec horaires imprimables par ligne et par arrêt.",
        "apps": [
          {
            "name": "tl",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1470402943",
            "android": "https://play.google.com/store/apps/details?id=ch.tl.tl"
          }
        ]
      }
    ]
  },
  {
    "key": "le-caire",
    "city": "Le Caire",
    "aliases": [
      "al-qahira",
      "caire",
      "cairo",
      "le caire"
    ],
    "country": "EG",
    "at": [
      30.063,
      31.25
    ],
    "networks": [
      {
        "name": "Métro du Caire",
        "modes": [
          "metro"
        ],
        "url": "https://cairo.gov.eg/en/governorate-services/transportation-services/metro/",
        "summary": "Métro du Caire, lignes et stations présentées par le gouvernorat du Caire.",
        "apps": [
          {
            "name": "مترو القاهرة ECM (Cairo Metro ECM)",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.cairo.metro.app"
          }
        ]
      }
    ]
  },
  {
    "key": "le-cap",
    "city": "Le Cap",
    "aliases": [
      "cape town",
      "kaapstad",
      "le cap"
    ],
    "country": "ZA",
    "at": [
      -33.926,
      18.423
    ],
    "networks": [
      {
        "name": "MyCiTi",
        "modes": [
          "bus"
        ],
        "url": "https://www.myciti.org.za/en/timetables/",
        "summary": "Réseau de bus à haut niveau de service de la ville du Cap, exploité par la municipalité.",
        "apps": [
          {
            "name": "MyCiTi Cape Town Official App",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1437907875",
            "android": "https://play.google.com/store/apps/details?id=com.myciti.app.myciti"
          }
        ]
      }
    ]
  },
  {
    "key": "le-havre",
    "city": "Le Havre",
    "aliases": [
      "le havre"
    ],
    "country": "FR",
    "at": [
      49.494,
      0.108
    ],
    "networks": [
      {
        "name": "LiA (Le Havre Seine Métropole)",
        "operator": "Transdev Le Havre",
        "modes": [
          "tram",
          "bus",
          "funicular"
        ],
        "url": "https://www.transports-lia.fr/",
        "summary": "Réseau de deux lignes de tramway, de bus et d’un funiculaire de la Métropole Le Havre Seine, avec horaires.",
        "apps": []
      }
    ]
  },
  {
    "key": "le-mans",
    "city": "Le Mans",
    "aliases": [
      "le mans"
    ],
    "country": "FR",
    "at": [
      48.004,
      0.197
    ],
    "networks": [
      {
        "name": "SETRAM (Le Mans Métropole)",
        "operator": "SETRAM",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.setram.fr/",
        "summary": "Réseau de deux lignes de tramway et de bus de Le Mans Métropole, avec horaires et plans.",
        "apps": [
          {
            "name": "Setram",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=com.kisiodigital.setram"
          }
        ]
      }
    ]
  },
  {
    "key": "leeds",
    "city": "Leeds",
    "aliases": [
      "leeds"
    ],
    "country": "GB",
    "at": [
      53.796,
      -1.548
    ],
    "networks": [
      {
        "name": "West Yorkshire Metro",
        "operator": "West Yorkshire Metro (autorité de transport de West Yorkshire)",
        "modes": [
          "bus"
        ],
        "url": "https://www.wymetro.com/buses/bus-timetables/",
        "summary": "Réseau de bus de Leeds coordonné par West Yorkshire Metro, avec horaires et plan de voyage en ligne.",
        "apps": []
      }
    ]
  },
  {
    "key": "leipzig",
    "city": "Leipzig",
    "aliases": [
      "leipzig"
    ],
    "country": "DE",
    "at": [
      51.34,
      12.371
    ],
    "networks": [
      {
        "name": "LVB (Leipzig)",
        "operator": "Leipziger Verkehrsbetriebe (LVB) GmbH",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://lvb.de/",
        "summary": "Réseau de tramways et de bus de Leipzig exploité par LVB, avec horaires et plans du réseau.",
        "apps": [
          {
            "name": "LeipzigMOVE",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1513894104",
            "android": "https://play.google.com/store/apps/details?id=de.tafmobile.mobility.leipzigmove"
          }
        ]
      }
    ]
  },
  {
    "key": "liege",
    "city": "Liège",
    "aliases": [
      "liege"
    ],
    "country": "BE",
    "at": [
      50.634,
      5.567
    ],
    "networks": [
      {
        "name": "TEC Liège-Verviers",
        "operator": "Opérateur de Transport de Wallonie (OTW)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.letec.be/",
        "summary": "Réseau de bus et de tram (T1) de Liège, avec lignes BUSWAY et Connect, exploité par le TEC.",
        "apps": [
          {
            "name": "TEC",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1438618535",
            "android": "https://play.google.com/store/apps/details?id=be.otw.tecmobile"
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
    "key": "limoges",
    "city": "Limoges",
    "aliases": [
      "limoges"
    ],
    "country": "FR",
    "at": [
      45.834,
      1.262
    ],
    "networks": [
      {
        "name": "TCL (Limoges Métropole)",
        "operator": "Société des Transports en Commun de Limoges Métropole (STCL)",
        "modes": [
          "bus"
        ],
        "url": "https://www.stcl.fr/",
        "summary": "Réseau de bus TCL de Limoges Métropole, avec fiches horaires par ligne à télécharger.",
        "apps": [
          {
            "name": "MyTCL App'",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6755533827"
          }
        ]
      }
    ]
  },
  {
    "key": "linz",
    "city": "Linz",
    "aliases": [
      "linz"
    ],
    "country": "AT",
    "at": [
      48.306,
      14.286
    ],
    "networks": [
      {
        "name": "LINZ AG LINIEN",
        "operator": "LINZ LINIEN GmbH",
        "modes": [
          "bus"
        ],
        "url": "https://www.linzag.at/portal/de/privatkunden/unterwegs/fahrplan___netz/liniennetzplan",
        "summary": "Réseau de bus urbains de Linz, exploité par LINZ AG LINIEN, avec plan du réseau et horaires par ligne.",
        "apps": [
          {
            "name": "LinzMobil",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1499833574",
            "android": "https://play.google.com/store/apps/details?id=at.upstream.linzmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "liverpool",
    "city": "Liverpool",
    "aliases": [
      "liverpool"
    ],
    "country": "GB",
    "at": [
      53.411,
      -2.978
    ],
    "networks": [
      {
        "name": "Merseytravel",
        "operator": "Merseytravel",
        "modes": [
          "bus"
        ],
        "url": "https://www.merseytravel.gov.uk/",
        "summary": "Réseau de bus de Liverpool coordonné par Merseytravel, autorité des transports de Merseyside.",
        "apps": [
          {
            "name": "Merseytravel Journey Planner",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6749371477",
            "android": "https://play.google.com/store/apps/details?id=com.mentz.mergullivrapp"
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
    "key": "lodz",
    "city": "Łódź",
    "aliases": [
      "lodz",
      "łódź"
    ],
    "country": "PL",
    "at": [
      51.771,
      19.474
    ],
    "networks": [
      {
        "name": "MPK-Łódź",
        "operator": "MPK-Łódź Spółka z o.o.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.mpk.lodz.pl/",
        "summary": "Tramways et bus urbains de Łódź, exploités par MPK-Łódź, avec recherche d’horaires par jour et par heure.",
        "apps": [
          {
            "name": "MigAppka",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id6752897190",
            "android": "https://play.google.com/store/apps/details?id=pl.lodz.mpk.migappka"
          }
        ]
      }
    ]
  },
  {
    "key": "lorient",
    "city": "Lorient",
    "aliases": [
      "lorient"
    ],
    "country": "FR",
    "at": [
      47.746,
      -3.366
    ],
    "networks": [
      {
        "name": "IZILO (Lorient Agglomération)",
        "operator": "RD Lorient Agglomération",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.izilo.bzh/",
        "summary": "Réseau de bus et de bateaux-bus de Lorient Agglomération (IZILO), avec fiches horaires et plan interactif.",
        "apps": [
          {
            "name": "Izilo",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1409695018",
            "android": "https://play.google.com/store/apps/details?id=com.is.android.lorient"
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
    "key": "lucerne",
    "city": "Lucerne",
    "aliases": [
      "lucerne",
      "luzern"
    ],
    "country": "CH",
    "at": [
      47.05,
      8.306
    ],
    "networks": [
      {
        "name": "VBL - Verkehrsbetriebe Luzern",
        "operator": "Verkehrsbetriebe Luzern AG",
        "modes": [
          "bus"
        ],
        "url": "https://www.vbl.ch/",
        "summary": "Réseau de bus urbains de Lucerne (Luzern), exploité par les VBL, avec horaires par arrêt et plan des zones.",
        "apps": [
          {
            "name": "öV-LIVE",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id913073904",
            "android": "https://play.google.com/store/apps/details?id=com.mdv.vblCompanion"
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
    "key": "macao",
    "city": "Macao",
    "aliases": [
      "macao",
      "macau"
    ],
    "country": "MO",
    "at": [
      22.201,
      113.546
    ],
    "networks": [
      {
        "name": "Macao Light Rapid Transit (LRT)",
        "operator": "Macao Light Rapid Transit Corporation (MLM)",
        "modes": [
          "tram"
        ],
        "url": "https://www.mlm.com.mo/en/route.html",
        "summary": "Métro léger de Macao exploité par MLM : lignes Taipa, Seac Pai Van et Hengqin, tarifs et horaires.",
        "apps": [
          {
            "name": "Macao Smart Go",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1599029366",
            "android": "https://play.google.com/store/apps/details?id=mo.gov.dsat.dis.travel"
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
    "key": "malmo",
    "city": "Malmö",
    "aliases": [
      "malmo"
    ],
    "country": "SE",
    "at": [
      55.606,
      13.001
    ],
    "networks": [
      {
        "name": "Skånetrafiken (Malmö)",
        "operator": "Skånetrafiken (Region Skåne)",
        "modes": [
          "bus"
        ],
        "url": "https://www.skanetrafiken.se/",
        "summary": "Réseau de bus urbains de Malmö, exploité par Skånetrafiken (Région de Scanie), avec horaires et plans de ligne.",
        "apps": [
          {
            "name": "Skånetrafiken",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1180539331",
            "android": "https://play.google.com/store/apps/details?id=se.skanetrafiken.washington"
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
    "key": "manama",
    "city": "Manama",
    "aliases": [
      "al-manama",
      "bahrain",
      "bahrein",
      "manama"
    ],
    "country": "BH",
    "at": [
      26.228,
      50.586
    ],
    "networks": [
      {
        "name": "Bus publics de Bahreïn (ministère des Transports)",
        "modes": [
          "bus"
        ],
        "url": "https://www.mtt.gov.bh/bus",
        "summary": "Bus publics de Bahreïn, réseau présenté par le ministère des Transports et des Télécommunications.",
        "apps": []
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
    "key": "manille",
    "city": "Manille",
    "aliases": [
      "manila",
      "manille",
      "maynila"
    ],
    "country": "PH",
    "at": [
      14.604,
      120.982
    ],
    "networks": [
      {
        "name": "LRTA (LRT-1 et LRT-2)",
        "operator": "Light Rail Transit Authority",
        "modes": [
          "metro"
        ],
        "url": "https://www.lrta.gov.ph/",
        "summary": "Autorité du métro léger LRT-1 et LRT-2 de Manille : services et tarifs.",
        "apps": []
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
    "key": "mascate",
    "city": "Mascate",
    "aliases": [
      "mascate",
      "masqat",
      "muscat"
    ],
    "country": "OM",
    "at": [
      23.584,
      58.408
    ],
    "networks": [
      {
        "name": "Mwasalat",
        "operator": "Mwasalat",
        "modes": [
          "bus"
        ],
        "url": "https://mwasalat.om/",
        "summary": "Réseau de bus de Mascate et d’Oman exploité par Mwasalat, avec horaires et billets en ligne.",
        "apps": []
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
    "key": "melbourne",
    "city": "Melbourne",
    "aliases": [
      "melbourne"
    ],
    "country": "AU",
    "at": [
      -37.814,
      144.963
    ],
    "networks": [
      {
        "name": "PTV (Public Transport Victoria)",
        "modes": [
          "tram",
          "train",
          "bus"
        ],
        "url": "https://ptv.vic.gov.au/more/travelling-on-the-network",
        "summary": "Transports publics de Melbourne et de Victoria : trams, trains et bus, avec horaires et planificateur.",
        "apps": [
          {
            "name": "PTV app",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id318696180"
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
    "key": "metz",
    "city": "Metz",
    "aliases": [
      "metz"
    ],
    "country": "FR",
    "at": [
      49.12,
      6.177
    ],
    "networks": [
      {
        "name": "LE MET' (Eurométropole de Metz)",
        "modes": [
          "bus"
        ],
        "url": "https://www.lemet.fr/horaires/",
        "summary": "Réseau de bus de Metz Métropole (lignes Mettis, Lianes, Citeis, Proxis), avec fiches horaires par ligne.",
        "apps": [
          {
            "name": "LE MET' mobilités",
            "role": "both",
            "ios": "https://apps.apple.com/app/id918150045"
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
    "key": "murcie",
    "city": "Murcie",
    "aliases": [
      "murcia",
      "murcie"
    ],
    "country": "ES",
    "at": [
      37.987,
      -1.13
    ],
    "networks": [
      {
        "name": "Transportes de Murcia (TMurcia)",
        "operator": "Transportes de Murcia",
        "modes": [
          "bus"
        ],
        "url": "https://tmurcia.com/",
        "summary": "Réseau de bus urbains de Murcie exploité par Transportes de Murcia, avec lignes circulaires et radiales.",
        "apps": [
          {
            "name": "TMurciaBus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id781439907",
            "android": "https://play.google.com/store/apps/details?id=com.geoactio.tmurcia"
          }
        ]
      }
    ]
  },
  {
    "key": "nagasaki",
    "city": "Nagasaki",
    "aliases": [
      "nagasaki"
    ],
    "country": "JP",
    "at": [
      32.75,
      129.883
    ],
    "networks": [
      {
        "name": "Nagasaki Electric Tramway",
        "operator": "長崎電気軌道株式会社",
        "modes": [
          "tram"
        ],
        "url": "https://www.naga-den.com/pages/9/",
        "summary": "Tramway de Nagasaki exploité par Naga-den : lignes, horaires par arrêt, tarifs et cartes journalières.",
        "apps": []
      }
    ]
  },
  {
    "key": "nagoya",
    "city": "Nagoya",
    "aliases": [
      "nagoya"
    ],
    "country": "JP",
    "at": [
      35.181,
      136.906
    ],
    "networks": [
      {
        "name": "Nagoya City Subway and Bus",
        "operator": "Transportation Bureau City of Nagoya",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.kotsu.city.nagoya.jp/en/",
        "summary": "Métro et bus municipaux de Nagoya, exploités par le Bureau des transports de la ville de Nagoya.",
        "apps": [
          {
            "name": "Nagoya Transfer Navi (なごや乗換ナビ)",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1086491492",
            "android": "https://play.google.com/store/apps/details?id=jp.city.nagoya.jds_ngk"
          }
        ]
      }
    ]
  },
  {
    "key": "nairobi",
    "city": "Nairobi",
    "aliases": [
      "nairobi"
    ],
    "country": "KE",
    "at": [
      -1.283,
      36.817
    ],
    "networks": [
      {
        "name": "Nairobi Commuter Rail",
        "operator": "Kenya Railways",
        "modes": [
          "train"
        ],
        "url": "https://krc.co.ke/nairobi-commuter-rail-service/",
        "summary": "Train de banlieue de Nairobi, exploité par Kenya Railways.",
        "apps": []
      }
    ]
  },
  {
    "key": "nancy",
    "city": "Nancy",
    "aliases": [
      "nancy"
    ],
    "country": "FR",
    "at": [
      48.693,
      6.184
    ],
    "networks": [
      {
        "name": "STAN (Métropole du Grand Nancy)",
        "operator": "Keolis Grand Nancy",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.reseau-stan.com/",
        "summary": "Réseau de tramway et de bus de la Métropole du Grand Nancy, avec plans et fiches horaires.",
        "apps": [
          {
            "name": "STAN",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id521182500",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android.stan"
          }
        ]
      }
    ]
  },
  {
    "key": "nankin",
    "city": "Nankin",
    "aliases": [
      "nanjing",
      "nankin"
    ],
    "country": "CN",
    "at": [
      32.062,
      118.778
    ],
    "networks": [
      {
        "name": "Nanjing Metro",
        "operator": "Nanjing Metro Group Co., Ltd.",
        "modes": [
          "metro"
        ],
        "url": "https://english.nanjing.gov.cn/LivinginNanjing/Transportation/202405/t20240508_4660988.html",
        "summary": "Métro de Nankin (Nanjing), exploité par Nanjing Metro Group, présenté sur le portail officiel de la municipalité.",
        "apps": [
          {
            "name": "与宁同行",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1600886078"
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
    "key": "newcastle",
    "city": "Newcastle",
    "aliases": [
      "newcastle"
    ],
    "country": "AU",
    "at": [
      -32.93,
      151.78
    ],
    "networks": [
      {
        "name": "Newcastle Transport",
        "operator": "Newcastle Transport",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://newcastletransport.info/",
        "summary": "Réseau de bus et ferries de Newcastle, exploité par Newcastle Transport pour Transport for NSW.",
        "apps": []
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
    "key": "nicosie",
    "city": "Nicosie",
    "aliases": [
      "lefkosa",
      "lefkosia",
      "nicosia",
      "nicosie"
    ],
    "country": "CY",
    "at": [
      35.173,
      33.354
    ],
    "networks": [
      {
        "name": "Cyprus Public Transport (CPT)",
        "operator": "Cyprus Public Transport (CPT)",
        "modes": [
          "bus"
        ],
        "url": "https://publictransport.com.cy/",
        "summary": "Bus urbains de Nicosie et Larnaca exploités par Cyprus Public Transport.",
        "apps": []
      }
    ]
  },
  {
    "key": "nimes",
    "city": "Nîmes",
    "aliases": [
      "nimes"
    ],
    "country": "FR",
    "at": [
      43.838,
      4.36
    ],
    "networks": [
      {
        "name": "Tango Bus (Nîmes Métropole)",
        "modes": [
          "bus"
        ],
        "url": "https://www.tangobus.fr/",
        "summary": "Réseau de bus Tango de Nîmes Métropole (lignes Tram’bus T, urbaines, périurbaines), avec guides horaires.",
        "apps": [
          {
            "name": "TangoBus",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1512996891"
          }
        ]
      }
    ]
  },
  {
    "key": "noumea",
    "city": "Nouméa",
    "aliases": [
      "noumea"
    ],
    "country": "NC",
    "at": [
      -22.274,
      166.449
    ],
    "networks": [
      {
        "name": "Tanéo",
        "modes": [
          "bus"
        ],
        "url": "https://www.taneo.nc/",
        "summary": "Réseau de bus Tanéo de Nouméa : lignes, horaires par arrêt et cartes Pass.",
        "apps": []
      }
    ]
  },
  {
    "key": "nuremberg",
    "city": "Nuremberg",
    "aliases": [
      "nuremberg",
      "nurnberg"
    ],
    "country": "DE",
    "at": [
      49.454,
      11.078
    ],
    "networks": [
      {
        "name": "VAG Nürnberg",
        "operator": "VAG Verkehrs-Aktiengesellschaft",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.vag.de/",
        "summary": "Réseau de métro, tramways et bus de Nuremberg exploité par VAG, avec plans et horaires par ligne.",
        "apps": [
          {
            "name": "NürnbergMOBIL",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1537763475",
            "android": "https://play.google.com/store/apps/details?id=de.nuernbergmobil"
          }
        ]
      }
    ]
  },
  {
    "key": "oran",
    "city": "Oran",
    "aliases": [
      "oran"
    ],
    "country": "DZ",
    "at": [
      35.699,
      -0.636
    ],
    "networks": [
      {
        "name": "Tramway d'Oran (SETRAM)",
        "operator": "SETRAM",
        "modes": [
          "tram"
        ],
        "url": "https://www.setram.dz/nos-reseaux/ORN",
        "summary": "Tramway d’Oran exploité par la SETRAM : page du réseau, tarifs et points de vente.",
        "apps": []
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
    "key": "orleans",
    "city": "Orléans",
    "aliases": [
      "orleans"
    ],
    "country": "FR",
    "at": [
      47.902,
      1.909
    ],
    "networks": [
      {
        "name": "TAO (Orléans Métropole)",
        "operator": "Keolis Métropole Orléans",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.orleans-metropole.fr/actions-et-services/mobilite-et-deplacements/tram-/-bus-/-transport-a-la-demande",
        "summary": "Réseau de deux lignes de tramway et de bus TAO d’Orléans Métropole, avec horaires et plans.",
        "apps": [
          {
            "name": "TAO Orléans",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1029503452",
            "android": "https://play.google.com/store/apps/details?id=fr.tao.adm"
          }
        ]
      }
    ]
  },
  {
    "key": "osaka",
    "city": "Osaka",
    "aliases": [
      "osaka"
    ],
    "country": "JP",
    "at": [
      34.694,
      135.501
    ],
    "networks": [
      {
        "name": "Osaka Metro",
        "operator": "OSAKA METRO CO.,LTD.",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://subway.osakametro.co.jp/en/guide/routemap.php",
        "summary": "Métro, New Tram et bus d’Osaka exploités par Osaka Metro : plans, tarifs et informations de service.",
        "apps": [
          {
            "name": "e METRO",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1645752142",
            "android": "https://play.google.com/store/apps/details?id=jp.co.osakametro.maas.emetro.app"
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
    "key": "oulan-bator",
    "city": "Oulan-Bator",
    "aliases": [
      "oulan-bator",
      "ulaanbaatar",
      "ulan bator"
    ],
    "country": "MN",
    "at": [
      47.908,
      106.883
    ],
    "networks": [
      {
        "name": "Bus d’Oulan-Bator",
        "operator": "Ulaanbaatar municipality, Public Transport Department",
        "modes": [
          "bus"
        ],
        "url": "https://www.transport.ub.gov.mn/p/96",
        "summary": "Réseau de bus public d’Oulan-Bator, géré par la municipalité : lignes, horaires et service de l’aéroport.",
        "apps": [
          {
            "name": "UBCARD",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6480404534",
            "android": "https://play.google.com/store/apps/details?id=com.publictransport.bus_passenger"
          }
        ]
      }
    ]
  },
  {
    "key": "padoue",
    "city": "Padoue",
    "aliases": [
      "padoue",
      "padova",
      "padua"
    ],
    "country": "IT",
    "at": [
      45.408,
      11.886
    ],
    "networks": [
      {
        "name": "Busitalia Veneto - Padova",
        "operator": "Busitalia Veneto S.p.A.",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.fsbusitalia.it/it/veneto/orari-e-linee.html",
        "summary": "Réseau urbain de Padoue : bus et tramway, exploités par Busitalia Veneto (groupe FS).",
        "apps": []
      }
    ]
  },
  {
    "key": "palerme",
    "city": "Palerme",
    "aliases": [
      "palerme",
      "palermo"
    ],
    "country": "IT",
    "at": [
      38.117,
      13.364
    ],
    "networks": [
      {
        "name": "AMAT Palermo",
        "operator": "AMAT Palermo S.p.A.",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.amat.pa.it/",
        "summary": "Réseau de bus et de tramways de Palerme exploité par AMAT, avec 4 lignes de tram.",
        "apps": [
          {
            "name": "MyAMAT",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6478278474",
            "android": "https://play.google.com/store/apps/details?id=net.pluservice.amatpalermo"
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
    "key": "papeete",
    "city": "Papeete",
    "aliases": [
      "papeete"
    ],
    "country": "PF",
    "at": [
      -17.535,
      -149.568
    ],
    "networks": [
      {
        "name": "Tere Tahiti (RTCT)",
        "operator": "Réseau de Transport en Commun de Tahiti (RTCT)",
        "modes": [
          "bus"
        ],
        "url": "https://www.service-public.pf/dtt/les-transports-en-commun",
        "summary": "Réseau de bus Tere Tahiti, 21 lignes régulières exploitées par la RTCT à Tahiti.",
        "apps": [
          {
            "name": "Tere Tahiti Mobilités",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6737310055",
            "android": "https://play.google.com/store/apps/details?id=pf.rtct.teretahitimobilites"
          }
        ]
      }
    ]
  },
  {
    "key": "patras",
    "city": "Patras",
    "aliases": [
      "patra",
      "patras"
    ],
    "country": "GR",
    "at": [
      38.246,
      21.735
    ],
    "networks": [
      {
        "name": "Astiko KTEL Patras",
        "operator": "Αστικό ΚΤΕΛ Πάτρας Α.Ε.",
        "modes": [
          "bus"
        ],
        "url": "https://www.astikopatras.gr/",
        "summary": "Réseau de bus urbains de Patras, exploité par l’ASTIKO KTEL Patras, avec fiches et horaires par ligne.",
        "apps": []
      }
    ]
  },
  {
    "key": "pau",
    "city": "Pau",
    "aliases": [
      "pau"
    ],
    "country": "FR",
    "at": [
      43.301,
      -0.37
    ],
    "networks": [
      {
        "name": "Idelis (Pau Béarn Pyrénées)",
        "modes": [
          "bus"
        ],
        "url": "https://www.idelis.fr/",
        "summary": "Réseau de bus Idelis de l’agglomération paloise, avec fiches horaires par ligne.",
        "apps": [
          {
            "name": "Idelis",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.actigraph.idelis.tabbarapp"
          }
        ]
      }
    ]
  },
  {
    "key": "pekin",
    "city": "Pékin",
    "aliases": [
      "beijing",
      "pekin"
    ],
    "country": "CN",
    "at": [
      39.907,
      116.397
    ],
    "networks": [
      {
        "name": "Beijing Subway",
        "operator": "Beijing Mass Transit Railway Operation Corp. Ltd.",
        "modes": [
          "metro"
        ],
        "url": "https://www.bjsubway.com/en/",
        "summary": "Métro de Pékin exploité par la Beijing MTR Operation Corp. : lignes, plans, tarifs et service voyageurs.",
        "apps": [
          {
            "name": "北京地铁-官方APP (Beijing Subway Official APP)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id739919563"
          }
        ]
      }
    ]
  },
  {
    "key": "perpignan",
    "city": "Perpignan",
    "aliases": [
      "perpignan"
    ],
    "country": "FR",
    "at": [
      42.697,
      2.895
    ],
    "networks": [
      {
        "name": "Sankéo (Perpignan Méditerranée Métropole)",
        "operator": "Keolis Perpignan Méditerranée",
        "modes": [
          "bus"
        ],
        "url": "https://www.sankeo.com/",
        "summary": "Réseau de bus Sankéo de Perpignan Méditerranée Métropole, avec fiches horaires et plans par ligne.",
        "apps": [
          {
            "name": "Sankéo",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6446176616",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.perpignan"
          }
        ]
      }
    ]
  },
  {
    "key": "perth",
    "city": "Perth",
    "aliases": [
      "perth"
    ],
    "country": "AU",
    "at": [
      -31.952,
      115.861
    ],
    "networks": [
      {
        "name": "Transperth",
        "operator": "Public Transport Authority (PTA) de Western Australia",
        "modes": [
          "bus",
          "train",
          "ferry"
        ],
        "url": "https://transperth.wa.gov.au/",
        "summary": "Réseau de bus, trains et ferries de Perth, géré par la Public Transport Authority d’Australie-Occidentale.",
        "apps": [
          {
            "name": "Transperth",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id786024974",
            "android": "https://play.google.com/store/apps/details?id=au.gov.wa.pta.transperth"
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
    "key": "phnom-penh",
    "city": "Phnom Penh",
    "aliases": [
      "phnom penh"
    ],
    "country": "KH",
    "at": [
      11.562,
      104.916
    ],
    "networks": [
      {
        "name": "Phnom Penh City Bus",
        "operator": "Phnom Penh City Bus Authority",
        "modes": [
          "bus"
        ],
        "url": "https://citybus.phnompenh.gov.kh/en",
        "summary": "Réseau de bus public de Phnom Penh : 13 lignes régulières et une ligne aéroport.",
        "apps": [
          {
            "name": "City Bus Official App",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1608841286",
            "android": "https://play.google.com/store/apps/details?id=kh.gov.ppcba.citybus"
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
    "key": "phuket",
    "city": "Phuket",
    "aliases": [
      "phuket"
    ],
    "country": "TH",
    "at": [
      7.891,
      98.398
    ],
    "networks": [
      {
        "name": "SmartBus Phuket",
        "modes": [
          "bus"
        ],
        "url": "https://smartbus-web.phuket.cloud/",
        "summary": "Service de bus public intelligent à Phuket : suivi en temps réel, lignes et horaires par arrêt.",
        "apps": []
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
    "key": "plovdiv",
    "city": "Plovdiv",
    "aliases": [
      "plovdiv"
    ],
    "country": "BG",
    "at": [
      42.154,
      24.75
    ],
    "networks": [
      {
        "name": "Bus de Plovdiv",
        "operator": "Община Пловдив (Municipality of Plovdiv)",
        "modes": [
          "bus"
        ],
        "url": "https://www.plovdiv.bg/",
        "summary": "Réseau de bus urbains de Plovdiv, géré par la municipalité, avec lignes, horaires, plans et arrêts.",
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
    "key": "poitiers",
    "city": "Poitiers",
    "aliases": [
      "poitiers"
    ],
    "country": "FR",
    "at": [
      46.581,
      0.335
    ],
    "networks": [
      {
        "name": "Vitalis (Grand Poitiers)",
        "operator": "Régie des Transports Poitevins",
        "modes": [
          "bus"
        ],
        "url": "https://www.vitalis-poitiers.fr/",
        "summary": "Réseau de bus Vitalis du Grand Poitiers, avec fiches horaires par ligne et plans interactifs.",
        "apps": [
          {
            "name": "Vitalis",
            "role": "both",
            "ios": "https://apps.apple.com/app/id828954126",
            "android": "https://play.google.com/store/apps/details?id=fr.catp.airweb.vitalis"
          }
        ]
      }
    ]
  },
  {
    "key": "port-louis",
    "city": "Port-Louis",
    "aliases": [
      "port louis"
    ],
    "country": "MU",
    "at": [
      -20.162,
      57.499
    ],
    "networks": [
      {
        "name": "CNT Bus",
        "operator": "National Transport Corporation (CNT)",
        "modes": [
          "bus"
        ],
        "url": "https://buscnt.mu/",
        "summary": "Réseau national de bus de Maurice exploité par la CNT, avec départs à Port-Louis.",
        "apps": [
          {
            "name": "MoBis",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6459828760",
            "android": "https://play.google.com/store/apps/details?id=com.softland.mobis"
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
    "key": "poznan",
    "city": "Poznań",
    "aliases": [
      "poznan"
    ],
    "country": "PL",
    "at": [
      52.407,
      16.93
    ],
    "networks": [
      {
        "name": "ZTM Poznań / MPK Poznań",
        "operator": "MPK Poznań Sp. z o.o.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.ztm.poznan.pl/",
        "summary": "Tramways et bus urbains de Poznań : l’autorité ZTM publie les lignes et horaires, l’opérateur est MPK Poznań.",
        "apps": [
          {
            "name": "PEKA",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id6444045517",
            "android": "https://play.google.com/store/apps/details?id=pl.poznan.peka.app"
          },
          {
            "name": "myMPK",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1469040691"
          }
        ]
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
    "key": "pune",
    "city": "Pune",
    "aliases": [
      "poona",
      "pune"
    ],
    "country": "IN",
    "at": [
      18.52,
      73.855
    ],
    "networks": [
      {
        "name": "PMPML (bus urbains)",
        "operator": "Pune Mahanagar Parivahan Mahamandal Ltd (PMPML)",
        "modes": [
          "bus"
        ],
        "url": "https://www.pmpml.org/en/services/regular-buses/",
        "summary": "Bus urbains de Pune (PMPML) : lignes régulières, Rainbow BRT, nuit et aéroport.",
        "apps": [
          {
            "name": "PMP E-Connect",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.pmp.econnect"
          }
        ]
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
    "key": "queenstown",
    "city": "Queenstown",
    "aliases": [
      "queenstown"
    ],
    "country": "NZ",
    "at": [
      -45.03,
      168.663
    ],
    "networks": [
      {
        "name": "Orbus Queenstown",
        "modes": [
          "bus"
        ],
        "url": "https://www.orc.govt.nz/public-transport/queenstown-buses",
        "summary": "Réseau de bus Orbus de Queenstown, horaires publiés par l’Otago Regional Council.",
        "apps": []
      }
    ]
  },
  {
    "key": "quimper",
    "city": "Quimper",
    "aliases": [
      "quimper"
    ],
    "country": "FR",
    "at": [
      47.996,
      -4.098
    ],
    "networks": [
      {
        "name": "QUB (Quimper Bretagne Occidentale)",
        "modes": [
          "bus"
        ],
        "url": "https://www.qub.fr/",
        "summary": "Réseau de bus QUB de Quimper Bretagne Occidentale, avec lignes, horaires et plans interactifs.",
        "apps": [
          {
            "name": "QUB l'appli",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1046521320",
            "android": "https://play.google.com/store/apps/details?id=fr.qub.adm"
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
    "key": "rabat",
    "city": "Rabat",
    "aliases": [
      "rabat"
    ],
    "country": "MA",
    "at": [
      34.013,
      -6.833
    ],
    "networks": [
      {
        "name": "Tramway Rabat-Salé",
        "operator": "Transdev Rabat Salé",
        "modes": [
          "tram"
        ],
        "url": "https://www.tram-way.ma/en/timetable/",
        "summary": "Tramway de Rabat-Salé, exploité par Transdev : horaires, billets et abonnements.",
        "apps": [
          {
            "name": "Tram Mobile",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1588746412",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.rabat"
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
    "key": "reims",
    "city": "Reims",
    "aliases": [
      "reims"
    ],
    "country": "FR",
    "at": [
      49.265,
      4.029
    ],
    "networks": [
      {
        "name": "Grand Reims Mobilités (Citura)",
        "operator": "Transdev Grand Reims",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.grandreims.fr/",
        "summary": "Réseau de tramway et de bus du Grand Reims (Citura), avec lignes et horaires.",
        "apps": [
          {
            "name": "Grand Reims Mobilités",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1182300033",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android_v2.citura"
          }
        ]
      }
    ]
  },
  {
    "key": "rennes",
    "city": "Rennes",
    "aliases": [
      "rennes"
    ],
    "country": "FR",
    "at": [
      48.114,
      -1.681
    ],
    "networks": [
      {
        "name": "STAR (Rennes Métropole)",
        "operator": "Keolis Rennes",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.star.fr/",
        "summary": "Réseau de bus et de métro (deux lignes) de Rennes Métropole, avec horaires et plans.",
        "apps": [
          {
            "name": "STAR : bus, métro à Rennes",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1237675720",
            "android": "https://play.google.com/store/apps/details?id=com.keolisrennes.starmobilites"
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
    "key": "rijeka",
    "city": "Rijeka",
    "aliases": [
      "rijeka"
    ],
    "country": "HR",
    "at": [
      45.327,
      14.442
    ],
    "networks": [
      {
        "name": "Autotrolej Rijeka",
        "operator": "Autotrolej d.o.o.",
        "modes": [
          "bus"
        ],
        "url": "https://www.autotrolej.hr/",
        "summary": "Réseau de bus urbains et interurbains de Rijeka, exploité par Autotrolej, avec horaires par ligne.",
        "apps": []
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
    "key": "riyad",
    "city": "Riyad",
    "aliases": [
      "riyad",
      "riyadh"
    ],
    "country": "SA",
    "at": [
      24.631,
      46.713
    ],
    "networks": [
      {
        "name": "Riyadh Metro et bus",
        "operator": "Royal Commission for Riyadh City",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.rpt.sa/",
        "summary": "Métro et bus de Riyad gérés par la Royal Commission for Riyadh City : billets, passes et réseau.",
        "apps": [
          {
            "name": "Darb",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1549817739"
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
    "key": "rotorua",
    "city": "Rotorua",
    "aliases": [
      "rotorua"
    ],
    "country": "NZ",
    "at": [
      -38.139,
      176.245
    ],
    "networks": [
      {
        "name": "Rotorua CityRide (Bay Bus)",
        "operator": "Bay of Plenty Regional Council",
        "modes": [
          "bus"
        ],
        "url": "https://baybus.co.nz/",
        "summary": "Réseau de bus urbain CityRide de Rotorua, horaires publiés sur le site Bay Bus du conseil régional.",
        "apps": []
      }
    ]
  },
  {
    "key": "rotterdam",
    "city": "Rotterdam",
    "aliases": [
      "rotterdam"
    ],
    "country": "NL",
    "at": [
      51.922,
      4.479
    ],
    "networks": [
      {
        "name": "RET - Rotterdam",
        "operator": "RET (Rotterdamse Elektrische Tram)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.ret.nl/",
        "summary": "Réseau de métro, tramways et bus de Rotterdam exploité par RET, avec billets mobiles et titres de voyage.",
        "apps": [
          {
            "name": "RET",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1619325571",
            "android": "https://play.google.com/store/apps/details?id=nl.infoplazamob.ret"
          }
        ]
      }
    ]
  },
  {
    "key": "rouen",
    "city": "Rouen",
    "aliases": [
      "rouen"
    ],
    "country": "FR",
    "at": [
      49.443,
      1.103
    ],
    "networks": [
      {
        "name": "Astuce (Métropole Rouen Normandie)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.myastuce.fr/",
        "summary": "Réseau de métro, de lignes TEOR et de bus de la Métropole Rouen Normandie, avec horaires par ligne et par arrêt.",
        "apps": []
      }
    ]
  },
  {
    "key": "rovaniemi",
    "city": "Rovaniemi",
    "aliases": [
      "rovaniemi"
    ],
    "country": "FI",
    "at": [
      66.499,
      25.689
    ],
    "networks": [
      {
        "name": "Linkkari (Rovaniemi)",
        "operator": "Rovaniemen kaupunki",
        "modes": [
          "bus"
        ],
        "url": "https://international.rovaniemi.fi/Arctic-Hometown/Living/Transportation-and-Parking",
        "summary": "Réseau de bus urbain Linkkari de Rovaniemi, organisé par la ville, avec horaires et plans.",
        "apps": []
      }
    ]
  },
  {
    "key": "saint-denis-reunion",
    "city": "Saint-Denis de La Réunion",
    "aliases": [
      "saint denis",
      "saint-denis de la reunion"
    ],
    "country": "RE",
    "at": [
      -20.879,
      55.448
    ],
    "networks": [
      {
        "name": "Car Jaune",
        "operator": "Cap Run (délégataire depuis septembre 2025)",
        "modes": [
          "bus"
        ],
        "url": "https://www.carjaune.re",
        "summary": "Réseau régional de bus Car Jaune de La Réunion, géré par la Région Réunion.",
        "apps": [
          {
            "name": "Car Jaune",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1053560123",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android_v2.carjaune"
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
    "key": "saint-etienne",
    "city": "Saint-Étienne",
    "aliases": [
      "saint etienne"
    ],
    "country": "FR",
    "at": [
      45.434,
      4.39
    ],
    "networks": [
      {
        "name": "STAS (Saint-Étienne Métropole)",
        "operator": "Saint-Étienne Métropole (réseau STAS)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.reseau-stas.fr/",
        "summary": "Réseau de tramways et de bus de Saint-Étienne Métropole, avec horaires par ligne et par arrêt.",
        "apps": [
          {
            "name": "Moovizy Saint-Etienne",
            "role": "both",
            "ios": "https://apps.apple.com/app/id944230356",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android_v2.stas"
          }
        ]
      }
    ]
  },
  {
    "key": "saint-malo",
    "city": "Saint-Malo",
    "aliases": [
      "saint malo"
    ],
    "country": "FR",
    "at": [
      48.649,
      -2.026
    ],
    "networks": [
      {
        "name": "MAT - Malo Agglo Transports (Saint-Malo Agglomération)",
        "modes": [
          "bus"
        ],
        "url": "https://www.reseau-mat.fr/",
        "summary": "Réseau de bus MAT de Saint-Malo Agglomération, avec plan général et fiches horaires par ligne.",
        "apps": []
      }
    ]
  },
  {
    "key": "saint-pierre-reunion",
    "city": "Saint-Pierre de La Réunion",
    "aliases": [
      "saint pierre",
      "saint-pierre de la reunion"
    ],
    "country": "RE",
    "at": [
      -21.342,
      55.478
    ],
    "networks": [
      {
        "name": "Car Jaune",
        "operator": "Cap Run (délégataire depuis septembre 2025)",
        "modes": [
          "bus"
        ],
        "url": "https://www.carjaune.re",
        "summary": "Réseau régional de bus Car Jaune de La Réunion, géré par la Région Réunion.",
        "apps": [
          {
            "name": "Car Jaune",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1053560123",
            "android": "https://play.google.com/store/apps/details?id=fr.cityway.android_v2.carjaune"
          }
        ]
      }
    ]
  },
  {
    "key": "saint-sebastien",
    "city": "Saint-Sébastien",
    "aliases": [
      "donostia",
      "saint-sebastien",
      "san sebastian"
    ],
    "country": "ES",
    "at": [
      43.313,
      -1.975
    ],
    "networks": [
      {
        "name": "Dbus - Donostia / Saint-Sébastien",
        "operator": "Compañía del Tranvía de San Sebastián, S.A.",
        "modes": [
          "bus"
        ],
        "url": "https://dbus.eus/en/",
        "summary": "Réseau de bus urbains de Saint-Sébastien (Donostia) exploité par Dbus, avec billets QR et horaires par ligne.",
        "apps": [
          {
            "name": "App oficial de Dbus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id948750176",
            "android": "https://play.google.com/store/apps/details?id=com.indra.dbus"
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
    "key": "salzbourg",
    "city": "Salzbourg",
    "aliases": [
      "salzbourg",
      "salzburg"
    ],
    "country": "AT",
    "at": [
      47.799,
      13.044
    ],
    "networks": [
      {
        "name": "Salzburger Verkehrsverbund",
        "operator": "Salzburger Verkehrsverbund GmbH",
        "modes": [
          "bus",
          "train"
        ],
        "url": "https://salzburg-verkehr.at/linienfahrplaene-downloadliste/",
        "summary": "Réseau régional de bus et de trains S-Bahn de Salzbourg et ses environs, géré par le Salzburger Verkehrsverbund.",
        "apps": [
          {
            "name": "Salzburg Verkehr",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id484532993",
            "android": "https://play.google.com/store/apps/details?id=de.hafas.android.svv"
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
    "key": "santa-cruz-de-tenerife",
    "city": "Santa Cruz de Ténérife",
    "aliases": [
      "santa cruz de tenerife"
    ],
    "country": "ES",
    "at": [
      28.468,
      -16.255
    ],
    "networks": [
      {
        "name": "TITSA",
        "operator": "Transportes Interurbanos de Tenerife S.A.U.",
        "modes": [
          "bus"
        ],
        "url": "https://www.titsa.com/index.php",
        "summary": "Réseau de bus de Ténérife, dont les lignes urbaines de Santa Cruz, exploité par TITSA.",
        "apps": [
          {
            "name": "Titsa",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1501531096",
            "android": "https://play.google.com/store/apps/details?id=com.titsa.app.android"
          }
        ]
      }
    ]
  },
  {
    "key": "santander",
    "city": "Santander",
    "aliases": [
      "santander"
    ],
    "country": "ES",
    "at": [
      43.466,
      -3.805
    ],
    "networks": [
      {
        "name": "TUS - Transporte Urbano de Santander",
        "operator": "Servicio Municipal de Transportes Urbanos de Santander (Ayuntamiento de Santander)",
        "modes": [
          "bus"
        ],
        "url": "https://tus.santander.es/",
        "summary": "Réseau de bus urbains de Santander, géré par le service municipal TUS.",
        "apps": [
          {
            "name": "TUSantander",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1520435318",
            "android": "https://play.google.com/store/apps/details?id=es.santander.tusantander"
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
    "key": "sapporo",
    "city": "Sapporo",
    "aliases": [
      "sapporo"
    ],
    "country": "JP",
    "at": [
      43.067,
      141.35
    ],
    "networks": [
      {
        "name": "Sapporo Municipal Subway",
        "operator": "Sapporo City Transportation Bureau",
        "modes": [
          "metro"
        ],
        "url": "https://www.city.sapporo.jp/st/subway/gaiyo/gaiyo.html",
        "summary": "Métro municipal de Sapporo, trois lignes à pneus, exploité par le Bureau des transports de la ville de Sapporo.",
        "apps": [
          {
            "name": "さっぽろえきバスnavi",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=jp.sapporo.city.ekibus.app"
          }
        ]
      }
    ]
  },
  {
    "key": "saragosse",
    "city": "Saragosse",
    "aliases": [
      "saragosse",
      "zaragoza"
    ],
    "country": "ES",
    "at": [
      41.656,
      -0.877
    ],
    "networks": [
      {
        "name": "Autobuses Urbanos de Zaragoza et tranvía",
        "operator": "Avanza Zaragoza",
        "modes": [
          "bus",
          "tram"
        ],
        "url": "https://www.zaragoza.es/sede/portal/movilidad/tranvia/",
        "summary": "Réseau de bus urbains et la ligne de tramway de Saragosse, gérés par Avanza Zaragoza pour la mairie.",
        "apps": [
          {
            "name": "Zaragoza Urban Buses",
            "role": "both",
            "ios": "https://apps.apple.com/app/id546618215"
          }
        ]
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
    "key": "seoul",
    "city": "Séoul",
    "aliases": [
      "seoul",
      "seoul-si"
    ],
    "country": "KR",
    "at": [
      37.566,
      126.978
    ],
    "networks": [
      {
        "name": "Seoul Metropolitan Subway (TOPIS)",
        "operator": "Seoul Metropolitan Government",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://topis.seoul.go.kr/openEngSubway.do",
        "summary": "Métro de Séoul : informations officielles sur les lignes et les correspondances publiées par le gouvernement métropolitain.",
        "apps": [
          {
            "name": "Seoul Subway - Official App (또타지하철)",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1174757125",
            "android": "https://play.google.com/store/apps/details?id=com.seoulmetro.safety_keeper"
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
    "key": "shanghai",
    "city": "Shanghai",
    "aliases": [
      "shanghai"
    ],
    "country": "CN",
    "at": [
      31.222,
      121.458
    ],
    "networks": [
      {
        "name": "Shanghai Metro",
        "operator": "Shentong Metro Group",
        "modes": [
          "metro"
        ],
        "url": "https://english.shanghai.gov.cn/en-Transportation/index.html",
        "summary": "Métro de Shanghai, exploité par le groupe Shentong Metro, avec informations officielles sur les transports de la municipalité.",
        "apps": [
          {
            "name": "Shanghai Metro DADUHUI",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1202750238"
          }
        ]
      }
    ]
  },
  {
    "key": "shenzhen",
    "city": "Shenzhen",
    "aliases": [
      "shenzhen"
    ],
    "country": "CN",
    "at": [
      22.546,
      114.068
    ],
    "networks": [
      {
        "name": "Shenzhen Metro",
        "operator": "Shenzhen Metro Group",
        "modes": [
          "metro"
        ],
        "url": "https://www.sz.gov.cn/en_szgov/life/transport/metro/content/post_12870342.html",
        "summary": "Métro de Shenzhen, exploité par le groupe Shenzhen Metro, présenté sur le portail officiel du gouvernement municipal.",
        "apps": [
          {
            "name": "深圳地铁-官方APP",
            "role": "both",
            "ios": "https://apps.apple.com/app/id848926994"
          }
        ]
      }
    ]
  },
  {
    "key": "sienne",
    "city": "Sienne",
    "aliases": [
      "siena",
      "sienne"
    ],
    "country": "IT",
    "at": [
      43.318,
      11.331
    ],
    "networks": [
      {
        "name": "Tiemme - Siena",
        "operator": "Tiemme S.p.A.",
        "modes": [
          "bus"
        ],
        "url": "https://www.tiemmespa.it/i-nostri-servizi/buxi-siena/",
        "summary": "Réseau de bus urbains de Sienne exploité par Tiemme, avec le service à réservation BUXI.",
        "apps": []
      }
    ]
  },
  {
    "key": "singapour",
    "city": "Singapour",
    "aliases": [
      "singapore",
      "singapour",
      "singapura"
    ],
    "country": "SG",
    "at": [
      1.29,
      103.85
    ],
    "networks": [
      {
        "name": "LTA (MRT, LRT et bus)",
        "operator": "Land Transport Authority (LTA)",
        "modes": [
          "metro",
          "train",
          "bus"
        ],
        "url": "https://www.lta.gov.sg/",
        "summary": "Autorité des transports de Singapour : réseau MRT, LRT et bus, planification et services.",
        "apps": [
          {
            "name": "MyTransport.SG",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1306661188",
            "android": "https://play.google.com/store/apps/details?id=sg.gov.lta.mytransportsg"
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
    "key": "surabaya",
    "city": "Surabaya",
    "aliases": [
      "surabaya"
    ],
    "country": "ID",
    "at": [
      -7.249,
      112.751
    ],
    "networks": [
      {
        "name": "Teman Bus Surabaya",
        "operator": "Seduluran Bus Suroboyo",
        "modes": [
          "bus"
        ],
        "url": "https://temanbus.com/surabaya/",
        "summary": "Service de bus urbain Teman Bus à Surabaya, répartie sur trois corridors.",
        "apps": [
          {
            "name": "GOBIS Suroboyo",
            "role": "planner",
            "android": "https://play.google.com/store/apps/details?id=com.dishub.gobissurabaya"
          }
        ]
      }
    ]
  },
  {
    "key": "suzhou",
    "city": "Suzhou",
    "aliases": [
      "suzhou"
    ],
    "country": "CN",
    "at": [
      31.304,
      120.595
    ],
    "networks": [
      {
        "name": "Suzhou Rail Transit (Suzhou Metro)",
        "operator": "Suzhou Rail Transit Group Co., Ltd.",
        "modes": [
          "metro"
        ],
        "url": "https://www.sz-mtr.com/service/guide/map/index_en.html?line=8",
        "summary": "Métro de Suzhou exploité par Suzhou Rail Transit : plan des lignes, tarifs et titres de transport.",
        "apps": [
          {
            "name": "苏e行 (Suzhou Metro Official APP)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1444380764"
          }
        ]
      }
    ]
  },
  {
    "key": "sydney",
    "city": "Sydney",
    "aliases": [
      "sydney"
    ],
    "country": "AU",
    "at": [
      -33.868,
      151.207
    ],
    "networks": [
      {
        "name": "Transport for NSW",
        "operator": "Transport for NSW",
        "modes": [
          "metro",
          "tram",
          "bus",
          "train",
          "ferry"
        ],
        "url": "https://transportnsw.info/",
        "summary": "Réseau de transport public de Sydney : trains, métro, tramway, bus et ferries, géré par Transport for NSW.",
        "apps": [
          {
            "name": "Opal Travel",
            "role": "both",
            "ios": "https://apps.apple.com/app/id941006607",
            "android": "https://play.google.com/store/apps/details?id=au.com.opal.travel"
          }
        ]
      }
    ]
  },
  {
    "key": "tachkent",
    "city": "Tachkent",
    "aliases": [
      "tachkent",
      "tashkent",
      "toshkent"
    ],
    "country": "UZ",
    "at": [
      41.311,
      69.279
    ],
    "networks": [
      {
        "name": "Métro de Tachkent",
        "operator": "ГУП \"TOSHKENT METROPOLITENI\"",
        "modes": [
          "metro"
        ],
        "url": "https://tashmetro.uz/",
        "summary": "Métro de Tachkent (Toshkent Metropoliteni) : plan interactif, tarifs, moyens de paiement et lignes.",
        "apps": []
      }
    ]
  },
  {
    "key": "taichung",
    "city": "Taichung",
    "aliases": [
      "taichung",
      "taizhong"
    ],
    "country": "TW",
    "at": [
      24.147,
      120.684
    ],
    "networks": [
      {
        "name": "Taichung MRT",
        "operator": "Taichung Mass Rapid Transit Corporation",
        "modes": [
          "metro"
        ],
        "url": "https://english.taichung.gov.tw/1752139/post",
        "summary": "Métro de Taichung (ligne verte), exploité par la société Taichung MRT, présenté sur le portail officiel de la ville.",
        "apps": [
          {
            "name": "台中捷運 - Taichung MRT",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1532866812",
            "android": "https://play.google.com/store/apps/details?id=tw.com.tmrt.app"
          }
        ]
      }
    ]
  },
  {
    "key": "tainan",
    "city": "Tainan",
    "aliases": [
      "tainan"
    ],
    "country": "TW",
    "at": [
      22.993,
      120.205
    ],
    "networks": [
      {
        "name": "Tainan City Bus",
        "operator": "Tainan City Government",
        "modes": [
          "bus"
        ],
        "url": "https://2384.tainan.gov.tw/NewTNBusWeb/othersInfoSiteLink.html",
        "summary": "Bus urbains de Tainan : portail officiel de la ville avec horaires, itinéraires et informations temps réel.",
        "apps": [
          {
            "name": "Tainan City Bus",
            "role": "both",
            "ios": "https://apps.apple.com/app/id492634854",
            "android": "https://play.google.com/store/apps/details?id=tms.tw.governmentcase.TainanBus"
          }
        ]
      }
    ]
  },
  {
    "key": "taipei",
    "city": "Taipei",
    "aliases": [
      "taibei",
      "taipei"
    ],
    "country": "TW",
    "at": [
      25.053,
      121.526
    ],
    "networks": [
      {
        "name": "Taipei Metro (Taipei MRT)",
        "operator": "Taipei Rapid Transit Corporation",
        "modes": [
          "metro"
        ],
        "url": "https://english.dorts.gov.taipei/",
        "summary": "Métro de Taipei, géré par le Département des systèmes de transport rapide de la ville de Taipei.",
        "apps": [
          {
            "name": "台北捷運Go (Go! Taipei Metro)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id997212021",
            "android": "https://play.google.com/store/apps/details?id=tw.com.trtc.is.android05"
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
    "key": "tampere",
    "city": "Tampere",
    "aliases": [
      "tampere"
    ],
    "country": "FI",
    "at": [
      61.499,
      23.787
    ],
    "networks": [
      {
        "name": "Nysse (Tampereen seudun joukkoliikenne)",
        "operator": "Tampereen seudun joukkoliikenne (TVV Oy)",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.nysse.fi/",
        "summary": "Réseau de bus et de tramway de Tampere (Nysse), géré par le TVV, avec horaires et tracés par ligne.",
        "apps": [
          {
            "name": "Nysse Mobiili",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1447099214",
            "android": "https://play.google.com/store/apps/details?id=nysse.fi.mobiili"
          }
        ]
      }
    ]
  },
  {
    "key": "tanger",
    "city": "Tanger",
    "aliases": [
      "tanger",
      "tangier"
    ],
    "country": "MA",
    "at": [
      35.767,
      -5.8
    ],
    "networks": [
      {
        "name": "Bus urbains de Tanger (ALSA Tanger)",
        "operator": "ALSA Maroc (ALSA Tanger)",
        "modes": [
          "bus"
        ],
        "url": "https://www.alsa.ma/",
        "summary": "Bus urbains de Tanger exploités par Alsa Maroc sous contrat de gestion déléguée : lignes, arrêts et cartes.",
        "apps": []
      }
    ]
  },
  {
    "key": "tartu",
    "city": "Tartu",
    "aliases": [
      "tartu"
    ],
    "country": "EE",
    "at": [
      58.381,
      26.725
    ],
    "networks": [
      {
        "name": "Tartu linnaliinibussid",
        "operator": "Tartu linnavalitsus",
        "modes": [
          "bus"
        ],
        "url": "https://www.tartu.ee/et/buss",
        "summary": "Lignes de bus urbaines de Tartu, gérées par la ville, avec horaires par arrêt et par ligne et plan des lignes.",
        "apps": []
      }
    ]
  },
  {
    "key": "tauranga",
    "city": "Tauranga",
    "aliases": [
      "tauranga"
    ],
    "country": "NZ",
    "at": [
      -37.686,
      176.167
    ],
    "networks": [
      {
        "name": "Bayhopper (Bay Bus)",
        "operator": "Bay of Plenty Regional Council",
        "modes": [
          "bus"
        ],
        "url": "https://baybus.co.nz/",
        "summary": "Réseau de bus de Tauranga et Te Puke sous la marque Bayhopper, géré par le conseil régional.",
        "apps": []
      }
    ]
  },
  {
    "key": "tbilissi",
    "city": "Tbilissi",
    "aliases": [
      "tbilisi",
      "tbilissi"
    ],
    "country": "GE",
    "at": [
      41.691,
      44.834
    ],
    "networks": [
      {
        "name": "Tbilisi Transport Company (métro et bus)",
        "operator": "Tbilisi Transport Company (TTC)",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://ttc.com.ge/",
        "summary": "Métro et bus de Tbilissi, exploités par la Tbilisi Transport Company : tarifs et cartes Metromoney.",
        "apps": [
          {
            "name": "Tbilisi Public Transport",
            "role": "both",
            "android": "https://play.google.com/store/apps/details?id=ge.com.ttc.transit"
          }
        ]
      }
    ]
  },
  {
    "key": "tel-aviv",
    "city": "Tel Aviv",
    "aliases": [
      "tel aviv"
    ],
    "country": "IL",
    "at": [
      32.081,
      34.781
    ],
    "networks": [
      {
        "name": "Ligne rouge (tramway, Dankal)",
        "operator": "Tevel Metro (Dankal)",
        "modes": [
          "tram"
        ],
        "url": "https://www.dankal.co.il/red-line-map/?lang=en",
        "summary": "Ligne rouge du tramway léger de Tel Aviv, exploitée par Dankal : plan de la ligne, horaires et titres Rav-Kav.",
        "apps": []
      },
      {
        "name": "Dan (bus de Tel Aviv)",
        "operator": "Dan",
        "modes": [
          "bus"
        ],
        "url": "https://www.dan.co.il/eng/news/news.aspx?new=6570",
        "summary": "Réseau de bus de Tel Aviv exploité par Dan : avis de service, modifications de lignes et horaires.",
        "apps": []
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
    "key": "timisoara",
    "city": "Timișoara",
    "aliases": [
      "timisoara"
    ],
    "country": "RO",
    "at": [
      45.754,
      21.226
    ],
    "networks": [
      {
        "name": "STPT Timișoara",
        "operator": "Societatea de Transport Public Timișoara S.A.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://stpt.ro/",
        "summary": "Tramways, trolleybus et bus urbains de Timișoara, exploités par la STPT, avec horaires par ligne.",
        "apps": [
          {
            "name": "Timișoara CityApp",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6819596194",
            "android": "https://play.google.com/store/apps/details?id=ro.primariatm.cityapp"
          }
        ]
      }
    ]
  },
  {
    "key": "tokyo",
    "city": "Tokyo",
    "aliases": [
      "tokio",
      "tokyo"
    ],
    "country": "JP",
    "at": [
      35.69,
      139.692
    ],
    "networks": [
      {
        "name": "Tokyo Metro",
        "operator": "Tokyo Metro Co., Ltd.",
        "modes": [
          "metro"
        ],
        "url": "https://www.tokyometro.jp/",
        "summary": "Neuf lignes de métro de Tokyo, exploitées par Tokyo Metro, avec recherche de stations et d’itinéraires.",
        "apps": [
          {
            "name": "東京メトロmy!アプリ",
            "role": "both",
            "ios": "https://apps.apple.com/app/id439646577",
            "android": "https://play.google.com/store/apps/details?id=com.tokyometro"
          }
        ]
      },
      {
        "name": "Toei Subway",
        "operator": "Toei Transportation (Tokyo Metropolitan Government Bureau of Transportation)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.kotsu.metro.tokyo.jp/",
        "summary": "Réseau de métro Toei, tramway Toden et bus de la ville de Tokyo, exploités par le Bureau des transports métropolitain.",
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
    "key": "tours",
    "city": "Tours",
    "aliases": [
      "tours"
    ],
    "country": "FR",
    "at": [
      47.393,
      0.688
    ],
    "networks": [
      {
        "name": "Fil Bleu",
        "operator": "Keolis Tours",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.filbleu.fr/",
        "summary": "Réseau de tramway et de bus de Tours Métropole, avec plans, lignes et horaires.",
        "apps": [
          {
            "name": "Fil Bleu",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1055138264",
            "android": "https://play.google.com/store/apps/details?id=com.codetroopers.transport.tours"
          }
        ]
      }
    ]
  },
  {
    "key": "trieste",
    "city": "Trieste",
    "aliases": [
      "trieste"
    ],
    "country": "IT",
    "at": [
      45.65,
      13.777
    ],
    "networks": [
      {
        "name": "TPL FVG - Trieste",
        "operator": "TPL FVG",
        "modes": [
          "bus",
          "tram",
          "ferry"
        ],
        "url": "https://tplfvg.it/it/servizi/urbani/urbano-trieste/",
        "summary": "Réseau urbain de bus de Trieste, tramway vers Opicina et liaison maritime vers Muggia, géré par TPL FVG.",
        "apps": []
      }
    ]
  },
  {
    "key": "tromso",
    "city": "Tromsø",
    "aliases": [
      "tromso",
      "tromsø"
    ],
    "country": "NO",
    "at": [
      69.649,
      18.955
    ],
    "networks": [
      {
        "name": "Troms Fylkestrafikk - Tromsø",
        "operator": "Troms Fylkestrafikk",
        "modes": [
          "bus"
        ],
        "url": "https://fylkestrafikk.no/menu/plan-your-journey/routes-and-travel-search/timetables/bus/",
        "summary": "Réseau de bus urbains de Tromsø, géré par Troms Fylkestrafikk, avec recherche d’horaires de bus en ligne.",
        "apps": [
          {
            "name": "Svipper",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id6502283055",
            "android": "https://play.google.com/store/apps/details?id=no.trfylke.svipper.production"
          },
          {
            "name": "Troms Billett",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1451183907",
            "android": "https://play.google.com/store/apps/details?id=no.fylkestrafikk.tromsbillett"
          }
        ]
      }
    ]
  },
  {
    "key": "trondheim",
    "city": "Trondheim",
    "aliases": [
      "trondheim"
    ],
    "country": "NO",
    "at": [
      63.43,
      10.395
    ],
    "networks": [
      {
        "name": "AtB Trondheimsområdet",
        "operator": "AtB AS",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://www.atb.no/",
        "summary": "Réseau de bus urbains et du tramway de Gråkallbanen à Trondheim, exploité par AtB, avec lignes et horaires par ligne.",
        "apps": [
          {
            "name": "AtB",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1502395251",
            "android": "https://play.google.com/store/apps/details?id=no.mittatb.store"
          }
        ]
      }
    ]
  },
  {
    "key": "troyes",
    "city": "Troyes",
    "aliases": [
      "troyes"
    ],
    "country": "FR",
    "at": [
      48.299,
      4.078
    ],
    "networks": [
      {
        "name": "TCAT (Troyes Champagne Métropole)",
        "modes": [
          "bus"
        ],
        "url": "https://tcat.fr/",
        "summary": "Réseau de bus TCAT de Troyes Champagne Métropole, avec fiches horaires par ligne et plans.",
        "apps": [
          {
            "name": "Mobilités by TCM & TCAT",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1064410903",
            "android": "https://play.google.com/store/apps/details?id=fr.airweb.tcat"
          }
        ]
      }
    ]
  },
  {
    "key": "tunis",
    "city": "Tunis",
    "aliases": [
      "tunis"
    ],
    "country": "TN",
    "at": [
      36.819,
      10.166
    ],
    "networks": [
      {
        "name": "Transtu (métro, TGM et bus du Grand Tunis)",
        "operator": "Société de Transport de Tunis (TRANSTU)",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.transtu.tn/",
        "summary": "Métro, TGM et bus du Grand Tunis exploités par la Transtu : réseaux, tarifs et horaires.",
        "apps": []
      }
    ]
  },
  {
    "key": "turin",
    "city": "Turin",
    "aliases": [
      "torino",
      "turin"
    ],
    "country": "IT",
    "at": [
      45.07,
      7.687
    ],
    "networks": [
      {
        "name": "GTT - Gruppo Torinese Trasporti",
        "operator": "Gruppo Torinese Trasporti S.p.A.",
        "modes": [
          "metro",
          "tram",
          "bus"
        ],
        "url": "https://www.gtt.to.it/cms/linee-e-orari/torino-e-cintura/urbana",
        "summary": "Réseau urbain et suburbain de Turin : bus, tramways et métro automatique sans conducteur.",
        "apps": [
          {
            "name": "TO Move",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1403883785",
            "android": "https://play.google.com/store/apps/details?id=it.to.gtt.tomove"
          }
        ]
      }
    ]
  },
  {
    "key": "turku",
    "city": "Turku",
    "aliases": [
      "turku"
    ],
    "country": "FI",
    "at": [
      60.451,
      22.269
    ],
    "networks": [
      {
        "name": "Föli (Turku)",
        "operator": "Föli (Turun joukkoliikenne)",
        "modes": [
          "bus",
          "ferry"
        ],
        "url": "https://www.foli.fi/",
        "summary": "Réseau de bus et bateaux-bus de Turku (Föli), avec horaires par ligne et planificateur de trajets.",
        "apps": [
          {
            "name": "Föli",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id853235899",
            "android": "https://play.google.com/store/apps/details?id=net.iqpai.turunjoukkoliikenne"
          }
        ]
      }
    ]
  },
  {
    "key": "utrecht",
    "city": "Utrecht",
    "aliases": [
      "utrecht"
    ],
    "country": "NL",
    "at": [
      52.091,
      5.122
    ],
    "networks": [
      {
        "name": "U-OV - Utrecht",
        "operator": "U-OV (Transdev)",
        "modes": [
          "bus"
        ],
        "url": "https://www.u-ov.nl/",
        "summary": "Réseau de bus de la ville et de la province d’Utrecht, exploité par U-OV, avec horaires par ligne.",
        "apps": [
          {
            "name": "U-OV",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6744519527",
            "android": "https://play.google.com/store/apps/details?id=nl.infoplazamobility.app.uov"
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
    "key": "vannes",
    "city": "Vannes",
    "aliases": [
      "vannes"
    ],
    "country": "FR",
    "at": [
      47.655,
      -2.762
    ],
    "networks": [
      {
        "name": "Kicéo (Golfe du Morbihan - Vannes Agglomération)",
        "operator": "Transdev GMVA Mobilités",
        "modes": [
          "bus"
        ],
        "url": "https://www.kiceo.fr/",
        "summary": "Réseau de bus Kicéo du Golfe du Morbihan - Vannes Agglomération, avec horaires par ligne et plan en ligne.",
        "apps": [
          {
            "name": "Kicéo - Mobilités à Vannes",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1250367235",
            "android": "https://play.google.com/store/apps/details?id=com.is.android.kiceo"
          }
        ]
      }
    ]
  },
  {
    "key": "varna",
    "city": "Varna",
    "aliases": [
      "varna"
    ],
    "country": "BG",
    "at": [
      43.219,
      27.91
    ],
    "networks": [
      {
        "name": "Varna Traffic",
        "operator": "Градски транспорт ЕАД",
        "modes": [
          "bus"
        ],
        "url": "https://www.varnatraffic.com/",
        "summary": "Bus et trolleybus urbains de Varna, exploités par la régie municipale, avec tracés et horaires par ligne.",
        "apps": [
          {
            "name": "busVarna",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1527761327",
            "android": "https://play.google.com/store/apps/details?id=com.busvarna.android"
          },
          {
            "name": "TTickets Varna",
            "role": "both",
            "ios": "https://apps.apple.com/app/id6752992856",
            "android": "https://play.google.com/store/apps/details?id=com.busvarnanew.ticket"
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
    "key": "verone",
    "city": "Vérone",
    "aliases": [
      "verona",
      "verone"
    ],
    "country": "IT",
    "at": [
      45.439,
      10.994
    ],
    "networks": [
      {
        "name": "ATV Verona",
        "operator": "ATV Srl (Azienda Trasporti Verona)",
        "modes": [
          "bus"
        ],
        "url": "https://www.atv.verona.it/",
        "summary": "Réseau de bus urbains et suburbains de Vérone, exploité par ATV, avec navette vers l’aéroport.",
        "apps": [
          {
            "name": "Ticket Bus Verona",
            "role": "tickets",
            "ios": "https://apps.apple.com/app/id1504712303",
            "android": "https://play.google.com/store/apps/details?id=net.pluservice.ticketbv"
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
    "key": "wellington",
    "city": "Wellington",
    "aliases": [
      "wellington"
    ],
    "country": "NZ",
    "at": [
      -41.287,
      174.776
    ],
    "networks": [
      {
        "name": "Metlink",
        "operator": "Greater Wellington Regional Council",
        "modes": [
          "bus",
          "train",
          "ferry"
        ],
        "url": "https://www.metlink.org.nz/",
        "summary": "Bus, trains et ferries de la région de Wellington, sous la marque Metlink du conseil régional.",
        "apps": [
          {
            "name": "Metlink",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id1538375632",
            "android": "https://play.google.com/store/apps/details?id=nz.org.metlink.app"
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
    "key": "wroclaw",
    "city": "Wrocław",
    "aliases": [
      "wroclaw",
      "wrocław"
    ],
    "country": "PL",
    "at": [
      51.103,
      17.03
    ],
    "networks": [
      {
        "name": "MPK Wrocław",
        "operator": "Miejskie Przedsiębiorstwo Komunikacyjne Sp. z o.o.",
        "modes": [
          "tram",
          "bus"
        ],
        "url": "https://mpk.wroc.pl/",
        "summary": "Tramways et bus urbains de Wrocław, exploités par MPK Wrocław, avec service d’information aux voyageurs.",
        "apps": [
          {
            "name": "iMPK",
            "role": "planner",
            "ios": "https://apps.apple.com/app/id921367425"
          }
        ]
      }
    ]
  },
  {
    "key": "wuhan",
    "city": "Wuhan",
    "aliases": [
      "wuhan"
    ],
    "country": "CN",
    "at": [
      30.583,
      114.267
    ],
    "networks": [
      {
        "name": "Wuhan Metro",
        "operator": "武汉地铁集团",
        "modes": [
          "metro"
        ],
        "url": "https://www.wuhanrt.com/",
        "summary": "Métro de Wuhan exploité par le groupe Wuhan Metro : lignes, plan du réseau et tarifs officiels.",
        "apps": []
      }
    ]
  },
  {
    "key": "xian",
    "city": "Xi'an",
    "aliases": [
      "xi'an",
      "xian"
    ],
    "country": "CN",
    "at": [
      34.258,
      108.929
    ],
    "networks": [
      {
        "name": "Xi'an Metro",
        "operator": "Xi'an Rail Transit Group",
        "modes": [
          "metro"
        ],
        "url": "https://www.xianrail.com/",
        "summary": "Métro de Xi’an exploité par Xi’an Rail Transit Group : lignes, tarifs et informations d’exploitation.",
        "apps": [
          {
            "name": "西安地铁-官方App (Xi'an Metro Official App)",
            "role": "both",
            "ios": "https://apps.apple.com/app/id1325483350"
          }
        ]
      }
    ]
  },
  {
    "key": "yogyakarta",
    "city": "Yogyakarta",
    "aliases": [
      "jogja",
      "jogjakarta",
      "yogya",
      "yogyakarta"
    ],
    "country": "ID",
    "at": [
      -7.801,
      110.365
    ],
    "networks": [
      {
        "name": "Trans Jogja",
        "operator": "Dinas Perhubungan DIY (autorité)",
        "modes": [
          "bus"
        ],
        "url": "https://dishub.jogjaprov.go.id/trans-jogja",
        "summary": "Réseau de bus Trans Jogja (BRT) de Yogyakarta, géré par l’agence provinciale des transports.",
        "apps": []
      }
    ]
  },
  {
    "key": "yokohama",
    "city": "Yokohama",
    "aliases": [
      "yokohama"
    ],
    "country": "JP",
    "at": [
      35.433,
      139.65
    ],
    "networks": [
      {
        "name": "Yokohama Municipal Subway and Bus",
        "operator": "Yokohama City Transportation Bureau",
        "modes": [
          "metro",
          "bus"
        ],
        "url": "https://www.city.yokohama.lg.jp/lang/residents/en/bus-subway/subway/index.html",
        "summary": "Métro et bus municipaux de Yokohama, exploités par le Bureau des transports de la ville de Yokohama.",
        "apps": []
      }
    ]
  },
  {
    "key": "zadar",
    "city": "Zadar",
    "aliases": [
      "zadar"
    ],
    "country": "HR",
    "at": [
      44.116,
      15.225
    ],
    "networks": [
      {
        "name": "Liburnija Zadar - gradske linije",
        "operator": "Liburnija d.o.o.",
        "modes": [
          "bus"
        ],
        "url": "https://liburnija-zadar.hr/",
        "summary": "Lignes de bus urbains de Zadar, exploitées par Liburnija, avec liste des lignes et horaires par ligne.",
        "apps": []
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
