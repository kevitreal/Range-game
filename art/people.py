import sys;sys.path.insert(0,'/home/user/art')
from human import *
import json,time
K=sys.argv[1];S=int(sys.argv[2]);t0=time.time();s=reset(spp=8);h=Human(**VAR[K]['shape']);O,I=build(h,**VAR[K]['b']);fem=VAR[K]['shape']['sex']=='female';old=VAR[K]['shape']['age']=='old'
print('built',time.time()-t0)
eyeL=Vector(h.j('eye.L'));B=mh.SK['bones'];mouth=np.mean([h.j(n) for n in B if n.startswith('oris')],0);mouth[0]=0;skin=O['skin'];SV=np.array([v.co for v in skin.data.vertices]);c=SV[np.abs(SV[:,0])<.02];nz=c[(c[:,2]<eyeL.z)&(c[:,2]>mouth[2])];nose=nz[nz[:,1].argmin()];lip=c[(np.abs(c[:,2]-mouth[2])<.006)];mouth[1]=lip[:,1].min();ear=SV[(np.abs(SV[:,2]-eyeL.z)<.03)];ear=ear[ear[:,0].argmax()];print('eye',eyeL,'mouth',mouth,'nose',nose)
# ---------- materials
class M(NT):
    def __init__(s,n):super().__init__(n);s.P=s.n('NewGeometry').outputs['Position']
    def end(s,c,bump=None,d=.002):
        b=s.n('BsdfDiffuse');s.val(b.inputs[0],c)
        if bump is not None:q=s.n('Bump');q.inputs['Distance'].default_value=d;q.inputs['Strength'].default_value=1.;s.l(bump,q.inputs['Height']);s.l(q.outputs[0],b.inputs['Normal'])
        s.l(b.outputs[0],s.out.inputs[0]);return s.m
    def ell(s,c,r,a=.6,b=1.,rot=0):
        q=s.n('VectorMath',operation='SUBTRACT');s.l(s.P,q.inputs[0]);q.inputs[1].default_value=c;v=q.outputs[0]
        if rot:e=s.n('VectorRotate',rotation_type='Y_AXIS');s.l(v,e.inputs['Vector']);e.inputs['Angle'].default_value=rot;v=e.outputs[0]
        q=s.n('VectorMath',operation='DIVIDE');s.l(v,q.inputs[0]);q.inputs[1].default_value=r;l=s.n('VectorMath',operation='LENGTH');s.l(q.outputs[0],l.inputs[0]);return s.step(l.outputs['Value'],b,a)
    def step(s,v,a,b):
        inv=a>b
        if inv:a,b=b,a
        q=s.n('MapRange',interpolation_type='SMOOTHSTEP');s.val(q.inputs[0],v);q.inputs[1].default_value=a;q.inputs[2].default_value=b
        if inv:q.inputs[3].default_value=1.;q.inputs[4].default_value=0.
        return q.outputs[0]
    def xyz(s):x=s.n('SeparateXYZ');s.l(s.P,x.inputs[0]);return x.outputs
    def scale(s,v):q=s.n('VectorMath',operation='MULTIPLY');s.l(s.P,q.inputs[0]);q.inputs[1].default_value=v;return q.outputs[0]
    def mul(s,*a):
        o=a[0]
        for b in a[1:]:o=s.math('MULTIPLY',o,b)
        return o
    def max(s,*a):
        o=a[0]
        for b in a[1:]:o=s.math('MAXIMUM',o,b)
        return o
