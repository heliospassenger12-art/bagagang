# 1. Télécharge les images de départ dans le dossier courant : 1-telecharger.py <bm|nuit|dem|nuages> <zoom> [date]
import sys,os,urllib.request,concurrent.futures as F,time,ssl
genre,z=sys.argv[1],int(sys.argv[2]); date=sys.argv[3] if len(sys.argv)>3 else ''
U={'bm':'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg',
'nuit':'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png',
'dem':'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',
'nuages':'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_SNPP_CorrectedReflectance_TrueColor/default/'+date+'/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg'}[genre]
os.makedirs(genre,exist_ok=True)
def un(t):
    x,y=t; f=f'{genre}/{date}{z}_{x}_{y}'
    if os.path.exists(f) and os.path.getsize(f)>0: return 0
    for k in range(4):
        try:
            r=urllib.request.Request(U.format(z=z,x=x,y=y),headers={'User-Agent':'catalog-builder/1.0'})
            d=urllib.request.urlopen(r,timeout=30).read(); open(f+'.p','wb').write(d); os.rename(f+'.p',f); return len(d)
        except Exception as e:
            err=e; time.sleep(1+2*k)
    print('KO',t,err); return -1
n=2**z; t0=time.time()
with F.ThreadPoolExecutor(6) as ex: r=list(ex.map(un,[(x,y) for x in range(n) for y in range(n)]))
print(genre,z,'tuiles',len(r),'Mo',round(sum(v for v in r if v>0)/1e6,1),'ko',sum(v<0 for v in r),'s',round(time.time()-t0))
