// Procedural 3D assets for the onion episode.
import { THREE, PAL } from './core.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const ONION_KEYS=[[0.0,-1.02],[0.18,-1.0],[0.42,-0.93],[0.72,-0.74],[0.93,-0.45],[1.0,-0.1],[0.96,0.22],[0.82,0.5],[0.6,0.74],[0.36,0.92],[0.18,1.08],[0.09,1.3],[0.05,1.52],[0.0,1.62]];
export const ONION_PROFILE=(()=>{const c=new THREE.SplineCurve(ONION_KEYS.map(([r,y])=>new THREE.Vector2(r,y)));return c.getPoints(96).map(p=>[Math.max(0,p.x),p.y]);})();
function veinTexture(){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512;const g=cv.getContext('2d');
  const gr=g.createLinearGradient(0,0,0,512);gr.addColorStop(0,'#d7a9e6');gr.addColorStop(0.2,'#9b52b8');gr.addColorStop(0.6,'#7a3896');gr.addColorStop(1,'#b98aa8');
  g.fillStyle=gr;g.fillRect(0,0,1024,512);
  let s=7;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  for(let i=0;i<90;i++){const x=rnd()*1024,w=1+rnd()*3;g.strokeStyle=`rgba(${90+rnd()*40},${40+rnd()*30},${110+rnd()*40},${0.25+rnd()*0.35})`;g.lineWidth=w;
    g.beginPath();g.moveTo(x,0);for(let y=0;y<=512;y+=32)g.lineTo(x+Math.sin(y*0.02+i)*6,y);g.stroke();}
  for(let i=0;i<30;i++){const x=rnd()*1024;g.strokeStyle='rgba(255,240,255,0.18)';g.lineWidth=2;g.beginPath();g.moveTo(x,0);g.lineTo(x+4,512);g.stroke();}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=8;return t;
}
export function makeOnion(){
  const pts=ONION_PROFILE.map(([r,y])=>new THREE.Vector2(r,y));
  const geo=new THREE.LatheGeometry(pts,128); geo.computeVertexNormals();
  const mat=()=>new THREE.MeshPhysicalMaterial({map:veinTexture(),roughness:0.45,clearcoat:0.45,clearcoatRoughness:0.4,envMapIntensity:0.6,sheen:0.5,sheenColor:new THREE.Color(0xffd6ff),sheenRoughness:0.4,side:THREE.DoubleSide});
  const group=new THREE.Group();
  const whole=new THREE.Mesh(geo,mat());whole.castShadow=true;group.add(whole);
  // sprout and roots
  const stem=new THREE.Mesh(new THREE.CylinderGeometry(0.012,0.03,0.35,12),new THREE.MeshStandardMaterial({color:0x7fb069,roughness:0.6}));stem.position.y=1.75;stem.rotation.z=0.15;group.add(stem);
  const rootMat=new THREE.MeshStandardMaterial({color:0xe8d6b8,roughness:0.9});
  for(let i=0;i<9;i++){const a=i/9*Math.PI*2;const r=new THREE.Mesh(new THREE.CylinderGeometry(0.006,0.01,0.26,6),rootMat);r.position.set(Math.cos(a)*0.07,-1.12,Math.sin(a)*0.07);r.rotation.set(Math.sin(a)*0.6,0,Math.cos(a)*0.6);group.add(r);}
  return {group,whole,geo,mat};
}
function ringsTexture(){ // cut face: concentric onion layers following the profile
  const cv=document.createElement('canvas');cv.width=1024;cv.height=1024;const g=cv.getContext('2d');
  g.fillStyle='#8a4fa6';g.fillRect(0,0,1024,1024);
  const map=(r,y,k)=>[512+r*k*430,560-y*k*330];
  const N=14;
  for(let i=0;i<N;i++){const k=1-i/N*0.92;
    g.beginPath();ONION_PROFILE.forEach(([r,y],j)=>{const [x,yy]=map(r,y,k);j?g.lineTo(x,yy):g.moveTo(x,yy);});
    [...ONION_PROFILE].reverse().forEach(([r,y])=>{const [x,yy]=map(-r,y,k);g.lineTo(x,yy);});g.closePath();
    g.fillStyle=i===0?'#8e4fab':(i%2?'#eedcf0':'#d9b6e4');g.fill();g.strokeStyle='rgba(170,110,190,0.9)';g.lineWidth=5;g.stroke();}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function makeCutFace(){
  const sh=new THREE.Shape();ONION_PROFILE.forEach(([r,y],i)=>i?sh.lineTo(r,y):sh.moveTo(r,y));[...ONION_PROFILE].reverse().forEach(([r,y])=>sh.lineTo(-r,y));
  const geo=new THREE.ShapeGeometry(sh,64);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){uv.setXY(i,0.5+pos.getX(i)*430/1024,1-(560-pos.getY(i)*330)/1024);}
  const m=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({map:ringsTexture(),roughness:0.25,clearcoat:1,clearcoatRoughness:0.2,side:THREE.DoubleSide}));
  return m;
}
export function makeKnife(){
  const g=new THREE.Group();
  const blade=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.55,0.02),new THREE.MeshPhysicalMaterial({color:0xdfe6f2,metalness:1,roughness:0.18,clearcoat:1}));blade.castShadow=true;g.add(blade);
  const edge=new THREE.Mesh(new THREE.BoxGeometry(2.6,0.02,0.021),new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xffffff,emissiveIntensity:0.6}));edge.position.y=-0.27;g.add(edge);
  const handle=new THREE.Mesh(new RoundedBoxGeometry(1.2,0.32,0.16,4,0.07),new THREE.MeshPhysicalMaterial({color:0x5a3a28,roughness:0.5,clearcoat:0.5}));handle.position.x=1.85;handle.position.y=0.08;g.add(handle);
  for(const x of [1.5,1.85,2.2]){const r=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.18,16),new THREE.MeshStandardMaterial({color:0xd0d4dc,metalness:1,roughness:0.2}));r.rotation.x=Math.PI/2;r.position.set(x,0.08,0);g.add(r);}
  return g;
}
export function makeCellField(cols=14,rows=9){
  const geo=new THREE.SphereGeometry(0.5,40,24); geo.scale(1.02,0.74,0.42);
  const mat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0.42,clearcoat:0.35,clearcoatRoughness:0.5,transparent:true,opacity:0.86,envMapIntensity:0.45,sheen:0.6,sheenColor:new THREE.Color(0xf2b8ff)});
  const inst=new THREE.InstancedMesh(geo,mat,cols*rows);const m=new THREE.Matrix4();let i=0;const centers=[];
  let s0=5;const rr=()=>{s0=(s0*16807)%2147483647;return s0/2147483647};const col=new THREE.Color();
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const x=(c-(cols-1)/2)*1.08+(r%2?0.54:0)+(rr()-0.5)*0.06,y=(r-(rows-1)/2)*0.8+(rr()-0.5)*0.05;
    const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,(rr()-0.5)*0.25));const sc=0.94+rr()*0.12;
    m.compose(new THREE.Vector3(x,y,(rr()-0.5)*0.08),q,new THREE.Vector3(sc,sc,1));inst.setMatrixAt(i,m);
    col.setHSL(0.78+(rr()-0.5)*0.04,0.42+rr()*0.15,0.42+rr()*0.1);inst.setColorAt(i,col);i++;centers.push(new THREE.Vector3(x,y,0));}
  const vacMat=new THREE.MeshPhysicalMaterial({color:0xd7b5ea,roughness:0.15,clearcoat:1,transparent:true,opacity:0.55});
  const vac=new THREE.InstancedMesh(new THREE.SphereGeometry(0.2,24,16),vacMat,cols*rows);
  const mol=new THREE.InstancedMesh(new THREE.SphereGeometry(0.045,12,8),new THREE.MeshStandardMaterial({color:PAL.yel,emissive:PAL.yel,emissiveIntensity:0.8}),cols*rows*5);
  const enz=new THREE.InstancedMesh(new THREE.SphereGeometry(0.06,14,10),new THREE.MeshStandardMaterial({color:PAL.teal,emissive:PAL.teal,emissiveIntensity:0.5}),cols*rows*2);
  let k=0,e=0;let s=3;const rnd=()=>{s=(s*16807)%2147483647;return s/2147483647};
  centers.forEach((p,j)=>{m.makeTranslation(p.x+0.18,p.y,0.12);vac.setMatrixAt(j,m);
    for(let q=0;q<5;q++){m.makeTranslation(p.x-0.32+rnd()*0.3,p.y-0.2+rnd()*0.4,0.2+rnd()*0.08);mol.setMatrixAt(k++,m);}
    for(let q=0;q<2;q++){m.makeTranslation(p.x+0.1+rnd()*0.18,p.y-0.08+rnd()*0.16,0.28);enz.setMatrixAt(e++,m);}});
  const g=new THREE.Group();g.add(inst,vac,mol,enz);return {group:g,centers,mat};
}
const MOL=[["C",[-2.4,0.3,0]],["C",[-1.2,-0.4,0.15]],["C",[0.0,0.3,0]],["S",[1.35,-0.3,0]],["O",[2.5,0.4,0]],
 ["H",[-3.2,-0.2,0.7]],["H",[-2.6,1.2,-0.4]],["H",[-2.5,0.6,-1.0]],["H",[-1.2,-1.1,0.9]],["H",[-1.1,-0.9,-0.8]],["H",[0.0,1.3,0.2]]];
