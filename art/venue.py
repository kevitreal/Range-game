# the clubhouse side: hitting bays with lounges, food and drink, lesson bay; and the drop-offs and robot picker
from pb import *
from gear import loft,rr
ALL={};pi=math.pi
def prop(f):p=Prop(f.__name__);f(p);ALL[f.__name__]=p;return f
def frame(p,off=(0,0,0),ry=0.):p.M=rotm((0,ry,0));p.off=np.array(off,float)
BRZ='#25272a';CED='#a27e5c';CED2='#8f6c4b';DKW='#5f4937';STL='#c9ccce';BLK='#17191a';GRA='#34383b';WHT='#e9e8e3';WARM='#ffe2b0';ORG='#c98f3c'
H=3.05  # height of the beams
def cush(p,w,h,d,at,rot=(0,0,0),col='#8c8a84',b=.05):p.box(w,h,d,at,rot,col=col,layer=TURF if False else PAINT,rough=1.,bev=b)
# ---------- hitting bay, 3 m wide unit. mat z .2-2.4, lounge z 3-5.9, walkway z 5.9-8.2
def post(p,x,z,h=H):p.box(.15,h,.15,(x,h/2,z),col=BRZ,rough=.45,metal=.4,bev=.012);p.box(.26,.05,.26,(x,.05,z),col=BRZ,rough=.45,metal=.4)
@prop
def bay(p):
    p.box(3.,.05,2.95,(1.5,.022,4.42),col='#a07850',layer=DECK,bev=0,turn=True);p.box(3.,.045,2.4,(1.5,.018,7.08),col='#b9b2a6',layer=CONC,bev=0);p.box(3.,.052,.05,(1.5,.024,2.93),col=BRZ,rough=.5,metal=.4)
    post(p,0,3.0);post(p,0,8.2)
    # the frame stops right above the ball, so every shot leaves under open sky
    p.box(.16,.30,8.05,(0,H+.13,4.575),col=BRZ,rough=.45,metal=.4,bev=.012);p.box(.13,.012,7.7,(0,H-.025,4.5),col=CED,layer=TIMBER,bev=0)
    p.box(3.,.26,.12,(1.5,H+.15,.62),col=BRZ,rough=.45,metal=.4);p.box(2.9,.022,.03,(1.5,H+.03,.57),col=WARM,emit=1,bev=0);p.box(3.,.20,.12,(1.5,H+.12,3.0),col=BRZ,rough=.45,metal=.4);p.box(3.,.20,.12,(1.5,H+.12,8.2),col=BRZ,rough=.45,metal=.4)
    # low glass and timber screen between lounges
    p.box(.09,.10,2.3,(0,.10,4.3),col=BRZ,rough=.5,metal=.3);p.box(.09,.06,2.3,(0,1.16,4.3),col=DKW,layer=TIMBER)
    for i in range(8):p.box(.035,.105,2.26,(0,.215+i*.118,4.3),col=CED,layer=TIMBER,bev=.005,uoff=(i*.13,i*.31))
@prop
def slats(p):  # open timber slats over the lounge, before the roof is bought
    for i in range(15):p.box(3.,.15,.045,(1.5,H+.36,1.7+i*.47),col=CED,layer=TIMBER,turn=True,bev=.006,uoff=(i*.23,i*.4))
    p.box(3.,.03,.06,(1.5,H-.0,5.9),col=WARM,emit=.9,bev=0)
@prop
def roof(p):  # full roof, 3 m unit
    p.box(3.,.05,8.35,(1.5,H+.33,4.725),(.02,0,0),col='#e6b792',layer=DECK,bev=0,turn=True);p.box(3.,.12,8.5,(1.5,H+.44,4.725),(.02,0,0),col='#3c4144',rough=.55,metal=.4,bev=0)
    for i in range(6):p.box(.03,.05,8.5,(.25+i*.5,H+.52,4.725),(.02,0,0),col='#3c4144',rough=.55,metal=.4,bev=0,sub=0)
    p.box(3.,.30,.08,(1.5,H+.44,.44),col=BRZ,rough=.4,metal=.4);p.box(3.,.03,.02,(1.5,H+.33,.39),col='#fff0d2',emit=1,bev=0);p.box(3.,.34,.10,(1.5,H+.34,9.0),col=BRZ,rough=.4,metal=.4)
    for z in(1.2,4.4,7.1):p.cyl(.085,.085,.03,(1.5,H+.30,z),col=BRZ,rough=.5,seg=14);p.cyl(.066,.066,.012,(1.5,H+.282,z),col='#fff0cf',emit=1,seg=14,ch=0)
    # radiant heater over the sofa
    p.box(1.5,.09,.17,(1.55,H+.06,3.6),(.35,0,0),col=BLK,rough=.4,metal=.5);p.box(1.36,.012,.10,(1.55,H+.015,3.585),(.35,0,0),col='#ff9b6a',emit=.8,bev=0)
    for x in(1.0,2.1):p.cyl(.008,.008,.24,(x,H+.2,3.6),col=BLK,seg=6)
