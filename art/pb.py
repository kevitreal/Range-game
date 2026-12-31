# prop builder: beveled boxes, tubes, lathes with texture layers, then ambient occlusion baked per vertex in Cycles
import sys;sys.path.insert(0,'/home/user/art')
import bpy
import numpy as np,math
TILE=[1.,1.2,1.,1.6,1.6,2.,.8,1.2,.5,1.,.5,.2]
PAINT,SIDING,TIMBER,STONE,ROOF,CONC,METAL,DECK,TURF,ASPH,BALLS,MESH=range(12)
def srgb(h):
    if isinstance(h,str):h=h.lstrip('#');h=h if len(h)==6 else ''.join(q*2 for q in h);c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    else:c=h
    return np.array([(x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c])
def rotm(r):
    x,y,z=r;cx,sx,cy,sy,cz,sz=math.cos(x),math.sin(x),math.cos(y),math.sin(y),math.cos(z),math.sin(z)
    X=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Y=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Z=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]);return X@Y@Z   # three.js 'XYZ' order
class Prop:
    def __init__(s,name):s.name=name;s.V=[];s.N=[];s.U=[];s.C=[];s.L=[];s.F=[];s.n=0;s.off=np.zeros(3);s.M=np.eye(3)
    def push(s,v,n,u,f,col,layer,rough,metal,emit,at,rot):
        R=rotm(rot);v=np.asarray(v,float)@R.T+np.asarray(at,float);n=np.asarray(n,float)@R.T;v=v@s.M.T+s.off;n=n@s.M.T;k=len(v);c=np.asarray(col);c=srgb(col) if isinstance(col,str) else c;c=np.broadcast_to(c,(k,3))
        s.V.append(v);s.N.append(n);s.U.append(np.asarray(u,float));s.C.append(np.c_[c,np.full(k,rough)]);s.L.append(np.tile([layer,int(metal*255),int(emit*255),0],(k,1)));s.F.append(np.asarray(f,int)+s.n);s.n+=k
    def box(s,w,h,d,at=(0,0,0),rot=(0,0,0),col='#fff',layer=0,rough=1.,metal=0.,emit=0.,bev=.008,sub=1.6,turn=False,top=None,tcol=None,uoff=(0,0)):
        """turn swaps the texture direction; top/tcol override the layer/colour of the upper face"""
        bev=min(bev,min(w,h,d)*.3);H=np.array([w,h,d])/2;t=TILE[layer]
        FA=[(0,1,(2,1),(-1,1)),(0,-1,(2,1),(1,1)),(1,1,(0,2),(1,-1)),(1,-1,(0,2),(1,1)),(2,1,(0,1),(1,1)),(2,-1,(0,1),(-1,1))]
        cid={}
        for fi,(ax,sg,(ua,va),(us,vs)) in enumerate(FA):
            lw,lh=2*H[ua],2*H[va];nu=max(1,int(math.ceil(lw/sub))) if sub else 1;nv=max(1,int(math.ceil(lh/sub))) if sub else 1;v=[];uv=[]
            lay=layer;c=col
            if fi==2 and top is not None:lay=top;c=tcol or col
            t=TILE[lay]
            for j in range(nv+1):
                for i in range(nu+1):
                    p=np.zeros(3);p[ax]=sg*H[ax];p[ua]=us*(-1+2*i/nu)*(H[ua]-bev);p[va]=vs*(-1+2*j/nv)*(H[va]-bev);v.append(p);q=((-H[ua]+(i/nu)*lw)/t+uoff[0]+fi*.37*(lay in(2,6)),(-H[va]+(j/nv)*lh)/t+uoff[1]);uv.append(q[::-1] if turn else q)
            n=np.zeros(3);n[ax]=sg;f=[]
            for j in range(nv):
                for i in range(nu):a=j*(nu+1)+i;f+=[(a,a+1,a+nu+2),(a,a+nu+2,a+nu+1)]
            base=s.n;s.push(v,np.tile(n,(len(v),1)),uv,f,c,lay,rough,metal,emit,at,rot)
            for i,j in((0,0),(1,0),(1,1),(0,1)):
                sgn=[0,0,0];sgn[ax]=sg;sgn[ua]=us*(1 if i else -1);sgn[va]=vs*(1 if j else -1);cid[(tuple(sgn),ax)]=base+(j*nv)*(nu+1)+i*nu
        if bev<=1e-6:return s
        T=[]
        def tri(a,b,c):T.append((a,b,c))
        def orient(ids):   # make the winding face outwards
            P=np.concatenate(s.V) if False else None
        for ax in range(3):
            o=[a for a in range(3) if a!=ax]
            for s1 in(-1,1):
                for s2 in(-1,1):
                    a=[0,0,0];a[ax]=-1;a[o[0]]=s1;a[o[1]]=s2;b=a.copy();b[ax]=1;q=[cid[(tuple(a),o[0])],cid[(tuple(b),o[0])],cid[(tuple(b),o[1])],cid[(tuple(a),o[1])]]
                    # sign: cross product orientation
                    e=np.zeros(3);e[ax]=1;g=np.zeros(3);g[o[0]]=-s1;g[o[1]]=s2;out=np.zeros(3);out[o[0]]=s1;out[o[1]]=s2
                    if np.dot(np.cross(e,g),out)<0:q=q[::-1]
                    tri(q[0],q[1],q[2]);tri(q[0],q[2],q[3])
        for s0 in(-1,1):
            for s1 in(-1,1):
                for s2 in(-1,1):
                    k=(s0,s1,s2);q=[cid[(k,0)],cid[(k,1)],cid[(k,2)]]
                    if s0*s1*s2<0:q=q[::-1]
                    tri(*q)
        s.F.append(np.array(T));return s
    def lathe(s,prof,seg=16,at=(0,0,0),rot=(0,0,0),col='#fff',layer=0,rough=1.,metal=0.,emit=0.,arc=2*math.pi,smooth=True):
        """profile of (radius,height) from bottom to top; sharp corners are split"""
        t=TILE[layer];V=[];N=[];U=[];F=[];P=np.array(prof,float);k=0;acc=0
        def seg_(a,b,na,nb,l0,l1):
            nonlocal k
            for (r,y),(nr,ny),l in((a,na,l0),(b,nb,l1)):
                for i in range(seg+1):th=arc*i/seg;V.append((r*math.sin(th),y,r*math.cos(th)));N.append((nr*math.sin(th),ny,nr*math.cos(th)));U.append((th*max(P[:,0])/t,l/t))
            for i in range(seg):
                a0=k+i;b0=k+seg+1+i
                if a[0]>1e-6:F.append((a0,a0+1,b0+1))
                if b[0]>1e-6:F.append((a0,b0+1,b0))
            k+=2*(seg+1)
        E=[];Ln=[]
        for a,b in zip(P[:-1],P[1:]):d=b-a;L=math.hypot(*d) or 1e-9;E.append(np.array([d[1],-d[0]])/L);Ln.append(L)
        for i,(a,b) in enumerate(zip(P[:-1],P[1:])):
            n=E[i];na=n;nb=n
            if smooth and i>0 and np.dot(n,E[i-1])>.6:na=n+E[i-1];na=na/np.linalg.norm(na)
            if smooth and i<len(E)-1 and np.dot(n,E[i+1])>.6:nb=n+E[i+1];nb=nb/np.linalg.norm(nb)
            seg_(a,b,na,nb,acc,acc+Ln[i]);acc+=Ln[i]
        s.push(V,N,U,F,col,layer,rough,metal,emit,at,rot);return s
    def cyl(s,r0,r1,h,at=(0,0,0),rot=(0,0,0),seg=14,cap=True,ch=.004,**k):
        """r0 top radius, r1 bottom radius, centred like three.js"""
        c=min(ch,r0*.4,r1*.4,h*.3);p=[(r1,-h/2+c),(r0,h/2-c)]
        if cap:p=[(0,-h/2),(r1-c,-h/2)]+p+[(r0-c,h/2),(0,h/2)]
        return s.lathe(p,seg,at,rot,**k)
    def tube(s,pts,r,seg=8,col='#fff',layer=0,rough=1.,metal=0.,emit=0.,closed=False,capends=True):
        P=np.array(pts,float);n=len(P);t=TILE[layer];V=[];N=[];U=[];F=[];T=np.gradient(P,axis=0) if not closed else np.roll(P,-1,0)-np.roll(P,1,0);T/=np.linalg.norm(T,axis=1,keepdims=True);up=np.array([0,1.,0]) if abs(T[0][1])<.9 else np.array([1.,0,0]);x=np.cross(up,T[0]);x/=np.linalg.norm(x);acc=0;R=np.broadcast_to(r,(n,)) if np.ndim(r)<1 or len(r)==n else r
        for i in range(n):
            x=x-T[i]*np.dot(x,T[i]);x/=np.linalg.norm(x);y=np.cross(T[i],x)
            if i:acc+=np.linalg.norm(P[i]-P[i-1])
            for k in range(seg+1):a=2*math.pi*k/seg;d=x*math.cos(a)+y*math.sin(a);V.append(P[i]+d*R[i]);N.append(d);U.append((a*R[i]/t,acc/t))
        m=n if closed else n-1
        for i in range(m):
            j=(i+1)%n
            for k in range(seg):a=i*(seg+1)+k;b=j*(seg+1)+k;F+=[(a,a+1,b+1),(a,b+1,b)]
        if capends and not closed:
            for i,sg in((0,-1),(n-1,1)):
                b=len(V)
                for k in range(seg):a=2*math.pi*k/seg;V.append(V[i*(seg+1)+k]);N.append(T[i]*sg);U.append((0,0))
                for k in range(1,seg-1):F.append((b,b+k,b+k+1) if sg>0 else (b,b+k+1,b+k))
        s.push(V,N,U,F,col,layer,rough,metal,emit,(0,0,0),(0,0,0));return s
    def rod(s,a,b,r,**k):return s.tube([a,b],r,**k)
    def sph(s,r,at,seg=12,ring=8,sc=(1,1,1),**k):
        p=[(r*math.sin(math.pi*i/ring),-r*math.cos(math.pi*i/ring)) for i in range(ring+1)];i=len(s.V);s.lathe(p,seg,(0,0,0),(0,0,0),**k)
        v=s.V[i]-s.off if False else s.V[i];s.V[i]=(np.linalg.inv(s.M)@(v-s.off).T).T*np.array(sc)+np.array(at);s.V[i]=s.V[i]@s.M.T+s.off;return s
    def sheet(s,pts,uv=None,double=False,**k):
        """quad or polygon fan: points counter-clockwise from the front, uv in metres"""
        P=np.array(pts,float);n=np.cross(P[1]-P[0],P[2]-P[0]);n/=np.linalg.norm(n);lay=k.get('layer',0);t=TILE[lay]
        if uv is None:x=(P[1]-P[0])/np.linalg.norm(P[1]-P[0]);y=np.cross(n,x);uv=np.c_[(P-P[0])@x,(P-P[0])@y]
        F=[(0,i,i+1) for i in range(1,len(P)-1)];a=dict(col='#fff',layer=0,rough=1.,metal=0.,emit=0.);a.update(k);s.push(P,np.tile(n,(len(P),1)),np.array(uv)/t,F,a['col'],a['layer'],a['rough'],a['metal'],a['emit'],(0,0,0),(0,0,0))
        if double:s.push(P,np.tile(-n,(len(P),1)),np.array(uv)/t,[f[::-1] for f in F],a['col'],a['layer'],a['rough'],a['metal'],a['emit'],(0,0,0),(0,0,0))
        return s
    def extrude(s,poly,depth,at=(0,0,0),rot=(0,0,0),**k):
        """2D polygon (x,y) counter-clockwise, extruded along z, centred"""
        a=dict(col='#fff',layer=0,rough=1.,metal=0.,emit=0.);a.update(k);t=TILE[a['layer']];P=np.array(poly,float);m=len(P);V=[];N=[];U=[];F=[]
        from mathutils.geometry import tessellate_polygon
        tr=tessellate_polygon([[ (x,y,0) for x,y in P]])
        for z,sg in((depth/2,1),(-depth/2,-1)):
            b=len(V);V+=[(x,y,z) for x,y in P];N+=[(0,0,sg)]*m;U+=[(x*sg/t,y/t) for x,y in P]
            for q in tr:
                a0,b0,c0=[P[i] for i in q];cc=(b0[0]-a0[0])*(c0[1]-a0[1])-(b0[1]-a0[1])*(c0[0]-a0[0]);q=q if (cc>0)==(sg>0) else q[::-1];F.append(tuple(b+i for i in q))
        acc=0
        for i in range(m):
            p,q=P[i],P[(i+1)%m];d=q-p;L=np.linalg.norm(d);n=np.array([d[1],-d[0]])/L;b=len(V);V+=[(*p,depth/2),(*p,-depth/2),(*q,-depth/2),(*q,depth/2)];N+=[(*n,0)]*4;U+=[(0,acc/t),(depth/t,acc/t),(depth/t,(acc+L)/t),(0,(acc+L)/t)];F+=[(b,b+1,b+2),(b,b+2,b+3)];acc+=L
        s.push(V,N,U,F,a['col'],a['layer'],a['rough'],a['metal'],a['emit'],at,rot);return s
    def add(s,o,at=(0,0,0),ry=0,sc=1.):
        R=rotm((0,ry,0));v=np.concatenate(o.V)*sc@R.T+np.array(at);n=np.concatenate(o.N)@R.T;s.V.append(v);s.N.append(n);s.U.append(np.concatenate(o.U));s.C.append(np.concatenate(o.C));s.L.append(np.concatenate(o.L));s.F.append(np.concatenate(o.F)+s.n);s.n+=len(v);return s
    def arrays(s):
        V,N,U,C,L,F=[np.concatenate(a) for a in(s.V,s.N,s.U,s.C,s.L,s.F)];a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];ar=np.linalg.norm(np.cross(b-a,c-a),axis=1);F=F[ar>1e-10]
        # fix any flipped triangle against its normals
        a,b,c=V[F[:,0]],V[F[:,1]],V[F[:,2]];g=np.cross(b-a,c-a);bad=(g*(N[F].sum(1))).sum(1)<0;F[bad]=F[bad][:,::-1];return V,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9),U,C,L,F