const BONDS=[[0,1,1],[1,2,1],[2,3,2],[3,4,2],[0,5,1],[0,6,1],[0,7,1],[1,8,1],[1,9,1],[2,10,1]];
export function makeMolecule(){
  const col={C:0x2c3047,S:0xf0b429,O:0xe85a5a,H:0xc9cfdf},rad={C:0.42,S:0.52,O:0.44,H:0.24};
  const g=new THREE.Group();const atoms=[];
  for(const [el,p] of MOL){const m=new THREE.Mesh(new THREE.SphereGeometry(rad[el],48,32),new THREE.MeshPhysicalMaterial({color:col[el],roughness:0.3,clearcoat:1,clearcoatRoughness:0.15,metalness:0.0,envMapIntensity:0.7}));m.position.set(...p);m.castShadow=true;g.add(m);atoms.push({el,mesh:m});}
  const bm=new THREE.MeshPhysicalMaterial({color:0xcfd5e6,roughness:0.3,metalness:0.3,clearcoat:1});
  for(const [a,b,order] of BONDS){const A=atoms[a].mesh.position,B=atoms[b].mesh.position;
    const dir=B.clone().sub(A);const len=dir.length();
    for(let o=0;o<order;o++){const c=new THREE.Mesh(new THREE.CylinderGeometry(0.075,0.075,len,16),bm);
      c.position.copy(A).add(B).multiplyScalar(0.5);c.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.clone().normalize());
      if(order>1){const off=new THREE.Vector3(0,0,1).cross(dir).normalize().multiplyScalar((o-0.5)*0.2);c.position.add(off);}g.add(c);}}
  return {group:g,atoms};
}
