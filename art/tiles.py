# surface tiles for buildings and equipment: colour + normal/roughness, 512 px each, all seamless
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
O='/home/user/art/out/';N=512;yy,xx=np.mgrid[0:N,0:N]/N
def noise(fx,fy,sd,oc=5,g=.55):
    r=np.random.default_rng(sd);o=np.zeros((N,N));a=1.;t=0
    for k in range(oc):
        gx,gy=min(N,fx<<k),min(N,fy<<k);G=r.random((gy,gx));o+=a*map_coordinates(G,[yy*gy,xx*gx],order=3 if gx<N and gy<N else 1,mode='grid-wrap');t+=a;a*=g
    o/=t;return (o-o.min())/(np.ptp(o)+1e-9)
def nrm(h,s):  # h in metres over tile of size s metres
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*s/N);dy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*s/N);n=np.dstack([-dx,dy,np.ones_like(h)]);return n/np.linalg.norm(n,axis=2,keepdims=True)
def ao(h,s,r=.02,k=6.):
    return np.clip(1-k*np.maximum(0,gaussian_filter(h,r/s*N,mode='wrap')-h)/r*.5,.25,1)
hx=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)])/255.
mix=lambda a,b,t:a*(1-t[...,None])+b*t[...,None]
T=[]
def add(c,h,s,rough,alpha=None):T.append((np.clip(c,0,1),nrm(h,s),np.clip(np.broadcast_to(rough,(N,N)),0,1),np.ones((N,N)) if alpha is None else alpha))
grey=lambda v:np.repeat(np.clip(v,0,1)[...,None],3,2)
# 0 paint
n=noise(8,8,1,6);add(grey(.93+.05*n-.03*(noise(4,4,2)>.8)),n*.0005,1.,.5+.12*n)
# 1 lap siding: 8 boards in 1.2 m
v=(yy*8)%1;b=(yy*8).astype(int);g=noise(3,64,3,5)*.6+noise(6,160,4,3)*.4;tone=np.random.default_rng(1).uniform(.82,1.05,8)[b];h=-.013*v+.0006*g;e=np.clip((v-.93)/.05,0,1);c=grey((.80+.18*g)*tone*(1-.5*e)*(1-.12*(v<.06)));add(c,h,1.2,.72+.15*g)
# 2 timber, grain along v
g=noise(48,2,5,5)*.65+noise(120,4,6,3)*.35;cr=(noise(40,3,7,3)>.86)*1.;add(grey((.72+.30*g)*(1-.45*cr)),.0025*g-.003*cr,1.,.78)
# 3 ledgestone
r=np.random.default_rng(9);h=np.zeros((N,N));tn=np.zeros((N,N,3));y0=0;pal=[hx(q) for q in('#8d8375','#a39885','#77706a','#6d6358','#b0a48e','#8a7a66','#958f88')]
rows=[];
while y0<N:
    hh=int(r.uniform(26,62));hh=min(hh,N-y0) if N-y0-hh>24 else N-y0;rows.append((y0,hh));y0+=hh
for y0,hh in rows:
    x0=int(r.uniform(0,N));x=0
    while x<N:
        ww=int(r.uniform(48,170));ww=min(ww,N-x) if N-x-ww>40 else N-x;ix=(x0+x+np.arange(ww))%N;d=np.minimum(np.minimum(np.arange(ww),ww-1-np.arange(ww))[None,:],np.minimum(np.arange(hh),hh-1-np.arange(hh))[:,None]);p=r.uniform(.012,.034);h[np.ix_(np.arange(y0,y0+hh),ix)]=p*np.clip((d-1.5)/7,0,1)**.45;tn[np.ix_(np.arange(y0,y0+hh),ix)]=pal[r.integers(7)]*r.uniform(.82,1.12);x+=ww
