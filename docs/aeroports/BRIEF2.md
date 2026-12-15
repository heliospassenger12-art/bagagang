# Brief : recopier les infos OFFICIELLES d'aéroports (pour une app de voyage, en français)

Tu lis les sites officiels d'aéroports avec `curl` (le proxy de la session autorise UNIQUEMENT ces hôtes d'aéroports :
www.schiphol.nl, ber.berlin-airport.de, www.viennaairport.com, www.flughafenbern.ch, www.heathrow.com,
www.gatwickairport.com, www.dublinairport.com, www.cph.dk, avinor.no, www.avinor.no, www.swedavia.com, www.finavia.fi,
www.kefairport.is, www.isavia.is, www.airport.ee, www.riga-airport.com, www.vilnius-airport.lt, www.lotnisko-chopina.pl,
www.prg.aero, www.bts.aero, www.bud.hu, www.fraport-slovenija.si, www.zagreb-airport.hr, www.sarajevo-airport.ba,
beg.aero, www.beg.aero, montenegroairports.com, www.montenegroairports.com, www.tirana-airport.com, skp.airports.com.mk,
www.pristinaairport.com, www.sof-connect.com, www.bucharestairports.ro, www.airport.md, www.aia.gr, www.maltairport.com,
www.hermesairports.com, www.lux-airport.lu).
N'essaie AUCUN autre hôte. Une page qui échoue : note-la et passe.

Commande type : `curl -sSL -m 30 -A "Mozilla/5.0" -o page.html URL`. Depuis la page d'accueil, trouve les pages
Accès / Transports / Navettes / Train / Bus / Taxi / VTC / Location de voiture / Parkings / Contact (préférer la version
française si elle existe, sinon ANGLAISE ; champs `fr` toujours en français, `quote` dans la langue de la page). Au plus ~8 pages par aéroport.

Pour CHAQUE page lue, enregistre son TEXTE visible (sans balises) dans
`/tmp/claude-0/s/436122959025/scratchpad/aero-src/<CODE>/pages/<nom>.txt`, première ligne = l'URL exacte.
Ex. de conversion : `python3 -c "import sys,html,re;t=open(sys.argv[1],encoding='utf-8',errors='ignore').read();t=re.sub(r'(?is)<(script|style|noscript).*?</\1>',' ',t);t=re.sub(r'<[^>]+>',' ',t);t=html.unescape(t);print(re.sub(r'\s+',' ',t))" page.html`

Puis écris `/tmp/claude-0/s/436122959025/scratchpad/aero-src/<CODE>/info.json` :

```json
{
  "code": "MRS",
  "website": "https://www.marseille-airport.com/",
  "phone": { "value": "+33 4 42 14 14 14", "file": "pages/contact.txt", "quote": "…texte exact…" } | null,
  "parking": { "url": "https://…page officielle de réservation ou des tarifs…", "fr": "1 phrase en français", "file": "...", "quote": "..." } | null,
  "transfers": [
    { "kind": "train|bus|shuttle|tram|metro", "name": "Navette Marseille Saint-Charles", "operator": "…ou null",
      "to": "Marseille, gare Saint-Charles", "price": "10,90 € l'aller ou null", "duration": "25 min ou null",
      "url": "https://…page officielle (de l'aéroport, ou du transporteur si l'aéroport la cite)…",
      "fr": "1 phrase utile en français (où la prendre, fréquence)", "file": "...", "quote": "..." }
  ],
  "taxi": { "fr": "où sont les taxis, tarif indicatif si écrit", "price": "… ou null", "phone": "… ou null", "file": "...", "quote": "..." } | null,
  "rideHailing": { "fr": "où retrouver un VTC (Uber…)", "file": "...", "quote": "..." } | null,
  "carRental": { "fr": "où sont les loueurs", "file": "...", "quote": "..." } | null,
  "failures": ["URL : raison"]
}
```

RÈGLES ABSOLUES
- N'écris QUE ce qui est écrit sur les pages lues. Rien de mémoire, rien de deviné. Absent ⇒ `null` ou on n'ajoute pas l'entrée.
- `quote` = un extrait EXACT et contigu (copié-collé, 20 à 300 caractères) du fichier `.txt` cité, qui CONTIENT le prix,
  le numéro ou l'info. Il sera vérifié automatiquement par recherche dans le fichier : un caractère faux = rejet.
- Tout prix, toute durée, tout numéro DOIT apparaître tel quel dans `quote`.
- `url` : une adresse réellement présente sur les pages (lien) ou l'URL de la page lue. https uniquement.
- `fr` : reformulation courte en français, fidèle, sans ajout.
- Pas plus de 5 `transfers` par aéroport (les plus utiles pour rejoindre la ville).
- Ne lance aucune autre commande réseau que curl vers ces hôtes. N'installe rien.

À la fin, réponds en 5 lignes max : pour chaque aéroport, OK / partiel / échec.
