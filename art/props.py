from pb import *
ALL={}
def prop(f):
    p=Prop(f.__name__);f(p);ALL[f.__name__]=p;return f
CED='#a27e5c';CED2='#8f6c4b';DKW='#5f4937';BRZ='#25272a';GRN='#1f3d2e';CRM='#d9d2c0';STL='#c9ccce';BLK='#17191a';RED='#a62a22'
pi=math.pi
def frame(p,off=(0,0,0),ry=0.):p.M=rotm((0,ry,0));p.off=np.array(off,float)
def window(p,x,y,z,w,h,nx=2,ny=2,face=-1,fr=.07,col=BRZ):
    """framed window in a wall facing -z (or +z)"""
    s=face;p.box(w,h,.05,(x,y,z+s*.01),col='#20303a',rough=.06,metal=.0,emit=1,bev=0,sub=0)
    for sx in(-1,1):p.box(fr,h+2*fr,.14,(x+sx*(w/2+fr/2),y,z+s*.03),col=col,rough=.5)
    for sy in(-1,1):p.box(w+2*fr,fr,.14,(x,y+sy*(h/2+fr/2),z+s*.03),col=col,rough=.5)
    for i in range(1,nx):p.box(.045,h,.09,(x-w/2+w*i/nx,y,z+s*.035),col=col,rough=.5,bev=.004)
    for i in range(1,ny):p.box(w,.045,.09,(x,y-h/2+h*i/ny,z+s*.035),col=col,rough=.5,bev=.004)
    p.box(w+.3,.06,.22,(x,y-h/2-fr-.03,z+s*.07),col=DKW,layer=TIMBER,turn=True)
def slab(p,L,S,y,z,a,th=.20,edge=DKW,off=(0,0,0),ry=0.,x=0.):
    """one roof slope: length L along x, slope length S falling toward +z from (y,z) at the ridge"""
    frame(p,off,ry);cy,cz=y-math.sin(a)*S/2,z+math.cos(a)*S/2;p.box(L,th*.5,S,(x,cy+th*.25,cz),(a,0,0),col='#ffffff',layer=ROOF,rough=1.,bev=.01);p.box(L-.1,th*.5,S-.06,(x,cy-th*.25,cz),(a,0,0),col=CED,layer=DECK,bev=.01)
    ey,ez=y-math.sin(a)*S,z+math.cos(a)*S;p.box(L+.02,.24,.06,(x,ey,ez+.02),col=edge,layer=TIMBER,turn=True)
    for sx in(-1,1):p.box(.07,.26,S+.04,(x+sx*(L/2+.02),cy,cz),(a,0,0),col=edge,layer=TIMBER,turn=False)
def gable(p,L,half,y,a,over=.7,off=(0,0,0),ry=0.):
    S=(half+over)/math.cos(a);yr=y+half*math.tan(a)+.12
    for k in(0,1):slab(p,L,S,yr,0,a,off=off,ry=ry+k*pi)
    frame(p,off,ry);p.box(L+.1,.10,.34,(0,yr+.10,0),col='#6f6a64',layer=ROOF,bev=.03);return yr
