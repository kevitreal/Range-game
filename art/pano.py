import sys;sys.path.insert(0,'/home/user/art')
from bl import *
from numba import njit,prange
W=int(sys.argv[1]);TR=int(sys.argv[2]);LAT0,LAT1=-3.5,20.5
rng=np.random.default_rng(8);G=rng.random((512,512)).astype(np.float32)
@njit(fastmath=True)
def vn(x,y):
    i=int(np.floor(x));j=int(np.floor(y));a=x-i;b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);i&=511;j&=511;I=(i+1)&511;J=(j+1)&511
    return (G[i,j]*(1-a)+G[I,j]*a)*(1-b)+(G[i,J]*(1-a)+G[I,J]*a)*b
@njit(fastmath=True)
def fbm(x,y,o,g=.5):
    s=0.;a=1.;t=0.
    for k in range(o):
        s+=a*vn(x,y);t+=a;a*=g;x,y=1.62*x-1.18*y+7.3,1.18*x+1.62*y+3.1
    return s/t
@njit(fastmath=True)
def ridge(x,y,o):
    s=0.;a=1.;t=0.;p=1.
    for k in range(o):
        n=1-abs(vn(x,y)*2-1);n=n*n;s+=a*n*p;t+=a;p=min(1.,max(.12,n*1.5));a*=.5;x,y=1.66*x-1.2*y+17.3,1.2*x+1.66*y+9.1
    return s/t
@njit(fastmath=True)
def ss(a,b,v):
    t=min(1.,max(0.,(v-a)/(b-a)));return t*t*(3-2*t)
@njit(fastmath=True)
def height(x,y):
    r=np.sqrt(x*x+y*y);az=np.degrees(np.arctan2(x,y))
    wx=x+520*(fbm(x/2100+3,y/2100,4)-.5)*2;wy=y+520*(fbm(x/2100+13,y/2100+7,4)-.5)*2
    # lake spreads to the left and ahead; its far shore sits 1.1 to 1.7 km out
    lake=ss(-150.,-118.,az)*(1-ss(28.,46.,az))
    shore=(1150+650*fbm(az/26+4,1.7,3)+260*np.cos(np.radians(az+30)))*lake+(1-lake)*330
    d=r-shore
    if d<0:
        return -9-3*lake-min(12.,-d*.05)*lake
    up=ss(0,1500,d)
    hills=(18*ss(0,160,d)+330*up*(.25+1.1*fbm(wx/900,wy/900,6)**1.6)+70*ss(100,900,d)*ridge(wx/420,wy/420,5))
    # high peaks: tallest ahead-left, falling away to the sides
    dir1=np.exp(-((az+34)/34)**2)+.72*np.exp(-((az-32)/26)**2)+.42*np.exp(-((az+95)/30)**2)+.47
    m=ss(2600,6800,r)*(1-.45*ss(9500,12500,r))
    ux=wx+900*(fbm(x/3900+1,y/3900+8,3)-.5)*2;uy=wy+900*(fbm(x/3900+31,y/3900+18,3)-.5)*2;big=.72*ridge(ux/3900+1.3,uy/3900+4.4,10)+.28*ridge(ux/1300+5.3,uy/1300+2.4,8);mt=m*dir1*(300+1920*big**1.25)
    return -9+hills*(1-.4*m)*(1 if az>-150 else 1)*(.55+.45*lake if r<3000 else 1)+mt
@njit(parallel=True)
def grid(nA,nR,r0,r1):
    V=np.zeros((nA*nR,3),np.float32)
    for i in prange(nA):
        a=i/nA*2*np.pi;s=np.sin(a);c=np.cos(a)
        for j in range(nR):
            r=r0*(r1/r0)**(j/(nR-1));x=s*r;y=c*r;V[i*nR+j]=(x,y,height(x,y)-r*r/(2*6.371e6))
    return V
