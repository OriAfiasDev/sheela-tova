# v2 engine: shaded sprites, depth, camera. Canvas is RGBA at 2x, downsampled at the end.
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F="/mnt/project-files/explainer-channel/fonts/"
W,H=1920,1080; SS=2; SW,SH=W*SS,H*SS; FPS=30
NAVY=(20,24,52); NAVY2=(34,40,84); NAVY3=(48,56,110); YEL=(255,201,60); CORAL=(255,107,107)
TEAL=(46,196,182); CREAM=(247,244,234); GRAY=(150,156,190); WHITE=(255,255,255)
ONION=(196,140,210); ONION_D=(120,70,150); GAS=(165,215,120); STEEL=(210,218,232)
_fc={}
def font(w,s):
    w={800:900,600:700,300:400}.get(w,w); k=(w,max(1,int(s)))
    if k not in _fc: _fc[k]=ImageFont.truetype(F+f"rubik-{w}.ttf",k[1])
    return _fc[k]
def clamp(x,a=0,b=1): return max(a,min(b,x))
def prog(t,s,d): return clamp((t-s)/d) if d>0 else (1.0 if t>=s else 0.0)
def eo(x): return 1-(1-x)**3
def eio(x): return x*x*(3-2*x)
def eback(x):
    if x<=0: return 0.0
    if x>=1: return 1.0
    c1=1.70158;c3=c1+1; return 1+c3*(x-1)**3+c1*(x-1)**2
def lerp(a,b,x): return a+(b-a)*x
def mix(c1,c2,x): return tuple(int(lerp(a,b,x)) for a,b in zip(c1,c2))
def heb(s): return "rtl" if any('\u0590'<=c<='\u05ff' for c in s) else None
# ---------------- camera ----------------
class Cam:
    x=960; y=540; z=1.0
CAM=Cam()
def set_cam(x=960,y=540,z=1.0): CAM.x,CAM.y,CAM.z=x,y,z
def P(x,y): return ((x-CAM.x)*CAM.z+960)*SS, ((y-CAM.y)*CAM.z+540)*SS
def L(v): return v*CAM.z*SS
# ---------------- numpy sprite builders ----------------
_cache={}
_cached_ids=set()
def cached(key,fn):
    if key not in _cache:
        _cache[key]=fn(); _cached_ids.add(id(_cache[key]))
    return _cache[key]
def grid(w,h):
    yy,xx=np.mgrid[0:h,0:w].astype(np.float32); return xx,yy
def shaded_ellipse(w,h,base,light=0.35,dark=0.45,hl=True,rim=None):
    xx,yy=grid(w,h); cx,cy=w/2,h/2; nx=(xx-cx)/(w/2); ny=(yy-cy)/(h/2); r=np.sqrt(nx*nx+ny*ny)
    a=np.clip((1-r)*min(w,h)*0.5,0,1)  # AA edge
    lx,ly=-0.45,-0.5; d=np.sqrt((nx-lx)**2+(ny-ly)**2)
    shade=np.clip(1-d*0.55,0,1)
    b=np.array(base,np.float32)
    col=b*(1-dark)+b*dark*1.0
    col=b[None,None,:]*(1-dark+dark*shade[...,None])+ (255-b)[None,None,:]*light*np.clip(shade-0.55,0,1)[...,None]
    if rim is not None:
        rimf=np.clip((r-0.86)/0.14,0,1)[...,None]; col=col*(1-rimf*0.6)+np.array(rim,np.float32)*rimf*0.6
    if hl:
        hd=np.sqrt(((nx+0.35)/0.38)**2+((ny+0.45)/0.22)**2); hlf=np.clip(1-hd,0,1)**1.5*0.55
        col=col*(1-hlf[...,None])+255*hlf[...,None]
    out=np.dstack([np.clip(col,0,255),a*255]).astype(np.uint8)
    return Image.fromarray(out,"RGBA")
def soft_blob(w,h,col,alpha=1.0,soft=0.6):
    xx,yy=grid(w,h); nx=(xx-w/2)/(w/2); ny=(yy-h/2)/(h/2); r=np.sqrt(nx*nx+ny*ny)
    a=np.clip((1-r)/soft,0,1)**1.6*alpha
    out=np.zeros((h,w,4),np.uint8); out[...,:3]=col; out[...,3]=(a*255).astype(np.uint8); return Image.fromarray(out,"RGBA")
def lin_grad(w,h,c1,c2,vertical=True,radius=0):
    t=np.linspace(0,1,h if vertical else w,dtype=np.float32)
    arr=np.array(c1,np.float32)[None,:]*(1-t[:,None])+np.array(c2,np.float32)[None,:]*t[:,None]
    img=np.zeros((h,w,4),np.uint8)
    if vertical: img[...,:3]=arr[:,None,:].astype(np.uint8)
    else: img[...,:3]=arr[None,:,:].astype(np.uint8)
    img[...,3]=255
    im=Image.fromarray(img,"RGBA")
    if radius:
        m=Image.new("L",(w,h),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w-1,h-1],radius=radius,fill=255); im.putalpha(m)
    return im