m=M('skin');n1=m.noise(m.P,38,5,.6);n2=m.noise(m.P,260,3,.6);n3=m.noise(m.P,900,2);c=m.mix(n1,srgb('#c98f70'),srgb('#dba98a'));c=m.mix(m.math('MULTIPLY',m.step(n2,.55,.72),.22 if not old else .4),c,srgb('#a8694c'))
e=eyeL;red=m.max(*[m.ell((sx*(e.x+.017),e.y-.004,e.z-.045),(.026,.05,.022),0,1.) for sx in(1,-1)],m.ell(tuple(nose),(.016,.03,.014),0,1.),*[m.ell((sx*ear[0],ear[1],ear[2]-.01),(.018,.03,.035),.3,1.) for sx in(1,-1)]);c=m.mix(m.math('MULTIPLY',red,.38),c,srgb('#c4694f'))
kn=m.max(*[m.ell(tuple(h.j('finger3-1.L')*np.array([sx,1,1])),(.055,)*3,.3,1.) for sx in(1,-1)]);c=m.mix(m.math('MULTIPLY',kn,.25),c,srgb('#bd6d55'))
if not fem:  # beard shadow
    bd=m.mul(m.ell((0,mouth[1]+.045,mouth[2]-.018),(.066,.075,.052),.75,1.),m.math('SUBTRACT',1.,m.ell((0,mouth[1],mouth[2]-.001),(.026,.03,.010),.7,1.1)));c=m.mix(m.mul(bd,m.math('MULTIPLY_ADD',n3,.5,.2),.75 if old else .6),c,srgb('#6b4a3c') if not old else srgb('#8d7d74'))
lp=m.max(m.ell((0,mouth[1]+.004,mouth[2]+.004),(.0235,.02,.0062),.72,1.02),m.ell((0,mouth[1]+.004,mouth[2]-.0055),(.0205,.02,.0078),.72,1.02));c=m.mix(m.math('MULTIPLY',lp,.75),c,srgb('#b4604f' if fem else '#ad6a57'));c=m.mix(m.math('MULTIPLY',m.ell((0,mouth[1]+.004,mouth[2]),(.024,.03,.0014),.3,1.),.8),c,srgb('#5a2a22'))
bn=m.noise(m.scale((1200.,300.,420.)),1.,2)
br=m.max(*[m.ell((sx*(e.x+.001),e.y-.013,e.z+(.0205 if not fem else .0215)),(.0215,.05,.0042 if not fem else .0030),.45,1.1,rot=sx*.10) for sx in(1,-1)]);c=m.mix(m.mul(br,m.step(bn,.30,.55),.88),c,srgb('#2c1d14') if not old else srgb('#8a8078'))
so=m.max(*[m.ell((sx*(e.x-.002),e.y-.01,e.z+.003),(.024,.04,.017),.2,1.) for sx in(1,-1)]);c=m.mix(m.math('MULTIPLY',so,.38),c,srgb('#8a5140'))
if fem:c=m.mix(m.mul(m.max(*[m.ell((sx*e.x,e.y-.012,e.z+.0055),(.0175,.03,.0032),.4,1.) for sx in(1,-1)]),.8),c,srgb('#2a1812'))
hb=BVHTree.FromObject(O['hair'],bpy.context.evaluated_depsgraph_get());at_=skin.data.color_attributes.new('hl','FLOAT_COLOR','POINT')
for i_,v_ in enumerate(skin.data.vertices):
    r_=hb.find_nearest(v_.co);d_=r_[3] if r_[3] is not None else 1.;w_=max(0,1-d_/.012) if v_.co.z>mouth[2] else 0;at_.data[i_].color=(w_,w_,w_,1)
