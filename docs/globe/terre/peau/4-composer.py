# 4. Compose la « peau » de la Terre (Mercator 8192 x 8192) : terres = photo de la NASA ravivée, mers = profondeur en dégradé lagon.
#    Une seule à la fois (jour, puis nuit) : chacune prend environ 8 Go de mémoire.
import numpy as np, sys, os
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
N=8192; F=np.float32
def flou(a,r):  # flou gaussien rapide sur un tableau 0..1
    return np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(F)/255
def flouf(a,r):
    im=Image.fromarray(a.astype(F)); 
    k=im.resize((N//4,N//4),Image.BOX).filter(ImageFilter.GaussianBlur(r/4)) if False else None
    lo,hi=float(a.min()),float(a.max()); 
    q=Image.fromarray(((a-lo)/(hi-lo)*65535).astype(np.uint16).astype(np.int32).astype(F))
    s=np.asarray(q.resize((N//4,N//4),Image.BOX))
    # passe en 8 bits x2 (haut/bas) pour garder la précision
    hi8=np.floor(s/256); lo8=s-hi8*256
    b=lambda x:np.asarray(Image.fromarray(x.astype(np.uint8)).filter(ImageFilter.GaussianBlur(r/4))).astype(F)
    o=Image.fromarray((b(hi8)*256+b(lo8)).astype(F)).resize((N,N),Image.BICUBIC)
    return np.asarray(o)/65535*(hi-lo)+lo
def hexa(h): return np.array([int(h[i:i+2],16) for i in(1,3,5)],F)/255
def rampe(v,stops):
    xs=np.array([s[0] for s in stops],F); cs=np.stack([hexa(s[1]) for s in stops])
    return np.stack([np.interp(v,xs,cs[:,k]).astype(F) for k in range(3)],-1)
terre=np.load('terre.npy').astype(F)/255; _b=np.load('bm.npy'); _g=np.zeros(terre.shape,bool); _g[int(N*0.70):]=_b[int(N*0.70):].min(-1)>150; terre=np.maximum(terre,flou(_g.astype(F),1.2)); del _b,_g; elev=np.load('elev.npy').astype(F)
# relief : lumière au nord-ouest
lat=np.linspace(0,1,N,dtype=F); y=np.pi*(1-2*lat); coslat=1/np.cosh(y); m=40075016/N*coslat[:,None]
def ombrage(e,ex):
    gy,gx=np.gradient(e); gx=gx/m*ex; gy=gy/m*ex
    n=1/np.sqrt(1+gx*gx+gy*gy); L=np.array([-0.55,-0.55,0.63]); return np.clip((-gx*L[0]-gy*L[1]+L[2])*n,0,1)
prof=flouf(np.minimum(elev,0),6)
rel_t=ombrage(np.maximum(elev,0),9); rel_m=ombrage(prof,5)
côte=flou(terre,7); côte2=flou(terre,26)
def terre_propre():
    # l'eau sombre de la photo déborde sur les côtes : on y met la couleur des terres voisines
    c=np.load('bm.npy').astype(F)/255
    eau=((c[...,2]>c[...,0]+0.02)&(c.max(-1)<0.22))|(c.max(-1)<0.045)
    w=(terre>0.5)&~eau; wf=w.astype(F)
    out=c.copy()
    for r in(2.5,9,30):
        p=flou(wf,r); bon=np.clip(p*8,0,1)[...,None]
        rem=np.stack([flou(c[...,k]*wf,r) for k in range(3)],-1)/np.maximum(p,1e-3)[...,None]
        if r==2.5: base=rem; ok=p>0.06
        else:
            m2=(~ok)&(p>0.03); base[m2]=rem[m2]; ok|=m2
    m=(~w)&(terre>0.02); out[m]=base[m]
    return out
def jour():
    c=terre_propre()
    c=np.stack([flou(c[...,k],0.9) for k in range(3)],-1)
    c=np.power(np.clip(c,0,1),1/1.95)                       # éclaircir
    l=c@np.array([.3,.59,.11],F); l3=l[...,None]
    c=np.clip(l3+(c-l3)*1.32,0,1)              # raviver
    # vers la palette illustrée : verts plus tendres, sables plus dorés
    vert=np.clip((c[...,1]-c[...,0])*7+0.25,0,1)*np.clip((c[...,1]-c[...,2])*4,0,1)
    sec=np.clip((c[...,0]-c[...,2])*3.2,0,1)*(1-vert)
    neige=np.clip((l-0.80)*6,0,1)*np.clip(1-(c.max(-1)-c.min(-1))*6,0,1)
    cible=rampe(l,[(0,'#3d8a4c'),(.25,'#5aa653'),(.42,'#86c263'),(.6,'#b9da7f'),(.85,'#eee7ae'),(1,'#ffffff')])
    cs=rampe(l,[(0,'#94704a'),(.35,'#c99a62'),(.55,'#e4bd80'),(.75,'#f5d9a3'),(1,'#fff3d6')])
    a=0.66*vert[...,None]; b=0.55*sec[...,None]
    c=c*(1-a-b)+cible*a+cs*b
    vert2=0.16*np.clip(1-abs(lat[:,None]-0.36)*9,0,1)[...,None]*np.clip(1-neige-np.clip((c[...,0]-c[...,2]-0.33)*6,0,1),0,1)[...,None]; c=c*(1-vert2)+hexa('#9ccb6c')*vert2; c=c*(1-neige[...,None])+np.array([.97,.985,1],F)*neige[...,None]
    c=np.clip(c*(0.66+0.56*rel_t)[...,None],0,1)
    mer=rampe(prof,[(-9000,'#053f55'),(-6000,'#075a70'),(-4200,'#0b7488'),(-2600,'#138fa0'),(-1200,'#28a9b3'),(-250,'#55c5c6'),(-60,'#86dbd4'),(0,'#a9e8dd')])
    mer=mer*(0.70+0.475*rel_m)[...,None]
    mousse=np.clip(côte*1.6,0,1)[...,None]*0.42+np.clip(côte2,0,1)[...,None]*0.22
    mer=mer*(1-mousse)+np.array([.76,.95,.90],F)*mousse
    t=terre[...,None]; return np.clip(c*t+mer*(1-t),0,1)
def nuit():
    n=2**5; s=256; L=Image.new('RGB',(N,N))
    for x in range(n):
        for yy in range(n): L.paste(Image.open(f'nuit/5_{x}_{yy}').convert('RGB'),(x*s,yy*s))
    g=np.asarray(L).astype(F)/255
    lum=np.clip((g[...,0]*.6+g[...,1]*.4)-g[...,2]*.35-0.10,0,1)/0.55
    lum=np.clip(lum,0,1)**1.05
    c=np.load('bm.npy').astype(F)/255; l=np.power(c@np.array([.3,.59,.11],F),1/1.9); del c
    sol=rampe(l,[(0,'#101b33'),(.3,'#18274a'),(.55,'#23365c'),(.8,'#364d78'),(1,'#7f97c4')])*(0.52+0.72*rel_t)[...,None]
    mer=rampe(prof,[(-9000,'#020a14'),(-6000,'#03111f'),(-4200,'#04192a'),(-2600,'#062438'),(-1200,'#093348'),(-250,'#0d485c'),(-60,'#12606f'),(0,'#187684')])*(0.72+0.44*rel_m)[...,None]
    mousse=np.clip(côte*1.6,0,1)[...,None]*0.34; mer=mer*(1-mousse)+hexa('#2aa0a8')*mousse
    t=terre[...,None]; o=sol*t+mer*(1-t)
    halo=flou(lum,3)*1.3+flou(lum,9)*1.1+flou(lum,26)*0.75
    o=o+np.clip(halo,0,1.0)[...,None]*hexa('#ff9a3d')*0.62+np.clip(lum*1.05,0,1)[...,None]*hexa('#ffd98f')*0.85; o=o/np.maximum(1,o.max(-1,keepdims=True)*0.98)
    return np.clip(o,0,1)
if __name__=='__main__':
    for nom,fn in(('jour',jour),('nuit',nuit)):
        if len(sys.argv)>1 and sys.argv[1]!=nom: continue
        a=(fn()*255+.5).astype(np.uint8); im=Image.fromarray(a); im.save(f'peau_{nom}.png',compress_level=1); im.resize((1000,1000),Image.LANCZOS).save(f'_{nom}.png')
        im.crop((3700,2300,4900,3300)).save(f'_{nom}z.png')
