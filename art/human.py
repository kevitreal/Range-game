import sys;sys.path.insert(0,'/home/user/art')
from bl import *
import mh,bmesh,pickle
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
BONES=['hips','spine1','spine2','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','thighL','shinL','footL','thighR','shinR','footR','club','bucket']
def bonemap(n):
    s=n[-1] if n.endswith(('.L','.R')) else '';b=n.split('.')[0]
    if n in('root',) or b in('pelvis',):return 'hips'
    if n in('spine05','spine04'):return 'spine1'
    if n=='spine03':return 'spine2'
    if n in('spine02','spine01') or b=='breast':return 'chest'
    if n.startswith('neck'):return 'neck'
    if b in('clavicle','shoulder01'):return 'clav'+s
    if b.startswith('upperarm'):return 'arm'+s
    if b.startswith('lowerarm'):return 'fore'+s
    if b=='wrist' or b.startswith(('metacarpal','finger')):return 'hand'+s
    if b.startswith('upperleg'):return 'thigh'+s
    if b.startswith('lowerleg'):return 'shin'+s
    if b=='foot' or b.startswith('toe'):return 'foot'+s
    return 'head'
W=np.zeros((len(mh.BV),len(BONES)),np.float32)
FW={}
for n,l in mh.WT.items():
    a=np.array(l);ix=a[:,0].astype(int);np.add.at(W[:,BONES.index(bonemap(n))],ix,a[:,1])
    if n.startswith(('finger',)):w=np.zeros(len(mh.BV),np.float32);w[ix]=a[:,1];FW[n]=w
W/=np.maximum(W.sum(1,keepdims=True),1e-6)
def rot(ax,a):ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
def curl(P,J,sd,grip):
    """close the fingers: returns new vertex positions"""
    g=lambda n:mh.conv(J[mh.SK['bones'][n]['head']]);t=lambda n:mh.conv(J[mh.SK['bones'][n]['tail']]);wr=g(f'wrist.{sd}');i=g(f'finger2-1.{sd}');p=g(f'finger5-1.{sd}');m=g(f'finger3-1.{sd}')
    pn=np.cross(i-wr,p-wr)*(1 if sd=='L' else -1);pn/=np.linalg.norm(pn) # out of the back of the hand or palm; fixed below
    th=g(f'finger1-2.{sd}');
    if np.dot(th-m,pn)<0:pn=-pn   # thumb sits on the palm side
    P=P.copy()
    for f in range(1,6):
        T=[np.eye(4)]*3;M=np.eye(4)
        for k in range(1,4):
            n=f'finger{f}-{k}.{sd}';h=(M@np.r_[g(n),1])[:3];d=t(n)-g(n);d/=np.linalg.norm(d)
            if f==1:ax=np.cross(d,(i+p)/2-g(n)+pn*.05);an=[.15,.45,.55][k-1]*grip
            else:ax=np.cross(d,pn);an=[1.0,1.25,.75][k-1]*grip*(1 if f<5 else 1.05)
            ax=M[:3,:3]@ax;R=rot(ax,an);Q=np.eye(4);Q[:3,:3]=R;Q[:3,3]=h-R@h;M=Q@M;w=FW[n][:,None];T[k-1]=M
        acc=np.zeros_like(P);tot=np.zeros((len(P),1));P0=np.c_[P,np.ones(len(P))]
        for k in range(1,4):w=FW[f'finger{f}-{k}.{sd}'][:,None];acc+=w*(P0@T[k-1].T)[:,:3];tot+=w
        P=P*(1-np.clip(tot,0,1))+acc
    return P,pn
def smoothmesh(bm,it,f=.5,keepb=True):
    vs=[v for v in bm.verts if not(keepb and v.is_boundary)]
    for _ in range(it):bmesh.ops.smooth_vert(bm,verts=vs,factor=f,use_axis_x=True,use_axis_y=True,use_axis_z=True)
