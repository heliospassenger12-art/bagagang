# « En direct » : les bus, trams et bateaux d'une ville

Deux sources par réseau, toujours publiées par le réseau lui-même en données ouvertes :

1. **Le plan** (lignes, couleurs, tracés, arrêts) : son fichier d'horaires officiel (GTFS), allégé par `gen.py` en
   `public/transit/<réseau>.json`. FABRIQUÉ : ne jamais le modifier à la main.
2. **Ce qui bouge** : la position des véhicules (GTFS-RT) et les prochains passages à un arrêt (SIRI), lus par l'app
   pendant que l'écran est ouvert. Rien ne passe par notre serveur : le réseau autorise la lecture directe.

| Réseau | Plan (GTFS) | Direct | Licence, crédit | Valable jusqu'au |
|---|---|---|---|---|
| `bordeaux` (TBM) | `https://bdx.mecatran.com/utw/ws/gtfsfeed/static/bordeaux?apiKey=…` | `…/gtfsfeed/vehicles/bordeaux`, `…/siri/2.0/bordeaux/stop-monitoring.json` | Licence Ouverte, « Bordeaux Métropole, TBM » | **25 mars 2027** |

La clé de Bordeaux n'est pas un secret : c'est la clé publique imprimée dans le catalogue national,
[transport.data.gouv.fr](https://transport.data.gouv.fr/datasets/offres-de-services-bus-tram-et-scolaire-au-format-gtfs-netex-gtfs-rt-siri-lite)
(`src/data/transport/liveNetworks.ts`).

## Refaire un plan

À faire quand le réseau change ses lignes, au plus tard à la date de fin ci-dessus. Après cette date, les véhicules restent
visibles, mais une ligne nouvelle n'aurait ni nom ni couleur.

```bash
python3 -I docs/transports/direct/gen.py bordeaux chemin/vers/gtfs.zip
npx jest src/data/transport src/domain/liveTransit.test.ts
```

## Ajouter une ville

1. Vérifier dans le catalogue national : positions des véhicules publiées, SANS compte, licence qui permet l'usage commercial.
   Un plan sous ODbL oblige à publier le plan allégé sous ODbL : le dire dans le tableau.
2. Vérifier que le serveur laisse un site web le lire (en-tête `access-control-allow-origin`).
3. Fabriquer le plan, ajouter le réseau à `LIVE_NETWORKS`, son hôte à `scripts/web-security.mjs`, son nom à la page
   confidentialité et aux mentions légales. Le test `liveNetworks.test.ts` vérifie le reste.

## Ce qu'on ne fait pas

- Inventer : un véhicule est dessiné entre deux positions REÇUES, jamais plus loin que la dernière. Une position de plus de
  100 secondes n'est plus dite « en direct » ; au-delà de dix minutes, le véhicule disparaît.
- Dire « temps réel » pour un horaire de papier : chaque départ précise « temps réel » ou « horaire prévu ».
- Reprendre des positions CALCULÉES d'après les horaires (Transitous…) en les présentant comme vraies.

## Les deux images de la carte d'accès

`assets/images/earth/direct-{jour,nuit}.webp` : notre propre carte, le tram C place de la Bourse, à une position donnée par
le réseau le 26 décembre 2026. Refaites par `node scripts/earth/affiches.cjs direct`.
