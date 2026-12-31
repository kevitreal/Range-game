import bpy,numpy as np,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;r=np.random.default_rng(4)
def mat(n,c,ro=.5,tr=0):
    m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=ro
    if tr:b.inputs['Subsurface Weight'].default_value=tr;b.inputs['Subsurface Radius'].default_value=(.004,.008,.002)
    return m
R=.02135
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=8,radius=1);o=bpy.context.object;me=o.data;n=len(me.vertices);v=np.empty(n*3,np.float32);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);v/=np.linalg.norm(v,axis=1,keepdims=True)
D=np.load('/home/user/art/out/dimples.npy').reshape(-1,3);D/=np.linalg.norm(D,axis=1,keepdims=True)
best=np.full(n,-1.)
for d in D:best=np.maximum(best,v@d)
a=np.arccos(np.clip(best,-1,1));w=.083;dep=np.where(a<w,(1-(a/w)**2),0)*.0125
me.vertices.foreach_set('co',(v*(1-dep)[:,None]*R).astype(np.float32).ravel());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o.location=(0,0,R+.004);o.rotation_euler=(.4,.2,.9);me.materials.append(mat('ball',(.86,.86,.84),.28))
# grass
V=[];F=[];C=[]
N=52000
for i in range(N):
    k=r.random();y=-.16+ (k**1.6)*1.34;x=(r.random()-.5)*(.30+ (y+.2)*.95);
    if x*x+y*y<(R*.72)**2:continue
    h=.020+r.random()*.016;an=r.random()*6.283;ln=.25+r.random()*.75;wd=.00085+r.random()*.0007;c,sn=math.cos(an),math.sin(an);b=len(V);K=5
    for j in range(K+1):
        u=j/K;q=wd*(1-u**2.2);px=x+c*ln*h*u*u;py=y+sn*ln*h*u*u;pz=h*(u-.18*ln*u*u)
        V+= [(px-sn*q,py+c*q,pz),(px+sn*q,py-c*q,pz)]
    for j in range(K):F.append((b+2*j,b+2*j+1,b+2*j+3,b+2*j+2))
    t=r.random();col=(.085+.07*t,.20+.09*t,.03+.02*t) if r.random()>.05 else (.34,.29,.13);C+=[(*col,1)]*(2*(K+1))
g=bpy.data.meshes.new('g');g.from_pydata(V,[],F);ca=g.color_attributes.new('Col','FLOAT_COLOR','POINT');ca.data.foreach_set('color',np.array(C,np.float32).ravel());go=bpy.data.objects.new('g',g);s.collection.objects.link(go)
m=mat('gr',(.1,.2,.04),.45);nt=m.node_tree;at=nt.nodes.new('ShaderNodeVertexColor');at.layer_name='Col';b=nt.nodes['Principled BSDF'];nt.links.new(at.outputs[0],b.inputs['Base Color']);tl=nt.nodes.new('ShaderNodeBsdfTranslucent');nt.links.new(at.outputs[0],tl.inputs[0]);mx=nt.nodes.new('ShaderNodeMixShader');mx.inputs[0].default_value=.35;nt.links.new(b.outputs[0],mx.inputs[1]);nt.links.new(tl.outputs[0],mx.inputs[2]);nt.links.new(mx.outputs[0],nt.nodes['Material Output'].inputs[0]);g.materials.append(m)
bpy.ops.mesh.primitive_plane_add(size=6,location=(0,2.9,0));bpy.context.object.data.materials.append(mat('gd',(.045,.085,.02),1))
# backdrop: the game's own mountains and lake
im=bpy.data.images.load('/tmp/back.png');bpy.ops.mesh.primitive_plane_add(size=1,location=(0,3.2,.62),rotation=(math.pi/2,0,0));p=bpy.context.object;p.scale=(3.4,1.7,1);bm=bpy.data.materials.new('bk');bm.use_nodes=True;nt=bm.node_tree;nt.nodes.clear();e=nt.nodes.new('ShaderNodeEmission');t=nt.nodes.new('ShaderNodeTexImage');t.image=im;ou=nt.nodes.new('ShaderNodeOutputMaterial');nt.links.new(t.outputs[0],e.inputs[0]);nt.links.new(e.outputs[0],ou.inputs[0]);e.inputs[1].default_value=1.25;p.data.materials.append(bm);p.visible_shadow=False
w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.55,.72,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=.8
L=bpy.data.lights.new('s','SUN');L.energy=4.6;L.angle=.012;L.color=(1,.92,.80);lo=bpy.data.objects.new('s',L);lo.rotation_euler=(math.radians(48),0,math.radians(-52));s.collection.objects.link(lo)
c=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',c);s.collection.objects.link(co);co.location=(0,-.20,.050);d=Vector((0,0,.029))-co.location;co.rotation_euler=d.to_track_quat('-Z','Y').to_euler();c.lens=62;c.dof.use_dof=True;c.dof.focus_distance=.186;c.dof.aperture_fstop=5.6;s.camera=co;c.clip_start=.01
s.render.engine='CYCLES';s.cycles.samples=72;s.cycles.use_denoising=True;s.render.resolution_x=s.render.resolution_y=512;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.render.filepath='/tmp/icon.png';
# tall cover for the loading screen: ball above the title
s.render.resolution_x=780;s.render.resolution_y=1600;c.lens=52;c.shift_y=-.085;s.cycles.samples=int(__import__('sys').argv[1]);s.render.resolution_percentage=int(__import__('sys').argv[2]);s.render.filepath='/tmp/covert.png';bpy.ops.render.render(write_still=True)