hl=m.n('Attribute',attribute_name='hl');c=m.mix(m.mul(m.step(m.math('ADD',hl.outputs['Fac'],m.math('MULTIPLY',m.math('SUBTRACT',n3,.5),.9)),.35,.75),.8),c,srgb('#3a2a20') if not old else srgb('#8b8078'))
skin.data.materials.append(m.end(c,n2,.0006))
m=M('eyes');x=m.xyz();r=m.n('VectorMath',operation='LENGTH');q=m.n('CombineXYZ');m.l(m.math('SUBTRACT',m.math('ABSOLUTE',x[0]),e.x),q.inputs[0]);m.l(m.math('SUBTRACT',x[2],e.z),q.inputs[2]);m.l(q.outputs[0],r.inputs[0]);r=r.outputs['Value'];c=m.mix(m.step(r,.0062,.0056),srgb('#d9d2ca'),srgb('#4a3322'));c=m.mix(m.math('MULTIPLY',m.step(r,.0036,.0028),1.),c,srgb('#0a0807'));c=m.mix(m.math('MULTIPLY',m.math('MULTIPLY',m.step(r,.0052,.0058),m.step(r,.0066,.0060)),.7),c,srgb('#1a120d'));c=m.mix(m.math('MULTIPLY',m.step(m.math('SUBTRACT',x[2],e.z),.0015,.0065),.65),c,srgb('#30201a'));O['eyes'].data.materials.append(m.end(c))
def fabric(nm,seams=()):
    m=M(nm);w=m.noise(m.scale((420.,420.,420.)),1.,3,.7);b=m.noise(m.P,9,4);c=m.mix(w,(.50,.50,.50),(.68,.68,.68));c=m.mix(m.math('MULTIPLY',b,.25),c,(.50,.50,.50));return m,w,c
