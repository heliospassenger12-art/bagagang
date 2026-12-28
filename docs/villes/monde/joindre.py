"""Donne un point à chaque lieu (centre des tracés et des relations) et range tout par cases de 4 degrés : geo/<sud>_<ouest>.jsonl ; villes : places.jsonl"""
import glob,json,math,os,sys,numpy as np,time
from collections import defaultdict
t0=time.time();say=lambda *a:print(int(time.time()-t0),'s',*a,flush=True)
dt=np.dtype([('id','<i8'),('y','<f4'),('x','<f4')])
NF=sorted(glob.glob('out/n????'))
xy=np.concatenate([np.fromfile(f+'.xy',dt) for f in NF]);
if not np.all(xy['id'][1:]>xy['id'][:-1]): xy=xy[np.unique(xy['id'],return_index=True)[1]]
say(len(xy),'points de tracés')
ID=xy['id'].copy();Y=xy['y'].copy();X=xy['x'].copy();del xy
def centers(refs,lens,IDs,lo_y,hi_y,lo_x,hi_x):
    refs=np.array(refs,np.int64);pos=np.searchsorted(IDs,refs);pos[pos==len(IDs)]=0;ok=IDs[pos]==refs
    ends=np.cumsum(lens);starts=ends-lens
    big=np.float32(999)
    f=lambda a,sign:(np.minimum if sign>0 else np.maximum).reduceat(np.where(ok,a[pos],big*sign),starts)
    return f(lo_y,1),f(hi_y,-1),f(lo_x,1),f(hi_x,-1)
os.makedirs('geo',exist_ok=True)
for f in glob.glob('geo/*'): os.remove(f)
buckets=defaultdict(list);count=defaultdict(int)
def flush():
    for k,l in buckets.items():
        with open(f'geo/{k}.jsonl','a') as f: f.writelines(l)
    buckets.clear()
def put(kind,id_,y,x,tags):
    if not -90<=y<=90 or not -180<=x<=180: return
    buckets[f'{math.floor(y/4)*4}_{math.floor(x/4)*4}'].append(f'{kind}\t{id_}\t{y:.6f}\t{x:.6f}\t{tags}');count[kind]+=1
WID,B=[],[[],[],[],[]];seen=set()
for f in sorted(glob.glob('out/w????')):
    ids,refs,lens,tags,kinds=[],[],[],[],[]
    for l in open(f):
        if l[0] not in 'wx': continue
        k,i,r,t=l.split('\t',3);r=r.split(',')
        if not r[0]: continue
        ids.append(int(i));refs.extend(map(int,r));lens.append(len(r));tags.append(t);kinds.append(k)
    if not ids: continue
    a,b,c,d=centers(refs,np.array(lens),ID,Y,Y,X,X)
    WID.append(np.array(ids));[B[j].append(v) for j,v in enumerate((a,b,c,d))]
    for n,k in enumerate(kinds):
        if k=='w' and a[n]<900 and d[n]-c[n]<180: put('w',ids[n],float(a[n]+b[n])/2,float(c[n]+d[n])/2,tags[n])
    flush()
WID=np.concatenate(WID);B=[np.concatenate(b) for b in B];o=np.argsort(WID,kind='stable');WID=WID[o];B=[b[o] for b in B]
say(dict(count))
ids,refs,lens,tags=[],[],[],[]
for f in sorted(glob.glob('out/r????')):
    for l in open(f):
        if l[0]!='r': continue
        _,i,r,t=l.split('\t',3)
        if i in seen: continue
        seen.add(i);r=r.split(',');ids.append(i);refs.extend(map(int,r));lens.append(len(r));tags.append(t)
a,b,c,d=centers(refs,np.array(lens),WID,*B)
for n,i in enumerate(ids):
    if abs(a[n])<900 and d[n]-c[n]<180: put('r',i,float(a[n]+b[n])/2,float(c[n]+d[n])/2,tags[n])
flush()
say(dict(count))
with open('places.jsonl','w') as P:
    for f in NF:
        for l in open(f):
            if l[0] not in 'pn': continue
            k,i,y,x,t=l.split('\t',4)
            if k=='p': P.write(l);count['p']+=1
            else: put('n',i,float(y),float(x),t)
        flush()
say(dict(count),len(os.listdir('geo')),'cases')
