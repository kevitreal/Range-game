from pb import *
from mathutils import Vector
import bmesh
ALL={};pi=math.pi
def prop(f):p=Prop(f.__name__);f(p);ALL[f.__name__]=p;return f
BODY='#eceae2';BLK='#17191a';DK='#25282a';STL='#c9ccce';RED='#a62a22';GRN='#1f4a35';SEAT='#6a4a33';ORG='#c98f3c'
def loft(p,secs,**k):
    """skin a list of (z,[(x,y)...]) rings"""
    V=[];n=len(secs[0][1])
    for z,r in secs:V+=[(x,y,z) for x,y in r]
    F=[];
    for i in range(len(secs)-1):
        for j in range(n):a=i*n+j;b=i*n+(j+1)%n;F+=[(a,b,b+n),(a,b+n,a+n)]
    V=np.array(V);N=np.zeros_like(V);c=np.array([np.mean([q for q in r],0).tolist()+[z] for z,r in secs]);C=np.repeat(c,n,0)
    for f in F:
        a,b,c_=V[list(f)];g=np.cross(b-a,c_-a);g=g if g@(a-C[f[0]])>0 else -g;N[list(f)]+=g
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;a=dict(col='#fff',layer=0,rough=1.,metal=0.,emit=0.);a.update(k);p.push(V,N,V[:,[2,1]],F,a['col'],a['layer'],a['rough'],a['metal'],a['emit'],(0,0,0),(0,0,0))
    for i,s in((0,-1),(len(secs)-1,1)):
        r=V[i*n:(i+1)*n];p.push(r,np.tile((0,0,s*1.),(n,1)),r[:,:2],[(0,j,j+1) for j in range(1,n-1)],a['col'],a['layer'],a['rough'],a['metal'],0,(0,0,0),(0,0,0))
def rr(w,y0,y1,r=.08,n=4):  # rounded rectangle ring
    o=[];h=w/2
    for cx,cy,a0 in((h-r,y1-r,0),(-h+r,y1-r,pi/2),(-h+r,y0+r,pi),(h-r,y0+r,1.5*pi)):
        for i in range(n+1):a=a0+pi/2*i/n;o.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return o
def sideloft(p,prof,w,r=.06,**k):  # side profile (z,y) polygon given width with soft edges
    pass
