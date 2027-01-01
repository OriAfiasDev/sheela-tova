// Episode 001: why onions make us cry. Scenes are cued to the narration's word timings.
import { Q, THREE, PAL, makeStage, softSprite, KText, Label, E, prog, lerp, clamp, noise1, setBg } from '../lib/core.js';
import { makeOnion, makeCutFace, makeKnife, makeCellField, makeMolecule } from '../lib/assets.js';
import { woodBoard, makeCell, glueTube, testTube, makeEye, makeTear, makeTrophy, textCard, ICONS, makeTeeth, heightRuler, rnd } from '../lib/assets2.js';
await document.fonts.load('900 100px Rubik'); await document.fonts.load('800 40px Rubik'); await document.fonts.load('500 40px Rubik'); await document.fonts.ready;
const TL=await (await fetch('/episodes/001/timeline.json')).json();
const SC=Object.fromEntries(TL.scenes.map(s=>[s.id,s]));
const cue=(id,sub,nth=0)=>{const s=SC[id];let k=0;for(const w of s.words){if(w.w.includes(sub)){if(k===nth)return w.t-s.start;k++;}}console.log('nocue',id,sub);return 0;};
const S=makeStage({bloom:0.28});const {scene,camera,composer,bokeh,renderer,W,H}=S;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const flash=document.getElementById('flash'), fade=document.getElementById('fade');
// ---------- lights & environments ----------
const key=new THREE.DirectionalLight(0xffffff,1.7);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=6;
key.shadow.camera.left=-6;key.shadow.camera.right=6;key.shadow.camera.top=6;key.shadow.camera.bottom=-6;scene.add(key);
const rim=new THREE.DirectionalLight(0x8fa8ff,2.2);rim.position.set(-4,2,-5);scene.add(rim);
const hemi=new THREE.HemisphereLight(0x8090ff,0x120a20,0.6);scene.add(hemi);
const ENV={
  kitchen:{bg:['#4a2c1c','#0c0604'],key:[0xffd9a8,2.0],rim:[0xffa860,1.6],hemi:[0xffd0a0,0x1a0c06,0.5],exp:0.85},
  lilac:{bg:['#f3e4fa','#9a6fb8'],key:[0xffffff,1.6],rim:[0xffd6ff,1.2],hemi:[0xffffff,0x8a5ca8,0.9],exp:0.9},
  plum:{bg:['#5a2d78','#14061f'],key:[0xffe6ff,1.8],rim:[0xb08cff,2.4],hemi:[0xd0b0ff,0x140a20,0.6],exp:0.85},
  lab:{bg:['#ffffff','#c6d0e2'],key:[0xffffff,1.5],rim:[0xcfe4ff,1.0],hemi:[0xffffff,0x9aa6bd,1.0],exp:0.92},
  teal:{bg:['#2a8a86','#05201f'],key:[0xffffff,1.7],rim:[0x9ff5ec,2.2],hemi:[0xc0fff8,0x041414,0.6],exp:0.85},
  studio:{bg:['#1c1c22','#000000'],key:[0xffffff,2.2],rim:[0xffffff,3.0],hemi:[0x404050,0x000000,0.25],exp:0.85},
  grid:{bg:['#232a66','#070818'],key:[0xffffff,1.6],rim:[0x8fa8ff,2.2],hemi:[0x8090ff,0x120a20,0.6],exp:0.82},
  skin:{bg:['#ffd9c7','#b8705c'],key:[0xffffff,1.6],rim:[0xffc0a8,1.2],hemi:[0xfff0e8,0x8a4a3a,0.9],exp:0.88},
  sky:{bg:['#e3f2ff','#5f97d1'],key:[0xffffff,1.6],rim:[0xdff0ff,1.4],hemi:[0xffffff,0x4a78a8,0.9],exp:0.9},
  earth:{bg:['#5b7f3c','#10200b'],key:[0xfff2d0,1.9],rim:[0xd8ff9a,1.6],hemi:[0xe8ffd0,0x1a1006,0.6],exp:0.85},
  brand:{bg:['#2a3380','#070818'],key:[0xffffff,1.6],rim:[0xffc93c,1.6],hemi:[0x8090ff,0x120a20,0.6],exp:0.82},
};
const LIGHT={lilac:1,lab:1,skin:1,sky:1};
function env(n){const e=ENV[n];if(S.bloom)S.bloom.strength=LIGHT[n]?0.04:(n==='kitchen'?0.18:0.28);setBg(scene,...e.bg);key.color.setHex(e.key[0]);key.intensity=e.key[1];rim.color.setHex(e.rim[0]);rim.intensity=e.rim[1];
  hemi.color.setHex(e.hemi[0]);hemi.groundColor.setHex(e.hemi[1]);hemi.intensity=e.hemi[2];renderer.toneMappingExposure=e.exp;}