@prop
def bayend(p):  # closes either end of the row
    post(p,0,3.0);post(p,0,8.2);p.box(.16,.30,8.05,(0,H+.13,4.575),col=BRZ,rough=.45,metal=.4,bev=.012)
    p.box(.10,.95,2.9,(0,.48,4.45),col='#fff',layer=STONE);p.box(.16,.05,2.96,(0,.975,4.45),col='#b7ad9c',layer=CONC)
    for i in range(9):p.box(.05,.14,2.8,(0,1.12+i*.215,4.45),(0,0,.35),col=CED,layer=TIMBER,bev=.006,uoff=(i*.13,i*.31))
    p.box(.08,.06,2.9,(0,3.0,4.45),col=BRZ,rough=.5,metal=.3)
@prop
def wall(p):  # back wall of the walkway, 3 m unit
    p.box(3.,.85,.30,(1.5,.42,8.42),col='#fff',layer=STONE);p.box(3.04,.07,.40,(1.5,.88,8.40),col='#b7ad9c',layer=CONC)
    p.box(3.,H-.75,.14,(1.5,.9+(H-.75)/2,8.46),col='#8a6b50',layer=TIMBER)
    for i in range(20):p.box(.055,H-.95,.05,(.075+i*.15,.95+(H-.95)/2,8.36),col='#c79c74',layer=TIMBER,bev=0,uoff=(i*.17,i*.3))
    p.box(2.9,.03,.05,(1.5,.94,8.30),col=WARM,emit=.9,bev=0);p.box(3.,.10,.24,(1.5,H-.02,8.38),col=BRZ,rough=.45,metal=.4)
@prop
def deck(p):  # upper floor, 3 m unit, floor at y=3.5
    p.box(3.,.12,8.9,(1.5,3.42,4.45),col='#a8a196',layer=CONC,bev=0);p.box(3.,.04,8.8,(1.5,3.34,4.45),col='#e6b792',layer=DECK,bev=0,turn=True);p.box(3.,.32,.1,(1.5,3.35,-.03),col=BRZ,rough=.5,metal=.3);p.box(3.,.022,.02,(1.5,3.22,-.09),col='#fff0d2',emit=1,bev=0)
    for z in(1.2,4.4,7.1):p.cyl(.066,.066,.012,(1.5,3.31,z),col='#fff0cf',emit=1,seg=14,ch=0)
    # short safety net, clear of the shots from the floor below
    for x in(.0,1.5):p.box(.04,.04,.86,(x,3.40,-.47),(.06,0,0),col=BRZ,rough=.5,metal=.3)
    p.sheet([(0,3.40,-.90),(3,3.40,-.90),(3,3.46,-.06),(0,3.46,-.06)],double=True,col='#1c1e1f',layer=MESH,rough=.6);p.box(3.,.03,.03,(1.5,3.40,-.90),col=BRZ,rough=.5,metal=.3)
def sofa(p,c,c2,pil):  # faces -z, centred on x, back edge at z=.48
    W=2.05
    p.box(W-.10,.10,.86,(0,.11,.02),col=BLK,rough=.7);p.box(W,.17,.92,(0,.24,.02),col=c2,rough=1.,bev=.03)
    for i in range(3):cush(p,(W-.36)/3-.008,.17,.70,(-(W-.36)/3+i*(W-.36)/3,.405,-.07),(0,0,0),c,.055)
    p.box(W,.50,.20,(0,.52,.40),(-.10,0,0),col=c2,rough=1.,bev=.06)
    for i in range(3):cush(p,(W-.36)/3-.012,.42,.20,(-(W-.36)/3+i*(W-.36)/3,.665,.235),(-.22,0,0),c,.075)
    for s in(-1,1):p.box(.18,.44,.90,(s*(W/2-.09),.40,.03),col=c2,rough=1.,bev=.06)
    for x,a,k in((-.62,.35,0),(.66,-.4,1)):cush(p,.40,.38,.13,(x,.66,.08),(-.35,a,.12),pil[k],.055)
    # chaise on one side
    p.box(.78,.17,.80,(W/2-.39,.24,-.80),col=c2,rough=1.,bev=.03);p.box(.70,.10,.72,(W/2-.39,.11,-.80),col=BLK,rough=.7);cush(p,.72,.17,.80,(W/2-.39,.405,-.80),(0,0,0),c,.055)