def gwall(p,half,y0,y1,yr,z,th=.18,**k):p.extrude([(-half,y0),(half,y0),(half,y1),(0,yr),(-half,y1)],th,(0,0,z),**k)
@prop
def lodge(p):
    a=math.radians(38);F=pi/2
    # great hall, gable to the range
    H=4.3;hw=6.2;D=13;yr=H+hw*math.tan(a)
    for sx in(-1,1):p.box(.3,H,D,(sx*(hw-.15),H/2,D/2),col=CED,layer=SIDING);p.box(.42,1.1,D+.1,(sx*(hw-.12),.55,D/2),col='#fff',layer=STONE)
    p.extrude([(-hw,0),(hw,0),(hw,H),(0,yr),(-hw,H)],.25,(0,0,D),col=CED,layer=SIDING)
    # glazed front
    p.extrude([(-hw+.2,2.9),(hw-.2,2.9),(hw-.2,H-.05),(0,yr-.35),(-hw+.2,H-.05)],.06,(0,0,.16),col='#20303a',rough=.05,emit=1)
    p.box(2*hw,3.0,.3,(0,1.5,.16),col='#fff',layer=STONE)
    for x in(-4.1,4.1):window(p,x,1.62,.0,2.6,1.7,3,2)
    p.box(2.5,2.6,.12,(0,1.3,-.02),col=DKW,layer=TIMBER)
    for sx in(-1,1):p.box(1.0,2.2,.06,(sx*.56,1.2,-.10),col='#20303a',rough=.06,emit=1,bev=.0);p.box(.12,2.4,.08,(sx*1.12,1.25,-.12),col=CED2,layer=TIMBER);p.box(.10,2.4,.08,(sx*.07,1.25,-.12),col=CED2,layer=TIMBER);p.box(1.1,.14,.08,(sx*.56,.10,-.12),col=CED2,layer=TIMBER,turn=True);p.box(1.1,.12,.08,(sx*.56,2.38,-.12),col=CED2,layer=TIMBER,turn=True);p.cyl(.014,.014,.5,(sx*.17,1.2,-.19),col=STL,rough=.3,metal=.9,seg=8)
    for x in(-hw+.2,-4.1,-2.05,0,2.05,4.1,hw-.2):h=yr-.35-abs(x)*math.tan(a);p.box(.26 if x==0 else .2,h-2.9+.1,.34,(x,2.9+(h-2.9)/2,.04),col=DKW,layer=TIMBER)
    for y in(2.95,4.35,6.1):w=2*min(hw,(yr-y)/math.tan(a));p.box(w,.26 if y<4 else .16,.36 if y<4 else .28,(0,y,.02),col=DKW,layer=TIMBER,turn=True)
    # roof and the timber truss under its overhang
    for k in(0,1):
        S=(hw+1.0)/math.cos(a);slab(p,D+2.6,S,yr+.14,0,a,.24,off=(0,0,D/2-.55),ry=(1 if k else -1)*F)
    frame(p,(0,0,D/2-.55),F);p.box(D+2.7,.12,.4,(0,yr+.24,0),col='#6f6a64',layer=ROOF,bev=.03);frame(p)
    z=-1.55
    for sx in(-1,1):L=(hw+.6)/math.cos(a);p.box(L,.30,.24,(sx*(hw+.6)/2,yr-.22-(hw+.6)/2*math.tan(a),z),(0,0,-sx*a),col=DKW,layer=TIMBER,turn=True)
    p.box(9.2,.28,.24,(0,yr-3.85,z),col=DKW,layer=TIMBER,turn=True);p.box(.28,3.7,.24,(0,yr-2.1,z),col=DKW,layer=TIMBER)
    for sx in(-1,1):p.box(2.9,.2,.2,(sx*1.25,yr-2.75,z),(0,0,sx*.72),col=DKW,layer=TIMBER,turn=True);p.box(.34,5.2,.34,(sx*(hw-.2),2.6+.3,z),col=DKW,layer=TIMBER);p.box(.95,1.5,.95,(sx*(hw-.2),.75,z),col='#fff',layer=STONE,bev=.03);p.box(1.08,.12,1.08,(sx*(hw-.2),1.55,z),col='#b7ad9c',layer=CONC)
    # chimney
    p.box(1.9,yr+2.1,1.5,(-hw-.5,(yr+2.1)/2,5.2),col='#fff',layer=STONE,bev=.04);p.box(2.2,.2,1.8,(-hw-.5,yr+2.2,5.2),col='#b7ad9c',layer=CONC,bev=.03);p.box(1.1,.5,.8,(-hw-.5,yr+2.5,5.2),col='#4a3a33',layer=CONC)
    # wings
    for x0,x1,z0,dp,h in((-19,-hw,2.4,8.6,3.3),(hw,12.2,1.6,8.6,3.3)):
        w=x1-x0;cx=(x0+x1)/2;p.box(w,h,.25,(cx,h/2,z0),col=CED,layer=SIDING);p.box(w+.04,1.0,.36,(cx,.5,z0),col='#fff',layer=STONE);p.box(w,h,.25,(cx,h/2,z0+dp),col=CED,layer=SIDING);e=x0 if x0<0 else x1;b=math.radians(33);yr2=h+dp/2*math.tan(b)
        frame(p,(e-(.12 if e>0 else -.12),0,z0+dp/2),F);gwall(p,dp/2,0,h,yr2,0,.25,col=CED,layer=SIDING);p.box(dp+.1,1.0,.36,(0,.5,0),col='#fff',layer=STONE);frame(p)
        gable(p,w+(.8),dp/2,h,b,.75,off=(cx+(.4 if e>0 else -.4),0,z0+dp/2))
        frame(p)
        if x0<0:
            for x in(-17,-14.2,-11.4,-8.6):window(p,x,1.85,z0-.13,1.9,1.5,2,2)
            for x in(-15.6,-10):  # dormers
                frame(p,(x,0,z0+1.6));p.box(2.1,1.5,2.4,(0,h+1.05,.9),col=CED,layer=SIDING);window(p,0,h+1.15,-.32,1.3,.95,2,1);S=1.75
                for k in(-1,1):p.box(3.2,.12,1.62,(k*.62,h+2.28,.55),(0,0,0),col='#fff',layer=ROOF,bev=.01) if False else None
                frame(p);
                for k in(0,1):slab(p,3.3,1.62,h+2.75,0,math.radians(36),.14,off=(x,0,z0+2.2),ry=(1 if k else -1)*F)
                frame(p,(x,0,z0+1.58));p.extrude([(-1.05,h+1.75),(1.05,h+1.75),(0,h+2.55)],.1,(0,0,-.28),col=CED,layer=SIDING);frame(p)
        else:
            window(p,10.4,1.75,z0-.13,2.1,1.6,2,2);p.box(1.3,2.35,.12,(7.9,1.18,z0-.14),col=BRZ,rough=.5);p.box(1.04,2.1,.08,(7.9,1.14,z0-.20),col='#20303a',rough=.06,emit=1,bev=0);p.cyl(.014,.014,.6,(8.28,1.15,z0-.28),col=STL,rough=.3,metal=.9,seg=8)
    # covered porch along both wings
    for x0,x1,z0 in((-19.4,-hw-.6,2.4),(hw+.6,12.8,1.6)):
        w=x1-x0;cx=(x0+x1)/2;z1=z0-2.7;p.box(w,.14,3.0,(cx,2.98,z0-1.25),(-.14,0,0),col='#fff',layer=ROOF);p.box(w-.1,.05,2.9,(cx,2.88,z0-1.25),(-.14,0,0),col=CED,layer=DECK);p.box(w,.24,.16,(cx,2.60,z1+.16),col=DKW,layer=TIMBER,turn=True);n=max(2,int(round(w/3.3))+1)
        for i in range(n):
            x=x0+.2+(w-.4)*i/(n-1);p.box(.2,1.8,.2,(x,1.75,z1+.16),col=DKW,layer=TIMBER);p.box(.52,.9,.52,(x,.45,z1+.16),col='#fff',layer=STONE,bev=.02);p.box(.6,.07,.6,(x,.93,z1+.16),col='#b7ad9c',layer=CONC)
            for sx in(-1,1):
                if x0<x+sx*.4<x1:p.box(.6,.1,.1,(x+sx*.24,2.33,z1+.16),(0,0,-sx*.8),col=DKW,layer=TIMBER,turn=True)
        p.box(w+.3,.08,3.0,(cx,.03,z0-1.35),col='#a99f8f',layer=STONE,bev=.01,top=STONE)
    p.box(2*hw+.6,.08,2.6,(0,.035,-1.1),col='#a99f8f',layer=STONE,top=STONE)
    # lanterns
    for x in(-1.75,1.75,7.05):z=-.08 if x<7 else 1.4;p.box(.16,.3,.16,(x,2.05,z-.12),col=BRZ,rough=.5);p.box(.12,.2,.17,(x,2.05,z-.12),col='#ffe2a8',emit=1,bev=0);p.box(.2,.05,.2,(x,2.23,z-.12),col=BRZ,rough=.5)
