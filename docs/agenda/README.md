# L'agenda des sorties (« En ce moment »)

`relever.py` lit les « fêtes et manifestations » de **DATAtourisme** (ADN Tourisme et les offices de tourisme, [data.gouv.fr](https://www.data.gouv.fr/datasets/5b598be088ee387c0c353714/),
**Licence Ouverte**, gratuit, sans clé ni compte, refait chaque jour) et range `public/agenda/`.

## Hors de France : pays par pays (`ailleurs.py`, `europe.py`, `asie.py`, `amerique.py`, 2/01/2027)

Seulement les agendas OUVERTS, sans clé ni compte, publiés par le pays, la région ou la ville :

| Pays | Où | Source | Licence |
| --- | --- | --- | --- |
| Allemagne | Berlin | [Kulturdaten.Berlin](https://kulturdaten.berlin/) ; points dans `berlin.json` (`berlin.py`) | CC0 |
| | Bavière | BayernCloud Tourismus | CC BY, CC BY-SA ou CC0, fiche par fiche |
| | Schleswig-Holstein | TA.SH, opendata.schleswig-holstein.de | CC BY, CC BY-SA ou CC0 |
| | Cologne | mairie de Cologne | dl-de/zero |
| | Neuss | [Rhein-Kreis Neuss](https://opendata.rhein-kreis-neuss.de/) | CC BY 4.0 |
| Autriche | Linz | Linz Termine, data.linz.gv.at | CC BY 4.0 |
| Belgique | Wallonie | [ODWB](https://www.odwb.be/), iMio (agendas des communes) | non écrite : faits seulement, source citée |
| | Gand | data.stad.gent, grands rendez-vous | Modellicentie Gratis Hergebruik |
| Espagne | Madrid | [datos.madrid.es](https://datos.madrid.es/) | réutilisation libre, source citée |
| | Catalogne | Generalitat, agenda culturel | conditions de la Generalitat, source citée |
| | Pays basque, Navarre | [Euskadi](https://opendata.euskadi.eus/), Kulturklik | CC BY 4.0 |
| | Saragosse | zaragoza.es | conditions de la mairie, source citée |
| | Castille-et-León | datosabiertos.jcyl.es | CC BY 4.0 |
| Estonie | tout le pays (théâtres surtout) | Piletimaailm | CC BY-SA 3.0 |
| | Pärnu | portail des événements de la ville | source citée |
| Finlande | Helsinki, Espoo, Vantaa | [Linked Events](https://api.hel.fi/linkedevents/v1/) | CC BY 4.0 |
| Grèce | Héraklion | fil de la ville (une poignée de lignes) | CC BY 4.0 |
| Irlande | tout le pays | Fáilte Ireland | CC BY 4.0 |
| Italie | Tyrol du Sud | [Open Data Hub](https://opendatahub.com/), fiches CC0 seulement | CC0 |
| | Bologne | Comune di Bologna | CC BY 4.0 |
| | Lombardie | fêtes et foires, dati.lombardia.it | CC0 |
| | musées nationaux | ministère de la Culture | CC BY 4.0 |
| Luxembourg | le pays, et Trèves, Sarrebruck, Metz, Arlon | sitraka.lu | CC BY 4.0 |
| Portugal | Lisbonne | Agenda Cultural de Lisboa | CC BY 4.0 |
| Suède | Malmö | opendata-api.malmo.se | CC0 |
| Suisse | Bâle (quartier St. Jakob) | data.bs.ch | CC BY 4.0 |
| Tchéquie | Brno | GO TO BRNO, data.brno.cz | CC BY 4.0 |
| Genève, Nyon, Courtrai, Budapest… | ce que les organisateurs y mettent | OpenAgenda (Opendatasoft) | Licence Ouverte |

Relevé du 2/01/2027 : environ 45 000 sorties, dont 12 000 hors de France.

**Cherchés sans rien trouver d'ouvert** (catalogue européen data.europa.eu, 2/01/2027) : Royaume-Uni, Pays-Bas, Danemark, Norvège, Islande, Pologne, Slovaquie, Hongrie,
Slovénie, Croatie, Roumanie, Bulgarie, Serbie et reste des Balkans, Lettonie, Lituanie, Malte, Chypre. Là, l'app montre les matchs et les grandes fêtes, et le dit.
**Demandent une clé** (donc un compte) : UiTdatabank (Flandre), DZT et ThüCAT (Allemagne), GuideDanmark, Visit Finland, Aarhus, Varsovie, festivals d'Édimbourg. **En panne ou refusés** :
Göteborg, Prague, Vysočina, Galice, Málaga, Bilbao, Turku, Poznań, Florence. **Écartés** : Zurich (sans dates), Canaries et Valence (presque vides), Espoo seul (ateliers de bibliothèque).

### Asie (`asie.py`, 2/01/2027)

| Pays | Où | Source | Licence |
| --- | --- | --- | --- |
| Taïwan | tout le pays | [ministère de la Culture](https://cloud.culture.tw/) : concerts, théâtre, expositions | Open Government Data License 1.0 |
| | tout le pays | office du tourisme, media.taiwan.net.tw : fêtes, lanternes, floraisons, marathons | Open Government Data License 1.0 |
| Hong Kong | salles et stades publics | LCSD, [data.gov.hk](https://data.gov.hk/) | conditions de data.gov.hk, source citée |
| Corée du Sud | Séoul | [data.seoul.go.kr](https://data.seoul.go.kr/) OA-15486 | KOGL type 1 |
| | fêtes de tout le pays (une dizaine en janvier) | data.go.kr 15013104 ; le portail coupe parfois : reprise du site | KOGL |
| Japon | Kawasaki, entre Tokyo et Yokohama | appli d'événements de la ville | conditions de la ville, source citée |
| | Tokyo Big Sight, salons ouverts au public | portail ouvert de Tokyo | CC BY 4.0 |
| Istanbul, Hangzhou, Nankin, Manille | une poignée d'expositions | OpenAgenda (Opendatasoft) | Licence Ouverte |

**Rien d'ouvert trouvé** : Chine, Inde, Malaisie, Philippines, Viêt Nam, Indonésie, Sri Lanka, Géorgie, Arménie, Kazakhstan, Israël, Qatar, Émirats, Arabie saoudite. **Demandent une clé** :
Singapour, API du tourisme de Corée, Tel Aviv, Dubaï. **Refusés ou en panne, non contournés** : spectacles de Corée (15013106, lecture coupée), Thaïlande (403), Istanbul, Macao (portail),
Kyoto, Ishikawa. **Écartés** : arrondissements de Tokyo (cours et consultations de santé), BODIK (sans points).
Séoul : une ligne dont le point sert surtout à un autre arrondissement est sautée (le point est faux). Une pièce ou une fête de plusieurs semaines est gardée entière (`a_run`).
En chinois, japonais et coréen, chercher les mots dans le titre BRUT : `plain()` d'europe.py casse ces écritures.

### Amérique (`amerique.py`, 2/01/2027)

| Pays | Où | Source | Licence |
| --- | --- | --- | --- |
| Canada | Québec, toute la province | [SIT Québec, événements](https://www.donneesquebec.ca/), ministère du Tourisme | CC BY 4.0 |
| | Toronto | [Festivals & Events](https://open.toronto.ca/), un fichier de 270 Mo lu au fil de l'eau (`stream`) | Open Government Licence – Toronto |
| | Edmonton | data.edmonton.ca, « Events » | conditions de la ville, source citée |
| | Red Deer | data.reddeer.ca, calendrier (une poignée de lignes) | conditions de la ville, source citée |
| États-Unis | Austin | datahub.austintexas.gov, halles de la ville | domaine public |
| | San Francisco | data.sf.gov, « Our415 » : spectacles des bibliothèques, rien d'autre | domaine public (PDDL) |
| Brésil | Ceará (Fortaleza surtout) | [Mapa Cultural do Ceará](https://mapacultural.secult.ce.gov.br/) | non écrite : faits seulement, source citée |
| Tout le continent | finales, grands prix, combats, festivals | Wikidata : date AU JOUR (précision 11), une seule salle avec son point, jamais une ville | CC0 |
| Austin, Montréal, Buenos Aires, Cayenne… | une poignée d'expositions | OpenAgenda (Opendatasoft) | Licence Ouverte |

Québec : le ministère dit quelles dates sont ESTIMÉES (`PeriodeOuvertureDatesEstimees`) : ces fiches sont sautées, environ 200. Les saisons entières (Canadiens, Rocket) aussi : pas de jour.
Toronto : le jour se lit dans `sdate` ; `date` est en temps universel et fait passer un concert de 20 h au lendemain.

**Rien d'ouvert trouvé, ou des dates passées** : Mexique (festivals du SIC sans dates), Guatemala, Costa Rica, Panama, Cuba, République dominicaine et Caraïbes, Colombie, Équateur, Pérou, Chili, Uruguay (base vide
pour 2027), Chicago, Los Angeles, Santa Monica, Boston (occupations de trottoirs), Calgary (réunions). **Refusés ou en panne, non contournés** : Montréal, New York, portail culturel national du Brésil (test
anti-robot), Buenos Aires, Mexico, datos.gob.ar, Niagara. **Demande une clé** : Ticketmaster, qui couvrirait les États-Unis, le Canada et le Mexique (après la création de la société).

Les titres restent dans la langue de la source (français, sinon anglais, sinon la langue du lieu). Ateliers, cours, messes, réunions, clubs d'habitués, abonnements : écartés (`NOT_OUT`).
Le genre vient de la base, sinon des MOTS du titre (`WORDS`). Une règle de répétition trop compliquée : pas de ligne, jamais une date devinée.
Chaque source est lue une fois par jour au plus (`index.json › ailleurs`), et reprise du site si elle est en panne : la 10e colonne dit de quelle source vient la ligne.
La même sortie dans deux bases voisines n'est gardée qu'une fois (`once`).

`lieux.json` (`lieux.py`, OpenStreetMap, ODbL) : les points des salles de Luxembourg, Linz, Neuss, Bâle, Estonie, Pays basque, musées d'Italie, Héraklion, Hong Kong, Taïwan, Red Deer et Austin, dont la source n'écrit que le
nom ou l'adresse. Même adresse exacte, ou même nom dans la même commune, et un seul endroit ; sinon la sortie n'est pas montrée. À relancer de temps en temps (les nouvelles salles manquent).
Ajouter un pays : une fonction et une ligne dans `EUROPE`, `ASIA` ou `AMERICA`, l'hôte autorisé, le crédit dans `src/i18n/fr/agenda.ts`.

    python3 -I docs/agenda/relever.py [--site https://…] [--fichier chemin.csv]

Rien n'est gardé dans le dépôt : le dossier est refait à chaque mise en ligne (`web.yml`, et chaque nuit). Source en panne : `--site` reprend ce que
le site montrait ; rien du tout : l'app montre les matchs et les grands rendez-vous, sans erreur.

- `<lat>_<lon>.json` (cases d'un degré) : `[titre, genre, sport, lieu, commune, lat, lon, [[début, fin]…], adresse web, source si hors de France]`.
- `loin.json` : villes et stades (ceux de `public/matchs/`) avec un bit par jour ; c'est ce que le globe montre de haut.
- `index.json` : les cases qui existent.

Règles : rien d'inventé. Sans point ou sans date, pas de ligne. Plus de 45 jours d'affilée sans être une exposition : écarté, le vrai jour est inconnu
(marchés « toute l'année »). Annulé, reporté, réservé aux adultes, stages et congrès : écartés. Le sport vient des MOTS du titre, sinon « Sport » ;
`NOT_SPORT` retire les lotos et soirées. La source ne donne PAS les heures. Ce n'est pas tout ce qui existe : ce que les offices ont déclaré.
L'app : `src/domain/agenda.ts`, `src/services/agenda.ts`, `src/features/agenda/`, `useGlobeAgenda.ts`.