@prop
def cart(p):
    p.box(1.12,.10,2.46,(0,.31,.08),col=BLK,rough=.7)
    # nose
    loft(p,[(-1.36,rr(.86,.36,.56,.09)),(-1.32,rr(1.06,.32,.66,.12)),(-1.10,rr(1.20,.30,.80,.14)),(-.86,rr(1.20,.30,.90,.12)),(-.72,rr(1.18,.30,.95,.09))],col=BODY,rough=.28)
    p.box(.62,.10,.03,(0,.50,-1.355),(.1,0,0),col=BLK,rough=.4,bev=.01)
    for x in(-.40,.40):p.cyl(.075,.075,.05,(x,.56,-1.315),(pi/2,0,0),col='#dfe6ea',rough=.08,seg=18,emit=.4);p.lathe([(.076,0),(.09,0),(.09,.03),(.076,.03)],18,(x,.56,-1.325),(pi/2,0,0),col=STL,rough=.25,metal=.9)
    p.box(1.12,.05,.05,(0,.33,-1.40),col=BLK,rough=.5,bev=.015);p.box(1.10,.16,.26,(0,.93,-.60),(.30,0,0),col=DK,rough=.55,bev=.03);p.box(.30,.08,.03,(.26,.985,-.49),(.30,0,0),col='#0d0f10',rough=.25)
    for x in(.0,.52):p.cyl(.045,.045,.05,(x,1.0,-.58),col=BLK,rough=.5,seg=14)
    p.box(1.10,.035,.72,(0,.375,-.34),col='#2a2c2d',layer=8,rough=1.);p.box(1.14,.46,.04,(0,.60,-.70),(-.16,0,0),col=DK,rough=.6)
    for x,c in((-.46,BLK),(-.24,BLK)):p.box(.11,.13,.025,(x,.47,-.56),(-.7,0,0),col=c,rough=.6,bev=.01)
    # seat pod, seats
    loft(p,[(.08,rr(1.16,.34,.72,.06)),(.16,rr(1.20,.32,.74,.07)),(.98,rr(1.20,.32,.76,.10)),(1.50,rr(1.18,.38,.74,.12)),(1.62,rr(1.02,.42,.66,.10))],col=BODY,rough=.28)
    for x in(-.29,.29):
        p.box(.55,.14,.54,(x,.80,.42),(.05,0,0),col=SEAT,rough=.6,bev=.045);p.box(.55,.46,.13,(x,1.10,.74),(.20,0,0),col=SEAT,rough=.6,bev=.045)
        for k in(-1,0,1):p.box(.012,.36,.01,(x+k*.13,1.10,.672),(.20,0,0),col='#4a3324',rough=.7,bev=0);p.box(.012,.01,.40,(x+k*.13,.872,.42),(.05,0,0),col='#4a3324',rough=.7,bev=0)
    for x in(-.60,.60):p.tube([(x,.80,.16),(x,.95,.18),(x,.98,.34),(x,.97,.62),(x,.86,.76)],.018,8,col=BLK,rough=.45)
    # posts and roof
    for x in(-.56,.56):p.tube([(x,.80,-.80),(x*.99,1.45,-.62),(x*.97,1.96,-.50)],.021,8,col=BLK,rough=.4,metal=.3);p.tube([(x,.72,1.0),(x*.99,1.50,.98),(x*.97,1.96,.90)],.021,8,col=BLK,rough=.4,metal=.3)
    loft(p,[(-.78,rr(1.08,1.955,2.0,.02)),(-.70,rr(1.24,1.95,2.03,.035)),(.2,rr(1.28,1.96,2.07,.045)),(1.05,rr(1.24,1.95,2.03,.035)),(1.14,rr(1.08,1.955,2.0,.02))],col=BODY,rough=.3)
    # rear bed with ball baskets
    p.box(1.16,.05,.95,(0,.76,1.42),col=DK,rough=.6)
    # wheel arches, fender trims
    for x in(-.60,.60):
        for z in(-.95,.98):p.lathe([(.27,-.02),(.30,-.02),(.30,.05),(.27,.05)],16,(x-(.03 if x>0 else -.03),.245,z),(0,0,pi/2*(-1 if x>0 else 1)),col=BLK,rough=.6,arc=2*pi)
    # cage frame
    c='#3a3f42'
    for y in(.98,1.93):p.tube([(-.58,y,-.76),(.58,y,-.76)],.012,6,col=c,rough=.45,metal=.6)
    for x in(-.585,.585):p.tube([(x,1.0,-.74),(x,1.0,.95)],.012,6,col=c,rough=.45,metal=.6);p.tube([(x,1.92,-.6),(x,1.92,.95)],.012,6,col=c,rough=.45,metal=.6)
    p.sheet([(.56,.98,-.77),(-.56,.98,-.77),(-.55,1.94,-.56),(.55,1.94,-.56)],double=True,col='#2a2e30',layer=MESH,rough=.5,metal=.5)
    for x,s in((-.585,1),(.585,-1)):q=[(x,1.0,-.74),(x,1.0,.95),(x,1.92,.95),(x,1.92,-.55)];p.sheet(q if s<0 else q[::-1],double=True,col='#2a2e30',layer=MESH,rough=.5,metal=.5)
