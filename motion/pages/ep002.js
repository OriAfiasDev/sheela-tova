// Episode 002: why is the sky blue and not violet? Scenes are cued to the narration's word timings.
import { Q, THREE, PAL, makeStage, softSprite, KText, Label, E, prog, lerp, clamp, noise1, setBg } from '../lib/core.js';
import { SPEC, glow, makeSun, makePrism, beam, setBeam, beadWave, airField, dumbbell, rippleSet, makePlanet, skyDome, coneCell, makeCloud, ground, starField, milkGlass, phone, lightCone, planck, rayleigh, nmColor, rnd } from '../lib/assets3.js';
await document.fonts.load('900 100px Rubik'); await document.fonts.load('800 40px Rubik'); await document.fonts.load('500 40px Rubik'); await document.fonts.ready;
const TL = await (await fetch('/episodes/002/timeline.json')).json();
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
  brand: { bg: ['#2a3380', '#070818'], key: [0xffffff, 1.6], rim: [0xffc93c, 1.6], hemi: [0x8090ff, 0x120a20, 0.6], exp: 0.82 },
};
const LIGHT = { day: 1, lab: 1, skin: 1, mars: 1 };
function env(n) { const e = ENV[n]; if (S.bloom) S.bloom.strength = LIGHT[n] ? 0.06 : 0.32; setBg(scene, ...e.bg); key.color.setHex(e.key[0]); key.intensity = e.key[1]; rim.color.setHex(e.rim[0]); rim.intensity = e.rim[1];
  hemi.color.setHex(e.hemi[0]); hemi.groundColor.setHex(e.hemi[1]); hemi.intensity = e.hemi[2]; renderer.toneMappingExposure = e.exp; }
function cam(p, l, fov = 35) { camera.position.copy(p); camera.lookAt(l); if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(true); return p.distanceTo(l); }
function hand(amt = 0.03, t = 0) { camera.position.x += noise1(t * 0.7, 3) * amt; camera.position.y += noise1(t * 0.6, 4) * amt; camera.updateMatrixWorld(true); }
const C = (h) => new THREE.Color(h);
const SKY = { blue: [C(0x2f6fd6), C(0x7fb8ff), C(0xd9ecff)], violet: [C(0x4a23a8), C(0x8d5cff), C(0xe3d4ff)], sunset: [C(0x24306e), C(0xff7040), C(0xffc36b)],
  night: [C(0x02030f), C(0x060a24), C(0x0d1440)], mars: [C(0x7a5a3c), C(0xc99a62), C(0xe6c48e)], marsDusk: [C(0x2e2420), C(0x5c4432), C(0x7a6250)], pale: [C(0x5f8fe0), C(0xa9ccff), C(0xeef6ff)] };
function sky(a, b = a, t = 0, sunDir = V(0, 0.3, -1), sunK = 0, sunC = 0xfff2c0) { const u = dome.material.uniforms;
  u.top.value.lerpColors(SKY[a][0], SKY[b][0], t); u.mid.value.lerpColors(SKY[a][1], SKY[b][1], t); u.bot.value.lerpColors(SKY[a][2], SKY[b][2], t);
  u.sun.value.copy(sunDir); u.sunK.value = sunK; u.sunC.value.setHex(sunC); dome.visible = true; }
// ---------- shared objects ----------
const roots = []; const R = (o) => { scene.add(o); roots.push(o); return o; };
const dome = R(skyDome(70));
const hill = R(ground(0x5f9a3e, { size: 120, bumps: 0.9 })); hill.position.y = -1.2;
const sea = R(new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshPhysicalMaterial({ color: 0x2a2450, roughness: 0.25, metalness: 0.3, clearcoat: 1 })));
const refl = R(glow('#ffb060', 1, 0.8)); sea.rotation.x = -Math.PI / 2; sea.position.y = -1.2;
const moonG = R(ground(0x5d5d63, { size: 90, bumps: 0.25, craters: 18 })); moonG.position.y = -1.2;
const marsG = R(ground(0xb5643a, { size: 90, bumps: 0.8 })); marsG.position.y = -1.2;
const stars = R(starField());
const sun = makeSun(1); R(sun.group);
const prism = R(makePrism());
const inBeam = R(beam(0xffffff, 0.07));
const fan = SPEC.map(s => R(beam(s.c, 0.05)));
const waves = {}; for (const [k, c] of [['red', 0xff3b30], ['violet', 0x9b3bff], ['white', 0xffffff], ['blue', 0x2f7bff], ['orange', 0xff8a1f], ['green', 0x34c759]]) waves[k] = R(beadWave(c, 150, 0.055));
const waves2 = { red: R(beadWave(0xff3b30, 150, 0.055)), violet: R(beadWave(0x9b3bff, 150, 0.055)) };
const air = airField(240); R(air.group);
const molA = R(dumbbell(0x5b8cff, 0.55)), molB = R(dumbbell(0x5b8cff, 0.55));
const ripA = R(rippleSet(6)), ripB = R(rippleSet(6));
const bars = SPEC.slice().reverse().map(s => R(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.8), new THREE.MeshPhysicalMaterial({ color: s.c, roughness: 0.3, clearcoat: 1, emissive: s.c, emissiveIntensity: 0.15 }))));
const NS = 17; const specBars = Array.from({ length: NS }, (_, i) => { const nm = 380 + i * (320 / (NS - 1)); const col = nmColor(nm);
  const m = R(new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.3, clearcoat: 1, emissive: col, emissiveIntensity: 0.2 }))); m.userData.nm = nm; return m; });