n=noise(12,16,10,6);n2=noise(40,60,11,4);h=h*(.75+.5*n)+.004*n2;c=tn*(.72+.55*n[...,None])*ao(h,1.6,.03,5)[...,None];c*=np.clip(.25+h/.012,.3,1)[...,None];add(c,h,1.6,.92)
# 4 shingles (thick shakes), 8 courses in 1.6 m
v=(yy*8)%1;b=(yy*8).astype(int);r=np.random.default_rng(12);h=np.zeros((N,N));c=np.zeros((N,N,3));pal=[hx(q) for q in('#6d6a66','#5b5957','#7c7871','#67625b','#84817a','#54504c')]
for k in range(8):
    ed=np.sort(r.choice(np.arange(0,N,8),11,replace=False));y=slice(k*64,k*64+64)
    for i in range(11):
        a,bb=ed[i],ed[(i+1)%11]+(N if i==10 else 0);ix=np.arange(a,bb)%N;ln=int(r.uniform(54,63));hh=np.zeros((64,len(ix)));w=np.arange(64)[:,None];hh+=.004+.018*(w/64)+r.uniform(0,.006);hh[ln:]=0;hh[:,:2]=0;I_=np.ix_(np.arange(k*64,k*64+64),ix);h[I_]=hh;c[I_]=pal[r.integers(6)]*r.uniform(.8,1.15)*np.where(w<ln,1,.35)[...,None]
g=noise(80,6,13,4);h+=.002*g;c*=(.7+.5*g[...,None])*ao(h,1.6,.025,5)[...,None];add(c,h,1.6,.9)
# 5 broom concrete
n=noise(6,6,14,7);g=noise(4,220,15,3);sp=(noise(90,90,16,2)>.80)*1.;add(grey(.70+.20*n+.05*g-.07*sp),.0008*g+.0006*n-.0008*sp,2.,.9)
# 6 galvanised steel with spangle
r=np.random.default_rng(17);P=r.random((150,2));d=np.full((N,N),9.);id_=np.zeros((N,N),int)
for i,(a,b_) in enumerate(P):
    dx=np.abs(xx-a);dx=np.minimum(dx,1-dx);dy=np.abs(yy-b_);dy=np.minimum(dy,1-dy);q=np.hypot(dx,dy);m=q<d;d[m]=q[m];id_[m]=i
t=r.uniform(0,1,150)[id_];n=noise(5,5,18,6);s=noise(2,200,19,3);add(grey(.74+.045*t+.08*n+.03*s),.00012*s+.0002*n,.8,.34+.08*t+.2*n)
# 7 deck boards along u, 8 per 1.2 m
v=(yy*8)%1;b=(yy*8).astype(int);g=noise(2,60,20,5)*.6+noise(5,150,21,3)*.4;tone=np.random.default_rng(2).uniform(.80,1.08,8)[b];gap=((v<.045)|(v>.955))*1.;add(grey((.70+.28*g)*tone*(1-.8*gap)),.001*g-.008*gap,1.2,.8)
# 8 artificial turf mat
n=noise(128,128,22,2);m=noise(8,8,23,4);h=.003*n;add(grey((.45+.5*n)*(.88+.16*m)),h,.5,.95)
# 9 asphalt
n=noise(128,128,24,2,.7);m=noise(4,4,25,5);add(grey((.60+.35*n)*(.86+.2*m)),.003*n,1.,.95)
# 11 wire mesh (alpha), 4 cells per tile
u=(xx*4)%1;v=(yy*4)%1;du=np.minimum(u,1-u);dv=np.minimum(v,1-v);w=.075;al=((du<w)|(dv<w))*1.;h=np.maximum(np.sqrt(np.maximum(0,1-(du/w)**2)),np.sqrt(np.maximum(0,1-(dv/w)**2)))*.0015;MESH=(grey(np.full((N,N),.85)),nrm(h,.2),np.full((N,N),.35),gaussian_filter(al,.6,mode='wrap'))
np.savez_compressed(O+'tiles.npz',**{f'{k}{i}':v.astype(np.float32) for i,t in enumerate(T+[MESH]) for k,v in zip('cnra',t)})
S=np.concatenate([np.concatenate([t[0][:256,:256],t[1][:256,:256]*.5+.5],0) for t in T+[MESH]],1);Image.fromarray((S*255).astype(np.uint8)).save('/tmp/v.jpg');print(len(T)+1)
