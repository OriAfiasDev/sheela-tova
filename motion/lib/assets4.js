// Assets for episode 003 (yawning): a yawning head, a brain that changes temperature, a thermometer,
// a mouse, a dog, a crowd of bean people, an ultrasound fan, a stopwatch and bubbles.
import * as THREE from 'three';
import { softSprite } from './core.js';
let seed = 303; export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const phys = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.35, clearcoat: 0.6, ...o });
export function glow(color = '#ffffff', size = 4, opacity = 1) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSprite(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending })); s.scale.setScalar(size); return s;
}
// yawn shape over one yawn: slow wide opening (inhale), short peak, fast close (exhale)
export const yawnCurve = (u) => { if (u <= 0 || u >= 1) return 0; if (u < 0.6) { const x = u / 0.6; return x * x * (3 - 2 * x); } if (u < 0.75) return 1; const x = (u - 0.75) / 0.25; return 1 - x * x * (3 - 2 * x); };
export function makeHead(skin = 0xffcf9e) {
  const g = new THREE.Group(); const sk = phys({ color: skin, roughness: 0.55, clearcoat: 0.2 });
  const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), sk); skull.scale.set(1, 1.08, 0.95); skull.castShadow = true;
  const jaw = new THREE.Group(); const chin = new THREE.Mesh(new THREE.SphereGeometry(0.78, 48, 32), sk); chin.scale.set(1, 0.6, 0.85); chin.position.set(0, -0.35, 0.08); jaw.add(chin); jaw.position.set(0, -0.15, 0);
  const mouthIn = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), new THREE.MeshStandardMaterial({ color: 0x5a1f2a, roughness: 0.9 })); mouthIn.position.set(0, -0.42, 0.79); mouthIn.scale.set(1, 0.05, 0.4);
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.22, 32, 16), phys({ color: 0xe86a7a, roughness: 0.5 })); tongue.position.set(0, -0.52, 0.84); tongue.scale.set(1.1, 0.35, 0.6);
  const eyeW = phys({ color: 0xffffff, roughness: 0.2 }), pupilM = new THREE.MeshStandardMaterial({ color: 0x1a1a2a, roughness: 0.3 });
  const eyes = [], lids = [];
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.17, 32, 24), eyeW); e.position.set(s * 0.34, 0.2, 0.82); const p = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), pupilM); p.position.set(0, 0, 0.13); e.add(p); eyes.push(e);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.185, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), sk); lid.position.copy(e.position); lids.push(lid); g.add(e, lid); }
  const brows = [-1, 1].map(s => { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.22, 6, 12), new THREE.MeshStandardMaterial({ color: 0x5a3a28 })); b.rotation.z = Math.PI / 2; b.position.set(s * 0.34, 0.45, 0.86); g.add(b); return b; });
  const ears = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), sk); e.scale.set(0.5, 1, 0.8); e.position.set(s * 0.98, 0.05, 0); g.add(e); return e; });
  g.add(skull, jaw, mouthIn, tongue);
  // y: 0 closed, 1 widest yawn
  g.userData.set = (y, blink = 0) => {
    jaw.position.y = -0.15 - y * 0.32; jaw.rotation.x = y * 0.12;
    mouthIn.scale.set(lerp(0.7, 0.95, y), lerp(0.05, 0.95, y), 0.4); mouthIn.position.y = -0.38 - y * 0.2; tongue.visible = y > 0.25; tongue.position.y = -0.52 - y * 0.32;
    const close = Math.max(y * 0.85, blink); lids.forEach(l => { l.rotation.x = lerp(-1.9, -0.05, close); });
    brows.forEach((b, i) => { b.position.y = 0.45 + y * 0.06; b.rotation.z = Math.PI / 2 + (i ? -1 : 1) * y * 0.15; });
  };
  g.userData.set(0); return g;
}
const lerp = (a, b, x) => a + (b - a) * x;
export function makeBrain() { // lumpy pink brain; color set per frame for temperature
  const geo = new THREE.SphereGeometry(1, 128, 96); const pos = geo.attributes.position; const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); const n = Math.sin(v.x * 9 + Math.sin(v.y * 7) * 2) * Math.cos(v.z * 8 + v.y * 5) * 0.06 + Math.sin(v.y * 14 + v.z * 3) * 0.03;
    const gro = Math.abs(v.x) < 0.05 ? -0.08 : 0; v.multiplyScalar(1 + n + gro); v.x *= 0.82; v.y *= 0.78; pos.setXYZ(i, v.x, v.y, v.z); }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, phys({ color: 0xf2a1b5, roughness: 0.45, clearcoat: 0.8, emissive: 0xff3b30, emissiveIntensity: 0 })); m.castShadow = true; return m;
}
export function thermometer() {
  const g = new THREE.Group(); const glass = phys({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false });
  const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 2.4, 8, 24), glass); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 32, 24), glass); bulb.position.y = -1.45;
  const fluidM = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff3b30, emissiveIntensity: 0.6 });
  const fb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 24), fluidM); fb.position.y = -1.45;
  const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1, 16), fluidM); g.add(tube, bulb, fb, col);
  g.userData.set = (level, color) => { const h = Math.max(0.05, level * 2.5); col.scale.y = h; col.position.y = -1.3 + h / 2; fluidM.color.setHex(color); fluidM.emissive.setHex(color); };
  g.userData.set(0.5, 0xff3b30); return g;
}
export function makeMouse() {
  const g = new THREE.Group(); const fur = phys({ color: 0xbfb6c8, roughness: 0.8, clearcoat: 0 });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 24), fur); body.scale.set(1.3, 0.9, 0.9); body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 32, 24), fur); head.position.set(0.62, 0.15, 0); head.scale.set(1.2, 1, 1);
  const ears = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), phys({ color: 0xf4b6c2, side: THREE.DoubleSide })); e.position.set(0.55, 0.45, s * 0.18); e.rotation.y = s * 0.3 + Math.PI / 2; return e; });
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), phys({ color: 0xff7a90 })); nose.position.set(0.98, 0.15, 0);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.03, 8, 32, Math.PI * 1.3), phys({ color: 0xf4b6c2 })); tail.position.set(-0.75, 0, 0); tail.rotation.z = Math.PI * 0.6;
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); e.position.set(0.82, 0.25, s * 0.14); g.add(e); }
  g.add(body, head, nose, tail, ...ears); return g;
}
export function makeDog() {
  const g = new THREE.Group(); const fur = phys({ color: 0xc8874a, roughness: 0.8, clearcoat: 0 }); const dark = phys({ color: 0x5a3a22, roughness: 0.8, clearcoat: 0 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.45, 1.0, 8, 24), fur); body.rotation.z = Math.PI / 2; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), fur); head.position.set(0.95, 0.5, 0);
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), fur); snout.scale.set(1.4, 0.8, 0.9); snout.position.set(1.32, 0.42, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); nose.position.set(1.6, 0.47, 0);
  const ears = [-1, 1].map(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), dark); e.scale.set(0.6, 1.4, 0.5); e.position.set(0.85, 0.75, s * 0.33); return e; });
  const legs = [[0.5, 0.25], [0.5, -0.25], [-0.5, 0.25], [-0.5, -0.25]].map(([x, z]) => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.45, 6, 12), fur); l.position.set(x, -0.6, z); return l; });
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.5, 6, 12), fur); tail.position.set(-0.95, 0.35, 0); tail.rotation.z = -0.8;
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); e.position.set(1.2, 0.62, s * 0.16); g.add(e); }
  g.add(body, head, snout, nose, ...ears, ...legs, tail); return g;
}
export function beanPerson(color) { // simple character: capsule body, head, face; mouth opens with set(y)
  const g = new THREE.Group(); const m = phys({ color, roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.6, 8, 24), m); body.position.y = -0.55; body.castShadow = true;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 32, 24), phys({ color: 0xffd7b0, roughness: 0.55 })); head.position.y = 0.2; head.castShadow = true;
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), new THREE.MeshStandardMaterial({ color: 0x5a1f2a })); mouth.position.set(0, 0.08, 0.31); mouth.scale.set(1, 0.15, 0.4);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshStandardMaterial({ color: 0x111111 })); e.position.set(s * 0.12, 0.27, 0.31); g.add(e); }
  g.add(body, head, mouth); g.userData.set = (y) => { mouth.scale.set(lerp(0.9, 1.1, y), lerp(0.15, 1.1, y), 0.4); head.rotation.x = -y * 0.25; }; return g;
}
export function ultrasound() { // a grainy ultrasound fan on a plane, with a curled figure drawn in
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768; const x = cv.getContext('2d');
  x.clearRect(0, 0, 1024, 768);
  x.save(); x.beginPath(); x.moveTo(512, 40); x.arc(512, 40, 700, Math.PI * 0.27, Math.PI * 0.73); x.closePath(); x.fillStyle = '#050505'; x.fill(); x.clip();
  for (let i = 0; i < 60000; i++) { const v = Math.floor(rnd() * 90); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(rnd() * 1024, rnd() * 768, 2, 2); }
  const rg = x.createRadialGradient(520, 440, 40, 520, 440, 300); rg.addColorStop(0, 'rgba(0,0,0,0.92)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = rg; x.fillRect(0, 0, 1024, 768);
  x.shadowColor = 'rgba(255,255,255,0.6)'; x.shadowBlur = 24; x.fillStyle = 'rgba(215,215,215,0.92)';
  x.beginPath(); x.ellipse(600, 480, 150, 100, 0.45, 0, Math.PI * 2); x.fill(); // curled body
  x.beginPath(); x.arc(430, 370, 92, 0, Math.PI * 2); x.fill(); // head
  x.beginPath(); x.ellipse(690, 560, 60, 34, -0.3, 0, Math.PI * 2); x.fill(); // knees
  x.shadowBlur = 0; x.fillStyle = 'rgba(20,20,20,0.95)'; x.beginPath(); x.ellipse(395, 410, 24, 30, 0.2, 0, Math.PI * 2); x.fill(); // open mouth
  x.beginPath(); x.arc(415, 350, 9, 0, Math.PI * 2); x.fill(); // eye
  x.restore();
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(6, 4.5), new THREE.MeshBasicMaterial({ map: t, transparent: true }));
}
export function stopwatch() {
  const g = new THREE.Group(); const body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 64), phys({ color: 0xf7f4ea })); body.rotation.x = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 16, 64), phys({ color: 0xffc93c, metalness: 0.6 }));
  const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 24), phys({ color: 0xffc93c, metalness: 0.6 })); btn.position.y = 1.15;
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.8, 0.04), new THREE.MeshStandardMaterial({ color: 0xff3b30 })); hand.geometry.translate(0, 0.4, 0); hand.position.z = 0.17;
  g.add(body, rim, btn, hand); g.userData.set = (frac) => { hand.rotation.z = -frac * Math.PI * 2; }; return g;
}
export function bubbles(n = 60, color = 0x7fd3ff) {
  return new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.5, transparent: true, opacity: 0.85, roughness: 0.1 }), n);
}
