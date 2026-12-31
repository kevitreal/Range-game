// Everything modelled in Blender except people: one packed file per set, one material with a stack of surface tiles.
import * as THREE from './three.js';
export const base = new URL('../assets/', import.meta.url).href, SETS = {}, propU = { uNight: { value: 0 }, uWet: { value: 0 }, uRoom: { value: new THREE.Vector4(0, 0, 0, 0) } };
// warm light inside the hitting bays: x from, x to, height, how much the roof shades it by day
export const ROOM = `uniform vec4 uRoom;varying vec3 vWp;vec3 room(float n){float k=smoothstep(uRoom.x-.4,uRoom.x+.2,vWp.x)*smoothstep(uRoom.y+.4,uRoom.y-.2,vWp.x)*smoothstep(-1.4,1.2,vWp.z)*step(vWp.z,11.)*step(vWp.y,uRoom.z);return vec3(1.,.80,.58)*k*mix(.20*uRoom.w,.42+.30*uRoom.w,n);}`;
const TILE = [1, 1.2, 1, 1.6, 1.6, 2, .8, 1.2, .5, 1, .5, .2], NL = TILE.length;
export const texs = {}, TL = new THREE.TextureLoader(), prog = { n: 0, d: 0, cb: null };
export const track = p => { prog.n++; return p.then(r => { prog.d++; prog.cb?.(prog.d / prog.n); return r; }); }; // drives the loading bar
export const loadTex = (n, o = {}) => track(TL.loadAsync(base + n)).then(t => { if (o.srgb) t.colorSpace = THREE.SRGBColorSpace; if (o.repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.wrapS) t.wrapS = THREE.RepeatWrapping; t.anisotropy = o.aniso || 1; if (o.flip === false) t.flipY = false; if (o.nomip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } return t; });
async function strip(n, srgb) { // tall image -> texture array
  const im = await track(new THREE.ImageLoader().loadAsync(base + n)), w = im.width, c = document.createElement('canvas'); c.width = w; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const d = new Uint8Array(x.getImageData(0, 0, w, im.height).data.buffer); for (let l = 0; l < NL; l++) { /* rows bottom-up inside each layer */ const o = l * w * w * 4, r = new Uint8Array(w * 4); for (let y = 0; y < w / 2; y++) { const a = o + y * w * 4, b = o + (w - 1 - y) * w * 4; r.set(d.subarray(a, a + w * 4)); d.copyWithin(a, b, b + w * 4); d.set(r, b); } }
  const t = new THREE.DataArrayTexture(d, w, w, NL); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
export const tileU = { uTc: { value: null }, uTn: { value: null } };
export function propMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, side: o.side || THREE.FrontSide, envMapIntensity: 1 }); m.alphaToCoverage = true; m.userData.keep = 1; m.defines = { ...(o.tint ? { TINT: 1 } : {}) };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, tileU, propU);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 pc,pl;attribute vec2 pu;uniform float uScale;varying vec4 vPc,vPl;varying vec2 vPu;varying vec3 vWp;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvPc=pc;vPc.rgb*=vPc.rgb;vPl=pl;vPu=pu;vec4 wP=vec4(position,1.);\n#ifdef USE_INSTANCING\nwP=instanceMatrix*wP;\n#endif\nvWp=(modelMatrix*wP).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray;uniform sampler2DArray uTc,uTn;uniform float uNight,uWet;varying vec4 vPc,vPl;varying vec2 vPu;
      ${ROOM}vec4 gNr;float gL;
      vec3 pN(vec3 N,vec3 P,vec2 u,vec3 t){vec3 a=dFdx(P),b=dFdy(P);vec2 c=dFdx(u),d=dFdy(u);vec3 bp=cross(b,N),ap=cross(N,a);vec3 T=bp*c.x+ap*d.x,B=bp*c.y+ap*d.y;float k=max(dot(T,T),dot(B,B));float s=k==0.?0.:inversesqrt(k);return normalize(T*(t.x*s)+B*(t.y*s)+N*t.z);}`)
      .replace('#include <map_fragment>', `gL=floor(vPl.x*255.+.5);
      if(gL>10.5){vec2 q=abs(fract(vPu*4.)-.5);float fw=max(fwidth(vPu.x),fwidth(vPu.y))*4.;float hw=mix(.022,.06,smoothstep(1.2,4.,length(vViewPosition)));float a=smoothstep(.5-hw-fw,.5-hw+fw*.5,max(q.x,q.y));a=mix(a,.24,smoothstep(.35,1.1,fw));if(a<.04)discard;diffuseColor.a=a;}
      gNr=texture(uTn,vec3(vPu,gL));vec3 tc=texture(uTc,vec3(vPu,gL)).rgb;diffuseColor.rgb=vPc.rgb*tc*(gL<.5?1.12:gL==3.||gL==4.||gL==10.?1.:1.45);if(gL>10.5)diffuseColor.rgb=max(diffuseColor.rgb,vec3(.09,.10,.105));
      #ifdef USE_INSTANCING_COLOR
      diffuseColor.rgb*=vColor;
      #endif`).replace('#include <color_fragment>', '')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vPc.a*(gL<.5?.55+.9*gNr.b:gL==6.?.55+gNr.b:gNr.b),.04,1.);roughnessFactor=mix(roughnessFactor,roughnessFactor*.45,uWet*step(.5,vNormal.y));')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vPl.y*(gL<.5?.7:1.);')
      .replace('#include <normal_fragment_maps>', 'vec3 tn=vec3(gNr.xy*2.-1.,0.);tn.z=sqrt(max(.1,1.-dot(tn.xy,tn.xy)));normal=pN(normal,-vViewPosition,vPu,tn);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*room(uNight)*(.35+.65*vPl.w);if(vPl.z>.3){float gl=step(diffuseColor.b,.12);totalEmissiveRadiance+=gl>.5?vec3(1.,.70,.36)*uNight*(.55+.5*sin(floor(vPu.x*1.3)*5.+floor(vPu.y)*3.)):diffuseColor.rgb*(.25+2.6*uNight)*vPl.z;}')
      .replace('#include <aomap_fragment>', 'float aO=vPl.w;reflectedLight.indirectDiffuse*=mix(vec3(.30,.27,.23),vec3(1.),aO);reflectedLight.indirectSpecular*=mix(aO*aO,1.,.12);reflectedLight.directDiffuse*=mix(1.,smoothstep(.0,.5,aO),.45);');
  }; return m;
}
export const PM = propMat(), PM2 = propMat({ side: THREE.DoubleSide }); // shared
// a model file: a table of contents plus the raw numbers, written as text because some hosts refuse binary files
export const pack = n => track(fetch(base + n + '.json').then(r => r.json())).then(({ h, b }) => { if (Uint8Array.fromBase64) return [h, Uint8Array.fromBase64(b).buffer]; const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return [h, u.buffer]; });
export async function loadSet(n) {
  const [j, b] = await pack(n);
  for (const k in j) { const h = j[k], g = new THREE.BufferGeometry(), at = (T, o, it, nm = true) => new THREE.BufferAttribute(new T(b, o, h.n * it), it, nm);
    const p = new Int16Array(b, h.pos, h.n * 4), f = new Float32Array(h.n * 3); for (let i = 0; i < h.n; i++) for (let c = 0; c < 3; c++) f[i * 3 + c] = p[i * 4 + c] / 32767 * h.s;
    const q = new Int16Array(b, h.uv, h.n * 2), u = new Float32Array(h.n * 2); for (let i = 0; i < u.length; i++) u[i] = q[i] / 32767 * h.u;
    g.setAttribute('position', new THREE.BufferAttribute(f, 3)); g.setAttribute('normal', at(Int8Array, h.nrm, 4)); g.setAttribute('pu', new THREE.BufferAttribute(u, 2)); g.setAttribute('pc', at(Uint8Array, h.col, 4)); g.setAttribute('pl', at(Uint8Array, h.lay, 4)); g.setIndex(new THREE.BufferAttribute(h.b ? new Uint32Array(b, h.ix, h.i) : new Uint16Array(b, h.ix, h.i), 1)); g.userData.keep = 1; SETS[k] = g; }
}
let tl = null; export const loadTiles = () => tl || (tl = Promise.all([strip('tiles_col.webp', 1), strip('tiles_nr.webp')]).then(([a, b]) => { tileU.uTc.value = a; tileU.uTn.value = b; }));
// one prop, or many copies: at = [[x,y,z,ry,scale,colour]]
export function put(n, at, o = {}) {
  const g = SETS[n]; if (!g) { console.error('missing model', n); return new THREE.Group(); } const mat = o.mat || (o.dbl ? PM2 : PM);
  if (!at || !Array.isArray(at[0])) { const [x = 0, y = 0, z = 0, ry = 0, s = 1] = at || [], m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = o.cast !== false; m.receiveShadow = true; return m; }
  const m = new THREE.InstancedMesh(g, mat, at.length), d = new THREE.Object3D(), c = new THREE.Color(); at.forEach(([x, y, z, ry = 0, s = 1, col], i) => { d.position.set(x, y, z); d.rotation.set(0, ry, 0); Array.isArray(s) ? d.scale.set(...s) : d.scale.setScalar(s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (o.colour) m.setColorAt(i, c.set(col || '#fff')); }); m.castShadow = o.cast !== false; m.receiveShadow = true; if (o.far) m.frustumCulled = false; else m.computeBoundingSphere(); return m;
}
