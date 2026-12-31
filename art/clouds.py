# Volumetric cloud dome: raymarched cumulus layer + high cirrus. Output RGBA: R sunlit, G sky-lit, B cirrus, A cumulus opacity
import numpy as np, sys, time
from numba import njit, prange
from PIL import Image
W=int(sys.argv[1]);H=W//4;SEED=int(sys.argv[2]) if len(sys.argv)>2 else 3
rng=np.random.default_rng(SEED)
N=64;G=rng.random((N,N,N)).astype(np.float32)
P=rng.random((32,32,32,3)).astype(np.float32)
@njit(fastmath=True)
def vn(x,y,z):
    i=int(np.floor(x));j=int(np.floor(y));k=int(np.floor(z));a=x-i;b=y-j;c=z-k
    a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);c=c*c*c*(c*(c*6-15)+10);i&=63;j&=63;k&=63;I=(i+1)&63;J=(j+1)&63;K=(k+1)&63
    return ((G[i,j,k]*(1-a)+G[I,j,k]*a)*(1-b)+(G[i,J,k]*(1-a)+G[I,J,k]*a)*b)*(1-c)+((G[i,j,K]*(1-a)+G[I,j,K]*a)*(1-b)+(G[i,J,K]*(1-a)+G[I,J,K]*a)*b)*c
@njit(fastmath=True)
def wor(x,y,z):
    i=int(np.floor(x));j=int(np.floor(y));k=int(np.floor(z));m=9.
    for di in range(-1,2):
        for dj in range(-1,2):
            for dk in range(-1,2):
                a=(i+di)&31;b=(j+dj)&31;c=(k+dk)&31
                dx=i+di+P[a,b,c,0]-x;dy=j+dj+P[a,b,c,1]-y;dz=k+dk+P[a,b,c,2]-z;d=dx*dx+dy*dy+dz*dz
                if d<m:m=d
    return 1-min(1.,np.sqrt(m))
BASE=1400.;TOP=3300.
@njit(fastmath=True)
def dens(x,y,z,detail):
    h=(z-BASE)/(TOP-BASE)
    if h<=0 or h>=1:return 0.
    s=1/5200.
    cov=vn(x*s+3.1,y*s+7.7,1.5)*.6+vn(x*s*2.3+9,y*s*2.3+2,4.5)*.4
    cov=(cov-.515)/.2
    if cov<=0:return 0.
    cov=min(cov,1.)
    # flat base, rounded top whose height follows coverage
    top=.25+.75*cov
    prof=min(1.,h/.06)*max(0.,1-(h/top)**2.2)
    if prof<=0:return 0.
    q=1/900.
    b=wor(x*q,y*q,z*q)*.62+wor(x*q*2.1,y*q*2.1,z*q*2.1)*.38
    d=cov*prof*1.15-(1-b)*.78
    if d<=0:return 0.
    if detail:
        e=1/210.
        f=wor(x*e,y*e,z*e)*.6+wor(x*e*2.2,y*e*2.2,z*e*2.2)*.28+vn(x*e*4,y*e*4,z*e*4)*.12
        d-=(1-f)*.32*(1-min(1.,d*1.6))
        if d<=0:return 0.
    return min(1.,d*2.6)
S=np.array([-.52,-.30,.62]);S/=np.linalg.norm(S)  # towards the sun in blender axes (x right, y downrange, z up)
@njit(fastmath=True)
def cirrus(dx,dy,dz):
    t=7500/max(dz+.02,.03);x=dx*t;y=dy*t;a=.5;u=x*np.cos(a)+y*np.sin(a);v=-x*np.sin(a)+y*np.cos(a)
    w=vn(u/9000,v/9000,2.2)*2.2
    f=0.;am=.55;fr=1/6500.
    for o in range(6):
        f+=am*vn(u*fr*.28+w,v*fr*1.5+w*1.3,o*7.3);am*=.55;fr*=2.07
    m=vn(u/14000+5,v/14000,9.1)
    return max(0.,(f*1.02-.52))*1.6*max(0.,min(1.,(m-.33)*3.2))
@njit(parallel=True,fastmath=True)
def render(W,H,spp):
    out=np.zeros((H,W,4),np.float32);ext=.0062
    for j in prange(H):
        for i in range(W):
            az=((i+.5)/W-.5)*2*np.pi;v=1-(j+.5)/H;el=(v**1.35)*np.pi/2   # more rows near the horizon
            dz=np.sin(el);c=np.cos(el);dx=np.sin(az)*c;dy=np.cos(az)*c
            # earth curvature lets far clouds sink to the horizon
            Re=6.371e6;b=Re*dz;t0=-b+np.sqrt(b*b+2*Re*BASE+BASE*BASE);t1=-b+np.sqrt(b*b+2*Re*TOP+TOP*TOP)
            lit=0.;amb=0.;T=1.
            if t0<60000:
                n=int(min(150,70+(t1-t0)/160));dt=min(t1-t0,26000.)/n;seed=((i*73856093)^(j*19349663))&1023
                t=t0+dt*(seed/1023.)
                cosang=dx*S[0]+dy*S[1]+dz*S[2]
                g1=.75;g2=-.18;hg=lambda g:(1-g*g)/(1+g*g-2*g*cosang)**1.5
                ph=.45*hg(g1)+.55*hg(g2)
                k=0
                while k<n and T>.015:
                    x=dx*t;y=dy*t;zz=dz*t;z=zz+(x*x+y*y)/(2*Re)
                    d=dens(x,y,z,True)
                    if d>0:
                        od=0.;st=45.;l=st*.6
                        for q in range(7):
                            od+=dens(x+S[0]*l,y+S[1]*l,z+S[2]*l,q<3)*st;st*=1.55;l+=st
                        od*=ext
                        Ls=.62*np.exp(-od)*ph*1.15+.30*np.exp(-od*.28)*.95+.13*np.exp(-od*.08)
                        h=(z-BASE)/(TOP-BASE);La=.38+.62*min(1.,h*1.5)
                        a=1-np.exp(-d*ext*dt);lit+=T*a*Ls;amb+=T*a*La;T*=1-a
                    t+=dt;k+=1
            A=1-T
            fade=max(0.,min(1.,(el*180/np.pi-.6)/2.4))
            A2=A*fade
            if A>1e-4:out[j,i,0]=lit/A;out[j,i,1]=amb/A
            out[j,i,3]=A2;out[j,i,2]=cirrus(dx,dy,dz)*max(0.,min(1.,(el*180/np.pi-2)/8))
    return out
t=time.time();o=render(W,H,1);print('t',time.time()-t,o[...,0].max(),o[...,3].mean())
np.save('out/clouds%d.npy'%SEED,o) if W>2000 else None
# preview composite
v=np.linspace(1,0,H)[:,None];el=v**1.35*90
top=np.array([.055,.19,.50]);hor=np.array([.42,.60,.80]);c=hor*np.exp(-el[...,None]/13)+top*(1-np.exp(-el[...,None]/13));img=np.repeat(c,W,1)
ci=np.clip(o[...,2:3],0,.8);img=img*(1-ci)+np.array([1,1,1.])*ci
A=o[...,3:4];L=o[...,0:1]*np.array([1.,.96,.9])*1.25+o[...,1:2]*np.array([.30,.38,.50])*.75
img=img*(1-A)+L*A
x=img*1.0;x=x*(2.51*x+.03)/(x*(2.43*x+.59)+.14);Image.fromarray((np.clip(x,0,1)**(1/2.2)*255).astype(np.uint8)).save('/tmp/cl%d.png'%SEED)
