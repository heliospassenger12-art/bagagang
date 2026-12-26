# Les transports sur la carte en 3D

- **« En direct »** : les véhicules d'un réseau qui publie leurs positions (Bordeaux, Brest). Fabriqué par `gen.py`.
- **« Plan des lignes »** : les lignes et les arrêts des autres villes, sans véhicules. Fabriqué par `osm.py` (plus bas).

## « En direct » : les bus, trams et bateaux d'une ville

Deux sources par réseau, toujours publiées par le réseau lui-même en données ouvertes :

1. **Le plan** (lignes, couleurs, tracés, arrêts) : son fichier d'horaires officiel (GTFS), allégé par `gen.py` en
   `public/transit/<réseau>.json`. FABRIQUÉ : ne jamais le modifier à la main.
2. **Ce qui bouge** : la position des véhicules (GTFS-RT) et les prochains passages (SIRI, arrêt par arrêt, ou GTFS-RT, tout
   le réseau en un fichier), lus par l'app pendant que l'écran est ouvert. Rien ne passe par notre serveur : le réseau
   autorise la lecture directe.

| Réseau | Plan (GTFS) | Direct | Licence, crédit | Valable jusqu'au |
|---|---|---|---|---|
| `bordeaux` (TBM) | `https://bdx.mecatran.com/utw/ws/gtfsfeed/static/bordeaux?apiKey=…` | `…/gtfsfeed/vehicles/bordeaux`, `…/siri/2.0/bordeaux/stop-monitoring.json` | Licence Ouverte, « Bordeaux Métropole, TBM » | **25 mars 2027** |
| `brest` (Bibus) | `https://www.data.gouv.fr/api/1/datasets/r/583d1419-058b-481b-b378-449cab744c82` | `https://proxy.transport.data.gouv.fr/resource/bibus-brest-gtfs-rt-vehicle-position` et `…-trip-update` | Licence Ouverte, « Brest métropole, Bibus » | **4 juillet 2027** |