function cam(p,l,fov=35){camera.position.copy(p);camera.lookAt(l);if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}camera.updateMatrixWorld(true);return p.distanceTo(l);}
function hand(amt=0.03,t=0){camera.position.x+=noise1(t*0.7,3)*amt;camera.position.y+=noise1(t*0.6,4)*amt;camera.updateMatrixWorld(true);}
// ---------- shared objects ----------
const roots=[];const R=(o)=>{scene.add(o);roots.push(o);return o;};
const shadowFloor=R(new THREE.Mesh(new THREE.CircleGeometry(14,64),new THREE.ShadowMaterial({opacity:0.5})));shadowFloor.rotation.x=-Math.PI/2;
const board=R(woodBoard());board.position.y=-1.24;
const onion=makeOnion();R(onion.group);
const leftHalf=R(new THREE.Group()),rightHalf=R(new THREE.Group());
const lm=new THREE.Mesh(onion.geo,onion.mat());lm.material.clippingPlanes=[new THREE.Plane()];lm.castShadow=true;
const rm=new THREE.Mesh(onion.geo,onion.mat());rm.material.clippingPlanes=[new THREE.Plane()];rm.castShadow=true;
const capL=makeCutFace();capL.rotation.y=Math.PI/2;capL.position.x=0.001;leftHalf.add(lm,capL);
const capR=makeCutFace();capR.rotation.y=-Math.PI/2;capR.position.x=-0.001;rightHalf.add(rm,capR);
const LP=new THREE.Plane(V(-1,0,0),0),RP=new THREE.Plane(V(1,0,0),0);
function syncClip(){leftHalf.updateMatrixWorld(true);rightHalf.updateMatrixWorld(true);lm.material.clippingPlanes[0].copy(LP).applyMatrix4(leftHalf.matrixWorld);rm.material.clippingPlanes[0].copy(RP).applyMatrix4(rightHalf.matrixWorld);}
const knife=R(makeKnife());
const DN=500;const drops=R(new THREE.InstancedMesh(new THREE.SphereGeometry(0.022,10,8),new THREE.MeshPhysicalMaterial({color:0xd8f5b8,emissive:0x9bd86a,emissiveIntensity:1.2,roughness:0.1}),DN));
const dv=[];for(let i=0;i<DN;i++){const a=rnd()*Math.PI*2,e=0.15+rnd()*1.2;dv.push({v:V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)).multiplyScalar(1.5+rnd()*4),d:rnd(),s:0.6+rnd()*1.4});}
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion();
function spray(lt,t0,origin,{speed=1,toward=V(0,0,1),push=2.5,life=3.2,slow=1}={}){
  for(let i=0;i<DN;i++){const d=dv[i];const tt=Math.max(0,(lt-t0)*slow-d.d*0.4);
    const p=d.v.clone().multiplyScalar(tt*0.8*speed).add(toward.clone().multiplyScalar(tt*push*d.s*speed));p.y-=tt*tt*0.35;p.add(origin);
    const sc=tt>0?(1-clamp(tt/life))*d.s:0;_m.compose(p,_q,V(sc,sc,sc*(1+speed*1.5)));drops.setMatrixAt(i,_m);}
  drops.instanceMatrix.needsUpdate=true;
}
const cells=makeCellField();R(cells.group);
const mol=makeMolecule();R(mol.group);
const cell=makeCell();R(cell.group);
const tubeY=R(glueTube(0xffc93c)),tubeT=R(glueTube(0x2ec4b6));
const tube=testTube();R(tube.group);
const gasN=80;const gas=R(new THREE.InstancedMesh(new THREE.SphereGeometry(0.09,12,8),new THREE.MeshStandardMaterial({color:0xb8f07a,emissive:0x7ac943,emissiveIntensity:0.7,transparent:true,opacity:0.8}),gasN));
const gasV=[];for(let i=0;i<gasN;i++)gasV.push({x:(rnd()-0.5)*0.5,z:(rnd()-0.5)*0.5,d:rnd()*2.5,w:rnd()*6,s:0.5+rnd()*0.8});
const enz2=R(new THREE.Mesh(new THREE.IcosahedronGeometry(0.28,1),new THREE.MeshPhysicalMaterial({color:PAL.coral,roughness:0.3,clearcoat:1,flatShading:true})));
const trophy=R(makeTrophy());
const eye=makeEye();R(eye.group);
const tears=[0x9be3ff,0x5fc8ff,0xa7b4ff].map(c=>R(makeTear(c)));
const teeth=R(makeTeeth());
const ruler=R(heightRuler());
const soil=R(new THREE.Mesh(new THREE.CylinderGeometry(3.2,3.6,0.6,64),new THREE.MeshPhysicalMaterial({color:0x4a2f1c,roughness:0.95})));soil.position.y=-1.35;soil.receiveShadow=true;
const cards=[['סכין חדה','פחות תאים נמעכים',ICONS.knife],['לחתוך לאט','פחות ערפל',ICONS.slow],['בצל קר','פחות גז באוויר',ICONS.cold],['משקפי שחייה','הפתרון הקיצוני',ICONS.goggles]].map(([a,b,ic])=>R(textCard([a,b],{icon:ic})));
const bars=[0x2ec4b6,0xffc93c,0xff6b6b].map(c=>R(new THREE.Mesh(new THREE.BoxGeometry(1,0.5,0.5),new THREE.MeshPhysicalMaterial({color:c,roughness:0.3,clearcoat:1}))));
const gridFloor=R(new THREE.GridHelper(40,40,0x3b4aa0,0x222a66));gridFloor.position.y=-1.2;
const chainLine=R(new THREE.Mesh(new THREE.CylinderGeometry(0.03,0.03,1,12),new THREE.MeshStandardMaterial({color:PAL.yel,emissive:PAL.yel,emissiveIntensity:1})));
const nodes=[0,1,2,3].map(()=>R(new THREE.Mesh(new THREE.SphereGeometry(0.55,48,32),new THREE.MeshPhysicalMaterial({color:0x2b3370,roughness:0.25,clearcoat:1}))));
const dust=R(new THREE.Points((()=>{const g=new THREE.BufferGeometry();const N=70,a=new Float32Array(N*3);for(let i=0;i<N;i++){a[i*3]=(rnd()-0.5)*40;a[i*3+1]=(rnd()-0.3)*18;a[i*3+2]=-6-rnd()*25;}g.setAttribute('position',new THREE.BufferAttribute(a,3));return g;})(),
  new THREE.PointsMaterial({map:softSprite('#ffffff'),size:1.6,transparent:true,opacity:0.07,depthWrite:false,blending:THREE.AdditiveBlending})));
