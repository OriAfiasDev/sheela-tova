# Infographic animation engine for "שאלה טובה". Renders scenes with PIL at 2x and downsamples.
import math, json, sys, os, subprocess, random
from PIL import Image, ImageDraw, ImageFont
F="/mnt/project-files/explainer-channel/fonts/"
W,H=1920,1080; SS=2; SW,SH=W*SS,H*SS; FPS=30
NAVY=(24,28,58); NAVY2=(36,42,86); NAVY3=(52,60,112); YEL=(255,201,60); CORAL=(255,107,107)
TEAL=(46,196,182); CREAM=(247,244,234); GRAY=(150,156,190); ONION=(196,140,210); ONION2=(150,96,170)
GAS=(160,210,120); STEEL=(205,212,228); WHITE=(255,255,255)
_fc={}
def font(w,s):
    w={800:900,600:700,300:400}.get(w,w); k=(w,max(1,int(s)))
    if k not in _fc: _fc[k]=ImageFont.truetype(F+f"rubik-{w}.ttf",k[1])
    return _fc[k]
def clamp(x,a=0,b=1): return max(a,min(b,x))
def prog(t,s,d): return clamp((t-s)/d) if d>0 else (1 if t>=s else 0)
def eo(x): return 1-(1-x)**3
def eio(x): return 3*x*x-2*x*x*x
def eback(x):
    c1=1.70158;c3=c1+1; return 1+c3*(x-1)**3+c1*(x-1)**2
