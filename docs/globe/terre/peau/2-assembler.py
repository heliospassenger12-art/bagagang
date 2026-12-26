# 2. Assemble les tuiles en trois grands tableaux (photo, altitudes, nuages).
import numpy as np, os, sys
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
def mos(genre,z,pre='',mode='RGB'):
    n=2**z; im=None
    for x in range(n):
        for y in range(n):
            t=Image.open(f'{genre}/{pre}{z}_{x}_{y}').convert(mode)
            if im is None: s=t.size[0]; im=Image.new(mode,(n*s,n*s))
            im.paste(t,(x*s,y*s))
    return im
N=8192
if not os.path.exists('bm.npy'):
    np.save('bm.npy',np.asarray(mos('bm',5)))
if not os.path.exists('elev.npy'):
    d=np.asarray(mos('dem',4)).astype(np.float32); e=d[...,0]*256+d[...,1]+d[...,2]/256-32768
    np.save('elev.npy',np.asarray(Image.fromarray(e).resize((N,N),Image.BICUBIC)))
if not os.path.exists('nuages.npy'):
    np.save('nuages.npy',np.asarray(mos('nuages',4,'2024-09-22')))
print('ok')