// ---------- DOM helpers ----------
const UI=document.getElementById('ui');
function div(css,html=''){const d=document.createElement('div');d.style.cssText='position:absolute;visibility:hidden;font-family:Rubik;direction:rtl;'+css;d.innerHTML=html;UI.appendChild(d);return d;}
function show(el,p,{y=0,s=null}={}){el.style.visibility=p>0.001?'visible':'hidden';el.style.opacity=clamp(p*2);const e=E.back(p);el.style.transform=`translate(-50%,-50%) translateY(${(1-E.outExpo(p))*y}px) scale(${s??(0.6+0.4*e)})`;}
const chip=(txt,bg='#ffc93c',fg='#0e1130',size=54)=>div(`left:0;top:0;padding:${size*0.32}px ${size*0.8}px;border-radius:999px;background:${bg};color:${fg};font-weight:800;font-size:${size}px;white-space:nowrap;box-shadow:0 14px 40px rgba(0,0,0,.35)`,txt);
const place=(el,x,y)=>{el.style.left=x+'px';el.style.top=y+'px';};
const L=(t,o)=>new Label(t,o);
// ---------- scenes ----------
const T={}; const K=(id,o)=>{const k=new KText(o);(T[id]||(T[id]=[])).push(k);return k;};
const X={}; // scene-specific DOM
// HOOK
{const c=(s,n=0)=>cue('hook',s,n);
 K('hook',{words:[{text:'הבצל',at:c('הבצל'),slam:true,dur:0.45},{text:'יורה',at:c('יורה'),slam:true,dur:0.4},{text:'עליכם.',at:c('עליכם'),hl:'#ff6b6b',stagger:0.04}],y:250,size:190}).o={out:c('כשאתם')-0.2,shakeAt:[c('הבצל'),c('יורה')]};
 K('hook',{words:[{text:'ממש.',at:c('ממש'),mode:'pop'}],y:420,size:80,weight:800,color:'#ffc93c'}).o={out:c('כשאתם')-0.2};
 X.num=K('hook',{words:[{text:'40',at:c('ארבעים'),slam:true,color:'#ffc93c'},{text:'מטר',at:c('מטר')},{text:'בשנייה',at:c('בשנייה')}],y:230,size:150});X.num.o={out:c('ואחרי')};
 X.cough=chip('פי 2 ממהירות של שיעול','#ff6b6b','#fff',56);
 K('hook',{words:[{text:'דמעות.',at:c('דמעות'),slam:true,dur:0.4}],y:540,size:220}).o={out:c('אבל')-0.1,shakeAt:[c('דמעות')]};
 K('hook',{words:[{text:'איך',at:c('איך')},{text:'ירק',at:c('ירק')},{text:'אחד',at:c('אחד')},{text:'מצליח',at:c('מצליח')},{text:'להגיע',at:c('לגרום')},{text:'עד',at:c('לבכות')},{text:'העיניים?',at:c('ממרחק'),hl:'#2ec4b6'}],y:170,size:96}).o={out:c('התשובה')-0.2};
 X.half=chip('חצי מטר','#f7f4ea','#0e1130',50);
 K('hook',{words:[{text:'ארבעה',at:c('ארבעה'),slam:true},{text:'צעדים',at:c('צעדים'),slam:true,color:'#ffc93c'}],y:230,size:150}).o={out:SC.hook.D-0.4};
 X.steps=['תא','סכין','ערפל','עין'].map((s,i)=>chip(`${i+1} · ${s}`,'#f7f4ea','#0e1130',58));
 X.new=chip('חלק התגלו רק לאחרונה','#2ec4b6','#04201e',46);
}
function sHook(lt,D){const c=(s,n=0)=>cue('hook',s,n);env('kitchen');
  board.visible=shadowFloor.visible=true;shadowFloor.position.y=-1.13;
  // onion sits on the board; knife comes down on "חותכים"; split into halves after the cut
  const cutT=c('חותכים'),split=E.inOut(prog(lt,cutT+0.5,1.2));const whole=lt<cutT+0.45;
  onion.group.visible=whole;leftHalf.visible=rightHalf.visible=!whole;
  onion.group.position.set(0,0,0);onion.group.rotation.set(0,lt*0.15,0);
  leftHalf.position.set(-split*0.35,0,0);leftHalf.rotation.set(0,0,split*0.05);rightHalf.position.set(split*0.5,0,split*0.15);rightHalf.rotation.set(0,0,-split*0.08);syncClip();
  const kd=E.inOut(prog(lt,cutT-0.7,0.9));knife.visible=lt>cutT-0.8&&lt<cutT+1.6;knife.position.set(-1.6,lerp(2.8,-0.15,kd)+E.inOut(prog(lt,cutT+0.6,0.8))*3,0.05);knife.rotation.set(0,Math.PI/2,0.1);
  drops.visible=true;spray(lt,c('משגר')-0.1,V(0,0.4,0.2),{toward:V(0,0.15,1),push:2.6});
  // camera: push in while the title slams, pull back for the question, dive into the onion for the last beat
  const push=E.inOut(prog(lt,0,c('כשאתם')));const q=E.inOut(prog(lt,c('אבל'),1.5));const dive=E.inExpo(prog(lt,D-2.2,2.2));
  let p=V(lerp(1.2,0.6,push),lerp(0.9,0.55,push),lerp(9.5,6.8,push));
  p.lerp(V(-2.8,1.2,7.5),q);const look=V(0,0.1,0).lerp(V(1.2,0.3,0),q);
  p.lerp(V(0.25,0.1,1.9),dive);look.lerp(V(0,0,0),dive);
  let f=cam(p,look);hand(0.04,lt);
  // eye at half a metre for the question (a simple 3D eye placed to the right)
  eye.group.visible=lt>c('אבל')-0.2&&lt<c('התשובה');const ep=E.outExpo(prog(lt,c('לבכות'),0.8));eye.group.position.set(3.4,0.6,0);eye.group.scale.setScalar(0.45*ep);eye.group.rotation.set(0,-0.9,0);
  const a3=V(0.9,0.6,0).project(camera),b3=V(3.0,0.6,0).project(camera);
  place(X.half,((a3.x+b3.x)/4+0.5)*W,(-a3.y*0.5+0.5)*H-70);show(X.half,prog(lt,c('ממרחק'),0.4)*(1-prog(lt,c('התשובה'),0.3)));
  place(X.cough,960,380);show(X.cough,prog(lt,c('שניים'),0.4)*(1-prog(lt,c('ואחרי'),0.3)));
  X.steps.forEach((el,i)=>{place(el,960+(1.5-i)*330,900);show(el,prog(lt,c('ארבעה')+0.25+i*0.18,0.45)*(1-prog(lt,D-0.5,0.3)),{y:60});});
  place(X.new,960,780);show(X.new,prog(lt,c('התגלו'),0.4)*(1-prog(lt,D-0.5,0.3)));
  // the "40" counter rolls
  const n=Math.round(40*E.out(prog(lt,c('ארבעים'),0.9)));X.num.words[0].letters.forEach((l,i)=>l.textContent=String(n).padStart(2,'\u2007')[i]??'');
  return Math.min(f,8);
}
// ZOOM: into the cut half and through the rings
K('zoom',{words:[{text:'לתוך',at:cue('zoom','לתוך',1)},{text:'התאים',at:cue('zoom','התאים'),hl:'#ffc93c'}],y:180,size:120}).o={out:SC.zoom.D-0.6};
function sZoom(lt,D){env('plum');shadowFloor.visible=true;shadowFloor.position.y=-1.13;
  leftHalf.visible=true;leftHalf.position.set(0,0,0);leftHalf.rotation.set(0,0,0);syncClip();
  const a=E.inOut(prog(lt,0,D));const r=lerp(4.2,0.35,E.inExpo(prog(lt,0.5,D-0.5)));
  const ang=lerp(0.6,Math.PI/2,E.out(prog(lt,0,2.5)));
  cam(V(Math.sin(ang)*r,lerp(0.6,0.0,a),Math.cos(ang)*r),V(0,lerp(0.1,0.0,a),0));
  return r;
}
// CELL
{const c=(s,n=0)=>cue('cell',s,n);
 K('cell',{words:[{text:'ערכת',at:c('ערכת')},{text:'כימיה',at:c('כימיה'),hl:'#ffc93c'}],y:150,size:110,color:'#2a1240',shadow:'0 4px 20px rgba(255,255,255,.6)'}).o={out:c('בצד')-0.2};
 X.lS=L('חומר עם גופרית',{bg:'#ffc93c'});X.lE=L('אנזים: מספריים זעירים',{bg:'#2ec4b6'});
 K('cell',{words:[{text:'לא',at:c('לא')},{text:'נפגשים',at:c('נפגשים'),hl:'#ff6b6b'}],y:150,size:110,color:'#2a1240',shadow:'0 4px 20px rgba(255,255,255,.6)'}).o={out:c('זה')-0.2};
 K('cell',{words:[{text:'כמו',at:c('כמו',1)},{text:'דבק',at:c('דבק'),hl:'#ffc93c'},{text:'דו־רכיבי',at:c('שפופרות')}],y:150,size:110,color:'#2a1240',shadow:'0 4px 20px rgba(255,255,255,.6)'}).o={out:SC.cell.D-0.4};
}
function sCell(lt,D){const c=(s,n=0)=>cue('cell',s,n);env('lilac');cell.wall.scale.set(1,1,1);cell.wall.material.opacity=0.35;cell.rim.material.opacity=0.5;cell.vac.visible=true;if(cell.sulf.instanceColor){for(let i=0;i<40;i++)cell.sulf.setColorAt(i,new THREE.Color(PAL.yel));cell.sulf.instanceColor.needsUpdate=true;}
  const glue=prog(lt,c('דבק')-0.6,0.8);
  cell.group.visible=glue<1;cells.group.visible=lt<2.2;
  // match cut from the rings: start close on the cell field, pull back to one hero cell
  const pull=E.outExpo(prog(lt,0,2.2));cells.group.position.set(0,0,-lerp(0,4,pull));cells.group.rotation.set(0,0,0);
  cells.mat.opacity=0.86*(1-prog(lt,1.4,0.8));
  const ci=E.outExpo(prog(lt,0.8,1.6));cell.group.scale.setScalar(lerp(0.2,1,ci)*(1-E.inExpo(glue)));cell.group.position.set(0,0,0);
  cell.group.rotation.set(0.15,Math.sin(lt*0.25)*0.35,0);
  // molecules jiggle
  const hiS=prog(lt,c('גופרית')-0.3,0.4),hiE=prog(lt,c('אנזים')-0.3,0.4);
  cell.sp.forEach((p,i)=>{_m.compose(p.clone().add(V(Math.sin(lt*3+i)*0.02,Math.cos(lt*2.6+i*2)*0.02,0)),_q,V(1,1,1).multiplyScalar(1+hiS*0.6*(1-prog(lt,c('בצד',1),0.4))));cell.sulf.setMatrixAt(i,_m);});cell.sulf.instanceMatrix.needsUpdate=true;
  cell.ep.forEach((p,i)=>{const snip=Math.sin(lt*10+i)*0.25*hiE;_q.setFromEuler(new THREE.Euler(0,0,lt*0.8+i+snip));_m.compose(p.clone().add(V(Math.sin(lt*1.7+i)*0.04,Math.cos(lt*1.3+i)*0.04,0)),_q,V(1,1,1).multiplyScalar(1+hiE*0.4));cell.enz.setMatrixAt(i,_m);});cell.enz.instanceMatrix.needsUpdate=true;_q.identity();
  cell.vac.material.opacity=0.5+0.3*Math.sin(Math.min(1,prog(lt,c('שלם'),1.5))*Math.PI);
  const d=cam(V(lerp(0.6,-0.3,E.inOut(prog(lt,0,D))),0.35,lerp(1.4,4.6,pull)),V(0,0,0));
  cell.group.updateMatrixWorld(true);
  X.lS.at3D(cell.vac.getWorldPosition(V()).add(V(0.3,0.55,0)),camera,W,H,prog(lt,c('גופרית')-0.2,0.4)*(1-prog(lt,c('זה')-0.3,0.3)),0);
  X.lE.at3D(V(-0.7,-0.75,0).applyMatrix4(cell.group.matrixWorld),camera,W,H,prog(lt,c('אנזים')-0.2,0.4)*(1-prog(lt,c('זה')-0.3,0.3)),0);
  // glue-tube analogy
  const g2=E.outExpo(glue);tubeY.visible=tubeT.visible=glue>0;
  const mix=E.inOut(prog(lt,c('שמערבבים')-0.3,0.9));
  tubeY.position.set(lerp(-3,-0.9,g2)+mix*0.55,lerp(-0.2,0.1,g2),0);tubeY.rotation.set(0,0,lerp(0.2,-0.9,mix));
  tubeT.position.set(lerp(3,0.9,g2)-mix*0.55,lerp(-0.2,0.1,g2),0);tubeT.rotation.set(0,0,lerp(-0.2,0.9,mix));
  gas.visible=lt>c('משהו')-0.2;for(let i=0;i<gasN;i++){const gv=gasV[i];const tt=Math.max(0,lt-c('משהו')+0.3-gv.d*0.3);const s=tt>0?(1-clamp(tt/2))*gv.s:0;
    _m.compose(V(gv.x*3+Math.sin(tt*3+gv.w)*0.2,0.9+tt*0.9,gv.z),_q,V(s,s,s));gas.setMatrixAt(i,_m);}gas.instanceMatrix.needsUpdate=true;gas.material.color.setHex(0xffa94d);gas.material.emissive.setHex(0xff8a1f);
  return d;
}
// KNIFE: blade rips the cell, contents meet, intermediate appears
{const c=(s,n=0)=>cue('knife',s,n);
 K('knife',{words:[{text:'הסכין',at:c('הסכין'),slam:true}],y:170,size:140}).o={out:c('היא')};
 K('knife',{words:[{text:'קורעת',at:c('קורעת')},{text:'את',at:c('את')},{text:'הקירות',at:c('הקירות'),hl:'#ff6b6b'}],y:170,size:110}).o={out:c('ותוך')-0.2};
 K('knife',{words:[{text:'חומר',at:c('ביניים')-0.35},{text:'ביניים',at:c('ביניים'),hl:'#ff9f1c'},{text:'חדש',at:c('חדש')}],y:170,size:120}).o={out:SC.knife.D-0.3};
 X.kT=chip('שבריר שנייה','#f7f4ea','#0e1130',50);
}
const CL=[];for(let i=0;i<54;i++){const v=V(rnd()-0.5,rnd()-0.5,rnd()-0.5).normalize().multiplyScalar(Math.cbrt(rnd())*0.45);CL.push(v.add(V(-0.1,0,0.1)));}
function sKnife(lt,D){const c=(s,n=0)=>cue('knife',s,n);env('plum');
  cell.group.visible=true;const rip=E.outExpo(prog(lt,c('קורעת'),0.7));
  cell.group.scale.setScalar(1);cell.group.rotation.set(0.15,0.1,0);cell.group.position.set(0,0,0);
  cell.wall.scale.set(1+rip*0.25,1-rip*0.15,1);cell.wall.material.opacity=0.35*(1-rip*0.7);cell.rim.material.opacity=0.5*(1-rip);cell.vac.visible=rip<0.5;
  knife.visible=lt<c('החומר')+0.5;const kd=E.inOut(prog(lt,c('הסכין')-0.4,0.9));knife.position.set(-1.2,lerp(3.2,-2.4,kd),0.2);knife.rotation.set(0,0,0.0);knife.scale.setScalar(1.2);
  const meet=E.inOut(prog(lt,c('נפגשים')-0.8,1.2));const snip=prog(lt,c('חותכים')-0.2,1.5);
  cell.sp.forEach((p,i)=>{const q=p.clone().lerp(CL[i],meet);q.x+=Math.sin(lt*4+i)*0.02;
    const conv=clamp(snip*2-(i/40));const s=1+conv*0.5;_m.compose(q,_q,V(s,s,s));cell.sulf.setMatrixAt(i,_m);
    cell.sulf.setColorAt(i,new THREE.Color().lerpColors(new THREE.Color(PAL.yel),new THREE.Color(0xff8a1f),conv));});
  cell.sulf.instanceMatrix.needsUpdate=true;if(cell.sulf.instanceColor)cell.sulf.instanceColor.needsUpdate=true;
  cell.ep.forEach((p,i)=>{const q=p.clone().lerp(CL[40+i],meet);_q.setFromEuler(new THREE.Euler(0,0,lt*2+i+Math.sin(lt*16+i)*0.4*snip));_m.compose(q,_q,V(1.2,1.2,1.2));cell.enz.setMatrixAt(i,_m);});cell.enz.instanceMatrix.needsUpdate=true;_q.identity();
  place(X.kT,960,900);show(X.kT,prog(lt,c('שבריר'),0.4)*(1-prog(lt,c('ונוצר')-0.2,0.3)));
  const d=cam(V(0.2,0.3,lerp(5.6,4.4,E.inOut(prog(lt,0,D)))),V(-0.1,0,0));hand(0.03,lt);
  if(lt<c('הסכין')+0.15&&lt>c('הסכין')-0.05)camera.position.y+=0.05*Math.sin(lt*90);
  return d;
}
// ENZYME 2: the lab experiment
{const c=(s,n=0)=>cue('enzyme2',s,n);
 K('enzyme2',{words:[{text:'ביניים',at:c('החומר')},{text:'←',at:c('הופך')},{text:'גז?',at:c('לגז'),color:'#ff9f1c'}],y:170,size:110,color:'#0e1130',shadow:false}).o={out:c('אבל')-0.2};
 K('enzyme2',{words:[{text:'2002',at:c('אלפיים'),slam:true,color:'#ff6b6b'}],y:200,size:200,color:'#0e1130',shadow:false}).o={out:c('הם')-0.2};
 X.jp=chip('צוות חוקרים מיפן','#0e1130','#f7f4ea',50);
 K('enzyme2',{words:[{text:'הגז',at:c('והגז')},{text:'לא',at:c('לא'),slam:true,color:'#ff6b6b'},{text:'הגיע',at:c('הגיע')}],y:170,size:120,color:'#0e1130',shadow:false}).o={out:c('כך')-0.2};
 K('enzyme2',{words:[{text:'אנזים',at:c('אנזים',1)},{text:'שני',at:c('שני,'),hl:'#ff6b6b'}],y:170,size:130,color:'#0e1130',shadow:false}).o={out:SC.enzyme2.D-0.3};
 X.q=div('left:0;top:0;font-weight:900;font-size:260px;color:#ff6b6b;text-shadow:0 10px 40px rgba(255,107,107,.4)','?');
 X.l2=L('אנזים שני',{bg:'#ff6b6b',fg:'#fff'});
}
function sEnz2(lt,D){const c=(s,n=0)=>cue('enzyme2',s,n);env('lab');shadowFloor.visible=true;shadowFloor.position.y=-1.28;
  tube.group.visible=true;tube.group.position.set(0,0,0);
  const fill=E.inOut(prog(lt,c('ערבבו'),2.0));tube.liquid.scale.y=Math.max(0.001,fill*1.4);tube.liquid.position.y=-1.55+fill*0.7;
  tube.liquid.material.color.setHex(fill<1?0xffd166:0xffb347);
  tubeY.visible=tubeT.visible=lt>c('ערבבו')-0.6&&lt<c('וחיכו')+0.3;const pour=E.outExpo(prog(lt,c('ערבבו')-0.6,0.6))*(1-E.inExpo(prog(lt,c('וחיכו'),0.3)));
  tubeY.position.set(-0.7,lerp(4,2.4,pour),0.1);tubeY.rotation.set(0,0,Math.PI*0.82);tubeT.position.set(0.7,lerp(4,2.4,pour),0.1);tubeT.rotation.set(0,0,-Math.PI*0.82);
  const arrive=E.outExpo(prog(lt,c('אנזים',1)-0.4,0.9));enz2.visible=lt>c('אנזים',1)-0.5;enz2.position.set(lerp(3.5,0,arrive),lerp(2.4,1.9,arrive)-E.inExpo(prog(lt,c('שכל'),0.6))*2.8,0.2);enz2.rotation.set(lt,lt*1.3,0);
  const g0=c('לגז',2)-0.6;gas.visible=lt>g0;gas.material.color.setHex(0xb8f07a);gas.material.emissive.setHex(0x7ac943);
  for(let i=0;i<gasN;i++){const gv=gasV[i];const tt=Math.max(0,lt-g0-gv.d*0.6);const s=tt>0?(1-clamp(tt/2.6))*gv.s*1.2:0;_m.compose(V(gv.x+Math.sin(tt*3+gv.w)*0.25*tt,1.0+tt*1.4,gv.z),_q,V(s,s,s));gas.setMatrixAt(i,_m);}gas.instanceMatrix.needsUpdate=true;
  place(X.jp,960,930);show(X.jp,prog(lt,c('צוות'),0.4)*(1-prog(lt,c('ערבבו'),0.3)));
  place(X.q,1380,520);show(X.q,prog(lt,c('חסר')-0.3,0.4)*(1-prog(lt,c('אנזים',1)-0.2,0.3)));
  const d=cam(V(lerp(1.4,-0.8,E.inOut(prog(lt,0,D))),0.5,6.8),V(0,0.2,0));
  X.l2.at3D(enz2.position.clone().add(V(0,0.5,0)),camera,W,H,prog(lt,c('שני,')-0.1,0.4)*(1-prog(lt,c('להפוך')-0.2,0.3)),-40);
  return d;
}
// MOLECULE
{const c=(s,n=0)=>cue('molecule',s,n);
 X.mL=[['3 × פחמן','#3b4058','#f7f4ea','C'],['גופרית','#ffc93c','#0e1130','S'],['חמצן','#ff6b6b','#fff','O']].map(([t,bg,fg,el])=>({l:L(t,{bg,fg}),el}));
 K('molecule',{words:[{text:'קלה',at:c('קלה'),mode:'pop'},{text:'ועפה',at:c('ועפה')},{text:'לאוויר',at:c('לאוויר'),hl:'#2ec4b6'}],y:170,size:120}).o={out:c('על')-0.2};
 K('molecule',{words:[{text:'פרס',at:c('פרס')},{text:'איג',at:c('איג'),color:'#ffc93c'},{text:'נובל',at:c('נובל'),color:'#ffc93c'}],y:160,size:130}).o={out:SC.molecule.D-0.3};
 X.y13=chip('2013','#ffc93c','#0e1130',60);
 X.ig=chip('קודם מצחיקים, אחר כך גורמים לחשוב','#f7f4ea','#0e1130',46);
}
function sMol(lt,D){const c=(s,n=0)=>cue('molecule',s,n);env('teal');
  const fly=E.inExpo(prog(lt,c('ועפה')-0.2,1.6));mol.group.visible=fly<1;
  const intro=E.outExpo(prog(lt,0,1.4));mol.group.scale.setScalar(lerp(0.3,1,intro));mol.group.rotation.set(0.25,Math.sin(lt*0.5)*0.5,0.05);mol.group.position.set(0,fly*7,0);
  trophy.visible=lt>c('הגילוי')-0.3;const tr=E.outExpo(prog(lt,c('הגילוי')-0.3,1.0));trophy.position.set(0,lerp(-4,-0.3,tr),0);trophy.rotation.set(0,lt*0.8,0);trophy.scale.setScalar(1.1);
  const d=cam(V(0,0.4,lerp(10,8.5,E.inOut(prog(lt,0,D)))),V(0,0.2,0));mol.group.updateMatrixWorld(true);
  const ts=[c('פחמן'),c('גופרית'),c('חמצן')];
  X.mL.forEach(({l,el},i)=>{const at=mol.atoms.find(a=>a.el===el);l.at3D(at.mesh.getWorldPosition(V()),camera,W,H,prog(lt,ts[i]-0.2,0.4)*(1-prog(lt,c('קלה')-0.2,0.3)),[-95,-95,-95][i]);});
  place(X.y13,960,880);show(X.y13,prog(lt,c('אלפיים'),0.4)*(1-prog(lt,c('פרס',1)-0.2,0.3)));
  place(X.ig,960,900);show(X.ig,prog(lt,c('פרס',1),0.4)*(1-prog(lt,D-0.3,0.3)));
  return d;
}
// MIST: high-speed footage look
{const c=(s,n=0)=>cue('mist',s,n);
 X.vf=div('left:0;top:0;width:1920px;height:1080px;transform:none',`<svg width="1920" height="1080" style="position:absolute;inset:0"><g stroke="#fff" stroke-width="5" fill="none" opacity=".85"><path d="M90 200V90H200M1720 90H1830V200M1830 880V990H1720M200 990H90V880"/></g><circle cx="140" cy="140" r="0" fill="#ff3b3b"/></svg><div style="position:absolute;top:118px;left:190px;color:#fff;font:800 40px Rubik;direction:rtl">● צילום מהיר</div><div id="fc" style="position:absolute;bottom:110px;left:150px;color:#fff;font:500 38px Rubik;direction:ltr"></div>`);
 K('mist',{words:[{text:'2025',at:c('אלפיים'),slam:true,color:'#ffc93c'},{text:'·',at:c('עשרים')},{text:'קורנל',at:c('קורנל')}],y:150,size:120}).o={out:c('הם')-0.2};
 K('mist',{words:[{text:'כמו',at:c('כמו')},{text:'בלונים',at:c('בלונים'),hl:'#2ec4b6'}],y:200,size:120}).o={out:c('וברגע')};
 K('mist',{words:[{text:'ערפל',at:c('ערפל'),slam:true},{text:'של',at:c('של')},{text:'טיפות',at:c('טיפות'),color:'#b8f07a'}],y:200,size:130}).o={out:SC.mist.D-0.3};
}
function sMist(lt,D){const c=(s,n=0)=>cue('mist',s,n);env('studio');board.visible=shadowFloor.visible=true;shadowFloor.position.y=-1.13;
  const br=c('פורץ');const press=E.inOut(prog(lt,c('לוחצת')-0.6,br-c('לוחצת')+0.6));
  onion.group.visible=true;onion.group.position.set(0,0,0);onion.group.rotation.set(0,0.3,0);onion.group.scale.set(1+press*0.06,1-press*0.05,1+press*0.06);
  knife.visible=true;knife.scale.setScalar(1);knife.position.set(-1.6,lerp(2.6,1.05,press)-E.inOut(prog(lt,br,1.2))*0.9,0);knife.rotation.set(0,Math.PI/2,0.05);
  drops.visible=lt>br-0.1;spray(lt,br,V(0,1.0,0.1),{toward:V(0.2,0.6,0.9),push:2.2,slow:0.35,life:3.5});
  cells.group.visible=false;if(cells.group.visible){const b=prog(lt,c('נדחסים'),1.4);cells.group.position.set(0.1,1.08,0.75);cells.group.scale.setScalar(0.055*(0.8+Math.sin(b*Math.PI)*0.35));cells.group.rotation.set(-0.5,0,0);}
  const d=cam(V(lerp(2.2,1.2,E.inOut(prog(lt,0,D))),lerp(0.4,1.1,E.inOut(prog(lt,c('התאים'),3))),lerp(5.5,3.6,E.inOut(prog(lt,0,D)))),V(0,0.9,0),30);
  X.vf.style.visibility='visible';X.vf.style.opacity=1;X.vf.querySelector('circle').setAttribute('r',Math.floor(lt*2)%2?0:16);
  X.vf.querySelector('#fc').textContent=`${String(Math.floor(lt*1000)).padStart(6,'0')}`;
  return d;
}
// SPEED: lanes
{const c=(s,n=0)=>cue('speed',s,n);
 X.bl=[['טיפות בצל · 40 מטר בשנייה','#2ec4b6','#04201e'],['שיעול · 20','#ffc93c','#0e1130'],['סכין של שף · 1','#ff6b6b','#fff']].map(([t,bg,fg])=>L(t,{bg,fg,size:50}));
 K('speed',{words:[{text:'כמה',at:0.1,slam:true},{text:'מהר?',at:0.35,slam:true,color:'#2ec4b6'}],y:170,size:140}).o={out:c('ארבעים')-0.3};
 K('speed',{words:[{text:'גובה',at:c('לגובה')},{text:'הפנים',at:c('הפנים'),hl:'#ffc93c'}],y:160,size:120}).o={out:SC.speed.D-0.3};
 X.h23=chip('כשני שלישים מטר','#f7f4ea','#0e1130',50);
}
function sSpeed(lt,D){const c=(s,n=0)=>cue('speed',s,n);env('grid');gridFloor.visible=true;
  if(lt<c('ארבעים')+0.6){drops.visible=true;spray(lt,-0.6,V(-7,0.6,-1),{toward:V(1,0,0.05),push:5.5,speed:1.2,life:2.6});}
  const vals=[40,20,1],ts=[c('ארבעים'),c('עשרים'),c('אחד')];const lane=prog(lt,c('לגובה')-0.6,0.9);
  bars.forEach((b,i)=>{b.visible=lane<1;const g=E.outExpo(prog(lt,ts[i]-0.2,1.1));const len=Math.max(0.02,vals[i]/40*6.2*g);b.scale.set(len,1,1);b.position.set(-4.6+len/2,1.0-i*1.1,0);});
  const h=E.outExpo(prog(lt,c('לגובה')-0.4,1.2));ruler.visible=board.visible=onion.group.visible=lane>0;if(lane>0)drops.visible=true;
  ruler.position.set(2.2,-1.13,0);ruler.scale.setScalar(1);board.position.set(0,-1.24,0);onion.group.position.set(0,0,0);onion.group.scale.setScalar(1);onion.group.rotation.set(0,lt*0.2,0);
  if(lane>0)spray(lt,c('הערפל')-0.2,V(0,0.5,0),{toward:V(0,1,0.1),push:1.0,speed:0.6,life:3});
  let p=V(0,0.0,11).lerp(V(4,1.2,8.5),E.inOut(lane));const l=V(0,0.0,0).lerp(V(1,1,0),E.inOut(lane));const d=cam(p,l);
  X.bl.forEach((lb,i)=>{const b=bars[i];lb.at3D(V(-4.6+b.scale.x+0.25,b.position.y,0),camera,W,H,prog(lt,ts[i],0.4)*(1-lane),0);lb.el.style.transform+=' translateX(50%)';});
  const tip=V(2.2,-1.13+2.0*h,0).project(camera);place(X.h23,(tip.x*0.5+0.5)*W+190,(-tip.y*0.5+0.5)*H);show(X.h23,prog(lt,c('כשני'),0.4)*(1-prog(lt,D-0.3,0.3)));
  gridFloor.position.y=-1.2;
  return d;
}
// EYE
{const c=(s,n=0)=>cue('eye',s,n);
 X.eL=[L('קרנית',{bg:'#2ec4b6'}),L('קצות עצבים',{bg:'#ffc93c'}),L('בלוטת דמעות',{bg:'#ff6b6b',fg:'#fff'})];
 K('eye',{words:[{text:'שוטפים',at:c('לשטוף')},{text:'החוצה',at:c('החוצה'),hl:'#2ec4b6'}],y:160,size:120,color:'#3a1410',shadow:'0 4px 20px rgba(255,255,255,.5)'}).o={out:SC.eye.D-0.3};
 X.brain=chip('← למוח','#0e1130','#f7f4ea',50);
}
function sEye(lt,D){const c=(s,n=0)=>cue('eye',s,n);env('skin');
  eye.group.visible=true;eye.group.position.set(0,0,0);eye.group.scale.setScalar(1.0);eye.group.rotation.set(0,Math.sin(lt*0.4)*0.15-0.25,0);
  const sig=prog(lt,c('מדווחים'),1.2);eye.cornea.material.emissive=eye.cornea.material.emissive||new THREE.Color();eye.cornea.material.opacity=0.18+0.25*Math.sin(Math.min(1,prog(lt,c('מגרה'),1.2))*Math.PI);
  gas.visible=lt<c('העצבים');gas.material.color.setHex(0xb8f07a);gas.material.emissive.setHex(0x7ac943);
  for(let i=0;i<gasN;i++){const gv=gasV[i];const tt=clamp((lt-gv.d*0.5)/1.6);const s=gv.s*0.9*(1-clamp((lt-2.6)/0.6));_m.compose(V(gv.x*4+1.5*(1-tt),gv.z*3+1.2*(1-tt),1.2+3*(1-tt)),_q,V(s,s,s));gas.setMatrixAt(i,_m);}gas.instanceMatrix.needsUpdate=true;
  const tr=prog(lt,c('בלוטות'),D-c('בלוטות'));tears[0].visible=tr>0;const tp=E.inExpo(tr);tears[0].scale.setScalar(0.25);
  tears[0].position.set(lerp(0.95,1.1,tp),lerp(0.75,-1.5,tp),0.8);tears[0].scale.setScalar(0.18);
  const d=cam(V(lerp(0.8,-0.2,E.inOut(prog(lt,0,D))),0.2,lerp(7.2,6.2,E.inOut(prog(lt,0,D)))),V(0.1,0,0));
  eye.group.updateMatrixWorld(true);
  X.eL[0].at3D(V(0,0.45,1.05).applyMatrix4(eye.group.matrixWorld),camera,W,H,prog(lt,c('בקרנית'),0.4)*(1-prog(lt,c('העצבים')-0.2,0.3)),-80);
  X.eL[1].at3D(V(-0.4,-0.3,1.0).applyMatrix4(eye.group.matrixWorld),camera,W,H,prog(lt,c('קצות'),0.4)*(1-prog(lt,c('והמוח')-0.2,0.3)),60);
  X.eL[2].at3D(eye.gland.getWorldPosition(V()),camera,W,H,prog(lt,c('בלוטות'),0.4)*(1-prog(lt,D-0.3,0.3)),-80);
  place(X.brain,520,260);show(X.brain,sig*(1-prog(lt,c('והמוח')+0.4,0.3)));
  return d;
}
// TEARS3
{const c=(s,n=0)=>cue('tears3',s,n);
 K('tears3',{words:[{text:'3',at:c('שלושה'),slam:true,color:'#0e1130'},{text:'סוגים',at:c('סוגים')},{text:'של',at:c('של')},{text:'דמעות',at:c('דמעות'),hl:'#ffc93c'}],y:150,size:120,color:'#0e1130',shadow:false}).o={out:c('דמעות',1)-0.2};
 X.tL=[['בסיס','מגינות כל הזמן'],['רפלקס','עשן, אבק, בצל'],['רגש','עדיין בחקירה']].map(([a,b])=>div('left:0;top:0;text-align:center;color:#0e1130',`<div style="font:900 74px Rubik">${a}</div><div style="font:500 42px Rubik;opacity:.85">${b}</div>`));
 X.ab=chip('יש בהן נוגדנים נגד חיידקים','#0e1130','#f7f4ea',46);
 K('tears3',{words:[{text:'דמעות',at:c('כלומר')+0.1},{text:'בצל',at:c('כלומר')+0.3},{text:'=',at:c('כלומר')+0.5},{text:'מערכת',at:c('השטיפה')},{text:'שטיפה',at:c('השטיפה')+0.15,hl:'#2ec4b6'}],y:150,size:110,color:'#0e1130',shadow:false}).o={out:SC.tears3.D-0.3};
}
function sTears(lt,D){const c=(s,n=0)=>cue('tears3',s,n);env('sky');
  const ts=[c('בסיס'),c('רפלקס'),c('רגש')];const fin=E.inOut(prog(lt,c('כלומר'),1.2));
  tears.forEach((m,i)=>{m.visible=true;const p=E.outExpo(prog(lt,c('שלושה')+i*0.15,0.8));
    const act=i===0?prog(lt,ts[0],0.4)*(1-prog(lt,ts[1],0.4)):i===1?prog(lt,ts[1],0.4)*(1-prog(lt,ts[2],0.4)):prog(lt,ts[2],0.4)*(1-prog(lt,c('כלומר'),0.4));
    const focus=i===1?fin:0;const s=(0.9+act*0.35+focus*0.6)*p*(1-(i!==1?fin:0));m.scale.setScalar(s);
    m.position.set(lerp((1-i)*2.6,0,i===1?fin:0),0.1+Math.sin(lt*1.5+i)*0.08,0);m.rotation.set(0,lt*0.6+i,0);});
  const d=cam(V(0,0.3,8.5),V(0,0.1,0));
  X.tL.forEach((el,i)=>{const sp=V((1-i)*2.6,-1.45,0).project(camera);place(el,(sp.x*0.5+0.5)*W,(-sp.y*0.5+0.5)*H);show(el,prog(lt,ts[i]-0.1,0.4)*(1-prog(lt,c('כלומר'),0.3)),{y:40});});
  place(X.ab,960,980);show(X.ab,prog(lt,c('נוגדנים'),0.4)*(1-prog(lt,c('והסוג'),0.3)));
  return d;
}
// TRAP
{const c=(s,n=0)=>cue('trap',s,n);
 K('trap',{words:[{text:'ולמה',at:c('ולמה')},{text:'הבצל',at:c('הבצל')},{text:'עושה',at:c('עושה')},{text:'את',at:c('את')},{text:'כל',at:c('כל')},{text:'זה?',at:c('זה'),hl:'#ffc93c'}],y:180,size:110}).o={out:c('רגע')};
 X.guess=div('left:0;top:0;text-align:center;color:#f7f4ea;text-shadow:0 8px 30px rgba(0,0,0,.5)','<div style="font:900 120px Rubik">נסו לנחש</div><div style="font:800 56px Rubik;margin-top:20px;background:#ffc93c;color:#0e1130;display:inline-block;padding:14px 40px;border-radius:999px">כתבו בתגובות</div><div class="cd" style="font:900 220px Rubik;color:#ffc93c;margin-top:20px"></div>');
 K('trap',{words:[{text:'מלכודת!',at:c('מלכודת'),slam:true,color:'#ff6b6b'}],y:200,size:200}).o={out:c('מי')-0.1,shakeAt:[c('מלכודת')]};
 K('trap',{words:[{text:'הבצל',at:c('הבצל',1)},{text:'מתגונן',at:c('מתגונן'),hl:'#ff6b6b'}],y:180,size:120}).o={out:c('אנחנו')-0.2};
 K('trap',{words:[{text:'רק',at:c('רק')},{text:'עם',at:c('עם')},{text:'סכין',at:c('סכין'),hl:'#ffc93c'}],y:180,size:120}).o={out:SC.trap.D-0.3};
}
function sTrap(lt,D){const c=(s,n=0)=>cue('trap',s,n);env('earth');soil.visible=true;shadowFloor.visible=true;shadowFloor.position.y=-1.04;
  onion.group.visible=true;onion.group.position.set(0,-0.05,0);onion.group.scale.setScalar(1);onion.group.rotation.set(0,lt*0.2,0);
  const bite=c('שנוגסים');teeth.visible=lt>bite-1.2&&lt<c('סכין')-0.1;const tz=E.outExpo(prog(lt,bite-1.2,0.8));
  teeth.position.set(0,0.35,lerp(6,1.35,tz));teeth.rotation.set(0.6,Math.PI,0);teeth.scale.setScalar(0.85);
  const chomp=Math.abs(Math.sin(Math.max(0,lt-bite+0.2)*9))*(lt>bite-0.2&&lt<bite+0.9?1:0);teeth.children.forEach(j=>{j.position.y=j.userData.s*(0.9-chomp*0.55);});
  gas.visible=lt>c('משחרר')-0.3;gas.material.color.setHex(0xb8f07a);gas.material.emissive.setHex(0x7ac943);
  for(let i=0;i<gasN;i++){const gv=gasV[i];const tt=Math.max(0,lt-c('משחרר')+0.3-gv.d*0.3);const s=tt>0?(1-clamp(tt/3))*gv.s*1.5:0;_m.compose(V(gv.x*2+Math.sin(tt*2+gv.w)*0.6*tt,0.6+tt*1.0,0.8+gv.z*2+tt*0.8),_q,V(s,s,s));gas.setMatrixAt(i,_m);}gas.instanceMatrix.needsUpdate=true;
  knife.visible=lt>c('סכין')-0.1;knife.scale.setScalar(1);knife.position.set(-1.6,lerp(3,0.6,E.outExpo(prog(lt,c('סכין')-0.1,0.6))),0.3);knife.rotation.set(0,Math.PI/2,0.1);
  const g=prog(lt,c('רגע'),0.4)*(1-prog(lt,c('כי')-0.1,0.3));place(X.guess,960,520);show(X.guess,g,{s:1});
  const cdT=c('כתבו');const k=Math.max(0,3-Math.floor((lt-cdT)/((c('כי')-cdT)/3)));X.guess.querySelector('.cd').textContent=lt>cdT&&k>0?String(k):'';
  fade.style.opacity=Math.max(+fade.style.opacity||0,g*0.55);
  const d=cam(V(lerp(3.5,1.5,E.inOut(prog(lt,0,D))),lerp(1.6,0.8,E.inOut(prog(lt,0,D))),lerp(7.5,5.2,E.inOut(prog(lt,0,D)))),V(0,0.2,0));hand(0.03,lt);
  return d;
}
// TIPS
{const c=(s,n=0)=>cue('tips',s,n);
 K('tips',{words:[{text:'מה',at:0.1},{text:'באמת',at:0.3},{text:'עוזר?',at:Math.max(0.5,c('עוזר')-0.3),hl:'#ffc93c'}],y:160,size:120}).o={out:c('סכין')-0.1};
}
function sTips(lt,D){const c=(s,n=0)=>cue('tips',s,n);env('kitchen');shadowFloor.visible=true;shadowFloor.position.y=-1.4;
  const ts=[c('סכין'),c('לחתוך'),c('בצל'),c('משקפי')];
  const gone=E.inExpo(prog(lt,ts[0]-0.7,0.6));onion.group.visible=board.visible=gone<1;onion.group.position.set(0,-gone*3,0);board.position.set(0,-1.24-gone*3,0);onion.group.rotation.set(0,lt*0.4,0);
  cards.forEach((m,i)=>{m.visible=true;const p=E.outExpo(prog(lt,ts[i]-0.2,0.9));m.position.set((1.5-i)*2.6,lerp(-4,0,p),0);m.visible=p>0.01;m.rotation.set(0,lerp(Math.PI,0,E.back(prog(lt,ts[i]-0.2,1.0)))+Math.sin(lt+i)*0.05,0);
    const act=i===3?prog(lt,ts[3],0.3):prog(lt,ts[i],0.3)*(1-prog(lt,ts[i+1],0.3));m.scale.setScalar(1+act*0.08);});
  const d=cam(V(0,0.3,lerp(11.5,10.6,E.inOut(prog(lt,0,D)))),V(0,0,0));
  return d;
}
// RECAP: four-step chain
{const c=(s,n=0)=>cue('recap',s,n);
 X.rL=['התא מחזיק מלכודת','הסכין מפעילה','ערפל מעיף גז','העין שוטפת'].map((t,i)=>div('left:0;top:0;text-align:center;color:#f7f4ea;text-shadow:0 6px 20px rgba(0,0,0,.6)',`<div style="font:900 90px Rubik;color:#ffc93c">${i+1}</div><div style="font:800 46px Rubik">${t}</div>`));
 K('recap',{words:[{text:'בקיצור',at:0.1,slam:true,color:'#ffc93c'}],y:180,size:150}).o={out:c('התאים')-0.15};
 K('recap',{words:[{text:'בונוס',at:c('ובונוס'),slam:true,color:'#ffc93c'}],y:180,size:150}).o={out:c('מדענים')};
 K('recap',{words:[{text:'בצל',at:c('בצל',1)},{text:'שלא',at:c('שלא')},{text:'מדמיע',at:c('מדמיע'),hl:'#2ec4b6'}],y:180,size:130}).o={out:SC.recap.D-0.3};
}
function sRecap(lt,D){const c=(s,n=0)=>cue('recap',s,n);env('grid');gridFloor.visible=true;
  const ts=[c('התאים'),c('הסכין'),c('ערפל'),c('והעין')];const bonus=E.inOut(prog(lt,c('ובונוס')-0.3,1.0));
  nodes.forEach((n,i)=>{n.visible=bonus<1;const p=0.45+0.55*E.outExpo(prog(lt,ts[i]-0.2,0.6));n.scale.setScalar(Math.max(0.001,p*E.outExpo(prog(lt,0.05+i*0.08,0.5))*(1-bonus)));n.position.set((1.5-i)*3,0.3,0);
    n.material.color.setHex(prog(lt,ts[i],0.2)>0?[0xb27dd0,0xcfd5e6,0x9bd86a,0x7fd3ff][i]:0x2b3370);});
  const grow=E.inOut(prog(lt,ts[0],ts[3]-ts[0]+0.3));chainLine.visible=grow>0&&bonus<1;chainLine.scale.set(1,Math.max(0.001,grow*9*(1-bonus)),1);chainLine.rotation.set(0,0,Math.PI/2);chainLine.position.set(4.5-grow*4.5,0.3,0);
  onion.group.visible=bonus>0;onion.group.position.set(0,0,0);onion.group.scale.setScalar(bonus);onion.group.rotation.set(0,lt*0.5,0);
  const trk=E.inOut(prog(lt,ts[0]-0.5,ts[3]-ts[0]+1));
  let p=V(lerp(4.5,-4.5,trk),1.2,6.5).lerp(V(0,0.4,6.5),bonus);const d=cam(p,V(lerp(4.5,-4.5,trk),0.2,0).lerp(V(0,0.2,0),bonus));
  X.rL.forEach((el,i)=>{const sp=V((1.5-i)*3,1.55,0).project(camera);place(el,(sp.x*0.5+0.5)*W,(-sp.y*0.5+0.5)*H);show(el,prog(lt,ts[i],0.4)*(1-bonus));});
  return d;
}
// END: call to action
{const c=(s,n=0)=>cue('end',s,n);
 X.bub=div('left:0;top:0;width:300px;height:300px;border-radius:50%;background:#ffc93c;display:flex;align-items:center;justify-content:center;font:900 190px Rubik;color:#0e1130;box-shadow:0 30px 80px rgba(0,0,0,.45)','?');
 K('end',{words:[{text:'יש',at:c('יש')},{text:'לכם',at:c('לכם')},{text:'שאלה',at:c('שאלה'),color:'#ffc93c'},{text:'טובה?',at:c('טובה'),color:'#ffc93c'}],y:620,size:130}).o={out:c('ובפרק')-0.2};
 X.cm=div('left:0;top:0;width:900px;padding:34px 44px;border-radius:32px;background:#f7f4ea;color:#0e1130;box-shadow:0 20px 60px rgba(0,0,0,.4)','<div style="font:800 40px Rubik;opacity:.6">התגובה שלכם</div><div class="ty" style="font:700 54px Rubik;margin-top:12px;min-height:64px"></div>');
 X.fb=div('left:0;top:0;padding:26px 70px;border-radius:999px;background:#ff3b3b;color:#fff;font:900 64px Rubik;box-shadow:0 20px 50px rgba(0,0,0,.4)','עקבו');
 X.nx=div('left:0;top:0;text-align:center;color:#0e1130','<div style="font:800 52px Rubik;opacity:.75">בפרק הבא</div><div style="font:900 110px Rubik">למה השמיים כחולים?</div>');
 X.sky=div('left:0;top:0;width:1920px;height:1080px;background:linear-gradient(#7fc4ff,#d9efff)');UI.prepend(X.sky);
}
function sEnd(lt,D){const c=(s,n=0)=>cue('end',s,n);env('brand');
  const pb=E.outExpo(prog(lt,0,0.8));const nxt=prog(lt,c('ובפרק')-0.4,0.8);
  X.bub.style.visibility=nxt<1?'visible':'hidden';X.bub.style.transform=`translate(810px,${lerp(120,260,pb)}px) scale(${E.back(prog(lt,0,0.8))}) rotate(${Math.sin(lt*2)*4}deg)`;
  const cm=prog(lt,c('כתבו')-0.2,0.5)*(1-prog(lt,c('ובפרק')-0.4,0.3));place(X.cm,960,800);show(X.cm,cm,{y:60,s:1});
  const txt='למה חתולים מגרגרים?';const k=Math.floor(clamp((lt-c('כתבו'))/1.6)*txt.length);X.cm.querySelector('.ty').textContent=txt.slice(0,k)+(lt%0.8<0.4&&cm>0?'|':'');
  const fb=prog(lt,c('ותעקבו')-0.2,0.5)*(1-prog(lt,c('ובפרק')-0.4,0.3));place(X.fb,1500,420);show(X.fb,fb);
  const press=prog(lt,c('תפספסו'),0.25);if(press>0&&press<1)X.fb.style.transform+=` scale(${1-Math.sin(press*Math.PI)*0.12})`;X.fb.textContent=press>=1?'במעקב ✓':'עקבו';X.fb.style.background=press>=1?'#5a607f':'#ff3b3b';
  X.sky.style.visibility=nxt>0?'visible':'hidden';X.sky.style.clipPath=`circle(${nxt*140}% at 50% 50%)`;
  place(X.nx,960,540);show(X.nx,prog(lt,c('הבא',1),0.5)*(1-prog(lt,D-0.6,0.4)),{y:50});
  return cam(V(0,0,10),V(0,0,0));
}
// ---------- timeline ----------
const SCENES={hook:sHook,zoom:sZoom,cell:sCell,knife:sKnife,enzyme2:sEnz2,molecule:sMol,mist:sMist,speed:sSpeed,eye:sEye,tears3:sTears,trap:sTrap,tips:sTips,recap:sRecap,end:sEnd};
const allDom=()=>Object.values(X).flatMap(v=>Array.isArray(v)?v:[v]).map(v=>v.el||v.l?.el||v).filter(e=>e&&e.style);
window.__duration=TL.total;
window.__render=(t)=>{
  let cur=TL.scenes[0];for(const s of TL.scenes)if(t>=s.start)cur=s;const lt=t-cur.start;
  roots.forEach(o=>o.visible=false);board.position.set(0,-1.24,0);knife.scale.setScalar(1);onion.group.scale.setScalar(1);cells.mat.opacity=0.86;cells.group.scale.setScalar(1);cells.group.position.set(0,0,0);cells.group.rotation.set(0,0,0);
  allDom().forEach(e=>{e.style.visibility='hidden';});for(const k of Object.values(X).flat())if(k&&k.l)k.l.place(0,0,0);
  fade.style.opacity=0;dust.visible=true;
  for(const [id,arr] of Object.entries(T))arr.forEach(k=>{if(id!==cur.id)k.update(-5);else{let sh=0;for(const a of k.o?.shakeAt||[])sh=Math.max(sh,prog(lt,a,0.08)*(1-prog(lt,a+0.1,0.3)));k.update(lt,{out:k.o?.out??null,shake:sh});}});
  const f=SCENES[cur.id](lt,cur.D);
  if(bokeh)bokeh.uniforms.focus.value=f;
  // cut flash on every scene start except the continuous ones
  const cont={zoom:1,cell:1,knife:1};const fl=cont[cur.id]?0:(1-prog(lt,0,0.18))*0.35;flash.style.opacity=fl;
  const fo=Math.max(1-prog(t,0,0.5),prog(t,TL.total-0.9,0.9));fade.style.opacity=Math.max(+fade.style.opacity,fo);
  composer.render();
  if(Q.get('finish')==='1')renderer.getContext().finish();
};
window.__ready=true;
