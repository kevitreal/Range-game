// The place: sky, mountains, lake, ground, grass, trees, lodge, bays, dispenser.
import * as THREE from './three.js';
import { rng, clamp, lerp, smooth, merge, mesh, box, cyl, sph, sign, noiseTex, canvasTex } from './gfx.js';
import { loadTex, loadSet, loadTiles, SETS, put, PM, PM2, propU, base } from './props.js';

export const YD = .9144, LEFT = -34, BAY0 = -12, BAYW = 3, LAKE = -9;
// the bar grows along the back wall: level, model, x, wall units it replaces
export const BARS = [[1, 'vend', -11.2, .55], [2, 'vend2', -9.95, .6], [3, 'soda', -7.5, .9], [4, 'beer', -4.5, 1.3], [5, 'snack', 0, 2.9]];
export const DISP = { x: -17.5, z: 2.6 }, BIN = { x: -23.2, z: .9 };

// Target areas: shallow dishes that face the tees, so balls that land there roll together near the front.
// x, z, radius, yards, how much land has to be bought first
export const AREAS = [[9, 30, 8, 0], [-8, 55, 13.5, 0], [19, 85, 12, 0], [-19, 110, 12, 0], [9, 140, 13, 0], [43, 165, 13, 1], [-12, 190, 14, 1], [30, 225, 15, 2]].map(([x, yd, r, need]) => ({ x, z: -yd * .9144, r, yd, need, gx: x, gz: -yd * .9144 + r * .3 }));
// the drop-off that goes with each area (the first area is too close to need one)
export const STATIONS = AREAS.slice(1).map(a => ({ x: a.x - a.r * .6, z: a.z + a.r * .62, yd: a.yd }));
const dish = (x, z) => { let y = 0; for (const a of AREAS) { const dx = x - a.x, dz = z - a.z, k = 1 - (dx * dx + dz * dz) / (a.r * a.r); if (k > 0) y -= k * k * a.r * (.026 + .165 * dz / a.r); } return y; };

// ---------- shape of the land. The same maths runs in the shaders below.
const wob = (x, z) => 5 * Math.sin(z * .035 + 1) + 2.6 * Math.sin(z * .11 + x * .02);
export function inland(x, z) {
  const l = Math.max(x + 60 + wob(x, z), .5 * (x + 58) + .87 * (z - 34)), f = Math.max(z + 294 + 5 * Math.sin(x * .04), (x - 140) * .6 + (z + 294) * .8); return Math.min(l, f);
}
export function groundY(x, z) {
  const d = -z, m = smooth(8, 50, d); let y = -6.1 * smooth(5, 165, d) + m * (.55 * Math.sin(x * .07 + 1) * Math.cos(z * .052) + .38 * Math.sin(z * .083 + x * .03));
  y -= 1.6 * smooth(4, -36, x) * smooth(5, 26, d);
  if (x > 64) { const e = smooth(64, 130, x); y += e * (1.7 * Math.sin(x * .045) * Math.cos(z * .037) + 1.1 * Math.sin(z * .06 + 2)) * smooth(-30, 30, d); }
  const r = Math.hypot(x, z); if (r > 150) y = lerp(y, -7.4, smooth(150, 300, r));
  const s = inland(x, z); if (s < 24) y = lerp(-11.5, y, smooth(-7, 24, s)); return d > 15 ? y + dish(x, z) : y;
}
const GY = `float ss(float a,float b,float v){float t=clamp((v-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float inland(vec2 p){float w=5.*sin(p.y*.035+1.)+2.6*sin(p.y*.11+p.x*.02);return min(max(p.x+60.+w,.5*(p.x+58.)+.87*(p.y-34.)),max(p.y+294.+5.*sin(p.x*.04),(p.x-140.)*.6+(p.y+294.)*.8));}
float groundY(vec2 p){float d=-p.y,m=ss(8.,50.,d);float y=-6.1*ss(5.,165.,d)+m*(.55*sin(p.x*.07+1.)*cos(p.y*.052)+.38*sin(p.y*.083+p.x*.03));y-=1.6*(1.-ss(-36.,4.,p.x))*ss(5.,26.,d);float s=inland(p);if(s<24.)y=mix(-11.5,y,ss(-7.,24.,s));${AREAS.map(a => `{vec2 q=p-vec2(${a.x.toFixed(2)},${a.z.toFixed(3)});float k=max(0.,1.-dot(q,q)*${(1 / a.r / a.r).toFixed(6)});y-=k*k*(${(a.r * .026).toFixed(4)}+.165*q.y);}`).join('')}return y;}`;

// ---------- sky, clouds and mountains as one lookup, shared by the backdrop and the lake
const SKY = `uniform vec3 uTop,uHor,uSun,uSunC,uAmbC,uHaze,uCl;uniform float uT,uCover,uNight,uFog,uGrey;uniform sampler2D uClouds,uCirrus,uPs,uPk,uPd;
vec3 skyBase(vec3 d){float h=max(d.y,0.);vec3 c=mix(uHor,uTop,pow(h,.42));float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,6.)*.05+pow(s,40.)*.16);}
float turn(vec3 d){float u=atan(d.x,-d.z)/6.2831853,a=fract(u),c=fract(u+.5)-.5;return fwidth(a)<=fwidth(c)+1e-6?a:c;} // no seam where the angle wraps
vec4 pano(vec3 d,float b){float el=degrees(asin(clamp(d.y,-1.,1.)));if(el>20.4||el<-3.5)return vec4(0.);vec2 u=vec2(turn(d)+.5,(el+3.5)/24.);vec4 a=texture2D(uPs,u,b);vec3 k=texture2D(uPk,u,b).rgb;float D=300.*exp2(texture2D(uPd,u,b).r*6.);
vec3 c=a.rgb*uSunC*.36*(1.+.25*step(D,1200.))+k*uAmbC*.46;float f=1.-exp(-D*uFog);return vec4(mix(c,uHaze,f),smoothstep(.25,.75,a.a));}
vec3 clouds(vec3 d,vec3 c,float b){float el=asin(clamp(d.y,0.,1.))/1.5707963;float u=turn(d)+uT*.00022;float v=pow(el,.7407);vec3 k=texture2D(uClouds,vec2(u,v),b+uGrey*4.5).rgb;k*=k;
float ci=texture2D(uCirrus,vec2(u-uT*.0001,v),b).r;ci*=ci;c=mix(c,uSunC*.30+uAmbC*.42,ci*.55*smoothstep(.02,.2,d.y)*(1.-uGrey));
float s=max(dot(d,uSun),0.);float hz=exp(-max(d.y,0.)*9.);vec3 q=k.r*uSunC*uCl.x*(1.+.5*pow(s,8.))+(.30+.70*k.g)*uAmbC*uCl.y;q=mix(q,uHaze,hz*.55);
float o=clamp(k.b*1.06,0.,1.)*smoothstep(0.,.03,d.y);c=mix(c,q,o);vec3 g=uAmbC*.36*(.75+.5*k.g+.25*k.b);return mix(c,g,uGrey*.96);}
vec3 skyAll(vec3 d,float b){vec3 c=skyBase(d);if(d.y>-.01)c=clouds(d,c,b);
if(uNight>.01&&d.y>.05){vec3 g=floor(d*210.);float r=fract(sin(dot(g,vec3(12.98,78.2,37.7)))*43758.5);c+=step(.9985,r)*uNight*(1.-uGrey)*.5*smoothstep(.05,.3,d.y);}
vec4 p=pano(d,b);return mix(c,p.rgb,p.a);}`;
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

// a small smooth ball with the same attributes as the modelled props; unit radius matches the detailed one
const dotBall = () => { const g = new THREE.IcosahedronGeometry(1, 2), n = g.attributes.position.count, u8 = (a, b, c, d) => { const t = new Uint8Array(n * 4); for (let i = 0; i < n; i++) t.set([a, b, c, d], i * 4); return new THREE.BufferAttribute(t, 4, true); }; g.setAttribute('pu', g.attributes.uv); g.setAttribute('pc', u8(238, 237, 230, 171)); g.setAttribute('pl', u8(0, 0, 0, 255)); g.userData.keep = 1; return g; };

