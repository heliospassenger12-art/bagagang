# L'agenda des sorties (« Ça se passe »)

`relever.py` lit les « fêtes et manifestations » de **DATAtourisme** (ADN Tourisme et les offices de tourisme, [data.gouv.fr](https://www.data.gouv.fr/datasets/5b598be088ee387c0c353714/),
**Licence Ouverte**, gratuit, sans clé ni compte, refait chaque jour) et range `public/agenda/`. FRANCE seulement.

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