m,w,c=fabric('polo');x=m.xyz();fr=m.math('LESS_THAN',x[1],0.);nz_=I['nc'][2]
pk=m.mul(m.step(m.math('ABSOLUTE',m.math('SUBTRACT',m.math('ABSOLUTE',x[0]),.016)),.0016,.0006),fr,m.math('GREATER_THAN',x[2],nz_-.155));c=m.mix(m.math('MULTIPLY',pk,.55),c,(.2,.2,.2))
bt=m.max(*[m.ell((0,I['nc'][1]-.02-.0*k,nz_-.035-.045*k),(.0055,.2,.0055),.8,1.) for k in range(3)]);c=m.mix(m.mul(bt,fr),c,(.85,.85,.82));lg=m.mul(m.ell((.075,-.1,nz_-.15),(.014,.2,.008),.8,1.),fr);c=m.mix(m.math('MULTIPLY',lg,.8),c,(.08,.10,.12))
sl=I['shL']+(I['elL']-I['shL'])*(I['sleeve']-.085);ax=(I['elL']-I['shL']);ax/=np.linalg.norm(ax);ab=m.n('CombineXYZ');m.l(m.math('ABSOLUTE',x[0]),ab.inputs[0]);m.l(x[1],ab.inputs[1]);m.l(x[2],ab.inputs[2]);dt=m.n('VectorMath',operation='DOT_PRODUCT');m.l(ab.outputs[0],dt.inputs[0]);dt.inputs[1].default_value=ax;sq=m.step(m.math('ABSOLUTE',m.math('SUBTRACT',dt.outputs['Value'],float(sl@ax))),.0022,.0008);c=m.mix(m.mul(sq,m.math('GREATER_THAN',m.math('ABSOLUTE',x[0]),float(I['shL'][0]))),c,(.25,.25,.25))
pm=m.end(c,w,.0005);O['polo'].data.materials.append(pm);m,w,c=fabric('collar');O['collar'].data.materials.append(m.end(m.mix(.3,c,(.75,.75,.75)),w,.0004))
m,w,c=fabric('pants');x=m.xyz();wz=I['wz'];ff=m.step(m.math('ABSOLUTE',m.math('SUBTRACT',m.math('ABSOLUTE',x[0]),.0)),.0016,.0006);c=m.mix(m.mul(ff,m.math('GREATER_THAN',x[2],wz-.17),m.math('LESS_THAN',x[1],0.),.6),c,(.12,.12,.12))
pkx=m.mul(m.step(m.math('ABSOLUTE',m.math('SUBTRACT',m.math('ADD',m.math('MULTIPLY',m.math('ABSOLUTE',x[0]),.9),m.math('MULTIPLY',x[2],.42)),.105*.9+(wz-.035)*.42)),.0022,.0008),m.math('GREATER_THAN',x[2],wz-.18),m.math('LESS_THAN',x[2],wz-.035),m.math('LESS_THAN',x[1],.03));c=m.mix(m.math('MULTIPLY',pkx,.6),c,(.12,.12,.12))
bl_=m.step(x[2],wz-.0375,wz-.0365);c=m.mix(bl_,c,srgb('#2a1c14'));bk=m.ell((0,-.1,wz-.018),(.021,.3,.0145),.93,1.);c=m.mix(m.mul(bk,m.math('LESS_THAN',x[1],0.)),c,(.62,.60,.55));O['pants'].data.materials.append(m.end(c,w,.0006))
m=M('shoes');x=m.xyz();w=m.noise(m.P,300,2);c=m.mix(w,(.62,.62,.61),(.75,.75,.74));c=m.mix(m.step(m.math('SUBTRACT',x[2],m.math('MULTIPLY',w,.004)),.0205,.0195),c,(.80,.80,.79));c=m.mix(m.mul(m.step(m.math('ABSOLUTE',m.math('SUBTRACT',x[2],.0215)),.0022,.0010),.8),c,(.08,.08,.09));wv=m.math('SINE',m.math('MULTIPLY',x[1],620.));c=m.mix(m.mul(m.step(wv,.35,.7),m.step(x[2],.060,.066),m.step(x[2],.093,.087),.55),c,(.25,.25,.27));c=m.mix(m.step(x[2],.004,.002),c,(.12,.12,.12));O['shoes'].data.materials.append(m.end(c))
m=M('hair');x=m.xyz();ct=I['ctr'];dx=m.math('ADD',x[0],.02);dy=m.math('SUBTRACT',x[1],float(ct[1])+.03);an=m.math('ARCTAN2',dx,dy);rd=m.math('SQRT',m.math('ADD',m.math('MULTIPLY',dx,dx),m.math('MULTIPLY',dy,dy)));cv=m.n('CombineXYZ');m.l(m.math('MULTIPLY',an,30.),cv.inputs[0]);m.l(m.math('MULTIPLY',rd,45.),cv.inputs[1]);m.l(m.math('MULTIPLY',x[2],22.),cv.inputs[2]);st=m.noise(cv.outputs[0],1.,5,.75);c=m.mix(m.step(st,.32,.68),(.16,.16,.16),(.62,.62,.62));hm=m.end(c,st,.004);O['hair'].data.materials.append(hm)
if 'tail' in O:O['tail'].data.materials.append(hm)
if 'cap' in O:
    m,w,c=fabric('cap');ct=I['ctr'];x=m.xyz();an=m.math('ARCTAN2',m.math('SUBTRACT',x[0],0.),m.math('SUBTRACT',x[1],float(ct[1])));sm=m.math('ABSOLUTE',m.math('SINE',m.math('MULTIPLY',an,3.)));c=m.mix(m.mul(m.step(sm,.055,.02),.55),c,(.15,.15,.15));em=m.mul(m.ell((0,ct[1]-.09,I['eye'][2]+.082),(.021,.2,.015),.9,1.),m.math('LESS_THAN',x[1],float(ct[1])));ri=m.mul(m.ell((0,ct[1]-.09,I['eye'][2]+.082),(.016,.2,.0105),.9,1.),m.math('LESS_THAN',x[1],float(ct[1])));c=m.mix(em,c,(1.,1.,1.));c=m.mix(m.math('MULTIPLY',ri,.8),c,(.25,.25,.25));cm=m.end(c,w,.0008);O['cap'].data.materials.append(cm);O['brim'].data.materials.append(cm)
# ---------- club: grip end at the origin, shaft runs along -Z, face looks along +X
V=[];F=[];Cc=[]
def tube(pts,n,col):
    b=len(V)
    for i,(z,r,x,y) in enumerate(pts):
        for k in range(n):a=k/n*6.2832;V.append((x+math.cos(a)*r,y+math.sin(a)*r,z));Cc.append(col)
    for i in range(len(pts)-1):
        for k in range(n):F.append((b+i*n+k,b+i*n+(k+1)%n,b+(i+1)*n+(k+1)%n,b+(i+1)*n+k))
