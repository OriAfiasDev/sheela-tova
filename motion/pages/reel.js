import { THREE, PAL, makeStage, softSprite, KText, Label, E, prog, lerp, clamp, noise1, fadeBlack } from '../lib/core.js';
import { makeOnion, makeCutFace, makeKnife, makeCellField, makeMolecule } from '../lib/assets.js';
await document.fonts.load('900 100px Rubik'); await document.fonts.load('800 40px Rubik'); await document.fonts.ready;
const S=makeStage({bloom:0.3});
const {scene,camera,composer,bokeh,W,H}=S;
// lights: key, rim, fill
const key=new THREE.DirectionalLight(0xfff1e0,1.7);key.position.set(3,5,4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=6;scene.add(key);
const rim=new THREE.DirectionalLight(0x8fa8ff,2.4);rim.position.set(-4,2,-5);scene.add(rim);
const fill=new THREE.HemisphereLight(0x8090ff,0x120a20,0.6);scene.add(fill);
// floor (reflective dark)
const floor=new THREE.Mesh(new THREE.CircleGeometry(12,64),new THREE.ShadowMaterial({opacity:0.55}));floor.rotation.x=-Math.PI/2;floor.position.y=-1.13;floor.receiveShadow=true;scene.add(floor);
// background bokeh dust
const dustGeo=new THREE.BufferGeometry();const N=70;const dp=new Float32Array(N*3);let sd=11;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
for(let i=0;i<N;i++){dp[i*3]=(rnd()-0.5)*40;dp[i*3+1]=(rnd()-0.3)*18;dp[i*3+2]=-6-rnd()*25;}
dustGeo.setAttribute('position',new THREE.BufferAttribute(dp,3));
const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({map:softSprite('#7f8cff'),size:3.2,transparent:true,opacity:0.16,depthWrite:false,blending:THREE.AdditiveBlending}));scene.add(dust);
// onion + halves
const onion=makeOnion();scene.add(onion.group);
const leftHalf=new THREE.Group(),rightHalf=new THREE.Group();
const lm=new THREE.Mesh(onion.geo,onion.mat());lm.material.clippingPlanes=[new THREE.Plane(new THREE.Vector3(-1,0,0),0)];lm.castShadow=true;
const rm=new THREE.Mesh(onion.geo,onion.mat());rm.material.clippingPlanes=[new THREE.Plane(new THREE.Vector3(1,0,0),0)];rm.castShadow=true;
const capL=makeCutFace();capL.rotation.y=Math.PI/2;capL.position.x=0.001;leftHalf.add(lm,capL);
const capR=makeCutFace();capR.rotation.y=-Math.PI/2;capR.position.x=-0.001;rightHalf.add(rm,capR);
scene.add(leftHalf,rightHalf);
const LP=new THREE.Plane(new THREE.Vector3(-1,0,0),0), RP=new THREE.Plane(new THREE.Vector3(1,0,0),0);
function syncClip(){leftHalf.updateMatrixWorld(true);rightHalf.updateMatrixWorld(true);
  lm.material.clippingPlanes[0].copy(LP).applyMatrix4(leftHalf.matrixWorld);rm.material.clippingPlanes[0].copy(RP).applyMatrix4(rightHalf.matrixWorld);}
