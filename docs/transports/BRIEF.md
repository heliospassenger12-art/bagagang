# Brief : réseaux de transport en commun de villes européennes + liens vers leurs apps officielles

Contexte : app de voyage BagaGang (en français). Pour chaque ville de ta liste, on veut des LIENS CLIQUABLES
fiables : le site officiel du réseau urbain (métro, tram, bus) et ses applications officielles (horaires /
itinéraires, et billets si c'est une autre app). Pas de prix.

Outils : WebSearch UNIQUEMENT (charge-le avec ToolSearch "select:WebSearch"). WebFetch et curl ne marchent pas
dans cette session (réseau fermé) : ne les essaie pas. La source de chaque lien est donc un RÉSULTAT DE RECHERCHE.

Pour chaque ville :
1. Recherche le réseau urbain principal (1 à 2 max : celui de la ville ; un réseau régional seulement s'il est
   indispensable). Garde l'URL d'un résultat dont le domaine est celui de l'exploitant ou de l'autorité
   organisatrice (jamais un blog, un guide touristique ou Wikipédia). Modes et phrase `fr` : seulement ce que disent
   les titres/extraits des résultats.
2. Pour les apps officielles : recherche avec `allowed_domains: ["apps.apple.com"]` puis `["play.google.com"]`.
   Ne garde un lien que si le titre ou l'extrait du résultat donne le nom de l'app ET un développeur qui est
   l'exploitant, l'autorité, ou un prestataire que le site officiel désigne. Sinon `null`.
   Lien App Store : forme `https://apps.apple.com/.../id<chiffres>` ; Google Play : `https://play.google.com/store/apps/details?id=...`.
3. `source` = l'URL du résultat qui confirme le réseau ; `developer` = tel qu'écrit dans le résultat.
4. Écris `/tmp/claude-0/s/436122959025/scratchpad/transit-src/<cle>.json` (cle = nom de ville en minuscules sans
   accents, tirets : `lyon`, `bale-mulhouse`, `cologne-bonn`) :

```json
{
  "city": "Lyon",
  "aliases": ["lyon"],
  "networks": [
    {
      "name": "TCL",
      "operator": "SYTRAL Mobilités (exploité par Keolis Lyon) ou null",
      "modes": ["metro", "tram", "bus", "funicular"],
      "url": "https://www.tcl.fr/",
      "fr": "Une phrase courte en français, fidèle au site : ce que couvre le réseau.",
      "source": "URL de la page lue qui confirme nom et modes",
      "apps": [
        {
          "name": "TCL",
          "role": "itineraires | billets | les deux",
          "ios": "https://apps.apple.com/fr/app/tcl/id... ou null",
          "android": "https://play.google.com/store/apps/details?id=... ou null",
          "developer": "nom du développeur lu sur la page du store"
        }
      ]
    }
  ],
  "failures": ["ce qui n'a pas pu être confirmé"]
}
```

RÈGLES ABSOLUES
- N'écris QUE ce que tu as lu dans un résultat de recherche pendant ce travail. Rien de mémoire. Un doute ⇒ on n'écrit pas.
- Toutes les URL en https, recopiées exactement depuis un résultat (jamais construites à la main).
- Pas d'app d'un tiers non officiel (Moovit, Citymapper… sont déjà dans l'app : ne pas les mettre).
- `aliases` : noms simplifiés de la ville (minuscules, sans accents), en français ET dans la langue locale
  (ex. `["cologne", "koln"]`).
- N'écris RIEN d'autre que ces fichiers JSON. N'installe rien.

Réponse finale : une ligne par ville : cle OK / partiel / échec.
