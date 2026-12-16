# Réseaux de transport des villes (relevé du 16 décembre 2026)

`src/data/transport/cityTransit.ts` est GÉNÉRÉ par `gen.py` à partir des fiches de `releves/` (une par ville).
Pour chaque ville hors guide détaillé : le site officiel du réseau (métro, tram, bus) et ses apps officielles
(bouton « L'app » : App Store sur iPhone, Google Play sur Android). Aucun prix.

Méthode (`BRIEF.md`) : le réseau de cette session ne laisse pas ouvrir ces sites ; chaque lien est donc recopié d'un
RÉSULTAT DE RECHERCHE (domaine de l'exploitant, apps.apple.com ou play.google.com), jamais écrit de mémoire. Une app
n'est gardée que si le résultat donne un développeur officiel (exploitant, autorité ou prestataire désigné par le site).
Les apps tierces (Moovit, Citymapper…) ne sont pas reprises ici : elles sont déjà proposées partout.

Relancer : `python3 -I docs/transports/gen.py docs/transports/releves src/data/transport/cityTransit.ts`.
À revérifier une fois par an (les apps changent de nom ou ferment).