const knife=makeKnife();scene.add(knife);
// mist droplets
const DN=420;const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(0.025,10,8),new THREE.MeshPhysicalMaterial({color:0xcdf2a8,emissive:0x9bd86a,emissiveIntensity:1.4,roughness:0.1,transparent:true,opacity:0.95}),DN);
const dv=[];for(let i=0;i<DN;i++){const a=rnd()*Math.PI*2,e=0.2+rnd()*1.1;dv.push({v:new THREE.Vector3(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)).multiplyScalar(2+rnd()*5),d:rnd()*0.6,s:0.6+rnd()*1.4});}
scene.add(drops);
// cells, molecule
const cells=makeCellField();scene.add(cells.group);
const mol=makeMolecule();scene.add(mol.group);
// text
const k1=new KText({words:[{text:'הבצל',at:0.5,slam:true,dur:0.5},{text:'יורה',at:1.35,slam:true,dur:0.45},{text:'עליכם.',at:2.1,hl:'#ff6b6b',stagger:0.05}],y:470,size:190});
const k2=new KText({words:[{text:'40',at:4.0,mode:'pop',color:'#ffc93c'},{text:'מטר',at:4.35},{text:'בשנייה',at:4.55}],y:700,size:96,weight:800});
const k3=new KText({words:[{text:'אלפי',at:2.6},{text:'תאים',at:2.85,hl:'#2ec4b6'}],y:170,size:110});
const k4=new KText({words:[{text:'שאלה',at:5.25,slam:true},{text:'טובה',at:5.5,slam:true,color:'#ffc93c'}],y:700,size:170});
const bub=document.createElement('div');bub.style.cssText='position:absolute;left:0;top:0;border-radius:50%;background:#ffc93c;display:flex;align-items:center;justify-content:center;font:900 10px Rubik;color:#0e1130;transform-origin:50% 50%;opacity:0;box-shadow:0 30px 80px rgba(0,0,0,.45)';
const tail=document.createElement('div');tail.style.cssText='position:absolute;width:28%;height:28%;background:#ffc93c;left:12%;bottom:2%;transform:rotate(35deg) skewX(12deg);border-radius:0 0 0 18%;z-index:-1';
const qm=document.createElement('span');qm.textContent='?';bub.append(tail,qm);document.getElementById('ui').appendChild(bub);
const labels=[new Label('פחמן',{bg:'#3b4058',fg:'#f7f4ea'}),new Label('גופרית'),new Label('חמצן',{bg:'#ff6b6b'})];
const knifeLabel=new Label('פי 2 משיעול',{bg:'#ff6b6b',size:34});
window.__duration=27.5;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function shot(t){ // returns which shot and local time
  if(t<6.5)return['s1',t];if(t<13)return['s2',t-6.5];if(t<19.5)return['s3',t-13];return['s4',t-19.5];
}
window.__render=(t)=>{
  const [sid,lt]=shot(t);
  onion.group.visible=leftHalf.visible=rightHalf.visible=knife.visible=drops.visible=cells.group.visible=mol.group.visible=floor.visible=false;
  let focus=6;
  dust.rotation.y=t*0.01;
  if(sid==='s1'){
    // dark hero: onion in deep background, text slams, then burst of mist toward camera
    onion.group.visible=drops.visible=floor.visible=true;
    onion.group.position.set(0,0,0);onion.group.rotation.y=t*0.25;
    const push=E.inOut(prog(lt,0,6.5));
    camera.position.set(lerp(0.6,0.2,push),lerp(0.3,0.15,push),lerp(9.5,6.2,push));camera.lookAt(0,0.1,0);
    focus=lerp(3.5,5.9,E.inOut(prog(lt,2.8,1.2)));
    const m=new THREE.Matrix4();const burst=prog(lt,2.9,3.6);
    for(let i=0;i<DN;i++){const d=dv[i];const tt=Math.max(0,lt-2.9-d.d*0.5);
      const p=d.v.clone().multiplyScalar(tt*0.9);p.z+=tt*3.2*d.s;p.y+=0.6-tt*tt*0.4;
      const sc=tt>0?(1-clamp(tt/3.2))*d.s:0;m.compose(p,new THREE.Quaternion(),V(sc,sc,sc*3));drops.setMatrixAt(i,m);}
    drops.instanceMatrix.needsUpdate=true;
    k1.update(lt,{out:3.3,shake:prog(lt,0.5,0.15)*(1-prog(lt,0.7,0.3))+prog(lt,1.35,0.15)*(1-prog(lt,1.55,0.3))});
    k2.update(lt,{out:6.0});
    knifeLabel.place(960,820,prog(lt,4.9,0.4)*(1-prog(lt,6.0,0.3)));
    const n=Math.round(40*E.out(prog(lt,4.0,1.0)));k2.words[0].letters.forEach((l,i)=>l.textContent=String(n).padStart(2,' ')[i]??'');
  } else { k1.update(-1);k2.update(-1);knifeLabel.place(0,0,0); }
  if(sid==='s2'){
    // onion hero, knife slices, halves part, push into rings
    floor.visible=knife.visible=true;
    const split=E.inOut(prog(lt,2.6,1.6));
    const whole=lt<2.55;onion.group.visible=whole;leftHalf.visible=rightHalf.visible=!whole;
    onion.group.rotation.y=0;onion.group.position.set(0,0,0);
    leftHalf.position.set(-split*0.9,0,0);leftHalf.rotation.z=split*0.06;
    rightHalf.position.set(split*3.2,0,-split*2.5);rightHalf.rotation.z=-split*0.2;syncClip();
    const kd=E.inOut(prog(lt,1.2,1.3));knife.position.set(-0.9,lerp(2.6,-0.9,kd),0);knife.rotation.set(0,Math.PI/2,lerp(-0.15,0,kd));
    knife.visible=lt<3.2;
    const orbit=E.inOut(prog(lt,0,6.5));
    const a=lerp(0.9,1.55,orbit);const r=lerp(6.0,1.7,E.inExpo(prog(lt,4.2,2.3))*0.85+orbit*0.15);
    camera.position.set(Math.sin(a)*r-split*0.9,lerp(1.2,0.25,orbit),Math.cos(a)*r);
    camera.lookAt(-split*0.9,0.1,0);
    camera.position.x+=noise1(t*0.7,3)*0.03;camera.position.y+=noise1(t*0.6,4)*0.03;
    focus=camera.position.distanceTo(V(-split*0.9,0,0));
  }
  if(sid==='s3'){
    // match cut: ring center becomes a cell; pull back to the field
    cells.group.visible=true;
    const pull=E.outExpo(prog(lt,0,4.5));
    camera.position.set(lerp(0.15,-1.5,pull),lerp(0.0,-1.2,pull),lerp(0.7,6.5,pull));
    camera.lookAt(lerp(0.15,0.4,pull),lerp(0,0.2,pull),0);
    cells.group.rotation.set(-0.35*pull,0.25*pull,0);
    focus=lerp(0.7,5.5,pull);
    k3.update(lt,{out:5.9});
  } else k3.update(-1);
  if(sid==='s4'){
    const intro=E.outExpo(prog(lt,0,1.6));
    const sAtom=mol.atoms.find(a=>a.el==='S').mesh;
    mol.group.visible=lt<4.9;
    mol.group.rotation.set(0.25,Math.sin(lt*0.55)*0.55,0.05);mol.group.scale.setScalar(lerp(0.2,1,intro));mol.group.position.set(0,0,0);
    mol.group.updateMatrixWorld(true);const sp=sAtom.getWorldPosition(V(0,0,0));
    const dv0=prog(lt,3.5,1.38);const dive=dv0*dv0*dv0;
    const base=V(0,0.6,9);const tgt=sp.clone().add(V(0,0.05,0.78));
    camera.position.copy(base.clone().lerp(tgt,dive));camera.lookAt(V(0,0,0).lerp(sp,Math.min(1,dive*1.6)));
    focus=camera.position.distanceTo(dive>0.3?sp:mol.group.position);
    const names=['C','S','O'];
    labels.forEach((lb,i)=>{const at=mol.atoms.find(a=>a.el===names[i]);const wp=at.mesh.getWorldPosition(V(0,0,0));
      lb.at3D(wp,camera,W,H,prog(lt,1.4+i*0.5,0.4)*(1-prog(lt,3.5,0.3)),[-90,90,-90][i]);});
    // match cut: yellow sulfur fills frame -> becomes the logo bubble
    const m=prog(lt,4.9,0.75);const sz=lerp(2600,300,E.outExpo(m));
    bub.style.opacity=lt>=4.9?1:0;bub.style.width=bub.style.height=sz+'px';
    bub.style.transform=`translate(${960-sz/2}px,${lerp(540,380,E.outExpo(m))-sz/2}px) rotate(${lerp(-20,0,E.back(m))}deg)`;
    qm.style.fontSize=(sz*0.62)+'px';qm.style.opacity=prog(lt,5.0,0.3);tail.style.opacity=prog(lt,5.2,0.2);
    k4.update(lt,{shake:prog(lt,5.25,0.12)*(1-prog(lt,5.4,0.25))});
  } else { labels.forEach(l=>l.place(0,0,0)); k4.update(-1); bub.style.opacity=0; }
  if(bokeh){bokeh.uniforms.focus.value=focus;}
  fadeBlack(t,[[0,0.6,-1],[26.6,0.8,1]]);
  composer.render();
};
window.__ready=true;
