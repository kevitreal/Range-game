import sys
from PIL import Image
import numpy as np
O='/home/user/art/out/';W=sys.argv[1]
r=lambda k:Image.open(O+f'pano_{k}_{W}.png')
a=np.asarray(r('sun').convert('RGBA')).astype(np.float32)/255;b=np.asarray(r('sky').convert('RGBA')).astype(np.float32)/255;d=np.asarray(r('dist').convert('RGB'))[...,0]/255.
L=lambda x:x**2.2
c=L(a[...,:3])*np.array([1.,.93,.82])*1.5+L(b[...,:3])*np.array([.36,.5,.75])*.9
dist=300*2**(d*6);f=1-np.exp(-dist/9000);f=f[...,None];haze=np.array([.42,.58,.78]);c=c*(1-f)+haze*f
al=a[...,3:];c=c*al+np.array([.2,.4,.75])*(1-al)
im=(np.clip(c,0,1)**(1/2.2)*255).astype(np.uint8);w=im.shape[1]//2
o=np.concatenate([im[:,:w],im[:,w:]],0);Image.fromarray(o).resize((2000,int(o.shape[0]*2000/w))).save('/tmp/v.jpg')