export function createWorld(scene, renderer) {
  const W = { rects: [], group: null, sunDir: new THREE.Vector3(.5, .7, .35), trees: [] }, noise = noiseTex(256, 6, 7), T = {}; W.noise = noise;
  const V3 = THREE.Vector3, C = THREE.Color, U = (o) => { const r = {}; for (const k in o) r[k] = { value: o[k] }; return r; };
  // ---- light
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 170 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .035; sun.shadow.radius = 2.2;
  const hemi = new THREE.HemisphereLight(0xbfd9f2, 0x5c6b3a, 1.5); const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(.35, .5, -1); scene.add(sun, sun.target, hemi, fill, fill.target); W.fill = fill; W.sun = sun; W.hemi = hemi; scene.fog = new THREE.Fog(0xc4d6e2, 60, 5200);
  const sU = U({ uTop: new C(), uHor: new C(), uSun: W.sunDir, uSunC: new C(), uAmbC: new C(), uHaze: new C(), uCl: new V3(.42, .5, 0), uT: 0, uCover: 0, uNight: 0, uFog: 1 / 11000, uGrey: 0, uClouds: null, uCirrus: null, uPs: null, uPk: null, uPd: null });
  const skyM = new THREE.ShaderMaterial({ uniforms: sU, side: THREE.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}', fragmentShader: `varying vec3 vD;${SKY}void main(){vec3 d=normalize(vD);vec3 c=skyAll(d,0.);if(d.y>.2){float s=max(dot(d,uSun),0.);c+=uSunC*smoothstep(.99985,.99993,s)*6.*(1.-uGrey)*(1.-uNight);}gl_FragColor=vec4(c,1.);${OUT}}` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), skyM); sky.renderOrder = 5; sky.frustumCulled = false; scene.add(sky);
  // small copy of the sky that lights shiny things
  const envS = new THREE.Scene(), envSky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ uniforms: { ...sU, uG: { value: new C() } }, side: THREE.BackSide, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 vD;uniform vec3 uG;${SKY}void main(){vec3 d=normalize(vD);gl_FragColor=vec4(d.y<0.?mix(uHaze*.5,uG,smoothstep(0.,-.12,d.y)):skyAll(d,2.),1.);}` })); envS.add(envSky);
  const pm = new THREE.PMREMGenerator(renderer); let env = null, envKey = -99; const relight = () => { const r = pm.fromScene(envS, 0, .1, 40, { size: 128 }); env?.dispose(); env = r; scene.environment = r.texture; };
  scene.environmentIntensity = .55;

  // ---- lake
  const wU = { ...sU, ...U({ uW: null, uWT: 0 }) };
  const water = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: wU, transparent: true, fog: false,
    vertexShader: 'varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
    fragmentShader: `varying vec3 vP;uniform sampler2D uW;uniform float uWT;${SKY}${GY}
    void main(){vec3 v=vP-cameraPosition;float D=length(v);v/=D;vec2 p=vP.xz;float far=smoothstep(60.,900.,D);
    vec2 n=(texture2D(uW,p*.105+uWT*vec2(.022,.013)).xy-.5)*1.15+(texture2D(uW,p.yx*.031-uWT*vec2(.007,.010)).xy-.5)*1.25+(texture2D(uW,p*.0062+uWT*.0011).xy-.5)*.8;
    float gust=.55+.75*texture2D(uW,p*.0016+.3).x;n*=gust;vec3 N=normalize(vec3(n.x*mix(.42,.17,far),1.,n.y*mix(.42,.17,far)));
    vec3 R=reflect(v,N);R.y=abs(R.y)+.004;R=normalize(R);float c=max(dot(-v,N),0.);float F=.02+.98*pow(1.-c,5.)*mix(1.,.72,far);
    vec3 r=skyAll(R,1.5);vec3 deep=(vec3(.006,.034,.046)*uSunC*.9+vec3(.012,.050,.066)*uAmbC)*1.0;
    float s=inland(p);float dp=clamp(-(s-6.)*.14,0.,6.);if(length(p)>330.)dp=6.;vec3 sh=(vec3(.10,.19,.15)*uSunC*.30+vec3(.08,.15,.13)*uAmbC*.4);vec3 b=mix(sh,deep,smoothstep(0.,3.2,dp));
    vec3 col=mix(b,r,F);vec3 H=normalize(uSun-v);float gl=pow(max(dot(N,H),0.),mix(900.,260.,far));col+=uSunC*gl*2.2*(1.-uGrey);
    float foam=smoothstep(.55,.15,dp)*smoothstep(.46,.60,texture2D(uW,p*.22+uWT*.02).x+.10*sin(dp*18.-uWT*1.4));col=mix(col,(uSunC*.28+uAmbC*.4),foam*.45);
    col=mix(col,uHaze,1.-exp(-D*uFog));gl_FragColor=vec4(col,max(smoothstep(0.,.9,dp),foam*.6)*(1.-.0*far));${OUT}}` }));
  water.frustumCulled = false; water.renderOrder = 6; scene.add(water);

  // ---- ground
  const gU = U({ uN: noise, uR: new THREE.Vector4(LEFT, 28, 160, 0), uBayR: 0, uG: AREAS.map(() => new THREE.Vector4()), uWet: 0, uTg: null, uTgn: null, uT: 0, uCS: .3 }), gm = new THREE.MeshLambertMaterial(); gU.uNight = sU.uNight;
  const GRASS = `vec3 mownC(vec4 n1,vec4 n2){vec3 c=mix(vec3(.080,.142,.038),vec3(.128,.192,.055),n2.r*.55+n1.g*.45);return mix(c,vec3(.225,.215,.095),smoothstep(.60,.92,n1.b*.6+n2.b*.4)*.55);}
  vec3 roughC(vec4 n1,vec4 n2){vec3 c=mix(vec3(.070,.105,.030),vec3(.150,.170,.062),n2.g*.6+n1.r*.4);return mix(c,vec3(.24,.21,.10),smoothstep(.55,.85,n1.a*.6+n2.b*.4)*.6);}`;
  // shadows of the drifting clouds
  const CSH = `float cloudSh(vec2 p){float a=texture2D(uN,p*.0021+vec2(uT*.0011,uT*.0004)).r*.65+texture2D(uN,p*.0052+vec2(uT*.0016,0.)).g*.35;return 1.-uCS*smoothstep(.50,.66,a);}`;
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, gU); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW;varying vec3 vWN;uniform sampler2D uN,uTg,uTgn;uniform vec4 uR;uniform float uBayR,uWet,uNight;uniform vec4 uG[8];uniform float uT,uCS;vec3 dN,gLow;float dK;${GY}${GRASS}${CSH}`)
      .replace('#include <map_fragment>', `
      vec2 p=vW.xz;float D=length(vW-cameraPosition);mat2 r1=mat2(.8,.6,-.6,.8),r2=mat2(.47,-.883,.883,.47);vec4 n1=texture2D(uN,p*.0113),n2=texture2D(uN,p*.083+.3),n3=texture2D(uN,r1*p*.37),n4=texture2D(uN,r2*p*1.13);
      vec2 ta=p/1.6,tb=r1*p/2.9;float tm=smoothstep(.42,.58,n2.a);vec3 tx=mix(texture2D(uTg,ta).rgb,texture2D(uTg,tb).rgb,tm)/vec3(.0747,.1076,.0207);tx=mix(vec3(dot(tx,vec3(.3,.6,.1))),tx,.45);
      dN=mix(texture2D(uTgn,ta).xyz,texture2D(uTgn,tb).xyz,tm)*2.-1.;dK=1.-smoothstep(3.,22.,D);
      float inR=smoothstep(uR.x-.6,uR.x+.6,p.x)*smoothstep(uR.y+.6,uR.y-.6,p.x)*smoothstep(-uR.z-.6,-uR.z+.6,p.y);
      vec3 V=normalize(cameraPosition-vW);vec3 mown=mownC(n1,n2);float lay=smoothstep(-.18,.18,sin(p.x*.785))*2.-1.;float vh=dot(normalize(V.xz+1e-4),vec2(0.,1.));mown*=1.+lay*vh*.115*smoothstep(3.,14.,D);
      vec3 rough=roughC(n1,n2);rough*=.78+.44*n3.g;
      float fw=smoothstep(uR.y+12.,uR.y+16.,p.x+n1.a*9.)*smoothstep(uR.y+50.,uR.y+44.,p.x-n1.g*10.)*step(p.y,-14.+n1.r*8.)*step(-250.,p.y);
      vec3 fair=mix(vec3(.088,.158,.038),vec3(.125,.200,.052),n2.r);float fs=smoothstep(-.12,.12,sin((p.y*.5+p.x)*.62))*2.-1.,fs2=smoothstep(-.12,.12,sin((p.y*.5-p.x)*.62))*2.-1.;fair*=1.+.075*fs+.06*fs2;
      rough=mix(rough,fair,fw);vec3 c=mix(rough,mown,inR);
      // the course next door: bunkers and a green
      vec2 gc=vec2(uR.y+31.,-62.);float gd=length((p-gc)*vec2(1.,1.3))+n1.r*5.;vec3 grn=mix(vec3(.105,.205,.050),vec3(.125,.230,.060),n3.r)*(1.+.05*fs);c=mix(c,grn,smoothstep(12.6,12.,gd));
      float sand=0.;sand=max(sand,smoothstep(.2,-.2,length((p-gc-vec2(-15.,4.))*vec2(1.,.62))-4.4+n2.r*2.6));sand=max(sand,smoothstep(.2,-.2,length((p-gc-vec2(10.,13.))*vec2(.6,1.))-4.2+n2.g*2.6));
      sand=max(sand,smoothstep(.2,-.2,length((p-vec2(uR.y+44.,-128.))*vec2(1.,.5))-5.+n2.b*3.));
      c*=mix(vec3(1.),tx,mix(.55,.95,dK));c*=(.86+.28*n3.r)*(.92+.16*n4.g);
      // tee line wear and divots
      float worn=smoothstep(-8.,-.8,p.y)*step(p.y,.4)*smoothstep(.52,.86,n2.a*.5+n3.r*.3+n4.b*.2)*step(-13.,p.x)*step(p.x,uBayR+1.);c=mix(c,mix(vec3(.185,.195,.075),vec3(.165,.150,.080),smoothstep(.45,.8,n4.g)*smoothstep(-5.,-1.5,p.y)),worn*.42*inR);
      // target areas: a close-mown circle with painted rings, then greens and bunkers as they are bought
      gLow=vec3(0.);vec3 ink=vec3(0.);float inkA=0.;vec2 fp=fwidth(p);
      for(int i=0;i<8;i++){vec4 g=uG[i];vec2 q=p-g.xy;float qq=dot(q,q);if(g.w<.5||qq>g.z*g.z*6.5)continue;float d=sqrt(qq)+.001,fw=dot(abs(q)/d,fp);float in1=smoothstep(g.z+.25,g.z-.05,d+n3.g*.3-.15);
        vec3 gg=mix(vec3(.115,.215,.055),vec3(.140,.245,.066),n3.r)*(1.+.07*(smoothstep(-.15,.15,sin((p.x-p.y)*1.2))*2.-1.));c=mix(c,gg*mix(vec3(1.),tx,.4),in1*(g.w>1.5?1.:.72));c*=1.-.20*smoothstep(1.4,.0,abs(d-g.z-1.2));
        if(g.w>1.5){float d2=length((q-vec2(g.z*1.42,-g.z*.15))*vec2(1.5,1.))+n2.g*1.9,d3=length((q-vec2(-g.z*1.05,-g.z*1.0))*vec2(1.,1.2))+n2.b*1.9;sand=max(sand,max(smoothstep(g.z*.44+.2,g.z*.44-.1,d2),smoothstep(g.z*.40+.2,g.z*.40-.1,d3)));}
        float w=max(g.w>2.5?.12:.085,fw*.62);for(int k=0;k<3;k++){if(k>0&&g.w<2.5)break;float R=g.z*(k==0?1.:k==1?.66:.33),l=smoothstep(w+fw,w,abs(d-R));vec3 kc=k==0?vec3(.60,.64,.58):k==1?vec3(.80,.56,.07):vec3(.70,.10,.06);if(l*.9>inkA){ink=kc;inkA=l*.9;}gLow+=g.w>3.5?kc*l*uNight*1.5:vec3(0.);}}
      vec3 sc=vec3(.56,.47,.33)*(.86+.22*n4.b)*(1.+.05*sin(p.x*9.+p.y*4.+n3.r*8.)*dK);c=mix(c,sc,sand);c=mix(c,ink*(.8+.3*n4.r),inkA*(1.-.5*sand));
      // lake shore: grass gives way to stones and wet sand
      float sh=inland(p);float bank=smoothstep(19.,7.,sh+n2.r*7.-3.);vec3 st=mix(vec3(.30,.265,.21),vec3(.42,.38,.31),n3.g)*(.62+.6*n4.r);st*=mix(.5,1.,smoothstep(-9.05,-8.1,vW.y));c=mix(c,st,bank);
      float pad=smoothstep(-.32,-.28,p.y)*step(uR.x-14.,p.x)*step(p.x,uBayR+3.6+uR.w)*step(p.y,8.6);pad=max(pad,smoothstep(-4.62,-4.58,p.y)*step(-27.8,p.x)*step(p.x,-13.)*step(p.y,9.));pad*=step(-46.,p.x);
      vec3 conc=vec3(.262,.236,.196)*(.80+.22*n3.r+.18*n2.g+.12*n4.g);vec2 jt=abs(fract(p/3.+.02)-.5);conc*=1.-.42*smoothstep(.4925,.4965,max(jt.x,jt.y));c=mix(c,conc,pad);
      float path=smoothstep(1.5,1.35,abs(p.x-(uR.y+7.)-3.*sin(p.y*.03)-2.*sin(p.y*.011)))*step(p.y,12.)*step(-262.,p.y);vec3 cp=vec3(.30,.275,.235)*(.8+.3*n3.r);c=mix(c,cp,path);
      float lot=smoothstep(21.9,22.,p.y)*step(p.y,48.)*step(-46.,p.x)*step(p.x,uR.y+4.);float lw=fwidth(p.x)/2.75,lin=smoothstep(.478-lw,.478+lw,abs(fract(p.x/2.75)-.5))*min(1.,.045/max(lw,.001))*.8;vec3 asp=vec3(.062,.063,.066)*(.8+.45*n4.r);asp=mix(asp,vec3(.62),lin*step(26.,p.y)*step(p.y,31.5));asp=mix(asp,vec3(.62),lin*step(38.,p.y)*step(p.y,43.5));c=mix(c,asp,lot);
      dK*=(1.-max(max(pad,lot),max(path,bank)))*(1.-.7*sand);c*=1.-.28*uWet;c*=cloudSh(p);diffuseColor.rgb=c;`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal+(viewMatrix*vec4(dN.x,0.,-dN.y,0.)).xyz*.55*dK);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=gLow;');
  };
  let ground = null; const buildLand = () => {
    const nx = 190, nz = 210, P = new Float32Array((nx + 1) * (nz + 1) * 3), N = new Float32Array(P.length), I = [], f = (t, a, b) => { const s = Math.sign(t), u = Math.abs(t); return s * (a * u + b * u * u * u); };
    for (let j = 0, k = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, k += 3) { const x = 6 + f(i / nx * 2 - 1, 90, 270), z = -60 + f(j / nz * 2 - 1, 150, 210), e = .6, y = groundY(x, z), a = groundY(x + e, z) - groundY(x - e, z), b = groundY(x, z + e) - groundY(x, z - e), l = Math.hypot(a, 2 * e, b); P[k] = x; P[k + 1] = z > -4.6 && Math.abs(x) < 60 ? Math.min(y, -.012) : y; P[k + 2] = z; N[k] = -a / l; N[k + 1] = 2 * e / l; N[k + 2] = -b / l; }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(I); ground = new THREE.Mesh(g, gm); ground.receiveShadow = true; ground.frustumCulled = false; ground.renderOrder = 3; scene.add(ground); // after everything that stands on it, so hidden grass is never painted
  };

  // ---- tufts of grass around the player
  const NB = 9000, SZ = 11, bl = new THREE.InstancedBufferGeometry(); { const p = [], ix = [], r = rng(9), t = []; for (let b = 0; b < 8; b++) { const a = r() * 6.283, d = .012 + r() * .04, x0 = Math.cos(a * 1.7) * d, z0 = Math.sin(a * 1.7) * d, h = .6 + r() * .5, ln = .25 + r() * .55, w = .0032 + r() * .002, c = Math.cos(a), s = Math.sin(a), k = p.length / 3, sh = r(); for (const [u, q] of [[0, 1], [.5, .85], [1, 0]]) for (const e of q ? [-1, 1] : [0]) { p.push(x0 + c * ln * h * u * u * .055 - s * w * q * e, h * u, z0 + s * ln * h * u * u * .055 + c * w * q * e); t.push(u, sh); } ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2, k + 2, k + 3, k + 4); } bl.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); bl.setAttribute('tu', new THREE.Float32BufferAttribute(t, 2)); bl.setIndex(ix); }
  const br = rng(3), off = new Float32Array(NB * 4); for (let i = 0; i < NB; i++) { off[i * 4] = br() * SZ; off[i * 4 + 1] = br() * SZ; off[i * 4 + 2] = br() * 6.283; off[i * 4 + 3] = br(); } bl.setAttribute('off', new THREE.InstancedBufferAttribute(off, 4)); bl.instanceCount = NB;
  const bU = { ...U({ uP: new V3(), uT: 0, uS: new C(), uA: new C(), uSh: null, uShM: sun.shadow.matrix, uShOn: 0, uG: [0, 1].map(() => new THREE.Vector4()), uPut: new V3() }), uR: gU.uR, uN: gU.uN, uBayR: gU.uBayR, uSun: sU.uSun, uCS: gU.uCS };
  const blades = new THREE.Mesh(bl, new THREE.ShaderMaterial({ uniforms: bU, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 off;attribute vec2 tu;uniform vec3 uP,uS,uA,uSun;uniform float uT,uBayR;uniform vec4 uR;uniform vec4 uG[2];uniform vec3 uPut;uniform sampler2D uN;uniform float uCS;varying vec3 vC;${GY}${GRASS}${CSH}
    void main(){vec2 w=uP.xz+mod(off.xy-uP.xz,${SZ}.)-${SZ / 2};float d=length(w-uP.xz);float inR=step(uR.x,w.x)*step(w.x,uR.y)*step(-uR.z,w.y);float k=1.-smoothstep(${SZ * .30},${SZ * .5},d);
    if(w.y>-.45||(w.x<-13.&&w.y>-4.75)||length(w-uPut.xy)<uPut.z)k=0.;float gr=0.;for(int i=0;i<2;i++)if(uG[i].w>.5){if(fract(uG[i].w)>.1&&length(w-uG[i].xy-uG[i].z*vec2(-.9091,.9394))<1.36)k=0.;float q=length(w-uG[i].xy);if(q<uG[i].z)k*=uG[i].w>1.5?0.:.45;else if(uG[i].w>1.5&&q<uG[i].z*1.9)k*=.55;}
    if(k<=0.||dot(vec3(w.x,uP.y,w.y)-cameraPosition,vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]))>2.5){vC=vec3(0.);gl_Position=vec4(2.,2.,2.,1.);return;} // nothing to draw here, or behind you
    vec4 n=texture2D(uN,w*.083+.3),n1=texture2D(uN,w*.0113);float tall=smoothstep(.62,.9,n.b)*.5;float h=mix(.15,.044+.026*tall,inR)*(.55+.9*off.w)*k;float c=cos(off.z),s=sin(off.z);
    float wr=smoothstep(-8.,-.8,w.y)*smoothstep(.42,.80,n.a);h*=1.-.8*wr*step(-13.,w.x)*step(w.x,uBayR+1.);
    vec3 q=position*vec3(mix(1.7,1.,inR),h,mix(1.7,1.,inR))*(k>0.?1.:0.);float sway=(sin(uT*1.9+w.x*.7+w.y*.5)+.5*sin(uT*3.7+w.x*2.1))*.16*h*tu.x*tu.x;
    vec3 p=vec3(w.x+q.x*c-q.z*s+sway,groundY(w)+q.y-.004,w.y+q.x*s+q.z*c+sway*.6);vec3 g=mix(roughC(n1,n),mownC(n1,n),inR);g=mix(g,vec3(.30,.26,.13),step(.90,fract(tu.y*7.+off.w*3.))*.8);
    vec3 V=normalize(cameraPosition-p);float back=pow(max(dot(-V,uSun),0.),3.);vC=g*(.40+1.05*tu.x)*(.82+.4*fract(off.w*7.3+tu.y))*(uS*(.86+1.3*back*tu.x)+uA)*cloudSh(w);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.);${OUT}}` })); blades.frustumCulled = false; scene.add(blades);

  // ---- trees: real ones close by, eight-sided pictures of the same models further out
  const SP = ['pine0', 'pine1', 'pine2', 'broad3', 'broad4', 'broad5'], CELL = [[23.69, 17.77], [19.57, 14.68], [26.78, 20.09], [19.08, 14.31], [15.97, 11.98], [20.37, 15.28]], MAXT = 460, near = [], leafU = U({ uSh2: 0 });
  const tU = { ...U({ uC: null, uNm: null, uS: new C(), uA: new C(), uGr: new C() }), uSun: sU.uSun, uHaze: sU.uHaze, uFog: sU.uFog };
  const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); const iA = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 4), 4), iB = new THREE.InstancedBufferAttribute(new Float32Array(MAXT * 4), 4); ig.setAttribute('tA', iA); ig.setAttribute('tB', iB); ig.instanceCount = 0;
  const imp = new THREE.Mesh(ig, new THREE.ShaderMaterial({ uniforms: tU, side: THREE.DoubleSide, alphaToCoverage: true, vertexShader: `attribute vec4 tA,tB;varying vec2 vU;flat varying float vC0,vF,vY,vT;varying float vD;flat varying vec2 vR;
    void main(){vec3 b=tA.xyz;vec2 e=cameraPosition.xz-b.xz;float a=atan(e.x,e.y)-tB.x;float c=a/6.2831853*8.;c=mod(c+16.,8.);vC0=floor(c);vF=c-vC0;vec2 r=normalize(vec2(e.y,-e.x));float h=tB.y*tA.w,w=h*.75;vec3 p=b+vec3(r.x*position.x*w,position.y*h-.027*h-.25,r.y*position.x*w);
    vU=vec2(position.x+.5,position.y);vY=tB.z;vT=tB.w;vR=vec2(sin(tB.x),cos(tB.x));vec4 m=viewMatrix*vec4(p,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `varying vec2 vU;flat varying float vC0,vF,vY,vT;varying float vD;flat varying vec2 vR;uniform highp sampler2DArray uC,uNm;uniform vec3 uS,uA,uGr,uSun,uHaze;uniform float uFog;
    vec4 T(highp sampler2DArray t,float c){return texture(t,vec3(vU.x,1.-vU.y,vY*8.+c));}
    void main(){float c1=vC0>6.5?0.:vC0+1.;float f=smoothstep(.35,.65,vF);vec4 a=mix(T(uC,vC0),T(uC,c1),f);float al=a.a;al=(al-.42)/max(fwidth(al),.0001)+.5;if(al<.05)discard;a.rgb/=max(a.a,.02);vec3 n=mix(T(uNm,vC0),T(uNm,c1),f).xyz*2.-1.;n=normalize(vec3(n.x,n.z,-n.y));n=vec3(n.x*vR.y+n.z*vR.x,n.y,-n.x*vR.x+n.z*vR.y);
    float l=clamp((dot(n,uSun)+.42)/1.42,0.,1.);vec3 alb=a.rgb*(vY<2.5?2.3+.7*vT:1.75+.5*vT);alb*=mix(vec3(1.08,1.,.82),vec3(.92,1.,1.),vT);float ao=.45+.55*smoothstep(.0,.55,vU.y);vec3 col=alb*(uS*l*l*1.05+mix(uGr,uA,n.y*.5+.5)*ao);col=mix(col,uHaze,1.-exp(-vD*uFog));gl_FragColor=vec4(col,clamp(al,0.,1.));${OUT}}` })); imp.frustumCulled = false; scene.add(imp);
  // soft pools of shade under every tree
  const sg = new THREE.PlaneGeometry(1, 1); sg.rotateX(-Math.PI / 2); const shade = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U({ uK: .5 }), vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uK;void main(){float d=length(vU);gl_FragColor=vec4(.02,.035,.03,uK*smoothstep(1.,.15,d));}', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), MAXT); shade.frustumCulled = false; shade.count = 0; shade.renderOrder = 1; scene.add(shade);
  const treeMat = () => { const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaToCoverage: true }); m.onBeforeCompile = s => { s.uniforms.uLf = { value: T.leaf }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pc;attribute vec2 pu;varying vec4 vPc;varying vec2 vPu;varying float vTi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPc=pc;vPu=pu;vTi=fract(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71);').replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLf;varying vec4 vPc;varying vec2 vPu;varying float vTi;').replace('#include <map_fragment>', `vec4 lf=texture2D(uLf,vPu);if(vPc.a>.5){float a=(lf.a-.42)/max(fwidth(lf.a),.0001)+.5;if(a<.05)discard;diffuseColor.a=clamp(a,0.,1.);diffuseColor.rgb=lf.rgb*pow(vPc.r,.4)*(1.9+.5*vTi)*mix(vec3(1.08,1.,.82),vec3(.92,1.,1.),vTi);}else diffuseColor.rgb=vec3(.115,.085,.06)*(.6+.6*fract(sin(floor(vPu.y*9.)*7.+floor(vPu.x*14.)*3.)*43.));`).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=.35+.65*vPc.r;reflectedLight.directDiffuse*=.55+.45*vPc.r;'); }; return m; };
  let treeT = 0, farQ = 1; const o3 = new THREE.Object3D(); W.bucket = p => { // decide which trees are real this moment
    let n = 0; const c = SP.map(() => 0), R = 52 * farQ; for (const t of W.trees) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d < R && near.length && c[t.s] < 24) { const m = near[t.s]; o3.position.set(t.x, t.y - .25, t.z); o3.rotation.set(0, t.r, 0); o3.scale.setScalar(t.k); o3.updateMatrix(); m.setMatrixAt(c[t.s]++, o3.matrix); } else if (n < MAXT) { iA.setXYZW(n, t.x, t.y, t.z, t.k); iB.setXYZW(n, t.r, CELL[t.s][0], t.s, t.v); n++; } }
    ig.instanceCount = n; iA.needsUpdate = iB.needsUpdate = true; near.forEach((m, i) => { m.count = c[i]; m.visible = c[i] > 0; m.instanceMatrix.needsUpdate = true; });
  };
  const shadeAll = () => { const L = W.sunDir, e = Math.max(.28, L.y), k = Math.min(1.7, Math.hypot(L.x, L.z) / e); W.trees.forEach((t, i) => { const h = CELL[t.s][0] * t.k * .42, w = CELL[t.s][0] * t.k * (t.s < 3 ? .36 : .72), a = Math.atan2(-L.x, -L.z); const x = t.x - L.x / e * h * .5, z = t.z - L.z / e * h * .5; o3.position.set(x, groundY(x, z) + .10, z); o3.rotation.set(0, a, 0); o3.scale.set(w, 1, w + h * k * .95); o3.updateMatrix(); shade.setMatrixAt(i, o3.matrix); }); shade.count = W.trees.length; shade.instanceMatrix.needsUpdate = true; };

  // ---- nets and small materials
  const netM = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uL: { value: new C() } }, vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=uv;vec4 m=modelViewMatrix*vec4(position,1.);vD=-m.z;gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 vU;varying float vD;uniform vec3 uL;void main(){vec2 q=abs(fract(vU/.12)-.5);float w=max(length(fwidth(vU)),1e-4)/.12;float l=smoothstep(.5-.05-w*.7,.5-.05+w*.7,max(q.x,q.y));float a=mix(l*.75,.10,smoothstep(.25,.9,w));gl_FragColor=vec4(uL,a*.42);${OUT}}` });
  W.stock = .5; const ballsN = 1;

  // ---- everything that changes with upgrades
  const own = []; W.clear = () => { if (!W.group) return; W.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); const m = o.material; if (m && !m.userData.keep && m !== netM) { m.map?.dispose(); m.dispose(); } }); W.group.removeFromParent(); };
  W.build = st => {
    W.clear(); const G = W.group = new THREE.Group(); scene.add(G); const { right: R, len: L, ground: n, upper: nu, pros = 0 } = st, bayR = BAY0 + n * BAYW, top = nu > 0; W.right = R; W.len = L; W.bayR = bayR; gU.uR.value.set(LEFT, R, L, pros ? .9 + 5.7 * pros : 0); gU.uBayR.value = bayR; W.lit = st.lights; W.land = st.land || 0; W.level = st.greens || 0;
    W.targets = AREAS.filter(a => a.need <= W.land); gU.uG.value.forEach((v, i) => { const a = AREAS[i]; a.need <= W.land ? v.set(a.x, a.z, a.r * .66, W.level + 1 + (i > 0 && i <= st.drops ? .25 : 0)) : v.set(0, 0, 0, 0); });
    // walls you can't walk through; the walkway behind the bays (z 6 to 7.9) stays open
    W.rects = [[BAY0 - .3, -.35, bayR + .3, 6], [BAY0 - .3, 8.2, bayR + 9, 14], [-60, 5, -20.6, 20], [DISP.x - 1.35, DISP.z - .75, DISP.x + 1.35, DISP.z + .7], [BIN.x - .66, BIN.z - .45, BIN.x + .66, BIN.z + .45]];
    // nets on slim poles
    const H = 13, poles = [], net = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), k = Math.max(2, Math.round(l / 9)), P = [], UV = [], I = []; for (let i = 0; i <= k; i++) { const x = lerp(x0, x1, i / k), z = lerp(z0, z1, i / k), y = groundY(x, z); P.push(x, y, z, x, y + H, z); UV.push(l * i / k, 0, l * i / k, H); if (i < k) I.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); const m = new THREE.Mesh(g, netM); m.renderOrder = 7; G.add(m); const c = Math.round(l / 18); for (let i = 0; i <= c; i++) { const x = lerp(x0, x1, i / c), z = lerp(z0, z1, i / c); poles.push([x, groundY(x, z), z]); } };
    net(LEFT, -.5, LEFT, -L); net(LEFT, -L, R, -L); net(R, -L, R, -.5); G.add(put('pole', poles, { far: 1, cast: false }));
    // timber rail along the lake side of the tee
    const rl = []; for (let i = 0; i < 9; i++) { const z = 22 - i * 4 + 14; rl.push([-51.5, groundY(-51.5, z), z]); }
    // yardage boards and flags
    const yb = [], sgn = []; for (const y of [25, 50, 75, 100, 125, 150, 175, 200, 225]) { const z = -y * YD; if (-z > L - 6) break; const big = y % 50 === 0, x = big ? { 50: 15, 100: 0, 150: 27, 200: 6 }[y] : LEFT + 3.4, s = big ? 1.7 : 1.05; yb.push([x, groundY(x, z) - .05, z, 0, s]); const b = sign(String(y), s * 1.0, s * .6, { bg: '#f2efe4', fg: '#1d2a22', size: .82, res: 1 }); b.position.set(x, groundY(x, z) - .05 + 1.02 * s, z + .031 * s); G.add(b); if (big) W.rects.push([x - s / 2, z - .15, x + s / 2, z + .15]); } G.add(put('yard', yb, { far: 1 }));
    if (st.greens) { const k = st.greens > 1 ? 1.75 : 1.15; G.add(put('flagp', W.targets.map(a => [a.x, groundY(a.x, a.z), a.z, 0, [k * 1.8, k, k * 1.8]]), { far: 1 })); W.targets.forEach((a, i) => G.add(flag(['#f1efe6', '#d8261c', '#f0b916', '#2a5bb8', '#e8642a', '#f1efe6', '#d8261c', '#f0b916'][i], a.x, groundY(a.x, a.z), a.z, k))); }
    const fx = R + 31, fz = -62; G.add(put('flagp', [fx, groundY(fx, fz), fz]), flag('#c22a22', fx, groundY(fx, fz), fz));
    // buildings and equipment
    G.add(put('lodge', [-32.5, 0, 5.6])); const ps = sign('PRO SHOP', 3.0, .5, { bg: '#1c1f1e', fg: '#efe6d2', size: .7 }); ps.position.set(-22.9, 2.52, 4.42); ps.rotation.y = Math.PI; G.add(ps);
    G.add(put('planter', [[-30.6, 0, 3.6], [-34.4, 0, 3.6], [-20.9, 0, 3.3]]), put('bench', [[-26.2, 0, 4.6, Math.PI], [-38.6, 0, 5.4, Math.PI], [-42, 0, 5.4, Math.PI]]));
    G.add(put('bin', [BIN.x, 0, BIN.z])); const bs = sign('USED BALLS', 1.16, .32, { bg: '#e9dcc0', fg: '#2b2117', size: .66 }); bs.position.set(BIN.x, 1.70, BIN.z + .35); bs.rotation.y = Math.PI; G.add(bs);
    dispenser(G, st); const at = []; for (let i = 0; i < n; i++) at.push([BAY0 + BAYW * i, 0, 0]); const up = at.slice(n - nu).map(([x]) => [x, 3.5, 0]), upL = bayR - nu * BAYW, all = [...at, ...up], ends = [...at, [bayR, 0, 0], ...up, ...(top ? [[bayR, 3.5, 0]] : [])]; // upstairs starts at the stairs, on the right
    G.add(put(st.mats ? 'matnew' : 'matold', all, { cast: false }), put('divider', ends));
    for (let k = 0; k < 3; k++) { const l = all.filter((_, i) => i % 3 === k); if (l.length) G.add(put('bag' + k, l.map(([x, y, z]) => [x + .32, y, z + 2.85, Math.PI]))); }
    // the building: steel and timber frame, a lounge with a sofa behind every bay, a walkway and a back wall
    const bk = st.bar >= 5 ? [-3, 0] : [], covered = st.roof || top; W.barX = BARS.filter(b => st.bar >= b[0]).map(b => b[2]);
    G.add(put('bay', all), put('bayend', [[BAY0, 0, 0], [bayR, 0, 0], ...(top ? [[upL, 3.5, 0], [bayR, 3.5, 0]] : [])])); const wl = all.filter(([x, y]) => y || !bk.includes(x)); if (wl.length) G.add(put('wall', wl, { cast: !covered }));
    if (top) { G.add(put('deck', at.slice(n - nu))); G.add(put('stairs', [bayR + .86, 0, 2.3, Math.PI])); W.rects.push([bayR, -.35, bayR + 1.7, 8.2]); } G.add(put(covered ? 'roof' : 'slats', [...at.slice(0, n - nu), ...up]));
    for (let k = 0; k < 2; k++) { const l = all.filter((_, i) => (i >> 1) % 2 === k); if (l.length) G.add(put('sofa' + k, l.map(([x, y]) => [x + 1.72, y + .045, 5.3]), { cast: !covered })); } G.add(put('table', all.map(([x, y]) => [x + 1.42, y + .045, 4.25]), { cast: false }), put('rug', all.map(([x, y]) => [x + 1.65, y, 4.6]), { cast: false }));
    propU.uRoom.value.set(BAY0 - .3, pros ? W.bayR + (top ? 4.4 : 2.8) + 5.7 * pros : bayR + .3, top ? 7.2 : 3.6, covered ? 1 : 0);
    G.add(put('planter2', [[bayR + (top ? 3.6 : 1.1), 0, 3.4], [bayR + (top ? 3.6 : 1.1), 0, 5.4], [BAY0 - 1.0, 0, 8.6]]));
    for (const [lv, n, x, w] of BARS) if (st.bar >= lv) { G.add(put(n, [x, 0, 8.24])); W.rects.push([x - w, 7.36, x + w, 8.4]); }
    if (st.bar >= 5) W.menuBoard?.(G, st.bar);
    if (st.pro) { const x = W.lessonX = bayR + (top ? 4.6 : 3); G.add(put('academy', [x, 0, 0]), put('matnew', [x + .1, 0, 0], { cast: false })); }
    for (let i = 0; i < pros; i++) { const x = W.lessonX + i * 5.7; if (i) G.add(put('academy', [x, 0, 0]), put('matnew', [x + .1, 0, 0], { cast: false })); if (st.pro > 1) G.add(put('monitor', [x + 2.25, 0, 1.75, .3])); const s = sign(i ? 'COACH 2' : pros > 1 ? 'COACH 1' : 'GOLF LESSONS', 3.4, .36, { bg: '#25272a', fg: '#efe6d2', size: .72 }); s.position.set(x + 2.7, 3.57, .355); s.rotation.y = Math.PI; G.add(s); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.52, .86), W.screenM); m.position.set(x + 4.014, 1.55, 2.511); m.rotation.y = Math.PI - .35; G.add(m); W.rects.push([x, -.35, x + 5.4, 8.4]); }
    if (st.tracer) G.add(put('tscreen', all), put('tmast', [[BAY0, 3.33, .62], [bayR, 3.33 + (top ? 3.5 : 0), .62]]));
    // bay numbers on the front beam, or on the edge of the floor above
    { const P = [], U = [], N = [], I = [], m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ map: canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#1c1f1e'; x.fillRect(0, 0, w, h); x.fillStyle = '#efe6d2'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 34px Geist, Arial, sans-serif'; all.forEach((_, i) => x.fillText(i + 1, i % 8 * 64 + 32, (i >> 3) * 42 + 23)); }) }));
      all.forEach(([x, y], i) => { const u = !y && i >= n - nu, X = x + .5, Y = y + (u ? 3.37 : 3.21), z = u ? -.086 : .552, a = i % 8 / 8, v = 1 - (i >> 3) * 42 / 256, k = i * 4; P.push(X + .16, Y - .11, z, X - .16, Y - .11, z, X - .16, Y + .11, z, X + .16, Y + .11, z); U.push(a, v - 42 / 256, a + .125, v - 42 / 256, a + .125, v, a, v); N.push(0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1); I.push(k, k + 1, k + 2, k, k + 2, k + 3); });
      const g = m.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); m.receiveShadow = true; G.add(m); }
    if (st.putt) putting(G, st.putt); else bU.uPut.value.z = 0;
    if (st.lights) G.add(put('flood', [[LEFT + 1, -8], [R - 1, -8], [LEFT + 1, -78], [R - 1, -78], ...(L > 180 ? [[LEFT + 1, -148], [R - 1, -148]] : [])].map(([x, z]) => [x, groundY(x, z), z, x < 0 ? 0 : Math.PI]), { far: 1 }));
    if (st.washer) { G.add(put('washer', [DISP.x + 2.75, 0, DISP.z + .1])); W.rects.push([DISP.x + 1.9, DISP.z - .5, DISP.x + 3.6, DISP.z + .7]); }
    // lake life
    const dy = LAKE - .35; G.add(put('dock', [-52, dy, -30, Math.PI / 2 + .12]), put('boat', [[-88, LAKE - .02, -52, 1.2], [-190, LAKE, -240, 2.3, 1.2], [-330, LAKE, -330, -.7, 1.4], [40, LAKE, -520, 1.9, 1.5], [-61, LAKE - .02, -21.5, 1.75, .9]], { far: 1 }));
    const rk = [], q = rng(77); for (let i = 0; i < 90; i++) { let x, z; if (i < 62) { z = 30 - i * 5.1 + q() * 4; x = -60 - wob(-60, z) + 5 + q() * 7; } else { x = -50 + (i - 62) * 9 + q() * 6; z = -294 - 5 * Math.sin(x * .04) + 5 + q() * 6; } const k = .35 + q() * q() * 1.7; rk.push([x, groundY(x, z) + .05 * k, z, q() * 6.3, [k, k * (.7 + q() * .5), k]]); } G.add(put('rock', rk, { far: 1, cast: false }));
    plant(R, L); W.extra?.(G, st);
  };
  // the putting course by the lake: a kidney of fine turf that follows the ground, with cups, flags and a sign
  const PC = [-42.6, -5.4], edge = a => 5.3 + .75 * Math.sin(a * 2 + .6) + .55 * Math.sin(a * 3 + 2), puttT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), r = rng(31); x.fillStyle = '#6b9a54'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#ffffff12' : '#0000000e'; x.fillRect(i * 32, 0, 32, 256); } for (let i = 0; i < 9000; i++) { x.fillStyle = r() < .5 ? '#ffffff0c' : '#0000000f'; x.fillRect(r() * 256, r() * 256, 1.6, 1.6); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const puttM = new THREE.MeshLambertMaterial({ map: puttT, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), collarM = new THREE.MeshLambertMaterial({ map: puttT, color: 0xa9b38c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); puttM.userData.keep = collarM.userData.keep = 1;
  W.holes = []; W.puttC = PC;
  function putting(G, lv) {
    const turf = (k, lift, m) => { const P = [], N = [], U = [], I = [], RI = 12, SE = 56; for (let i = 0; i <= RI; i++) for (let j = 0; j <= SE; j++) { const a = j / SE * 6.2832, r = edge(a) * k * i / RI, x = PC[0] + Math.cos(a) * r, z = PC[1] + Math.sin(a) * r * 1.12, e = .4; P.push(x, groundY(x, z) + lift, z); const dx = groundY(x + e, z) - groundY(x - e, z), dz = groundY(x, z + e) - groundY(x, z - e), l = Math.hypot(dx, 2 * e, dz); N.push(-dx / l, 2 * e / l, -dz / l); U.push(x / 7, z / 7); if (i < RI && j < SE) { const q = i * (SE + 1) + j; I.push(q, q + 1, q + SE + 1, q + 1, q + SE + 2, q + SE + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const o = new THREE.Mesh(g, m); o.receiveShadow = true; G.add(o); };
    turf(1.13, .035, collarM); turf(1, .05, puttM); bU.uPut.value.set(PC[0], PC[1], 6.6);
    const n = lv > 1 ? 14 : 9, C = ['#d8261c', '#f1efe6', '#f0b916', '#2a5bb8']; W.holes = []; for (let i = 0; i < n; i++) { const a = i * 2.399 + .5, r = Math.sqrt((i + .6) / n) * .84, x = PC[0] + Math.cos(a) * r * edge(a), z = PC[1] + Math.sin(a) * r * edge(a) * 1.12; W.holes.push([x, groundY(x, z) + .05, z]); }
    const cup = new THREE.InstancedMesh(new THREE.CircleGeometry(.058, 18), new THREE.MeshBasicMaterial({ color: 0x0b0f0b, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), n); W.holes.forEach(([x, y, z], i) => { o3.position.set(x, y + .006, z); o3.rotation.set(-Math.PI / 2, 0, 0); o3.scale.setScalar(1); o3.updateMatrix(); cup.setMatrixAt(i, o3.matrix); }); cup.computeBoundingSphere(); G.add(cup, put('flagp', W.holes.map(([x, y, z]) => [x, y, z, 0, [.5, .42, .5]])));
    W.holes.forEach(([x, y, z], i) => G.add(flag(C[i % 4], x, y, z, .42)));
    const r = rng(8); G.add(put('dot', Array.from({ length: n * 2 }, (_, i) => { const h = W.holes[i % n], a = r() * 6.3, d = .35 + r() * 1.3; const x = h[0] + Math.cos(a) * d, z = h[2] + Math.sin(a) * d; return [x, groundY(x, z) + .072, z, r() * 6, .0215]; }), { cast: false }));
    const s = sign(lv > 1 ? 'PUTTING COURSE  18 HOLES' : 'PUTTING GREEN', 2.3, .42, { bg: '#1f3d2e', fg: '#f4efe0', size: .62 }), sx = -35.6, sz = -1.6, sy = groundY(sx, sz); s.position.set(sx, sy + 1.05, sz); s.rotation.y = 1.75; G.add(s); const b = s.clone(); b.rotation.y = 1.75; const back = mesh([[box(2.4, .5, .05), '#2b2f32', [0, 0, -.035]], [box(.07, 1.1, .07), '#2b2f32', [-.95, -.5, -.05]], [box(.07, 1.1, .07), '#2b2f32', [.95, -.5, -.05]]]); back.position.copy(s.position); back.rotation.y = 1.75; G.add(back);
    if (lv > 1) G.add(put('bench', [[-37.2, groundY(-37.2, 1.4), 1.4, Math.PI]]));
  }
  const flagG = (() => { const g = new THREE.PlaneGeometry(.62, .4, 6, 2); g.translate(.32, 0, 0); g.userData.keep = 1; return g; })(), fU = { uT: { value: 0 } };
  function flag(c, x, y, z, k = 1) { const m = new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uFT = fU.uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uFT;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(uFT*7.-position.x*11.)*.06*position.x*1.6;transformed.y-=position.x*.08;'); }; const f = new THREE.Mesh(flagG, m); f.position.set(x, y + 2.28 * k, z); f.scale.setScalar(k > 1.5 ? 2.3 : k < .6 ? .55 : 1.35); f.rotation.y = .5; f.castShadow = true; return f; }
  function plant(R, L) { // where the trees stand
    const r = rng(42), A = W.trees = []; const t = (x, z, s, k) => { if (inland(x, z) < 10) return; A.push({ x, z, y: groundY(x, z), s, r: r() * 6.283, k: k * (.82 + r() * .36), v: r() }); }, pine = () => r() * 3 | 0, broad = () => 3 + (r() * 3 | 0), any = p => r() < p ? pine() : broad();
    // a few along the lake, kept open so the water shows
    for (const [x, z, s, k] of [[-47, -14, 1, .62], [-49.5, -19, 0, .55], [-46, -58, 4, .7], [-49, -92, 0, .78], [-46.5, -97, 1, .72], [-48, -134, 2, .62], [-45.5, -168, 5, .66], [-49, -206, 0, .8], [-46, -212, 1, .8], [-47, -244, 4, .8], [-52, 16, 2, .66], [-55, 24, 0, .72], [-50, 31, 3, .7]]) t(x, z, s, k);
    for (let i = 0; i < 9; i++) t(-30 + i * 17 + r() * 9, -L - 20 - r() * Math.max(6, 262 - L), any(.5), .62 + r() * .2);
    // the course next door
    for (let z = -2; z > -285; z -= 11) { if (r() < .42) t(R + 11 + r() * 4, z + r() * 6, any(.3), .62); t(R + 56 + r() * 9, z + r() * 6, any(.72), .9); if (r() < .85) t(R + 68 + r() * 16, z + r() * 7, any(.75), 1.05); if (r() < .6) t(R + 90 + r() * 26, z + r() * 8, any(.7), 1.1); }
    for (let i = 0; i < 26; i++) t(R + 20 + r() * 34, -272 - r() * 30, any(.7), 1);
    for (let i = 0; i < 40; i++) t(R + 118 + r() * 120, 40 - r() * 330, any(.7), 1.1);
    // behind the lodge and car park
    for (let x = -58; x < R + 60; x += 7) { t(x + r() * 4, 54 + r() * 6, any(.6), .95); t(x + r() * 5, 66 + r() * 12, any(.7), 1.1); if (r() < .5) t(x + r() * 5, 84 + r() * 22, any(.7), 1.15); }
    for (const [x, z, s, k] of [[-55, 6, 1, .8], [-57, -3, 0, .7], [-16.5, 17.5, 4, .62], [bayTree(R), 11, 3, .66], [bayTree(R) + 9, 3, 4, .6], [bayTree(R) + 5, 18, 5, .7], [-48, 23, 2, .8]]) t(x, z, s, k);
    treeT = 0; shadeAll();
  }
  const bayTree = R => Math.max(R - 4, W.bayR + 17);
  function dispenser(G, st) {
    const lv = st.dispLevel || 0, g = new THREE.Group(); g.position.set(DISP.x, 0, DISP.z); g.add(put('disp')); const m = new THREE.Mesh(new THREE.BoxGeometry(2.12, 1, .86), W.ballsM); m.position.z = -.05; g.add(m); W.dispBalls = m; W.dispH = 1.40;
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(2.12, .95), W.glassM); gl.position.set(0, 1.56, -.555); gl.rotation.y = Math.PI; g.add(gl);
    const s = sign('RANGE BALLS', 2.2, .28, { bg: '#1f3d2e', fg: '#f1e8d2', size: .8 }); s.position.set(0, 2.26, -.625); s.rotation.y = Math.PI; const s2 = s.clone(); s2.position.z = .625; s2.rotation.y = 0; g.add(s, s2); G.add(g);
    if (lv >= 2) { const k = [0, 0, .72, .85, 1, 1][lv]; G.add(put('silo', [DISP.x - 2.35, 0, DISP.z + .1, 0, k])); W.rects.push([DISP.x - 3.2, DISP.z - .8, DISP.x - 1.4, DISP.z + .9]); if (lv === 5) { G.add(put('silo', [DISP.x + .4, 0, DISP.z + 5.6, .6, 1])); } } W.setStock(W.stock);
  }
  W.setStock = f => { W.stock = f; const m = W.dispBalls; if (!m) return; const h = Math.max(.02, f * W.dispH); m.scale.y = h; m.position.y = .62 + h / 2; m.visible = f > .001; const u = m.geometry.attributes.uv; if (!m.userData.u) m.userData.u = u.array.slice(); for (let i = 0; i < u.count; i++) { u.array[i * 2] = m.userData.u[i * 2] * 4.2; u.array[i * 2 + 1] = m.userData.u[i * 2 + 1] * h * 2; } u.needsUpdate = true; };

  // ---- load the pictures and models
  // the tree pictures come as one sheet; each picture gets its own layer so neighbours never bleed into each other
  const loadCells = async (n, w, h, col) => {
    const im = new Image(); im.src = base + n; await im.decode(); const c = document.createElement('canvas'); c.width = w * 8; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), out = new Uint8Array(w * h * 4 * 48);
    for (let r = 0; r < 6; r++) { x.clearRect(0, 0, c.width, h); x.drawImage(im, 0, (r + .0238) * im.height / 6, im.width, im.height / 6, 0, 0, w * 8, h); const d = x.getImageData(0, 0, w * 8, h).data; for (let k = 0; k < 8; k++) { let o = (r * 8 + k) * w * h * 4; for (let j = 0; j < h; j++) for (let i = 0, q = (j * w * 8 + k * w) * 4; i < w; i++, q += 4, o += 4) { const a = col ? d[q + 3] / 255 : 1; out[o] = d[q] * a; out[o + 1] = d[q + 1] * a; out[o + 2] = d[q + 2] * a; out[o + 3] = d[q + 3]; } } }
    const t = new THREE.DataArrayTexture(out, w, h, 48); t.format = THREE.RGBAFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; if (col) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
  };
  SETS.dot = dotBall(); // the big detailed ball is only for the shop pictures
  W.ready = (async () => {
    const [cl, ci, ps, pk, pd, tg, tgn, wt, ic, inr, lf, bt, shore] = await Promise.all([loadTex('clouds.webp', { wrapS: 1, aniso: 2 }), loadTex('cirrus.webp', { wrapS: 1 }), loadTex('pano_sun.webp', { srgb: 1, wrapS: 1, aniso: 2 }), loadTex('pano_sky.webp', { srgb: 1, wrapS: 1 }), loadTex('pano_dist.webp', { wrapS: 1, nomip: 1 }), loadTex('turf_col.webp', { srgb: 1, repeat: 1, aniso: 8 }), loadTex('turf_nrm.webp', { repeat: 1, aniso: 4 }), loadTex('water.webp', { repeat: 1, aniso: 4 }), loadCells('imp_col.webp', 256, 340, 1), loadCells('imp_nrm.webp', 128, 170, 0), loadTex('leaf_col.webp', { srgb: 1, aniso: 2 }), loadTex('balls.webp', { srgb: 1, repeat: 1, aniso: 4 }), fetch(base + 'shore.json').then(r => r.json()), loadTiles(), loadSet('props'), loadSet('venue'), loadSet('gear'), loadSet('trees')]);
    sU.uClouds.value = cl; sU.uCirrus.value = ci; sU.uPs.value = ps; sU.uPk.value = pk; sU.uPd.value = pd; gU.uTg.value = tg; gU.uTgn.value = tgn; wU.uW.value = wt; tU.uC.value = ic; tU.uNm.value = inr; T.leaf = lf; W.ballsTex = bt;
    W.ballsM = new THREE.MeshStandardMaterial({ map: bt, roughness: .45 }); W.ballsM.userData.keep = 1; W.glassM = new THREE.MeshStandardMaterial({ color: 0x0c1214, roughness: .04, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 2.2 }); W.glassM.userData.keep = 1;
    const p = [], ix = []; shore.forEach((r, i) => { const a = (i / 2 - 180) * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a), R = r + 6; for (const k of [30, 160, 420, R]) { const q = Math.min(k, R); p.push(s * q, 0, c * q); } const b = i * 4, n = ((i + 1) % shore.length) * 4; for (let k = 0; k < 3; k++) ix.push(b + k, b + k + 1, n + k + 1, b + k, n + k + 1, n + k); }); const g = water.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); water.position.y = LAKE; water.material.side = THREE.DoubleSide;
    buildLand(); const tm = treeMat(); SP.forEach((n, i) => { const m = new THREE.InstancedMesh(SETS[n], tm, 24); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); dm.onBeforeCompile = s => { s.uniforms.uLf = { value: lf }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pc;attribute vec2 pu;varying vec4 vPc;varying vec2 vPu;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPc=pc;vPu=pu;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uLf;varying vec4 vPc;varying vec2 vPu;').replace('#include <map_fragment>', 'if(vPc.a>.5&&texture2D(uLf,vPu).a<.42)discard;'); }; m.customDepthMaterial = dm; scene.add(m); near[i] = m; });
  })();
  { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#3f78b8'); g.addColorStop(.5, '#b7d4e6'); g.addColorStop(.51, '#4e7a3c'); g.addColorStop(1, '#2c4d25'); x.fillStyle = g; x.fillRect(0, 0, 256, 160); x.strokeStyle = '#ffd94a'; x.lineWidth = 5; x.beginPath(); x.moveTo(120, 158); x.quadraticCurveTo(128, 6, 176, 86); x.stroke(); x.fillStyle = '#0d1412d0'; x.fillRect(8, 8, 82, 58); x.fillStyle = '#fff'; x.font = '700 26px system-ui'; x.fillText('164', 18, 38); x.font = '500 13px system-ui'; x.fillText('yards carry', 18, 56); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; W.screenM = new THREE.MeshBasicMaterial({ map: t }); W.screenM.userData.keep = 1; W.screenM.color.setScalar(.8); }

  // ---- time of day (hours) and weather
  const KEY = [ // hour, sun colour, sun, sky light, zenith, horizon, ambient tint, haze
    [5, '#8fa4dc', .5, .8, '#0c1838', '#2c3a5a', '#6a7cab', '#2c3650'], [6.3, '#ff9a55', 2.0, 1.25, '#3a62a0', '#f3b98c', '#a9b4d4', '#d9b3a0'], [8.5, '#ffdcae', 3.6, 1.45, '#1c56ac', '#a9c9e6', '#b9d0ee', '#b4cbe0'],
    [12, '#fff1dc', 4.3, 1.6, '#154da6', '#9dc3e6', '#bcd3f0', '#aac6e0'], [16, '#ffe7c4', 4.1, 1.5, '#1a52a8', '#a8cae8', '#bcd2ee', '#b0c9e0'], [18.4, '#ffb070', 3.6, 1.55, '#355b98', '#f6bd86', '#bcc3de', '#d8bba6'], [19.8, '#e8785a', 1.2, 1.2, '#22366e', '#d07c62', '#9a96c0', '#8f6f7e'], [21.2, '#9db2ec', .5, .85, '#0a1230', '#1b2744', '#6678a8', '#1a2540'], [29, '#8fa4dc', .5, .8, '#0c1838', '#2c3a5a', '#6a7cab', '#2c3650']].map(k => [k[0], new C(k[1]), k[2], k[3], ...k.slice(4).map(c => new C(c))]);
  const grey = new C('#8a949a'), tmp = new C(), GR = new C(.10, .13, .05); let shT = -99;
  W.setTime = (h, wet = 0) => {
    let i = 0; while (i < KEY.length - 2 && h > KEY[i + 1][0]) i++; const a = KEY[i], b = KEY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1), L = (k, o) => o.lerpColors(a[k], b[k], t);
    L(1, sun.color); sun.intensity = lerp(a[2], b[2], t) * (1 - .72 * wet); let am = lerp(a[3], b[3], t) * (1 + .1 * wet); L(4, sU.uTop.value).lerp(grey, wet * .8); L(5, sU.uHor.value).lerp(grey, wet * .7); const amb = L(6, tmp).clone().lerp(new C('#c4ccd2'), wet * .7); L(7, sU.uHaze.value).lerp(grey, wet * .6);
    const night = W.night = clamp((h - 19.2) / 1.5, 0, 1); sU.uNight.value = propU.uNight.value = night; if (W.lit && night > 0) { sun.intensity = lerp(sun.intensity, 2.4, night); sun.color.lerp(new C('#fff1d8'), night); am = lerp(am, .8, night); amb.lerp(new C('#b9c6dc'), night * .7); }
    const el = Math.sin(clamp((h - 5.4) / 14.8, .03, .97) * Math.PI), az = lerp(1.25, -1.25, (h - 6) / 14); W.sunDir.set(Math.sin(az) * .85, Math.max(.24, el * .86), .5).normalize(); if (night > .8) W.sunDir.set(-.28, .8, -.3).normalize();
    // backdrop colours use the real sky's strength, even when floodlights are on
    const real = lerp(a[2], b[2], t) * (1 - .72 * wet); sU.uSunC.value.copy(L(1, new C())).multiplyScalar(real * .92 * (1 - .75 * night)); sU.uAmbC.value.copy(amb).multiplyScalar(am * .9 * (1 - .45 * night)); sU.uGrey.value = wet; sU.uFog.value = lerp(1 / 12000, 1 / 1300, wet); gU.uWet.value = propU.uWet.value = wet; sU.uTop.value.multiplyScalar(1); W.screenM.color.setScalar(.85);
    fill.color.copy(amb).lerp(sun.color, .5); fill.intensity = am * .42; hemi.color.copy(amb); hemi.groundColor.copy(GR).multiplyScalar(1.6).lerp(sun.color, .06); hemi.intensity = am * 1.05; scene.environmentIntensity = .62; scene.fog.color.copy(sU.uHaze.value); scene.fog.near = 40; scene.fog.far = lerp(5200, 900, wet);
    const k = 1 / Math.PI; tU.uS.value.copy(sun.color).multiplyScalar(sun.intensity * k * 1.5 * (1 - .75 * (W.lit ? night : 0))); tU.uA.value.copy(amb).multiplyScalar(am * .42); tU.uGr.value.copy(GR).multiplyScalar(am * .9 + sun.intensity * .12); bU.uS.value.copy(sun.color).multiplyScalar(sun.intensity * k * (.35 + .65 * W.sunDir.y) * .9); bU.uA.value.copy(amb).multiplyScalar(am * .33); netM.uniforms.uL.value.copy(amb).multiplyScalar(.10 + .05 * am);
    gU.uCS.value = .34 * clamp(sun.intensity / 3, 0, 1) * (1 - wet) * (1 - night); shade.material.uniforms.uK.value = .60 * clamp(sun.intensity / 3, 0, 1); envSky.material.uniforms.uG.value.copy(GR).multiplyScalar(.5 * am + .28 * sun.intensity);
    if (Math.abs(h + wet * 3 - envKey) > 1.1 && sU.uClouds.value) { envKey = h + wet * 3; relight(); } if (Math.abs(h - shT) > .5) { shT = h; if (W.trees.length) shadeAll(); }
  };
  W.relight = () => { envKey = -99; shT = -99; };
  W.update = (dt, p) => {
    sU.uT.value += dt; wU.uWT.value += dt; bU.uT.value += dt; gU.uT.value += dt; fU.uT.value += dt; bU.uP.value.copy(p); if ((treeT -= dt) <= 0) { treeT = .5; W.bucket(p); const s = [...gU.uG.value].filter(v => v.w).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.z) - Math.hypot(b.x - p.x, b.y - p.z)); bU.uG.value.forEach((v, i) => s[i] && v.copy(s[i])); }
    const s = 60 / 2048 * 4, c = renderer.__cam || p, sx = Math.round(p.x / s) * s, sz = Math.round((p.z - 6) / s) * s; sun.target.position.set(sx, p.y, sz); sun.position.set(sx, p.y, sz).addScaledVector(W.sunDir, 90);
  };
  W.setQuality = q => { bl.instanceCount = q ? NB : 3200; farQ = q ? 1 : .55; if (!q) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } };
  return W;
}
