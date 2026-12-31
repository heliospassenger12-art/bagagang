"""
Le site officiel (Wikidata, propriété P856, CC0) des lieux de l'app qui ont une fiche et dont OpenStreetMap n'écrit pas le site.

    python3 -I docs/liens/wikidata.py <fiches.json> <sortie.jsonl>

`fiches.json` : une liste de « Q… ». Relançable : une fiche déjà lue n'est pas redemandée. Rien n'est deviné : pas de P856, pas de lien.
"""
import json, os, sys, time, urllib.parse, urllib.request

LOT = 600
URL = 'https://query.wikidata.org/sparql'
wanted, out = json.load(open(sys.argv[1])), sys.argv[2]
done = 0
if os.path.exists(out):
    done = sum(1 for _ in open(out))
lots = [wanted[i:i + LOT] for i in range(0, len(wanted), LOT)]
with open(out, 'a') as file:
    for number, lot in enumerate(lots[done:], done):
        query = 'SELECT ?i ?s ?l WHERE { VALUES ?i { %s } ?i p:P856 ?p . ?p ps:P856 ?s ; a wikibase:BestRank . FILTER NOT EXISTS { ?p pq:P582 ?end } OPTIONAL { ?p pq:P407 ?l } }' % ' '.join('wd:' + q for q in lot)
        for attempt in range(6):
            try:
                request = urllib.request.Request(URL, data=urllib.parse.urlencode({'query': query}).encode(), headers={'Accept': 'application/sparql-results+json', 'User-Agent': 'catalog-builder/1.0'})
                rows = json.load(urllib.request.urlopen(request, timeout=90))['results']['bindings']
                break
            except Exception as error:
                print(number, attempt, error, flush=True)
                time.sleep(15 * (attempt + 1))
        else:
            sys.exit('arrêt : relancer plus tard')
        found = {}
        for row in rows:
            found.setdefault(row['i']['value'].rsplit('/', 1)[1], []).append([row['s']['value'], row.get('l', {}).get('value', '').rsplit('/', 1)[-1]])
        file.write(json.dumps(found, ensure_ascii=False) + '\n')
        file.flush()
        if number % 50 == 0:
            print(number, '/', len(lots), len(found), flush=True)
        time.sleep(0.4)
print('fini')
