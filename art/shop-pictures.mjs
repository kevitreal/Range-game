// product pictures for the shop, taken inside the game itself. node shop.mjs [filter]
import {open} from './shot.mjs';import {execFileSync} from 'child_process';import fs from 'fs';const flt=process.argv[2];
const {p,errs,close}=await open({vp:{width:960,height:600}});fs.mkdirSync('/tmp/shop',{recursive:true});
await p.addStyleTag({content:'#hud,#menu,#vig,#panel{display:none!important}'});
await p.evaluate(async()=>{const g=window.g=__g;g.noQ=1;document.getElementById('bPlay').click();g.hold=1;const P=await import('/js/props.js'),H=await import('/js/people.js'),W=await import('/js/world.js'),T=await import('/js/three.js');Object.assign(window,{PP:P,HH:H,WW:W,TT:T});window.tmp=[];
 for(const x of g.golfers)g.scene.remove(x.p.g,x.p.tee);g.golfers.length=0;
 window.ap=(up,id,h=10,bays=0)=>{for(const o of tmp){o.removeFromParent();}tmp.length=0;for(const x of g.golfers)g.scene.remove(x.p.g,x.p.tee);g.golfers.length=0;const S=g.S();S.up=up;S.hour=h;S.stock=1e5;g.gear();const K=g.K();S.stock=K.dispCap*.8|0;S.cart={x:-14,z:-22,yaw:.9};g.W.build(K);g.W.setStock(.8);for(const f of g.hooks.build)f(id||'none');for(let i=0;i<bays;i++)if(i%5!==3)g.spawn(i,true);g.golfers.forEach((o,i)=>{o.swing=[.55,1.02,1.45,2.2,.3][i%5];const s=o.swing;g.tick;HH.swingPose(o.p,s,0);o.p.tee.visible=false;});g.V.vm.visible=g.V.low.visible=false;g.P.x=0;g.P.z=-6;g.W.setTime(h,0);};
 window.add=o=>{g.scene.add(o);tmp.push(o);return o;};window.gy=(x,z)=>z>-4.6?0:WW.groundY(x,z);
 window.sit=(o,x,z,ry=0,lift=0)=>{o.position.set(0,0,0);o.rotation.y=ry;o.updateMatrixWorld(true);const b=new TT.Box3().setFromObject(o),c=b.getCenter(new TT.Vector3());o.position.set(x-c.x,gy(x,z)-b.min.y+lift,z-c.z);return add(o);};
 window.look=(a,t,f)=>{g.rig.position.set(...a);const dx=t[0]-a[0],dy=t[1]-a[1],dz=t[2]-a[2];g.rig.rotation.y=Math.atan2(-dx,-dz);g.neck.position.set(0,0,0);g.neck.rotation.set(0,0,0);g.cam.rotation.set(Math.atan2(dy,Math.hypot(dx,dz)),0,0);g.cam.fov=f;g.cam.updateProjectionMatrix();g.render(.6);g.render(.01);};
 window.carry=n=>{g.V.set(0,n);g.V.setFill(.95);const c=g.V.vm.children[1].children[0];c.visible=true;c.removeFromParent();return c;};
 window.man=(o,x,z,ry,pose)=>{const q=HH.makePerson(o);q.g.position.set(x,gy(x,z),z);q.g.rotation.y=ry;pose(q);add(q.g);return q;};
});
const X=-8,Z=-24,Y=`gy(${X},${Z})`;const near=(d,h,t,f)=>`look([${X}+${d*.62},${Y}+${h},${Z}+${d*.78}],[${X},${Y}+${t},${Z}],${f})`;
const stat=(n)=>`ap({drop:${n},land:${n>2?1:0},cart:0},'drop');{const x=-28,z=[-52,-104,-168][${n-1}],y=WW.groundY(x,z);look([x+${n==2?-3.2:3.6},y+1.8,z+${n==3?-3.4:4.2}],[x,y+1.05,z],44)}`;
const sh={
 tool1:`ap({});sit(PP.put('tube',null,{dbl:1}),${X},${Z},.5);${near(2.9,1.05,.46,28)}`, tool2:`ap({});sit(PP.put('scoop',null,{dbl:1}),${X},${Z},2.2);${near(2.4,1.0,.45,32)}`,
 tool3:`ap({});g.V.set(3,0);g.V.setFill(.7);{const l=g.V.low;l.visible=true;const c=new TT.Group();[...l.children].filter(o=>o.name!=='hand').forEach(o=>c.add(o));sit(c,${X},${Z},2.5);}${near(3.6,1.7,.42,34)}`, tool4:`ap({});g.V.set(4,0);g.V.setFill(.7);{const l=g.V.low;l.visible=true;const c=new TT.Group();[...l.children].filter(o=>o.name!=='hand').forEach(o=>c.add(o));sit(c,${X},${Z},2.5);}${near(4.4,2.1,.38,38)}`,
 carry1:`ap({});sit(carry(1),${X},${Z},.5);${near(1.25,.62,.17,30)}`, carry2:`ap({});sit(carry(2),${X},${Z},.5);${near(1.5,.75,.2,30)}`, carry3:`ap({});sit(carry(3),${X},${Z},1.0);${near(1.5,.8,.15,32)}`, carry4:`ap({});sit(carry(4),${X},${Z},.95);${near(1.8,.95,.14,31)}`,
 shoes1:`ap({});man({v:0,pant:'#c9bda2',golfer:true},${X},${Z},.9,q=>{HH.standPose(q,1);HH.setGolf(q,false)});${near(1.15,.42,.16,34)}`, shoes2:`ap({});man({v:3,pant:'#22303c'},${X},${Z},1.5,q=>{HH.walkPose(q,1.2);HH.setGolf(q,false)});${near(1.4,.4,.2,36)}`, shoes3:`ap({});man({v:2,pant:'#2b2f33'},${X},${Z},.4,q=>{HH.walkPose(q,4.3);HH.setGolf(q,false)});${near(1.4,.36,.2,36)}`,
 cart1:`ap({cart:1},'att');look([-10.6,gy(-12,-26)+1.75,-26.2],[-14,gy(-14,-22)+.85,-22.1],44)`, att1:`ap({cart:1,att:1},'att');look([-13.2,gy(-14,-28)+1.7,-28.3],[-15.2,gy(-14,-22)+.6,-23],44)`, att2:`ap({cart:1,att:2},'att');look([-13.6,gy(-14,-28)+2.2,-29.4],[-15.4,gy(-14,-22)+.5,-23],44)`, att3:`ap({cart:1,att:3},'att');look([-14.2,gy(-14,-28)+3.0,-30.6],[-15.8,gy(-14,-22)+.3,-23.2],46)`,
 drop1:stat(1), drop2:stat(2), drop3:stat(3),
 land1:`ap({land:1,bays:3});look([14,34,22],[-6,-6,-76],52)`, land2:`ap({land:2,bays:4,greens:1});look([44,52,34],[4,-10,-90],56)`,
 hand1:`ap({});man({v:0,shirt:'#b5532a',pant:'#4a4234',hat:'#1f3d2e',golfer:false},${X},${Z},.7,q=>HH.bendPose(q,.5));${near(4.2,1.5,.75,34)}`,
 hand2:`ap({});man({v:0,shirt:'#b5532a',pant:'#4a4234',hat:'#1f3d2e',golfer:false},${X}-.6,${Z},.5,q=>HH.walkPose(q,1.3));man({v:4,shirt:'#b5532a',pant:'#4a4234',hat:'#1f3d2e',golfer:false},${X}+.7,${Z}-.9,.9,q=>HH.bendPose(q,.5));${near(5,1.55,.9,34)}`,
 hand3:`ap({});[0,4,2].forEach((v,i)=>man({v,shirt:'#b5532a',pant:'#4a4234',hat:'#1f3d2e',golfer:false},${X}-1.1+i*1.0,${Z}-(i%2)*.7+i*.2,.65,q=>HH.walkPose(q,1.2+i*1.7)));${near(5.6,1.5,.95,34)}`,
 ...Object.fromEntries([1,2,3,4,5].map(n=>[`disp${n}`,`ap({disp:${n}},'disp');look([${n<2?-15.6:n<5?-14.4:-13.4},1.7,${n<2?-2.2:n<5?-4.2:-5.6}],[${n<2?-17.5:-18.5},${n<2?1.3:1.75},2.8],${n<2?40:46})`])),
 ...Object.fromEntries([1,2,3,4,5].map(n=>[`bays${n}`,`ap({bays:${n},land:${n>4?1:0}},'bays',10,${[0,6,8,10,12,16][n]});look([${[0,8.5,14,20,26,38][n]},2.4,-5.4],[${[0,-3,-1,1,2,4][n]},.8,1.4],40)`])),
 bays6:`ap({bays:6,land:1,roof:1},'bays',10,24);look([42,5,-15],[14,3,1],44)`,
 mats1:`ap({mats:1},'mats',10,1);look([-7.6,1.35,-2.1],[-10.6,.25,1.3],42)`, greens1:`ap({greens:1},'greens');{const t=g.W.targets[0],y=gy(t[0],t[1]);look([t[0]+9,y+3.2,t[1]+12],[t[0],y+.6,t[1]],44)}`,
 washer1:`ap({washer:1},'washer');look([-13.2,1.6,.0],[-14.8,.85,2.7],42)`, roof1:`ap({roof:1,bays:1},'roof',10,6);look([11.5,2.6,-7.5],[-2,1.5,1],42)`, lights1:`ap({lights:1,bays:2,roof:1},'lights',21.6,8);look([24,7,-40],[-6,3.6,-2],50)`,
 tracer1:`ap({tracer:1,bays:1,land:1,mats:1,greens:1},'tracer',18.2,6);for(let r=0;r<4;r++){g.golfers.forEach((o,i)=>{o.swing=1.3;o.hit=false;o.left=9;});for(let i=0;i<13;i++)g.tick(1/30);}g.golfers.forEach((o,i)=>{HH.swingPose(o.p,[1.9,1.45,2.2,1.6,1.8,2][i%6],0)});g.V.vm.visible=g.V.low.visible=false;look([-13.2,2.0,7.8],[-2,3.8,-30],52)`,
 course1:`ap({});for(let i=0;i<9;i++)g.B.stray(1,150);{const x=26.6,z=-34,y=gy(x,z);const m=PP.put('ball',[x-1.2,y+.0215,z,1,.0215]);add(m);look([x-1.0,y+.17,z+.42],[x-1.12,y+.05,z],36)}`,
 course2:`ap({});{const x=59,z=-62,y=gy(x,z);look([x-8,y+2.6,z+17],[x,y+.8,z],38)}`,
 course3:`ap({});{const x=59,z=-62,y=gy(x,z);[[1.4,2,0],[-2,1,1],[3,-1,2],[-.6,-2.4,3]].forEach(([a,b,v])=>man({v,golfer:true},x+a,z+b,Math.atan2(-a,-b),q=>HH.standPose(q,a)));look([x-3.5,y+1.9,z+9.5],[x,y+.95,z],38)}`,
};
for(const k in sh){if(flt&&!new RegExp(flt).test(k))continue;try{await p.evaluate(sh[k]);}catch(e){console.log(k,String(e).slice(0,300));}await p.screenshot({path:`/tmp/shop/${k}.png`,timeout:60000});}
console.log(errs.slice(0,5));await close();
