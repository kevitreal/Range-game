# Cotton note paper, tileable: soft mottling, paper tooth lit from the top left, a few fibres.
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
N=512; r=np.random.default_rng(11)
f=np.fft.fftfreq(N)*N; R=np.hypot(*np.meshgrid(f,f))
def band(lo,hi):
    a=np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*np.exp(-(R/hi)**2)*(1-np.exp(-(R/lo)**2))).real
    return a/a.std()
h=band(40,120)*.7+band(90,210)*.35
gx=np.roll(h,-1,1)-np.roll(h,1,1); gy=np.roll(h,-1,0)-np.roll(h,1,0); lit=-(gx+gy); lit/=lit.std()
mot=band(1,7)
S=2; fib=Image.new('L',(N*S*3,N*S*3),0); d=ImageDraw.Draw(fib)
for i in range(70):
    x,y=r.uniform(0,N*S,2); a=r.uniform(0,6.28); c=r.normal(0,.09); pts=[]
    for k in range(int(r.uniform(9,26))): pts.append((x,y)); x+=np.cos(a)*5; y+=np.sin(a)*5; a+=c
    v=int(r.uniform(60,190))
    for ox in range(3):
        for oy in range(3): d.line([(px+ox*N*S,py+oy*N*S) for px,py in pts],fill=v,width=2)
fib=fib.crop((N*S,N*S,2*N*S,2*N*S)).resize((N,N),Image.LANCZOS); fib=np.asarray(fib)/255.
base=np.array([247,241,227.])
im=base[None,None]*(1+.0125*lit+.007*mot)[...,None]
im=im*(1-fib[...,None]*np.array([.07,.09,.13]))
Image.fromarray(np.clip(im,0,255).astype('uint8')).save('/home/user/game/assets/paper.webp',quality=88)
