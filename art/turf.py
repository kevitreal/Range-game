import sys;sys.path.insert(0,'/home/user/art')
from bl import *
kind=sys.argv[1];S=int(sys.argv[2]);rg=np.random.default_rng({'turf':1,'rough':2}[kind]);s=reset(spp=12);s.cycles.max_bounces=3;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.05;T=1.6 if kind=='turf' else 2.4
n=NT('bl');at=n.n('Attribute',attribute_name='Col');oi=n.n('ObjectInfo');br=n.n('HueSaturation');n.l(at.outputs[0],br.inputs['Color']);n.l(n.math('MULTIPLY_ADD',oi.outputs['Random'],.5,.75),br.inputs['Value']);d=n.n('BsdfDiffuse');n.l(br.outputs[0],d.inputs[0]);t=n.n('BsdfTranslucent');n.l(br.outputs[0],t.inputs[0]);mx=n.n('MixShader');mx.inputs[0].default_value=.35;n.l(d.outputs[0],mx.inputs[1]);n.l(t.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0]);BM=n.m
tc=bpy.data.collections.new('tufts');pal=['#6f8a38','#7f9a45','#5f7a30','#8c9f4e','#77914a'] if kind=='turf' else ['#7a8a45','#8d8f52','#a39b66','#6a7c3c','#b5a878']
H=(.022,.036) if kind=='turf' else (.06,.14);dead=.07 if kind=='turf' else .22
for k in range(8):
    V=[];F=[];C=[]
    for b in range(34 if kind=='turf' else 26):
        p=np.array([rg.normal(0,.012),rg.normal(0,.012),0])*(1 if kind=='turf' else 2);h=rg.uniform(*H);a=rg.uniform(0,6.283);lean=rg.uniform(.15,1.1);w=rg.uniform(.0011,.0019)*(1 if kind=='turf' else 1.4);dr=np.array([math.cos(a),math.sin(a),0]);sd=np.array([-math.sin(a),math.cos(a),0]);c=np.array(srgb(pal[rg.integers(5)] if rg.random()>dead else rg.choice(['#b39a62','#9c8450','#c2ae7a'])))*rg.uniform(.75,1.15);i0=len(V)
        for i in range(4):
            u=i/3;q=p+dr*lean*h*u*u+np.array([0,0,h*(u-.28*lean*u*u)]);ww=w*(1-.75*u**2);V+=[q-sd*ww,q+sd*ww];C+=[tuple(c*(.35+.75*u))]*2
        F+=[(i0+i*2,i0+i*2+1,i0+i*2+3,i0+i*2+2) for i in range(3)]
    meshobj(f't{k}',V,F,cols=C,mat=BM,coll=tc)
N=int((11500 if kind=='turf' else 6500)*T*T);P=rg.random((N,2))*T-T/2
def per(x,y,sd):  # periodic clumping
    r=np.random.default_rng(sd);v=0
    for k in range(14):
        a,b=r.integers(-5,6,2);v=v+np.cos(2*np.pi*(a*x+b*y)/T+r.uniform(0,6.28))
    return v/14**.5
sc=.8+.18*per(P[:,0],P[:,1],3)+rg.uniform(-.15,.15,N);keep=per(P[:,0],P[:,1],5)+rg.normal(0,.5,N)>-1.75;P=P[keep];sc=sc[keep];Q=[];
for dx in (-1,0,1):
    for dy in (-1,0,1):
        q=P+np.array([dx,dy])*T;m=(np.abs(q)<T/2+.12).all(1);Q.append(np.c_[q[m],np.zeros(m.sum()),np.clip(sc[m],.45,1.4),(np.arange(len(P))[m]*2.399)%6.283,(np.arange(len(P))[m]*7)%8])
Q=np.concatenate(Q).astype(np.float32);pm=bpy.data.meshes.new('p');pm.vertices.add(len(Q));pm.vertices.foreach_set('co',Q[:,:3].ravel().copy())
for nm,ix in (('sc',3),('ro',4),('ix',5)):a=pm.attributes.new(nm,'FLOAT','POINT');a.data.foreach_set('value',Q[:,ix].copy())
po=bpy.data.objects.new('p',pm);s.collection.objects.link(po)
g=bpy.data.node_groups.new('gn','GeometryNodeTree');g.interface.new_socket('G',in_out='INPUT',socket_type='NodeSocketGeometry');g.interface.new_socket('G',in_out='OUTPUT',socket_type='NodeSocketGeometry');Nn=g.nodes;gi=Nn.new('NodeGroupInput');go=Nn.new('NodeGroupOutput');mp=Nn.new('GeometryNodeMeshToPoints');ip=Nn.new('GeometryNodeInstanceOnPoints');ci=Nn.new('GeometryNodeCollectionInfo');ci.inputs[0].default_value=tc;ci.inputs['Separate Children'].default_value=True;ci.inputs['Reset Children'].default_value=True;ip.inputs['Pick Instance'].default_value=True;L=g.links.new
def attr(nm):a=Nn.new('GeometryNodeInputNamedAttribute');a.data_type='FLOAT';a.inputs[0].default_value=nm;return a.outputs[0]
cx=Nn.new('ShaderNodeCombineXYZ');ro=Nn.new('FunctionNodeEulerToRotation');L(gi.outputs[0],mp.inputs[0]);L(mp.outputs[0],ip.inputs['Points']);L(ci.outputs[0],ip.inputs['Instance']);L(attr('ro'),cx.inputs[2]);L(cx.outputs[0],ro.inputs[0]);L(ro.outputs[0],ip.inputs['Rotation']);L(attr('sc'),ip.inputs['Scale']);L(attr('ix'),ip.inputs['Instance Index']);L(ip.outputs[0],go.inputs[0]);po.modifiers.new('g','NODES').node_group=g
# soil and thatch
n=NT('soil');d=n.n('BsdfDiffuse');d.inputs[0].default_value=(*srgb('#5d5233'),1);n.l(d.outputs[0],n.out.inputs[0]);meshobj('soil',[(-3,-3,0),(3,-3,0),(3,3,0),(-3,3,0)],[(0,1,2,3)],mat=n.m)
cam=ortho('c',(0,0,4),(0,0,0),T);world((1,1,1),.95);sunlamp((math.radians(38),math.radians(16),0),1.2,8,(1,1,1))
render(OUT+kind+'_col.png',S,S,cam,alpha=False)
n=NT('nrm');ge=n.n('NewGeometry');v=n.n('VectorMath',operation='MULTIPLY_ADD');vv=n.n('VectorMath',operation='ADD');n.l(ge.outputs['Normal'],vv.inputs[0]);vv.inputs[1].default_value=(0,0,.9);nn=n.n('VectorMath',operation='NORMALIZE');n.l(vv.outputs[0],nn.inputs[0]);n.l(nn.outputs[0],v.inputs[0]);v.inputs[1].default_value=(.5,.5,.5);v.inputs[2].default_value=(.5,.5,.5);e=n.n('Emission');n.l(v.outputs[0],e.inputs[0]);n.l(e.outputs[0],n.out.inputs[0])
for o in tc.objects:o.data.materials[0]=n.m
s.cycles.samples=12;s.cycles.use_denoising=False;render(OUT+kind+'_nrm.png',S,S,cam,view='Raw',alpha=False)