@prop
def sofa0(p):sofa(p,'#8f8b83','#77736c',('#2f6b5a','#c98f3c'))
@prop
def sofa1(p):sofa(p,'#8a5534','#74452a',('#d9d2c0','#24404e'))
def glass(p,x,y,z,c,h=.12):p.lathe([(0,0),(.028,0),(.034,h),(.030,h),(.026,.012)],12,(x,y,z),col='#cfd8da',rough=.12);p.lathe([(0,.008),(.026,.008),(.031,h*.8),(0,h*.8)],12,(x,y,z),col=c,rough=.25)
@prop
def table(p):
    p.lathe([(0,.40),(.40,.40),(.41,.415),(.41,.435),(.40,.445),(0,.445)],28,col=CED2,layer=TIMBER,rough=.8)
    for i in range(3):a=i*2.094+.4;p.tube([(.30*math.cos(a),.40,.30*math.sin(a)),(.34*math.cos(a),.0,.34*math.sin(a))],.014,6,col=BLK,rough=.4,metal=.5)
    glass(p,-.16,.445,.08,'#c9781f');glass(p,.12,.445,-.14,'#5a2a12');p.lathe([(0,0),(.12,0),(.135,.02),(.12,.012),(0,.012)],18,(.13,.445,.14),col='#ecebe6',rough=.3)
@prop
def rug(p):p.box(2.3,.012,1.9,(0,.052,0),col='#5d5a55',layer=TURF,rough=1.,bev=0);p.box(2.1,.014,1.7,(0,.052,0),col='#8a8478',layer=TURF,rough=1.,bev=0)
@prop
def planter2(p):
    p.box(1.5,.62,.5,(0,.31,0),col='#3a3d40',rough=.6,bev=.02);p.box(1.4,.03,.4,(0,.61,0),col='#2a2019',layer=ASPH);r=np.random.default_rng(5)
    for i in range(70):
        x,z=r.uniform(-.68,.68),r.uniform(-.17,.17);h=r.uniform(.25,.62);a=r.uniform(0,6.28);c=['#4c6b2e','#5d7d38','#3f5c28','#6f8a46'][i%4]
        for k in range(3):b=a+k*2.1;p.sheet([(x,.62,z),(x+.06*math.cos(b),.62+h*.55,z+.06*math.sin(b)-.012),(x+.17*math.cos(b),.62+h,z+.17*math.sin(b)),(x+.06*math.cos(b),.62+h*.5,z+.06*math.sin(b)+.02)],double=True,col=c,rough=.8)
# ---------- food and drink, all facing -z with their backs at z=0
SN=['#c22a22','#e8b81f','#2a5bb8','#2f8a4a','#e07a2a','#7b3f98','#e9e6da','#1f8fa8']
@prop
def vend(p):  # drinks and snacks
    p.box(1.08,1.92,.80,(0,1.0,-.42),col='#22262a',rough=.4,metal=.3,bev=.025);p.box(1.0,.06,.72,(0,.03,-.42),col=BLK,rough=.7);p.box(.74,1.34,.02,(-.12,1.16,-.832),col='#f4f1e6',emit=.55,rough=.3,bev=0);r=np.random.default_rng(4)
    for j in range(5):
        y=.55+j*.262;p.box(.74,.014,.06,(-.12,y,-.862),col=STL,rough=.3,metal=.8,bev=0)
        for i in range(8):
            x=-.445+i*.093;c=SN[(i*3+j*5)%8]
            if j<2:p.cyl(.031,.031,.13,(x,y+.075,-.868),col=c,rough=.25,metal=.2,seg=10);p.cyl(.026,.030,.012,(x,y+.146,-.868),col=STL,rough=.3,metal=.8,seg=10,cap=False)
            else:p.box(.076,.15,.03,(x,y+.085,-.868),(0,0,r.uniform(-.05,.05)),col=c,rough=.4,bev=.008)
    for x,w in((-.505,.03),(.265,.03)):p.box(w,1.42,.08,(x,1.16,-.86),col='#3a3f43',rough=.35,metal=.5)
    for y in(.47,1.86):p.box(.80,.05,.08,(-.12,y,-.86),col='#3a3f43',rough=.35,metal=.5)
    p.box(.20,.30,.02,(.40,1.42,-.835),col='#8fd0ea',emit=.7,rough=.2,bev=.004);p.box(.16,.10,.03,(.40,1.18,-.835),col=BLK,rough=.4);p.box(.60,.16,.03,(-.12,.29,-.835),col=BLK,rough=.5);p.box(.98,.13,.02,(0,1.90,-.832),col='#d9f3ea',emit=.8,bev=0)
