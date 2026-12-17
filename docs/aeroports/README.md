# Infos officielles des aéroports (lues le 15 décembre 2026)

`src/data/airportInfo.ts` est GÉNÉRÉ à partir des sites officiels des aéroports. Rien n'y est écrit de mémoire.

Méthode :
1. `BRIEF.md` (aéroports français et voisins) et `BRIEF2.md` (capitales, sites en langue étrangère) : consignes de lecture (pages Accès, Transports, Taxis, VTC, Loueurs, Parkings, Contact).
2. Pour chaque info, une citation exacte de la page officielle (`verified.json`, champ `quote`).
3. `verify.py` vérifie que la citation existe mot pour mot dans la page enregistrée et qu'elle contient bien le
   prix, la durée ou le numéro annoncé ; sinon l'info est retirée.
4. `gen.py` écrit `src/data/airportInfo.ts` à partir de ce qui a passé le contrôle.
   (Les deux scripts pointent vers le dossier de travail de la session : adapter `ROOT` pour les relancer.)

| Aéroport | Résultat |
|---|---|
| Marseille, Nice, Toulon-Hyères, Montpellier, Lyon, Bordeaux, Toulouse, Lille, Strasbourg, Bâle-Mulhouse, Genève, Barcelone, Madrid | Infos vérifiées |
| Capitales : Berlin, Vienne, Berne, Londres-Heathrow, Londres-Gatwick, Dublin, Oslo, Stockholm, Helsinki, Reykjavik (Keflavík), Tallinn, Prague, Budapest, Ljubljana, Sarajevo, Podgorica, Tirana, Bucarest, Malte, Larnaca (Chypre), Luxembourg | Infos vérifiées (parfois partielles : un site ne publie pas tout) |
| Grandes villes : Francfort, Munich, Hambourg, Düsseldorf, Cologne-Bonn, Göteborg, Manchester, Zurich, Bruxelles-Charleroi, Eindhoven, Cracovie, Bologne, Florence, Pise, Catane, Naples (partiel), Malaga, Palma, Valence, Séville, Alicante, Bilbao, Thessalonique, Istanbul | Infos vérifiées (parfois partielles) |
| Milan-Malpensa, Milan-Linate, Split (16 décembre, lecteur web : citations exactes en anglais vérifiées) | Infos vérifiées (partielles)|
| Bruxelles, Rome-Fiumicino, Zagreb (partiel), Nantes (parkings seulement, brochure PDF officielle) — 17 décembre, lecteur web | Infos vérifiées |
| Ajaccio (sans la navette : horaires et prix seulement en image), Bastia, Varsovie — 17 décembre, sites autorisés dans l'environnement cloud | Infos vérifiées |
| Stuttgart, Édimbourg, Birmingham, Venise, Porto, Faro | Site protégé contre les lecteurs automatiques : rien recopié |
| Dubrovnik | Site injoignable (certificat ou connexion coupée) : rien recopié |
| Paris-CDG, Paris-Orly, Lisbonne, Amsterdam, Copenhague, Riga, Bratislava, Belgrade, Athènes | Site protégé contre les lecteurs automatiques : rien recopié |
| Ajaccio, Bastia, Sofia | Connexion refusée ou coupée par le site : rien recopié |
| Vilnius, Varsovie | Refusés par le réseau de l'environnement cloud : rien recopié |
| Chișinău | Site officiel en erreur (page introuvable) : rien recopié |
| Skopje | Le site n'affiche son texte qu'avec JavaScript : rien recopié |
| Pristina | L'adresse supposée (pristinaairport.com) est un nom de domaine à vendre, pas le site officiel : rien recopié |

Florence et Pise : leurs sites affichent un contenu chargé depuis toscana-aeroporti.com (données publiques du site,
lues comme le fait le navigateur). Eindhoven : le site annonce une fermeture du 1er février au 19 juillet 2027 (travaux
de piste), information non reprise dans l'app. Bilbao : le tableau des taxis donne les destinations puis les prix dans
le même ordre (Bilbao = premier = 27 € / 30 €). Numéros italiens : le 0 reste après +39 (c'est la règle italienne).

Choix faits à la relecture : Stockholm-Arlanda donne deux plafonds taxi différents (800 et 825 SEK) sur la même page,
le prix a donc été retiré. Les durées sont écrites en français par `gen.py` (« 21 mins » → « 21 min ») et les milliers
à la française (« 1,200 » → « 1 200 ») ; les chiffres restent ceux du site.

Capitales sans aéroport dans l'app : Kyiv (aéroports fermés), Minsk et Moscou (non proposées), Andorre, Liechtenstein,
Saint-Marin, Vatican et Monaco (pas d'aéroport ; Monaco est desservi par Nice).

Pour les aéroports manquants : recopier à la main depuis leur site, ou réessayer plus tard. Rome, Paris, Lisbonne et
Barcelone ont aussi les options du catalogue « Comment se déplacer ici ? ».
Mettre à jour une fois par an (les tarifs changent) : relancer la lecture, `verify.py`, `gen.py`, et la date `checkedAt`.

Nouvel essai le 17 décembre 2026 (lecteur web, puis sites autorisés) sur les 28 aéroports sans infos : 7 réussis
(ci-dessus). Restent sans infos : Paris (CDG, Orly), Amsterdam, Lisbonne, Porto, Faro, Venise, Stuttgart, Édimbourg,
Birmingham, Copenhague, Riga, Bratislava, Athènes, Belgrade, Skopje (anti-robots ou page vide), Vilnius (anti-robot),
Sofia et Dubrovnik (site injoignable), Pristina (exploitant non confirmé), Chișinău (site en erreur). Détail de l'essai précédent : Les 24 autres
refusent toujours les lecteurs automatiques (Paris, Amsterdam, Lisbonne, Porto, Faro, Venise, Stuttgart, Édimbourg,
Birmingham, Copenhague, Riga, Bratislava, Athènes, Belgrade, Skopje), ou leur site n'est pas joignable depuis
l'environnement cloud (Ajaccio et Bastia : ajaccio-aeroport.cci.corsica, bastia-aeroport.cci.corsica ; Vilnius,
Varsovie, Dubrovnik : dbv.hr ; Sofia : sof-connect.com ; Pristina : exploitant non confirmé), ou le site est en erreur
(Chișinău). Ces aéroports gardent l'estimation de trajet et les liens de recherche, sans infos officielles.