# ---------------- placing ----------------
def put(canvas,spr,x,y,scale=1.0,rot=0.0,alpha=1.0,anchor=(0.5,0.5)):
    if spr is None or scale<=0.01 or alpha<=0.01: return
    s=scale*CAM.z*SS
    w,h=spr.size; nw,nh=max(1,int(w*s)),max(1,int(h*s))
    px,py=P(x,y)
    if not rot and (nw>SW or nh>SH):
        # crop to the visible part before scaling (keeps memory low on big zooms)
        x0=px-nw*anchor[0]; y0=py-nh*anchor[1]
        vx0,vy0=max(0,x0),max(0,y0); vx1,vy1=min(SW,x0+nw),min(SH,y0+nh)
        if vx1<=vx0 or vy1<=vy0: return
        sx0,sy0=(vx0-x0)/s,(vy0-y0)/s; sx1,sy1=(vx1-x0)/s,(vy1-y0)/s
        im=spr.resize((int(vx1-vx0),int(vy1-vy0)),Image.BILINEAR,box=(sx0,sy0,sx1,sy1))
        if alpha<1:
            a=im.getchannel("A").point(lambda v:int(v*alpha)); im.putalpha(a)
        canvas.paste(im,(int(vx0),int(vy0)),im); return
    key=(id(spr),round(s,3))
    im=_scaled.get(key) if id(spr) in _cached_ids else None
    if im is None:
        im=spr.resize((nw,nh),Image.BILINEAR) if (nw,nh)!=(w,h) else spr
        if id(spr) in _cached_ids and nw*nh<3_000_000:
            if len(_scaled)>300: _scaled.clear()
            _scaled[key]=im
    if rot: im=im.rotate(math.degrees(rot),resample=Image.BILINEAR,expand=True)
    if alpha<1:
        a=im.getchannel("A").point(lambda v:int(v*alpha)); im=im.copy(); im.putalpha(a)
    canvas.paste(im,(int(px-im.size[0]*anchor[0]),int(py-im.size[1]*anchor[1])),im)
_scaled={}
def shadow(canvas,x,y,w,h=None,alpha=0.45):
    h=h or w*0.25
    spr=cached(("shadow",),lambda: soft_blob(400,100,(5,6,20),1.0,0.9))
    put(canvas,spr,x,y,1.0,0,alpha,(0.5,0.5)) if False else None
    sx=w*SS/400; sp=spr.resize((max(1,int(400*sx*CAM.z)),max(1,int(100*(h/w)*4*sx*CAM.z/1.0)))) if True else spr
    a=sp.getchannel("A").point(lambda v:int(v*alpha)); sp.putalpha(a)
    px,py=P(x,y); canvas.paste(sp,(int(px-sp.size[0]/2),int(py-sp.size[1]/2)),sp)
# ---------------- drawing primitives on canvas ----------------
def D(canvas): return ImageDraw.Draw(canvas,"RGBA")
def text(canvas,x,y,s,size,w=700,fill=CREAM,anchor="mm",alpha=1.0,shadow_=True):
    if alpha<=0.01: return
    d=D(canvas); px,py=P(x,y); f=font(w,L(size))
    if shadow_:
        d.text((px+L(3),py+L(4)),s,font=f,fill=(8,10,25,int(150*alpha)),anchor=anchor,direction=heb(s))
    c=fill+(int(255*alpha),) if len(fill)==3 else fill
    if alpha<1:
        lay=Image.new("RGBA",canvas.size,(0,0,0,0)); ImageDraw.Draw(lay).text((px,py),s,font=f,fill=fill+(255,),anchor=anchor,direction=heb(s))
        a=lay.getchannel("A").point(lambda v:int(v*alpha)); lay.putalpha(a); canvas.paste(lay,(0,0),lay)
    else:
        d.text((px,py),s,font=f,fill=fill,anchor=anchor,direction=heb(s))
_panels={}
def panel(canvas,x,y,w,h,r=30,col=(255,255,255),alpha=0.08,border=None):
    if w<8 or h<8: return
    r=min(r,w/2-1,h/2-1)
    key=("panel",int(w*CAM.z),int(h*CAM.z),r,col,round(alpha,2),border)
    def mk():
        ww,hh=int(L(w)),int(L(h)); im=Image.new("RGBA",(ww,hh),(0,0,0,0)); d=ImageDraw.Draw(im)
        d.rounded_rectangle([0,0,ww-1,hh-1],radius=int(L(r)),fill=col+(int(255*alpha),),outline=(border+(200,)) if border else None,width=int(L(3)) if border else 0)
        return im
    im=_panels.get(key)
    if im is None:
        if len(_panels)>40: _panels.clear()
        im=_panels[key]=mk()
    px,py=P(x,y); canvas.paste(im,(int(px-im.size[0]/2),int(py-im.size[1]/2)),im)