class Human:
    def __init__(s,**kw):
        V=mh.shape(**kw);s.J=mh.joints(V);P=mh.conv(V);s.PN={}
        for sd in 'LR':P,s.PN[sd]=curl(P,s.J,sd,1.)
        body=np.zeros(len(P),bool)
        for f,g in zip(mh.BF,mh.BG):
            if g=='body':body[f]=True
        s.dz=-P[body][:,2].min();P[:,2]+=s.dz;s.P=P;s.body=body;s.j=lambda n,e='head':mh.conv(s.J[mh.SK['bones'][n][e]])+np.array([0,0,s.dz]);s.H=P[body][:,2].max()
        s.BF=[f for f,g in zip(mh.BF,mh.BG) if g=='body'];s.eF=[f for f,g in zip(mh.BF,mh.BG) if g in('helper-l-eye','helper-r-eye')]
    def bm(s,faces,extra=None):
        bm=bmesh.new();dl=bm.verts.layers.deform.verify();mp={}
        for f in faces:
            for i in f:
                if i not in mp:
                    v=bm.verts.new(s.P[i]);mp[i]=v
                    for k in np.nonzero(W[i]>.004)[0]:v[dl][int(k)]=float(W[i,k])
        for f in faces:
            try:bm.faces.new([mp[i] for i in f])
            except ValueError:pass
        bm.normal_update();return bm
def cut(bm,co,no,sel=None):
    ge=[g for g in list(bm.verts)+list(bm.edges)+list(bm.faces) if sel is None or sel(g)]
    bmesh.ops.bisect_plane(bm,geom=ge,dist=1e-5,plane_co=co,plane_no=no,clear_outer=False,clear_inner=False)
def center(g):
    if isinstance(g,bmesh.types.BMVert):return g.co
    if isinstance(g,bmesh.types.BMEdge):return (g.verts[0].co+g.verts[1].co)/2
    return g.calc_center_median()
def toobj(bm,name):
    m=bpy.data.meshes.new(name);bm.to_mesh(m);o=bpy.data.objects.new(name,m);bpy.context.scene.collection.objects.link(o)
    for b in BONES:o.vertex_groups.new(name=b)
    m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool));return o
