# 6. Découpe en tuiles : 6-tuiles.py <jour|nuit> <qualité> <dossier de sortie>
import sys,os
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
nom,q,out=sys.argv[1],int(sys.argv[2]),sys.argv[3]
im=Image.open(f'peau_{nom}.png').convert('RGB'); tot=0; par=[]
for z in range(4,-1,-1):
    n=2**z; S=n*512
    a=im if S==im.size[0] else im.resize((S,S),Image.LANCZOS); t=0
    for x in range(n):
        os.makedirs(f'{out}/{nom}/{z}/{x}',exist_ok=True)
        for y in range(n):
            f=f'{out}/{nom}/{z}/{x}/{y}.webp'; a.crop((x*512,y*512,x*512+512,y*512+512)).save(f,quality=q,method=6); t+=os.path.getsize(f)
    par.append((z,n*n,round(t/1024))); tot+=t
print(nom,q,'total Mo',round(tot/1e6,2),par)