@prop
def cartbasket(p):  # pair of rear baskets
    for x in(-.29,.29):
        for i,(w,d,at,ry) in enumerate([(.54,.44,(x,1.02,1.20),0),(.54,.44,(x,1.02,1.64),0),(.44,.44,(x-.27,1.02,1.42),1),(.44,.44,(x+.27,1.02,1.42),1)]):
            a,b,c=at;h=.22;q=[(a-w/2,b-h,c),(a+w/2,b-h,c),(a+w/2,b+h,c),(a-w/2,b+h,c)] if not ry else [(a,b-h,c-w/2),(a,b-h,c+w/2),(a,b+h,c+w/2),(a,b+h,c-w/2)];p.sheet(q,double=True,col=GRN,layer=MESH,rough=.5,metal=.2)
        for y in(.80,1.24):p.tube([(x-.27,y,1.20),(x+.27,y,1.20),(x+.27,y,1.64),(x-.27,y,1.64)],.009,6,closed=True,col=GRN,rough=.45)
        p.box(.54,.012,.44,(x,.80,1.42),col=GRN,rough=.5)
@prop
def wheel(p):  # axle along x
    r=.235;p.lathe([(.13,-.085),(.20,-.10),(r-.01,-.085),(r,-.05),(r,.05),(r-.01,.085),(.20,.10),(.13,.085)],26,(0,0,0),(0,0,pi/2),col='#1b1c1c',layer=ASPH,rough=1.);p.lathe([(0,-.055),(.05,-.06),(.12,-.05),(.135,-.085),(.135,.085),(.12,.05),(.05,.06),(0,.055)],20,(0,0,0),(0,0,pi/2),col='#d3d5d6',rough=.3,metal=.7)
    for i in range(5):
        a=i*2*pi/5
        for s in(-1,1):p.cyl(.02,.02,.02,(s*.055,.085*math.cos(a),.085*math.sin(a)),(0,0,pi/2),col='#2a2c2d',rough=.5,seg=8)
@prop
def steer(p):
    R=.185;p.tube([(R*math.cos(a),R*math.sin(a),0) for a in np.linspace(0,2*pi,29)[:-1]],.0155,9,closed=True,col=BLK,rough=.55);p.cyl(.05,.055,.035,(0,0,.0),(pi/2,0,0),col=DK,rough=.4,seg=18)
    for a in(0.1,pi-.1,-pi/2):p.box(.14,.03,.012,(.105*math.cos(a),.105*math.sin(a),0),(0,0,a),col=DK,rough=.4)
@prop
def drum(p):  # disc gang, 1.0 m wide, axle along x
    n=15
    for j in range(n):
        x=-.47+j*.94/(n-1);c='#e4e1d6' if j%2 else '#dad6c8';p.lathe([(.035,-.007),(.205,-.007),(.212,-.003),(.212,.003),(.205,.007),(.035,.007)],22,(x,0,0),(0,0,pi/2),col=c,rough=.55,smooth=False)
    p.cyl(.036,.036,1.02,(0,0,0),(0,0,pi/2),col=DK,rough=.4,metal=.5,seg=10)
    for i in range(6):a=i*pi/3;p.cyl(.008,.008,.95,(0,.125*math.cos(a),.125*math.sin(a)),(0,0,pi/2),col=STL,rough=.3,metal=.9,seg=6)
@prop
def gang(p):  # frame and baskets for one drum, drum axle at y .215
    f=RED
    for z in(-.30,.30):p.box(1.07,.045,.05,(0,.46,z),col=f,rough=.4)
    for x in(-.525,.525):p.box(.035,.09,.66,(x,.44,0),col=f,rough=.4);p.box(.03,.30,.07,(x,.32,0),col=f,rough=.4);p.cyl(.05,.05,.05,(x,.215,0),(0,0,pi/2),col=DK,rough=.5,seg=12)
    for i in range(15):x=-.436+i*.8725/14;p.box(.006,.26,.05,(x-.0,.34,.17),(.55,0,0),col=STL,rough=.35,metal=.85,bev=0)
    for z in(.36,.70):p.box(.90,.20,.016,(0,.50,z),col='#24282a',rough=.6)
    for x in(-.45,.45):p.box(.016,.20,.35,(x,.50,.53),col='#24282a',rough=.6)
    p.box(.90,.014,.35,(0,.41,.53),col='#24282a',rough=.6);p.tube([(-.45,.605,.36),(.45,.605,.36),(.45,.605,.70),(-.45,.605,.70)],.012,6,closed=True,col='#3a3f42',rough=.5)
