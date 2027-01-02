// Episode 004: why can't we tickle ourselves? Scenes are cued to the narration's word timings.
import { Q, THREE, PAL, makeStage, softSprite, KText, Label, E, prog, lerp, clamp, noise1, setBg } from '../lib/core.js';
import { makeHead, makeMouse, beanPerson } from '../lib/assets4.js';
import { glow, makeHand, makeFeather, makeFly, makeRobot, makeBrain2, rings, apeHead, meter, rnd } from '../lib/assets5.js';
await document.fonts.load('900 100px Rubik'); await document.fonts.load('800 40px Rubik'); await document.fonts.load('500 40px Rubik'); await document.fonts.ready;
const TL = await (await fetch('/episodes/004/timeline.json')).json();
const SC = Object.fromEntries(TL.scenes.map(s => [s.id, s]));
const cue = (id, sub, nth = 0) => { const s = SC[id]; let k = 0; for (const w of s.words) { if (w.w.includes(sub)) { if (k === nth) return w.t - s.start; k++; } } console.log('nocue', id, sub); return 0; };
const S = makeStage({ bloom: 0.3 }); const { scene, camera, composer, bokeh, renderer, W, H } = S;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flash = document.getElementById('flash'), fade = document.getElementById('fade');
// ---------- lights & environments ----------
const key = new THREE.DirectionalLight(0xffffff, 1.7); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6;
key.shadow.camera.left = -8; key.shadow.camera.right = 8; key.shadow.camera.top = 8; key.shadow.camera.bottom = -8; scene.add(key);
const rim = new THREE.DirectionalLight(0x8fa8ff, 2.2); rim.position.set(-4, 2, -5); scene.add(rim);
const hemi = new THREE.HemisphereLight(0x8090ff, 0x120a20, 0.6); scene.add(hemi);
const ENV = {
  day: { bg: ['#cfe6ff', '#6fa6e0'], key: [0xfff6e0, 2.2], rim: [0xcfe4ff, 1.2], hemi: [0xbfe0ff, 0x4a6a2a, 1.0], exp: 0.95 },
  space: { bg: ['#121a44', '#01020a'], key: [0xfff2d0, 2.4], rim: [0x6f8cff, 1.6], hemi: [0x3040a0, 0x000000, 0.35], exp: 0.9 },
  studio: { bg: ['#1d2466', '#05061a'], key: [0xffffff, 2.0], rim: [0x8fa8ff, 2.6], hemi: [0x8090ff, 0x120a20, 0.6], exp: 0.85 },
  lab: { bg: ['#ffffff', '#c6d0e2'], key: [0xffffff, 1.6], rim: [0xcfe4ff, 1.0], hemi: [0xffffff, 0x9aa6bd, 1.0], exp: 0.92 },
  violet: { bg: ['#6a3bd1', '#160838'], key: [0xffffff, 1.8], rim: [0xd0b0ff, 2.4], hemi: [0xd0b0ff, 0x140a20, 0.6], exp: 0.85 },
  skin: { bg: ['#ffd9c7', '#b8705c'], key: [0xffffff, 1.6], rim: [0xffc0a8, 1.2], hemi: [0xfff0e8, 0x8a4a3a, 0.9], exp: 0.88 },
  dusk: { bg: ['#ff9a5a', '#2a1440'], key: [0xffb070, 2.4], rim: [0xff7a45, 1.8], hemi: [0xffb080, 0x201030, 0.6], exp: 0.88 },
  moon: { bg: ['#0a0a12', '#000000'], key: [0xffffff, 3.0], rim: [0x9aa0b0, 0.6], hemi: [0x303040, 0x000000, 0.2], exp: 0.9 },
  mars: { bg: ['#d9a774', '#5a3a22'], key: [0xffe2b8, 2.0], rim: [0x9ec5ff, 1.0], hemi: [0xe8c49a, 0x3a2414, 0.7], exp: 0.9 },
  room: { bg: ['#262a3a', '#07080e'], key: [0xffffff, 0.35], rim: [0x6f7fa0, 0.5], hemi: [0x303048, 0x000000, 0.18], exp: 0.85 },
  peach: { bg: ['#ffe3cf', '#e9a47e'], key: [0xffffff, 1.6], rim: [0xffd0b0, 1.2], hemi: [0xfff3e8, 0x9a5a3a, 0.9], exp: 0.9 },
  night: { bg: ['#2b2f6e', '#080a22'], key: [0xcfd8ff, 1.6], rim: [0x8fa8ff, 2.2], hemi: [0x6070c0, 0x080818, 0.5], exp: 0.85 },
  mint: { bg: ['#d8fff3', '#6fc7b4'], key: [0xffffff, 1.6], rim: [0xc8fff0, 1.2], hemi: [0xffffff, 0x3a8a7a, 0.9], exp: 0.9 },
  brand: { bg: ['#2a3380', '#070818'], key: [0xffffff, 1.6], rim: [0xffc93c, 1.6], hemi: [0x8090ff, 0x120a20, 0.6], exp: 0.82 },
};
const LIGHT = { day: 1, lab: 1, skin: 1, mars: 1, peach: 1, mint: 1 };
function env(n) { const e = ENV[n]; if (S.bloom) S.bloom.strength = LIGHT[n] ? 0.06 : 0.32; setBg(scene, ...e.bg); key.color.setHex(e.key[0]); key.intensity = e.key[1]; rim.color.setHex(e.rim[0]); rim.intensity = e.rim[1];
  hemi.color.setHex(e.hemi[0]); hemi.groundColor.setHex(e.hemi[1]); hemi.intensity = e.hemi[2]; renderer.toneMappingExposure = e.exp; }
let DRIFT_T = 0;
function cam(p, l, fov = 35) { const dd = p.distanceTo(l); camera.position.copy(p).add(V(Math.sin(DRIFT_T * 0.31) * 0.05 * dd, Math.sin(DRIFT_T * 0.23 + 1) * 0.025 * dd, 0)).lerp(l, Math.min(DRIFT_T, 24) * 0.0035); camera.lookAt(l); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); return p.distanceTo(l); }
function hand(amt = 0.03, t = 0) { camera.position.x += noise1(t * 0.7, 3) * amt; camera.position.y += noise1(t * 0.6, 4) * amt; camera.updateMatrixWorld(true); }
const C = (h) => new THREE.Color(h);
const SKY = { blue: [C(0x2f6fd6), C(0x7fb8ff), C(0xd9ecff)], violet: [C(0x4a23a8), C(0x8d5cff), C(0xe3d4ff)], sunset: [C(0x24306e), C(0xff7040), C(0xffc36b)],
  night: [C(0x02030f), C(0x060a24), C(0x0d1440)], mars: [C(0x7a5a3c), C(0xc99a62), C(0xe6c48e)], marsDusk: [C(0x2e2420), C(0x5c4432), C(0x7a6250)], pale: [C(0x5f8fe0), C(0xa9ccff), C(0xeef6ff)] };
