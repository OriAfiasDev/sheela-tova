// More procedural assets for episode 001 (cell, tube, eye, tears, trophy, cards, board, teeth).
import { THREE, PAL } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const phys=(o)=>new THREE.MeshPhysicalMaterial(o);
let seed=21; export const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
export function woodBoard(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d');
  g.fillStyle='#b77b47';g.fillRect(0,0,1024,512);
  for(let i=0;i<140;i++){const y=rnd()*512;g.strokeStyle=`rgba(${90+rnd()*40},${50+rnd()*25},${20+rnd()*15},${0.15+rnd()*0.3})`;g.lineWidth=1+rnd()*3;
    g.beginPath();g.moveTo(0,y);for(let x=0;x<=1024;x+=32)g.lineTo(x,y+Math.sin(x*0.01+i)*4+Math.sin(x*0.003)*8);g.stroke();}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new RoundedBoxGeometry(6,0.22,3.4,4,0.08),phys({map:t,roughness:0.55,clearcoat:0.2}));m.receiveShadow=true;m.castShadow=true;return m;
}
export function makeCell(){ // a big glassy plant cell with a sulfur vacuole and enzyme cytoplasm
  const g=new THREE.Group();
  const wallGeo=new THREE.SphereGeometry(1,64,40);wallGeo.scale(1.6,1.0,0.75);
  const wall=new THREE.Mesh(wallGeo,phys({color:0xc79be0,roughness:0.2,transmission:0,transparent:true,opacity:0.35,clearcoat:1,side:THREE.DoubleSide,depthWrite:false}));
  const rimGeo=wallGeo.clone();const rim=new THREE.Mesh(rimGeo,new THREE.MeshBasicMaterial({color:0x7d3fa0,side:THREE.BackSide,transparent:true,opacity:0.5}));rim.scale.setScalar(1.025);
  const vac=new THREE.Mesh(new THREE.SphereGeometry(0.62,48,32),phys({color:0xf6e08a,roughness:0.15,transparent:true,opacity:0.5,clearcoat:1,depthWrite:false}));vac.position.set(0.55,0,0);
  const vacM=new THREE.Mesh(new THREE.SphereGeometry(0.64,48,32),new THREE.MeshBasicMaterial({color:0xc9a23a,side:THREE.BackSide,transparent:true,opacity:0.6}));vac.add(vacM);
  const sulf=new THREE.InstancedMesh(new THREE.SphereGeometry(0.055,14,10),new THREE.MeshStandardMaterial({color:PAL.yel,emissive:PAL.yel,emissiveIntensity:0.9}),40);
  const sp=[];for(let i=0;i<40;i++){const v=new THREE.Vector3(rnd()-0.5,rnd()-0.5,rnd()-0.5).normalize().multiplyScalar(Math.cbrt(rnd())*0.5);sp.push(v.add(new THREE.Vector3(0.55,0,0)));}
  const enzGeo=scissorsGeometry();
  const enz=new THREE.InstancedMesh(enzGeo,new THREE.MeshStandardMaterial({color:PAL.teal,emissive:PAL.teal,emissiveIntensity:0.45,roughness:0.3}),14);
  const ep=[];for(let i=0;i<14;i++){ep.push(new THREE.Vector3(-0.55+(rnd()-0.5)*1.0,(rnd()-0.5)*1.1,(rnd()-0.5)*0.6));}
  const nuc=new THREE.Mesh(new THREE.SphereGeometry(0.22,32,24),phys({color:0x8e5bb0,roughness:0.3,clearcoat:1}));nuc.position.set(-0.9,0.35,0.1);
  g.add(rim,wall,vac,sulf,enz,nuc);
  return {group:g,wall,rim,vac,sulf,sp,enz,ep,nuc};
}
export function scissorsGeometry(){ // two crossed blades, reads as "tiny scissors"
  const a=new THREE.BoxGeometry(0.2,0.035,0.02);const b=a.clone();
  a.rotateZ(0.5);b.rotateZ(-0.5);const r=new THREE.TorusGeometry(0.03,0.012,8,16);const r2=r.clone();r.translate(-0.09,-0.05,0);r2.translate(-0.09,0.05,0);
  return mergeGeos([a,b,r,r2]);
}
function mergeGeos(list){ // minimal merge for non-indexed use
  const geos=list.map(g=>g.index?g.toNonIndexed():g);let n=0;geos.forEach(g=>n+=g.attributes.position.count);
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3);let o=0;
  for(const g of geos){pos.set(g.attributes.position.array,o*3);nor.set(g.attributes.normal.array,o*3);o+=g.attributes.position.count;}
  const m=new THREE.BufferGeometry();m.setAttribute('position',new THREE.BufferAttribute(pos,3));m.setAttribute('normal',new THREE.BufferAttribute(nor,3));return m;
}
export function glueTube(color){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(0.22,0.22,1.1,32),phys({color,roughness:0.35,clearcoat:0.8,metalness:0.1}));
  const crimp=new THREE.Mesh(new THREE.BoxGeometry(0.46,0.08,0.1),phys({color:0xd8dce6,metalness:1,roughness:0.25}));crimp.position.y=-0.58;
  const neck=new THREE.Mesh(new THREE.CylinderGeometry(0.06,0.22,0.22,32),phys({color,roughness:0.35,clearcoat:0.8}));neck.position.y=0.66;
  const tip=new THREE.Mesh(new THREE.CylinderGeometry(0.025,0.05,0.2,16),phys({color:0xf7f4ea,roughness:0.4}));tip.position.y=0.87;
  g.add(body,crimp,neck,tip);return g;
}
export function testTube(){
  const g=new THREE.Group();
  const pts=[];for(let i=0;i<=10;i++){const a=i/10*Math.PI/2;pts.push(new THREE.Vector2(Math.sin(a)*0.42,-1.6+(1-Math.cos(a))*0.42-0.42+0.42));}
  pts.push(new THREE.Vector2(0.42,1.5),new THREE.Vector2(0.47,1.56),new THREE.Vector2(0.44,1.6));
  const glass=new THREE.Mesh(new THREE.LatheGeometry(pts,64),phys({color:0x9fd0ff,roughness:0.05,transparent:true,opacity:0.32,clearcoat:1,side:THREE.DoubleSide,depthWrite:false}));
  const edge=new THREE.Mesh(new THREE.LatheGeometry(pts,64),new THREE.MeshBasicMaterial({color:0x2b3a67,side:THREE.BackSide,transparent:true,opacity:0.55}));edge.scale.set(1.03,1.0,1.03);g.add(edge);
  const liquid=new THREE.Mesh(new THREE.CylinderGeometry(0.39,0.39,1,48),phys({color:0xffd166,roughness:0.1,transparent:true,opacity:0.85,clearcoat:1}));
  liquid.scale.y=0.001;liquid.position.y=-1.55;
  const rack=new THREE.Mesh(new RoundedBoxGeometry(1.6,0.25,1.0,4,0.06),phys({color:0x2b3a67,roughness:0.5}));rack.position.y=-1.15;
  g.add(liquid,glass,rack);return {group:g,glass,liquid};
}
export function makeEye(){
  const g=new THREE.Group();
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,64,48),phys({color:0xfbf6f0,roughness:0.35,clearcoat:0.5}));
  const veinCv=document.createElement('canvas');veinCv.width=1024;veinCv.height=512;const vg=veinCv.getContext('2d');vg.fillStyle='#fbf6f0';vg.fillRect(0,0,1024,512);
  for(let i=0;i<26;i++){vg.strokeStyle=`rgba(200,60,60,${0.15+rnd()*0.25})`;vg.lineWidth=1+rnd()*2;vg.beginPath();let x=rnd()*1024,y=rnd()<0.5?0:512;vg.moveTo(x,y);for(let k=0;k<8;k++){x+=(rnd()-0.5)*60;y+=(y<256?1:-1)*20;vg.lineTo(x,y);}vg.stroke();}
  const vt=new THREE.CanvasTexture(veinCv);vt.colorSpace=THREE.SRGBColorSpace;ball.material.map=vt;
  const irisCv=document.createElement('canvas');irisCv.width=irisCv.height=512;const ig=irisCv.getContext('2d');
  const gr=ig.createRadialGradient(256,256,60,256,256,250);gr.addColorStop(0,'#1d6f6a');gr.addColorStop(0.55,'#2ec4b6');gr.addColorStop(0.95,'#0f4a47');gr.addColorStop(1,'rgba(0,0,0,0)');
  ig.fillStyle=gr;ig.beginPath();ig.arc(256,256,250,0,7);ig.fill();
  for(let i=0;i<180;i++){const a=rnd()*Math.PI*2;ig.strokeStyle=`rgba(255,255,255,${0.05+rnd()*0.15})`;ig.beginPath();ig.moveTo(256+Math.cos(a)*90,256+Math.sin(a)*90);ig.lineTo(256+Math.cos(a)*240,256+Math.sin(a)*240);ig.stroke();}
  ig.fillStyle='#05080c';ig.beginPath();ig.arc(256,256,88,0,7);ig.fill();
  const it=new THREE.CanvasTexture(irisCv);it.colorSpace=THREE.SRGBColorSpace;
  const iris=new THREE.Mesh(new THREE.SphereGeometry(1.004,64,32,0,Math.PI*2,0,0.52),new THREE.MeshStandardMaterial({map:it,transparent:true,roughness:0.35}));iris.rotation.x=Math.PI/2;
  {const uv=iris.geometry.attributes.uv,pos=iris.geometry.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);uv.setXY(i,0.5+x/1.0,0.5+z/1.0);}}
  const cornea=new THREE.Mesh(new THREE.SphereGeometry(0.62,48,32,0,Math.PI*2,0,Math.PI/2.6),phys({color:0xffffff,roughness:0.0,transparent:true,opacity:0.18,clearcoat:1,depthWrite:false}));
  cornea.rotation.x=Math.PI/2;cornea.position.z=0.55;
  const gland=new THREE.Mesh(new THREE.SphereGeometry(0.28,32,24),phys({color:0xf08fa0,roughness:0.5,sheen:1,sheenColor:new THREE.Color(0xffd0d8)}));gland.scale.set(1.1,0.6,0.6);gland.position.set(0.8,0.78,0.35);
  g.add(ball,iris,cornea,gland);return {group:g,iris,cornea,gland};
}
export function tearGeometry(){
  const pts=[];for(let i=0;i<=40;i++){const u=i/40;const a=u*Math.PI;const r=Math.sin(a)*(1-u*0.0)*Math.pow(Math.sin(a/2),1.2)*0.62;pts.push(new THREE.Vector2(Math.max(0,r),-Math.cos(a)*0.9));}
  const g=new THREE.LatheGeometry(pts,64);g.rotateZ(Math.PI);g.computeVertexNormals();return g;
}
export function makeTear(color=0x7fd3ff){
  return new THREE.Mesh(tearGeometry(),phys({color,roughness:0.05,clearcoat:1,transparent:true,opacity:0.75,ior:1.33,envMapIntensity:1.2}));
}
export function makeTrophy(){
  const pts=[[0,-1.0],[0.55,-1.0],[0.55,-0.9],[0.2,-0.85],[0.12,-0.5],[0.1,-0.1],[0.2,0.05],[0.55,0.25],[0.68,0.6],[0.72,1.0],[0.66,1.02]].map(([x,y])=>new THREE.Vector2(x,y));
  const m=new THREE.Mesh(new THREE.LatheGeometry(pts,64),phys({color:0xffc93c,metalness:1,roughness:0.22,clearcoat:1}));
  const h1=new THREE.Mesh(new THREE.TorusGeometry(0.28,0.05,12,32,Math.PI),m.material);h1.position.set(0.72,0.55,0);h1.rotation.z=-Math.PI/2;
  const h2=h1.clone();h2.position.x=-0.72;h2.rotation.z=Math.PI/2;
  const g=new THREE.Group();g.add(m,h1,h2);return g;
}
export function textCard(lines,{w=2.2,h=2.8,bg='#f7f4ea',fg='#0e1130',accent='#ffc93c',icon=null}={}){
  const cv=document.createElement('canvas');cv.width=720;cv.height=920;const g=cv.getContext('2d');
  g.fillStyle=bg;g.fillRect(0,0,720,920);g.fillStyle=accent;g.fillRect(0,0,720,26);
  if(icon)icon(g,360,330);
  g.direction='rtl';g.textAlign='center';g.fillStyle=fg;
  lines.forEach((l,i)=>{g.font=`${i?700:900} ${i?60:104}px Rubik`;g.fillText(l,360,660+i*100);});
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const box=new THREE.Mesh(new RoundedBoxGeometry(w,h,0.08,4,0.08),[0,1,2,3].map(()=>phys({color:bg,roughness:0.4})).concat([new THREE.MeshStandardMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0.55,roughness:0.5}),phys({color:bg,roughness:0.4})]));
  box.castShadow=true;return box;
}
export const ICONS={
  knife:(g,x,y)=>{g.save();g.translate(x,y);g.rotate(-0.5);g.fillStyle='#c9d1de';g.beginPath();g.moveTo(-200,-30);g.lineTo(120,-30);g.lineTo(120,30);g.quadraticCurveTo(-120,40,-200,-30);g.fill();g.fillStyle='#5a3a28';g.fillRect(120,-24,130,48);g.restore();},
  slow:(g,x,y)=>{g.strokeStyle='#2ec4b6';g.lineWidth=26;g.lineCap='round';g.beginPath();g.arc(x,y,150,Math.PI*0.75,Math.PI*2.25);g.stroke();g.beginPath();g.moveTo(x,y);g.lineTo(x+80,y-70);g.stroke();g.fillStyle='#0e1130';g.beginPath();g.arc(x,y,22,0,7);g.fill();},
  cold:(g,x,y)=>{g.strokeStyle='#4aa8ff';g.lineWidth=22;g.lineCap='round';for(let k=0;k<6;k++){const a=k*Math.PI/3;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*170,y+Math.sin(a)*170);g.stroke();
    for(const s of [-1,1]){g.beginPath();g.moveTo(x+Math.cos(a)*100,y+Math.sin(a)*100);g.lineTo(x+Math.cos(a)*100+Math.cos(a+s*0.8)*55,y+Math.sin(a)*100+Math.sin(a+s*0.8)*55);g.stroke();}}},
  goggles:(g,x,y)=>{g.strokeStyle='#ff6b6b';g.lineWidth=30;g.beginPath();g.moveTo(x-260,y);g.lineTo(x+260,y);g.stroke();g.fillStyle='#7fd3ff';g.strokeStyle='#0e1130';g.lineWidth=18;
    for(const s of [-1,1]){g.beginPath();g.ellipse(x+s*110,y,95,75,0,0,7);g.fill();g.stroke();}g.beginPath();g.moveTo(x-20,y);g.lineTo(x+20,y);g.stroke();},
};
export function makeTeeth(){
  const g=new THREE.Group();const mat=phys({color:0xfffaf0,roughness:0.3,clearcoat:0.6});const gum=phys({color:0xe0607a,roughness:0.6});
  for(const s of [1,-1]){const jaw=new THREE.Group();
    const gm=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.12,16,48,Math.PI),gum);gm.rotation.x=Math.PI/2;jaw.add(gm);
    for(let i=0;i<9;i++){const a=i/8*Math.PI;const tooth=new THREE.Mesh(new THREE.ConeGeometry(0.13,0.42,12),mat);tooth.position.set(Math.cos(a)*1.1,-s*0.25,Math.sin(a)*1.1);tooth.rotation.x=s>0?Math.PI:0;jaw.add(tooth);}
    jaw.position.y=s*0.9;jaw.userData.s=s;g.add(jaw);}
  return g;
}
export function heightRuler(){
  const g=new THREE.Group();const m=phys({color:0xf7f4ea,roughness:0.5});
  const bar=new THREE.Mesh(new THREE.BoxGeometry(0.06,3,0.06),m);bar.position.y=1.5;g.add(bar);
  for(let i=0;i<=10;i++){const t=new THREE.Mesh(new THREE.BoxGeometry(i%5?0.18:0.32,0.03,0.04),m);t.position.set(0.1,i*0.3,0);g.add(t);}
  return g;
}
