// Light speed lines round the edge of the view while running.
import * as THREE from './three.js';
export function createStreaks(scene) {
  const N = 64, p = [], a = [], ix = []; for (let i = 0; i < N; i++) { const b = i * 3, an = (i + .5) / N * 6.2832, s = (i * .6180339) % 1; for (const c of [0, -1, 1]) { p.push(c, c ? 1 : 0, 0); a.push(an, s); } ix.push(b, b + 1, b + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('sd', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(ix);
  const U = { uT: { value: 0 }, uK: { value: 0 }, uA: { value: 2 } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec2 sd;uniform float uT,uK,uA;varying float vA,vY;float h(float n){return fract(sin(n*91.7)*4375.5);}
    void main(){float c=uT*(2.1+1.5*sd.y)+sd.y*7.,k=fract(c),n=floor(c)+sd.y*63.;float an=sd.x+(h(n)-.5)*.22,on=step(.22,h(n+3.1));
    float r0=mix(.60,.98,h(n+1.7))+k*.32,r1=r0+mix(.30,.80,h(n+5.3))*(.5+k);float r=mix(r0,r1,position.y);vec2 d=vec2(cos(an)*uA,sin(an)),e=normalize(d),t=vec2(-e.y,e.x);
    vec2 q=d*r+t*position.x*mix(.005,.017,h(n+8.))*(.6+.6*uK);vA=on*uK*sin(3.1416*k)*mix(.34,.80,h(n+2.3));vY=position.y;gl_Position=vec4(q.x/uA,q.y,0.,1.);}`,
    fragmentShader: 'varying float vA,vY;void main(){gl_FragColor=vec4(1.,1.,1.,vA*smoothstep(0.,.55,vY));}' }));
  m.frustumCulled = false; m.renderOrder = 99; m.visible = false; scene.add(m);
  return { mesh: m, U, update(dt, k, aspect) { U.uT.value = (U.uT.value + dt) % 600; U.uK.value = k; U.uA.value = aspect; m.visible = k > .03; } };
}
