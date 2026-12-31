import sys;sys.path.insert(0,'/home/user/art')
from bl import *
# atlas quadrants (u0,v0): broad A (0,.5) broad B (.5,.5) pine A (0,0) pine B (.5,0)
def build(kind,seed):
    rg=np.random.default_rng(seed);V=[];F=[];UV=[];C=[];N=[];MI=[]
    def tube(p,r,n_,ao=1.,vs=2.5):
        p=[np.array(q,float) for q in p];b=len(V);L=0
        for i,q in enumerate(p):
            d=p[min(i+1,len(p)-1)]-p[max(i-1,0)];d/=np.linalg.norm(d)+1e-9;a=np.cross(d,np.array([.3,.9,.05]));a/=np.linalg.norm(a);bb=np.cross(d,a)
            if i:L+=np.linalg.norm(p[i]-p[i-1])
            for k in range(n_+1):
                t=k*2*math.pi/n_;o=a*math.cos(t)+bb*math.sin(t);V.append(q+o*r[i]);N.append(o);UV.append((k/n_*max(1,round(r[0]*5)),L/vs));C.append((ao,ao,ao))
        for i in range(len(p)-1):
            for k in range(n_):a=b+i*(n_+1)+k;F.append([a,a+1,a+n_+2,a+n_+1]);MI.append(0)
    def card(o,d,side,L,W,q,droop,nrm,ao,seg=2):
        # bent quad from o along d
        b=len(V);d=d/np.linalg.norm(d);side=side/np.linalg.norm(side);u0,v0=[(0,.5),(.5,.5),(0,0),(.5,0)][q];up=np.cross(side,d)
        for i in range(seg+1):
            t=i/seg;c=o+d*L*t+np.array([0,0,-1.])*droop*L*t*t
            for sg in (-1,1):
                V.append(c+side*sg*W*.5+up*(-abs(sg)*.0));n=nrm*1.+d*.25*t+side*sg*.35;N.append(n/np.linalg.norm(n));UV.append((u0+.25+sg*.245,v0+.008+t*.484));k=ao*(.72+.28*t);C.append((k,k,k))
        for i in range(seg):a=b+i*2;F.append([a,a+1,a+3,a+2]);MI.append(1)
    if kind=='pine':
        H=[23.,19.,26.][seed%3];wd=[.215,.25,.18][seed%3];q=[2,3,2][seed%3];lean=rg.normal(0,.012,2)
        tp=[np.array([lean[0]*z*z/20,lean[1]*z*z/20,z]) for z in np.linspace(-.6,H,9)];rb=H*.0155
        tube(tp,[rb*(1.35 if i==0 else 1)*(1-i/8.4)+.015 for i in range(9)],9,.8)
        z=H*[.13,.2,.1][seed%3];ga=0
        while z<H*.985:
            t=(z-H*.12)/(H*.88);R=H*wd*(1-t)**.82*(1 if t>.12 else .75+2*t)*rg.uniform(.88,1.08)+.25;nb=int(6 if t<.6 else 5)
            c=np.array([lean[0]*z*z/20,lean[1]*z*z/20,z])
            for k in range(nb):
                ga+=2.399;az=ga+rg.normal(0,.12);el=.30*t-.10+rg.normal(0,.06)+(.35 if t>.9 else 0);d=np.array([math.cos(az)*math.cos(el),math.sin(az)*math.cos(el),math.sin(el)]);L=R*rg.uniform(.8,1.12);sd=np.cross(d,[0,0,1.]);nr=np.array([d[0]*.75,d[1]*.75,.75]);dr=.20*(1-t)+.04;ao=.55+.45*t
                if L>1.7:
                    tube([c,c+d*L*.55+np.array([0,0,-dr*L*.3])],[.012*L+.01,.01],4,.6)
                    # two overlapping boughs per branch
                    card(c+d*L*.12,d,sd,L*.62,L*.55,q,dr*.6,nr,ao*.72);o2=c+d*L*.42+np.array([0,0,-dr*L*.18]);card(o2,d,sd+np.array([0,0,rg.uniform(-.7,.7)]),L*.60,L*.52,q,dr,nr,ao)
                    a=rg.choice([-1,1])*rg.uniform(.45,.75);d2=np.array([d[0]*math.cos(a)-d[1]*math.sin(a),d[0]*math.sin(a)+d[1]*math.cos(a),d[2]-.25]);card(c+d*L*.3,d2,np.cross(d2,[0,0,1.])+np.array([0,0,rg.uniform(.5,1.3)*rg.choice([-1,1])]),L*.6,L*.55,q,dr,nr,ao*.9);d3=d+np.array([0,0,-.55]);card(c+d*L*.45,d3,np.cross(d3,[0,0,1.])+np.array([0,0,rg.uniform(1.,2.5)*rg.choice([-1,1])]),L*.5,L*.6,q,dr*.5,nr,ao*.85)
                else:
                    card(c,d,sd+np.array([0,0,rg.uniform(-.5,.5)]),L*1.02,L*.95,q,dr,nr,ao)
            z+=(.50+.42*(1-t))*H/23
        top=tp[-1];
        for a in (0,1.05,2.1):card(top-np.array([0,0,1.5]),np.array([0,0,1.]),np.array([math.cos(a),math.sin(a),0]),1.9,.7,q,0,np.array([0,0,1.]),1.)
        size=(H,H*wd*2.3)
    else:
        H=[12.5,10.,14.][seed%3];q0=[0,1,0][seed%3];ends=[]
        def limb(p,d,L,r,lev):
            pts=[p];k=4
            for i in range(k):
                d=d+rg.normal(0,.13,3)+np.array([0,0,.07 if lev else 0]);d/=np.linalg.norm(d);pts.append(pts[-1]+d*L/k)
            r1=r*.62;tube(pts,[r+(r1-r)*i/k for i in range(k+1)],[9,6,5,4][min(lev,3)],.75)
            if lev>=3 or L<.8:ends.append((pts[-1],d));ends.append((pts[2],d));return
            m=[5,3,3][lev]
            for j in range(m):
                a=j*2.399+rg.uniform(0,.7)+seed;tilt=rg.uniform(.45,.95) if lev else rg.uniform(.5,1.05);ax=np.cross(d,[.2,.1,1.] if abs(d[2])<.95 else [1.,.2,0]);ax/=np.linalg.norm(ax);bx=np.cross(d,ax);nd=d*math.cos(tilt)+(ax*math.cos(a)+bx*math.sin(a))*math.sin(tilt);limb(pts[-1 if j<2 else -2],nd,L*rg.uniform(.62,.82),r1*.8,lev+1)
            if lev:ends.append((pts[-1],d))
        limb(np.array([0,0,-.5]),np.array([rg.normal(0,.05),rg.normal(0,.05),1.]),H*.24+.5,H*.022,0)
        P=np.array([e[0] for e in ends]);c=P.mean(0);ex=np.abs(P-c).max(0)+1.2
        for p,d in ends:
            o=(p-c)/ex;rr=min(1.,np.linalg.norm(o));out=o/(np.linalg.norm(o)+1e-6);nr=out*.8+np.array([0,0,.55]);ao=.42+.58*rr**1.3*(.8+.2*np.clip(o[2]+.3,0,1))
            for k in range(1):
                dd=out*.8+rg.normal(0,.62,3)+np.array([0,0,.12]);dd/=np.linalg.norm(dd);sd=np.cross(dd,rg.normal(0,1,3));L=rg.uniform(1.5,2.25)*H/12.5;card(p-dd*L*.32,dd,sd,L,L,q0 if rg.random()<.75 else 1-q0,rg.uniform(0,.18),nr,ao,1)
        # fill the crown to a full, lumpy dome
        Rx=H*[.40,.44,.38][seed%3];Rz=H*.40;cc=np.array([c[0]*.4,c[1]*.4,H*.585]);lob=rg.normal(0,1,(9,3));lob/=np.linalg.norm(lob,axis=1,keepdims=True)
        for i in range(190):
            u=rg.uniform(-.72,1.);a=i*2.399;s_=math.sqrt(1-u*u);o=np.array([math.cos(a)*s_,math.sin(a)*s_,u]);lump=.80+.30*max(0,(lob@o).max()-.55)/.45;rr=lump*(rg.uniform(.86,1.0) if i%4 else rg.uniform(.45,.8));p=cc+o*np.array([Rx,Rx,Rz])*rr
            nr=o*.85+np.array([0,0,.5]);ao=(.36+.64*np.clip((rr-.4)/.6,0,1)**1.5)*(.74+.26*np.clip(u+.5,0,1))
            for k in range(2):
                dd=o*.55+rg.normal(0,.6,3)+np.array([0,0,-.1]);dd/=np.linalg.norm(dd);sd=np.cross(dd,o+rg.normal(0,.35,3));L=rg.uniform(1.7,2.5)*H/12.5;card(p-dd*L*.45,dd,sd,L,L,q0 if rg.random()<.75 else 1-q0,rg.uniform(0,.2),nr,ao,1)
        P=np.array([v for v in V]);size=(P[:,2].max()+.2,2*np.abs(P[:,:2]).max()+.3)
    V_=np.array(V);print(kind,seed,'verts',len(V),'tris',len(F)*2,'size',size,V_.min(0).round(1),V_.max(0).round(1))
    return V_,F,np.array(UV),np.array(C),np.array(N),np.array(MI),size