@prop
def vend2(p):  # hot food machine
    p.box(1.18,1.92,.84,(0,1.0,-.44),col='#8e2a20',rough=.38,metal=.2,bev=.03);p.box(1.10,.06,.76,(0,.03,-.44),col=BLK,rough=.7);p.box(.64,.52,.02,(-.18,1.42,-.872),col='#ffcf8a',emit=.8,rough=.3,bev=0)
    p.lathe([(0,0),(.19,0),(.20,.012),(.17,.018),(0,.018)],22,(-.18,1.42,-.885),(-pi/2,0,0),col='#d9983e',rough=.6);p.lathe([(0,0),(.165,0),(0,.004)],22,(-.18,1.42,-.904),(-pi/2,0,0),col='#e2b04a',rough=.5)
    for i in range(9):a=i*2.4;d=.05+.012*i;p.cyl(.022,.022,.006,(-.18+d*math.cos(a),1.42+d*math.sin(a),-.909),(pi/2,0,0),col='#9a2a1c',rough=.5,seg=10)
    for s in(-1,1):p.box(.03,.58,.05,(-.18+s*.335,1.42,-.88),col=STL,rough=.3,metal=.8);p.box(.70,.03,.05,(-.18,1.42+s*.275,-.88),col=STL,rough=.3,metal=.8)
    p.box(.72,.26,.04,(-.18,.72,-.87),col=BLK,rough=.4);p.box(.62,.16,.05,(-.18,.70,-.875),col='#3c4144',rough=.3,metal=.6);p.box(.26,.42,.02,(.39,1.42,-.872),col='#9ad4ee',emit=.6,rough=.2,bev=.004);p.box(1.06,.15,.02,(0,1.86,-.866),col='#fff0d0',emit=.9,bev=0)
def counter(p,w,d=.72,h=1.02,top='#2c2e30'):
    p.box(w,h-.06,d-.10,(0,(h-.06)/2,-d/2+.02),col=DKW,layer=TIMBER)
    for i in range(int(w/.115)):p.box(.055,h-.16,.03,(-w/2+.07+i*.115,(h-.06)/2+.03,-d+.10),col=CED,layer=TIMBER,bev=.004,uoff=(i*.21,i*.33))
    p.box(w+.10,.06,d+.10,(0,h-.03,-d/2),col='#4a4d50',layer=CONC,rough=.4,bev=.012);p.box(w-.1,.025,.03,(0,h-.085,-d-.02),col=WARM,emit=.9,bev=0);p.box(w,.08,.03,(0,.05,-d+.12),col=BRZ,rough=.4,metal=.5)
def shelf(p,w,y,r,n,z=-.16):
    p.box(w,.035,.24,(0,y,z+.02),col=CED2,layer=TIMBER,turn=True)
    for i in range(n):x=-w/2+.1+i*(w-.2)/(n-1);h=r.uniform(.20,.31);q=r.uniform(.028,.040);p.lathe([(0,0),(q,0),(q,h*.6),(q*.36,h*.78),(q*.36,h),(0,h)],10,(x,y+.018,z+r.uniform(-.03,.03)),col=['#4a2c16','#1f3d2e','#c9a24a','#7b2230','#d9d6cc','#2f4a63'][int(r.integers(0,6))],rough=.2)
def stool(p,x,z):p.lathe([(0,.70),(.17,.70),(.185,.725),(.17,.765),(0,.775)],16,(x,0,z),col='#7a4a2c',rough=.8);p.cyl(.022,.022,.70,(x,.35,z),col=BLK,rough=.4,metal=.6,seg=8);p.lathe([(0,0),(.19,0),(.19,.014),(.03,.03)],16,(x,0,z),col=BLK,rough=.4,metal=.6);p.lathe([(.13,-.01),(.14,0),(.13,.01)],14,(x,.26,z),col=STL,rough=.3,metal=.8)
@prop
def soda(p):  # fountain and slushies on a counter, 1.7 m
    counter(p,1.7);p.box(.62,.70,.46,(-.42,1.37,-.34),col=STL,layer=METAL,rough=.7,metal=.9,bev=.02);p.box(.58,.18,.02,(-.42,1.60,-.578),col='#d6332a',emit=.45,bev=0)
    for i in range(6):p.box(.055,.05,.05,(-.655+i*.094,1.42,-.59),col=SN[i],rough=.4);p.cyl(.012,.010,.05,(-.655+i*.094,1.37,-.60),col=BLK,seg=8)
    p.box(.60,.03,.16,(-.42,1.05,-.64),col=BLK,rough=.4,metal=.4)
    for x,c in((.20,'#e2453a'),(.52,'#3a8fe0')):p.box(.27,.30,.34,(x,1.17,-.32),col='#2c3032',rough=.4,bev=.02);p.lathe([(.11,0),(.125,.02),(.125,.30),(.10,.34),(0,.35)],18,(x,1.32,-.32),col=c,rough=.15,emit=.45);p.box(.05,.06,.05,(x,1.24,-.52),col=STL,rough=.3,metal=.8)
    for i in range(3):p.cyl(.042,.034,.30+.05*i,(.78,1.17+.025*i,-.20-.13*i),col=WHT,rough=.6,seg=12)
