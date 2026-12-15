# Infos officielles des aéroports (lues le 15 décembre 2026)

`src/data/airportInfo.ts` est GÉNÉRÉ à partir des sites officiels des aéroports. Rien n'y est écrit de mémoire.

Méthode :
1. `BRIEF.md` : consignes de lecture (pages Accès, Transports, Taxis, VTC, Loueurs, Parkings, Contact).
2. Pour chaque info, une citation exacte de la page officielle (`verified.json`, champ `quote`).
3. `verify.py` vérifie que la citation existe mot pour mot dans la page enregistrée et qu'elle contient bien le
   prix, la durée ou le numéro annoncé ; sinon l'info est retirée.
4. `gen.py` écrit `src/data/airportInfo.ts` à partir de ce qui a passé le contrôle.
   (Les deux scripts pointent vers le dossier de travail de la session : adapter `ROOT` pour les relancer.)

| Aéroport | Résultat |
|---|---|
| Marseille, Nice, Toulon-Hyères, Montpellier, Lyon, Bordeaux, Toulouse, Lille, Strasbourg, Bâle-Mulhouse, Genève, Barcelone, Madrid | Infos vérifiées |
| Paris-CDG, Paris-Orly, Bruxelles, Rome-Fiumicino, Lisbonne, Nantes | Site protégé contre les lecteurs automatiques : rien recopié |
| Ajaccio, Bastia | Connexion refusée par le site : rien recopié |

Pour les aéroports manquants : recopier à la main depuis leur site, ou réessayer plus tard. Rome, Paris, Lisbonne et
Barcelone ont aussi les options du catalogue « Comment se déplacer ici ? ».
Mettre à jour une fois par an (les tarifs changent) : relancer la lecture, `verify.py`, `gen.py`, et la date `checkedAt`.
