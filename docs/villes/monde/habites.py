"""Lieux habités de Wikidata (CC0) avec au moins 1 000 habitants, pays par pays : wd/<pays>.json"""
import json,os,subprocess,sys,time
from concurrent.futures import ThreadPoolExecutor
pays=json.load(open('../villes/cache/pays.json'))
def ask(q,tries=4):
    for t in range(tries):
        p=subprocess.run(['curl','-s','-m','75','-G','https://query.wikidata.org/sparql','-H','Accept: application/sparql-results+json','-A','catalog-builder/1.0','--data-urlencode','query='+q],capture_output=True,text=True)
        try: return [{k:v['value'] for k,v in b.items()} for b in json.loads(p.stdout,strict=False)['results']['bindings']]
        except Exception:
            time.sleep(4*(t+1))
            if t>=1 and tries==2: break
    return None
def save(n,v): json.dump(v,open('wd/'+n+'.tmp','w'),ensure_ascii=False);os.rename('wd/'+n+'.tmp','wd/'+n)
for name,root in (('classes','Q486972'),('communes','Q15284')):
    if not os.path.exists(f'wd/{name}.json'):
        r=ask('SELECT ?c { ?c wdt:P279* wd:%s }'%root);assert r;save(name+'.json',[x['c'].split('/')[-1] for x in r]);print(name,len(r),flush=True)
if not os.path.exists('wd/pays.json'):
    r=ask('SELECT ?i ?k { ?i wdt:P297 ?k }');save('pays.json',{x['k']:x['i'].split('/')[-1] for x in r})
Q=json.load(open('wd/pays.json'))
def part(q,lo,hi):
    r=ask('SELECT ?i ?p ?c ?t ?n ?fr ?en WHERE { ?i wdt:P17 wd:%s ; wdt:P1082 ?p . FILTER(?p>=%d && ?p<%d) ?i wdt:P625 ?c ; wdt:P31 ?t ; wikibase:sitelinks ?n . OPTIONAL{?i rdfs:label ?fr FILTER(LANG(?fr)="fr")} OPTIONAL{?i rdfs:label ?en FILTER(LANG(?en)="en")} }'%(q,lo,hi),2)
    if r is not None: return r
    if hi-lo<=20: return None
    mid=int((lo*min(hi,lo*400))**.5);mid=max(lo+1,mid)
    a=part(q,lo,mid);b=part(q,mid,hi)
    return None if a is None or b is None else a+b
def country(k):
    f=k+'.json'
    if os.path.exists('wd/'+f) or k not in Q or k=='FR': return
    r=part(Q[k],1000,10**8)
    if r is None: print(k,'RATÉ',flush=True);return
    d={}
    for x in r:
        i=x['i'].split('/')[-1];e=d.setdefault(i,{'p':0,'c':x['c'],'t':[],'n':int(x['n']),'fr':x.get('fr'),'en':x.get('en')})
        e['p']=max(e['p'],int(float(x['p'])));t=x['t'].split('/')[-1]
        if t not in e['t']: e['t'].append(t)
    save(f,d);print(k,len(d),flush=True)
with ThreadPoolExecutor(3) as ex: list(ex.map(country,sorted(pays)))
print('FINI',flush=True)
