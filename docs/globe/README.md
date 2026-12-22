# Le fond de carte du globe

`gen.py` écrit `src/data/globe/world.ts` (GÉNÉRÉ : ne jamais l'éditer à la main) à partir des contours des pays de
**Natural Earth** (domaine public), lus dans le paquet npm `world-atlas` 2.0.2. Rien d'autre n'est lu, rien n'est inventé.

Trois finesses :

| Couche | Source | Sert | Points |
| --- | --- | --- | --- |
| `low` | 1:110 000 000 | la Terre entière vue de loin | ≈ 8 000 |
| `high` | 1:50 000 000 | dès qu'on s'approche | ≈ 46 000 |
| `fine` | 1:10 000 000 | de près, seulement dans `FINE_ZONES` (l'Europe) | ≈ 74 000 |

Pour ajouter une région du monde (Asie, Amérique…) : ajouter son rectangle à `FINE_ZONES` dans `gen.py`, relancer.

```bash
mkdir /tmp/atlas && cd /tmp/atlas && npm pack world-atlas@2.0.2 && tar -xzf world-atlas-2.0.2.tgz
cd <racine du projet> && WORLD_ATLAS=/tmp/atlas/package python3 -I docs/globe/gen.py
```

Ce que le globe ne sait pas faire, et qu'il ne faut pas lui faire dire :

- **ni rues, ni images satellite** : ces données sont trop lourdes ou payantes. Pour un trajet, l'app ouvre Plans.
- **de très près, plus de côtes** : les contours sont justes à environ 1 km près. À l'échelle d'un quartier, une
  plage tomberait du mauvais côté du trait ; le fond devient donc neutre, avec des cercles de distance autour du
  centre de la ville (géométrie pure, rien d'inventé).
- quelques îles minuscules (Capri, île de Ré…) ne sont pas dans Natural Earth : leur épingle est posée sur la mer.

Les couleurs des pays ne veulent rien dire : cinq pastels, deux voisins n'ont jamais le même.