@prop
def boom(p):  # one hitch arm from the cart nose
    p.box(.07,.07,1.05,(0,.43,-1.72),col=RED,rough=.4);p.box(.12,.12,.10,(0,.43,-1.32),col=DK,rough=.5)
# ---------- hand tools, all built around the grip point
@prop
def tube(p):
    a=.26;R=rotm((a,0,0));q=lambda y,z=0:tuple(R@np.array([0,y,z]))
    p.lathe([(.023,-.88),(.0265,-.88),(.0265,.12),(.023,.12)],18,(0,0,0),(a,0,0),col='#e8e6df',rough=.3);p.lathe([(.022,-.86),(.022,.1)],14,(0,0,0),(a,0,0),col='#7d7b75',rough=.6);p.lathe([(.0265,-.90),(.031,-.90),(.032,-.84),(.0268,-.83)],18,(0,0,0),(a,0,0),col=RED,rough=.45);p.lathe([(.0268,-.065),(.030,-.06),(.030,.06),(.0268,.065)],16,(0,0,0),(a,0,0),col=BLK,layer=8,rough=1.)
    for i in range(18):y=-.80+i*.043;p.sph(.0213,q(y),10,6,col='#f0efe9',rough=.35) if False else None
    p.lathe([(.0267,.10),(.034,.11),(.034,.135),(.0267,.14)],16,(0,0,0),(a,0,0),col=RED,rough=.45)
@prop
def scoop(p):  # aluminium ball scoop on an ash handle
    d=np.array([0,-.73,-.683]);a=np.array([0,.12,.112]);b=d*1.02;p.tube([a,a*.0,b*.5,b],[.0165,.0155,.015,.014],10,col='#b08a5c',layer=TIMBER,rough=.8);p.tube([a*1.0,a*1.12],.018,10,col=BLK,rough=.6)
    o=np.array([0,-.80,-.86]);t=.18;R=rotm((t,0,0));P=lambda x,y,z:tuple(o+R@np.array([x,y,z]));W=.17
    n=9
    for i in range(n+1):x=-W+2*W*i/n;p.tube([P(x,.075,.15),P(x,.0,.12),P(x,-.012,0),P(x,-.006,-.17)],.0042,5,col='#d5d8da',rough=.3,metal=.9)
    for z,y in((.12,.0),(.03,-.013),(-.06,-.013),(-.165,-.006)):p.tube([P(-W,y,z),P(W,y,z)],.0045,5,col='#d5d8da',rough=.3,metal=.9)
    for s in(-1,1):p.tube([P(s*W,.075,.15),P(s*W,.075,.02),P(s*W,.045,-.10),P(s*W,-.006,-.17)],.0055,6,col='#d5d8da',rough=.3,metal=.9)
    p.tube([P(-W,.075,.15),P(W,.075,.15)],.0055,6,col='#d5d8da',rough=.3,metal=.9);p.tube([tuple(b*.94),P(0,.075,.15),P(0,.0,.12)],.014,8,col=DK,rough=.4,metal=.5)
def handle(p,r,y,h=.17,c='#4a4f52'):
    pts=[(math.cos(a)*r,y+math.sin(a)*h,0) for a in np.linspace(pi,0,17)];p.tube(pts,.0042,6,col=c,rough=.35,metal=.8);p.cyl(.013,.013,.10,(0,y+h,0),(0,0,pi/2),col=BLK,rough=.6,seg=10)