@prop
def beer(p):  # tap wall with stools, 2.5 m
    r=np.random.default_rng(8);counter(p,2.5);p.box(2.5,1.75,.06,(0,1.9,-.03),col='#2a2c2e',rough=.7);shelf(p,2.3,1.62,r,17);shelf(p,2.3,2.06,r,17);p.box(2.3,.02,.03,(0,1.59,-.27),col=WARM,emit=.9,bev=0);p.box(2.3,.02,.03,(0,2.03,-.27),col=WARM,emit=.9,bev=0)
    p.tube([(-.6,1.02,-.34),(-.6,1.36,-.34),(.6,1.36,-.34),(.6,1.02,-.34)],.045,12,col=ORG,rough=.25,metal=.9)
    for i in range(6):x=-.5+i*.2;p.rod((x,1.36,-.38),(x,1.33,-.47),.013,seg=8,col=STL,rough=.2,metal=.95);p.cyl(.013,.018,.20,(x,1.49,-.41),(-.15,0,0),col=SN[(i*3+1)%8],rough=.35,seg=10)
    p.box(1.2,.015,.16,(0,1.03,-.47),col=STL,layer=METAL,rough=.5,metal=.9)
    for i in range(3):glass(p,.85+i*.10,1.02,-.42,'#d08a1c',.16)
    for x in(-.85,0,.85):stool(p,x,-1.12)