SPEC=[('pine',0),('pine',1),('pine',2),('broad',3),('broad',4),('broad',5)]
if __name__=='__main__':
    s=reset(spp=40)
    img=bpy.data.images.load(OUT+'leaf_col.png');im2=bpy.data.images.load(OUT+'leaf_nrm.png');im2.colorspace_settings.name='Non-Color'
    def leafmat(nrm=False):
        n=NT('leaf');t=n.n('TexImage');t.image=img;tr=n.n('BsdfTransparent');mx=n.n('MixShader');cut=n.math('GREATER_THAN',t.outputs[1],.45);n.l(cut,mx.inputs[0]);n.l(tr.outputs[0],mx.inputs[1])
        if nrm:g=n.n('Attribute',attribute_name='NN');e=n.n('Emission');n.l(g.outputs['Color'],e.inputs[0]);n.l(e.outputs[0],mx.inputs[2])
        else:
            un=n.n('BsdfDiffuse');a=n.n('Attribute',attribute_name='Col');g=n.n('Gamma');n.l(a.outputs[0],g.inputs[0]);g.inputs[1].default_value=.45;c=n.mix(1.,t.outputs[0],g.outputs[0],'MULTIPLY');n.l(c,un.inputs[0]);tl=n.n('BsdfTranslucent');n.l(c,tl.inputs[0]);m2=n.n('MixShader');m2.inputs[0].default_value=.3;n.l(un.outputs[0],m2.inputs[1]);n.l(tl.outputs[0],m2.inputs[2]);n.l(m2.outputs[0],mx.inputs[2])
        n.l(mx.outputs[0],n.out.inputs[0]);return n.m
    def barkmat(nrm=False):
        n=NT('bark')
        if nrm:g=n.n('Attribute',attribute_name='NN');e=n.n('Emission');n.l(g.outputs['Color'],e.inputs[0]);n.l(e.outputs[0],n.out.inputs[0])
        else:d=n.n('BsdfDiffuse');d.inputs[0].default_value=(*srgb('#5f5143'),1);n.l(d.outputs[0],n.out.inputs[0])
        return n.m
    LM,BM=leafmat(),barkmat();obs=[];sizes=[]
    for k,sd in SPEC:
        V,F,UV,C,N,MI,size=build(k,sd);o=meshobj(f'{k}{sd}',V,F,UV,C,None,True);m=o.data;m.materials.append(BM);m.materials.append(LM);m.polygons.foreach_set('material_index',MI.astype(np.int32))
        N=N/np.linalg.norm(N,axis=1,keepdims=True);m.normals_split_custom_set_from_vertices([tuple(x) for x in N]);a=m.color_attributes.new('NN','FLOAT_COLOR','POINT');c=np.ones((len(V),4),np.float32);c[:,:3]=N;a.data.foreach_set('color',c.ravel());obs.append(o);sizes.append(size)
    # export geometry
    for o in obs:
        nn=o.data.color_attributes['NN'];nn_=np.empty(len(o.data.vertices)*4,np.float32);nn.data.foreach_get('color',nn_);o.data.color_attributes.remove(nn);o['nn']=0;o.data.color_attributes.active_color=o.data.color_attributes['Col'];o.data.color_attributes.render_color_index=0
        o['_']=0;setattr(sys.modules[__name__],'_n_'+o.name,nn_)
    bpy.ops.export_scene.gltf(filepath=OUT+'trees.glb',export_format='GLB',export_materials='PLACEHOLDER',export_normals=True,export_vertex_color='ACTIVE',export_apply=False,export_yup=True)
    for o in obs:a=o.data.color_attributes.new('NN','FLOAT_COLOR','POINT');a.data.foreach_set('color',getattr(sys.modules[__name__],'_n_'+o.name))
    # impostor atlas: rows = trees, columns = 8 views
    import json;cells=[]
    W_=.75;grid=[]
    for r,(o,sz) in enumerate(zip(obs,sizes)):
        ch=max(sz[0]*1.03,sz[1]/W_*1.03);cells.append([ch,ch*W_]);
        for c in range(8):
            q=o.copy();q.scale=(1/ch,)*3;q.rotation_euler=(0,0,-c*math.pi/4);q.location=(c*W_+W_/2,((c+r)%4)*6.,-r-1+.004);bpy.context.scene.collection.objects.link(q);grid.append((q,c))
        o.hide_render=True
    json.dump(cells,open(OUT+'impostor.json','w'))
    w=s.world;w.use_nodes=True;nt=w.node_tree;nt.nodes.clear();bg=nt.nodes.new('ShaderNodeBackground');ou=nt.nodes.new('ShaderNodeOutputWorld');tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');rp=nt.nodes.new('ShaderNodeMapRange');rp.inputs['From Min'].default_value=-1;rp.inputs['To Min'].default_value=.6;rp.inputs['To Max'].default_value=2.4;nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],rp.inputs[0]);nt.links.new(rp.outputs[0],bg.inputs[1]);nt.links.new(bg.outputs[0],ou.inputs[0])
    cam=ortho('c',(3,-40,-3),(math.pi/2,0,0),6.0)
    S=int(sys.argv[1]) if len(sys.argv)>1 else 2048
    render(OUT+'imp_col.png',S,S,cam)
    L2,B2=leafmat(True),barkmat(True)
    for o in obs:o.data.materials[0]=B2;o.data.materials[1]=L2
    # normals live in tree space; rotate per copy is handled at runtime from the view index
    for q,c in grid:pass
    s.cycles.samples=12;s.cycles.use_denoising=False;render(OUT+'imp_nrm.png',S,S,cam,view='Raw',fmt='OPEN_EXR',depth='16')
