// Assets for episode 004 (tickling): a cartoon hand, a feather, a fly, a lever robot with a foam tip,
// a brain with a touch strip and a cerebellum, sound rings, an ape head, a meter.
import * as THREE from 'three';
import { softSprite } from './core.js';
let seed = 404; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, ...o });
const lerp = (a, b, x) => a + (b - a) * x;
export function glow(color = '#ffffff', size = 4, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s;
}
// An open cartoon hand, palm facing +z, fingers up. set(curl) bends the fingers (0 open, 1 fist), wiggle for tickling.
export function makeHand(skin = 0xffc9a0) {
  const g = new THREE.Group(); const m = phys({ color: skin, roughness: 0.55, clearcoat: 0.2 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.5, 0.35, 8, 24), m); palm.scale.set(1.1, 1, 0.42); palm.castShadow = true; g.add(palm);
  const fingers = [];
  [[-0.42, 0.62, 0.55], [-0.14, 0.72, 0.66], [0.14, 0.72, 0.62], [0.4, 0.62, 0.5]].forEach(([x, y, len]) => {
    const piv = new THREE.Group(); piv.position.set(x, y, 0);
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, len, 6, 16), m); f.position.y = len / 2 + 0.05; f.castShadow = true; piv.add(f); g.add(piv); fingers.push(piv);
  });
  const tp = new THREE.Group(); tp.position.set(-0.55, 0.0, 0.05); tp.rotation.z = 0.9;
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.45, 6, 16), m); th.position.y = 0.3; tp.add(th); g.add(tp);
  const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.7, 24), m); wrist.scale.z = 0.5; wrist.position.y = -0.85; g.add(wrist);
  g.userData.set = (curl = 0, wig = 0, t = 0) => { fingers.forEach((p, i) => { p.rotation.x = curl * 1.3 + wig * Math.sin(t * 18 + i * 1.3) * 0.35; }); tp.rotation.x = curl * 0.6; };
  return g;
}
export function makeFeather(color = '#ffd76a') {
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; const x = cv.getContext('2d');
  x.strokeStyle = color; x.lineCap = 'round';
  for (let i = 0; i < 90; i++) { const y = 120 + i * 9.5, w = 110 * Math.sin(Math.min(1, i / 80) * Math.PI) + 10; x.lineWidth = 5; x.globalAlpha = 0.9;
    x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 - w * 0.6, y - 20, 128 - w, y - 45); x.stroke(); x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + w * 0.6, y - 20, 128 + w, y - 45); x.stroke(); }
  x.globalAlpha = 1; x.strokeStyle = '#fff6d8'; x.lineWidth = 10; x.beginPath(); x.moveTo(128, 60); x.lineTo(128, 1010); x.stroke();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  const geo = new THREE.PlaneGeometry(0.7, 2.8, 1, 24); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.pow(p.getY(i) / 1.4, 2) * 0.25); geo.computeVertexNormals();
  return new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: t, transparent: true, side: THREE.DoubleSide, alphaTest: 0.05, roughness: 0.7 }));
}
export function makeFly() {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 24, 16), phys({ color: 0x1f2430 })); body.scale.set(1.5, 1, 1); g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), phys({ color: 0x1f2430 })); head.position.x = 0.2; g.add(head);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), phys({ color: 0xb02020 })); e.position.set(0.24, 0.04, s * 0.05); g.add(e); }
  const wm = new THREE.MeshPhysicalMaterial({ color: 0xdfefff, transparent: true, opacity: 0.55, roughness: 0.1, side: THREE.DoubleSide });
  const wings = [-1, 1].map(s => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), wm); w.scale.set(1.4, 0.6, 1); w.position.set(-0.05, 0.1, s * 0.12); w.rotation.x = Math.PI / 2; g.add(w); return w; });
  g.userData.set = (t) => { wings.forEach((w, i) => { w.rotation.x = Math.PI / 2 + (i ? 1 : -1) * (0.3 + Math.sin(t * 40) * 0.15); }); };
  return g;
}
// The robot from the 1998-1999 experiments: a post, a rod that rocks, a foam pad at the far end.
export function makeRobot() {
  const g = new THREE.Group(); const metal = phys({ color: 0xcfd6e6, metalness: 0.6, roughness: 0.3 }); const dark = phys({ color: 0x2b3370 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.3, 32), dark); base.position.y = -1.2; g.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 16), metal); post.position.y = -0.4; g.add(post);
  const rock = new THREE.Group(); rock.position.y = 0.45; g.add(rock);
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), phys({ color: 0xffc93c, metalness: 0.5 })); rock.add(joint);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.2, 16), metal); rod.rotation.z = Math.PI / 2; rock.add(rod);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), phys({ color: 0xff6b6b })); knob.position.x = -2.1; rock.add(knob);
  const foam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5, 4, 4, 4), phys({ color: 0xffe14d, roughness: 0.95, clearcoat: 0 })); foam.position.set(2.1, -0.25, 0); rock.add(foam);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), new THREE.MeshStandardMaterial({ color: 0x2ec4b6, emissive: 0x2ec4b6, emissiveIntensity: 1.5 })); led.position.set(0, -0.7, 0.13); g.add(led);
  g.userData = { rock, foam, knob, led, set(a) { rock.rotation.z = a; } };
  return g;
}
// Brain with a touch strip across the top (somatosensory) and the cerebellum at the back.
export function makeBrain2() {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(1, 128, 96); const pos = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = Math.sin(v.x * 9 + Math.sin(v.y * 7) * 2) * Math.cos(v.z * 8 + v.y * 5) * 0.05 + Math.sin(v.y * 14 + v.z * 3) * 0.025;
    v.multiplyScalar(1 + n); v.x *= 0.82; v.y *= 0.72; v.z *= 1.05; pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const cortex = new THREE.Mesh(geo, phys({ color: 0xf2a1b5, roughness: 0.45, clearcoat: 0.8 })); cortex.castShadow = true; g.add(cortex);
  const stripM = new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xffa000, emissiveIntensity: 0, transparent: true, opacity: 0.9 });
  const strip = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 12, 64, Math.PI), stripM); strip.rotation.set(0, Math.PI / 2, 0); strip.position.y = 0.02; strip.scale.set(1, 0.86, 1); g.add(strip);
  const cereM = phys({ color: 0xe88aa3, roughness: 0.5, emissive: 0x2ec4b6, emissiveIntensity: 0 });
  const cere = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), cereM); cere.scale.set(1.3, 0.7, 0.9); cere.position.set(0, -0.62, -0.75); g.add(cere);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.7, 16), phys({ color: 0xe88aa3 })); stem.position.set(0, -0.9, -0.35); stem.rotation.x = 0.3; g.add(stem);
  g.userData = { touch(k) { stripM.emissiveIntensity = k * 2.2; stripM.opacity = 0.35 + 0.6 * k; }, cerebellum(k) { cereM.emissiveIntensity = k * 1.4; } };
  g.userData.touch(0); return g;
}
export function rings(n = 4, color = 0x7fd3ff) { // sound rings that grow outward; set(t, on)
  const g = new THREE.Group(); const ms = [];
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 8, 64), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0 })); g.add(m); ms.push(m); }
  g.userData.set = (t, on = 1) => ms.forEach((m, i) => { const k = ((t * 1.6 + i / n) % 1); m.scale.setScalar(0.2 + k * 1.2); m.material.opacity = on * (1 - k) * 0.9; });
  return g;
}
export function apeHead(fur = 0x4a3426, face = 0xc9a07a) {
  const g = new THREE.Group(); const f = phys({ color: fur, roughness: 0.8, clearcoat: 0 }); const sk = phys({ color: face, roughness: 0.6, clearcoat: 0.1 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 24), f); skull.castShadow = true; g.add(skull);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 24), sk); muzzle.scale.set(1.2, 0.85, 0.8); muzzle.position.set(0, -0.15, 0.38); g.add(muzzle);
  const brow = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 16), sk); brow.scale.set(1.25, 0.45, 0.6); brow.position.set(0, 0.12, 0.34); g.add(brow);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: 0x111111 })); e.position.set(s * 0.15, 0.12, 0.52); g.add(e);
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), sk); ear.scale.set(0.5, 1, 0.8); ear.position.set(s * 0.55, 0.02, 0); g.add(ear); }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 16), new THREE.MeshStandardMaterial({ color: 0x4a1620 })); mouth.position.set(0, -0.24, 0.6); mouth.scale.set(1.2, 0.2, 0.4); g.add(mouth);
  g.userData.set = (y) => { mouth.scale.set(1.2, lerp(0.2, 0.9, y), 0.4); };
  return g;
}
export function meter(w = 0.5, h = 3, color = 0xff6b6b) { // a tall gauge; set(level)
  const g = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.3), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.1 })); g.add(shell);
  const fm = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 });
  const fill = new THREE.Mesh(new THREE.BoxGeometry(w, 1, 0.24), fm); g.add(fill);
  g.userData.set = (k, c) => { const hh = Math.max(0.02, k * h); fill.scale.y = hh; fill.position.y = -h / 2 + hh / 2; if (c !== undefined) { fm.color.setHex(c); fm.emissive.setHex(c); } };
  g.userData.set(0.5); return g;
}
