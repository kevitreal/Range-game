# foliage atlas: 2 broadleaf clusters, 2 conifer boughs
import sys;sys.path.insert(0,'/home/user/art')
from bl import *
rg=np.random.default_rng(4);s=reset(spp=48);world((1,1,1),1.0)
n=NT('leaf');at=n.n('Attribute',attribute_name='Col');d=n.n('BsdfDiffuse');n.l(at.outputs[0],d.inputs[0]);tr=n.n('BsdfTranslucent');n.l(at.outputs[0],tr.inputs[0]);mx=n.n('MixShader');mx.inputs[0].default_value=.25;n.l(d.outputs[0],mx.inputs[1]);n.l(tr.outputs[0],mx.inputs[2]);n.l(mx.outputs[0],n.out.inputs[0]);LM=n.m
V=[];F=[];C=[];
def add(vs,fs,c):
    b=len(V);V.extend(vs);F.extend([[b+i for i in f] for f in fs]);C.extend([c]*len(vs) if not isinstance(c,list) else c)
def frame(d,up):
    d=d/np.linalg.norm(d);s_=np.cross(d,up);s_/=np.linalg.norm(s_)+1e-9;return d,s_,np.cross(s_,d)
def tube(p,r0,r1,c,n_=5):
    p=[np.array(q,float) for q in p];vs=[];
    for i,q in enumerate(p):
        d=p[min(i+1,len(p)-1)]-p[max(i-1,0)];_,a,b=frame(d,np.array([.01,.02,1.]));r=r0+(r1-r0)*i/(len(p)-1)
        for k in range(n_):t=k*2*math.pi/n_;vs.append(q+a*math.cos(t)*r+b*math.sin(t)*r)
    fs=[[i*n_+k,i*n_+(k+1)%n_,(i+1)*n_+(k+1)%n_,(i+1)*n_+k] for i in range(len(p)-1) for k in range(n_)];add(vs,fs,c)
def leaf(p,d,up,L,w,c):
    d,a,u=frame(d,up);pr=[(0,.0),(.12,.22),(.3,.46),(.52,.5),(.74,.36),(.9,.16),(1,0)];vs=[];cs=[]
    fold=rg.uniform(.1,.4);curl=rg.uniform(-.25,.35)
    for t,y in pr:
        q=p+d*t*L+u*(curl*t*t*L);vs+=[q+a*y*w+u*fold*y*w,q,q-a*y*w+u*fold*y*w];k=1+rg.uniform(-.05,.05);cs+=[tuple(np.array(c)*k),tuple(np.array(c)*1.18),tuple(np.array(c)*k)]
    fs=[]
    for i in range(len(pr)-1):b=i*3;fs+=[[b,b+1,b+4,b+3],[b+1,b+2,b+5,b+4]]
    add(vs,fs,cs)
def lcol(base):
    b=np.array(srgb(base));k=rg.uniform(.7,1.25);b=b*k;b[0]*=rg.uniform(.85,1.25);b[2]*=rg.uniform(.7,1.1);return tuple(np.clip(b,0,1))
def broad(cx,cy,base,seed,nl):
    # a twig that forks from the bottom centre
    def twig(p,d,L,lev):
        k=5;pts=[p]
        for i in range(k):
            d=d+rg.normal(0,.16,3)*np.array([1,1,.8]);d/=np.linalg.norm(d);pts.append(pts[-1]+d*L/k)
        tube(pts,.008/(lev+1)+.002,.002,srgb('#5a4a38'))
        for i,q in enumerate(pts[1:]):
            if lev<2 and i<k-0:
                for sg in (-1,1):
                    if rg.random()<.8:
                        a=sg*rg.uniform(.5,1.1);dd=np.array([d[0]*math.cos(a)-d[1]*math.sin(a),d[0]*math.sin(a)+d[1]*math.cos(a),d[2]+rg.uniform(-.4,.5)]);twig(q,dd,L*rg.uniform(.38,.54),lev+1)
            if lev>=1 or i>2:
                for _ in range(nl):
                    a=rg.uniform(-1.5,1.5);dd=np.array([d[0]*math.cos(a)-d[1]*math.sin(a),d[0]*math.sin(a)+d[1]*math.cos(a),rg.uniform(-.5,.4)]);leaf(q+rg.normal(0,.012,3),dd,np.array([rg.uniform(-.5,.5),rg.uniform(-.5,.5),1.]),rg.uniform(.05,.078),rg.uniform(.032,.046),lcol(base))
    twig(np.array([cx,cy-.47,0.]),np.array([.02,1.,0]),.52,0)
def pine(cx,cy,base,nd,nl):
    def needles(p,d,L):
        m=int(L*nd)
        for i in range(m):
            t=(i+.5)/m;q=p+d*L*t;az=rg.uniform(0,6.283);dn,a,b=frame(d,np.array([0,.05,1.]));o=a*math.cos(az)+b*math.sin(az)*.75;l=nl*rg.uniform(.75,1.15)*(1-.25*t);e=dn*rg.uniform(.55,1.1)+o;e/=np.linalg.norm(e);w=.0032;sd=np.cross(e,np.array([rg.normal(),rg.normal(),1.]));sd/=np.linalg.norm(sd)+1e-9;c=lcol(base);tip=q+e*l+np.array([0,0,-.004]);add([q-sd*w,q+sd*w,q+e*l*.6+sd*w*.9,q+e*l*.6-sd*w*.9,tip],[[0,1,2,3],[3,2,4]],c)
    st=np.array([cx,cy-.48,0.]);d=np.array([0,1.,0]);tube([st,st+d*.5,st+d*.9],.012,.003,srgb('#5b4632'));needles(st+d*.3,d,.62)
    for i in range(11):
        t=.06+i*.075
        for sg in (-1,1):
            a=sg*rg.uniform(.75,1.0);dd=np.array([math.sin(a),math.cos(a),rg.uniform(-.12,.12)]);L=(.42*(1-t*.75)+.05)*rg.uniform(.85,1.1);q=st+d*t*.95;dd/=np.linalg.norm(dd);tube([q,q+dd*L*.5,q+dd*L],.006,.002,srgb('#5b4632'));needles(q+dd*.03,dd,L)
            for k in range(3):
                if L>.18:
                    b=sg*rg.uniform(.1,.35)*(1 if k%2 else -1)+a;d2=np.array([math.sin(b),math.cos(b),rg.uniform(-.2,.2)]);d2/=np.linalg.norm(d2);q2=q+dd*L*(.25+.25*k);needles(q2,d2,L*.42)
broad(0,1.,'#5f7436',1,8);broad(1.,1.,'#6b7d3c',2,7)
pine(0,0.,'#43583a',330,.075);pine(1.,0.,'#4d6238',300,.09)
o=meshobj('lv',V,F,cols=C,mat=LM);print('verts',len(V))
cam=ortho('c',(.5,.5,5),(0,0,0),2.0)
render(OUT+'leaf_col.png',1024,1024,cam)
# normals
n=NT('nrm');g=n.n('NewGeometry');v=n.n('VectorMath',operation='MULTIPLY_ADD');n.l(g.outputs['Normal'],v.inputs[0]);v.inputs[1].default_value=(.5,.5,.5);v.inputs[2].default_value=(.5,.5,.5);e=n.n('Emission');n.l(v.outputs[0],e.inputs[0]);n.l(e.outputs[0],n.out.inputs[0]);o.data.materials[0]=n.m
bpy.context.scene.cycles.samples=16;bpy.context.scene.cycles.use_denoising=False
render(OUT+'leaf_nrm.png',1024,1024,cam,view='Raw')