import json;azs=np.arange(720)/2.-180
@njit
def shr(az):
    lake=ss(-150.,-118.,az)*(1-ss(28.,46.,az));return (1150+650*fbm(az/26+4,1.7,3)+260*np.cos(np.radians(az+30)))*lake+(1-lake)*330
json.dump([round(float(shr(a)),1) for a in azs],open(OUT+'shore.json','w'))
s=reset(spp=40);nA,nR=(3000,620) if W>3000 else (1500,400)
V=grid(nA,nR,320.,14000.)
i=np.arange(nA)[:,None];j=np.arange(nR-1)[None];a=i*nR+j;b=((i+1)%nA)*nR+j;F=np.stack([a,a+1,b+1,b],-1).reshape(-1,4)
m=bpy.data.meshes.new('land');m.vertices.add(len(V));m.vertices.foreach_set('co',V.ravel());m.loops.add(F.size);m.loops.foreach_set('vertex_index',F.ravel().astype(np.int32));m.polygons.add(len(F));m.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32));m.polygons.foreach_set('loop_total',np.full(len(F),4,np.int32));m.polygons.foreach_set('use_smooth',np.ones(len(F),bool));m.update(calc_edges=True)
land=bpy.data.objects.new('land',m);s.collection.objects.link(land)
# land material
n=NT('land');geo=n.n('NewGeometry');sx=n.n('SeparateXYZ');n.l(geo.outputs['Normal'],sx.inputs[0]);px=n.n('SeparateXYZ');n.l(geo.outputs['Position'],px.inputs[0]);P=geo.outputs['Position']
n1=n.noise(P,.0045,8,.6);n2=n.noise(P,.02,8,.65);n3=n.noise(P,.0012,5);n4=n.noise(P,.11,5,.6)
rock=n.mix(n.ramp(n2,[(.3,(0,0,0)),(.7,(1,1,1))]),srgb('#6f6a62'),srgb('#a29a8d'));rock=n.mix(n.math('MULTIPLY',n.ramp(n1,[(.45,(0,0,0)),(.62,(1,1,1))]),.6),rock,srgb('#7d6c5c'))
forest=n.mix(n4,srgb('#27331f'),srgb('#46532f'));meadow=n.mix(n2,srgb('#55603a'),srgb('#7d7c4c'))
veg=n.mix(n.ramp(n1,[(.55,(0,0,0)),(.66,(1,1,1))]),forest,meadow)
slope=sx.outputs[2]
hz=n.math('ADD',px.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n1,.5),700.))
tl=n.math('MULTIPLY',n.math('SMOOTH_MAX',0,0,0),1) if False else None
def step(v,a,b):
    q=n.n('MapRange',interpolation_type='SMOOTHSTEP');n.val(q.inputs[0],v);q.inputs[1].default_value=a;q.inputs[2].default_value=b;return q.outputs[0]
c=n.mix(n.math('MAXIMUM',step(hz,560,900),n.math('SUBTRACT',1.,step(n.math('ADD',slope,n.math('MULTIPLY',n.math('SUBTRACT',n2,.5),.35)),.52,.70))),veg,rock)
sn=n.math('MULTIPLY',step(n.math('ADD',px.outputs[2],n.math('MULTIPLY',n.math('SUBTRACT',n2,.5),620.)),880,1160),step(n.math('ADD',slope,n.math('MULTIPLY',n.math('SUBTRACT',n4,.5),.3)),.54,.70));c=n.mix(sn,c,(.80,.83,.88))
sh=n.math('SUBTRACT',1.,step(px.outputs[2],-8.2,-4.5));c=n.mix(sh,c,srgb('#a3967c'))
bp=n.n('Bump');bp.inputs['Strength'].default_value=1.;bp.inputs['Distance'].default_value=26.;n.l(n.math('ADD',n2,n.math('MULTIPLY',n4,.35)),bp.inputs['Height'])
d=n.n('BsdfDiffuse');n.l(c,d.inputs[0]);n.l(bp.outputs[0],d.inputs['Normal']);n.l(d.outputs[0],n.out.inputs[0]);m.materials.append(n.m)
# conifers and a few broadleaf crowns
def conifer(seed):
    r=np.random.default_rng(seed);V=[];F=[];C=[]
    L=9
    for k in range(L):
        t=k/L;z0=.10+.9*t;R=.17*(1-t)**.85+.012;h=.19*(1-.45*t);b=len(V);N_=11
        for q in range(N_):
            a=q*2*math.pi/N_+k*.7;rr=R*(1.18 if q%2 else .66)*r.uniform(.8,1.2);V.append((math.cos(a)*rr,math.sin(a)*rr,z0-.035*(1 if q%2 else 0)+r.uniform(-.01,.01)));C.append((.55+.45*(q%2),)*3)
        V.append((0,0,min(1.,z0+h)));C.append((.8,)*3)
        F+= [(b+q,b+(q+1)%N_,b+N_) for q in range(N_)]
    b=len(V);V+=[(.014,0,0),(-.007,.012,0),(-.007,-.012,0),(0,0,.4)];C+=[(.4,.33,.27)]*4;F+=[(b,b+1,b+3),(b+1,b+2,b+3),(b+2,b,b+3)];return V,F,C