La clé de Bordeaux n'est pas un secret : c'est la clé publique imprimée dans le catalogue national,
[transport.data.gouv.fr](https://transport.data.gouv.fr/datasets/offres-de-services-bus-tram-et-scolaire-au-format-gtfs-netex-gtfs-rt-siri-lite)
(`src/data/transport/liveNetworks.ts`).

Tous les réseaux n'en disent pas autant. Brest ne donne ni l'heure d'une position, ni le sens, ni la destination, ni quelles
heures sont calculées en temps réel. L'app ne complète pas, elle déduit seulement ce qui est sûr :

- **l'heure** : une position date du relevé où l'on a VU le véhicule bouger (`dated: false`) ; jamais vu bouger, ou immobile
  depuis dix minutes = « position non datée » ;
- **le sens et la destination** : le dernier quai de sa course, lu dans le fichier des passages ; sinon la direction où il
  regarde, et rien si deux destinations restent possibles (`sure`) ;
- **« temps réel »** : seulement le passage d'un véhicule que l'on voit sur la carte ; les autres sont « horaire prévu »
  (vérifié le 26/12/2026 : les heures d'une course en route bougent de minute en minute, celles des autres suivent l'horaire) ;
- **en route ou garé** : la nuit, le relevé cite encore des véhicules rentrés au dépôt (treize, une à trois heures après la fin
  de leur course). Course finie depuis cinq minutes et véhicule immobile : ni montré ni compté (`parked`).

### Refaire un plan

À faire quand le réseau change ses lignes, au plus tard à la date de fin ci-dessus. Après cette date, les véhicules restent
visibles, mais une ligne nouvelle n'aurait ni nom ni couleur.

```bash
python3 -I docs/transports/direct/gen.py bordeaux chemin/vers/gtfs.zip
npx jest src/data/transport src/domain/liveTransit.test.ts
```

### Ajouter une ville

1. Vérifier dans le catalogue national : positions des véhicules publiées, SANS compte, licence qui permet l'usage commercial.
   Un plan sous ODbL oblige à publier le plan allégé sous ODbL : le dire dans le tableau.
2. Vérifier que le serveur laisse un site web le lire (en-tête `access-control-allow-origin`).
3. Fabriquer le plan, ajouter le réseau à `LIVE_NETWORKS`, son hôte à `scripts/web-security.mjs`, son nom à la page
   confidentialité et aux mentions légales. Le test `liveNetworks.test.ts` vérifie le reste.

### Ce qu'on ne fait pas

- Inventer : un véhicule est dessiné entre deux positions REÇUES, jamais plus loin que la dernière. Une position de plus de
  100 secondes n'est plus dite « en direct » ; au-delà de dix minutes, le véhicule disparaît.
- Dire « temps réel » pour un horaire de papier : chaque départ précise « temps réel » ou « horaire prévu ».
- Reprendre des positions CALCULÉES d'après les horaires (Transitous…) en les présentant comme vraies.

### Les deux images de la carte d'accès

`assets/images/earth/direct-{jour,nuit}.webp` : notre propre carte, le tram C place de la Bourse, à une position donnée par
le réseau le 26 décembre 2026. Refaites par `node scripts/earth/affiches.cjs direct`.

## « Plan des lignes » : les villes sans direct

Métros, trams, trains de banlieue, funiculaires, téléphériques et bateaux de ligne d'une ville, avec leurs arrêts, leurs
couleurs et leurs correspondances. Source : OpenStreetMap (relations « route »). Pas de bus : il y en a trop pour un plan
lisible, leurs lignes sont dans l'écran « Transports ». Pas de trains de grandes lignes : à dire.

```bash
python3 -I docs/transports/direct/osm.py relever <dossier>          # une demande toutes les 40 s : trois heures pour tout
python3 -I docs/transports/direct/osm.py fabriquer <dossier>        # tous les plans et la liste des villes
python3 -I docs/transports/direct/osm.py fabriquer <dossier> lyon   # un seul plan, pour regarder
npx jest src/data/transport src/features/live
```

- `villes.json` : les villes, leur centre (Open-Meteo ou le catalogue de l'app), le rayon, `open` = l'arrêt ou la ligne où
  s'ouvre la carte. Une ville sans aucune ligne fixe n'a pas de fichier et n'est pas dans la liste.
- **Les trains** : seulement les réseaux urbains nommés dans `trains` (villes.json), relevés à part (`<ville>-trains.json.gz`). Un
  ensemble = des expressions sur les étiquettes (`network`, `ref`…) et, s'il existe, le mot du coin : `word` (« RER », « S-Bahn »,
  « Cercanías ») se lit devant le numéro et sert de titre dans « Toutes les lignes ». `by: colour` : pas de numéro connu des
  voyageurs (Lisbonne, Porto), une couleur = une ligne. `trainsKm` : jusqu'où chercher autour du centre
  (4 km d'ordinaire). Un train dont les gares se suivent déjà sur un chemin gardé (le retour, un direct) n'est pas une branche. Le
  RER C est rangé par tronçons dans OpenStreetMap : ses « branches » sont ces tronçons.
  Un réseau trop mal renseigné n'est pas montré (New York : des tracés en miettes ; Brno : deux gares par ligne).
- Rien n'est complété : ligne sans numéro, sans couleur ou sans arrêts → elle reste ainsi, l'app le dit. Un tracé troué garde
  son trou (`more`). Funiculaire ou bateau dont on ne connaît que le trajet : dessiné, sans arrêts.
- **Seulement ce qui roule** : écartés, la ligne écrite en travaux, projetée ou fermée, celle dont la date d'ouverture est à
  venir, et celle dont la moitié des arrêts est en travaux (la ligne C du Havre, fin 2027). Un arrêt que la ligne ne dessert
  plus (`stop_inactive`, quai démoli) n'est pas montré.
- **Le numéro et le nom** : la pastille porte le numéro (`name`). Un bateau, un funiculaire ou un téléphérique a parfois aussi un
  nom (`title`) : « 24 · Polybahn ». Le mot du genre (« Tram », « Ferry ») n'est ni l'un ni l'autre.
- **Les noms** : en lettres latines quand OpenStreetMap les donne aussi ainsi (« Σύνταγμα » → « Syntagma ») ; sinon, comme sur
  place. Jamais traduits ni transcrits par nous.
- Une ligne fausse, disparue, ou qui ne sert que les soirs de match s'écarte dans `REJECTED` ou `REJECTED_LINES` avec sa raison ;
  mal rangée (un métro dit « tram »), elle se range dans `KIND_FIXES`. La vraie correction se fait dans OpenStreetMap.
- Avant de mettre en ligne, regarder ce que le programme écrit : chaque ligne écartée y est, avec sa raison.
- **Licence** : ces fichiers sont une base dérivée d'OpenStreetMap, donc sous **ODbL 1.0** (écrit dans chaque fichier, dans
  l'aide de l'écran et dans les mentions légales).
- Quand une ville passe « en direct », l'ajouter à `LIVE_NETWORKS` et la retirer de `villes.json`.