const planet = makePlanet(3); R(planet.group);
const photon = R(glow('#ffffff', 0.9, 1)); const photonCore = R(new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })));
const cones = [0xff4d4d, 0x3fd66a, 0x3f7bff].map(c => R(coneCell(c)));
const beads = Array.from({ length: 4 }, (_, i) => R(new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), new THREE.MeshStandardMaterial({ color: [0xff3b30, 0x34c759, 0x2f7bff, 0x9b3bff][i], emissive: [0xff3b30, 0x34c759, 0x2f7bff, 0x9b3bff][i], emissiveIntensity: 1.2 }))));
const swatch = R(new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0x8cc4ff, emissive: 0x5aa2ff, emissiveIntensity: 0.6, roughness: 0.2, clearcoat: 1 })));
const observer = R(new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.35, 24), new THREE.MeshStandardMaterial({ color: 0xffc93c, emissive: 0xffc93c, emissiveIntensity: 0.6 })));
const rayNoon = R(beam(0xfff4c2, 0.05)), raySet = R(beam(0xfff4c2, 0.05)), raySet2 = R(beam(0xff8a1f, 0.06));
const blueOut = R(new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4f9bff }), 90));
const bo = Array.from({ length: 90 }, () => ({ u: rnd(), a: rnd() * Math.PI * 2, s: 0.5 + rnd(), d: rnd() }));
const cloud = R(makeCloud(28));
const cloud2 = R(makeCloud(18)), cloud3 = R(makeCloud(22));
const droplet = R(new THREE.Mesh(new THREE.SphereGeometry(1.6, 64, 48), new THREE.MeshPhysicalMaterial({ color: 0xdff3ff, roughness: 0.05, transparent: true, opacity: 0.35, clearcoat: 1, depthWrite: false })));
const ripC = SPEC.map(() => R(rippleSet(3)));
const glass = R(milkGlass());
const ph = R(phone());
const cone1 = R(lightCone(0xfff6e0, 7, 1.0));
const wall = R(new THREE.Mesh(new THREE.PlaneGeometry(14, 8), new THREE.MeshStandardMaterial({ color: 0x4a4852, roughness: 0.95 })));
const spot = R(glow('#ff9a3c', 2.6, 0)); const sideGlow = R(glow('#6aa8ff', 3.2, 0));
const table = R(new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 6), new THREE.MeshStandardMaterial({ color: 0x5a3b26, roughness: 0.7 }))); table.receiveShadow = true;
const shadowFloor = R(new THREE.Mesh(new THREE.CircleGeometry(14, 64), new THREE.ShadowMaterial({ opacity: 0.45 }))); shadowFloor.rotation.x = -Math.PI / 2;
const gridFloor = R(new THREE.GridHelper(40, 40, 0x3b4aa0, 0x222a66)); gridFloor.position.y = -1.2;
const chainLine = R(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12), new THREE.MeshStandardMaterial({ color: PAL.yel, emissive: PAL.yel, emissiveIntensity: 1 })));
const nodes = [0, 1, 2, 3].map(() => R(new THREE.Mesh(new THREE.SphereGeometry(0.55, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x2b3370, roughness: 0.25, clearcoat: 1 }))));
const qmark = R((() => { const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.font = '900 420px Rubik'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#ffc93c'; x.fillText('?', 256, 280);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: t, transparent: true })); })());
const dust = R(new THREE.Points((() => { const g = new THREE.BufferGeometry(); const N = 80, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { a[i * 3] = (rnd() - 0.5) * 40; a[i * 3 + 1] = (rnd() - 0.3) * 18; a[i * 3 + 2] = -6 - rnd() * 25; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(),
  new THREE.PointsMaterial({ map: softSprite('#ffffff'), size: 1.6, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending })));
const sparks = R(new THREE.Points((() => { const g = new THREE.BufferGeometry(); const N = 600, a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const th = rnd() * Math.PI * 2, el = 0.08 + rnd() * 1.3, r = 20 + rnd() * 30; a[i * 3] = Math.cos(th) * Math.cos(el) * r; a[i * 3 + 1] = Math.sin(el) * r; a[i * 3 + 2] = Math.sin(th) * Math.cos(el) * r; } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; })(),
  new THREE.PointsMaterial({ map: softSprite('#9cc8ff'), size: 1.2, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })));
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
// HOOK: look up at the sky; it turns violet, back to blue, then sunset orange; end on a single sunbeam
{ const c = (s, n = 0) => cue('hook', s, n);
  K('hook', { words: [{ text: 'תסתכלו', at: 0.05 }, { text: 'למעלה', at: 0.3, hl: '#ffc93c' }], y: 250, size: 150, ...DARK }).o = { out: c('לפי') - 0.15 };
  K('hook', { words: [{ text: 'השמיים', at: c('השמיים') }, { text: 'היו', at: c('היו') }, { text: 'אמורים', at: c('אמורים') }, { text: 'להיות', at: c('להיות') }], y: 230, size: 96, weight: 800, ...DARK }).o = { out: c('האוויר') - 0.2 };
  K('hook', { words: [{ text: 'סגולים', at: c('סגולים'), slam: true, color: '#ffffff' }], y: 420, size: 230, shadow: '0 8px 40px rgba(40,10,90,.8), 0 2px 8px rgba(40,10,90,.7)' }).o = { out: c('האוויר') - 0.2, shakeAt: [c('סגולים')] };
  X.vs = chip('האוויר מפזר סגול יותר מכחול', '#9b3bff', '#fff', 56);
  K('hook', { words: [{ text: 'אז', at: c('אז') }, { text: 'למה', at: c('למה') }, { text: 'כחול?', at: c('כחול', 1), slam: true, color: '#ffffff', hl: '#2f7bff' }], y: 260, size: 150, ...DARK }).o = { out: c('ואיך') - 0.15 };
  K('hook', { words: [{ text: 'ולמה', at: c('ואיך') }, { text: 'כתום', at: c('בכתום'), slam: true, color: '#ffb35c' }, { text: 'בשקיעה?', at: c('שקיעה') }], y: 260, size: 130, shadow: '0 8px 40px rgba(60,20,0,.8), 0 2px 8px rgba(60,20,0,.7)' }).o = { out: c('קרן') - 0.3 };
  K('hook', { words: [{ text: 'קרן', at: c('קרן'), slam: true, color: '#fff4c2' }, { text: 'אור', at: c('אור', 2) }, { text: 'אחת', at: c('אחת'), hl: '#ffc93c' }], y: 230, size: 140 }).o = { out: SC.hook.D - 0.35 };
  X.path = ['שמש', 'אוויר', 'עין'].map((s, i) => chip(`${i + 1} · ${s}`, '#f7f4ea', '#0e1130', 56));
}
function sHook(lt, D) { const c = (s, n = 0) => cue('hook', s, n); env('day');
  const vi = E.inOut(prog(lt, c('סגולים') - 0.2, 0.6)) * (1 - E.inOut(prog(lt, c('אז') - 0.1, 0.6)));
  const sn = E.inOut(prog(lt, c('בכתום') - 0.3, 0.8)) * (1 - E.inOut(prog(lt, c('כדי') - 0.1, 0.7)));
  const space = E.inOut(prog(lt, c('קרן') - 0.6, 1.2));
  if (sn > 0) sky('blue', 'sunset', sn, V(0, lerp(0.35, 0.04, sn), -1), lerp(0.4, 1.4, sn), 0xffb070); else sky('blue', 'violet', vi, V(0.3, 0.45, -1), 0.5);
  if (space > 0) { const u = dome.material.uniforms; u.top.value.lerp(SKY.night[0], space); u.mid.value.lerp(SKY.night[1], space); u.bot.value.lerp(SKY.night[2], space); }
  hill.visible = true; hill.material.color.setHex(0x5f9a3e).lerp(C(0x3a2a40), sn * 0.6); stars.visible = space > 0.2; stars.material.opacity = space;
  [cloud2, cloud3].forEach((cl, i) => { cl.visible = space < 0.6; cl.position.set(i ? 14 : -12, 14 + i * 3 - space * 30, -34 - i * 6); cl.scale.setScalar(2.6); cl.rotation.y = lt * 0.02; });
  // camera: tilt up to the sky, drift, then rise toward the sun for the last beat
  const up = E.out(prog(lt, 0, 2.5)); const rise = E.inExpo(prog(lt, D - 2.4, 2.4));
  const p = V(Math.sin(lt * 0.05) * 1.2, lerp(0.4, 1.2, up), 9).lerp(V(0, 6, -20), rise * 0.5);
  const look = V(0, lerp(2, 9, up), -30).lerp(V(0.3 * 60, 0.45 * 60, -60), space * 0.4);
  const d = cam(p, look, 40); hand(0.03, lt);
  sun.group.visible = space > 0; sun.group.position.set(16, 20, -50); sun.group.scale.setScalar(lerp(0.2, 2.2, space));
  place(X.vs, 960, 620); show(X.vs, prog(lt, c('מפזר') - 0.1, 0.4) * (1 - prog(lt, c('אז') - 0.2, 0.3)));
  X.path.forEach((el, i) => { place(el, 960 + (1 - i) * 340, 880); show(el, prog(lt, c('מהשמש') + i * 0.35, 0.45) * (1 - prog(lt, D - 0.45, 0.3)), { y: 60 }); });
  return 40;
}
// LIGHT: white beam into a prism, fans into the rainbow; then two waves side by side
{ const c = (s, n = 0) => cue('light', s, n);
  K('light', { words: [{ text: 'אור', at: 0.05 }, { text: 'לבן', at: 0.25, color: '#ffffff' }, { text: '=', at: c('אבל') }, { text: 'כל', at: c('כל') }, { text: 'הצבעים', at: c('צבעי'), hl: '#ff3b30' }], y: 150, size: 110 }).o = { out: c('כל', 1) - 0.2 };
  X.prL = chip('מנסרה מפרידה צבעים', '#f7f4ea', '#0e1130', 48);
  X.lw = chip('אדום: גל ארוך', '#ff3b30', '#fff', 50); X.sw = chip('סגול: גל קצר', '#9b3bff', '#fff', 50);
  X.half = chip('כמעט חצי מהאורך', '#ffc93c', '#0e1130', 52);
  K('light', { words: [{ text: 'כל', at: c('כל', 1) }, { text: 'צבע', at: c('צבע', 1) }, { text: '=', at: c('גל') }, { text: 'גל', at: c('גל'), hl: '#2f7bff' }], y: 150, size: 110 }).o = { out: SC.light.D - 0.3 };
}
function sLight(lt, D) { const c = (s, n = 0) => cue('light', s, n); env('studio'); dust.visible = true;
  const wv = E.inOut(prog(lt, c('כל', 1) - 0.4, 0.9));
  sun.group.visible = wv < 1; sun.group.position.set(-9, 1.2, -1); sun.group.scale.setScalar(1.2 * (1 - wv));
  prism.visible = wv < 1; prism.position.set(0, 0, 0); prism.rotation.set(0, lerp(-0.3, 0.3, E.inOut(prog(lt, 0, D))), Math.PI); prism.scale.setScalar(1 - wv);
  const inP = E.outExpo(prog(lt, 0, 1.2)); inBeam.visible = wv < 1; setBeam(inBeam, V(-8, 1.2, -1), V(-8, 1.2, -1).lerp(V(-0.4, 0.15, 0), inP), 1 - wv);
  const fanP = E.outExpo(prog(lt, c('מנסרה'), 1.4));
  fan.forEach((b, i) => { b.visible = fanP > 0 && wv < 1; const a = (i - 3) * 0.075 - 0.25; setBeam(b, V(0.35, 0, 0), V(0.35 + Math.cos(a) * 9 * fanP, Math.sin(a) * 9 * fanP, 0), 1 - wv); });
  // waves replace the fan: red long wavelength on top, violet short below
  const ph = lt * 3; const rv = E.inOut(prog(lt, c('כל', 1) - 0.2, 1.4)), vv = E.inOut(prog(lt, c('כל', 1) + 0.3, 1.4));
  waves.red.visible = wv > 0; waves.red.userData.set({ x0: -6, x1: 6, amp: 0.55, wl: 3.2, phase: ph, y: 0.9, reveal: rv, scale: wv });
  waves.violet.visible = wv > 0; waves.violet.userData.set({ x0: -6, x1: 6, amp: 0.55, wl: 1.6, phase: ph * 2, y: -1.9, reveal: vv, scale: wv });
  const d = cam(V(lerp(1.5, 0, wv), lerp(1.5, 0, wv), lerp(14, 13, wv)), V(lerp(-1, 0, wv), 0, 0)); hand(0.03, lt);
  place(X.prL, 960, 830); show(X.prL, prog(lt, c('מנסרה'), 0.4) * (1 - prog(lt, c('כל', 1) - 0.4, 0.3)));
  at3(X.lw, V(4.6, 1.95, 0), prog(lt, c('לאדום'), 0.4) * (1 - prog(lt, D - 0.3, 0.3))); at3(X.sw, V(4.6, -0.85, 0), prog(lt, c('ולסגול'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  place(X.half, 960, 1000); show(X.half, prog(lt, c('חצי'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// JOURNEY: the beam crosses space for eight minutes, enters the air, and meets the molecules
{ const c = (s, n = 0) => cue('journey', s, n);
  X.min = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 6px 24px rgba(0,0,0,.6)', '<div class="n" style="font:900 170px Rubik;direction:ltr">0:00</div><div style="font:800 46px Rubik;opacity:.85">דקות בחלל</div>');
  K('journey', { words: [{ text: 'חנקן', at: c('חנקן'), color: '#8fb0ff' }, { text: 'וחמצן', at: c('וחמצן'), color: '#ff8a8e' }], y: 150, size: 120 }).o = { out: c('והגל') - 0.1 };
  X.thousand = chip('גל האור ארוך מהן פי אלף ויותר', '#ffc93c', '#0e1130', 52);
  X.n2 = chip('חנקן', '#5b8cff', '#fff', 44); X.o2 = chip('חמצן', '#ff5a5f', '#fff', 44);
}
function sJourney(lt, D) { const c = (s, n = 0) => cue('journey', s, n); env('space'); stars.visible = true; stars.material.opacity = 1;
  const enter = E.inOut(prog(lt, c('לאוויר') - 0.8, 1.4)); const inside = prog(lt, c('לאוויר') + 0.5, 0.01);
  sun.group.visible = !inside; sun.group.position.set(-12, 0, -4); sun.group.scale.setScalar(1.6);
  planet.group.visible = !inside; planet.group.position.set(9, 0, -4); planet.group.rotation.y = lt * 0.08;
  const tr = E.inOut(prog(lt, 0.2, c('לאוויר') - 0.4)); photon.visible = photonCore.visible = !inside;
  const pp = V(-10.5, 0, -4).lerp(V(5.7, 0.3, -4), tr); photon.position.copy(pp); photonCore.position.copy(pp);
  air.group.visible = inside > 0; air.set(lt, { spread: 1, scale: 1.2 });
  const wl = E.inOut(prog(lt, c('והגל') - 0.2, 1.0)); waves.white.visible = wl > 0; waves.white.userData.set({ x0: -7, x1: 7, amp: 1.6, wl: 7, phase: lt * 2, y: 0, z: 1.5, reveal: wl, scale: 1.6 });
  let p, look;
  if (!inside) { p = V(lerp(-6, 2, tr), lerp(1.5, 0.6, tr), lerp(16, 12, tr)).lerp(V(5.9, 0.35, -0.2), enter); look = pp.clone().lerp(V(9, 0, -4), enter); }
  else { const a = prog(lt, c('לאוויר') + 0.5, D); p = V(Math.sin(a * 1.2) * 1.5, 0.5, lerp(8, 6, a)); look = V(0, 0, 0); }
  const d = cam(p, look); hand(0.025, lt);
  const mins = 8 * E.inOut(prog(lt, 0.2, c('לאוויר') - 0.4)); X.min.querySelector('.n').textContent = `${Math.floor(mins)}:${String(Math.floor((mins % 1) * 60)).padStart(2, '0')}`;
  place(X.min, 960, 820); show(X.min, prog(lt, 0.0, 0.4) * (1 - prog(lt, c('לאוויר'), 0.3)), { s: 1 });
  if (inside) { const it = air.items[0]; at3(X.n2, V(-2.2, 1.6, 2.5), prog(lt, c('חנקן'), 0.4) * (1 - prog(lt, c('והגל') - 0.2, 0.3)));
    at3(X.o2, V(2.4, -1.2, 2.5), prog(lt, c('וחמצן'), 0.4) * (1 - prog(lt, c('והגל') - 0.2, 0.3))); }
  place(X.thousand, 960, 930); show(X.thousand, prog(lt, c('אלף') - 0.3, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return Math.min(d, 8);
}
// SCATTER: a wave hits a molecule, it shakes and re-sends light in all directions; violet vs red; the chart
{ const c = (s, n = 0) => cue('scatter', s, n);
  K('scatter', { words: [{ text: 'פיזור', at: c('פיזור'), slam: true, color: '#9cc8ff' }], y: 170, size: 170 }).o = { out: c('והנה') - 0.1 };
  K('scatter', { words: [{ text: 'גלים', at: c('גלים') }, { text: 'קצרים', at: c('קצרים'), hl: '#9b3bff' }, { text: 'מתפזרים', at: c('מתפזרים') }, { text: 'יותר', at: c('יותר'), color: '#ffc93c' }], y: 150, size: 100 }).o = { out: c('אור') - 0.15 };
  X.x10 = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 6px 24px rgba(0,0,0,.6)', '<div style="font:900 180px Rubik;color:#c9a0ff;direction:ltr">×10</div><div style="font:800 48px Rubik">סגול לעומת אדום</div>');
  X.bl = chip('הכחול לא רחוק', '#2f7bff', '#fff', 48);
  X.ax = chip('כמה כל צבע מתפזר', '#f7f4ea', '#0e1130', 44);
}
function sScatter(lt, D) { const c = (s, n = 0) => cue('scatter', s, n); env('studio'); dust.visible = true;
  const split = E.inOut(prog(lt, c('והנה') - 0.2, 1.0)); const chart = E.inOut(prog(lt, c('סגול') - 0.4, 1.0));
  const hit = c('פוגע'); const shake = prog(lt, hit, 0.2);
  molA.visible = chart < 1; molA.position.set(1.2, lerp(0, 1.5, split), 0); molA.rotation.set(0, lt * 0.5, Math.sin(lt * 40) * 0.12 * shake);
  molA.scale.setScalar(lerp(1.5, 0.85, split) * (1 - chart));
  molB.visible = split > 0 && chart < 1; molB.position.set(1.2, -1.5, 0); molB.rotation.set(0, lt * 0.5 + 1, Math.sin(lt * 20) * 0.05 * split); molB.scale.setScalar(0.85 * split * (1 - chart));
  // single white wave first, then violet on top and red below
  const inW = E.out(prog(lt, 0, hit)); waves.white.visible = split < 1 && chart < 1; waves.white.userData.set({ x0: -9, x1: lerp(-9, 0.6, inW), amp: 0.45, wl: 2.2, phase: lt * 4, y: 0, reveal: 1, scale: 1 - split });
  waves2.violet.visible = split > 0 && chart < 1; waves2.violet.userData.set({ x0: -9, x1: 0.6, amp: 0.35, wl: 1.0, phase: lt * 6, y: 1.5, reveal: split, scale: 1 - chart });
  waves2.red.visible = split > 0 && chart < 1; waves2.red.userData.set({ x0: -9, x1: 0.6, amp: 0.35, wl: 2.2, phase: lt * 3, y: -1.5, reveal: split, scale: 1 - chart });
  ripA.visible = shake > 0 && chart < 1; ripA.position.copy(molA.position); ripA.userData.set(lt, { color: split > 0.5 ? 0x9b3bff : 0xbcd6ff, rate: 1.1, maxR: 4, strength: shake * (1 - chart) * lerp(0.8, 1.3, split) });
  ripB.visible = split > 0 && chart < 1; ripB.position.copy(molB.position); ripB.userData.set(lt, { color: 0xff3b30, rate: 0.6, maxR: 4, strength: split * 0.18 * (1 - chart) });
  bars.forEach((b, i) => { const s = SPEC[6 - i]; const h = rayleigh(s.nm) * 4.2; const p = E.outExpo(prog(lt, c('סגול') + i * 0.08, 0.9)); b.visible = chart > 0; b.scale.set(1, Math.max(0.001, h * p), 1); b.position.set((i - 3) * 1.15, -2 + h * p / 2, 0); });
  const d = cam(V(lerp(0, 0.5, chart), lerp(0.6, 1.2, chart), lerp(11, 11.5, chart)), V(lerp(-1, 0, split), lerp(0, 0.2, chart), 0)); hand(0.03, lt);
  place(X.x10, 1450, 330); show(X.x10, prog(lt, c('עשרה'), 0.45) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 });
  at3(X.bl, V(-2.3, 2.6, 0), prog(lt, c('והכחול'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  place(X.ax, 960, 990); show(X.ax, chart * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// BLUE: back on the ground; the whole sky fills with little blue sparks of scattered light
{ const c = (s, n = 0) => cue('blue', s, n);
  K('blue', { words: [{ text: 'לאן', at: 0.05 }, { text: 'שלא', at: 0.25 }, { text: 'תסתכלו', at: 0.45, hl: '#ffc93c' }], y: 200, size: 120, ...DARK }).o = { out: c('מגיע') + 0.3 };
  K('blue', { words: [{ text: 'מנורה', at: c('מנורה') }, { text: 'ענקית', at: c('ענקית'), slam: true, color: '#ffffff', hl: '#2f7bff' }], y: 200, size: 140, ...DARK }).o = { out: SC.blue.D - 0.3 };
  X.each = chip('כל נקודה: אור שהתפזר ממולקולות', '#f7f4ea', '#0e1130', 48);
}
function sBlue(lt, D) { const c = (s, n = 0) => cue('blue', s, n); env('day');
  const glowUp = E.inOut(prog(lt, c('אור') - 0.3, 2.0)); sky('pale', 'blue', glowUp, V(0.5, 0.6, -1), 0.5);
  hill.visible = true; hill.material.color.setHex(0x5f9a3e);
  sparks.visible = true; sparks.material.opacity = glowUp * 0.9 * (0.75 + 0.25 * Math.sin(lt * 3)); sparks.rotation.y = lt * 0.02;
  [cloud2, cloud3].forEach((cl, i) => { cl.visible = true; cl.position.set(i ? 16 : -14, 15 + i * 2, -36 - i * 4); cl.scale.setScalar(2.6); });
  const a = E.inOut(prog(lt, 0, D)); const d = cam(V(0, 0.5, 8), V(Math.sin(a * 1.6 - 0.8) * 30, lerp(6, 14, a), -30), 45); hand(0.02, lt);
  place(X.each, 960, 880); show(X.each, prog(lt, c('שהתפזר'), 0.4) * (1 - prog(lt, c('זה') - 0.1, 0.3)));
  return 40;
}
// WHY NOT: the question, then two reason chips
{ const c = (s, n = 0) => cue('whynot', s, n);
  K('whynot', { words: [{ text: 'אבל', at: 0.05 }, { text: 'רגע.', at: 0.3, color: '#ffc93c' }], y: 230, size: 150 }).o = { out: c('אם') - 0.15 };
  K('whynot', { words: [{ text: 'למה', at: c('למה') }, { text: 'לא', at: c('לא') }, { text: 'סגולים?', at: c('סגולים'), slam: true, color: '#e3d4ff' }], y: 220, size: 150 }).o = { out: SC.whynot.D - 0.3 };
  X.r = ['סיבה 1', 'סיבה 2'].map(t => chip(t, '#f7f4ea', '#0e1130', 60));
}
function sWhynot(lt, D) { const c = (s, n = 0) => cue('whynot', s, n); env('violet'); dust.visible = true;
  qmark.visible = true; const q = E.back(prog(lt, 0, 0.8)); qmark.position.set(0, -0.3, 0); qmark.scale.setScalar(Math.max(0.001, q * 1.3)); qmark.rotation.set(0, Math.sin(lt * 1.5) * 0.35, Math.sin(lt) * 0.06);
  const d = cam(V(0, 0.2, lerp(9, 8, E.inOut(prog(lt, 0, D)))), V(0, -0.3, 0)); hand(0.03, lt);
  X.r.forEach((el, i) => { place(el, 960 + (i ? -300 : 300), 900); show(el, prog(lt, c('שתי') + i * 0.3, 0.45), { y: 60 }); });
  return d;
}
// SUN: the sun's spectrum as 3D bars; little violet, more blue
{ const c = (s, n = 0) => cue('sun', s, n);
  K('sun', { words: [{ text: 'סיבה', at: 0.05 }, { text: '1:', at: 0.25 }, { text: 'השמש', at: 0.5, hl: '#ffc93c' }], y: 140, size: 110, ...DARK }).o = { out: SC.sun.D - 0.3 };
  X.lessV = chip('פחות סגול', '#9b3bff', '#fff', 52); X.moreB = chip('יותר כחול', '#2f7bff', '#fff', 52);
  X.cap = chip('כמה אור מגיע מהשמש בכל צבע', '#0e1130', '#fff', 42);
}
function sSun(lt, D) { const c = (s, n = 0) => cue('sun', s, n); env('lab'); shadowFloor.visible = true; shadowFloor.position.y = -2;
  sun.group.visible = true; sun.group.position.set(-5.4, 2.4, -3); sun.group.scale.setScalar(0.8);
  const SOL = [[380, 0.70], [400, 1.05], [420, 1.20], [440, 1.40], [460, 1.58], [480, 1.58], [500, 1.55], [520, 1.50], [540, 1.53], [560, 1.50], [580, 1.50], [600, 1.48], [620, 1.45], [640, 1.40], [660, 1.38], [680, 1.35], [700, 1.30]];
  const sol = (nm) => { for (let k = 1; k < SOL.length; k++) if (nm <= SOL[k][0]) { const [a, va] = SOL[k - 1], [b, vb] = SOL[k]; return lerp(va, vb, (nm - a) / (b - a)); } return 1.3; };
  specBars.forEach((b, i) => { const h = sol(b.userData.nm) / 1.58 * 3.3; const p = E.outExpo(prog(lt, 0.02 + i * 0.03, 0.7)); b.visible = true; b.scale.set(1, Math.max(0.001, h * p), 1); b.position.set((8 - i) * 0.5, -2 + h * p / 2, 0); b.castShadow = true; });
  const d = cam(V(lerp(-1.5, 0.5, E.inOut(prog(lt, 0, D))), 1.0, 10.5), V(0, -0.2, 0)); hand(0.02, lt);
  const hv = prog(lt, c('פחות') - 0.1, 0.4), hb = prog(lt, c('כחול') - 0.1, 0.4);
  at3(X.lessV, V(3.9, 0.2, 0.5), hv); at3(X.moreB, V(1.8, 1.0, 0.8), hb);
  place(X.cap, 960, 1000); show(X.cap, prog(lt, 0.6, 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// EYE: three cone cells; beads of colour light them; violet barely does; the brain mixes them into light blue
{ const c = (s, n = 0) => cue('eye', s, n);
  K('eye', { words: [{ text: 'סיבה', at: 0.05 }, { text: '2:', at: 0.25 }, { text: 'העיניים', at: 0.5, hl: '#ffc93c' }], y: 140, size: 110, ...DARK }).o = { out: c('לסגול') - 0.2 };
  X.cl = ['אדום', 'ירוק', 'כחול'].map((t, i) => chip(t, ['#ff4d4d', '#3fd66a', '#3f7bff'][i], '#fff', 44));
  X.vio = chip('לסגול אין תא משלו', '#9b3bff', '#fff', 52);
  K('eye', { words: [{ text: 'כחול', at: c('כחול', 1) }, { text: 'בהיר', at: c('בהיר'), hl: '#8cc4ff' }], y: 150, size: 140, ...DARK }).o = { out: SC.eye.D - 0.3 };
  X.brain = chip('המוח מחבר', '#0e1130', '#fff', 48);
}
function sEye(lt, D) { const c = (s, n = 0) => cue('eye', s, n); env('skin'); shadowFloor.visible = true; shadowFloor.position.y = -1.3;
  const mix = E.inOut(prog(lt, c('המוח') - 0.2, 1.0));
  const arr = [c('לאדום'), c('לירוק'), c('לכחול'), c('לסגול')];
  cones.forEach((cn, i) => { cn.visible = mix < 1; cn.position.set((1 - i) * (2.2 + mix * 4), -0.2 - mix * 1.5, -mix * 2); cn.scale.setScalar(Math.max(0.001, 1 - mix)); cn.rotation.y = Math.sin(lt * 0.6 + i) * 0.2;
    let lit = prog(lt, arr[i] + 0.35, 0.2) * (1 - prog(lt, arr[i] + 1.2, 0.6)); if (i === 2) lit = Math.max(lit, 0.25 * prog(lt, arr[3] + 0.35, 0.2));
    if (mix > 0) lit = Math.max(lit, (1 - mix) * 0.8 * prog(lt, c('כשכל'), 0.4));
    cn.userData.tip.material.emissiveIntensity = 0.15 + lit * 2.2; cn.userData.glow.material.opacity = lit * 0.9; });
  beads.forEach((b, i) => { const tgt = i < 3 ? i : 2; const t0 = arr[i]; const p = E.inOut(prog(lt, t0 - 0.3, 0.7)); b.visible = p > 0 && p < 1 && mix < 1;
    b.position.copy(V((1 - tgt) * 2.2 + (i === 3 ? 0.9 : 0), 5.5, 1.5).lerp(V((1 - tgt) * 2.2, 1.7, 0), p)); });
  swatch.visible = mix > 0; swatch.position.set(0, 0.2, 0); swatch.scale.setScalar(Math.max(0.001, E.back(mix) * 1.5)); swatch.rotation.y = lt * 0.3;
  const d = cam(V(0, 1.2, lerp(10, 8.5, E.inOut(prog(lt, 0, D)))), V(0, 0.4, 0)); hand(0.02, lt);
  X.cl.forEach((el, i) => at3(el, V((1 - i) * 2.2, -1.9, 0.5), prog(lt, arr[i], 0.4) * (1 - mix)));
  place(X.vio, 960, 880); show(X.vio, prog(lt, c('לסגול'), 0.4) * (1 - prog(lt, c('כשכל') - 0.2, 0.3)));
  place(X.brain, 960, 900); show(X.brain, prog(lt, c('המוח'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return d;
}
// GUESS: mid-video question with a countdown over a dim sunset
{ const c = (s, n = 0) => cue('guess', s, n);
  X.guess = div('left:0;top:0;width:1200px;padding:46px 60px;border-radius:40px;background:#f7f4ea;color:#0e1130;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.5)',
    '<div style="font:800 44px Rubik;opacity:.6">שאלה בשבילכם</div><div style="font:900 74px Rubik;margin-top:14px;line-height:1.2">מה קורה לאור שממשיך ישר דרך הרבה אוויר?</div><div class="cd" style="font:900 120px Rubik;color:#ff6b6b;margin-top:10px;direction:ltr;min-height:130px"></div>');
}
function sGuess(lt, D) { const c = (s, n = 0) => cue('guess', s, n); env('dusk');
  sky('sunset', 'sunset', 0, V(0, 0.05, -1), 1.2, 0xffa050); sea.visible = true;
  const g = prog(lt, 0.1, 0.5) * (1 - prog(lt, D - 0.35, 0.3)); place(X.guess, 960, 520); show(X.guess, g, { s: 1 });
  const cdT = c('נסו'); const k = Math.max(0, 3 - Math.floor((lt - cdT) / ((D - 0.4 - cdT) / 3))); X.guess.querySelector('.cd').textContent = lt > cdT && k > 0 ? String(k) : '';
  renderer.toneMappingExposure = ENV.dusk.exp * (1 - g * 0.45);
  const d = cam(V(0, 0.4, 10), V(0, 1.5, -40), 45); hand(0.02, lt);
  return 40;
}
// SUNSET: planet diagram (short noon path vs long sunset path), then a real horizon
{ const c = (s, n = 0) => cue('sunset', s, n);
  K('sunset', { words: [{ text: 'זו', at: 0.05 }, { text: 'בדיוק', at: 0.25 }, { text: 'השקיעה', at: 0.5, hl: '#ff8a1f' }], y: 140, size: 120 }).o = { out: c('כשהשמש') + 0.2 };
  X.noon = chip('צהריים: דרך קצרה', '#f7f4ea', '#0e1130', 46); X.set = chip('שקיעה: דרך ארוכה', '#ff8a1f', '#fff', 46);
  X.bo = chip('הכחול מתפזר הצידה', '#2f7bff', '#fff', 46);
  K('sunset', { words: [{ text: 'צהוב', at: c('הצהוב'), color: '#ffe14a' }, { text: 'כתום', at: c('הכתום'), color: '#ff9a3a' }, { text: 'אדום', at: c('והאדום'), color: '#ff4a3a' }], y: 170, size: 130, shadow: '0 8px 40px rgba(30,10,40,.85), 0 2px 8px rgba(30,10,40,.8)' }).o = { out: c('ואחרי') - 0.1 };
  X.volc = chip('חלקיקים מהר געש: שקיעות חזקות יותר', '#0e1130', '#fff', 46);
}
function sSunset(lt, D) { const c = (s, n = 0) => cue('sunset', s, n);
  const real = prog(lt, c('הצהוב') - 0.35, 0.01) > 0;
  if (!real) { env('space'); stars.visible = true; stars.material.opacity = 0.6;
    planet.group.visible = true; planet.group.position.set(0, -3.2, 0); planet.group.rotation.set(0, 0.4, 0); planet.atm.material.uniforms.k.value = 1.6;
    const top = V(0, -3.2 + 3.05, 0); observer.visible = true; observer.position.copy(top).add(V(0, 0.15, 0));
    const np = E.outExpo(prog(lt, c('נמוכה') - 0.6, 0.8)); rayNoon.visible = np > 0; setBeam(rayNoon, V(0, 5, 0), V(0, 5, 0).lerp(top, np), 1);
    const sp = E.inOut(prog(lt, c('הרבה') - 0.2, 1.4)); raySet.visible = raySet2.visible = sp > 0;
    const A = V(-9, top.y + 0.02, 0), mid = A.clone().lerp(top, sp); setBeam(raySet, A, A.clone().lerp(top, Math.min(sp, 0.55) / 0.55 * 0.55 + 0.0001), 1); setBeam(raySet2, A.clone().lerp(top, 0.55), sp > 0.55 ? mid : A.clone().lerp(top, 0.5501), 1.4);
    raySet.visible = sp > 0; raySet2.visible = sp > 0.55;
    const bl = prog(lt, c('הכחול') - 0.5, 0.3); blueOut.visible = bl > 0; const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    bo.forEach((b, i) => { const u = b.u * 0.55; const base = A.clone().lerp(top, u); const tt = ((lt * 0.6 * b.s + b.d) % 1) * bl; const dir = V(0, Math.cos(b.a), Math.sin(b.a)).multiplyScalar(tt * 2.5);
      m.compose(base.add(dir), q, V(1, 1, 1).multiplyScalar(bl * (1 - tt))); blueOut.setMatrixAt(i, m); }); blueOut.instanceMatrix.needsUpdate = true;
    sun.group.visible = true; sun.group.position.set(-11, top.y, 0); sun.group.scale.setScalar(0.9);
    const d = cam(V(lerp(0, -1, sp), 1.6, 12.5), V(lerp(0, -2.5, sp), 0.4, 0)); hand(0.02, lt);
    at3(X.noon, V(0.2, 3.4, 0), np * (1 - prog(lt, c('הצהוב') - 0.5, 0.2)), 0, {}); at3(X.set, V(-5, 0.6, 0), prog(lt, c('הרבה') + 0.4, 0.4));
    at3(X.bo, V(-5, -0.9, 0), bl);
    return d; }
  env('dusk'); const lt2 = lt - c('הצהוב'); const sink = E.inOut(prog(lt, c('הצהוב') - 0.35, D));
  sky('sunset', 'sunset', 0, V(0, lerp(0.08, 0.0, sink), -1), 1.5, 0xffa050); sea.visible = true;
  sun.group.visible = true; sun.group.position.set(0, lerp(3.2, -0.6, sink), -60); sun.group.scale.setScalar(3.2); sun.core.material.color.setHex(0xffb05a);
  refl.visible = true; refl.position.set(0, -1.15, -30); refl.scale.set(18, 2.2, 1); refl.material.opacity = 0.75 * (1 - sink * 0.5);
  [cloud2, cloud3].forEach((cl, i) => { cl.visible = true; cl.position.set(i ? 18 : -16, 7 + i * 2, -50); cl.scale.setScalar(3.0); });
  const d = cam(V(0, 0.6, 12 - sink * 1.5), V(0, lerp(2.2, 1.2, sink), -40), 42); hand(0.02, lt);
  place(X.volc, 960, 900); show(X.volc, prog(lt, c('ואחרי'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return 40;
}
// CLOUDS: a white cloud, then one big droplet scattering every colour equally
{ const c = (s, n = 0) => cue('clouds', s, n);
  K('clouds', { words: [{ text: 'ולמה', at: 0.05 }, { text: 'עננים', at: 0.3, hl: '#ffffff' }, { text: 'לבנים?', at: 0.55 }], y: 150, size: 120, ...DARK }).o = { out: c('טיפות') + 0.2 };
  X.big = chip('טיפה גדולה בהרבה מגל האור', '#f7f4ea', '#0e1130', 46);
  K('clouds', { words: [{ text: 'כל', at: c('וכל') }, { text: 'הצבעים', at: c('הצבעים', 1) }, { text: '=', at: c('זה') }, { text: 'לבן', at: c('לבן'), slam: true, color: '#ffffff' }], y: 160, size: 130 }).o = { out: SC.clouds.D - 0.3 };
}
function sClouds(lt, D) { const c = (s, n = 0) => cue('clouds', s, n);
  const zoom = E.inOut(prog(lt, c('טיפות') - 0.3, 1.4));
  if (zoom < 0.5) { env('day'); sky('blue', 'blue', 0, V(0.6, 0.6, -1), 0.5); key.position.set(6, 4, 3); } else { env('studio'); dust.visible = true; }
  cloud.visible = zoom < 0.5; cloud.position.set(0, 0.2, 0); cloud.scale.setScalar(1.15); cloud.rotation.y = lt * 0.1;
  droplet.visible = zoom > 0; droplet.position.set(0, 0, 0); droplet.scale.setScalar(Math.max(0.001, zoom));
  const rip = prog(lt, c('מפזרות') - 0.2, 0.6);
  ripC.forEach((r, i) => { r.visible = rip > 0; r.position.set(0, 0, 0); r.userData.set(lt + i * 0.13, { color: SPEC[i].c, rate: 0.9, maxR: 5, strength: rip * 0.7 }); });
  const inW = E.out(prog(lt, c('מהגלים') - 0.3, 1.0)); waves.white.visible = zoom > 0.5; waves.white.userData.set({ x0: -9, x1: lerp(-9, -1.6, inW), amp: 0.12, wl: 0.4, phase: lt * 8, y: 0, reveal: 1, scale: 0.6 });
  const d = cam(V(lerp(0, 0.8, zoom), lerp(0.5, 0.3, zoom), lerp(16, 9, zoom)), V(0, 0.3, 0)); hand(0.02, lt);
  place(X.big, 960, 900); show(X.big, prog(lt, c('גדולות'), 0.4) * (1 - prog(lt, c('וכל') - 0.2, 0.3)));
  return d;
}
// SPACE: black sky on the Moon, a blue sunset on Mars
{ const c = (s, n = 0) => cue('space', s, n);
  K('space', { words: [{ text: 'בלי', at: 0.05 }, { text: 'אוויר?', at: 0.3, hl: '#ffc93c' }], y: 160, size: 140 }).o = { out: c('על') - 0.1 };
  X.moon = chip('על הירח: שמיים שחורים בצהריים', '#f7f4ea', '#0e1130', 50);
  X.cur = chip('קיוריוסיטי · 2015', '#0e1130', '#fff', 46);
  K('space', { words: [{ text: 'שקיעה', at: c('שקיעה') }, { text: 'כחולה', at: c('כחולה'), slam: true, color: '#9ec5ff' }], y: 170, size: 150 }).o = { out: SC.space.D - 0.3 };
}
function sSpace(lt, D) { const c = (s, n = 0) => cue('space', s, n);
  const mars = prog(lt, c('ובמאדים') - 0.2, 0.01) > 0;
  if (!mars) { env('moon'); sky('night', 'night', 0, V(0.5, 0.5, -1), 0); stars.visible = true; stars.material.opacity = 1; moonG.visible = true;
    sun.group.visible = true; sun.group.position.set(14, 12, -40); sun.group.scale.setScalar(2); sun.core.material.color.setHex(0xffffff);
    planet.group.visible = true; planet.group.position.set(-18, 9, -50); planet.group.scale.setScalar(0.9); planet.atm.material.uniforms.k.value = 1;
    const a = E.inOut(prog(lt, 0, c('ובמאדים'))); const d = cam(V(lerp(-2, 2, a), 0.8, 10), V(0, 3, -30), 45); hand(0.015, lt);
    place(X.moon, 960, 900); show(X.moon, prog(lt, c('הירח'), 0.4) * (1 - prog(lt, c('ובמאדים') - 0.4, 0.3)));
    return 40; }
  env('mars'); const lt2 = lt - c('ובמאדים'); const sink = E.inOut(prog(lt2, 0, D - c('ובמאדים')));
  const blueT = prog(lt, c('כחולה') - 0.4, 1.2);
  sky('mars', 'marsDusk', clamp(sink * 1.4), V(0, lerp(0.12, 0.02, sink), -1), lerp(0.5, 1.5, blueT), 0x3f86ff);
  renderer.toneMappingExposure = lerp(0.9, 0.8, sink); marsG.material.color.setHex(0xb5643a).lerp(C(0x4a2a1c), sink * 0.8);
  marsG.visible = true; sun.group.visible = true; sun.group.position.set(0, lerp(4, 1.2, sink), -60); sun.group.scale.setScalar(1.4); sun.core.material.color.setHex(0xe8f2ff);
  sun.halo.material.color.setHex(0x4f8fff); sun.halo.material.opacity = lerp(0.5, 1, blueT); sun.halo2.material.color.setHex(0xcfe2ff);
  const d = cam(V(0, 0.5, 11), V(0, 1.6, -40), 42); hand(0.015, lt);
  place(X.cur, 960, 900); show(X.cur, prog(lt, c('קיוריוסיטי'), 0.4) * (1 - prog(lt, D - 0.3, 0.3)));
  return 40;
}
// TIPS: try it at home with a glass, a few drops of milk and a phone light
{ const c = (s, n = 0) => cue('tips', s, n);
  K('tips', { words: [{ text: 'נסו', at: 0.05 }, { text: 'בבית', at: 0.3, hl: '#ffc93c' }], y: 150, size: 130 }).o = { out: c('בחדר') - 0.1 };
  X.steps = ['כוס מים', 'כמה טיפות חלב', 'פנס מהצד'].map((t, i) => chip(`${i + 1} · ${t}`, '#f7f4ea', '#0e1130', 48));
  X.bluish = chip('מהצד: כחלחל', '#4f8fff', '#fff', 50); X.orange = chip('על הקיר: כתום', '#ff8a1f', '#fff', 50);
  X.tyn = div('left:0;top:0;text-align:center;color:#fff;text-shadow:0 6px 24px rgba(0,0,0,.6)', '<div style="font:900 120px Rubik;color:#ffc93c;direction:ltr">1859</div><div style="font:800 50px Rubik">ג׳ון טינדל</div>');
}
function sTips(lt, D) { const c = (s, n = 0) => cue('tips', s, n); env('room');
  table.visible = true; table.position.set(0, -1.35, 0); wall.visible = true; wall.position.set(0, 1.8, -3.2);
  glass.visible = true; glass.position.set(0, 0, 0);
  const milk = prog(lt, c('טיפות') - 0.2, 1.2); glass.userData.water.material.color.setHex(0xcfe6ff).lerp(C(0xf2f2ee), milk * 0.7); glass.userData.water.material.opacity = 0.55 + milk * 0.3;
  const sideOn = prog(lt, c('האירו') - 0.1, 0.5); const through = E.inOut(prog(lt, c('ועכשיו') - 0.2, 1.2));
  const PA = V(2.6, 0.1, 0.2), PB = V(-1.7, 0.35, 1.6), G = V(0, 0.1, 0), SPOT = V(3.25, -0.35, -3.05);
  ph.visible = sideOn > 0; ph.position.copy(PA.clone().lerp(PB, through)); ph.rotation.set(0, lerp(-Math.PI / 2, Math.atan2(1.7, -1.6), through), 0);
  cone1.visible = false; photon.visible = false;
  const blu = sideOn * (1 - through * 0.6); sideGlow.visible = true; sideGlow.position.set(0.2, -0.1, 0.5); sideGlow.material.opacity = blu * 0.6;
  glass.userData.water.material.emissive.setHex(0x3d7bff); glass.userData.water.material.emissiveIntensity = blu * 1.0;
  raySet.visible = sideOn > 0 && through < 0.3; setBeam(raySet, V(2.4, 0.15, 0.2), V(0.9, 0.0, 0.1), 2.2); raySet.material.opacity = 0.35 * sideOn;
  const bt = E.out(prog(lt, c('דרך') - 0.2, 0.8));
  rayNoon.visible = through > 0.7; setBeam(rayNoon, PB.clone().lerp(G, 0.08), PB.clone().lerp(G, bt), 2); rayNoon.material.opacity = 0.4;
  const ot = E.out(prog(lt, c('דרך') + 0.5, 0.8));
  raySet2.visible = through > 0.7 && ot > 0; setBeam(raySet2, V(0.55, 0.05, -0.35), V(0.55, 0.05, -0.35).lerp(SPOT, ot), 2.6); raySet2.material.opacity = 0.5;
  const sp = Math.max(ot, prog(lt, c('הכתם') - 0.2, 0.6)); spot.visible = true; spot.position.copy(SPOT); spot.scale.setScalar(3.2); spot.material.opacity = sp * through;
  key.intensity = 0.35; sideGlow.scale.setScalar(3.6);
  const d = cam(V(lerp(-2.5, -1.2, through), lerp(1.4, 1.9, through), lerp(7, 8.6, through)), V(lerp(0, 1.5, through), lerp(0, 0.1, through), lerp(0, -1.2, through))); hand(0.02, lt);
  X.steps.forEach((el, i) => { place(el, 960 + (1 - i) * 420, 960); show(el, prog(lt, [c('מלאו'), c('חלב'), c('פנס')][i], 0.4) * (1 - prog(lt, c('ועכשיו') - 0.3, 0.3)), { y: 50 }); });
  at3(X.bluish, V(0, 1.6, 0), prog(lt, c('כחלחלים') - 0.2, 0.4) * (1 - prog(lt, c('ועכשיו'), 0.3)));
  at3(X.orange, V(3.25, 0.9, -3.05), sp * through * (1 - prog(lt, c('ניסוי') - 0.2, 0.3)));
  place(X.tyn, 1500, 320); show(X.tyn, prog(lt, c('טינדל') - 0.2, 0.5) * (1 - prog(lt, D - 0.3, 0.3)), { s: 1 });
  return d;
}
// RECAP: four-step chain
{ const c = (s, n = 0) => cue('recap', s, n);
  X.rL = ['אור = כל הצבעים', 'האוויר מפזר גלים קצרים', 'פחות סגול, העין פחות רגישה', 'בשקיעה הכחול מתפזר בדרך'].map((t, i) => div('left:0;top:0;text-align:center;color:#f7f4ea;text-shadow:0 6px 20px rgba(0,0,0,.6);width:420px',
    `<div style="font:900 90px Rubik;color:#ffc93c">${i + 1}</div><div style="font:800 44px Rubik;line-height:1.15">${t}</div>`));
  K('recap', { words: [{ text: 'בקיצור', at: 0.05, slam: true, color: '#ffc93c' }], y: 180, size: 150 }).o = { out: c('אור') - 0.15 };
}
function sRecap(lt, D) { const c = (s, n = 0) => cue('recap', s, n); env('brand'); gridFloor.visible = true;
  const ts = [c('אור'), c('מולקולות'), c('יש'), c('ובשקיעה')];
  const cols = [0xf7f4ea, 0x5b8cff, 0x9b3bff, 0xff8a1f];
  nodes.forEach((n, i) => { n.visible = true; const p = 0.45 + 0.55 * E.outExpo(prog(lt, ts[i] - 0.2, 0.6)); n.scale.setScalar(Math.max(0.001, p * E.outExpo(prog(lt, 0.05 + i * 0.08, 0.5)))); n.position.set((1.5 - i) * 3.2, 0.3, 0);
    n.material.color.setHex(prog(lt, ts[i], 0.2) > 0 ? cols[i] : 0x2b3370); });
  const grow = E.inOut(prog(lt, ts[0], ts[3] - ts[0] + 0.3)); chainLine.visible = grow > 0; chainLine.scale.set(1, Math.max(0.001, grow * 9.6), 1); chainLine.rotation.set(0, 0, Math.PI / 2); chainLine.position.set(4.8 - grow * 4.8, 0.3, 0);
  const trk = E.inOut(prog(lt, ts[0] - 0.5, ts[3] - ts[0] + 1.2));
  const d = cam(V(lerp(2.4, -2.4, trk), 1.4, 9.6), V(lerp(2.4, -2.4, trk), 0.5, 0));
  X.rL.forEach((el, i) => { const sp = V((1.5 - i) * 3.2, 1.75, 0).project(camera); place(el, (sp.x * 0.5 + 0.5) * W, (-sp.y * 0.5 + 0.5) * H); show(el, prog(lt, ts[i], 0.4)); });
  return d;
}
// END: call to action and next episode
{ const c = (s, n = 0) => cue('end', s, n);
  X.bub = div('left:0;top:0;width:300px;height:300px;border-radius:50%;background:#ffc93c;display:flex;align-items:center;justify-content:center;font:900 190px Rubik;color:#0e1130;box-shadow:0 30px 80px rgba(0,0,0,.45)', '?');
  K('end', { words: [{ text: 'יש', at: c('יש') }, { text: 'לכם', at: c('לכם') }, { text: 'שאלה', at: c('שאלה'), color: '#ffc93c' }, { text: 'טובה?', at: c('טובה'), color: '#ffc93c' }], y: 620, size: 130 }).o = { out: c('ובפרק') - 0.2 };
  X.cm = div('left:0;top:0;width:900px;padding:34px 44px;border-radius:32px;background:#f7f4ea;color:#0e1130;box-shadow:0 20px 60px rgba(0,0,0,.4)', '<div style="font:800 40px Rubik;opacity:.6">התגובה שלכם</div><div class="ty" style="font:700 54px Rubik;margin-top:12px;min-height:64px"></div>');
  X.fb = div('left:0;top:0;padding:26px 70px;border-radius:999px;background:#ff3b3b;color:#fff;font:900 64px Rubik;box-shadow:0 20px 50px rgba(0,0,0,.4)', 'עקבו');
  X.nx = div('left:0;top:0;text-align:center;color:#0e1130', '<div style="font:800 52px Rubik;opacity:.75">בפרק הבא</div><div style="font:900 110px Rubik">למה אנחנו מפהקים?</div>');
  X.bgn = div('left:0;top:0;width:1920px;height:1080px;background:radial-gradient(circle at 50% 45%,#fff1c9,#ffc46b)'); UI.prepend(X.bgn);
}
function sEnd(lt, D) { const c = (s, n = 0) => cue('end', s, n); env('brand');
  const pb = E.outExpo(prog(lt, 0, 0.8)); const nxt = prog(lt, c('ובפרק') - 0.4, 0.8);
  X.bub.style.visibility = nxt < 1 ? 'visible' : 'hidden'; X.bub.style.transform = `translate(810px,${lerp(120, 260, pb)}px) scale(${E.back(prog(lt, 0, 0.8))}) rotate(${Math.sin(lt * 2) * 4}deg)`;
  const cm = prog(lt, c('כתבו') - 0.2, 0.5) * (1 - prog(lt, c('ובפרק') - 0.4, 0.3)); place(X.cm, 960, 800); show(X.cm, cm, { y: 60, s: 1 });
  const txt = 'איך עובד מגנט?'; const k = Math.floor(clamp((lt - c('כתבו')) / 1.6) * txt.length); X.cm.querySelector('.ty').textContent = txt.slice(0, k) + (lt % 0.8 < 0.4 && cm > 0 ? '|' : '');
  const fb = prog(lt, c('ותעקבו') - 0.2, 0.5) * (1 - prog(lt, c('ובפרק') - 0.4, 0.3)); place(X.fb, 1500, 420); show(X.fb, fb);
  const press = prog(lt, c('תפספסו'), 0.25); if (press > 0 && press < 1) X.fb.style.transform += ` scale(${1 - Math.sin(press * Math.PI) * 0.12})`; X.fb.textContent = press >= 1 ? 'במעקב ✓' : 'עקבו'; X.fb.style.background = press >= 1 ? '#5a607f' : '#ff3b3b';
  X.bgn.style.visibility = nxt > 0 ? 'visible' : 'hidden'; X.bgn.style.clipPath = `circle(${nxt * 140}% at 50% 50%)`;
  place(X.nx, 960, 540); show(X.nx, prog(lt, c('הבא', 1), 0.5) * (1 - prog(lt, D - 0.6, 0.4)), { y: 50 });
  return cam(V(0, 0, 10), V(0, 0, 0));
}
// ---------- timeline ----------
const SCENES = { hook: sHook, light: sLight, journey: sJourney, scatter: sScatter, blue: sBlue, whynot: sWhynot, sun: sSun, eye: sEye, guess: sGuess, sunset: sSunset, clouds: sClouds, space: sSpace, tips: sTips, recap: sRecap, end: sEnd };
const allDom = () => Object.values(X).flatMap(v => Array.isArray(v) ? v : [v]).map(v => v.el || v).filter(e => e && e.style);
window.__duration = TL.total;
window.__render = (t) => {
  let cur = TL.scenes[0]; for (const s of TL.scenes) if (t >= s.start) cur = s; const lt = t - cur.start;
  roots.forEach(o => o.visible = false);
  sun.core.material.color.setHex(0xfff4c2); sun.halo.material.color.setHex(0xffd76a); sun.halo.material.opacity = 0.9; sun.group.scale.setScalar(1); planet.group.scale.setScalar(1); planet.atm.material.uniforms.k.value = 1;
  key.position.set(3, 5, 4); [rayNoon, raySet, raySet2].forEach(b => b.material.opacity = 0.9);
  allDom().forEach(e => { e.style.visibility = 'hidden'; });
  fade.style.opacity = 0; dust.visible = false;
  for (const [id, arr] of Object.entries(T)) arr.forEach(k => { if (id !== cur.id) k.update(-5); else { let sh = 0; for (const a of k.o?.shakeAt || []) sh = Math.max(sh, prog(lt, a, 0.08) * (1 - prog(lt, a + 0.1, 0.3))); k.update(lt, { out: k.o?.out ?? null, shake: sh }); } });
  const f = SCENES[cur.id](lt, cur.D);
  if (bokeh) bokeh.uniforms.focus.value = f;
  const fl = (1 - prog(lt, 0, 0.18)) * 0.3; flash.style.opacity = fl;
  const fo = Math.max(1 - prog(t, 0, 0.4), prog(t, TL.total - 0.9, 0.9)); fade.style.opacity = Math.max(+fade.style.opacity, fo);
  composer.render();
  if (Q.get('finish') === '1') renderer.getContext().finish();
};
window.__ready = true;