@prop
def planter(p):
    p.box(1.3,.5,.5,(0,.25,0),col=CED2,layer=DECK,bev=.015);p.box(1.36,.05,.56,(0,.5,0),col=DKW,layer=TIMBER,turn=True);p.box(1.2,.04,.4,(0,.49,0),col='#2a2019',layer=ASPH);r=np.random.default_rng(2)
    for i in range(46):
        x,z=r.uniform(-.56,.56),r.uniform(-.18,.18);h=r.uniform(.16,.34);a=r.uniform(0,6.28);c=['#4c6b2e','#5d7d38','#3f5c28'][i%3]
        for k in range(3):b=a+k*2.1;p.sheet([(x,.5,z),(x+.05*math.cos(b),.5+h*.55,z+.05*math.sin(b)-.02),(x+.11*math.cos(b),.5+h,z+.11*math.sin(b)),(x+.05*math.cos(b),.5+h*.5,z+.05*math.sin(b)+.03)],double=True,col=c,rough=.8)
        if i%2:p.sph(r.uniform(.022,.036),(x+.05*math.cos(a),.52+h,z+.05*math.sin(a)),6,4,(1,.6,1),col=['#d9d3e6','#8a4f9e','#e8e4da','#b8425a'][i%4],rough=.8)
@prop
def bench(p):
    for i in range(4):p.box(1.8,.035,.095,(0,.45,-.16+i*.108),col=CED,layer=TIMBER,turn=True)
    for i in range(3):p.box(1.8,.095,.03,(0,.62+i*.115,.235+i*.022),(.18,0,0),col=CED,layer=TIMBER,turn=True)
    for x in(-.72,.72):p.tube([(x,0,-.2),(x,.43,-.2),(x,.43,.2),(x,.92,.32)],.02,8,col=BRZ,rough=.5,metal=.3);p.tube([(x,.42,.19),(x,0,.26)],.02,8,col=BRZ,rough=.5,metal=.3)
# ---------- golfers' side
def bag(p,x,z,c1,c2,ry=0.):
    frame(p,(x,0,z),ry);a=-.24;R=rotm((a,0,0))
    pr=[(0,.04),(.118,.04),(.125,.06),(.122,.35),(.116,.6),(.124,.80),(.128,.84),(.112,.85),(.105,.80),(0,.78)];p.lathe(pr,18,(0,0,.02),(a,0,0),col=c1,layer=0,rough=.8);p.cyl(.129,.129,.05,(0,.80*math.cos(a),.02+.80*math.sin(a)),(a,0,0),col=BLK,rough=.6,seg=18,cap=False)
    for y,h,w,d in((.27,.30,.17,.07),(.58,.20,.15,.05)):v=R@np.array([0,y,-.135]);p.box(w,h,d,(v[0],v[1],v[2]+.02),(a,0,0),col=c2,rough=.8,bev=.02)
    for sx in(-1,1):p.box(.05,.34,.13,tuple(R@np.array([sx*.125,.33,0])+np.array([0,0,.02])),(a,0,0),col=c2,rough=.8,bev=.018);p.tube([(sx*.05,.72,-.24),(sx*.17,.02,-.52)],.007,6,col=STL,rough=.35,metal=.8)
    p.tube([(.09,.72,-.05),(.2,.62,.0),(.2,.35,.03),(.1,.24,-.0)],.018,6,col=BLK,rough=.8)
    r=np.random.default_rng(int(abs(x*37+z*91))+3)
    for i in range(9):
        q=np.array([r.uniform(-.075,.075),.8,r.uniform(-.075,.075)]);L=r.uniform(.17,.34);t=R@(q+np.array([q[0]*.5,L,q[2]*.5]));b=R@q;p.tube([b+[0,0,.02],t+[0,0,.02]],.0055,5,col=STL,rough=.3,metal=.9)
        if i<3:p.sph(.05,tuple(t+[0,.02,.02]),10,6,(.8,1.1,1.25),col=[c1,BLK,c2][i],rough=.7)
        else:p.box(.018,.05,.075,tuple(t+[0,.015,-.01]),(a+.4,r.uniform(-1,1),0),col='#b9bdc0',rough=.28,metal=.9,bev=.006)
    frame(p)
