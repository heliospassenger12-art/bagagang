# L'agenda des sorties (« En ce moment »)

`relever.py` lit les « fêtes et manifestations » de **DATAtourisme** (ADN Tourisme et les offices de tourisme, [data.gouv.fr](https://www.data.gouv.fr/datasets/5b598be088ee387c0c353714/),
**Licence Ouverte**, gratuit, sans clé ni compte, refait chaque jour) et range `public/agenda/`.

Hors de France (`ailleurs.py`, 2/01/2027), les agendas OFFICIELS ouverts, sans clé :

| Où | Source | Licence |
| --- | --- | --- |
| Helsinki, Espoo, Vantaa | [Linked Events](https://api.hel.fi/linkedevents/v1/), par mots-clés (concerts, spectacles, expositions…) | CC BY 4.0 |
| Madrid | [datos.madrid.es](https://datos.madrid.es/), agenda de la mairie | réutilisation libre, source citée |
| Berlin | [Kulturdaten.Berlin](https://kulturdaten.berlin/) ; points des adresses dans `berlin.json` (`berlin.py`, OpenStreetMap, ODbL) | CC0 |
| Tyrol du Sud | [Open Data Hub](https://opendatahub.com/), fiches marquées CC0 seulement ; genre lu dans le titre | CC0 |

Les titres restent dans la langue de la source (français, sinon anglais, sinon la langue du lieu). Ateliers, cours et clubs d'habitués : écartés. Chaque
source est lue une fois par jour au plus (`index.json › ailleurs`), et reprise du site si elle est en panne. Le Luxembourg (data.public.lu) ne répondait
pas. Ajouter un pays : une fonction et une ligne dans `ELSEWHERE`, l'hôte autorisé, le crédit dans `src/i18n/fr/agenda.ts`.

    python3 -I docs/agenda/relever.py [--site https://…] [--fichier chemin.csv]

Rien n'est gardé dans le dépôt : le dossier est refait à chaque mise en ligne (`web.yml`, et chaque nuit). Source en panne : `--site` reprend ce que
le site montrait ; rien du tout : l'app montre les matchs et les grands rendez-vous, sans erreur.

- `<lat>_<lon>.json` (cases d'un degré) : `[titre, genre, sport, lieu, commune, lat, lon, [[début, fin]…], adresse web]`.
- `loin.json` : villes et stades (ceux de `public/matchs/`) avec un bit par jour ; c'est ce que le globe montre de haut.
- `index.json` : les cases qui existent.

Règles : rien d'inventé. Sans point ou sans date, pas de ligne. Plus de 45 jours d'affilée sans être une exposition : écarté, le vrai jour est inconnu
(marchés « toute l'année »). Annulé, reporté, réservé aux adultes, stages et congrès : écartés. Le sport vient des MOTS du titre, sinon « Sport » ;
`NOT_SPORT` retire les lotos et soirées. La source ne donne PAS les heures. Ce n'est pas tout ce qui existe : ce que les offices ont déclaré.
L'app : `src/domain/agenda.ts`, `src/services/agenda.ts`, `src/features/agenda/`, `useGlobeAgenda.ts`.