def cloth(o,coll,frames=30,shrink=-.05,pin=None,mass=.25,bend=.6,grav=1.):
    vg=o.vertex_groups.new(name='pin')
    for i,w in pin:vg.add([i],w,'REPLACE')
    m=o.modifiers.new('cloth','CLOTH');c=m.settings;c.quality=7;c.mass=mass;c.vertex_group_mass='pin';c.shrink_min=shrink;c.tension_stiffness=18;c.compression_stiffness=18;c.shear_stiffness=8;c.bending_stiffness=bend;c.air_damping=2;c.tension_damping=8;c.effector_weights.gravity=grav
    m.collision_settings.distance_min=.004;m.collision_settings.collision_quality=3;m.collision_settings.use_self_collision=False;m.point_cache.frame_end=frames
    for f in range(1,frames+1):bpy.context.scene.frame_set(f)
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg);me=e.data;co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);o.modifiers.remove(m);o.vertex_groups.remove(o.vertex_groups['pin']);ok=np.isfinite(co).all();print('cloth',o.name,len(co)//3,'ok',ok);o.data.vertices.foreach_set('co',co);o.data.update();bpy.context.scene.frame_set(1)
def outward(bm,bvh,d):
    bm.normal_update()
    for v in bm.verts:
        q,n,i,ds=bvh.find_nearest(v.co)
        if q is None:continue
        s_=(v.co-q).dot(n)
        if s_<d:v.co+=n*(d-s_)
def build(h,shorts=False,sleeve=.58,fem=False,hem=None,tuck=False,hat=True,style='short'):
    allb=h.bm(h.BF);bvh=BVHTree.FromBMesh(allb);body=toobj(allb,'body');cm=body.modifiers.new('c','COLLISION');body.collision.thickness_outer=.004;body.collision.cloth_friction=8
    shL,elL,wrL=h.j('upperarm01.L'),h.j('lowerarm01.L'),h.j('wrist.L');hipz=h.j('upperleg01.L')[2];neck=h.j('neck01');knee=h.j('lowerleg01.L');ank=h.j('foot.L');S={}
    arm=lambda c:(np.dot(np.array([abs(c[0]),c[1],c[2]])-shL,elL-shL)/np.dot(elL-shL,elL-shL)) if abs(c[0])>shL[0]*.9 else -1
    ai=[BONES.index(b) for b in('armL','foreL','handL','armR','foreR','handR')]
    armw=W[:,ai].sum(1);neckw=W[:,[4,5]].sum(1);legw=W[:,14:20].sum(1)
    # ---- trousers
    wz=hipz+.10;F=[f for f in h.BF if all(h.P[i][2]<wz+.1 for i in f) and max(armw[f])<.5 and h.P[f][:,2].min()>ank[2]-.08]
    b=h.bm(F);cut(b,(0,0,wz),(0,0,1));lz=ank[2]+.005 if not shorts else knee[2]+.05;cut(b,(0,0,lz),(0,0,-1))
    bmesh.ops.delete(b,geom=[f for f in b.faces if not lz<f.calc_center_median()[2]<wz],context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS')
    bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=1,use_grid_fill=True);smoothmesh(b,14,.5);outward(b,bvh,.009)
    hipj=h.j('upperleg01.L')
    for v in b.verts:
        if v.co.z<hipz-.09:
            t=(hipj[2]-v.co.z)/(hipj[2]-ank[2]);sg=1 if v.co.x>0 else -1
            c=hipj+(knee-hipj)*min(1,(hipj[2]-v.co.z)/(hipj[2]-knee[2])) if v.co.z>knee[2] else knee+(ank-knee)*(knee[2]-v.co.z)/(knee[2]-ank[2])
            d=Vector((v.co.x-sg*c[0],v.co.y-c[1],0));r=d.length;R=(.098-.022*t if not fem else .088-.026*t)*(1.12 if shorts else 1.);r2=max(r+.006,R);k=min(1,(hipz-.09-v.co.z)/.12);d=d*(1+(r2/r-1)*k);v.co.x=sg*c[0]+d.x;v.co.y=c[1]+d.y
    smoothmesh(b,4,.4);outward(b,bvh,.007);pants=toobj(b,'pants');cloth(pants,body,24,-.035,[(v.index,1.) for v in pants.data.vertices if v.co.z>wz-.035],mass=.3,bend=1.2);pb=bmesh.new();pb.from_mesh(pants.data);bv2=BVHTree.FromBMesh(pb);pants.modifiers.new('c','COLLISION');pants.collision.thickness_outer=.004;pants.collision.cloth_friction=8
    # ---- polo
    hz=hipz-.035 if not tuck else hipz+.065
    F=[f for f in h.BF if min(neckw[f])<.62 and all(h.P[i][2]>hz-.12 for i in f) and max(W[f][:,[8,9,12,13]].sum(1))<.6 and not(max(legw[f])>.97 and h.P[f][:,2].max()<hz-.06)]
    b=h.bm(F);el=(elL-shL)/np.linalg.norm(elL-shL)
    for sx in(1,-1):
        co=shL+(elL-shL)*sleeve;co=co*np.array([sx,1,1]);no=el*np.array([sx,1,1]);cut(b,co,no,lambda g:arm(center(g))>.2 and center(g)[0]*sx>0)
    cut(b,(0,0,hz),(0,0,-1),lambda g:arm(center(g))<.2 or center(g)[2]<hz+.1)
    nn=Vector((0,-.42,1)).normalized();nc=Vector((0,neck[1]-.045,neck[2]-.012));cut(b,nc,nn,lambda g:abs(center(g)[0])<.12)
    kill=[f for f in b.faces if arm(f.calc_center_median())>sleeve or (f.calc_center_median()[2]<hz and arm(f.calc_center_median())<.2) or (abs(f.calc_center_median()[0])<.12 and (f.calc_center_median()-nc).dot(nn)>0)]
    bmesh.ops.delete(b,geom=kill,context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS')
    bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=1,use_grid_fill=True,smooth=0);smoothmesh(b,16,.5);outward(b,bvh,.011)
    # hang away from the waist
    for v in b.verts:
        t=max(0,min(1,(neck[2]-.22-v.co.z)/(neck[2]-.22-hz)))
        if arm(v.co)<.15:
            if not tuck:v.co.x*=1+.05*t;v.co.y=(v.co.y-.0)*(1+.07*t)
            elif v.co.z<wz+.09:u_=max(0,min(1,(v.co.z-wz)/.05));v.co.x*=1+.04*u_*max(0,1-(v.co.z-wz-.05)/.05 if v.co.z>wz+.05 else 1);v.co.y*=1+.05*u_
        else:
            a=arm(v.co);c=shL+(elL-shL)*max(0,a);c=Vector((c[0]*(1 if v.co.x>0 else -1),c[1],c[2]));v.co=c+(v.co-c)*(1+.16*min(1,max(0,a)*2))
    smoothmesh(b,3,.4)
    if tuck:
        for v in b.verts:
            if v.co.z<wz+.012 and arm(v.co)<.15:
                q,n_,_,_=bvh.find_nearest(v.co);v.co=q+n_*.0045
    for v in b.verts:
        if v.co.z<wz+.02 and not tuck:
            q,n_,_,_=bv2.find_nearest(v.co);n2=Vector((q.x,q.y+.0,0)).normalized();sd=(v.co-q).dot(n2)
            if sd<.009:v.co+=n2*(.009-sd)
    polo=toobj(b,'polo')
    pin=[(v.index,1.) for v in polo.data.vertices if (v.co-nc).dot(nn)>-.03 and abs(v.co.x)<.13]+[(v.index,.35) for v in polo.data.vertices if v.co.z>shL[2]-.01 and abs(v.co.x)<shL[0] and not((v.co-nc).dot(nn)>-.03 and abs(v.co.x)<.13)]
    if tuck:pin+=[(v.index,1.) for v in polo.data.vertices if v.co.z<wz+.014 and abs(v.co.x)<shL[0]*1.1]
    cloth(polo,body,26,-.045 if not tuck else -.07,pin)
    # ---- shoes: lofted golf shoes
    V=[];Fc=[];UVs=[];WV=[]
    for sd,sg in(('L',1),('R',-1)):
        ft=[i for f in h.BF for i in f if W[i,BONES.index('foot'+sd)]>.5 and h.P[i][2]<ank[2]+.02];ft=np.array(sorted(set(ft)));Q=h.P[ft];a_=h.j('foot.'+sd);toe=Q[np.argsort((Q[:,:2]-a_[:2])@np.array([sg*.25,-1.]))[-12:]].mean(0);d=toe[:2]-a_[:2];d/=np.linalg.norm(d);n_=np.array([-d[1],d[0]])*1.;t=(Q[:,:2]-a_[:2])@d;w=(Q[:,:2]-a_[:2])@n_;t0,t1=t.min()-.012,t.max()+.016;L=t1-t0;NS=22;NR=20;base=len(V);out=1 if (n_[0]*sg)>0 else -1
        for i in range(NS):
            u=i/(NS-1);x=t0+L*u
            hw=.042*(1-abs(2*min(u,.18)/.18-1)**2.*0)*1.0;hw=np.interp(u,[0,.03,.09,.22,.42,.62,.75,.87,.95,.985,1],[.004,.021,.031,.035,.034,.044,.0475,.042,.030,.018,.003]);ht=np.interp(u,[0,.03,.1,.24,.36,.5,.66,.8,.92,.98,1],[.055,.078,.090,.094,.088,.074,.058,.048,.040,.030,.014]);cx=np.interp(u,[0,.3,.6,.8,1],[0,.0,.004,.000,-.012])*out+np.interp(u,[0,1],[0,0])
            c_=np.median(w)
            for k in range(NR):
                th=k/NR*2*math.pi;co,si=math.cos(th),math.sin(th);y=hw*np.sign(co)*abs(co)**.75;z=(ht*.5+ht*.5*np.sign(si)*abs(si)**(.62 if si<0 else .85));z=max(0,z);
                if z<.022:y*=1.07
                p=a_[:2]+d*x+n_*(c_*.6+cx+y);V.append((p[0],p[1],z));WV.append(BONES.index('foot'+sd))
        Fc+=[(base+i*NR+k,base+i*NR+(k+1)%NR,base+(i+1)*NR+(k+1)%NR,base+(i+1)*NR+k) for i in range(NS-1) for k in range(NR)];Fc+=[tuple(base+k for k in range(NR))[::-1],tuple(base+(NS-1)*NR+k for k in range(NR))]
    shoes=meshobj('shoes',V,Fc,smooth=True);bm_=bmesh.new();bm_.from_mesh(shoes.data);bmesh.ops.recalc_face_normals(bm_,faces=bm_.faces);bm_.to_mesh(shoes.data);bm_.free()
    for b_ in BONES:shoes.vertex_groups.new(name=b_)
    for i,k in enumerate(WV):shoes.vertex_groups[k].add([i],1.,'REPLACE')
    # ---- collar: stands up from the neckline, then folds over
    bm_=bmesh.new();bm_.from_mesh(polo.data);bm_.verts.ensure_lookup_table();ring=[v.co.copy() for v in bm_.verts if v.is_boundary and abs(v.co.x)<.14 and (v.co-nc).dot(nn)>-.03];bm_.free();rc=sum(ring,Vector())/len(ring);ux=Vector((1,0,0));uy=nn.cross(ux);ang=sorted([(math.atan2((p-rc).dot(uy),(p-rc).dot(ux)),(p-rc).length) for p in ring]);A=np.array([x[0] for x in ang]);Rr=np.array([x[1] for x in ang]);A=np.r_[A-2*np.pi,A,A+2*np.pi];Rr=np.r_[Rr,Rr,Rr];N_=44;V=[];Fc=[]
    fr=math.atan2(Vector((0,-1,0)).dot(uy),0)
    prof=[(-.004,.000),(.009,.003),(.020,.001),(.023,.005),(.019,.010),(.007,.017),(-.008,.023)]
    for i in range(N_):
        g=(i+.5)/N_*(2*math.pi-.10)+.05;th=fr+g;fd=min(g,2*math.pi-g);r=float(np.interp(math.atan2(math.sin(th),math.cos(th)),A,Rr));pt=max(0,1-fd/.55)
        for up,ou in prof:
            dv=ux*math.cos(th)+uy*math.sin(th);f=1.+(.45*pt if up<.0 else 0);p=rc+dv*(r+ou*(1+.15*pt))+nn*(up*(1-.35*pt)-(.030*pt if ou>.02 else 0));V.append(tuple(p))
    M=len(prof);Fc=[(i*M+k,i*M+k+1,(i+1)*M+k+1,(i+1)*M+k) for i in range(N_-1) for k in range(M-1)];collar=meshobj('collar',V,Fc,smooth=True)
    for b_ in BONES:collar.vertex_groups.new(name=b_)
    for i in range(len(V)):collar.vertex_groups['chest'].add([i],.72,'REPLACE');collar.vertex_groups['neck'].add([i],.28,'REPLACE')
    # ---- hair and cap
    hd=h.j('head');top=h.H;eye=h.j('eye.L');F=[f for f in h.BF if W[f][:,5].min()>.6 and h.P[f][:,2].min()>eye[2]-.10];ctr=np.array([0,(h.P[[i for f in F for i in f]][:,1].min()+h.P[[i for f in F for i in f]][:,1].max())/2+.012,eye[2]+.02])
    def headpart(plane_co,plane_no,off,sm,noise=0,name='x',lim=None):
        b=h.bm(F);cut(b,plane_co,plane_no);bmesh.ops.delete(b,geom=[f for f in b.faces if (f.calc_center_median()-Vector(plane_co)).dot(Vector(plane_no))<0 or (lim and lim(f.calc_center_median()))],context='FACES');bmesh.ops.delete(b,geom=[v for v in b.verts if not v.link_faces],context='VERTS');smoothmesh(b,sm,.5);b.normal_update()
        if name=='cap':outward(b,bvh,.0135);smoothmesh(b,4,.5);outward(b,bvh,.012);b.normal_update()
        ed={v:0 for v in b.verts if v.is_boundary};fr_=list(ed)
        for d_ in range(1,6):
            nx=[]
            for v in fr_:
                for e_ in v.link_edges:
                    u=e_.other_vert(v)
                    if u not in ed:ed[u]=d_;nx.append(u)
            fr_=nx
        for v in b.verts:
            o=(v.co-Vector(ctr));n_=(v.normal*.5+o.normalized()*.5).normalized()
            if name=='hair':
                k_=min(1,ed.get(v,9)/5);q_=max(0,o.normalized().z);an_=math.atan2(v.co.x+.02,-(v.co.y-ctr[1]-.03));rd=math.hypot(v.co.x,v.co.y-ctr[1]-.03)
                v.co+=n_*(.0012+k_*(off+.012*q_*(0 if hat else 1)+noise*(math.sin(an_*17+rd*40)+.6*math.sin(an_*31-rd*60)+.5*math.sin(rd*190+an_*3))*.6));continue
            v.co+=n_*(off+noise*(math.sin(v.co.x*210+v.co.z*90)+math.sin(v.co.y*170-v.co.z*140)+math.sin(v.co.x*90-v.co.y*260))*.33)
        o=toobj(b,name)
        return o
    pn=Vector((0,.52,1)).normalized() if not fem else Vector((0,.95,1)).normalized();hair=headpart((0,ctr[1]-.078,eye[2]+.052),pn,.007 if not fem else .012,3,.0035,'hair',lambda c:(c.y<ctr[1]-.02 and c.z<eye[2]+.028) or (hat and (c-Vector((0,ctr[1],eye[2]+.052))).dot(Vector((0,.10,1)))>0) or (style=='bald' and c.z>eye[2]+.075+(c.y-ctr[1])*-.25))
    if style=='bob':
        b=bmesh.new();b.from_mesh(hair.data)
        for v in b.verts:
            if v.co.z<eye[2]+.03 and v.co.y>ctr[1]-.035:
                k=(eye[2]+.03-v.co.z)/.10;v.co.z-=.035*k;v.co.x*=1+.10*k;v.co.y+=.012*k
        b.to_mesh(hair.data);b.free()
    tilt=Vector((0,.10,1)).normalized();capo=headpart((0,ctr[1],eye[2]+.040),tilt,.0025,30,0,'cap')
    bm_=bmesh.new();bm_.from_mesh(capo.data);ring=[v.co.copy() for v in bm_.verts if v.is_boundary];bm_.free();rc=sum(ring,Vector())/len(ring);rg_=sorted([(math.atan2(p.x-rc.x,-(p.y-rc.y)),(p-rc).length,p.z) for p in ring]);A=np.array([x[0] for x in rg_]);R_=np.array([x[1] for x in rg_]);Z_=np.array([x[2] for x in rg_]);V=[];Fc=[];N_=17;M=7
    for i in range(N_):
        th=-1.12+2.24*i/(N_-1);r=float(np.interp(th,A,R_));z=float(np.interp(th,A,Z_));ln=.074*math.cos(th*.9)**.55*(1 if abs(th)<1.1 else .3)
        for k in range(M):
            u=k/(M-1);x=math.sin(th)*r+math.sin(th*.55)*ln*u;y=-math.cos(th)*r-math.cos(th*.55)*ln*u;V.append((rc.x+x,rc.y+y,z+.004-.010*u-.018*u*u*.6-(abs(x)/.09)**2*.016*(0.35+.65*u)))
    Fc=[(i*M+k,(i+1)*M+k,(i+1)*M+k+1,i*M+k+1) for i in range(N_-1) for k in range(M-1)];brim=meshobj('brim',V,Fc,smooth=True);sm_=brim.modifiers.new('s','SOLIDIFY');sm_.thickness=.004
    tail=None
    if style=='tail':
        V=[];st=Vector((0,ctr[1]+.105,eye[2]+.055));pts=[st+Vector((0,.012+.055*math.sin(t*2.2),-.235*t**1.15)) for t in np.linspace(0,1,12)];rad=[.014,.022,.027,.030,.031,.030,.028,.026,.022,.017,.011,.003];NR=10
        for i,(p,r) in enumerate(zip(pts,rad)):
            for k in range(NR):a=k/NR*6.283;q=r*(1+.13*math.sin(a*3+i*.5));V.append((p.x+math.cos(a)*q*1.1,p.y+math.sin(a)*q*.8,p.z))
        tail=meshobj('tail',V,[(i*NR+k,i*NR+(k+1)%NR,(i+1)*NR+(k+1)%NR,(i+1)*NR+k) for i in range(11) for k in range(NR)],smooth=True)
    for o in (brim,tail,capo,hair):
        if not o:continue
        if o in(brim,tail):
            for b_ in BONES:o.vertex_groups.new(name=b_)
        o.vertex_groups['head'].add(range(len(o.data.vertices)),1.,'REPLACE')
        for g in o.vertex_groups:
            if g.name!='head':g.remove(range(len(o.data.vertices)))
    # ---- skin that still shows
    def show(f):
        c=h.P[f].mean(0);a=arm(c)
        if c[2]<ank[2]+.02 and armw[f].max()<.5:return False
        if armw[f].max()>.5:return a>sleeve-.07
        if neckw[f].max()>.35:return True
        if shorts and c[2]<knee[2]+.075:return True
        return (Vector(c)-nc).dot(nn)>-.02 and abs(c[0])<.12
    skin=toobj(h.bm([f for f in h.BF if show(f)]),'skin');eyes=toobj(h.bm(h.eF),'eyes')
    if not hat:
        for o in(capo,brim):bpy.data.objects.remove(o)
        capo=brim=None
    D=dict(body=body,polo=polo,collar=collar,pants=pants,shoes=shoes,skin=skin,eyes=eyes,hair=hair,cap=capo,brim=brim)
    if tail:D['tail']=tail
    D={k:v for k,v in D.items() if v}
    return D,dict(nc=nc,nn=nn,hz=hz,wz=wz,eye=eye,ctr=ctr,ank=ank,shL=shL,elL=elL,sleeve=sleeve)
VAR=dict(m1=dict(shape=dict(sex='male',age='young',race='african'),b=dict(shorts=False,tuck=True,hat=True)),
 m2=dict(shape=dict(sex='male',age='old',weight='max',race='caucasian'),b=dict(shorts=True,tuck=True,hat=True)),
 m3=dict(shape=dict(sex='male',age='young',muscle='average',race='asian'),b=dict(shorts=True,tuck=True,hat=True)),
 f1=dict(shape=dict(sex='female',age='young',race='caucasian'),b=dict(shorts=True,tuck=True,fem=True,hat=True,style='tail')),
 f2=dict(shape=dict(sex='female',age='old',race='asian'),b=dict(shorts=False,tuck=True,fem=True,hat=True,style='tail')))
if __name__=='__main__':
    k=sys.argv[1];s=reset(spp=10);world((.8,.9,1),.7);sunlamp((math.radians(45),0,math.radians(-35)),3.5)
    h=Human(**VAR[k]['shape']);O,I=build(h,**VAR[k]['b'])
    cols=dict(polo='#c8d4e4',collar='#c8d4e4',pants='#a99878',shoes='#e8e8e6',skin='#c98f6d',eyes='#ffffff',hair='#3a261a',tail='#3a261a',cap='#24324a',brim='#24324a')
    for q,c in cols.items():
        if q in O:n=NT(q);d=n.n('BsdfDiffuse');d.inputs[0].default_value=(*srgb(c),1);n.l(d.outputs[0],n.out.inputs[0]);O[q].data.materials.append(n.m)
    O['body'].hide_render=True
    for i,(p,q,l) in enumerate([((1.6,-4.2,1.5),(0,0,.88),70),((-2.6,3.6,1.6),(0,0,.88),70),((.5,-1.1,1.62),(0,0,1.5),45)]):cam=persp('c',p,q,l);render(f'/tmp/h{k}{i}.png',260,440,cam,alpha=False)
