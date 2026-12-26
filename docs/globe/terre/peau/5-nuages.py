# 5. Les nuages d'un vrai jour (22 septembre 2024), détachés du sol.
import numpy as np
from PIL import Image, ImageFilter
Image.MAX_IMAGE_PIXELS=None
c=np.load('nuages.npy').astype(np.float32)/255
b=np.asarray(Image.fromarray(np.load('bm.npy')).resize((4096,4096),Image.BOX)).astype(np.float32)/255
v=c.min(-1); sat=c.max(-1)-c.min(-1); bv=np.power(b.min(-1),0.8)
# un nuage est blanc, et plus clair que le sol
a=np.clip((v-np.maximum(bv*0.95,0.22))/(0.80-np.minimum(bv*0.6,0.3)),0,1)*np.clip(1.35-sat*4.5,0,1)
a=np.clip((a-0.10)*1.25,0,1)
sol=b.min(-1)>0.55; a[sol]=0      # glaces : pas de nuages inventés
n=4096; y=(np.arange(n)+.5)/n; lat=np.degrees(np.arctan(np.sinh(np.pi*(1-2*y))))
a*=(np.clip((78-lat)/9,0,1)*np.clip((lat+65)/6,0,1))[:,None]
im=Image.fromarray((a*255).astype(np.uint8)).resize((2048,2048),Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
im.save('nuages.png'); im.save('nuages.webp',quality=62,method=6)
im.resize((900,900)).save('_n.png')