def lerp(a,b,x): return a+(b-a)*x
def mix(c1,c2,x): return tuple(int(lerp(a,b,x)) for a,b in zip(c1,c2))
def S(v): return int(round(v*SS))
_bg=None
def background():
    global _bg
    if _bg is None:
        _bg=Image.new("RGB",(SW,SH),NAVY); d=ImageDraw.Draw(_bg); st=S(48)
        for y in range(st//2,SH,st):
            for x in range(st//2,SW,st): d.ellipse([x-S(2),y-S(2),x+S(2),y+S(2)],fill=NAVY2)
    return _bg.copy()
def text(d,x,y,s,size,w=700,fill=CREAM,anchor="mm",alpha=1.0):
    if alpha<=0: return
    col=fill if alpha>=1 else mix(NAVY,fill,alpha)
    d.text((S(x),S(y)),s,font=font(w,S(size)),fill=col,anchor=anchor,direction="rtl" if any('\u0590'<=c<='\u05ff' for c in s) else None)
def chip(d,x,y,s,size=34,bg=YEL,fg=NAVY,alpha=1.0,anchor="mm"):
    if alpha<=0: return
    f=font(800,S(size)); bb=d.textbbox((0,0),s,font=f,direction="rtl" if any('\u0590'<=c<='\u05ff' for c in s) else None)
    tw=bb[2]-bb[0]; th=S(size); pad=S(26)
    cx=S(x); 
    if anchor=="rm": cx=S(x)-(tw/2+pad)
    if anchor=="lm": cx=S(x)+(tw/2+pad)
    b=mix(NAVY,bg,alpha); fgc=mix(b,fg,alpha)
    d.rounded_rectangle([cx-tw/2-pad,S(y)-th*0.85,cx+tw/2+pad,S(y)+th*0.85],radius=int(th*0.85),fill=b)
    d.text((cx,S(y)),s,font=f,fill=fgc,anchor="mm",direction="rtl" if any('\u0590'<=c<='\u05ff' for c in s) else None)
def circle(d,x,y,r,fill=None,outline=None,width=0):
    d.ellipse([S(x-r),S(y-r),S(x+r),S(y+r)],fill=fill,outline=outline,width=S(width) if width else 0)
def line(d,pts,fill,width): d.line([(S(a),S(b)) for a,b in pts],fill=fill,width=S(width),joint="curve")
def poly(d,pts,fill): d.polygon([(S(a),S(b)) for a,b in pts],fill=fill)
def rrect(d,x0,y0,x1,y1,r,fill=None,outline=None,width=0):
    d.rounded_rectangle([S(x0),S(y0),S(x1),S(y1)],radius=S(r),fill=fill,outline=outline,width=S(width) if width else 0)
# ---------- icons ----------
def onion(d,x,y,r,cut=False):
    if r<=1: return
    circle(d,x,y+r*0.08,r,fill=ONION)
    poly(d,[(x-r*0.42,y-r*0.72),(x,y-r*1.45),(x+r*0.42,y-r*0.72)],ONION)
    for k in (0.35,0.68):
        d.arc([S(x-r*k),S(y-r*0.95),S(x+r*k),S(y+r*1.05)],start=200,end=340,fill=ONION2,width=S(max(2,r*0.05)))
        d.arc([S(x-r*k),S(y-r*0.95),S(x+r*k),S(y+r*1.05)],start=20,end=160,fill=ONION2,width=S(max(2,r*0.05)))
    line(d,[(x,y-r*1.45),(x-r*0.12,y-r*1.75)],(120,170,90),max(2,r*0.07))
    line(d,[(x,y-r*1.45),(x+r*0.14,y-r*1.7)],(120,170,90),max(2,r*0.07))
    for dx in (-0.25,0,0.25): line(d,[(x+dx*r,y+r*1.05),(x+dx*r*1.5,y+r*1.28)],(210,190,160),max(2,r*0.04))
def eye(d,x,y,r,open_=1.0,iris=TEAL):
    h=r*0.62*open_
    pts=[]
    for i in range(41):
        tt=i/40; px=x-r+2*r*tt; py=y-h*math.sin(math.pi*tt); pts.append((px,py))
    for i in range(41):
        tt=1-i/40; px=x-r+2*r*tt; py=y+h*math.sin(math.pi*tt); pts.append((px,py))
    poly(d,pts,WHITE)
    if open_>0.25:
        circle(d,x,y,r*0.38*min(1,open_*1.2),fill=iris); circle(d,x,y,r*0.17*min(1,open_*1.2),fill=NAVY)
        circle(d,x+r*0.12,y-r*0.12,r*0.06,fill=WHITE)
def drop(d,x,y,r,col=(120,200,255)):
    poly(d,[(x,y-r*1.9),(x-r*0.86,y-r*0.5),(x+r*0.86,y-r*0.5)],col); circle(d,x,y,r,fill=col)
def knife(d,x,y,L,ang=0):
    ca,sa=math.cos(ang),math.sin(ang)
    def P(a,b): return (x+a*ca-b*sa, y+a*sa+b*ca)
    poly(d,[P(0,0),P(L*0.65,0),P(L*0.65,-L*0.16),P(L*0.08,-L*0.13)],STEEL)
    poly(d,[P(L*0.65,-L*0.03),P(L,-L*0.03),P(L,-L*0.14),P(L*0.65,-L*0.14)],(90,70,60))
def scissors(d,x,y,r,col=TEAL,ang=0.0):
    for sgn in (1,-1):
        a=ang+sgn*0.35
        line(d,[(x,y),(x+math.cos(a)*r,y+math.sin(a)*r)],col,max(2,r*0.16))
        bx,by=x-math.cos(ang-sgn*0.6)*r*0.55,y-math.sin(ang-sgn*0.6)*r*0.55
        circle(d,bx,by,r*0.28,outline=col,width=max(2,r*0.12))
def molecule(d,x,y,r,col):
    circle(d,x,y,r,fill=col); circle(d,x+r*0.9,y-r*0.6,r*0.55,fill=col); line(d,[(x,y),(x+r*0.9,y-r*0.6)],col,r*0.35)
def gas(d,x,y,r,alpha=1.0):
    c=mix(NAVY,GAS,alpha)
    for dx,dy,k in ((0,0,1),(r*0.7,r*0.2,0.75),(-r*0.7,r*0.25,0.7),(r*0.2,-r*0.5,0.7)): circle(d,x+dx,y+dy,r*k,fill=c)
def trophy(d,x,y,r):
    poly(d,[(x-r*0.7,y-r),(x+r*0.7,y-r),(x+r*0.45,y),(x-r*0.45,y)],YEL)
    circle(d,x,y-r*0.05,r*0.45,fill=YEL); rrect(d,x-r*0.12,y,x+r*0.12,y+r*0.55,2,fill=YEL); rrect(d,x-r*0.5,y+r*0.5,x+r*0.5,y+r*0.75,4,fill=YEL)
    d.arc([S(x-r),S(y-r*0.95),S(x-r*0.3),S(y-r*0.2)],90,270,fill=YEL,width=S(r*0.12)); d.arc([S(x+r*0.3),S(y-r*0.95),S(x+r),S(y-r*0.2)],270,90,fill=YEL,width=S(r*0.12))
def brain(d,x,y,r,col=CORAL):
    for dx,dy,k in ((-0.45,0,0.6),(0.45,0,0.6),(0,-0.35,0.62),(-0.2,0.3,0.5),(0.25,0.3,0.5)): circle(d,x+dx*r,y+dy*r,r*k,fill=col)
    line(d,[(x,y-r*0.9),(x,y+r*0.7)],mix(col,NAVY,0.35),r*0.08)
def mouse(d,x,y,r,flip=1):
    circle(d,x,y,r,fill=GRAY); circle(d,x-flip*r*0.95,y-r*0.15,r*0.55,fill=GRAY)
    circle(d,x-flip*r*0.95,y-r*0.75,r*0.3,fill=(200,170,190)); circle(d,x-flip*r*1.35,y-r*0.1,r*0.09,fill=NAVY)
    line(d,[(x+flip*r,y+r*0.3),(x+flip*r*1.6,y+r*0.1),(x+flip*r*2,y+r*0.5)],GRAY,r*0.1)
def snowflake(d,x,y,r,col=(150,210,255)):
    for k in range(6):
        a=k*math.pi/3; ex,ey=x+math.cos(a)*r,y+math.sin(a)*r
        line(d,[(x,y),(ex,ey)],col,r*0.12)
        for s2 in (1,-1):
            mx,my=x+math.cos(a)*r*0.6,y+math.sin(a)*r*0.6
            line(d,[(mx,my),(mx+math.cos(a+s2*0.8)*r*0.3,my+math.sin(a+s2*0.8)*r*0.3)],col,r*0.1)
def goggles(d,x,y,r):
    for dx in (-0.55,0.55): rrect(d,x+dx*r-r*0.45,y-r*0.3,x+dx*r+r*0.45,y+r*0.3,r*0.25,fill=(120,200,255),outline=CREAM,width=r*0.08)
    line(d,[(x-r*0.1,y),(x+r*0.1,y)],CREAM,r*0.08); line(d,[(x-r,y),(x-r*1.35,y-r*0.1)],CORAL,r*0.12); line(d,[(x+r,y),(x+r*1.35,y-r*0.1)],CORAL,r*0.12)
def turtle(d,x,y,r):
    circle(d,x,y,r*0.7,fill=TEAL); 
    for dx in (-0.45,0.45): circle(d,x+dx*r,y+r*0.5,r*0.2,fill=(120,170,90))
    circle(d,x-r*0.85,y+r*0.1,r*0.28,fill=(120,170,90)); d.rectangle([S(x-r*0.8),S(y),S(x+r*0.8),S(y+r*0.75)],fill=NAVY)
    d.chord([S(x-r*0.75),S(y-r*0.7),S(x+r*0.75),S(y+r*0.6)],180,360,fill=TEAL)
    for dx in (-0.45,0.45): circle(d,x+dx*r,y+r*0.12,r*0.16,fill=(120,170,90))
    circle(d,x-r*0.95,y-r*0.05,r*0.22,fill=(120,170,90))
def qbubble(d,x,y,r):
    circle(d,x,y,r,fill=YEL); poly(d,[(x-r*0.55,y+r*0.62),(x-r*0.95,y+r*1.12),(x-r*0.05,y+r*0.88)],YEL)
    d.text((S(x),S(y+r*0.02)),"?",font=font(900,S(r*1.55)),fill=NAVY,anchor="mm")
def step_badge(d,t,n):
    a=eo(prog(t,0,0.4)); chip(d,1840,70,f"צעד {n} מתוך 4",30,TEAL,NAVY,a,anchor="rm")
def brandmark(d):
    qbubble(d,70,1020,22); text(d,108,1022,"שאלה טובה",26,700,GRAY,"lm")

def hourglass(d,x,y,r,t=0):
    rrect(d,x-r*0.7,y-r*1.05,x+r*0.7,y-r*0.9,4,fill=CREAM); rrect(d,x-r*0.7,y+r*0.9,x+r*0.7,y+r*1.05,4,fill=CREAM)
    poly(d,[(x-r*0.55,y-r*0.9),(x+r*0.55,y-r*0.9),(x+r*0.08,y),(x+r*0.55,y+r*0.9),(x-r*0.55,y+r*0.9),(x-r*0.08,y)],(120,200,255))
    k=(t*0.15)%1
    poly(d,[(x-r*0.45*(1-k),y-r*0.8*(1-k)),(x+r*0.45*(1-k),y-r*0.8*(1-k)),(x,y-r*0.05)],YEL)
    poly(d,[(x,y+r*0.85-r*0.75*k),(x+r*0.45,y+r*0.85),(x-r*0.45,y+r*0.85)],YEL)
