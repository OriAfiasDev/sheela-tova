// Episode 003: why do we yawn, and why is it contagious? Scenes are cued to the narration's word timings.
import { Q, THREE, PAL, makeStage, softSprite, KText, Label, E, prog, lerp, clamp, noise1, setBg } from '../lib/core.js';
import { glow, yawnCurve, makeHead, makeBrain, thermometer, makeMouse, makeDog, beanPerson, ultrasound, stopwatch, bubbles, rnd } from '../lib/assets4.js';
import { textCard, ICONS } from '../lib/assets2.js';
await document.fonts.load('900 100px Rubik'); await document.fonts.load('800 40px Rubik'); await document.fonts.load('500 40px Rubik'); await document.fonts.ready;
const TL = await (await fetch('/episodes/003/timeline.json')).json();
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
const headA = R(makeHead()); const headB = R(makeHead(0xe8b08a));
const brain = R(makeBrain()); const thermo = R(thermometer());
const mouse = R(makeMouse());
const dogs = Array.from({ length: 29 }, () => R(makeDog()));
const dogGlow = dogs.map(() => R(glow('#ffd76a', 1.8, 0)));
const PCOL = [0x5b8cff, 0xff6b6b, 0x2ec4b6, 0xffc93c, 0x9b6bff, 0xff8a3d];
const crowd = Array.from({ length: 25 }, (_, i) => R(beanPerson(PCOL[i % PCOL.length])));
const us = R(ultrasound());
const watch = R(stopwatch());
const o2 = R(bubbles(70, 0x7fd3ff)); const o2v = Array.from({ length: 70 }, () => ({ a: rnd() * 6.28, r: 0.3 + rnd() * 1.2, d: rnd(), s: 0.6 + rnd() * 0.8 }));
const warm = R(bubbles(60, 0xff5a3c)), cool = R(bubbles(60, 0x5ab8ff)); const flowv = Array.from({ length: 60 }, () => ({ a: rnd() * 6.28, d: rnd(), s: 0.7 + rnd() * 0.6, r: rnd() }));
const bars = Array.from({ length: 6 }, () => R(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.9), new THREE.MeshPhysicalMaterial({ color: 0xffc93c, roughness: 0.3, clearcoat: 1 }))));
const iconMouse = (g, x, y) => { g.fillStyle = '#bfb6c8'; g.beginPath(); g.ellipse(x - 30, y + 20, 170, 110, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 130, y - 20, 80, 0, 7); g.fill(); g.fillStyle = '#f4b6c2'; g.beginPath(); g.arc(x + 110, y - 110, 55, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(x + 165, y - 30, 14, 0, 7); g.fill(); };
const iconThermo = (g, x, y) => { g.fillStyle = '#e8eef7'; g.fillRect(x - 40, y - 200, 80, 300); g.beginPath(); g.arc(x, y + 130, 80, 0, 7); g.fill(); g.fillStyle = '#ff6b3c'; g.fillRect(x - 20, y - 60, 40, 180); g.beginPath(); g.arc(x, y + 130, 58, 0, 7); g.fill(); g.fillStyle = '#2ec4b6'; g.fillRect(x + 60, y - 110, 60, 14); g.fillRect(x + 60, y - 10, 60, 14); };
const cards = [[['חולדות', 'המוח מתקרר אחרי פיהוק'], iconMouse], [['קור ואף', 'כמעט בלי פיהוק מדבק'], ICONS.cold], [['טמפרטורה', 'הכי הרבה באוויר נעים'], iconThermo]].map(([l, ic]) => R(textCard(l, { icon: ic, w: 2.4, h: 3.0 })));
const gridFloor = R(new THREE.GridHelper(40, 40, 0x3b4aa0, 0x222a66)); gridFloor.position.y = -1.2;
const chainLine = R(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12), new THREE.MeshStandardMaterial({ color: PAL.yel, emissive: PAL.yel, emissiveIntensity: 1 })));
const nodes = [0, 1, 2, 3].map(() => R(new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x2b3370, roughness: 0.25, clearcoat: 1 }))));
const qmark = R((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.font = '900 420px Rubik'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffc93c'; x.fillText('?', 256, 280);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: t, transparent: true })); })());
const dust = R(new THREE.Points((() => { const g = new THREE.BufferGeometry(); const N = 80, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = (rnd() - 0.5) * 40; a[i * 3 + 1] = (rnd() - 0.3) * 18; a[i * 3 + 2] = -6 - rnd() * 25; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(),
  new THREE.PointsMaterial({ map: softSprite('#ffffff'), size: 1.6, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending })));
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();
const yawnAt = (lt, t0, len = 4.2) => yawnCurve((lt - t0) / len);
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
// HOOK: a big head yawns at the viewer; three facts; two questions
{ const c = (s, n = 0) => cue('hook', s, n);
  K('hook', { words: [{ text: 'אם', at: 0.05 }, { text: 'תצפו', at: 0.2 }, { text: 'עד', at: 0.4 }, { text: 'הסוף', at: 0.55 }], y: 170, size: 110, ...DARK }).o = { out: c('שתפהקו') - 0.1 };
  K('hook', { words: [{ text: 'תפהקו', at: c('שתפהקו'), slam: true, color: '#ff6b3c' }], y: 190, size: 200, shadow: '0 8px 40px rgba(80,30,0,.5)' }).o = { out: c('פיהוק') - 0.1, shakeAt: [c('שתפהקו')] };
  X.sci = chip('זה מדע', '#0e1130', '#fff', 52);
  X.facts = ['כמה שניות', 'מתחיל לפני הלידה', 'מדבק'].map((t, i) => chip(t, ['#ffc93c', '#ff9ec2', '#2ec4b6'][i], '#0e1130', 54));
  K('hook', { words: [{ text: 'בשביל', at: c('בשביל') }, { text: 'מה?', at: c('מה', 1), hl: '#ffc93c' }], y: 170, size: 130, ...DARK }).o = { out: c('ולמה') - 0.1 };
  K('hook', { words: [{ text: 'ולמה', at: c('ולמה') }, { text: 'זה', at: c('זה', 3) }, { text: 'מדבק?', at: c('עובר'), slam: true, color: '#2ec4b6' }], y: 170, size: 130, ...DARK }).o = { out: SC.hook.D - 0.3 };
}
function sHook(lt, D) { const c = (s, n = 0) => cue('hook', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.45;
  const y = Math.max(yawnAt(lt, c('שתפהקו') - 2.9, 4.8), yawnAt(lt, c('בשביל') - 1.2, 4.4)); headA.visible = true; headA.position.set(0, -0.35, 0); headA.rotation.set(0, Math.sin(lt * 0.4) * 0.15, 0); headA.userData.set(y, blinkAt(lt));
  const push = E.inOut(prog(lt, 0, 4)); const d = cam(V(0, lerp(0.1, -0.05, push), lerp(8.2, 6.6, push)), V(0, -0.15, 0)); hand(0.03, lt);
  place(X.sci, 960, 900); show(X.sci, prog(lt, c('מדע'), 0.4) * (1 - prog(lt, c('פיהוק') - 0.2, 0.3)));
  const ft = [c('נמשך'), c('שנולדנו'), c('מדבק')];
  X.facts.forEach((el, i) => { place(el, 960 + (1 - i) * 470, 900); show(el, prog(lt, ft[i] - 0.1, 0.45) * (1 - prog(lt, c('בשביל') - 0.2, 0.3)), { y: 60 }); });
  return d;
}
// ANATOMY: the three phases of one yawn, timed
{ const c = (s, n = 0) => cue('anatomy', s, n);
  K('anatomy', { words: [{ text: 'שלושה', at: c('משלושה'), slam: true, color: '#ff6b3c' }, { text: 'שלבים', at: c('שלבים') }], y: 150, size: 120, ...DARK }).o = { out: SC.anatomy.D - 0.3 };
  X.bar = div('left:0;top:0;width:1200px;height:150px', `<div style="position:absolute;left:0;right:0;top:64px;height:22px;border-radius:11px;background:rgba(14,17,48,.18)"></div><div class="fill" style="position:absolute;right:0;top:64px;height:22px;border-radius:11px;background:#ff6b3c;width:0"></div>
    <div style="position:absolute;right:0;width:60%;top:0;text-align:center;font:800 44px Rubik;color:#0e1130">שאיפה</div><div style="position:absolute;right:60%;width:15%;top:0;text-align:center;font:800 44px Rubik;color:#0e1130">שיא</div><div style="position:absolute;right:75%;width:25%;top:0;text-align:center;font:800 44px Rubik;color:#0e1130">נשיפה</div>`);
  X.sec = div('left:0;top:0;text-align:center;color:#0e1130;text-shadow:0 4px 20px rgba(255,255,255,.7)', '<div class="n" style="font:900 150px Rubik;direction:ltr">0.0</div><div style="font:800 46px Rubik">שניות</div>');
}
function sAnatomy(lt, D) { const c = (s, n = 0) => cue('anatomy', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.45;
  const t0 = c('שאיפה') - 0.2, t1 = c('ואז') + 0.9; const u = clamp((lt - t0) / (t1 - t0)); const y = yawnCurve(u * 0.999 + (u > 0 ? 0.0005 : 0));
  headA.visible = true; headA.position.set(-2.6, -0.1, 0); headA.rotation.set(0, 0.45, 0); headA.userData.set(y, blinkAt(lt));
  const d = cam(V(-0.4, 0.2, 7.8), V(-0.4, -0.1, 0)); hand(0.02, lt);
  place(X.bar, 1180, 800); show(X.bar, prog(lt, t0 - 0.3, 0.4) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 }); X.bar.querySelector('.fill').style.width = (u * 100).toFixed(1) + '%';
  const secs = 6.5 * clamp(prog(lt, c('שש') - 1.2, 1.2)); X.sec.querySelector('.n').textContent = secs.toFixed(1);
  place(X.sec, 1400, 440); show(X.sec, prog(lt, c('אדם') - 0.3, 0.4) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 });
  return d;
}
// OXYGEN: the old idea, the 1987 test, equal bars, the idea crossed out
{ const c = (s, n = 0) => cue('oxygen', s, n);
  X.myth = div('left:0;top:0;text-align:center;font:900 120px Rubik;color:#fff;text-shadow:0 6px 28px rgba(0,0,0,.55)', 'חסר חמצן?<div class="x" style="position:absolute;left:-4%;right:-4%;top:52%;height:16px;border-radius:8px;background:#ff3b30;transform-origin:right center;transform:scaleX(0)"></div>');
  X.prov = chip('רוברט פרוביין · 1987', '#f7f4ea', '#0e1130', 50);
  X.bl = ['אוויר רגיל', 'חמצן טהור', 'יותר פחמן דו חמצני'].map(t => div('left:0;top:0;width:330px;text-align:center;font:800 40px Rubik;color:#f7f4ea;text-shadow:0 4px 16px rgba(0,0,0,.6)', t));
  X.same = chip('מספר הפיהוקים לא השתנה', '#ffc93c', '#0e1130', 52);
}
function sOxygen(lt, D) { const c = (s, n = 0) => cue('oxygen', s, n); env('night'); dust.visible = true;
  const chart = E.inOut(prog(lt, c('לנשום') - 0.4, 0.9));
  headA.visible = chart < 1; headA.position.set(1.8, -0.1, 0); headA.rotation.set(0, -0.35, 0); headA.scale.setScalar(1 - chart); headA.userData.set(yawnAt(lt, 0.6, 4.0), blinkAt(lt));
  o2.visible = chart < 1; o2v.forEach((b, i) => { const k = ((lt * 0.35 * b.s + b.d) % 1); const p = V(lerp(-5, 1.8, k), -0.5 + Math.sin(b.a + lt) * b.r * (1 - k), Math.cos(b.a) * b.r * (1 - k) + 0.6 * k); _m.compose(p, _q, V(1, 1, 1).multiplyScalar((1 - chart) * Math.sin(k * Math.PI))); o2.setMatrixAt(i, _m); }); o2.instanceMatrix.needsUpdate = true;
  bars.forEach((b, i) => { b.visible = i < 3 && chart > 0; const h = 2.2 * E.outExpo(prog(lt, c('לנשום') + i * 0.5, 0.8)); b.material.color.setHex([0xcfd8ff, 0x7fd3ff, 0xb0a0ff][i] || 0xffffff); b.scale.set(1.3, Math.max(0.001, h), 1.3); b.position.set((1 - i) * 2.4, -1.2 + h / 2, 0); });
  const d = cam(V(0, 0.6, 9), V(0, 0.2, 0)); hand(0.02, lt);
  place(X.myth, 960, 190); show(X.myth, prog(lt, 0.05, 0.4) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 }); X.myth.querySelector('.x').style.transform = `scaleX(${E.outExpo(prog(lt, c('כלומר'), 0.5))})`;
  place(X.prov, 960, 930); show(X.prov, prog(lt, c('פרוביין') - 0.2, 0.4) * (1 - prog(lt, c('לנשום') - 0.3, 0.3)));
  X.bl.forEach((el, i) => { const sp = V((1 - i) * 2.4, -1.6, 0.8).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H + 20); show(el, prog(lt, c('לנשום') + i * 0.5 + 0.3, 0.4) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 }); });
  place(X.same, 960, 360); show(X.same, prog(lt, c('ומספר'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// COOL: a hot brain and a thermometer; the yawn swaps warm blood for cool
{ const c = (s, n = 0) => cue('cool', s, n);
  K('cool', { words: [{ text: 'מקרר', at: c('מקרר'), slam: true, color: '#7fd3ff' }, { text: 'את', at: c('את') }, { text: 'המוח', at: c('המוח') }], y: 150, size: 130 }).o = { out: c('המוח', 1) - 0.1 };
  X.pc = chip('מוח חם עובד פחות טוב, כמו מחשב', '#f7f4ea', '#0e1130', 48);
  X.hot = chip('דם חם החוצה', '#ff5a3c', '#fff', 46); X.cold = chip('דם קריר פנימה', '#2f8fff', '#fff', 46);
}
function sCool(lt, D) { const c = (s, n = 0) => cue('cool', s, n); env('night'); dust.visible = true;
  const swap = E.inOut(prog(lt, c('הדם') - 0.3, D - c('הדם'))); const tmp = lerp(1, 0.15, swap);
  brain.visible = true; brain.position.set(-0.6, 0.3, 0); brain.rotation.set(0.1, lt * 0.35, 0); brain.scale.setScalar(1.6);
  brain.material.emissive.setHex(0xff2a1a).lerp(new THREE.Color(0x1f7fff), 1 - tmp); brain.material.color.setHex(0xe8705a).lerp(new THREE.Color(0x8fc8ff), 1 - tmp); brain.material.emissiveIntensity = 0.7 + 0.08 * Math.sin(lt * 4);
  thermo.visible = true; thermo.position.set(3.2, 0.2, 0); thermo.userData.set(lerp(0.9, 0.35, swap), new THREE.Color(0xff3b30).lerp(new THREE.Color(0x2f8fff), 1 - tmp).getHex());
  const fl = prog(lt, c('הדם') - 0.3, 0.4); warm.visible = cool.visible = fl > 0;
  flowv.forEach((b, i) => { const k = ((lt * 0.5 * b.s + b.d) % 1); const pw = V(-0.6 + Math.cos(b.a) * 0.6, 0.3 - k * 3.2, Math.sin(b.a) * 0.6); _m.compose(pw, _q, V(1, 1, 1).multiplyScalar(fl * Math.sin(k * Math.PI) * 1.4)); warm.setMatrixAt(i, _m);
    const pc = V(-0.6 + Math.cos(b.a + 1) * 1.2 * (1 - k), -2.9 + k * 3.2, Math.sin(b.a + 1) * 1.2 * (1 - k)); _m.compose(pc, _q, V(1, 1, 1).multiplyScalar(fl * Math.sin(k * Math.PI) * 1.4 * clamp(swap * 2))); cool.setMatrixAt(i, _m); });
  warm.instanceMatrix.needsUpdate = cool.instanceMatrix.needsUpdate = true;
  const d = cam(V(0.4, 0.5, 9.5), V(0.4, 0, 0)); hand(0.02, lt);
  place(X.pc, 960, 930); show(X.pc, prog(lt, c('מחשב') - 0.2, 0.4) * (1 - prog(lt, c('כשאנחנו') - 0.2, 0.3)));
  at3(X.hot, V(-2.6, -1.6, 0), fl * (1 - prog(lt, D - 0.3, 0.3))); at3(X.cold, V(1.4, -1.9, 0), prog(lt, c('קריר') - 0.3, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// EVIDENCE: three clue cards
{ const c = (s, n = 0) => cue('evidence', s, n);
  K('evidence', { words: [{ text: 'שלושה', at: 0.05 }, { text: 'רמזים', at: 0.3, hl: '#ffc93c' }], y: 150, size: 120, ...DARK }).o = { out: SC.evidence.D - 0.3 };
  X.stack = chip('לא כולם משוכנעים, אבל הרמזים מצטברים', '#0e1130', '#fff', 46);
}
function sEvidence(lt, D) { const c = (s, n = 0) => cue('evidence', s, n); env('mint'); shadowFloor.visible = true; shadowFloor.position.y = -1.7;
  const ts = [c('חולדות'), c('סטודנטים'), c('רמז', 1)];
  cards.forEach((m, i) => { const p = E.outExpo(prog(lt, 0.05 + i * 0.15, 0.9)); m.visible = p > 0.01; m.position.set((1 - i) * 2.9, lerp(-4, 0, p), 0); m.rotation.set(0, lerp(Math.PI, 0, E.back(prog(lt, ts[i] - 0.3, 1.0))) + Math.sin(lt + i) * 0.05, 0);
    const act = i === 2 ? prog(lt, ts[2], 0.3) : prog(lt, ts[i], 0.3) * (1 - prog(lt, ts[i + 1], 0.3)); m.scale.setScalar(1 + act * 0.08); });
  const d = cam(V(0, 0.3, lerp(11.5, 10.8, E.inOut(prog(lt, 0, D)))), V(0, 0, 0)); hand(0.02, lt);
  place(X.stack, 960, 960); show(X.stack, prog(lt, c('משוכנעים') - 0.5, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// BRAIN SIZE: a mouse and a person yawn; bars 0.8 s and 6.5 s
{ const c = (s, n = 0) => cue('brain', s, n);
  K('brain', { words: [{ text: 'גילוי', at: 0.05 }, { text: 'מפתיע', at: 0.25, hl: '#ffc93c' }], y: 150, size: 120 }).o = { out: c('שככל') - 0.15 };
  K('brain', { words: [{ text: 'מוח', at: c('שככל') }, { text: 'גדול', at: c('גדול') }, { text: '=', at: c('הפיהוק') }, { text: 'פיהוק', at: c('ארוך') }, { text: 'ארוך', at: c('ארוך') + 0.15, hl: '#ffc93c' }], y: 150, size: 110 }).o = { out: SC.brain.D - 0.3 };
  X.st = chip('19 מיני יונקים · 2016', '#f7f4ea', '#0e1130', 50);
  X.mv = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.6)', '<div style="font:900 90px Rubik;direction:ltr">0.8</div><div style="font:800 40px Rubik">שניות · עכבר</div>');
  X.hv = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.6)', '<div style="font:900 90px Rubik;direction:ltr">6.5</div><div style="font:800 40px Rubik">שניות · אדם</div>');
}
function sBrain(lt, D) { const c = (s, n = 0) => cue('brain', s, n); env('studio'); dust.visible = true; shadowFloor.visible = true; shadowFloor.position.y = -1.4;
  mouse.visible = true; mouse.position.set(-2.6, -0.95, 0.4); mouse.rotation.set(0, 0.4, 0); mouse.scale.setScalar(0.9);
  headA.visible = true; headA.position.set(2.4, 0.3, 0); headA.rotation.set(0, -0.3, 0); headA.scale.setScalar(0.95); headA.userData.set(yawnAt(lt, c('ואדם') - 1.2, 4.0), blinkAt(lt));
  const bp = prog(lt, c('עכבר') - 0.2, 0.01);
  bars.forEach((b, i) => { b.visible = i < 2 && bp > 0; const val = [0.8, 6.5][i]; const h = val / 6.5 * 2.6 * E.outExpo(prog(lt, i ? c('ואדם') : c('עכבר'), 0.9)); b.material.color.setHex(i ? 0xffc93c : 0xbfb6c8); b.scale.set(0.9, Math.max(0.001, h), 0.9); b.position.set(i ? 4.3 : -0.9, -1.4 + h / 2, -0.5); });
  const d = cam(V(0.6, 0.6, 10.5), V(0.6, 0.4, 0)); hand(0.02, lt);
  place(X.st, 960, 960); show(X.st, prog(lt, c('בשנת') - 0.2, 0.4) * (1 - prog(lt, c('עכבר') - 0.3, 0.3)));
  at3(X.mv, V(-0.9, 1.0, -0.5), prog(lt, c('עכבר') + 0.4, 0.4)); at3(X.hv, V(4.3, 1.9, -0.5), prog(lt, c('ואדם') + 0.5, 0.4));
  return d;
}
// WOMB: an ultrasound fan; yawns per scan fall toward birth
{ const c = (s, n = 0) => cue('womb', s, n);
  K('womb', { words: [{ text: 'עוד', at: 0.05 }, { text: 'לפני', at: 0.25 }, { text: 'הלידה', at: 0.45, hl: '#ff9ec2' }], y: 140, size: 110 }).o = { out: SC.womb.D - 0.3 };
  X.wk = chip('שבוע 24 להריון', '#ff9ec2', '#0e1130', 52);
  X.wl = ['שבוע 24', 'שבוע 28', 'שבוע 32', 'שבוע 36'].map(t => div('left:0;top:0;width:220px;text-align:center;font:800 38px Rubik;color:#f7f4ea;text-shadow:0 4px 16px rgba(0,0,0,.6)', t));
  X.wcap = chip('פיהוקים בכל בדיקה, בממוצע', '#0e1130', '#fff', 42);
}
function sWomb(lt, D) { const c = (s, n = 0) => cue('womb', s, n); env('night');
  const ch = E.inOut(prog(lt, c('ככל') - 0.4, 0.9));
  us.visible = ch < 1; us.position.set(0, 0.1, 0); us.scale.setScalar(lerp(1.15 + 0.08 * E.inOut(prog(lt, 0, 8)), 0.6, ch)); us.rotation.z = Math.sin(lt * 0.6) * 0.02; us.position.x = lerp(0, -4.2, ch);
  const vals = [1.93, 1.40, 0.73, 0.0];
  bars.forEach((b, i) => { b.visible = i < 4 && ch > 0; const h = Math.max(0.04, vals[i] / 1.93 * 3.0 * E.outExpo(prog(lt, c('ככל') + i * 0.35, 0.8))); b.material.color.setHex(0xff9ec2); b.scale.set(0.9, h, 0.9); b.position.set((i - 1.5) * 1.5 + 1.6, -1.6 + h / 2, 0); });
  const d = cam(V(0, 0.2, 8.5), V(0, 0, 0)); hand(0.015, lt);
  place(X.wk, 960, 930); show(X.wk, prog(lt, c('העשרים') - 0.2, 0.4) * (1 - prog(lt, c('ככל') - 0.3, 0.3)));
  X.wl.forEach((el, i) => { const sp = V((i - 1.5) * 1.5 + 1.6, -2.0, 0.5).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H + 10); show(el, ch * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 }); });
  place(X.wcap, 1240, 260); show(X.wcap, ch * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// GUESS: mid-video question
{ const c = (s, n = 0) => cue('guess', s, n);
  X.guess = div('left:0;top:0;width:1500px;padding:46px 60px;border-radius:40px;background:#f7f4ea;color:#0e1130;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5)',
    '<div style="font:800 44px Rubik;opacity:.6">שאלה בשבילכם</div><div style="font:900 74px Rubik;margin-top:14px;line-height:1.2">אם הפיהוק מקרר את המוח, למה הוא מדבק?</div><div class="cd" style="font:900 120px Rubik;color:#ff6b6b;margin-top:10px;direction:ltr;min-height:130px"></div>');
}
function sGuess(lt, D) { const c = (s, n = 0) => cue('guess', s, n); env('violet'); dust.visible = true;
  qmark.visible = false; qmark.position.set(0, 0, -3); qmark.scale.setScalar(2.2); qmark.rotation.set(0, Math.sin(lt) * 0.3, 0);
  const g = prog(lt, 0.1, 0.5) * (1 - prog(lt, D - 0.35, 0.3)); place(X.guess, 960, 520 + Math.sin(lt * 1.3) * 10); show(X.guess, g, { s: 1 });
  const cdT = c('נסו'); const k = Math.max(0, 3 - Math.floor((lt - cdT) / ((D - 0.4 - cdT) / 3))); X.guess.querySelector('.cd').textContent = lt > cdT && k > 0 ? String(k) : '';
  renderer.toneMappingExposure = ENV.violet.exp * (1 - g * 0.4);
  return cam(V(0, 0, 9), V(0, 0, -3));
}
// CONTAGION: a crowd; one yawn spreads; the closeness ranking
{ const c = (s, n = 0) => cue('contagion', s, n);
  X.sense = ['לראות', 'לשמוע', 'לקרוא'].map(t => chip(t, '#f7f4ea', '#0e1130', 52));
  X.it = chip('איטליה · 109 אנשים · שנה אחת', '#0e1130', '#fff', 46);
  X.rank = ['משפחה', 'חברים', 'מכרים', 'זרים'].map((t, i) => div('left:0;top:0;text-align:center;color:#0e1130', `<div style="font:900 80px Rubik;color:${['#ff6b3c', '#ffb03c', '#2ec4b6', '#8a90b0'][i]}">${i + 1}</div><div style="font:800 48px Rubik">${t}</div>`));
  X.cap = chip('ממי נדבקים הכי הרבה', '#0e1130', '#fff', 44);
}
function sContagion(lt, D) { const c = (s, n = 0) => cue('contagion', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -0.95;
  const rk = E.inOut(prog(lt, c('שהכי') - 0.4, 0.8)); const t0 = c('מישהו') - 0.3;
  crowd.forEach((p, i) => { const gx = i % 5 - 2, gz = Math.floor(i / 5) - 2; p.visible = rk < 1; p.position.set(gx * 1.3, 0, gz * 1.3); p.rotation.set(0, Math.sin(i) * 0.3, 0); p.scale.setScalar(1 - rk);
    const dist = Math.hypot(gx, gz); p.userData.set(yawnAt(lt, t0 + dist * 0.8 + (i % 3) * 0.15, 3.4)); });
  bars.forEach((b, i) => { b.visible = i < 4 && rk > 0; const v = [1, 0.75, 0.5, 0.25][i]; const h = v * 3.2 * E.outExpo(prog(lt, c('שהכי') + [0, c('מחברים') - c('שהכי'), c('ממכרים') - c('שהכי'), c('מזרים') - c('שהכי')][i], 0.8)); b.material.color.setHex([0xff6b3c, 0xffb03c, 0x2ec4b6, 0x8a90b0][i]); b.scale.set(1.2, Math.max(0.001, h), 1.2); b.position.set((1.5 - i) * 2.2, -0.95 + h / 2, 0); });
  const d = rk < 1 ? cam(V(Math.sin(lt * 0.2) * 2, 3.4, 8.5), V(0, -0.2, 0)) : cam(V(0, 1.2, 9.5), V(0, 0.6, 0)); hand(0.02, lt);
  const st = [c('לראות'), c('לשמוע'), c('לקרוא')]; X.sense.forEach((el, i) => { place(el, 960 + (1 - i) * 380, 160); show(el, prog(lt, st[i] - 0.1, 0.4) * (1 - prog(lt, c('אבל') - 0.2, 0.3)), { y: 40 }); });
  place(X.it, 960, 960); show(X.it, prog(lt, c('באיטליה') - 0.2, 0.4) * (1 - prog(lt, c('שהכי') - 0.3, 0.3)));
  const rt = [c('משפחה'), c('מחברים'), c('ממכרים'), c('מזרים')];
  X.rank.forEach((el, i) => { const sp = V((1.5 - i) * 2.2, -1.2, 0.8).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H + 60); show(el, prog(lt, rt[i] - 0.1, 0.4) * rk); });
  place(X.cap, 960, 150); show(X.cap, rk * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// KIDS AND DOGS: age chart, then 29 dogs with 21 lighting up
{ const c = (s, n = 0) => cue('kidsdogs', s, n);
  X.ages = ['גיל 1', 'גיל 2', 'גיל 3', 'גיל 4', 'גיל 5 עד 6'].map(t => div('left:0;top:0;width:230px;text-align:center;font:800 38px Rubik;color:#0e1130', t));
  X.acap = chip('כמה ילדים נדבקו, מתוך 20 בכל גיל', '#0e1130', '#fff', 42);
  X.uc = chip('אוניברסיטת קונטיקט', '#f7f4ea', '#0e1130', 44);
  X.d21 = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 6px 24px rgba(0,0,0,.6)', '<div style="font:900 150px Rubik"><span style="direction:ltr;unicode-bidi:isolate">21</span> מתוך <span style="direction:ltr;unicode-bidi:isolate">29</span></div><div style="font:800 46px Rubik">כלבים פיהקו</div>');
  X.d0 = chip('תנועת פה בלי פיהוק: אף כלב', '#ff6b6b', '#fff', 48);
}
function sKids(lt, D) { const c = (s, n = 0) => cue('kidsdogs', s, n);
  const dg = E.inOut(prog(lt, c('ומה') - 0.3, 0.8));
  if (dg < 0.5) { env('mint'); shadowFloor.visible = true; shadowFloor.position.y = -1.6;
    const vals = [0, 1, 2, 7, 8];
    bars.forEach((b, i) => { b.visible = i < 5; const h = Math.max(0.05, vals[i] / 20 * 8 * E.outExpo(prog(lt, c('ילדים') + i * 0.25, 0.8))); b.material.color.setHex(i >= 3 ? 0x2ec4b6 : 0x9fdccf); b.scale.set(1.1, h, 1.1); b.position.set((2 - i) * 1.7, -1.6 + h / 2, 0); });
    const d = cam(V(0, 0.8, 10), V(0, 0.2, 0)); hand(0.02, lt);
    X.ages.forEach((el, i) => { const sp = V((2 - i) * 1.7, -2.05, 0.6).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H); show(el, prog(lt, 0.1 + i * 0.1, 0.4) * (1 - dg * 2), { s: 1 }); });
    place(X.acap, 960, 150); show(X.acap, prog(lt, 0.3, 0.4) * (1 - dg * 2));
    place(X.uc, 960, 960); show(X.uc, prog(lt, c('מאוניברסיטת') - 0.2, 0.4) * (1 - prog(lt, c('ילדים'), 0.3)));
    return d; }
  env('night'); dust.visible = true; shadowFloor.visible = true; shadowFloor.position.y = -0.95;
  const lit = prog(lt, c('עשרים') - 0.2, 1.6);
  dogs.forEach((dgm, i) => { const col = i % 8, row = Math.floor(i / 8); dgm.visible = true; dgm.position.set((col - 3.5) * 1.35 + 0.9, 0, (row - 1.5) * 1.6); dgm.rotation.set(0, -Math.PI / 2 + 0.3, 0); dgm.scale.setScalar(0.42);
    const on = i < 21 && lit * 21 > i; dogGlow[i].visible = on; dogGlow[i].position.copy(dgm.position).add(V(0, 0.5, 0)); dogGlow[i].material.opacity = on ? 0.35 : 0; dogGlow[i].scale.setScalar(1.1); });
  const d = cam(V(0, 7.2, 10.5), V(0, -0.6, 0.6)); hand(0.02, lt);
  place(X.d21, 960, 170); show(X.d21, prog(lt, c('עשרים') - 0.2, 0.5) * (1 - prog(lt, c('כשהאדם') - 0.2, 0.3)), { s: 1 });
  place(X.d0, 960, 960); show(X.d0, prog(lt, c('אף') - 0.2, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// WHY: a circle of people yawning in a wave around; two ideas
{ const c = (s, n = 0) => cue('why', s, n);
  K('why', { words: [{ text: 'עדיין', at: c('עדיין') }, { text: 'לא', at: c('לא') }, { text: 'ידוע', at: c('יודעים'), hl: '#ffc93c' }], y: 150, size: 120 }).o = { out: c('רעיון') - 0.1 };
  X.i1 = chip('רעיון 1: הקבוצה מסתנכרנת', '#2ec4b6', '#04201e', 52); X.i2 = chip('רעיון 2: קרבה בין אנשים', '#ff9ec2', '#0e1130', 52);
}
function sWhy(lt, D) { const c = (s, n = 0) => cue('why', s, n); env('night'); dust.visible = true; shadowFloor.visible = true; shadowFloor.position.y = -0.95;
  const n = 10;
  crowd.forEach((p, i) => { p.visible = i < n; if (i >= n) return; const a = i / n * Math.PI * 2; p.position.set(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2); p.rotation.set(0, -a - Math.PI / 2, 0); p.scale.setScalar(1);
    p.userData.set(yawnAt(lt, c('להסתנכרן') - 0.5 + i * 0.35, 3.0)); });
  const d = cam(V(Math.sin(lt * 0.25) * 9.5, 5.2, Math.cos(lt * 0.25) * 9.5), V(0, 0.1, 0)); hand(0.02, lt);
  place(X.i1, 960, 950); show(X.i1, prog(lt, c('רעיון') - 0.1, 0.4) * (1 - prog(lt, c('רעיון', 1) - 0.2, 0.3)));
  place(X.i2, 960, 950); show(X.i2, prog(lt, c('רעיון', 1) - 0.1, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// TIPS: try it at home
{ const c = (s, n = 0) => cue('tips', s, n);
  K('tips', { words: [{ text: 'נסו', at: 0.05 }, { text: 'בבית', at: 0.3, hl: '#ffc93c' }], y: 150, size: 130, ...DARK }).o = { out: SC.tips.D - 0.3 };
  X.t1 = chip('ספרו כמה זמן עד הפיהוק הבא', '#f7f4ea', '#0e1130', 50); X.t2 = chip('לעצור פיהוק מדבק: לנשום רק מהאף', '#2ec4b6', '#04201e', 50);
}
function sTips(lt, D) { const c = (s, n = 0) => cue('tips', s, n); env('peach'); shadowFloor.visible = true; shadowFloor.position.y = -1.45;
  const w = E.inOut(prog(lt, c('ואם') - 0.3, 0.8));
  watch.visible = w < 1; watch.position.set(0, -0.25, 0); watch.scale.setScalar(lerp(1.15, 0.001, w) + 0.001); watch.userData.set(lt / 8);
  headA.visible = w > 0; headA.position.set(0, -0.1, 0); headA.rotation.set(0, Math.sin(lt * 0.3) * 0.2, 0); headA.scale.setScalar(w); headA.userData.set(yawnAt(lt, c('ואם') + 0.2, 2.2) * 0.35, blinkAt(lt));
  const d = cam(V(0, 0.2, 7.5), V(0, 0, 0)); hand(0.02, lt);
  place(X.t1, 960, 940); show(X.t1, prog(lt, c('ספרו') - 0.2, 0.4) * (1 - w));
  place(X.t2, 960, 940); show(X.t2, prog(lt, c('האף') - 0.5, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// RECAP
{ const c = (s, n = 0) => cue('recap', s, n);
  X.rL = ['לא חסר חמצן', 'כנראה מקרר את המוח', 'מוח גדול, פיהוק ארוך', 'מדבק בין קרובים'].map((t, i) => div('left:0;top:0;text-align:center;color:#f7f4ea;text-shadow:0 6px 20px rgba(0,0,0,.6);width:420px',
    `<div style="font:900 90px Rubik;color:#ffc93c">${i + 1}</div><div style="font:800 44px Rubik;line-height:1.15">${t}</div>`));
  K('recap', { words: [{ text: 'בקיצור', at: 0.05, slam: true, color: '#ffc93c' }], y: 180, size: 150 }).o = { out: c('פיהוק') - 0.15 };
}
function sRecap(lt, D) { const c = (s, n = 0) => cue('recap', s, n); env('brand'); gridFloor.visible = true;
  const ts = [c('פיהוק'), c('כנראה'), c('ולכן'), c('מדבק')];
  const cols = [0x7fd3ff, 0x2f8fff, 0xffc93c, 0xff6b3c];
  nodes.forEach((n, i) => { n.visible = true; const p = 0.45 + 0.55 * E.outExpo(prog(lt, ts[i] - 0.2, 0.6)); n.scale.setScalar(Math.max(0.001, p)); n.position.set((1.5 - i) * 3.2, 0.3, 0);
    n.material.color.setHex(prog(lt, ts[i], 0.2) > 0 ? cols[i] : 0x2b3370); });
  const grow = E.inOut(prog(lt, ts[0], ts[3] - ts[0] + 0.3)); chainLine.visible = grow > 0; chainLine.scale.set(1, Math.max(0.001, grow * 9.6), 1); chainLine.rotation.set(0, 0, Math.PI / 2); chainLine.position.set(4.8 - grow * 4.8, 0.3, 0);
  const trk = E.inOut(prog(lt, ts[0] - 0.5, ts[3] - ts[0] + 1.2));
  const d = cam(V(lerp(2.4, -2.4, trk), 1.4, 9.6), V(lerp(2.4, -2.4, trk), 0.5, 0));
  X.rL.forEach((el, i) => { const sp = V((1.5 - i) * 3.2, 1.75, 0).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H); show(el, prog(lt, ts[i], 0.4)); });
  return d;
}
// END
{ const c = (s, n = 0) => cue('end', s, n);
  X.bub = div('left:0;top:0;width:300px;height:300px;border-radius:50%;background:#ffc93c;display:flex;align-items:center;justify-content:center;font:900 190px Rubik;color:#0e1130;box-shadow:0 30px 80px rgba(0,0,0,.45)', '?');
  K('end', { words: [{ text: 'יש', at: c('יש') }, { text: 'לכם', at: c('לכם') }, { text: 'שאלה', at: c('שאלה'), color: '#ffc93c' }, { text: 'טובה?', at: c('טובה'), color: '#ffc93c' }], y: 620, size: 130 }).o = { out: c('ובפרק') - 0.2 };
  X.cm = div('left:0;top:0;width:900px;padding:34px 44px;border-radius:32px;background:#f7f4ea;color:#0e1130;box-shadow:0 20px 60px rgba(0,0,0,.4)', '<div style="font:800 40px Rubik;opacity:.6">התגובה שלכם</div><div class="ty" style="font:700 54px Rubik;margin-top:12px;min-height:64px"></div>');
  X.fb = div('left:0;top:0;padding:26px 70px;border-radius:999px;background:#ff3b3b;color:#fff;font:900 64px Rubik;box-shadow:0 20px 50px rgba(0,0,0,.4)', 'עקבו');
  X.nx = div('left:0;top:0;text-align:center;color:#0e1130', '<div style="font:800 52px Rubik;opacity:.75">בפרק הבא</div><div style="font:900 104px Rubik;line-height:1.15">למה אי אפשר<br>לדגדג את עצמנו?</div>');
  X.bgn = div('left:0;top:0;width:1920px;height:1080px;background:radial-gradient(circle at 50% 45%,#ffe0f0,#ff9ec2)'); UI.prepend(X.bgn);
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
const SCENES = { hook: sHook, anatomy: sAnatomy, oxygen: sOxygen, cool: sCool, evidence: sEvidence, brain: sBrain, womb: sWomb, guess: sGuess, contagion: sContagion, kidsdogs: sKids, why: sWhy, tips: sTips, recap: sRecap, end: sEnd };
const allDom = () => Object.values(X).flatMap(v => Array.isArray(v) ? v : [v]).map(v => v.el || v).filter(e => e && e.style);
window.__duration = TL.total;
window.__render = (t) => {
  let cur = TL.scenes[0]; for (const s of TL.scenes) if (t >= s.start) cur = s; const lt = t - cur.start;
  roots.forEach(o => o.visible = false);
  headA.scale.setScalar(1); headB.scale.setScalar(1); key.position.set(3, 5, 4);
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