CL=1.0
tube([(0,.004,0,0),(0,.0145,0,0),(-.27,.0115,0,0)],7,(.03,.03,.03));tube([(-.27,.0078,0,0),(-CL+.03,.0050,0,0)],6,(.62,.63,.65));tube([(-CL+.075,.0068,0,0),(-CL+.03,.0072,0,0)],6,(.04,.04,.05))
b=len(V)  # hybrid/iron style head, toe along -Y (away from the player)
pr=[(.00,.012,.018),(-.02,.018,.026),(-.05,.024,.034),(-.075,.022,.032),(-.09,.010,.018)]
for (y,d,hh) in pr:
    for (x_,z_) in ((.008,0),(.010,hh),(-d*.6,hh*.9),(-d*1.5,hh*.35),(-d,0)):V.append((x_,y+.006,-CL-.004+z_));Cc.append((.10,.11,.13) if x_<0 else (.5,.5,.52))
for i in range(4):
    for k in range(5):F.append((b+i*5+k,b+i*5+(k+1)%5,b+(i+1)*5+(k+1)%5,b+(i+1)*5+k))
F+=[tuple(b+k for k in range(5)),tuple(b+20+k for k in range(5))[::-1]]
def flat(nm):
    n=NT(nm);a=n.n('Attribute',attribute_name='Col');d=n.n('BsdfDiffuse');n.l(a.outputs[0],d.inputs[0]);n.l(d.outputs[0],n.out.inputs[0]);return n.m
fm=flat('flat')
def fixn(o):
    b=bmesh.new();b.from_mesh(o.data);bmesh.ops.recalc_face_normals(b,faces=b.faces);b.to_mesh(o.data);b.free()
club=meshobj('club',V,F,cols=Cc,mat=fm,smooth=True);fixn(club)
V=[];F=[];Cc=[]   # bucket: origin at the handle
tube([(-.23-.24,.004,0,0),(-.23-.24,.098,0,0),(-.23-.235,.102,0,0),(-.23,.128,0,0),(-.225,.134,0,0),(-.232,.132,0,0),(-.236,.122,0,0),(-.30,.115,0,0),(-.305,.004,0,0)],12,(.55,.56,.56));N0=len(V)
b=len(V)
for i in range(9):
    a=math.pi*i/8;p=(0,math.cos(a)*.128,-.23+math.sin(a)*.23)
    for k in range(4):q=k/4*6.28;V.append((p[0]+math.cos(q)*.004,p[1]+math.sin(q)*.004*math.cos(a),p[2]+math.sin(q)*.004*math.sin(a)));Cc.append((.25,.25,.25))
F+=[(b+i*4+k,b+i*4+(k+1)%4,b+(i+1)*4+(k+1)%4,b+(i+1)*4+k) for i in range(8) for k in range(4)]
for i in range(N0-24,N0):Cc[i]=(.9,.9,.88)
bucket=meshobj('bucket',V,F,cols=Cc,mat=fm,smooth=True);fixn(bucket)
for o,nm in((club,'club'),(bucket,'bucket')):
    for b_ in BONES:o.vertex_groups.new(name=b_)
    o.vertex_groups[nm].add(range(len(o.data.vertices)),1.,'REPLACE');o.location=(3 if nm=='club' else 4,0,1.5)
O['club']=club;O['bucket']=bucket
# ---------- low poly copies
TR=dict(polo=1500,collar=330,pants=1150,shoes=460,skin=2300,eyes=96,hair=420,tail=150,cap=420,brim=130);REG=dict(skin=1,polo=2,collar=2,pants=3,cap=4,brim=4,hair=5,tail=5,shoes=6,eyes=0,club=7,bucket=0)
dg=bpy.context.evaluated_depsgraph_get();LO={};O['body'].hide_render=True;bpy.data.objects.remove(O.pop('body'))
def tris(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
def applymods(o):
    dg=bpy.context.evaluated_depsgraph_get();m=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg);o.modifiers.clear();o.data=m