def crown(seed):
    r=np.random.default_rng(seed);V=[];F=[];C=[]
    for k in range(46):
        a=k*2.399;t=(k+.5)/46;z=1-1.55*t;rr0=math.sqrt(max(0,1-z*z));q=np.array([math.cos(a)*rr0*.36,math.sin(a)*rr0*.36,.55+.40*z])*r.uniform(.88,1.06);b=len(V);R=r.uniform(.085,.14)
        for i in range(4):
            for j in range(6):
                th=(i+.15)/3.3*math.pi;ph=j/6*6.283+k;rr=R*r.uniform(.7,1.25);V.append(tuple(q+rr*np.array([math.sin(th)*math.cos(ph),math.sin(th)*math.sin(ph),math.cos(th)*.85])));C.append(((.62+.38*math.cos(th))*(.7+.3*(z+.6)/1.6),)*3)
        F+=[(b+i*6+j,b+(i+1)*6+j,b+(i+1)*6+(j+1)%6,b+i*6+(j+1)%6) for i in range(3) for j in range(6)]
    b=len(V);V+=[(.02,0,0),(-.01,.017,0),(-.01,-.017,0),(0,0,.5)];C+=[(.4,.33,.27)]*4;F+=[(b,b+1,b+3),(b+1,b+2,b+3),(b+2,b,b+3)]
    return V,F,C
tc=bpy.data.collections.new('trees')
nt=NT('fol');oi=nt.n('ObjectInfo');cc=nt.ramp(oi.outputs['Random'],[(0,srgb('#2e3c25')),(.45,srgb('#3c4b2b')),(.8,srgb('#4d5a30')),(1,srgb('#646338'))]);at=nt.n('Attribute',attribute_name='Col');cc=nt.mix(1.,cc,at.outputs[0],'MULTIPLY');dd=nt.n('BsdfDiffuse');nt.l(cc,dd.inputs[0]);nt.l(dd.outputs[0],nt.out.inputs[0])
for k in range(5):v,f,cl=conifer(k);meshobj(f'a{k}',v,f,cols=cl,mat=nt.m,coll=tc)
v,f,cl=crown(1);meshobj('b0',v,f,cols=cl,mat=nt.m,coll=tc)
@njit(parallel=True)
def scatter(n,u):
    o=np.zeros((n,5),np.float32)
    for i in prange(n):
        a=u[i,0]*2*np.pi;r=335*(5200/335)**(u[i,1]**.85);x=np.sin(a)*r;y=np.cos(a)*r;h=height(x,y);e=6.;sl=np.hypot(height(x+e,y)-h,height(x,y+e)-h)/e
        n1=fbm(x/260,y/260,4)
        ok=h>-6.5 and sl<1.0 and h<620+500*(n1-.5) and (n1>.44 or u[i,2]<.12)
        sc=(15+15*u[i,3])*(1+.45*ss(1500,4500,r))*(1-.5*ss(350,800,h));o[i]=(x,y,h-r*r/(2*6.371e6)-.4,sc if ok else 0.,u[i,4]*6.283)
    return o
