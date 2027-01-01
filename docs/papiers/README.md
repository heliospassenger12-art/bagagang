# Papiers d'entrée, pays par pays (voyageur français)

`gen.py` fabrique `src/data/entryRulesWorld.ts`. Il ne va pas sur Internet.

- `releves/<fiche>.json` : les fiches « Entrée / séjour » de diplomatie.gouv.fr, lues le 1er janvier 2027. Chaque phrase
  affichée a sa citation mot pour mot (`quote`), vérifiée par programme contre la page. `doubt` = ce que la fiche ne dit pas clairement.
- `territoires.json` : ceux qui n'ont pas de fiche à eux (outre-mer, Hong Kong, Jersey, Groenland, Aruba…), avec la page officielle qui en parle.
- `corrections.json` : phrase éclaircie, ou règle datée confirmée depuis sur un site officiel (`source`).
- `codes.json` : code du pays, nom de la fiche, nom du pays.

Règles : rien de mémoire ; pas de prix ; un pays sans relevé (Afghanistan, Vatican, petites îles) n'affiche que le lien officiel.
Un lien de demande est en `https` et vient de la fiche du ministère, sinon le bouton n'apparaît pas.
Un nom partagé (« Visa », « ETA ») dit son pays : un visa rangé pour un pays ne vaut pas pour un autre.

Pour mettre à jour : relire les fiches, corriger `releves/`, relancer `gen.py`, changer `ENTRY_RULES_CHECKED_ON` dans `src/data/entryRules.ts`.
À revoir en premier, car datés : Corée du Sud et Biélorussie (fin 2027), Mongolie (fin 2026, prolongation non confirmée), Chine (fin 2028).
