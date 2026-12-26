# Tests d'attaque de la base

Ces fichiers rejouent, sur une base **locale**, ce qu'un utilisateur malveillant pourrait tenter :
lire le voyage d'un autre, entrer sans invitation, deviner un code, lire ou écraser un fichier,
se donner des droits… Chaque vérification écrit `ok` ou `ECHEC`.

Ils ne touchent JAMAIS la vraie base : ils tournent sur un Postgres 16 de test.

## Lancer

```bash
createdb essai
psql -X -q -d essai -v ON_ERROR_STOP=1 \
  -f supabase/tests/securite/00-faux-supabase.sql \
  -f supabase/schema.sql \
  -f supabase/tests/securite/01-outils.sql
psql -X -q -d essai -f supabase/tests/securite/02-attaques.sql 2>&1 | grep -c "ok   "     # attendu : 133
psql -X -q -d essai -f supabase/tests/securite/02-attaques.sql 2>&1 | grep -c "ECHEC\|ERROR"  # attendu : 0
```

Les scénarios `03` à `10` se lancent chacun sur une base neuve (mêmes trois premiers fichiers) :

| Fichier | Ce qu'il vérifie |
|---|---|
| `00-faux-supabase.sql` | Imite ce que Supabase fournit (rôles `anon` / `authenticated`, `auth.uid()`, stockage). |
| `01-outils.sql` | Petites fonctions `t.moi`, `t.refuse`, `t.passe`, `t.vaut`. |
| `02-attaques.sql` | 133 tentatives d'un étranger, d'un ex-participant et d'un participant indélicat. |
| `03-depart.sql` | Retirer quelqu'un : il ne lit plus rien des autres, le code d'invitation est annulé. |
| `04` à `06` | L'usage normal marche toujours (créer, inviter, partager, envoyer des fichiers). |
| `07-chiffrement.sql` | Voyages chiffrés : rien en clair accepté, trousseau, cartes, signalement (58 vérifications). |
| `08-lignes-chiffrees.sql` | Une vraie ligne chiffrée par l'app, pour chaque table (16 vérifications). |
| `09-cles.sql` | Changer la clé d'un voyage au départ de quelqu'un, appareils connectés (37 vérifications). |
| `10-position.sql` | Partager sa position : personne d'autre ne la voit, l'heure de fin, l'arrêt, le départ (38 vérifications). |

À rejouer après TOUT changement de `supabase/schema.sql` (nouvelle table, règle ou fonction).