for k,o in O.items():
    if k in('polo','pants'):o.modifiers.clear()
    if o.modifiers:applymods(o)
    l=o.copy();l.data=o.data.copy();l.name='lo_'+k;s.collection.objects.link(l);LO[k]=l
    if k in TR and tris(l)>TR[k]:
        if k=='skin': # keep the face finer than the arms and legs
            g=l.vertex_groups.new(name='dw')
            for v in l.data.vertices:
                f=v.co.z>mouth[2]-.05 and v.co.y<eyeL.y+.03;g.add([v.index],.05 if f else (.62 if abs(v.co.x)>I['shL'][0] and abs(v.co.x)>.42 else .85),'REPLACE')
        d=l.modifiers.new('d','DECIMATE');d.ratio=TR[k]/tris(l);d.use_collapse_triangulate=True
        if k=='skin':d.vertex_group='dw';d.vertex_group_factor=1.
        applymods(l)
        if k=='skin':l.vertex_groups.remove(l.vertex_groups['dw'])
print({k:tris(o) for k,o in LO.items()})
# ---------- uv
bpy.ops.object.select_all(action='DESELECT')
for o in LO.values():
    o.select_set(True)
    while o.data.uv_layers:o.data.uv_layers.remove(o.data.uv_layers[0])
    o.data.uv_layers.new(name='UVMap')
bpy.context.view_layer.objects.active=LO['skin'];bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(72),island_margin=.002);bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
for k,o in LO.items():
    uv=np.empty(len(o.data.loops)*2,np.float32);o.data.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);f=dict(eyes=2.6,bucket=.35,club=.5,shoes=1.,hair=.8,brim=.9).get(k,1.)
    if k=='skin':
        # whole islands that belong to the head get more pixels
        par=np.arange(len(o.data.loops));P_=o.data.polygons;key={};isl=list(range(len(P_)))
        def fd(a):
            while isl[a]!=a:isl[a]=isl[isl[a]];a=isl[a]
            return a
        for p in P_:
            for li in p.loop_indices:
                q=(o.data.loops[li].vertex_index,round(float(uv[li,0]),5),round(float(uv[li,1]),5))
                if q in key:isl[fd(p.index)]=fd(key[q])
                else:key[q]=p.index
        z={}
        for p in P_:z.setdefault(fd(p.index),[]).append(p.center)
        for p in P_:
            cs=z[fd(p.index)];cz=sum(c_.z for c_ in cs)/len(cs);cy=sum(c_.y for c_ in cs)/len(cs);w=(2.3 if cy<ear[1] else 1.2) if cz>mouth[2]-.07 else .85
            for li in p.loop_indices:uv[li]*=w
    else:uv*=f
    o.data.uv_layers[0].data.foreach_set('uv',uv.ravel())
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=.004);bpy.ops.object.mode_set(mode='OBJECT')
# ---------- bake
IM={}
for nm in('col','nrm','ao'):im=bpy.data.images.new(nm,S,S,alpha=False,float_buffer=False);im.colorspace_settings.name='Non-Color' if nm!='col' else 'sRGB';im.generated_color=(.5,.5,1,1) if nm=='nrm' else (.5,.5,.5,1);IM[nm]=im
bm_=bpy.data.materials.new('bake');bm_.use_nodes=True;tn=bm_.node_tree.nodes.new('ShaderNodeTexImage');bm_.node_tree.nodes.active=tn
for o in LO.values():o.data.materials.clear();o.data.materials.append(bm_);o.hide_render=True
world((1,1,1),1.);R=s.render.bake;R.use_selected_to_active=True;R.cage_extrusion=.008;R.max_ray_distance=.03;R.margin=4;R.use_clear=False;R.use_pass_direct=False;R.use_pass_indirect=False;R.use_pass_color=True
for typ,nm,sp in(('DIFFUSE','col',4),('NORMAL','nrm',2),('AO','ao',24)):
    tn.image=IM[nm];s.cycles.samples=sp
    for k,l in LO.items():
        if k in('club','bucket') and nm!='col':continue
        bpy.ops.object.select_all(action='DESELECT');O[k].select_set(True);l.hide_render=False;l.select_set(True);bpy.context.view_layer.objects.active=l;bpy.ops.object.bake(type=typ,use_clear=False);l.hide_render=True
    print(nm,time.time()-t0)
