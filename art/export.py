# bake ambient occlusion on every prop and pack them for the game.  usage: export.py out.bin module [names]
import sys;sys.path.insert(0,'/home/user/art')
from bl import *
import importlib,json,time
mod=importlib.import_module(sys.argv[1]);names=sys.argv[2:] or list(mod.ALL);t0=time.time();s=reset(spp=32,denoise=False);world((1,1,1),1.);R=s.render.bake;buf=bytearray();H={}
NOGROUND={'robot','rwheel','tow','slats','roof','board','monitor','sofa0','sofa1','table','drum','gang','steer','armL','armR','ball','tube','scoop','bucket1','bucket2','basket','hopper','deck','pipe','rock','boat','dock','wheel','flagc'}
def put(a):
    while len(buf)%4:buf.append(0)
    o=len(buf);buf.extend(a.tobytes());return o
g=NT('ao');d=g.n('BsdfDiffuse');g.l(d.outputs[0],g.out.inputs[0])
gp=meshobj('ground',[(-60,-60,-.001),(60,-60,-.001),(60,60,-.001),(-60,60,-.001)],[(0,1,2,3)],mat=g.m)
for k in names:
    V,N,U,C,L,F=mod.ALL[k].arrays();n=len(V);me=bpy.data.meshes.new(k);me.from_pydata([(x,-z,y) for x,y,z in V],[],F.tolist());me.update();me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),bool));me.normals_split_custom_set_from_vertices([(x,-z,y) for x,y,z in N]);o=bpy.data.objects.new(k,me);s.collection.objects.link(o);me.materials.append(g.m);gp.hide_render=k in NOGROUND
    a=me.color_attributes.new('ao','FLOAT_COLOR','POINT');me.color_attributes.active_color=a;bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;s.cycles.samples=48;bpy.ops.object.bake(type='AO',target='VERTEX_COLORS');ao=np.empty(len(me.vertices)*4,np.float32);a.data.foreach_get('color',ao);ao=ao.reshape(-1,4)[:,0];ao=np.clip(ao,0,1)
    if len(ao)!=n:print('vertex count changed',k,len(ao),n)
    bpy.data.objects.remove(o);sc=float(np.abs(V).max())*1.0001;um=float(max(1e-6,np.abs(U).max()));big=n>65535
    # colours are stored linear with a square-root curve; the alpha channel is roughness; ao sits in the layer attribute
    col=np.round(np.sqrt(np.clip(C,0,1))*255).astype(np.uint8);lay=L.copy();lay[:,3]=np.round(ao*255)
    H[k]=dict(n=n,i=int(F.size),s=round(sc,5),u=round(um,5),b=int(big),pos=put(np.c_[np.round(V/sc*32767),np.zeros(n)].astype(np.int16)),nrm=put(np.c_[np.round(N*127),np.zeros(n)].astype(np.int8)),uv=put(np.round(U/um*32767).astype(np.int16)),col=put(col),lay=put(lay.astype(np.uint8)),ix=put(F.ravel().astype(np.uint32 if big else np.uint16)))
D='/home/user/game/assets/';nm=sys.argv[1];import base64;json.dump({'h':H,'b':base64.b64encode(buf).decode()},open(D+nm+'.json','w'),separators=(',',':'));print('packed',len(H),'verts',sum(h['n'] for h in H.values()),'bytes',len(buf),time.time()-t0)
