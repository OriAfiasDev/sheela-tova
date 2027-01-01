// Assets for episode 002 (why is the sky blue): sun, prism, bead waves, air molecules, scatter ripples,
// planet with atmosphere, sky dome, cone cells, clouds, moon and Mars ground, a glass of milky water.
import * as THREE from 'three';
import { softSprite } from './core.js';
let seed = 77; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const SPEC = [ // colour, wavelength in nm (approximate centre of each band)
  { name: 'אדום', c: 0xff3b30, nm: 680 }, { name: 'כתום', c: 0xff8a1f, nm: 610 }, { name: 'צהוב', c: 0xffd60a, nm: 580 },
  { name: 'ירוק', c: 0x34c759, nm: 530 }, { name: 'כחול', c: 0x2f7bff, nm: 470 }, { name: 'אינדיגו', c: 0x4b3bff, nm: 440 },
  { name: 'סגול', c: 0x9b3bff, nm: 410 } ];
export function glow(color = '#ffffff', size = 4, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}
export function makeSun(r = 1) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.MeshBasicMaterial({ color: 0xfff4c2 }));
  const halo = glow('#ffd76a', r * 7, 0.9), halo2 = glow('#fff6d8', r * 3.2, 1);
  g.add(core, halo, halo2); return { group: g, core, halo, halo2 };
}
export function makePrism() {
  const sh = new THREE.Shape(); const a = 1.1; sh.moveTo(0, a); sh.lineTo(-a * 0.95, -a * 0.6); sh.lineTo(a * 0.95, -a * 0.6); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1.2, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3 }); geo.center();
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.38, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false }));
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
  const g = new THREE.Group(); g.add(m, edges); return g;
}
export function beam(color = 0xffffff, r = 0.06, emissive = 1.6) { // a unit-length glowing rod along +x starting at the origin
  const geo = new THREE.CylinderGeometry(r, r, 1, 16, 1, true); geo.rotateZ(-Math.PI / 2); geo.translate(0.5, 0, 0);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
}
export function setBeam(m, a, b, width = 1) { // stretch a beam from point a to b
  const d = b.clone().sub(a); const L = d.length(); m.position.copy(a); m.scale.set(Math.max(1e-4, L), width, width);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
}
export function beadWave(color, n = 140, r = 0.05) { // a travelling wave drawn with glowing beads
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.4, roughness: 0.3 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
  im.userData.set = ({ x0 = -4, x1 = 4, amp = 0.5, wl = 1, phase = 0, y = 0, z = 0, reveal = 1, scale = 1 }) => {
    for (let i = 0; i < n; i++) { const u = i / (n - 1); const x = x0 + (x1 - x0) * u; const on = u <= reveal ? 1 : 0;
      p.set(x, y + Math.sin((x / wl) * Math.PI * 2 - phase) * amp, z); s.setScalar(on * scale); m.compose(p, q, s); im.setMatrixAt(i, m); }
    im.instanceMatrix.needsUpdate = true; };
  return im;
}
export function airField(n = 220, box = [16, 9, 10]) { // nitrogen (blue pairs) and oxygen (red pairs) drifting
  const mk = (c) => new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 20, 14), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1 }), n * 2);
  const N2 = mk(0x5b8cff), O2 = mk(0xff5a5f); const items = [];
  for (let i = 0; i < n; i++) items.push({ o: rnd() < 0.78 ? 0 : 1, p: new THREE.Vector3((rnd() - 0.5) * box[0], (rnd() - 0.5) * box[1], (rnd() - 0.5) * box[2]), a: new THREE.Vector3(rnd(), rnd(), rnd()).normalize(), w: 0.4 + rnd(), ph: rnd() * 6 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3(), off = new THREE.Vector3();
  const set = (t, { scale = 1, spread = 1, center = new THREE.Vector3() } = {}) => { let kn = 0, ko = 0;
    for (const it of items) { q.setFromAxisAngle(it.a, t * it.w + it.ph); off.set(0.115, 0, 0).applyQuaternion(q);
      p.copy(it.p).multiplyScalar(spread).add(center); p.x += Math.sin(t * 0.3 + it.ph) * 0.2; p.y += Math.cos(t * 0.25 + it.ph) * 0.2;
      const im = it.o ? O2 : N2; let k = it.o ? ko : kn; s.setScalar(scale);
      m.compose(p.clone().add(off), q, s); im.setMatrixAt(k++, m); m.compose(p.clone().sub(off), q, s); im.setMatrixAt(k++, m);
      if (it.o) ko = k; else kn = k; }
    N2.count = kn; O2.count = ko; N2.instanceMatrix.needsUpdate = O2.instanceMatrix.needsUpdate = true; };
  const g = new THREE.Group(); g.add(N2, O2); return { group: g, set, items };
}
export function dumbbell(color, r = 0.5) {
  const g = new THREE.Group(); const mat = new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1 });
  const a = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 32), mat), b = a.clone(); a.position.x = r * 0.95; b.position.x = -r * 0.95; a.castShadow = b.castShadow = true; g.add(a, b); return g;
}
export function rippleSet(n = 6) { // expanding spherical shells, used for light leaving a molecule in all directions
  const g = new THREE.Group(); const shells = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, wireframe: false }));
    shells.push(m); g.add(m); }
  g.userData.set = (t, { color = 0x2f7bff, rate = 1.5, maxR = 3, strength = 1 }) => {
    shells.forEach((m, i) => { const ph = ((t * rate + i / n) % 1); m.scale.setScalar(0.3 + ph * maxR); m.material.color.setHex(color); m.material.opacity = (1 - ph) * 0.28 * strength; m.visible = strength > 0.01; }); };
  return g;
}
export function makePlanet(r = 3) {
  const g = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const x = cv.getContext('2d');
  x.fillStyle = '#1f5fa8'; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60; i++) { x.fillStyle = ['#3f8f4a', '#6aa84f', '#c9b27a', '#2f7a3e'][i % 4]; x.beginPath(); const cx = rnd() * 1024, cy = 80 + rnd() * 350, rr = 20 + rnd() * 70;
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, q = rr * (0.6 + rnd() * 0.6); x.lineTo(cx + Math.cos(a) * q * 1.6, cy + Math.sin(a) * q); } x.fill(); }
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 30); x.fillRect(0, 482, 1024, 30);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }));
  const atm = new THREE.Mesh(new THREE.SphereGeometry(r * 1.12, 96, 64), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(0x4fa3ff) }, k: { value: 1 } },
    vertexShader: 'varying vec3 n;varying vec3 v;void main(){n=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);v=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 c;uniform float k;varying vec3 n;varying vec3 v;void main(){float f=pow(1.-abs(dot(n,v)),2.2);gl_FragColor=vec4(c*f*1.6*k,f*k);}' }));
  g.add(ball, atm); return { group: g, ball, atm };
}
export function skyDome(r = 60) { // vertical gradient dome; colours set per frame
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color(0x2f6fd6) }, mid: { value: new THREE.Color(0x7fb8ff) }, bot: { value: new THREE.Color(0xd9ecff) }, sun: { value: new THREE.Vector3(0, 0.3, -1) }, sunC: { value: new THREE.Color(0xfff2c0) }, sunK: { value: 0.0 } },
    vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 top,mid,bot,sunC,sun;uniform float sunK;varying vec3 d;void main(){float h=clamp(d.y,-0.2,1.);vec3 c=h<0.25?mix(bot,mid,smoothstep(-0.05,0.25,h)):mix(mid,top,smoothstep(0.25,0.9,h));float s=max(0.,dot(normalize(d),normalize(sun)));c+=sunC*(pow(s,8.)*0.6+pow(s,120.)*2.)*sunK;gl_FragColor=vec4(c,1.);}' });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), mat); return m;
}
export function coneCell(color) { // a photoreceptor: tapered body plus a glowing tip
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.5, 2.6, 40), new THREE.MeshPhysicalMaterial({ color: 0xf2d7cf, roughness: 0.4, clearcoat: 0.6, transmission: 0 }));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 40), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.15, roughness: 0.3 }));
  tip.position.y = 1.75; const g2 = glow('#ffffff', 2.2, 0); g2.position.y = 1.9; body.castShadow = tip.castShadow = true;
  g.add(body, tip, g2); g.userData = { tip, glow: g2, color }; return g;
}
export function makeCloud(n = 26) {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  for (let i = 0; i < n; i++) { const r = 0.55 + rnd() * 0.75; const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), mat);
    m.position.set((rnd() - 0.5) * 4.2, Math.abs(rnd() - 0.3) * 1.1, (rnd() - 0.5) * 1.6); m.castShadow = true; g.add(m); }
  return g;
}
export function ground(color, { size = 60, bumps = 0.35, craters = 0 } = {}) {
  const geo = new THREE.PlaneGeometry(size, size, 160, 160); geo.rotateX(-Math.PI / 2); const pos = geo.attributes.position;
  const cr = []; for (let i = 0; i < craters; i++) cr.push([(rnd() - 0.5) * size * 0.6, -rnd() * size * 0.45, 0.4 + rnd() * 1.8]);
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i);
    let y = (Math.sin(x * 0.35) * Math.cos(z * 0.27) + Math.sin(x * 1.3 + z * 0.9) * 0.25) * bumps;
    for (const [cx, cz, r] of cr) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.4) y += d < 1 ? -(1 - d * d) * r * 0.25 : (1.4 - d) * r * 0.2; }
    pos.setY(i, y); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.97 })); m.receiveShadow = true; return m;
}
export function starField(n = 900, r = 80) {
  const g = new THREE.BufferGeometry(); const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2, s = Math.sqrt(1 - u * u); a[i * 3] = s * Math.cos(th) * r; a[i * 3 + 1] = Math.abs(u) * r; a[i * 3 + 2] = s * Math.sin(th) * r; }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, sizeAttenuation: true, transparent: true, opacity: 0.9 }));
}
export function milkGlass() {
  const g = new THREE.Group();
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.78, 2.4, 64, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.05, transparent: true, opacity: 0.22, side: THREE.DoubleSide, clearcoat: 1, depthWrite: false }));
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 64), new THREE.MeshPhysicalMaterial({ color: 0xeaf6ff, roughness: 0.1, transparent: true, opacity: 0.5 }));
  base.position.y = -1.14;
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.79, 1.9, 64), new THREE.MeshPhysicalMaterial({ color: 0xcfe6ff, roughness: 0.2, transparent: true, opacity: 0.55, emissive: 0x3d7bff, emissiveIntensity: 0, depthWrite: false }));
  water.position.y = -0.2; g.add(water, glass, base); g.userData = { water }; return g;
}
export function phone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.12), new THREE.MeshPhysicalMaterial({ color: 0x1b1f2e, roughness: 0.3, clearcoat: 1 }));
  const led = new THREE.Mesh(new THREE.CircleGeometry(0.06, 24), new THREE.MeshBasicMaterial({ color: 0xffffff })); led.position.set(0.25, 0.7, 0.065);
  const lg = glow('#ffffff', 0.9, 1); lg.position.copy(led.position); lg.position.z += 0.05; g.add(body, led, lg); return g;
}
export function lightCone(color = 0xfff6e0, len = 6, r = 1.1) { // a soft volumetric cone along +x
  const geo = new THREE.ConeGeometry(r, len, 48, 1, true); geo.rotateZ(Math.PI / 2); geo.translate(len / 2, 0, 0);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
}
// physics for the infographics (relative values, 380-700 nm)
export const planck = (nm, T = 5778) => { const l = nm * 1e-9, h = 6.626e-34, c = 3e8, k = 1.381e-23; return 1 / (Math.pow(l, 5) * (Math.exp(h * c / (l * k * T)) - 1)); };
export const rayleigh = (nm) => Math.pow(400 / nm, 4);
export const cone = (nm, peak, w) => Math.exp(-0.5 * Math.pow((nm - peak) / w, 2));
export const nmColor = (nm) => { // rough visible-spectrum colour for a wavelength
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = -(nm - 645) / 65; } else r = 1;
  const f = nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : nm > 700 ? 0.3 + 0.7 * (780 - nm) / 80 : 1; return new THREE.Color(r * f, g * f, b * f);
};