def px(im):a=np.empty(S*S*4,np.float32);im.pixels.foreach_get(a);return a.reshape(S,S,4)[::-1]
from PIL import Image
col=px(IM['col'])[...,:3];nr=px(IM['nrm'])[...,:3];ao=px(IM['ao'])[...,0]
Image.fromarray((np.clip(col,0,1)*255).astype(np.uint8)).save(OUT+f'p_{K}_col.png');Image.fromarray((np.clip(np.dstack([nr[...,0],nr[...,1],ao]),0,1)*255).astype(np.uint8)).save(OUT+f'p_{K}_nra.png')
# ---------- export
def dump(objs):
    P=[];N=[];U=[];BI=[];BWt=[];RG=[];IX=[];base=0
    for k,o in objs.items():
        me=o.data;me.calc_loop_triangles();uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2);vi=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);nn=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',nn);nn=nn.reshape(-1,3);co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);wt=np.zeros((len(co),len(BONES)),np.float32)
        gi={g.index:BONES.index(g.name) for g in o.vertex_groups if g.name in BONES}
        for v in me.vertices:
            for g in v.groups:
                if g.group in gi:wt[v.index,gi[g.group]]+=g.weight
        top=np.argsort(-wt,1)[:,:4];tw=np.take_along_axis(wt,top,1);tw/=np.maximum(tw.sum(1,keepdims=True),1e-6);tr=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tr)
        key=np.c_[vi,np.round(uv*8192),np.round(nn*40)].astype(np.int64);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();v=vi[fi];P.append(co[v]);N.append(nn[fi]);U.append(uv[fi]);BI.append(top[v]);BWt.append(tw[v]);RG.append(np.full(len(v),REG[k]));IX.append(inv[tr]+base);base+=len(v)
    return [np.concatenate(a) for a in(P,N,U,BI,BWt,RG,IX)]
A0=dump(LO)
for k,l in LO.items():
    if k in('club','bucket','eyes'):continue
    d=l.modifiers.new('d','DECIMATE');d.ratio=.26 if k!='skin' else .24;applymods(l)
A1=dump(LO)
for k in('hips','x'):pass
j=h.j;pal=lambda sd:(j(f'finger3-1.{sd}')+j(f'finger2-1.{sd}')+j(f'finger4-1.{sd}'))/3
def grip(sd):  # centre of the closed fist and its axis
    p=pal(sd)+h.PN[sd]*.030;ax=j(f'finger2-1.{sd}')-j(f'finger5-1.{sd}');ax/=np.linalg.norm(ax);return dict(p=p.tolist(),ax=ax.tolist(),pn=h.PN[sd].tolist())