def chip(canvas,x,y,s,size=34,bg=YEL,fg=NAVY,alpha=1.0,anchor="mm"):
    if alpha<=0.01: return
    f=font(800,L(size)); d=D(canvas); bb=d.textbbox((0,0),s,font=f,direction=heb(s)); tw=bb[2]-bb[0]; th=L(size); pad=L(26)
    px,py=P(x,y)
    if anchor=="rm": px-= tw/2+pad
    if anchor=="lm": px+= tw/2+pad
    lay=Image.new("RGBA",(int(tw+2*pad+L(12)),int(th*1.7+L(12))),(0,0,0,0)); ld=ImageDraw.Draw(lay)
    ld.rounded_rectangle([L(4),L(8),lay.size[0]-L(2),lay.size[1]-L(2)],radius=int(th*0.85),fill=(5,6,20,90))
    ld.rounded_rectangle([0,0,lay.size[0]-L(8),lay.size[1]-L(10)],radius=int(th*0.85),fill=bg+(255,))
    ld.text(((lay.size[0]-L(8))/2,(lay.size[1]-L(10))/2),s,font=f,fill=fg,anchor="mm",direction=heb(s))
    sc=0.85+0.15*alpha
    if sc!=1: lay=lay.resize((max(1,int(lay.size[0]*sc)),max(1,int(lay.size[1]*sc))),Image.BILINEAR)
    if alpha<1:
        a=lay.getchannel("A").point(lambda v:int(v*alpha)); lay.putalpha(a)
    canvas.paste(lay,(int(px-lay.size[0]/2),int(py-lay.size[1]/2)),lay)
def line(canvas,pts,fill,width,glow=False):
    d=D(canvas); q=[P(a,b) for a,b in pts]
    if glow: d.line(q,fill=fill[:3]+(70,),width=int(L(width*3)),joint="curve")
    d.line(q,fill=fill,width=max(1,int(L(width))),joint="curve")
def circle(canvas,x,y,r,fill=None,outline=None,width=0):
    px,py=P(x,y); rr=L(r); D(canvas).ellipse([px-rr,py-rr,px+rr,py+rr],fill=fill,outline=outline,width=int(L(width)) if width else 0)
def poly(canvas,pts,fill): D(canvas).polygon([P(a,b) for a,b in pts],fill=fill)
def rrect(canvas,x0,y0,x1,y1,r,fill=None,outline=None,width=0):
    a=P(x0,y0); b=P(x1,y1); D(canvas).rounded_rectangle([a[0],a[1],b[0],b[1]],radius=int(L(r)),fill=fill,outline=outline,width=int(L(width)) if width else 0)
# ---------------- background ----------------
def background(t=0,tint=(30,36,80)):
    base=cached(("bg",tint),lambda: _mkbg(tint))
    img=base.copy()
    random.seed(5)
    blob=cached(("bokeh",),lambda: soft_blob(360,360,(90,110,220),0.22,1.0))
    for i in range(7):
        bx=(random.random()*1920+math.sin(t*0.07+i)*80)%1920; by=(random.random()*1080+math.cos(t*0.05+i*1.7)*60)%1080
        s=0.6+random.random()*1.2
        sp=blob.resize((int(360*s),int(360*s)))
        img.alpha_composite(sp,(int(bx*SS-sp.size[0]/2),int(by*SS-sp.size[1]/2))) if 0<=int(bx*SS-sp.size[0]/2) and 0<=int(by*SS-sp.size[1]/2) and int(bx*SS+sp.size[0]/2)<SW and int(by*SS+sp.size[1]/2)<SH else img.paste(sp,(int(bx*SS-sp.size[0]/2),int(by*SS-sp.size[1]/2)),sp)
    return img.convert("RGB")
def _mkbg(tint):
    xx,yy=grid(SW//4,SH//4); nx=(xx/(SW/4)-0.5)*1.6; ny=(yy/(SH/4)-0.42)*1.6; r=np.sqrt(nx*nx+ny*ny)
    c0=np.array(tint,np.float32); c1=np.array((10,12,30),np.float32)
    k=np.clip(r,0,1)[...,None]**1.3; col=c0*(1-k)+c1*k
    im=Image.fromarray(np.dstack([col,np.full(r.shape,255,np.float32)]).astype(np.uint8),"RGBA").resize((SW,SH),Image.BICUBIC)
    dots=Image.new("RGBA",(SW,SH),(0,0,0,0)); d=ImageDraw.Draw(dots); st=48*SS
    for y in range(st//2,SH,st):
        for x in range(st//2,SW,st): d.ellipse([x-2*SS,y-2*SS,x+2*SS,y+2*SS],fill=(255,255,255,22))
    im.alpha_composite(dots)
    return im