for nm,c1,c2 in(('bag0','#20334f','#c9ccd0'),('bag1','#1c1d1f','#8c2a22'),('bag2','#e3e1da','#2c5a45')):
    q=Prop(nm);bag(q,0,0,c1,c2);ALL[nm]=q
def mat(p,new):
    p.box(2.5,.035,2.2,(1.5,.018,1.3),col='#1d1f1f',layer=TURF,rough=1.,bev=.006);g='#5f8a4c' if new else '#667a4c';p.box(1.5,.022,1.6,(1.85,.045,1.25),col=g,layer=TURF,bev=.005)
    if new:p.box(.62,.022,1.6,(.72,.045,1.25),col='#7ba35c',layer=TURF,bev=.005);p.box(.045,.024,1.6,(1.06,.045,1.25),col='#e8e8e0',layer=TURF,bev=.003)
    for z in(.55,1.95):p.box(1.5,.024,.03,(1.85,.045,z),col='#e8e8e0',layer=TURF,bev=.002) if new else None
    p.cyl(.011,.016,.05,(1.94,.078,.95),col='#d8682e',rough=.7,seg=8)
    # rubber ball tray with range balls
    p.box(.46,.02,.34,(2.58,.06,.62),col=BLK,rough=.8);r=np.random.default_rng(5)
    for sx,sz,w,d in((0,-.16,.46,.025),(0,.16,.46,.025),(-.22,0,.025,.34),(.22,0,.025,.34)):p.box(w,.075,d,(2.58+sx,.09,.62+sz),col=BLK,rough=.8,bev=.008)
    for i in range(17):x=-.17+(i%6)*.068;z=-.105+(i//6)*.1;p.sph(.0214,(2.58+x+r.uniform(-.01,.01),.092,.62+z+r.uniform(-.015,.015)),10,7,col='#e9e8e2',rough=.35)
@prop
def matold(p):mat(p,0)
@prop
def matnew(p):mat(p,1)
@prop
def divider(p):  # between bays: slatted timber panel in a bronze frame
    for z in(.35,2.65):p.box(.07,1.02,.07,(0,.51,z),col=BRZ,rough=.5,metal=.3)
    p.box(.07,.05,2.37,(0,1.02,1.5),col=BRZ,rough=.5,metal=.3);p.box(.05,.04,2.3,(0,.14,1.5),col=BRZ,rough=.5,metal=.3)
    for i in range(7):p.box(.028,.085,2.26,(0,.225+i*.112,1.5),col=CED,layer=TIMBER,bev=.005,uoff=(i*.13,i*.31))
@prop
def curb(p):  # front edge of the tee line, 3 m
    p.box(3.,.30,.14,(1.5,.08,-.12),col='#fff',layer=STONE,bev=.01);p.box(3.,.05,.24,(1.5,.255,-.12),col='#b7ad9c',layer=CONC,bev=.012)
@prop
def rail(p):  # bench rail behind the bays, 3 m
    p.box(3.,.05,.34,(1.5,.47,7.55),col=CED,layer=TIMBER,turn=True)
    for x in(.35,2.65):p.box(.09,.45,.3,(x,.22,7.55),col='#fff',layer=STONE)
def glulam(p,x,h,w=.2):
    for z in(-.35,5.4):p.box(w,h-.55,w,(x,.55+(h-.55)/2,z),col=CED2,layer=TIMBER);p.box(.5,.62,.5,(x,.31,z),col='#fff',layer=STONE,bev=.02);p.box(.58,.06,.58,(x,.65,z),col='#b7ad9c',layer=CONC)
@prop
def canopy(p):  # one 3 m unit of roof over the bays
    h=3.35;glulam(p,0,h)
    p.box(.18,.32,7.9,(0,h+.02,2.45),(.055,0,0),col=CED2,layer=TIMBER,turn=False);p.box(3.,.26,.16,(1.5,h-.12,-.35),col=CED2,layer=TIMBER,turn=True);p.box(3.,.26,.16,(1.5,h-.42,5.4),col=CED2,layer=TIMBER,turn=True)
    p.box(3.,.05,8.1,(1.5,h+.22,2.45),(.055,0,0),col=CED,layer=DECK,bev=0);p.box(3.,.10,8.3,(1.5,h+.31,2.45),(.055,0,0),col='#3c4144',rough=.55,metal=.4,bev=0)
    for i in range(6):p.box(.03,.045,8.3,(.25+i*.5,h+.38,2.45),(.055,0,0),col='#3c4144',rough=.55,metal=.4,bev=.004,sub=0)
    p.box(3.,.24,.07,(1.5,h+.52,-1.70),col=BRZ,rough=.5,metal=.3);p.box(3.,.12,.12,(1.5,h+.02,6.63),col=BRZ,rough=.5,metal=.3)
    for z in(.9,3.6):p.cyl(.09,.09,.05,(1.5,h+.20-.055*(z-2.45),z),col=BRZ,rough=.5,seg=14);p.cyl(.072,.072,.012,(1.5,h+.172-.055*(z-2.45),z),col='#fff0cf',emit=1,seg=14,ch=0)
@prop
def canopyend(p):
    h=3.35;glulam(p,0,h);p.box(.18,.32,7.9,(0,h+.02,2.45),(.055,0,0),col=CED2,layer=TIMBER);p.box(.08,.34,8.3,(.03,h+.28,2.45),(.055,0,0),col=BRZ,rough=.5,metal=.3)
@prop
def deck(p):  # upper floor, 3 m unit, floor at y=3.5
    p.box(3.,.12,7.2,(1.5,3.44,2.75),col='#b7b2a8',layer=CONC,bev=0);p.box(3.,.05,7.1,(1.5,3.35,2.75),col=CED,layer=DECK,bev=0);p.box(3.,.36,.1,(1.5,3.34,-.86),col=BRZ,rough=.5,metal=.3);p.box(3.,.36,.1,(1.5,3.34,6.36),col=BRZ,rough=.5,metal=.3);p.box(.2,.34,7.2,(0,3.16,2.75),col=CED2,layer=TIMBER);glulam(p,0,3.1)
    p.box(3.,.05,.05,(1.5,4.52,6.3),col=BRZ,rough=.5,metal=.3)
    for x in(0,1.5):p.box(.05,1.05,.05,(x,4.0,6.3),col=BRZ,rough=.5,metal=.3)
    for i in range(7):p.box(3.,.012,.012,(1.5,3.64+i*.12,6.3),col=STL,rough=.35,metal=.8,bev=0)
    for z in(.9,3.6):p.cyl(.072,.072,.012,(1.5,3.32,z),col='#fff0cf',emit=1,seg=14,ch=0)
    for x in(.0,1.5):p.box(.05,.05,1.3,(x,3.42,-1.45),(.12,0,0),col=BRZ,rough=.5,metal=.3)
    p.sheet([(0,3.36,-2.08),(3,3.36,-2.08),(3,3.5,-.9),(0,3.5,-.9)],double=True,col='#1c1e1f',layer=MESH,rough=.6)
@prop
def stairs(p):  # origin at the bottom front, climbs toward -z
    for i in range(18):p.box(1.4,.05,.32,(0,.195+i*.195,-i*.24),col=CED,layer=TIMBER,turn=True)
    for s in(-.74,.74):p.box(.06,.30,5.75,(s,1.75,-2.05),(.682,0,0),col=BRZ,rough=.5,metal=.3);p.tube([(s,1.05,.1),(s,4.5,-4.15)],.022,8,col=BRZ,rough=.5,metal=.3)
    for i in range(0,18,3):
        for s in(-.74,.74):p.box(.035,1.0,.035,(s,.70+i*.195,-i*.24),col=BRZ,rough=.5,metal=.3)
    for s in(-.7,.7):p.box(.12,3.4,.12,(s,1.7,-4.1),col=BRZ,rough=.5,metal=.3)
    p.box(1.6,.12,1.6,(0,3.44,-4.9),col='#b7b2a8',layer=CONC)
@prop
def screen(p):  # tracer screen on a post
    p.box(.06,1.18,.06,(0,.59,0),col=BRZ,rough=.4,metal=.5);p.box(.26,.02,.26,(0,.01,0),col=BRZ,rough=.4,metal=.5);p.box(.58,.38,.045,(0,1.32,0),(-.12,0,0),col='#101213',rough=.3,bev=.012);p.box(.12,.12,.06,(0,1.18,-.04),col=BRZ,rough=.4,metal=.5);p.sph(.045,(0,1.58,-.01),14,8,col='#1b1d1e',rough=.25)
# ---------- machines
@prop
def disp(p):
    W=2.36;D=1.14;H=2.12;g=GRN
    p.box(W+.12,.10,D+.12,(0,.05,0),col='#8f8a80',layer=CONC);p.box(W,.34,D,(0,.27,0),col=STL,layer=METAL,rough=.9,metal=.85)
    for sx in(-1,1):p.box(.09,H-.4,D,(sx*(W/2-.045),.44+(H-.4)/2,0),col=g,rough=.42,bev=.018);p.box(.012,H-.62,D-.2,(sx*(W/2+.003),.5+(H-.62)/2,0),col='#285040',rough=.42)
    p.box(W-.18,.62,.05,(0,.75,-D/2+.03),col=STL,layer=METAL,rough=.9,metal=.85)    # range side lower panel
    for sx in(-1,1):p.box(.05,1.02,.05,(sx*(W/2-.12),1.55,-D/2+.03),col=STL,layer=METAL,rough=.9,metal=.85)
    p.box(W-.18,.06,.06,(0,1.08,-D/2+.03),col=STL,layer=METAL,rough=.9,metal=.85);p.box(W-.18,.06,.06,(0,2.04,-D/2+.03),col=STL,layer=METAL,rough=.9,metal=.85);p.box(.045,.95,.05,(0,1.55,-D/2+.03),col=STL,layer=METAL,rough=.9,metal=.85)
    # loading hopper
    p.box(1.7,.03,.62,(0,.98,-D/2-.27),(.50,0,0),col=STL,layer=METAL,rough=.8,metal=.9)
    for sx in(-1,1):p.extrude([(-.02,.72),(.56,1.05),(.56,1.30),(-.02,1.10)],.03,(sx*.86,0,-D/2),(0,pi/2,0),col=STL,layer=METAL,rough=.8,metal=.9)
    p.box(1.76,.05,.05,(0,1.27,-D/2-.55),(.5,0,0),col=RED,rough=.45);p.box(1.7,.22,.03,(0,1.15,-D/2-.56),(-.1,0,0),col=STL,layer=METAL,rough=.8,metal=.9)
    # golfer side
    p.box(W-.18,1.62,.06,(0,1.25,D/2-.03),col=STL,layer=METAL,rough=.9,metal=.85);p.box(.52,.72,.05,(.68,1.42,D/2+.015),col='#1a1d1f',rough=.35,bev=.02);p.box(.40,.28,.02,(.68,1.60,D/2+.045),col='#7fc7e8',emit=.6,rough=.2,bev=.004);p.box(.16,.05,.05,(.60,1.32,D/2+.05),col='#2c3032',rough=.4)
    for i in range(6):p.box(.045,.032,.012,(.78+(i%2)*.06,1.36-(i//2)*.05,D/2+.045),col='#c9ccce',rough=.5,bev=.004)
    p.box(.50,.05,.03,(.68,1.13,D/2+.03),col='#c98f3c',rough=.5)
    p.box(.62,.50,.03,(-.45,1.0,D/2+.01),col='#111314',rough=.5);p.extrude([(-.30,0),(.0,.24),(.0,.30),(-.34,.04)],.50,(-.45,1.0,D/2+.30),(0,pi/2,0),col=STL,layer=METAL,rough=.6,metal=.95) if False else None
    p.box(.50,.02,.30,(-.45,1.10,D/2+.13),(.55,0,0),col=STL,layer=METAL,rough=.6,metal=.95);p.box(.70,.04,.42,(-.45,.62,D/2+.20),col=STL,layer=METAL,rough=.8,metal=.9);p.lathe([(0,0),(.13,0),(.165,.25),(.172,.255),(.160,.255),(.126,.012),(0,.012)],18,(-.45,.64,D/2+.20),col='#c9ccce',layer=METAL,rough=.7,metal=.9);p.cyl(.15,.14,.05,(-.45,.84,D/2+.20),col='#fff',layer=BALLS,rough=1.,seg=18)
    # head and roof
    p.box(W+.06,.36,D+.08,(0,H+.14,0),col=g,rough=.42,bev=.03);p.box(W+.22,.05,D+.26,(0,H+.345,0),col='#3c4144',rough=.5,metal=.5,bev=.02);p.box(W+.09,.02,D+.11,(0,H-.03,0),col='#c98f3c',rough=.4,metal=.4)
@prop
def silo(p):
    R=.78
    for a in(.785,2.356,3.927,5.498):x,z=math.cos(a)*R*.92,math.sin(a)*R*.92;p.box(.09,2.0,.09,(x,1.,z),col=STL,layer=METAL,rough=.9,metal=.85);p.box(.24,.04,.24,(x,.02,z),col=STL,layer=METAL,rough=.9,metal=.85)
    p.lathe([(.14,.75),(R,1.75),(R,4.1),(.16,4.62),(.16,4.72),(0,4.72)],28,col=STL,layer=METAL,rough=.95,metal=.9)
    for y in(1.78,2.55,3.32,4.08):p.lathe([(R,-.03),(R+.03,-.03),(R+.03,.03),(R,.03)],28,(0,y,0),col='#b7babd',layer=METAL,rough=.8,metal=.9)
    p.tube([(.10,.78,0),(.34,.62,0),(1.0,.62,0),(1.35,.80,0)],.12,12,col='#c98f3c',rough=.45)
    for s in(-.2,.2):p.tube([(s,.1,-R-.12),(s,4.2,-R-.12),(s,4.45,-R+.05)],.018,6,col=STL,rough=.5,metal=.8)
    for i in range(13):p.rod((-.2,.4+i*.3,-R-.12),(.2,.4+i*.3,-R-.12),.013,seg=6,col=STL,rough=.5,metal=.8)
    p.box(.02,1.2,.55,(0,3.1,-R-.0),(0,pi/2,0),col=GRN,rough=.5) if False else None
@prop
def bin(p):  # used ball crate with a tilted display
    for i in range(5):
        for z in(-.4,.4):p.box(1.2,.135,.03,(0,.09+i*.145,z),col=CED,layer=TIMBER,turn=True,uoff=(i*.2,z))
        for x in(-.59,.59):p.box(.03,.135,.78,(x,.09+i*.145,0),col=CED,layer=TIMBER,uoff=(i*.2,x))
    for x in(-.57,.57):
        for z in(-.38,.38):p.box(.07,.80,.07,(x,.40,z),col=DKW,layer=TIMBER)
    for x in(-.57,.57):p.box(.07,1.95,.07,(x,.975,.38),col=DKW,layer=TIMBER)
    p.box(1.34,.42,.05,(0,1.70,.38),col=DKW,layer=TIMBER,turn=True);p.box(1.1,.05,.74,(0,.60,0),(.10,0,0),col='#fff',layer=BALLS,bev=0);r=np.random.default_rng(3);cs=['#e8f531','#ff7a1f','#ff4f9a','#2f6fe0','#f4f4f0','#c9a2ff','#f4f4f0','#ffe14a']
    for i in range(34):x,z=r.uniform(-.5,.5),r.uniform(-.32,.32);p.sph(.0214,(x,.642-z*.10+r.uniform(0,.012),z),10,7,col=cs[i%8],rough=.32)
@prop
def washer(p):
    p.box(1.5,.12,1.0,(0,.06,0),col='#8f8a80',layer=CONC);p.box(1.42,1.15,.92,(0,.70,0),col=STL,layer=METAL,rough=.8,metal=.9,bev=.02);p.box(1.48,.06,.98,(0,1.30,0),col=GRN,rough=.45,bev=.02);p.cyl(.36,.36,.05,(-.22,.74,-.47),(pi/2,0,0),col='#8ea9b4',rough=.1,seg=28)
    p.lathe([(.35,0),(.42,.0),(.43,.04),(.40,.07),(.35,.06)],28,(-.22,.74,-.52),(pi/2,0,0),col=STL,rough=.3,metal=.95);p.box(.3,.5,.03,(.48,.82,-.47),col='#1a1d1f',rough=.35,bev=.012);p.cyl(.035,.035,.03,(.42,.95,-.50),(pi/2,0,0),col='#3f9a54',rough=.4,emit=.4);p.cyl(.035,.035,.03,(.54,.95,-.50),(pi/2,0,0),col=RED,rough=.4);p.cyl(.05,.05,.03,(.48,.72,-.50),(pi/2,0,0),col=STL,rough=.3,metal=.9)
    p.tube([(-.72,1.05,0),(-1.0,1.10,0),(-1.35,1.25,0),(-1.7,1.25,0)],.09,12,col='#c98f3c',rough=.45);p.tube([(.72,.3,.2),(.95,.25,.2),(.98,.02,.2)],.035,8,col='#3a5f8f',rough=.6)
@prop
def station(p):  # drop-off hopper out on the range
    for x in(-.8,.8):
        for z in(-.62,.62):p.box(.11,2.5 if z>0 else .95,.11,(x,1.25 if z>0 else .47,z),col=DKW,layer=TIMBER)
    for i in range(5):p.box(1.7,.15,.04,(0,.12+i*.165,-.62),col=CED,layer=TIMBER,turn=True,uoff=(i*.2,0));p.box(1.7,.15,.04,(0,.12+i*.165,.62),col=CED,layer=TIMBER,turn=True,uoff=(i*.3,0));p.box(.04,.15,1.2,(-.82,.12+i*.165,0),col=CED,layer=TIMBER,uoff=(i*.1,0));p.box(.04,.15,1.2,(.82,.12+i*.165,0),col=CED,layer=TIMBER,uoff=(i*.4,0))
    p.lathe([(.18,.42),(.98,.86),(1.02,.93),(.98,.94)],4,(0,0,0),(0,pi/4,0),col=STL,layer=METAL,rough=.8,metal=.9,smooth=False);p.box(1.15,.05,1.0,(0,.70,0),col='#fff',layer=BALLS,bev=0)
    for sx in(-1,1):p.box(1.12,.05,1.75,(sx*.50,2.62,0),(0,0,-sx*.42),col='#fff',layer=ROOF,bev=.008);p.box(1.1,.03,1.7,(sx*.50,2.58,0),(0,0,-sx*.42),col=CED,layer=DECK)
    for x in(-.8,.8):p.box(.11,1.45,.11,(x,1.7,-.62),col=DKW,layer=TIMBER)
    for z in(-.62,.62):p.box(1.8,.12,.1,(0,2.36,z),col=DKW,layer=TIMBER,turn=True)
    p.tube([(-.3,.45,0),(-.9,.36,0),(-4.95,.36,0)],.10,12,col='#c98f3c',rough=.45)
@prop
def pipe(p):p.tube([(0,0,0),(0,0,-.5),(0,0,-1)],.10,12,col='#c98f3c',rough=.45,capends=False);p.lathe([(.10,-.04),(.118,-.04),(.118,.04),(.10,.04)],14,(0,0,-.5),(pi/2,0,0),col='#8a6430',rough=.5)
@prop
def pole(p):  # net pole, 13 m
    p.lathe([(.13,-.6),(.13,0),(.115,4),(.09,9),(.07,13),(0,13)],10,col='#2c3130',rough=.5,metal=.4);p.lathe([(.24,-.4),(.24,.12),(.16,.20)],14,col='#b7b2a8',layer=CONC)
@prop
def flood(p):
    p.lathe([(.26,-.5),(.26,0),(.20,6),(.14,13),(.11,18.6),(0,18.6)],14,col='#8f9598',layer=METAL,rough=.8,metal=.8);p.lathe([(.42,-.4),(.42,.3),(.30,.42)],18,col='#b7b2a8',layer=CONC);p.box(.14,.14,3.0,(.12,18.2,0),col='#4a4f52',rough=.5,metal=.6);p.box(.14,.14,3.0,(.12,17.4,0),col='#4a4f52',rough=.5,metal=.6)
    for y in(17.45,18.3):
        for k in range(4):z=-1.12+k*.75;p.box(.16,.42,.62,(.30,y,z),(0,0,-.42),col='#33383a',rough=.4,metal=.6,bev=.02);p.box(.012,.35,.54,(.385,y-.035,z),(0,0,-.42),col='#fff6da',emit=1,rough=.2,bev=0)
@prop
def yard(p):  # yardage board frame, face 1 m wide centred at y=1.02
    for x in(-.42,.42):p.box(.09,1.42,.09,(x,.62,0),col=DKW,layer=TIMBER)
    p.box(1.12,.72,.05,(0,1.02,0),col=CED,layer=DECK);p.box(1.24,.07,.10,(0,1.42,0),col=DKW,layer=TIMBER,turn=True)
@prop
def flagp(p):p.cyl(.011,.013,2.5,(0,1.25,0),col='#efe9d8',rough=.4,seg=8);p.cyl(.06,.06,.01,(0,.012,0),col='#0a0a0a',seg=14)
@prop
def rope(p):  # low timber post fence, 4 m
    p.box(.13,1.05,.13,(0,.42,0),col=CED2,layer=TIMBER,bev=.015);p.box(.17,.05,.17,(0,.96,0),col=DKW,layer=TIMBER)
    for y in(.42,.78):p.box(.06,.12,4.0,(0,y,-2.),col=CED,layer=TIMBER)
@prop
def dock(p):
    p.box(2.2,.10,22,(0,.55,-11),col='#8d8272',layer=DECK,turn=True,bev=.01);p.box(7,.10,2.6,(-2.4,.55,-21),col='#8d8272',layer=DECK)
    for i in range(6):
        for x in(-1.05,1.05):p.cyl(.12,.13,3.4,(x,-.5,-1.5-i*3.9),col='#6a5a48',layer=TIMBER,seg=8)
    for x in(-5.6,-3.4):p.cyl(.12,.13,3.6,(x,-.4,-22),col='#6a5a48',layer=TIMBER,seg=8)
@prop
def boat(p):  # small sailboat, bow toward -z
    secs=[(-3.4,.02,.95,.55),(-2.6,.42,.85,.18),(-1.3,.86,.78,.0),(.3,1.02,.74,-.05),(1.9,.98,.76,.02),(3.0,.80,.80,.16)];V=[];F=[];n=9
    for z,w,t,b in secs:
        for k in range(n):a=-pi/2+pi*k/(n-1);V.append((w*math.sin(a)*(1 if abs(math.sin(a))>.98 else .96),b+(t-b)*(1-abs(math.cos(a))**.7),z))
    for i in range(len(secs)-1):
        for k in range(n-1):q=i*n+k;F+=[(q,q+n,q+n+1),(q,q+n+1,q+1)]
    V=np.array(V);N=V*np.array([1,.6,0])-np.array([0,.55,0]);N/=np.linalg.norm(N,axis=1,keepdims=True);p.push(V,N,V[:,:2],F,'#f0efe9',0,.25,0,0,(0,0,0),(0,0,0));m=len(secs)*n
    dk=[(V[i*n][0],V[i*n][1],V[i*n][2]) for i in range(6)]+[(V[i*n+n-1][0],V[i*n+n-1][1],V[i*n+n-1][2]) for i in range(5,-1,-1)];c=np.array(dk);p.push(c,np.tile((0,1.,0),(12,1)),c[:,[0,2]],[(0,i,i+1) for i in range(1,11)],CED,DECK,.8,0,0,(0,0,0),(0,0,0));t0=V[5*n:6*n];p.push(t0,np.tile((0,0,1.),(n,1)),t0[:,:2],[(0,i,i+1) for i in range(1,n-1)],'#24405e',0,.3,0,0,(0,0,0),(0,0,0))
    p.box(1.1,.34,2.1,(0,.95,-.5),col='#f0efe9',rough=.3,bev=.06);p.cyl(.04,.05,8.6,(0,5.0,-.9),col='#d8dadb',rough=.3,metal=.7,seg=8);p.rod((0,1.55,-.9),(0,1.5,2.6),.035,col='#d8dadb',rough=.3,metal=.7)
    g=6;
    for (A,B,C_,bl) in(((0,9.1,-.85),(0,1.65,-.82),(0,1.6,2.5),.45),((0,8.2,-1.0),(0,1.1,-3.2),(0,1.4,-1.0),-.38)):
        A,B,C_=map(np.array,(A,B,C_));pts=[];uv=[];f=[]
        for i in range(g+1):
            for j in range(g+1):u=i/g;w=j/g;q=A*(1-u)+(B*(1-w)+C_*w)*u;q=q+np.array([bl*math.sin(pi*w)*math.sin(pi*u*.9),0,0]);pts.append(q);uv.append((w,u))
        for i in range(g):
            for j in range(g):k=i*(g+1)+j;f+=[(k,k+g+1,k+g+2),(k,k+g+2,k+1)]
        for s_ in(1,-1):p.push(pts,np.tile((s_*1.,0,0),(len(pts),1)),uv,f if s_>0 else [t[::-1] for t in f],'#f7f5ee',0,.9,0,0,(0,0,0),(0,0,0))
@prop
def rock(p):
    r=np.random.default_rng(6);n=11;m=16;ph=r.uniform(0,6.28,(8,3));k_=r.normal(0,1.9,(8,3));V=[];
    for i in range(n+1):
        for j in range(m+1):t=pi*i/n;a=2*pi*(j%m)/m;d=np.array([math.sin(t)*math.cos(a),math.cos(t),math.sin(t)*math.sin(a)]);q=1+sum(.10*math.sin(k_[k]@d*1.6+ph[k,0]) for k in range(8));q=round(q*7)/7*.45+q*.55;V.append(d*q*np.array([1,.68,.85]))
    V=np.array(V);F=[(i*(m+1)+j,i*(m+1)+j+1,(i+1)*(m+1)+j+1) for i in range(n) for j in range(m)]+[(i*(m+1)+j,(i+1)*(m+1)+j+1,(i+1)*(m+1)+j) for i in range(n) for j in range(m)];N=np.zeros_like(V)
    for f in F:a,b,c=V[list(f)];g=np.cross(b-a,c-a);g=g if g@(a+b+c)>0 else -g;N[list(f)]+=g
    for i in range(n+1):s_=N[i*(m+1)]+N[i*(m+1)+m];N[i*(m+1)]=s_;N[i*(m+1)+m]=s_
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;p.push(V,N,np.c_[np.arange(len(V))%(m+1)/m*4,V[:,1]*1.2],F,'#8f8a80',CONC,1.,0,0,(0,0,0),(0,0,0))