@prop
def bucket1(p):  # yellow range bucket
    p.lathe([(0,-.12),(.112,-.12),(.116,-.112),(.146,.105),(.156,.108),(.158,.128),(.150,.132),(.143,.112),(.109,-.105),(0,-.105)],28,col='#d9a514',rough=.42);p.lathe([(.133,.02),(.139,.02),(.1405,.032),(.135,.032)],28,col='#b98a0c',rough=.42);handle(p,.156,.112)
    for s in(-1,1):p.cyl(.015,.015,.02,(s*.155,.112,0),(0,0,pi/2),col='#b98a0c',rough=.5,seg=10)
@prop
def bucket2(p):  # galvanised pail
    p.lathe([(0,-.12),(.112,-.12),(.114,-.10),(.128,-.02),(.131,-.018),(.131,-.008),(.129,-.006),(.150,.118),(.158,.122),(.160,.130),(.152,.134),(.147,.12),(.108,-.108),(0,-.108)],30,col='#cfd2d4',layer=METAL,rough=.9,metal=.9);handle(p,.156,.112)
    for s in(-1,1):p.box(.012,.05,.045,(s*.151,.098,0),col='#b9bdc0',rough=.4,metal=.9)
def wire(p,w,d,ox,col):
    y0,y1=-.12,.13
    for s in(-1,1):
        p.sheet([(ox-w,y0,s*d),(ox+w,y0,s*d),(ox+w,y1,s*d),(ox-w,y1,s*d)],double=True,col=col,layer=MESH,rough=.4,metal=.7);p.sheet([(ox+s*w,y0,-d),(ox+s*w,y0,d),(ox+s*w,y1,d),(ox+s*w,y1,-d)],double=True,col=col,layer=MESH,rough=.4,metal=.7)
    for y in(y0,y1):p.tube([(ox-w,y,-d),(ox+w,y,-d),(ox+w,y,d),(ox-w,y,d)],.0055,6,closed=True,col=col,rough=.35,metal=.8)
    p.box(2*w,.008,2*d,(ox,y0,0),col=col,rough=.4,metal=.7)
@prop
def basket(p):wire(p,.17,.13,0,'#aeb4b6');p.tube([(-.17,.13,0),(-.12,.24,0),(-.05,.285,0),(.05,.285,0),(.12,.24,0),(.17,.13,0)],.0055,7,col='#6a7073',rough=.35,metal=.8);p.cyl(.014,.014,.11,(0,.285,0),(0,0,pi/2),col=BLK,rough=.6,seg=10)
@prop
def hopper(p):
    for o in(-.18,.18):wire(p,.17,.13,o,'#2f6b46')
    p.tube([(-.35,.13,0),(-.20,.24,0),(-.05,.285,0),(.05,.285,0),(.20,.24,0),(.35,.13,0)],.007,7,col='#3a3f42',rough=.4,metal=.7);p.cyl(.015,.015,.12,(0,.285,0),(0,0,pi/2),col=BLK,rough=.6,seg=10)
def roller(p,w):
    z=-1.85;c='#33383a'
    for s in(-1,1):p.tube([(s*.27,1.13,-.39),(s*.27,1.08,-.48),(s*.27,.32,z+.30),(s*.27,.29,z+.27)],.0145,8,col=c,rough=.4,metal=.6);p.cyl(.021,.021,.14,(s*.24,1.13,-.39),(0,0,pi/2),col=BLK,layer=8,rough=1.,seg=14)
    p.tube([(-.28,1.13,-.39),(.28,1.13,-.39)],.0145,8,col=c,rough=.4,metal=.6);p.tube([(-.27,.74,-1.02),(.27,.74,-1.02)],.011,8,col=c,rough=.4,metal=.6)
    for y,q in((.28,.27),(.28,-.28)):p.box(w+.12,.04,.04,(0,y,z+q),col=RED,rough=.4)
    for s in(-1,1):p.box(.03,.055,.58,(s*(w/2+.05),.24,z),col=RED,rough=.4);p.cyl(.045,.045,.05,(s*(w/2+.05),.172,z),(0,0,pi/2),col=DK,rough=.5,seg=12)
    n=int(w/.075)
    for i in range(n+1):x=-w*.46+i*w*.92/n;p.box(.005,.20,.04,(x,.26,z+.21),(.6,0,0),col=STL,rough=.35,metal=.85,bev=0)
    for s in(-1,1):p.box(w*.82,.13,.012,(0,.38,z+.42+s*.16),col='#24282a',rough=.6);p.box(.012,.13,.32,(s*w*.41,.38,z+.42),col='#24282a',rough=.6)
    p.box(w*.82,.012,.32,(0,.32,z+.42),col='#24282a',rough=.6);p.tube([(-w*.41,.445,z+.26),(w*.41,.445,z+.26),(w*.41,.445,z+.58),(-w*.41,.445,z+.58)],.009,6,closed=True,col='#4a4f52',rough=.4,metal=.6)