JT=dict(hips=j('spine05'),spine1=j('spine05'),spine2=j('spine03'),chest=j('spine02'),neck=j('neck01'),head=j('head'))
for sd in 'LR':JT.update({f'clav{sd}':j(f'clavicle.{sd}'),f'arm{sd}':j(f'upperarm01.{sd}'),f'fore{sd}':j(f'lowerarm01.{sd}'),f'hand{sd}':j(f'wrist.{sd}'),f'thigh{sd}':j(f'upperleg01.{sd}'),f'shin{sd}':j(f'lowerleg01.{sd}'),f'foot{sd}':j(f'foot.{sd}'),f'toe{sd}':j(f'foot.{sd}','tail')})
pickle.dump(dict(k=K,lod=[A0,A1],J={k:np.asarray(v).tolist() for k,v in JT.items()},grip={sd:grip(sd) for sd in 'LR'},H=float(h.H),bones=BONES),open(OUT+f'p_{K}.pkl','wb'));print('verts',len(A0[0]),'tris',len(A0[6])//3,'lod1',len(A1[6])//3,time.time()-t0)
# preview of the packed low poly
for o in O.values():o.hide_render=True
n=NT('pv');t=n.n('TexImage');t.image=bpy.data.images.load(OUT+f'p_{K}_col.png');d=n.n('BsdfDiffuse');nm=n.n('NormalMap');im=bpy.data.images.load(OUT+f'p_{K}_nra.png');im.colorspace_settings.name='Non-Color';t2=n.n('TexImage');t2.image=im;sp=n.n('SeparateColor');n.l(t2.outputs[0],sp.inputs[0]);cb=n.n('CombineColor');n.l(sp.outputs[0],cb.inputs[0]);n.l(sp.outputs[1],cb.inputs[1]);cb.inputs[2].default_value=1.;n.l(cb.outputs[0],nm.inputs['Color']);n.l(nm.outputs[0],d.inputs['Normal']);rgn=n.n('Attribute',attribute_name='tint');n.l(n.mix(1.,n.mix(1.,t.outputs[0],sp.outputs[2],'MULTIPLY'),rgn.outputs[0],'MULTIPLY'),d.inputs[0]);n.l(d.outputs[0],n.out.inputs[0])
bpy.ops.object.select_all(action='DESELECT');sunlamp((math.radians(45),0,math.radians(-35)),3.);world((.8,.9,1),.7);s.cycles.samples=10
objs={}
for k,o in LO.items():o.hide_render=False;o.data.materials.clear();o.data.materials.append(n.m)
def frommesh():
    me=bpy.data.meshes.new('q');P,N,U,_,_,_,IX=A0;me.from_pydata(P.tolist(),[],IX.reshape(-1,3).tolist());l=me.uv_layers.new();li=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',li);l.data.foreach_set('uv',U[li].ravel());me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));me.normals_split_custom_set_from_vertices(N.tolist());TI=np.array([(1,1,1),dict(m1=(.30,.22,.18),m2=(1,.95,.9),m3=(.9,.85,.75),f1=(1,1,1),f2=(.8,.72,.62))[K],dict(m1=(.9,.9,.9),m2=(.06,.12,.3),m3=(.55,.1,.09),f1=(.9,.5,.55),f2=(.2,.45,.42))[K],dict(m1=(.45,.38,.27),m2=(.32,.32,.33),m3=(.05,.06,.09),f1=(1.1,1.1,1.1),f2=(.09,.1,.13))[K],(.9,.9,.9),dict(m1=(.03,.025,.02),m2=(.5,.48,.45),m3=(.035,.028,.025),f1=(.5,.3,.14),f2=(.05,.035,.03))[K],(1,1,1),(1,1,1)],np.float32);at=me.color_attributes.new('tint','FLOAT_COLOR','POINT');cc=np.ones((len(P),4),np.float32);cc[:,:3]=TI[A0[5]];at.data.foreach_set('color',cc.ravel());return me
q=bpy.data.objects.new('q',frommesh());q.data.materials.append(n.m);s.collection.objects.link(q)
for o in LO.values():o.hide_render=True
for i,(p,t_,l) in enumerate([((1.6,-4.2,1.5),(0,0,.88),70),((.35,-.75,I['eye'][2]+.02),(0,0,I['eye'][2]-.02),55)]):cam=persp('c',p,t_,l);render(f'/tmp/q{K}{i}.png',400,560,cam,alpha=False)
