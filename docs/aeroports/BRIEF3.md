# Brief 3 : infos OFFICIELLES d'aéroports dont le site bloque les lecteurs automatiques

Contexte : app de voyage BagaGang (en français). Ces aéroports n'ont encore AUCUNE info, car leur site a refusé
`curl`. Tu as l'outil WebFetch (et WebSearch) : utilise-les. Si WebFetch n'existe pas dans tes outils
(cherche-le avec ToolSearch "select:WebFetch,WebSearch"), arrête-toi tout de suite et réponds « PAS DE WEBFETCH ».

Pour chaque aéroport de ta liste :
1. Trouve le site OFFICIEL (WebSearch ; le domaine doit être celui de l'exploitant de l'aéroport, jamais un site
   d'agrégateur, de parking privé ou de réservation). Pour certains, `curl -sSL -m 30 -A "Mozilla/5.0"` peut
   marcher (essaie une fois) ; sinon WebFetch.
2. Lis au plus ~6 pages : Accès / Transports / Train / Bus / Navette / Taxi / VTC / Location / Parkings / Contact.
   Avec WebFetch, demande TOUJOURS : « Recopie MOT POUR MOT, sans reformuler ni traduire, tous les passages de la
   page sur : trains, bus, navettes, métro, taxis (prix), VTC, loueurs de voitures, parkings, téléphone. Garde les
   prix, durées et numéros exactement comme écrits. »
3. Enregistre ce texte recopié dans `/tmp/claude-0/s/436122959025/scratchpad/aero-src/<CODE>/pages/<nom>.txt`
   (ligne 1 = l'URL exacte lue ; ligne 2 = `(texte recopié par le lecteur web)` si WebFetch). Remplace les fichiers
   déjà là pour ce code s'ils sont vides ou inutiles.
4. Écris `/tmp/claude-0/s/436122959025/scratchpad/aero-src/<CODE>/info.json` au format décrit dans
   `/tmp/claude-0/s/436122959025/scratchpad/aero-src/BRIEF2.md` (lis ce fichier : format JSON et RÈGLES ABSOLUES
   s'appliquent ; ignore sa liste d'hôtes et sa consigne « curl seulement »).

Règles en plus :
- Rien de mémoire, rien de deviné. `quote` = extrait exact et contigu du fichier `.txt` cité (vérifié par script).
- Si le site officiel reste illisible, essaie la version anglaise, puis la page du transporteur que l'aéroport cite
  (ex. trains nationaux), lue elle aussi. Sinon, note l'échec dans `failures` et passe.
- `website` = la page d'accueil officielle trouvée.
- N'écris RIEN hors de `aero-src/<CODE>/`. N'installe rien.

Réponse finale : une ligne par aéroport : CODE OK / partiel / échec (raison en 5 mots).