@prop
def roller1(p):roller(p,1.3)
@prop
def roller2(p):roller(p,2.6)
@prop
def rdrum(p):  # discs for the push roller, 1.3 m
    n=20
    for j in range(n):x=-.62+j*1.24/(n-1);p.lathe([(.03,-.0065),(.158,-.0065),(.165,-.003),(.165,.003),(.158,.0065),(.03,.0065)],20,(x,0,0),(0,0,pi/2),col='#e4e1d6' if j%2 else '#dad6c8',rough=.55,smooth=False)
    p.cyl(.03,.03,1.34,(0,0,0),(0,0,pi/2),col=DK,rough=.4,metal=.5,seg=10)
    for i in range(6):a=i*pi/3;p.cyl(.007,.007,1.25,(0,.10*math.cos(a),.10*math.sin(a)),(0,0,pi/2),col=STL,rough=.3,metal=.9,seg=6)
@prop
def ball(p):  # golf ball, radius 1, real dimples
    me=bmesh.new();bmesh.ops.create_icosphere(me,subdivisions=6,radius=1.);V=np.array([v.co for v in me.verts]);F=[[v.index for v in f.verts] for f in me.faces];me.free();n=336;i=np.arange(n)+.5;ph=np.arccos(1-2*i/n);th=pi*(1+5**.5)*i;D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]
    # relax the dimple centres so the spacing is even
    for _ in range(60):
        d=D[:,None]-D[None];r=np.linalg.norm(d,axis=2)+np.eye(n)*9;D=D+(d/r[...,None]**4).sum(1)*2.2e-5;D/=np.linalg.norm(D,axis=1,keepdims=True)
    np.save('/home/user/art/out/dimples.npy',D);dd=np.arccos(np.clip(V@D.T,-1,1)).min(1);rad=.088;h=np.where(dd<rad,-.0135*(1-(dd/rad)**2),0);V2=V*(1+h)[:,None];N=np.zeros_like(V)
    A=np.array(F);g=np.cross(V2[A[:,1]]-V2[A[:,0]],V2[A[:,2]]-V2[A[:,0]])
    for k in range(3):np.add.at(N,A[:,k],g)
    N/=np.linalg.norm(N,axis=1,keepdims=True);p.push(V2,N,V[:,:2],F,'#f0efe9',0,.45,0,0,(0,0,0),(0,0,0))
