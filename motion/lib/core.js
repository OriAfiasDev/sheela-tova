// Shared motion toolkit: easing, timeline helpers, kinetic typography, three.js stage with post.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
export { THREE };
export const PAL = { navy:0x0e1130, navy2:0x1b2150, yel:0xffc93c, coral:0xff6b6b, teal:0x2ec4b6, cream:0xf7f4ea, onion:0xb57ccc, onionD:0x6e3f8a };
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const prog=(t,s,d)=>d>0?clamp((t-s)/d):(t>=s?1:0);
export const lerp=(a,b,x)=>a+(b-a)*x;
export const E={ // motion curves
  outExpo:x=>x>=1?1:1-Math.pow(2,-10*x), inExpo:x=>x<=0?0:Math.pow(2,10*x-10),
  inOut:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2, out:x=>1-Math.pow(1-x,3),
  back:x=>{if(x<=0)return 0;if(x>=1)return 1;const c1=1.70158,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)},
  spring:x=>x<=0?0:x>=1?1:1-Math.cos(x*Math.PI*4.5)*Math.exp(-x*6),
};
export function noise1(t,seed=0){ // smooth value noise for handheld camera
  const f=Math.floor(t),fr=t-f,h=n=>{const s=Math.sin((n+seed*57.1)*127.1)*43758.5453;return s-Math.floor(s)};
  const u=fr*fr*(3-2*fr);return lerp(h(f),h(f+1),u)*2-1;
}
// ---------------- stage ----------------
export const Q=new URLSearchParams(location.search);
export function makeStage({bloom=0.3,dof=true,aa=true}={}){
  const W=+Q.get('w')||1920, H=+Q.get('h')||1080;
  if(Q.get('dof')==='0')dof=false; if(Q.get('bloom')==='0')bloom=0; if(Q.get('aa')==='0')aa=false;
  const renderer=new THREE.WebGLRenderer({antialias:aa,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setSize(W,H); renderer.setPixelRatio(1);
  renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=0.82;
  renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.localClippingEnabled=true;
  renderer.shadowMap.enabled=Q.get('shadow')!=='0'; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  document.getElementById('gl').appendChild(renderer.domElement);
  const pmrem=new THREE.PMREMGenerator(renderer);
  const env=pmrem.fromScene(new RoomEnvironment(),0.04).texture;
  const scene=new THREE.Scene(); scene.environment=env;
  scene.background=gradientTexture();
  const camera=new THREE.PerspectiveCamera(35,W/H,0.05,200);
  const composer=new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  let bokeh=null;
  if(dof){ bokeh=new BokehPass(scene,camera,{focus:6,aperture:0.0022,maxblur:0.008}); composer.addPass(bokeh); }
  let bl=null; if(bloom>0){bl=new UnrealBloomPass(new THREE.Vector2(W/4,H/4),bloom,0.5,0.92); composer.addPass(bl);}
  composer.addPass(new OutputPass());
  return {renderer,scene,camera,composer,bokeh,bloom:bl,W,H};
}
const _bg={};export function setBg(scene,c1,c2){const k=c1+c2;scene.background=_bg[k]||(_bg[k]=gradientTexture(c1,c2));}
export function gradientTexture(c1='#232a66',c2='#070818'){
  const cv=document.createElement('canvas');cv.width=512;cv.height=512;const g=cv.getContext('2d');
  const gr=g.createRadialGradient(256,200,20,256,256,420);gr.addColorStop(0,c1);gr.addColorStop(1,c2);g.fillStyle=gr;g.fillRect(0,0,512,512);
  const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.SRGBColorSpace;return tx;
}
export function softSprite(color='#ffffff'){
  const cv=document.createElement('canvas');cv.width=cv.height=128;const g=cv.getContext('2d');
  const gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,color);gr.addColorStop(0.35,color+'aa');gr.addColorStop(1,color+'00');
  g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;
}
// ---------------- kinetic typography (DOM overlay) ----------------
const overlay=()=>document.getElementById('ui');
export class KText{
  // words: array of {text, at, style?}; layout is RTL, one line, centered at (x,y) in px.
  constructor({words,x=960,y=540,size=150,weight=900,color='#f7f4ea',gap=0.28,mode='rise',shadow=true,plate=null,width=null}){
    this.el=document.createElement('div'); this.el.className='kt';
    Object.assign(this.el.style,{position:'absolute',left:'0',top:'0',width:'100%',textAlign:'center',direction:'rtl',
      fontFamily:'Rubik',fontWeight:weight,fontSize:size+'px',color,lineHeight:1.12,whiteSpace:width?'normal':'nowrap',transform:`translate(0,${y-size/2}px)`});
    if(width){this.el.style.width=width+'px';this.el.style.left=(x-width/2)+'px';}
    if(shadow)this.el.style.textShadow=typeof shadow==='string'?shadow:'0 6px 28px rgba(0,0,0,.55), 0 2px 6px rgba(0,0,0,.45)';
    if(plate){this.plate=document.createElement('div');Object.assign(this.plate.style,{position:'absolute',left:'50%',top:'50%',transform:'translate(-50%,-50%)',width:'110%',height:'140%',background:plate,borderRadius:(size*0.35)+'px',zIndex:-1});this.el.style.isolation='isolate';this.el.appendChild(this.plate);}
    this.words=words.map(w=>{
      const span=document.createElement('span'); span.style.display='inline-block'; if(/^[0-9]/.test(w.text)) span.style.direction='ltr'; span.style.margin=`0 ${size*gap/2}px`; span.style.position='relative';
      // letters are separate boxes, so a number is laid out left to right; punctuation after a number ("1:") belongs
      // on its left in a Hebrew line, so it is moved in front of the digits
      const nm=/^([0-9][0-9.,]*?)([:;!?.,)]+)$/.exec(w.text);
      const chars=nm?[...[...nm[2]].reverse(),...nm[1]]:[...w.text];
      const letters=chars.map(ch=>{const l=document.createElement('span');l.textContent=ch;l.style.display='inline-block';l.style.willChange='transform';span.appendChild(l);return l;});
      if(w.hl){const bar=document.createElement('div');Object.assign(bar.style,{position:'absolute',left:'-4%',right:'-4%',bottom:'6%',height:'34%',background:w.hl,zIndex:-1,transformOrigin:'right center',borderRadius:'10px'});span.appendChild(bar);w.bar=bar;}
      if(w.color) span.style.color=w.color;
      this.el.appendChild(span); return {...w,span,letters};
    });
    this.mode=mode; this.x=x; overlay().appendChild(this.el);
  }
  update(t,{out=null,shake=0}={}){
    let vis=false;
    for(const w of this.words){
      const n=w.letters.length;
      w.letters.forEach((l,i)=>{
        const st=w.at+i*(w.stagger??0.035); const p=prog(t,st,w.dur??0.55);
        let tr='',op=1,bl=0;
        if(w.slam){const e=E.outExpo(p);const s=lerp(2.6,1,e);tr=`scale(${s})`;op=clamp(p*3);bl=(1-e)*18;}
        else if(this.mode==='rise'){const e=E.outExpo(p);tr=`translateY(${(1-e)*0.8}em) rotate(${(1-e)*8}deg)`;op=clamp(p*2.2);bl=(1-e)*10;}
        else {const e=E.back(p);tr=`scale(${e})`;op=clamp(p*3);}
        if(out!=null){const q=prog(t,out+i*0.02,0.35);const e=E.inExpo(q);tr+=` translateY(${-e*0.6}em)`;op*=1-q;bl+=q*14;}
        l.style.transform=tr; l.style.opacity=op; l.style.filter=bl>0.2?`blur(${bl}px)`:'none';
        if(op>0.01)vis=true;
      });
      if(w.bar){const p=E.outExpo(prog(t,w.at+n*0.035,0.5));w.bar.style.transform=`scaleX(${p})`;if(out!=null)w.bar.style.opacity=1-prog(t,out,0.3);}
    }
    const sx=shake*noise1(t*30,1)*14, sy=shake*noise1(t*30,2)*10;
    this.el.style.translate=`${sx}px ${sy}px`;
    this.el.style.visibility=vis?'visible':'hidden'; if(this.plate){let pv=0;for(const w of this.words)pv=Math.max(pv,prog(t,w.at,0.3));if(out!=null)pv*=1-prog(t,out,0.3);this.plate.style.opacity=pv;}
  }
  remove(){this.el.remove();}
}
export class Label{ // a small tag pinned to a 3D point
  constructor(text,{bg='#ffc93c',fg='#0e1130',size=54}={}){
    this.el=document.createElement('div');this.el.textContent=text;
    Object.assign(this.el.style,{position:'absolute',padding:`${size*0.35}px ${size*0.8}px`,borderRadius:'999px',background:bg,color:fg,
      fontFamily:'Rubik',fontWeight:800,fontSize:size+'px',direction:'rtl',whiteSpace:'nowrap',boxShadow:'0 10px 30px rgba(0,0,0,.35)',transformOrigin:'center'});
    overlay().appendChild(this.el);
  }
  place(x,y,p){const e=E.back(p);this.el.style.left=x+'px';this.el.style.top=y+'px';
    this.el.style.transform=`translate(-50%,-50%) scale(${e})`;this.el.style.opacity=clamp(p*3);this.el.style.visibility=p>0.001?'visible':'hidden';}
  at3D(v,camera,W,H,p,dy=0){const q=v.clone().project(camera);this.place((q.x*0.5+0.5)*W,(-q.y*0.5+0.5)*H+dy,p);}
}
export function fadeBlack(t,segs){ // segs: [[start,dur,dir]] dir 1 = to black
  let a=0; for(const [s,d,dir] of segs){const p=prog(t,s,d);a=Math.max(a,dir>0?p:1-p);if(t>=s&&t<=s+d)break;}
  document.getElementById('fade').style.opacity=a;
}