function sky(a, b = a, t = 0, sunDir = V(0, 0.3, -1), sunK = 0, sunC = 0xfff2c0) { const u = dome.material.uniforms;
  u.top.value.lerpColors(SKY[a][0], SKY[b][0], t); u.mid.value.lerpColors(SKY[a][1], SKY[b][1], t); u.bot.value.lerpColors(SKY[a][2], SKY[b][2], t);
  u.sun.value.copy(sunDir); u.sunK.value = sunK; u.sunC.value.setHex(sunC); dome.visible = true; }
// ---------- shared objects ----------
const roots = []; const R = (o) => { scene.add(o); roots.push(o); return o; };
const shadowFloor = R(new THREE.Mesh(new THREE.CircleGeometry(16, 64), new THREE.ShadowMaterial({ opacity: 0.4 }))); shadowFloor.rotation.x = -Math.PI / 2;
const handA = R(makeHand()); const handB = R(makeHand(0xd9a47c));
const headA = R(makeHead());
const feather = R(makeFeather());
const fly = R(makeFly());
const robot = R(makeRobot());
const brainL = R(makeBrain2()), brainR = R(makeBrain2());
const mouse = R(makeMouse()); const ring = R(rings(5, 0x7fd3ff));
const platform = R(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.4, 48), new THREE.MeshPhysicalMaterial({ color: 0x5b6290, roughness: 0.5 })));
const spot = R(glow('#fff7d6', 7, 0));
const apes = [[0x2a211c, 0xc9a07a], [0x141414, 0x5b4a40], [0x1b1b1b, 0x3f3834], [0xb5581f, 0xd49a6a]].map(([a, b]) => R(apeHead(a, b)));
const baby = R(makeHead(0xffd7b0));
const PCOL = [0x5b8cff, 0xff6b6b, 0x2ec4b6, 0xffc93c, 0x9b6bff, 0xff8a3d];
const people = [0, 1].map(i => R(beanPerson(PCOL[i * 2])));
const gauge = R(meter(0.55, 3.0, 0xff6b6b));
const bars = Array.from({ length: 4 }, () => R(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.9), new THREE.MeshPhysicalMaterial({ color: 0xffc93c, roughness: 0.3, clearcoat: 1 }))));
const beamM = () => new THREE.MeshStandardMaterial({ color: PAL.yel, emissive: PAL.yel, emissiveIntensity: 1.2, transparent: true });
const beamCmd = R(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), beamM()));
const beamCopy = R(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 12), new THREE.MeshStandardMaterial({ color: 0x7fe9ff, emissive: 0x2ec4b6, emissiveIntensity: 1.2, transparent: true, opacity: 0.8 })));
const scanGlow = [0, 1].map(() => R(glow('#ffc93c', 3.2, 0)));
const lines = Array.from({ length: 5 }, () => R(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), beamM())));
const root = R(new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 24), new THREE.MeshPhysicalMaterial({ color: 0xffc93c, emissive: 0xffa000, emissiveIntensity: 0.6, clearcoat: 1 })));
const gridFloor = R(new THREE.GridHelper(40, 40, 0x3b4aa0, 0x222a66)); gridFloor.position.y = -1.2;
const chainLine = R(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12), new THREE.MeshStandardMaterial({ color: PAL.yel, emissive: PAL.yel, emissiveIntensity: 1 })));
const nodes = [0, 1, 2].map(() => R(new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x2b3370, roughness: 0.25, clearcoat: 1 }))));
const dust = R(new THREE.Points((() => { const g = new THREE.BufferGeometry(); const N = 80, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = (rnd() - 0.5) * 40; a[i * 3 + 1] = (rnd() - 0.3) * 18; a[i * 3 + 2] = -6 - rnd() * 25; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(),
  new THREE.PointsMaterial({ map: softSprite('#ffffff'), size: 1.6, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending })));
// a beam between two points
function span(m, a, b, k = 1) { const d = b.clone().sub(a); const L = d.length() * k; m.visible = L > 0.01; m.scale.set(1, Math.max(0.001, L), 1); m.position.copy(a).add(d.clone().normalize().multiplyScalar(L / 2)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); }
const laughAt = (lt, k = 1) => k * (0.35 + 0.35 * Math.abs(Math.sin(lt * 9)));
const blinkAt = (lt) => { const k = (lt % 3.7); return k < 0.12 ? Math.sin(k / 0.12 * Math.PI) : 0; };
// ---------- DOM helpers ----------
const UI = document.getElementById('ui');
function div(css, html = '') { const d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;font-family:Rubik;direction:rtl;' + css; d.innerHTML = html; UI.appendChild(d); return d; }
function show(el, p, { y = 0, s = null } = {}) { el.style.visibility = p > 0.001 ? 'visible' : 'hidden'; el.style.opacity = clamp(p * 2); const e = E.back(p); el.style.transform = `translate(-50%,-50%) translateY(${(1 - E.outExpo(p)) * y}px) scale(${s ?? (0.6 + 0.4 * e)})`; }
const chip = (txt, bg = '#ffc93c', fg = '#0e1130', size = 54) => div(`left:0;top:0;padding:${size * 0.32}px ${size * 0.8}px;border-radius:999px;background:${bg};color:${fg};font-weight:800;font-size:${size}px;white-space:nowrap;box-shadow:0 14px 40px rgba(0,0,0,.35)`, txt);
const place = (el, x, y) => { el.style.left = x + 'px'; el.style.top = y + 'px'; };
const at3 = (el, v, p, dy = 0, opt = {}) => { const q = v.clone().project(camera); place(el, (q.x * 0.5 + 0.5) * W, (-q.y * 0.5 + 0.5) * H + dy); show(el, p, opt); };
const DARK = { color: '#14183a', shadow: '0 4px 24px rgba(255,255,255,.75)' };
// ---------- scenes ----------
const T = {}; const K = (id, o) => { const k = new KText(o); (T[id] || (T[id] = [])).push(k); return k; };
const X = {};
const fadeIO = (lt, a, b, D) => prog(lt, a, 0.4) * (1 - prog(lt, b ?? D - 0.3, 0.3));
// HOOK: my own hand does nothing; someone else's hand makes the head laugh
{ const c = (s, n = 0) => cue('hook', s, n);
  K('hook', { words: [{ text: 'נסו', at: 0.05 }, { text: 'לדגדג', at: 0.25 }, { text: 'את', at: 0.45 }, { text: 'עצמכם', at: 0.6, hl: '#ffc93c' }], y: 150, size: 110, ...DARK }).o = { out: c('כשמישהו') - 0.15 };
  K('hook', { words: [{ text: 'אותה', at: c('אותו') }, { text: 'תנועה.', at: c('עור') }, { text: 'מה', at: c('מה') }, { text: 'שונה?', at: c('שונה'), slam: true, color: '#ff6b3c' }], y: 150, size: 120, ...DARK }).o = { out: c('התשובה') - 0.1, shakeAt: [c('שונה')] };
  X.me = chip('אני', '#0e1130', '#fff', 52); X.other = chip('מישהו אחר', '#ff6b6b', '#fff', 52);
  X.tz = ['רובוט', 'חולדות שצוחקות', 'קופים'].map((t, i) => chip(t, ['#7fd3ff', '#ffc93c', '#ff9ec2'][i], '#0e1130', 54));
}
function sHook(lt, D) { const c = (s, n = 0) => cue('hook', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.6;
  const oth = E.inOut(prog(lt, c('כשמישהו') - 0.2, 0.6)), end = E.inOut(prog(lt, c('התשובה') - 0.3, 0.8));
  headA.visible = true; headA.scale.setScalar(1); headA.position.set(0, 0.1, 0); headA.rotation.set(0, Math.sin(lt * 0.5) * 0.15, 0); headA.userData.set(laughAt(lt, clamp(oth * 1.2) * (1 - end * 0.6)), blinkAt(lt));
  handA.visible = oth < 1; handA.scale.setScalar(0.8); handA.position.set(lerp(2.2, 3.6, oth), -0.9 + Math.sin(lt * 7) * 0.05, 0.9); handA.rotation.set(0.3, -0.5, 0.9); handA.userData.set(0.2, 1, lt);
  handB.visible = oth > 0; handB.scale.setScalar(0.8); handB.position.set(lerp(3.6, 1.7, oth), -0.9 + Math.sin(lt * 11) * 0.08, 1.0); handB.rotation.set(0.3, -0.5, 0.9); handB.userData.set(0.25, 1.6, lt);
  gauge.visible = true; gauge.position.set(-2.6, 0, 0); gauge.scale.setScalar(0.9); gauge.userData.set(lerp(0.12 + 0.03 * Math.sin(lt * 5), 0.92 + 0.04 * Math.sin(lt * 9), oth) * (1 - end), oth > 0.5 ? 0xff6b6b : 0x8a90b0);
  const d = cam(V(0, 0.2, 9), V(0, -0.1, 0)); hand(0.02, lt);
  at3(X.me, V(lerp(2.2, 3.6, oth), 0.6, 0.9), fadeIO(lt, 0.3, c('כשמישהו') - 0.1, D));
  at3(X.other, V(1.9, 0.6, 1.0), fadeIO(lt, c('כשמישהו'), c('התשובה') - 0.2, D));
  const tt = [c('רובוט'), c('חולדות'), c('וקופים')]; X.tz.forEach((el, i) => { place(el, 960 + (1 - i) * 430, 930); show(el, fadeIO(lt, tt[i] - 0.1, D - 0.3, D), { y: 50 }); });
  return d;
}
// TWO KINDS: a fly on the arm (light, can self) vs presses on the ribs (laughing, can't)
{ const c = (s, n = 0) => cue('twokinds', s, n);
  K('twokinds', { words: [{ text: 'שני', at: 0.05 }, { text: 'סוגים', at: 0.25, hl: '#ffc93c' }], y: 150, size: 120, ...DARK }).o = { out: SC.twokinds.D - 0.3 };
  X.k1 = chip('מגע קליל · עקצוץ', '#f7f4ea', '#0e1130', 48); X.k2 = chip('לחיצות חזקות · צחוק', '#ff6b6b', '#fff', 48);
  X.y1 = chip('✓ אפשר לבד', '#2ec4b6', '#04201e', 44); X.n2 = chip('✗ כמעט אי אפשר לבד', '#0e1130', '#fff', 44);
}
function sTwo(lt, D) { const c = (s, n = 0) => cue('twokinds', s, n); env('mint'); shadowFloor.visible = true; shadowFloor.position.y = -1.6;
  handA.visible = true; handA.scale.setScalar(0.9); handA.position.set(2.6, -0.2, 0); handA.rotation.set(-0.2, 0, -1.35); handA.userData.set(0, 0, lt);
  const fw = prog(lt, c('זבוב') - 0.3, 3.5); fly.visible = lt > c('זבוב') - 0.5; fly.position.set(lerp(3.6, 1.4, fw), 0.2 + Math.abs(Math.sin(lt * 6)) * 0.03, 0.3); fly.rotation.set(0, Math.PI, 0); fly.scale.setScalar(1.6); fly.userData.set(lt);
  const p2 = E.outExpo(prog(lt, c('השני') - 0.3, 0.8));
  const pp = people[0]; pp.visible = true; pp.scale.setScalar(1.4 * Math.max(0.001, p2)); pp.position.set(-2.4, -0.2, 0); pp.rotation.set(0, 0.3, 0); pp.userData.set(laughAt(lt, prog(lt, c('לחיצות'), 0.4)));
  handB.visible = p2 > 0.01; handB.scale.setScalar(0.6 * p2); handB.position.set(-1.6 + Math.sin(lt * 10) * 0.08, -0.9, 0.8); handB.rotation.set(0, 0, 1.2); handB.userData.set(0.5, 1.4, lt);
  const d = cam(V(0, 0.4, 9.5), V(0, -0.2, 0)); hand(0.02, lt);
  place(X.k1, 1380, 800); show(X.k1, fadeIO(lt, c('הראשון') - 0.1, D - 0.3, D));
  place(X.y1, 1380, 880); show(X.y1, fadeIO(lt, c('לעצמנו') - 0.3, D - 0.3, D));
  place(X.k2, 560, 800); show(X.k2, fadeIO(lt, c('השני') - 0.1, D - 0.3, D));
  place(X.n2, 560, 880); show(X.n2, fadeIO(lt, c('לעצמו') - 0.3, D - 0.3, D));
  return d;
}
// PREDICT: the brain sends a command, keeps a copy, predicts, turns the feeling down
{ const c = (s, n = 0) => cue('predict', s, n);
  K('predict', { words: [{ text: 'המוח', at: 0.05 }, { text: 'מנחש', at: 0.3, hl: '#ffc93c' }], y: 150, size: 120 }).o = { out: SC.predict.D - 0.3 };
  X.cmd = chip('פקודה לשרירים', '#ffc93c', '#0e1130', 46); X.copy = chip('עותק לניחוש', '#7fe9ff', '#04201e', 46);
  X.vol = chip('העוצמה יורדת', '#ff6b6b', '#fff', 46); X.joke = chip('כמו בדיחה שכבר יודעים את הסוף', '#f7f4ea', '#0e1130', 48);
}
function sPredict(lt, D) { const c = (s, n = 0) => cue('predict', s, n); env('night'); dust.visible = true;
  brainL.visible = true; brainL.scale.setScalar(1.25); brainL.position.set(-2.2, 0.6, 0); brainL.rotation.set(0.1, 0.6 + Math.sin(lt * 0.4) * 0.15, 0); brainL.userData.touch(0.25); brainL.userData.cerebellum(0);
  handA.visible = true; handA.scale.setScalar(0.8); handA.position.set(2.6, -0.6, 0); handA.rotation.set(0, -0.3, 0.2); handA.userData.set(0.15 + 0.15 * Math.sin(lt * 3), 0, lt);
  const a = V(-1.4, 0.4, 0), b = V(2.2, -0.2, 0);
  span(beamCmd, a, b, E.inOut(prog(lt, c('פקודה') - 0.4, 0.8)));
  const cp = E.inOut(prog(lt, c('עותק') - 0.4, 0.8)); span(beamCopy, V(2.0, -1.0, 0.2), V(-1.5, -0.25, 0.2), cp); beamCopy.visible = cp > 0.01;
  gauge.visible = prog(lt, c('מחשב') - 0.5, 0.1) > 0; gauge.scale.setScalar(0.75); gauge.position.set(3.8, 0.4, 0);
  gauge.userData.set(lerp(0.85, 0.2, E.inOut(prog(lt, c('מנמיך') - 0.3, 1.0))) + 0.02 * Math.sin(lt * 6), 0xff6b6b);
  const d = cam(V(0, 0.6, 9.8), V(0, 0.3, 0)); hand(0.02, lt);
  at3(X.cmd, V(0.4, 0.55, 0), fadeIO(lt, c('פקודה'), D - 0.3, D), -40);
  at3(X.copy, V(0.0, -1.2, 0.2), fadeIO(lt, c('עותק'), D - 0.3, D), 50);
  at3(X.vol, V(3.6, -1.4, 0), fadeIO(lt, c('מנמיך'), c('בדיחה') - 0.2, D), 20);
  place(X.joke, 960, 960); show(X.joke, fadeIO(lt, c('בדיחה') - 0.2, D - 0.3, D));
  return d;
}
// SCAN: the touch strip is dim for self-touch and bright for someone else's; then the cerebellum
{ const c = (s, n = 0) => cue('scan', s, n);
  X.who = chip('בלייקמור ועמיתיה · לונדון · 1998', '#f7f4ea', '#0e1130', 46);
  X.self = chip('נוגעים בעצמנו', '#0e1130', '#fff', 46); X.oth = chip('מישהו אחר נוגע', '#ffc93c', '#0e1130', 46);
  X.cb = chip('המוח הקטן', '#2ec4b6', '#04201e', 52);
  K('scan', { words: [{ text: 'סורק', at: 0.05 }, { text: 'מוח', at: 0.3, hl: '#7fd3ff' }], y: 150, size: 120 }).o = { out: c('הקטן') - 0.6 };
}
function sScan(lt, D) { const c = (s, n = 0) => cue('scan', s, n); env('night'); dust.visible = true;
  const z = E.inOut(prog(lt, c('ומי') - 0.2, 1.2));
  [brainR, brainL].forEach((b, i) => { b.visible = true; b.scale.setScalar(1.15); b.position.set((i ? -2.4 : 2.4) * (1 - z) + (i ? -8 * z : 0), 0.2, 0); b.rotation.set(0.15 * (1 - z), lerp(0.25, Math.PI / 2 + 0.35, z) + Math.sin(lt * 0.3) * 0.08, 0);
    const on = i ? prog(lt, c('כשמישהו') - 0.2, 0.5) : prog(lt, c('שאנשים') - 0.2, 0.5);
    const tk = on * (i ? 1 : 0.12) * (0.85 + 0.15 * Math.sin(lt * 6 + i)) * (1 - z); b.userData.touch(tk); const gl = scanGlow[i]; gl.visible = tk > 0.02; gl.material.opacity = tk * 0.9; gl.position.set(b.position.x, 1.25, 0.2); b.userData.cerebellum(i ? 0 : prog(lt, c('הקטן') - 0.3, 0.6) * (0.8 + 0.2 * Math.sin(lt * 4))); });
  const d = cam(V(lerp(0, 0.6, z), lerp(0.4, 0.2, z), lerp(9.5, 6.2, z)), V(lerp(0, -0.3, z), lerp(0.1, -0.35, z), 0)); hand(0.015, lt);
  place(X.who, 960, 960); show(X.who, fadeIO(lt, 0.3, c('כשאנשים') - 0.2, D));
  at3(X.self, V(2.4, -1.5, 0), fadeIO(lt, c('כשאנשים'), c('ומי') - 0.2, D)); at3(X.oth, V(-2.4, -1.5, 0), fadeIO(lt, c('כשמישהו'), c('ומי') - 0.2, D));
  place(X.cb, 960, 930); show(X.cb, fadeIO(lt, c('הקטן') - 0.2, D - 0.3, D));
  return d;
}
// ROBOT: delay and direction make it tickle again
{ const c = (s, n = 0) => cue('robot', s, n);
  K('robot', { words: [{ text: 'רובוט', at: 0.05, hl: '#7fd3ff' }, { text: 'דגדוג', at: 0.35 }], y: 150, size: 120 }).o = { out: SC.robot.D - 0.3 };
  X.d0 = chip('מיד', '#f7f4ea', '#0e1130', 48); X.d1 = chip('עשירית שנייה', '#ffc93c', '#0e1130', 48); X.d2 = chip('חמישית שנייה', '#ff8a3d', '#0e1130', 48); X.dir = chip('כיוון אחר', '#ff6b6b', '#fff', 48);
  X.gl = div('left:0;top:0;text-align:center;font:800 40px Rubik;color:#fff;text-shadow:0 4px 16px rgba(0,0,0,.6)', 'כמה מדגדג');
}
function sRobot(lt, D) { const c = (s, n = 0) => cue('robot', s, n); env('studio'); dust.visible = true; shadowFloor.visible = true; shadowFloor.position.y = -1.35;
  robot.visible = true; robot.scale.setScalar(1); robot.position.set(-0.4, 0, 0);
  const rot = E.inOut(prog(lt, c('כיוון') - 0.3, 0.8)); robot.rotation.set(0, 0.35 + rot * 0.6, 0);
  const lag = prog(lt, c('עשירית') - 0.2, 0.3) * 0.12 + prog(lt, c('חמישית') - 0.2, 0.3) * 0.12;
  robot.userData.set(Math.sin((lt - lag) * 5) * 0.12);
  handA.visible = true; handA.scale.setScalar(0.55); handA.position.set(-2.55, 0.75 + Math.sin(lt * 5) * 0.25, 0.3); handA.rotation.set(0, 0.35, 0); handA.userData.set(0.8, 0, lt);
  handB.visible = true; handB.scale.setScalar(0.6); handB.position.set(1.9, -0.6, 0.0); handB.rotation.set(-1.3, 0, 0.3); handB.userData.set(0.1, 0, lt);
  const lvl = 0.12 + 0.3 * prog(lt, c('עשירית'), 0.6) + 0.35 * prog(lt, c('חמישית'), 0.6) + 0.12 * prog(lt, c('חזר') - 0.5, 0.6);
  gauge.visible = prog(lt, c('מיד') - 0.5, 0.1) > 0; gauge.scale.setScalar(0.85); gauge.position.set(4.0, 0.2, 0); gauge.userData.set(Math.min(1, lvl) + 0.02 * Math.sin(lt * 8), 0xff6b6b);
  const d = cam(V(0.8, 1.4, 10), V(0.6, 0, 0)); hand(0.02, lt);
  const ds = [[X.d0, c('מיד'), c('עיכוב')], [X.d1, c('עשירית'), c('חמישית')], [X.d2, c('חמישית'), c('כיוון')], [X.dir, c('כיוון'), D - 0.3]];
  ds.forEach(([el, a, b]) => { place(el, 960, 930); show(el, fadeIO(lt, a - 0.1, b - 0.15, D)); });
  at3(X.gl, V(4.0, 1.9, 0), gauge.visible ? fadeIO(lt, c('מיד'), D - 0.3, D) : 0);
  return d;
}
// GUESS
{ const c = (s, n = 0) => cue('guess', s, n);
  X.guess = div('left:0;top:0;width:1500px;padding:46px 60px;border-radius:40px;background:#f7f4ea;color:#0e1130;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5)',
    '<div style="font:800 44px Rubik;opacity:.6">שאלה בשבילכם</div><div style="font:900 74px Rubik;margin-top:14px;line-height:1.2">אם מכונה מדגדגת אתכם, זה עדיין ידגדג?</div><div class="cd" style="font:900 120px Rubik;color:#ff6b6b;margin-top:10px;direction:ltr;min-height:130px"></div>');
}
function sGuess(lt, D) { const c = (s, n = 0) => cue('guess', s, n); env('violet'); dust.visible = true;
  robot.visible = true; robot.scale.setScalar(0.8); robot.position.set(0, -1.2, -4); robot.rotation.set(0, lt * 0.3, 0); robot.userData.set(Math.sin(lt * 4) * 0.1);
  const g = prog(lt, 0.1, 0.5) * (1 - prog(lt, D - 0.35, 0.3)); place(X.guess, 960, 480 + Math.sin(lt * 1.3) * 10); show(X.guess, g, { s: 1 });
  const cdT = c('נסו'); const k = Math.max(0, 3 - Math.floor((lt - cdT) / ((D - 0.4 - cdT) / 3))); X.guess.querySelector('.cd').textContent = lt > cdT && k > 0 ? String(k) : '';
  return cam(V(0, 0.5, 9), V(0, -0.3, -4));
}
// MACHINE: 35 people, told "a person" or "a machine"; both made them laugh the same
{ const c = (s, n = 0) => cue('machine', s, n);
  X.sd = chip('סן דייגו · 35 אנשים · 1999', '#f7f4ea', '#0e1130', 46);
  X.tp = div('left:0;top:0;text-align:center;font:800 46px Rubik;color:#0e1130', 'חשבו: אדם'); X.tm = div('left:0;top:0;text-align:center;font:800 46px Rubik;color:#0e1130', 'חשבו: מכונה');
  X.same = chip('צחקו בדיוק אותו דבר', '#ffc93c', '#0e1130', 52); X.unp = chip('מה שחשוב: מגע לא צפוי', '#0e1130', '#fff', 50);
}
function sMachine(lt, D) { const c = (s, n = 0) => cue('machine', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.35;
  const ch = E.inOut(prog(lt, c('התוצאה') - 0.4, 0.8));
  const pp = people[1]; pp.visible = ch < 1; pp.scale.setScalar(1.3 * (1 - ch) + 0.001); pp.position.set(2.3, -0.1, 0); pp.rotation.set(0, -0.4, 0); pp.userData.set(laughAt(lt, 0.8));
  robot.visible = ch < 1; robot.scale.setScalar(0.75 * (1 - ch) + 0.001); robot.position.set(-2.3, 0, 0); robot.rotation.set(0, 0.5, 0); robot.userData.set(Math.sin(lt * 5) * 0.12);
  const vals = [0.9, 0.9];
  bars.forEach((b, i) => { b.visible = i < 2 && ch > 0; const h = 3 * vals[i] * E.outExpo(prog(lt, c('התוצאה') + i * 0.3, 0.9)); b.material.color.setHex(i ? 0x7fd3ff : 0xff8a3d); b.scale.set(1.5, Math.max(0.001, h), 1.5); b.position.set(i ? -1.8 : 1.8, -1.35 + h / 2, 0); });
  const d = cam(V(0, 0.8, 10), V(0, 0.2, 0)); hand(0.02, lt);
  place(X.sd, 960, 150); show(X.sd, fadeIO(lt, 0.2, c('התוצאה') - 0.3, D));
  at3(X.tp, V(2.3, -1.9, 0), fadeIO(lt, c('אדם') - 0.1, c('התוצאה') - 0.3, D)); at3(X.tm, V(-2.3, -1.9, 0), fadeIO(lt, c('מכונה') - 0.1, c('התוצאה') - 0.3, D));
  if (ch > 0) { at3(X.tp, V(1.8, -1.9, 0), fadeIO(lt, c('התוצאה'), D - 0.3, D)); at3(X.tm, V(-1.8, -1.9, 0), fadeIO(lt, c('התוצאה'), D - 0.3, D)); }
  place(X.same, 960, 160); show(X.same, fadeIO(lt, c('צחקו') - 0.1, c('צפוי') - 0.6, D));
  place(X.unp, 960, 160); show(X.unp, fadeIO(lt, c('צפוי') - 0.5, D - 0.3, D));
  return d;
}
// RATS: tickled rats chirp and chase the hand; anxious rats go quiet
{ const c = (s, n = 0) => cue('rats', s, n);
  X.bl = chip('ברלין · 2016', '#f7f4ea', '#0e1130', 46); X.us = chip('צפצופים שהאוזן שלנו לא שומעת', '#7fd3ff', '#04201e', 46);
  X.ch = chip('רודפות אחרי היד', '#ffc93c', '#0e1130', 48); X.fear = chip('לחץ ופחד: כמעט שקט', '#ff6b6b', '#fff', 48);
}
function sRats(lt, D) { const c = (s, n = 0) => cue('rats', s, n);
  const st = E.inOut(prog(lt, c('לחוצות') - 0.5, 0.9)); env(st > 0.5 ? 'night' : 'mint'); shadowFloor.visible = st < 0.5; shadowFloor.position.y = -1.0;
  const chase = prog(lt, c('רדפו') - 0.3, 0.2) * (1 - st); const hx = Math.sin(lt * 1.6) * 1.6 * chase;
  mouse.visible = true; mouse.scale.setScalar(1.4); mouse.position.set(lerp(hx * 0.8 - 0.3, 0, st), lerp(-0.35, 1.75, st) + Math.abs(Math.sin(lt * 7)) * 0.08 * (1 - st), 0); mouse.rotation.set(0, lerp(chase ? (Math.cos(lt * 1.6) > 0 ? 0 : Math.PI) : -0.3, -0.5, st), 0);
  platform.visible = st > 0.01; platform.scale.set(1, Math.max(0.001, st), 1); platform.position.set(0, -1.2 + 1.2 * st, 0);
  spot.visible = st > 0.01; spot.material.opacity = st * 0.9; spot.position.set(0, 3.5, -1);
  handB.visible = st < 0.99; handB.scale.setScalar(0.7); handB.position.set(lerp(hx + 2.7, 5.5, st), 0.9 + Math.sin(lt * 9) * 0.06, 0.4); handB.rotation.set(0, -0.4, 0.9); handB.userData.set(0.4, 1.2, lt);
  ring.visible = true; ring.position.set(mouse.position.x + Math.cos(mouse.rotation.y) * 1.2, mouse.position.y + 0.5, 0.2); ring.rotation.set(0, 0, 0); ring.userData.set(lt, prog(lt, c('השמיעו') - 0.3, 0.3) * (1 - st * 0.92));
  const d = cam(V(0, lerp(0.8, 2.2, st), lerp(8, 9.5, st)), V(0, lerp(-0.1, 0.9, st), 0)); hand(0.02, lt);
  place(X.bl, 960, 150); show(X.bl, fadeIO(lt, 0.3, c('צפצופים') - 0.2, D));
  place(X.us, 960, 150); show(X.us, fadeIO(lt, c('צפצופים'), c('רדפו') - 0.3, D));
  place(X.ch, 960, 150); show(X.ch, fadeIO(lt, c('רדפו'), c('לחוצות') - 0.4, D));
  place(X.fear, 960, 150); show(X.fear, fadeIO(lt, c('הפסיקו') - 0.2, D - 0.3, D));
  return d;
}
// APES: four apes and a baby laugh; lines meet at a shared ancestor
{ const c = (s, n = 0) => cue('apes', s, n);
  X.an = ['שימפנזה', 'בונובו', 'גורילה', 'אורנגאוטן', 'תינוק'].map(t => div('left:0;top:0;text-align:center;font:800 38px Rubik;color:#fff;text-shadow:0 4px 16px rgba(0,0,0,.6)', t));
  X.anc = chip('אבות קדמונים משותפים · לפני מיליוני שנים', '#ffc93c', '#0e1130', 44);
  K('apes', { words: [{ text: 'גם', at: 0.05 }, { text: 'קופים', at: 0.25 }, { text: 'צוחקים', at: 0.5, hl: '#ffc93c' }], y: 140, size: 110 }).o = { out: c('משותף') - 0.5 };
}
function sApes(lt, D) { const c = (s, n = 0) => cue('apes', s, n); env('studio'); dust.visible = true;
  const tr = E.inOut(prog(lt, c('מוצא') - 0.4, 1.0));
  const xs = [3.6, 1.8, 0, -1.8, -3.6];
  const at = [c('שימפנזים'), c('בונובו'), c('גורילות'), c('ואורנגאוטנים'), c('תינוקות')];
  [...apes, baby].forEach((h, i) => { h.visible = true; const p = E.back(prog(lt, Math.min(at[i] - 0.3, 0.2 + i * 0.15), 0.7)); h.scale.setScalar(Math.max(0.001, p * (i === 4 ? 0.55 : i === 2 ? 1.15 : 1))); h.position.set(xs[i], lerp(0.5, 1.2, tr), 0); h.rotation.set(0, Math.sin(lt * 0.8 + i) * 0.25, 0);
    const y = laughAt(lt + i * 0.37, prog(lt, c('שדגדגו') - 0.3, 0.5)); if (i === 4) h.userData.set(y, blinkAt(lt)); else h.userData.set(y); });
  root.visible = tr > 0.01; root.scale.setScalar(Math.max(0.001, tr)); root.position.set(0, -1.6, 0);
  lines.forEach((m, i) => { span(m, V(0, -1.6, 0), V(xs[i], lerp(0.5, 1.2, tr) - 0.6, 0), tr); });
  const d = cam(V(0, 0.2, 10.5), V(0, 0.1, 0)); hand(0.02, lt);
  X.an.forEach((el, i) => at3(el, V(xs[i], lerp(0.5, 1.2, tr) - 0.95, 0.6), fadeIO(lt, Math.min(at[i], 0.4 + i * 0.15), c('מוצא') - 0.3, D)));
  place(X.anc, 960, 960); show(X.anc, fadeIO(lt, c('קדמונים') - 0.3, D - 0.3, D));
  return d;
}
// WHY: a parent tickles a child; two ideas
{ const c = (s, n = 0) => cue('why', s, n);
  K('why', { words: [{ text: 'עדיין', at: c('לאף') }, { text: 'לא', at: c('אין') }, { text: 'ידוע', at: c('בטוחה'), hl: '#ffc93c' }], y: 150, size: 120, ...DARK }).o = { out: c('רעיון') - 0.1 };
  X.i1 = chip('רעיון 1: אימון להגנה על מקומות רגישים', '#2ec4b6', '#04201e', 48); X.i2 = chip('רעיון 2: קשר בין אנשים', '#ff9ec2', '#0e1130', 48);
}
function sWhy(lt, D) { const c = (s, n = 0) => cue('why', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.3;
  const [par, kid] = people; par.visible = kid.visible = true; par.scale.setScalar(1.5); par.position.set(1.2, 0.0, 0); par.rotation.set(0, -0.6, 0); par.userData.set(laughAt(lt + 1, 0.4));
  kid.scale.setScalar(1.0); kid.position.set(-0.9 + Math.sin(lt * 8) * 0.04, -0.35, 0.3); kid.rotation.set(0, 0.5 + Math.sin(lt * 6) * 0.12, Math.sin(lt * 9) * 0.05); kid.userData.set(laughAt(lt, 1));
  handB.visible = true; handB.scale.setScalar(0.45); handB.position.set(-0.3, -0.85, 0.6); handB.rotation.set(0, -0.3, 1.4); handB.userData.set(0.4, 1.5, lt);
  const d = cam(V(Math.sin(lt * 0.2) * 1.5, 0.6, 7.5), V(0, -0.2, 0)); hand(0.02, lt);
  place(X.i1, 960, 950); show(X.i1, fadeIO(lt, c('רעיון') - 0.1, c('רעיון', 1) - 0.2, D));
  place(X.i2, 960, 950); show(X.i2, fadeIO(lt, c('רעיון', 1) - 0.1, D - 0.3, D));
  return d;
}
// TIPS: someone else's fingers, then your own, on your palm
{ const c = (s, n = 0) => cue('tips', s, n);
  K('tips', { words: [{ text: 'נסו', at: 0.05 }, { text: 'בבית', at: 0.3, hl: '#ffc93c' }], y: 150, size: 130, ...DARK }).o = { out: SC.tips.D - 0.3 };
  X.t1 = chip('מישהו אחר מדגדג', '#ff6b6b', '#fff', 50); X.t2 = chip('אתם עושים אותה תנועה', '#0e1130', '#fff', 50);
}
function sTips(lt, D) { const c = (s, n = 0) => cue('tips', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.6;
  const sw = E.inOut(prog(lt, c('ואחר') - 0.2, 0.7));
  handA.visible = true; handA.scale.setScalar(1.0); handA.position.set(0.4, -0.4, 0); handA.rotation.set(-1.2, 0, 0.2); handA.userData.set(0.25 * sw, 0.8 * sw, lt);
  handB.visible = sw < 0.99; handB.scale.setScalar(0.7); handB.position.set(lerp(-0.6, -7, sw), 0.6 + Math.sin(lt * 9) * 0.05, 0.2); handB.rotation.set(0.3, 0.4, -1.2); handB.userData.set(0.35, 1.5, lt);
  gauge.visible = true; gauge.scale.setScalar(0.8); gauge.position.set(3.4, 0.3, 0); gauge.userData.set(lerp(0.85, 0.18, E.inOut(prog(lt, c('שימו') - 0.5, 1.0))) + 0.02 * Math.sin(lt * 8), 0xff6b6b);
  const d = cam(V(0, 1.6, 8.5), V(0, -0.1, 0)); hand(0.02, lt);
  place(X.t1, 960, 940); show(X.t1, fadeIO(lt, c('בקשו') - 0.1, c('ואחר') - 0.1, D));
  place(X.t2, 960, 940); show(X.t2, fadeIO(lt, c('ואחר'), D - 0.3, D));
  return d;
}
// RECAP
{ const c = (s, n = 0) => cue('recap', s, n);
  X.rL = ['המוח מנחש מראש', 'מגע מפתיע מדגדג', 'צחוק עתיק'].map((t, i) => div('left:0;top:0;text-align:center;color:#f7f4ea;text-shadow:0 6px 20px rgba(0,0,0,.6);width:460px',
    `<div style="font:900 90px Rubik;color:#ffc93c">${i + 1}</div><div style="font:800 46px Rubik;line-height:1.15">${t}</div>`));
  K('recap', { words: [{ text: 'בקיצור', at: 0.05, slam: true, color: '#ffc93c' }], y: 180, size: 150 }).o = { out: c('מנחש') - 0.2 };
}
function sRecap(lt, D) { const c = (s, n = 0) => cue('recap', s, n); env('brand'); gridFloor.visible = true;
  const ts = [c('מנחש'), c('מפתיע'), c('ישן')]; const cols = [0x7fd3ff, 0xff6b6b, 0xffc93c];
  nodes.forEach((n, i) => { n.visible = true; n.scale.setScalar(0.45 + 0.55 * E.outExpo(prog(lt, ts[i] - 0.2, 0.6))); n.position.set((1 - i) * 3.6, 0.3, 0); n.material.color.setHex(prog(lt, ts[i], 0.2) > 0 ? cols[i] : 0x2b3370); });
  const grow = E.inOut(prog(lt, ts[0], ts[2] - ts[0] + 0.3)); chainLine.visible = grow > 0; chainLine.scale.set(1, Math.max(0.001, grow * 7.2), 1); chainLine.rotation.set(0, 0, Math.PI / 2); chainLine.position.set(3.6 - grow * 3.6, 0.3, 0);
  const d = cam(V(0, 1.4, 10.5), V(0, 0.5, 0));
  X.rL.forEach((el, i) => { const sp = V((1 - i) * 3.6, 1.75, 0).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H); show(el, prog(lt, ts[i], 0.4)); });
  return d;
}
// END
{ const c = (s, n = 0) => cue('end', s, n);
  X.bub = div('left:0;top:0;width:300px;height:300px;border-radius:50%;background:#ffc93c;display:flex;align-items:center;justify-content:center;font:900 190px Rubik;color:#0e1130;box-shadow:0 30px 80px rgba(0,0,0,.45)', '?');
  K('end', { words: [{ text: 'יש', at: c('יש') }, { text: 'לכם', at: c('לכם') }, { text: 'שאלה', at: c('שאלה'), color: '#ffc93c' }, { text: 'טובה?', at: c('טובה'), color: '#ffc93c' }], y: 620, size: 130 }).o = { out: c('ובפרק') - 0.2 };
  X.cm = div('left:0;top:0;width:900px;padding:34px 44px;border-radius:32px;background:#f7f4ea;color:#0e1130;box-shadow:0 20px 60px rgba(0,0,0,.4)', '<div style="font:800 40px Rubik;opacity:.6">התגובה שלכם</div><div class="ty" style="font:700 54px Rubik;margin-top:12px;min-height:64px"></div>');
  X.fb = div('left:0;top:0;padding:26px 70px;border-radius:999px;background:#ff3b3b;color:#fff;font:900 64px Rubik;box-shadow:0 20px 50px rgba(0,0,0,.4)', 'עקבו');
  X.nx = div('left:0;top:0;text-align:center;color:#0e1130', '<div style="font:800 52px Rubik;opacity:.75">בפרק הבא</div><div style="font:900 104px Rubik;line-height:1.15">איך הניווט בטלפון<br>יודע איפה אני?</div>');
  X.bgn = div('left:0;top:0;width:1920px;height:1080px;background:radial-gradient(circle at 50% 45%,#e3f4ff,#7fc4ff)'); UI.prepend(X.bgn);
}
function sEnd(lt, D) { const c = (s, n = 0) => cue('end', s, n); env('brand');
  const pb = E.outExpo(prog(lt, 0, 0.8)); const nxt = prog(lt, c('ובפרק') - 0.4, 0.8);
  X.bub.style.visibility = nxt < 1 ? 'visible' : 'hidden'; X.bub.style.transform = `translate(810px,${lerp(120, 260, pb)}px) scale(${E.back(prog(lt, 0, 0.8))}) rotate(${Math.sin(lt * 2) * 4}deg)`;
  const cm = prog(lt, c('כתבו') - 0.2, 0.5) * (1 - prog(lt, c('ובפרק') - 0.4, 0.3)); place(X.cm, 960, 800); show(X.cm, cm, { y: 60, s: 1 });
  const txt = 'למה חתולים מגרגרים?'; const k = Math.floor(clamp((lt - c('כתבו')) / 1.6) * txt.length); X.cm.querySelector('.ty').textContent = txt.slice(0, k) + (lt % 0.8 < 0.4 && cm > 0 ? '|' : '');
  const fb = prog(lt, c('ותעקבו') - 0.2, 0.5) * (1 - prog(lt, c('ובפרק') - 0.4, 0.3)); place(X.fb, 1500, 420); show(X.fb, fb);
  const press = prog(lt, c('תפספסו'), 0.25); if (press > 0 && press < 1) X.fb.style.transform += ` scale(${1 - Math.sin(press * Math.PI) * 0.12})`; X.fb.textContent = press >= 1 ? 'במעקב ✓' : 'עקבו'; X.fb.style.background = press >= 1 ? '#5a607f' : '#ff3b3b';
  X.bgn.style.visibility = nxt > 0 ? 'visible' : 'hidden'; X.bgn.style.clipPath = `circle(${nxt * 140}% at 50% 50%)`;
  place(X.nx, 960, 540); show(X.nx, prog(lt, c('הבא', 1), 0.5) * (1 - prog(lt, D - 0.6, 0.4)), { y: 50 });
  return cam(V(0, 0, 10), V(0, 0, 0));
}
// ---------- timeline ----------
const SCENES = { hook: sHook, twokinds: sTwo, predict: sPredict, scan: sScan, robot: sRobot, guess: sGuess, machine: sMachine, rats: sRats, apes: sApes, why: sWhy, tips: sTips, recap: sRecap, end: sEnd };
const allDom = () => Object.values(X).flatMap(v => Array.isArray(v) ? v : [v]).map(v => v.el || v).filter(e => e && e.style);
window.__duration = TL.total;
window.__render = (t) => {
  let cur = TL.scenes[0]; for (const s of TL.scenes) if (t >= s.start) cur = s; const lt = t - cur.start;
  roots.forEach(o => o.visible = false);
  headA.scale.setScalar(1); key.position.set(3, 5, 4);
  allDom().forEach(e => { e.style.visibility = 'hidden'; });
  fade.style.opacity = 0; dust.visible = false;
  for (const [id, arr] of Object.entries(T)) arr.forEach(k => { if (id !== cur.id) k.update(-5); else { let sh = 0; for (const a of k.o?.shakeAt || []) sh = Math.max(sh, prog(lt, a, 0.08) * (1 - prog(lt, a + 0.1, 0.3))); k.update(lt, { out: k.o?.out ?? null, shake: sh }); } });
  DRIFT_T = lt; dust.rotation.y = t * 0.012; dust.position.y = Math.sin(t * 0.2) * 0.3;
  const f = SCENES[cur.id](lt, cur.D);
  if (bokeh) bokeh.uniforms.focus.value = f;
  const fl = (1 - prog(lt, 0, 0.18)) * 0.3; flash.style.opacity = fl;
  const fo = Math.max(1 - prog(t, 0, 0.4), prog(t, TL.total - 0.9, 0.9)); fade.style.opacity = Math.max(+fade.style.opacity, fo);
  composer.render();
  if (Q.get('finish') === '1') renderer.getContext().finish();
};
window.__ready = true;
