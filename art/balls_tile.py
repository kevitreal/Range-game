import sys;sys.path.insert(0,'/home/user/art')
from bl import *
s=reset(spp=20);T=.5;R=.02135;rg=np.random.default_rng(4);P=[]
def dist(a,b):d=np.abs(a[:2]-b[:2]);d=np.minimum(d,T-d);return math.sqrt(d@d+(a[2]-b[2])**2)
for lay in range(4):
    for _ in range(2600):
        z=-lay*.026+rg.uniform(-.006,.006);q=np.array([rg.uniform(0,T),rg.uniform(0,T),z])
        if all(dist(q,p)>2*R*.985 for p in P):P.append(q)
n=NT('ball');tc=n.n('TexCoord');sx=n.n('SeparateXYZ');n.l(tc.outputs['Object'],sx.inputs[0]);oi=n.n('ObjectInfo');st=n.math('LESS_THAN',n.math('ABSOLUTE',n.math('SUBTRACT',sx.outputs[2],.0)),.0042);nz=n.noise(tc.outputs['Object'],70,3);dirt=n.ramp(nz,[(.5,(0,0,0)),(.75,(1,1,1))]);base=n.mix(n.math('MULTIPLY',dirt,.35),(.80,.80,.77),srgb('#8d8a63'));red=n.mix(n.math('GREATER_THAN',oi.outputs['Random'],.35),(.58,.03,.025),(.03,.05,.09));c=n.mix(n.math('MULTIPLY',st,n.math('GREATER_THAN',oi.outputs['Random'],.0)),base,red);vo=n.n('TexVoronoi',feature='F1');vo.inputs['Scale'].default_value=260;n.l(tc.outputs['Object'],vo.inputs['Vector']);b=n.n('Bump');b.inputs['Distance'].default_value=.0009;n.l(n.math('SMOOTH_MIN',vo.outputs[0],.5,.1),b.inputs['Height']);p=n.n('BsdfPrincipled');n.l(c,p.inputs['Base Color']);p.inputs['Roughness'].default_value=.32;n.l(b.outputs[0],p.inputs['Normal']);n.l(p.outputs[0],n.out.inputs[0])
bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=R);o0=bpy.context.object;o0.data.materials.append(n.m);o0.data.polygons.foreach_set('use_smooth',np.ones(len(o0.data.polygons),bool));o0.hide_render=True;k=0
for q in P:
    e=rg.uniform(0,6.28,3)
    for dx in(-T,0,T):
        for dy in(-T,0,T):
            x,y=q[0]+dx-T/2,q[1]+dy-T/2
            if abs(x)<T/2+.03 and abs(y)<T/2+.03:o=bpy.data.objects.new('b',o0.data);o.location=(x,y,q[2]);o.rotation_euler=e;s.collection.objects.link(o);k+=1
nb=NT('bk');dd=nb.n('BsdfDiffuse');dd.inputs[0].default_value=(.05,.05,.05,1);nb.l(dd.outputs[0],nb.out.inputs[0]);meshobj('bk',[(-1,-1,-.11),(1,-1,-.11),(1,1,-.11),(-1,1,-.11)],[(0,1,2,3)],mat=nb.m)
print('balls',k);cam=ortho('c',(0,0,2),(0,0,0),T);world((1,1,1),.8);sunlamp((math.radians(40),math.radians(20),0),1.4,12,(1,1,1));render(OUT+'balls_col.png',512,512,cam,alpha=False)
n=NT('nr');ge=n.n('NewGeometry');v=n.n('VectorMath',operation='MULTIPLY_ADD');n.l(ge.outputs['Normal'],v.inputs[0]);v.inputs[1].default_value=(.5,.5,.5);v.inputs[2].default_value=(.5,.5,.5);e=n.n('Emission');n.l(v.outputs[0],e.inputs[0]);n.l(e.outputs[0],n.out.inputs[0]);o0.data.materials[0]=n.m;s.cycles.samples=8;s.cycles.use_denoising=False;render(OUT+'balls_nrm.png',512,512,cam,view='Raw',alpha=False)
