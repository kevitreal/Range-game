# helpers for headless Blender
import bpy, numpy as np, math, os
from mathutils import Vector, Matrix, Euler, Quaternion
OUT='/home/user/art/out/'
def srgb(h):
    if isinstance(h,str):h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    else:c=list(h)
    return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)
def reset(engine='CYCLES',spp=32,denoise=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene;s.render.engine=engine
    if engine=='CYCLES':
        s.cycles.samples=spp;s.cycles.use_denoising=denoise;s.cycles.device='CPU';s.cycles.max_bounces=6;s.cycles.transparent_max_bounces=32
        s.cycles.use_adaptive_sampling=True
    s.render.threads_mode='AUTO';w=bpy.data.worlds.new('w');s.world=w
    return s
def world(col=(1,1,1),st=1.):
    w=bpy.context.scene.world;w.use_nodes=True;nt=w.node_tree;nt.nodes.clear();b=nt.nodes.new('ShaderNodeBackground');o=nt.nodes.new('ShaderNodeOutputWorld');b.inputs[0].default_value=(*col,1);b.inputs[1].default_value=st;nt.links.new(b.outputs[0],o.inputs[0])
def meshobj(name,verts,faces,uvs=None,cols=None,mat=None,smooth=False,coll=None):
    m=bpy.data.meshes.new(name);m.from_pydata([tuple(v) for v in verts],[],[tuple(f) for f in faces]);m.update()
    if uvs is not None:
        l=m.uv_layers.new(name='UVMap');li=np.empty(len(m.loops),np.int32);m.loops.foreach_get('vertex_index',li);l.data.foreach_set('uv',np.asarray(uvs,np.float32)[li].ravel())
    if cols is not None:
        a=m.color_attributes.new('Col','FLOAT_COLOR','POINT');c=np.ones((len(verts),4),np.float32);c[:,:np.asarray(cols).shape[1]]=cols;a.data.foreach_set('color',c.ravel())
    if smooth:m.polygons.foreach_set('use_smooth',np.ones(len(m.polygons),bool))
    o=bpy.data.objects.new(name,m);(coll or bpy.context.scene.collection).objects.link(o)
    if mat:m.materials.append(mat)
    return o
def render(path,w,h,cam=None,view='Standard',fmt='PNG',alpha=True,look=None,exposure=0,depth='8'):
    s=bpy.context.scene;r=s.render;r.resolution_x=w;r.resolution_y=h;r.resolution_percentage=100;r.film_transparent=alpha
    if cam:s.camera=cam
    s.view_settings.view_transform=view;s.view_settings.exposure=exposure;s.view_settings.gamma=1
    r.image_settings.file_format=fmt;r.image_settings.color_mode='RGBA' if alpha else 'RGB';r.image_settings.color_depth=depth
    r.filepath=path;bpy.ops.render.render(write_still=True)
def ortho(name,loc,rot,scale):
    c=bpy.data.cameras.new(name);c.type='ORTHO';c.ortho_scale=scale;c.clip_end=1e5;o=bpy.data.objects.new(name,c);o.location=loc;o.rotation_euler=rot;bpy.context.scene.collection.objects.link(o);return o
def persp(name,loc,target,lens=35):
    c=bpy.data.cameras.new(name);c.lens=lens;c.clip_end=1e5;o=bpy.data.objects.new(name,c);o.location=loc;d=Vector(target)-Vector(loc);o.rotation_euler=d.to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);return o
def sunlamp(rot,st=3,ang=.53,col=(1,.95,.88)):
    l=bpy.data.lights.new('sun','SUN');l.energy=st;l.angle=math.radians(ang);l.color=col;o=bpy.data.objects.new('sun',l);o.rotation_euler=rot;bpy.context.scene.collection.objects.link(o);return o
class NT:
    """tiny node builder"""
    def __init__(s,name):
        s.m=bpy.data.materials.new(name);s.m.use_nodes=True;s.t=s.m.node_tree;s.t.nodes.clear();s.out=s.t.nodes.new('ShaderNodeOutputMaterial')
    def n(s,typ,**kw):
        nd=s.t.nodes.new('ShaderNode'+typ)
        for k,v in kw.items():setattr(nd,k,v)
        return nd
    def l(s,a,b):s.t.links.new(a,b)
    def val(s,sock,v):
        if hasattr(v,'is_output') or isinstance(v,bpy.types.NodeSocket):s.l(v,sock)
        else:sock.default_value=v if not (isinstance(v,tuple) and len(v)==3 and sock.type=='RGBA') else (*v,1)
    def math(s,op,a,b=None,c=None,clamp=False):
        n=s.n('Math',operation=op,use_clamp=clamp);s.val(n.inputs[0],a)
        if b is not None:s.val(n.inputs[1],b)
        if c is not None:s.val(n.inputs[2],c)
        return n.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        n=s.n('Mix',data_type='RGBA',blend_type=mode);s.val(n.inputs[0],f);s.val(n.inputs[6],a);s.val(n.inputs[7],b);return n.outputs[2]
    def ramp(s,f,stops):
        n=s.n('ValToRGB');s.val(n.inputs[0],f);e=n.color_ramp.elements
        while len(e)<len(stops):e.new(.5)
        for i,(p,c) in enumerate(stops):e[i].position=p;e[i].color=(*c,1) if len(c)==3 else c
        return n.outputs[0]
    def noise(s,vec,scale,detail=4,rough=.55,dist=0,dim='3D',w=None):
        n=s.n('TexNoise',noise_dimensions=dim);
        if vec is not None:s.l(vec,n.inputs['Vector'])
        n.inputs['Scale'].default_value=scale;n.inputs['Detail'].default_value=detail;n.inputs['Roughness'].default_value=rough;n.inputs['Distortion'].default_value=dist;return n.outputs[0]
