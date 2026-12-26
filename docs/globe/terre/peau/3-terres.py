# 3. Où est la terre, où est l'eau : contours de Natural Earth (terres, petites îles, lacs) dans le dossier « ne ».
import numpy as np, json, os, math, sys
from PIL import Image, ImageDraw, ImageFilter
Image.MAX_IMAGE_PIXELS=None
T=''; NE='ne/'
N=8192
def merc(lon,lat,S):
    lat=max(-85.0511,min(85.0511,lat)); r=math.radians(lat)
    return ((lon+180)/360*S,(1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*S)
def masque():
    if os.path.exists(T+'terre.npy'): return np.load(T+'terre.npy')
    S=N*2; im=Image.new('L',(S,S),0); d=ImageDraw.Draw(im)
    def polys(f):
        for ft in json.load(open(NE+f))['features']:
            g=ft['geometry']
            if not g: continue
            yield from (g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']])
    for f in('ne_10m_land.geojson','ne_10m_minor_islands.geojson'):
        for p in polys(f):
            for i,ring in enumerate(p): d.polygon([merc(a[0],a[1],S) for a in ring],fill=255 if i==0 else 0)
    for p in polys('ne_10m_lakes.geojson'):
        for i,ring in enumerate(p): d.polygon([merc(a[0],a[1],S) for a in ring],fill=0 if i==0 else 255)
    m=np.asarray(im.resize((N,N),Image.LANCZOS)); np.save(T+'terre.npy',m); return m
m=masque(); print('masque',m.mean())