@prop
def snack(p):  # staffed counter with a kitchen behind, 6 m wide, front at z=-.75, back wall at z=2.6
    r=np.random.default_rng(11);counter(p,5.6,.8,1.04)
    for s in(-1,1):p.box(.22,3.0,3.4,(s*2.98,1.5,1.0),col='#fff',layer=STONE)
    p.box(6.,3.0,.2,(0,1.5,2.65),col='#e6e2d8',layer=SIDING,rough=.8);p.box(6.,.05,3.4,(0,3.02,1.0),col=CED,layer=DECK,bev=0);p.box(6.,.05,3.4,(0,.02,1.0),col='#a8a196',layer=CONC,bev=0);p.box(5.8,.50,.12,(0,2.80,-.62),col=BRZ,rough=.45,metal=.4);p.box(5.7,.025,.03,(0,2.53,-.66),col=WARM,emit=1,bev=0)
    # back line: fridge, prep bench, grill, fryer, hood
    p.box(.95,1.95,.70,(-2.3,1.0,2.18),col=STL,layer=METAL,rough=.7,metal=.9,bev=.02);p.box(.78,1.45,.02,(-2.3,1.15,1.82),col='#cfe9f2',emit=.5,bev=0)
    for j in range(4):
        for i in range(7):p.cyl(.036,.036,.16,(-2.60+i*.10,.62+j*.35,1.795),col=SN[(i+j*3)%8],rough=.25,seg=10)
    p.box(2.2,.90,.68,(-.55,.45,2.2),col=STL,layer=METAL,rough=.7,metal=.9,bev=.015);p.box(1.7,.92,.70,(1.55,.46,2.2),col=STL,layer=METAL,rough=.7,metal=.9,bev=.015);p.box(1.0,.05,.55,(1.25,.95,2.18),col='#26282a',rough=.5,metal=.6);p.box(.45,.04,.45,(2.1,.94,2.18),col='#c98a2a',rough=.2)
    for i in range(6):p.cyl(.055,.055,.022,(.90+(i%3)*.17,.985,2.08+(i//3)*.17),col='#5a2f1c',rough=.8,seg=12)
    p.extrude([(-1.0,0),(1.0,0),(.7,.55),(-.7,.55)],.75,(1.5,1.95,2.18),col=STL,layer=METAL,rough=.7,metal=.9);p.box(.7,.8,.5,(1.5,2.75,2.25),col=STL,layer=METAL,rough=.7,metal=.9)
    shelf(p,2.0,1.75,r,14,2.42)
    # counter top: register, pretzel case, cups
    p.box(.34,.24,.03,(1.9,1.24,-.36),(-.3,0,0),col=BLK,rough=.3);p.box(.30,.20,.012,(1.9,1.245,-.378),(-.3,0,0),col='#8fd0ea',emit=.6,bev=0);p.box(.12,.12,.12,(1.9,1.08,-.33),col=BLK,rough=.5)
    p.box(.62,.03,.40,(-1.7,1.055,-.42),col=BLK,rough=.4);p.box(.62,.03,.40,(-1.7,1.56,-.42),col=BLK,rough=.4);p.box(.56,.02,.34,(-1.7,1.53,-.42),col=WARM,emit=.8,bev=0)
    for sx in(-1,1):
        for sz in(-1,1):p.box(.02,.5,.02,(-1.7+sx*.29,1.31,-.42+sz*.18),col=STL,rough=.3,metal=.8)
    for i in range(8):x=-1.88+(i%4)*.12;y=1.11+(i//4)*.22;p.lathe([(.022,-.012),(.045,-.012),(.052,0),(.045,.012),(.022,.012)],14,(x,y,-.42),(pi/2-.5,0,0),col='#a5622a',rough=.6);
    p.box(.56,.012,.34,(-1.7,1.29,-.42),col=STL,rough=.3,metal=.8,bev=0)
    for i in range(4):p.cyl(.042,.034,.34,(-.9+i*.11,1.21,-.30),col=[WHT,'#c22a22'][i%2],rough=.6,seg=12)
    for x in(-2.0,-1.,0,1.,2.):p.cyl(.008,.008,.45,(x,2.75,-.42),col=BLK,seg=6);p.lathe([(.12,0),(.10,.06),(.03,.14),(0,.15)],16,(x,2.40,-.42),col=BRZ,rough=.4,metal=.4);p.cyl(.05,.05,.03,(x,2.41,-.42),col='#ffe9c4',emit=1,seg=10)
@prop
def board(p):  # menu board 1.8 x .7, faces -z
    p.box(1.86,.76,.06,(0,0,.0),col=BLK,rough=.4,bev=.012)
# ---------- lesson bay, 5.4 m wide, mat on the left
@prop
def academy(p):
    W=5.4;p.box(W,.05,8.4,(W/2,.018,4.0),col='#b9b2a6',layer=CONC,bev=0);p.box(W-.5,.03,3.0,(W/2,.045,4.9),col='#a07850',layer=DECK,bev=0,turn=True)
    for x in(.08,W-.08):
        post(p,x,2.1);post(p,x,6.4);p.box(.16,.30,7.2,(x,H+.13,4.1),col=BRZ,rough=.45,metal=.4)
        p.box(.14,.9,4.2,(x,.45,4.3),col='#fff',layer=STONE);p.box(.20,.05,4.3,(x,.92,4.3),col='#b7ad9c',layer=CONC);p.box(.03,1.95,4.0,(x,1.95,4.3),col='#20303a',rough=.05,emit=1,bev=0,sub=0)
        for z in(2.3,3.6,5.0,6.3):p.box(.07,2.1,.06,(x,1.98,z),col=BRZ,rough=.5,metal=.4)
    p.box(W,H,.2,(W/2,H/2,6.5),col=CED,layer=SIDING);p.box(W,.9,.3,(W/2,.45,6.48),col='#fff',layer=STONE)
    p.box(W+.2,.06,7.2,(W/2,H+.33,4.1),(.03,0,0),col='#e6b792',layer=DECK,bev=0,turn=True);p.box(W+.26,.14,7.3,(W/2,H+.46,4.1),(.03,0,0),col='#3c4144',rough=.55,metal=.4);p.box(W+.26,.42,.10,(W/2,H+.52,.42),col=BRZ,rough=.4,metal=.4);p.box(W+.2,.03,.02,(W/2,H+.33,.36),col='#fff0d2',emit=1,bev=0)
    for x in(1.4,4.0):
        for z in(1.2,4.4):p.cyl(.066,.066,.012,(x,H+.27,z),col='#fff0cf',emit=1,seg=14,ch=0)
    # big swing screen on a stand and a two-seat bench
    p.box(1.62,.96,.06,(4.0,1.55,2.55),(0,-.35,0),col=BLK,rough=.3,bev=.012);p.box(.08,1.2,.08,(4.0,.6,2.62),col=BRZ,rough=.4,metal=.5);p.box(.8,.04,.5,(4.0,.05,2.62),(0,-.35,0),col=BRZ,rough=.4,metal=.5)
    frame(p,(2.7,0,5.6));p.box(1.9,.16,.6,(0,.38,0),col='#74452a',rough=1.,bev=.04);p.box(1.9,.5,.14,(0,.62,.30),(-.12,0,0),col='#8a5534',rough=1.,bev=.05);p.box(1.7,.28,.4,(0,.15,0),col=BLK,rough=.7);frame(p)
@prop
def monitor(p):  # launch monitor beside the ball
    p.box(.30,.34,.14,(0,.19,0),(0,.0,0),col='#e4e3de',rough=.35,bev=.03);p.box(.24,.16,.01,(0,.22,-.072),col=BLK,rough=.15,bev=.0);p.box(.16,.012,.01,(0,.10,-.073),col='#9fe8c0',emit=.8,bev=0);p.tube([(-.14,.0,-.08),(0,.06,0),(.14,.0,-.08)],.01,6,col=BLK)
# ---------- shot tracing: a double sided screen on the front beam, a camera above and one beside every mat
@prop
def tscreen(p):  # origin on the bay's left corner, screen centre at (2.42, 2.52, .62)
    p.box(.98,.60,.05,(2.42,2.52,.62),col='#101213',rough=.25,bev=.014);p.box(.98,.018,.056,(2.42,2.235,.62),col='#7dffb8',emit=.8,bev=0)
    for s in(-1,1):p.box(.03,.24,.03,(2.42+s*.30,2.92,.62),col=BRZ,rough=.4,metal=.5)
    # camera over the ball, looking down the range
    p.box(.05,.16,.05,(1.52,2.98,.62),col=BRZ,rough=.4,metal=.5);p.box(.15,.13,.26,(1.52,2.86,.55),(.10,0,0),col='#e9e8e3',rough=.3,bev=.022);p.cyl(.046,.046,.05,(1.52,2.873,.405),(pi/2+.10,0,0),col='#0c0e10',rough=.06,seg=20);p.cyl(.055,.055,.02,(1.52,2.87,.425),(pi/2+.10,0,0),col='#2a2e31',rough=.3,metal=.6,seg=20);p.box(.022,.014,.006,(1.575,2.905,.418),(.10,0,0),col='#7dffb8',emit=1,bev=0)
    # low unit at the front corner of the mat
    p.box(.20,.24,.16,(2.60,.13,.36),(0,.18,0),col='#e9e8e3',rough=.3,bev=.03);p.box(.16,.13,.012,(2.585,.16,.279),(0,.18,0),col='#0c0e10',rough=.08,bev=.004);p.cyl(.036,.036,.016,(2.585,.16,.272),(pi/2,0,.0),col='#1b2126',rough=.05,seg=18);p.box(.05,.012,.012,(2.60,.075,.276),(0,.18,0),col='#7dffb8',emit=1,bev=0)
@prop
def tmast(p):  # range camera pair on a short mast at the ends of the building, stands on the front beam
    p.cyl(.035,.045,1.0,(0,.5,0),col=BRZ,rough=.4,metal=.5,seg=12);p.box(.62,.05,.05,(0,.92,-.02),col=BRZ,rough=.4,metal=.5)
    for s in(-1,1):p.box(.17,.15,.34,(s*.24,1.03,-.06),(.08,-s*.16,0),col='#e9e8e3',rough=.3,bev=.025);p.cyl(.056,.056,.05,(s*.262,1.045,-.245),(pi/2+.08,0,0),col='#0c0e10',rough=.06,seg=20);p.box(.022,.014,.008,(s*.20,1.085,-.236),col='#7dffb8',emit=1,bev=0)
# ---------- drop-off: a low cylinder in a concrete ring
@prop
def drop(p):
    p.lathe([(0,-.7),(1.32,-.7),(1.32,.05),(1.28,.07),(0,.07)],44,col='#a8a298',layer=CONC);R=.74
    p.lathe([(R-.05,.06),(R-.05,.14)],44,col=BLK,rough=.8)                                              # shadow gap
    p.lathe([(R-.03,.13),(R,.15),(R,.60),(R-.012,.612)],56,col='#eeede8',rough=.30)                     # smooth pale shell
    p.lathe([(R-.012,.612),(R-.004,.62),(R-.004,.655),(R-.012,.663)],56,col='#7dffb8',emit=1,rough=.3)  # light line
    p.lathe([(R-.012,.663),(R,.675),(R,.84),(R-.012,.852)],56,col='#14181a',rough=.10)                  # dark glass band
    p.lathe([(R-.012,.852),(R+.012,.862),(R+.012,.905),(R-.012,.925),(R-.10,.925),(R-.125,.905)],56,col=STL,layer=METAL,rough=.55,metal=.95)
    p.lathe([(R-.125,.905),(.40,.70),(.26,.64)],44,col='#5b6266',rough=.45,metal=.6);p.lathe([(0,.765),(.30,.755),(.47,.748)],28,col='#fff',layer=BALLS)
    for a in(.5,2.1,3.7,5.3):p.box(.006,.44,.01,((R+.001)*math.sin(a),.375,(R+.001)*math.cos(a)),(0,a,0),col='#b9b8b2',rough=.5,bev=0)
    r=np.random.default_rng(2)
    for i in range(34):a=r.uniform(0,6.28);d=r.uniform(.03,.45);p.sph(.0214,(d*math.cos(a),.775+d*.03,d*math.sin(a)),7,5,col='#efeee8' if i%5 else '#e9dc7a',rough=.35)
    # small lit panel towards the tee, ball symbol and arrow
    p.box(.30,.12,.03,(0,.758,R-.008),col='#0c0f10',rough=.08,bev=.008);p.box(.12,.022,.01,(.055,.758,R+.010),col='#7dffb8',emit=1,bev=0);p.cyl(.026,.026,.01,(-.07,.758,R+.010),(pi/2,0,0),col='#f4f4f0',emit=.8,seg=16)
    # slim marker blade
    p.box(.07,2.7,.045,(1.10,1.35,-.35),col='#2b2f32',rough=.4,metal=.4,bev=.012);p.box(.46,.92,.055,(1.12,2.32,-.35),col='#1f3d2e',rough=.4,bev=.02);p.box(.018,.86,.062,(.90,2.32,-.35),col='#7dffb8',emit=1,bev=0)
# ---------- robot picker, front toward -z, wheels at y .17
@prop
def robot(p):
    def sec(z,w,y0,y1,r):return (z,rr(w,y0,y1,r,4))
    loft(p,[sec(-.56,.50,.16,.26,.045),sec(-.52,.60,.14,.33,.07),sec(-.40,.68,.12,.41,.09),sec(-.10,.70,.12,.46,.10),sec(.28,.70,.12,.46,.10),sec(.48,.68,.12,.42,.09),sec(.55,.62,.14,.34,.07)],col='#eceae4',rough=.28)
    loft(p,[sec(-.60,.54,.11,.20,.04),sec(-.40,.74,.10,.22,.05),sec(.44,.74,.10,.22,.05),sec(.58,.64,.11,.20,.04)],col='#24282b',rough=.55)
    p.box(.44,.016,.62,(0,.462,.05),col='#1b1e20',rough=.16,bev=.006)                     # solar lid
    for i in range(3):p.box(.40,.002,.004,(0,.471,-.15+i*.2),col='#5b6469',rough=.4,bev=0)
    p.cyl(.075,.085,.05,(0,.485,-.28),col='#24282b',rough=.4,seg=20);p.cyl(.066,.066,.055,(0,.535,-.28),col='#0f1214',rough=.08,seg=20);p.cyl(.070,.070,.014,(0,.568,-.28),col='#eceae4',rough=.3,seg=20)
    p.box(.40,.020,.02,(0,.30,-.558),(-.4,0,0),col='#dff6ff',emit=.9,bev=0);p.box(.30,.018,.02,(0,.29,.565),col='#ff7a5a',emit=.7,bev=0)
    for s in(-1,1):p.box(.012,.05,.50,(s*.352,.33,.05),col='#1f6b4c',rough=.4,bev=.004)
    p.tube([(-.27,.13,-.60),(0,.125,-.635),(.27,.13,-.60)],.028,8,col='#17191a',rough=.8)
    p.cyl(.006,.006,.95,(.24,.92,.42),col='#d8dadb',rough=.4,seg=6);p.sheet([(.24,1.39,.42),(.24,1.20,.42),(.24,1.29,.70)],double=True,col='#e8642a',rough=.8)
    p.box(.10,.07,.14,(0,.20,.60),col='#17191a',rough=.6)
@prop
def rwheel(p):
    p.cyl(.155,.155,.13,(0,0,0),(0,0,pi/2),col='#1b1d1e',rough=.85,seg=20)
    for i in range(18):a=i*2*pi/18;p.box(.135,.02,.03,(0,.160*math.cos(a),.160*math.sin(a)),(a,0,0),col='#1b1d1e',rough=.85,bev=.004)
    for s in(-1,1):p.cyl(.085,.095,.02,(s*.065,0,0),(0,0,pi/2),col='#c9ccce',rough=.35,metal=.7,seg=16)
@prop
def tow(p):  # drawbar from the robot to the front of the middle basket
    p.tube([(0,.20,.62),(0,.30,.95),(0,.44,1.20)],.022,8,col='#2b2f32',rough=.45,metal=.5);p.box(2.3,.05,.05,(0,.45,1.22),col='#2b2f32',rough=.45,metal=.5)