# ---------- your own arms, from the same MakeHuman body as the golfers
def arms():
    import human,mh
    from human import W as WW,BONES
    h=human.Human(sex='male',race='caucasian',muscle='average')
    for sd in 'LR':
        ix=[BONES.index('fore'+sd),BONES.index('hand'+sd)];F=[f for f in h.BF if WW[f][:,ix].sum(1).min()>.5];used=sorted({i for f in F for i in f});mp={v:i for i,v in enumerate(used)};P=h.P[used];j=h.j;pal=(j(f'finger3-1.{sd}')+j(f'finger2-1.{sd}')+j(f'finger4-1.{sd}'))/3;g0=pal+h.PN[sd]*.030;ax=j(f'finger2-1.{sd}')-j(f'finger5-1.{sd}');ax/=np.linalg.norm(ax);wr=j(f'wrist.{sd}');z=wr-g0;z-=ax*(z@ax);z/=np.linalg.norm(z);x=np.cross(ax,z);M=np.stack([x,ax,z]);el=j(f'lowerarm01.{sd}')
        b=bmesh.new();vs=[b.verts.new(q) for q in P];[b.faces.new([vs[mp[i]] for i in f]) for f in F];b.normal_update();bmesh.ops.triangulate(b,faces=b.faces[:]);b.verts.index_update()
        V=np.array([v.co for v in b.verts]);N=np.array([v.normal for v in b.verts]);T=[[v.index for v in f.verts] for f in b.faces];b.free()
        t=np.clip(((V-wr)@(el-wr))/((el-wr)@(el-wr)),0,1);skin=srgb('#cf9a7b');red=srgb('#b9705a');r=np.random.default_rng(3);C=np.tile(skin,(len(V),1))
        for f in range(1,6):
            for k in(1,2,3):
                q=j(f'finger{f}-{k}.{sd}');d=np.linalg.norm(V-q,axis=1);w=np.clip(1-d/.02,0,1)[:,None]*.45;C=C*(1-w)+red*w
        n_=np.sin(V[:,0]*140+V[:,2]*90)*np.sin(V[:,1]*110-V[:,2]*70);C*=(1+.05*n_)[:,None];C*=(1-.10*np.clip((N@(-h.PN[sd])),0,1)*(t>0))[:,None]
        p=Prop('arm'+sd);U=np.c_[(V-g0)@x,(V-g0)@z];p.push((V-g0)@M.T,N@M.T,U,T,np.array([[.0,0,0]]),0,.62,0,0,(0,0,0),(0,0,0));p.C[-1][:,:3]=C
        e=(el-wr)/np.linalg.norm(el-wr);L=np.linalg.norm(el-wr);c=lambda s:M@(wr+e*s-g0)
        # polo cuffless sleeve is out of view; a plain watch on the left wrist
        if sd=='L':
            ct=M@(wr+e*.035-g0);ez=M@e;up=-(M@h.PN[sd]);up-=ez*(up@ez);up/=np.linalg.norm(up);sx=np.cross(up,ez);pts=[]
            loc=((V-wr)@e>.02)&((V-wr)@e<.05);Q=((V[loc]-g0)@M.T)-ct;ru=np.abs(Q@up).max()+.0025;rs=np.abs(Q@sx).max()+.0025
            m=22;VV=[];NN=[];FF=[]
            for i in range(m+1):
                a=2*pi*i/m;d=up*math.cos(a)*ru+sx*math.sin(a)*rs;nn=up*math.cos(a)/ru+sx*math.sin(a)/rs;nn/=np.linalg.norm(nn)
                for s_ in(-.011,.011):VV.append(ct+d+ez*s_);NN.append(nn)
            FF=[t_ for i in range(m) for t_ in((i*2,i*2+1,i*2+3),(i*2,i*2+3,i*2+2))];p.push(VV,NN,np.zeros((len(VV),2)),FF,'#1b1d1f',0,.55,0,0,(0,0,0),(0,0,0));R=np.stack([sx,up,ez],1)
            q=Prop('w');q.box(.036,.010,.042,(0,ru+.004,0),col='#0c0d0e',rough=.12,bev=.004);q.box(.030,.002,.036,(0,ru+.0096,0),col='#10222c',rough=.05,bev=0);p.push(np.concatenate(q.V)@R.T+ct,np.concatenate(q.N)@R.T,np.concatenate(q.U),np.concatenate(q.F),np.array([[0,0,0]]),0,.15,0,0,(0,0,0),(0,0,0));p.C[-1][:,:3]=np.concatenate(q.C)[:,:3]
        ALL['arm'+sd]=p
arms()