T=scatter(TR,rng.random((TR,5)));T=T[T[:,3]>0];print('trees',len(T))
pm=bpy.data.meshes.new('pts');pm.vertices.add(len(T));pm.vertices.foreach_set('co',T[:,:3].ravel());
for nm,ix in (('sc',3),('ro',4)):
    at=pm.attributes.new(nm,'FLOAT','POINT');at.data.foreach_set('value',T[:,ix].copy())
po=bpy.data.objects.new('pts',pm);s.collection.objects.link(po)
g=bpy.data.node_groups.new('gn','GeometryNodeTree');g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry');N=g.nodes;gi=N.new('NodeGroupInput');go=N.new('NodeGroupOutput');mp=N.new('GeometryNodeMeshToPoints');ip=N.new('GeometryNodeInstanceOnPoints');ci=N.new('GeometryNodeCollectionInfo');ci.inputs[0].default_value=tc;ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True;ip.inputs['Pick Instance'].default_value=True
A=N.new('GeometryNodeInputNamedAttribute');A.data_type='FLOAT';A.inputs[0].default_value='sc';B=N.new('GeometryNodeInputNamedAttribute');B.data_type='FLOAT';B.inputs[0].default_value='ro';cx=N.new('ShaderNodeCombineXYZ');ro=N.new('FunctionNodeEulerToRotation');L=g.links.new;L(gi.outputs[0],mp.inputs[0]);L(mp.outputs[0],ip.inputs['Points']);L(ci.outputs[0],ip.inputs['Instance']);L(B.outputs[0],cx.inputs[2]);L(cx.outputs[0],ro.inputs[0]);L(ro.outputs[0],ip.inputs['Rotation']);L(A.outputs[0],ip.inputs['Scale']);L(ip.outputs[0],go.inputs[0]);mo=po.modifiers.new('g','NODES');mo.node_group=g
# panoramic camera
c=bpy.data.cameras.new('pc');c.type='PANO';
try:c.panorama_type='EQUIRECTANGULAR';q=c
except Exception:c.cycles.panorama_type='EQUIRECTANGULAR';q=c.cycles
for k_,v_ in (('latitude_min',math.radians(LAT0)),('latitude_max',math.radians(LAT1)),('longitude_min',-math.pi),('longitude_max',math.pi)):setattr(q,k_,v_)
c.clip_start=1;c.clip_end=60000;co=bpy.data.objects.new('pc',c);co.rotation_euler=(math.pi/2,0,0);co.location=(0,60,1.5);s.collection.objects.link(co)
H=int(round(W*(LAT1-LAT0)/360));print('size',W,H)
S=Vector((.50,-.62,.60)).normalized();sun=sunlamp(S.to_track_quat('Z','Y').to_euler(),math.pi,1.,(1,1,1))
s.cycles.max_bounces=3
world((1,1,1),0.);render(OUT+f'pano_sun_{W}.png',W,H,co)
sun.hide_render=True;world((1,1,1),1.);render(OUT+f'pano_sky_{W}.png',W,H,co)
# distance
n=NT('dist');cd=n.n('CameraData');v=n.math('DIVIDE',n.math('LOGARITHM',n.math('DIVIDE',cd.outputs['View Distance'],300.),2.),6.);e=n.n('Emission');cb=n.n('CombineXYZ');n.val(cb.inputs[0],v);n.val(cb.inputs[1],v);n.val(cb.inputs[2],v);n.l(cb.outputs[0],e.inputs[0]);n.l(e.outputs[0],n.out.inputs[0])
m.materials[0]=n.m
for ob in tc.objects:ob.data.materials[0]=n.m
s.cycles.samples=16;s.cycles.use_denoising=False;render(OUT+f'pano_dist_{W}.png',W,H,co,view='Raw')
