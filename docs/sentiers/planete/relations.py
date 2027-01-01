"""Réunit les itinéraires lus par `lire.py` en un seul fichier, rels.tsv (numéro, membres, étiquettes). À lancer dans le même dossier."""
import json,glob,collections,sys
n=0;c=collections.Counter();w=collections.Counter();named=0
with open('rels.tsv','w',encoding='utf-8') as out:
    for f in sorted(x for x in glob.glob('out/r????')):
        for l in open(f,encoding='utf-8',errors='replace'):
            p=l.rstrip('\n').split('\t')
            if len(p)!=3 or not p[0].isdigit(): continue
            t=json.loads(p[2]);n+=1;c[t.get('route','-')]+=1
            if t.get('route') in('hiking','foot','walking'): w[t.get('network','-')]+=1;named+='name' in t
            out.write(l)
print(n,c.most_common(12),w.most_common(8),named)
