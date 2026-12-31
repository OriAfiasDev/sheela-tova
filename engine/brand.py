from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math
F="/mnt/project-files/explainer-channel/fonts/"
OUT="/mnt/project-files/explainer-channel/brand/"
NAVY=(24,28,58); NAVY2=(34,40,82); YEL=(255,201,60); CORAL=(255,107,107); TEAL=(46,196,182); CREAM=(247,244,234)
def font(w,s,fam="rubik"): return ImageFont.truetype(F+f"{fam}-{w}.ttf",s)

def bubble_q(d, cx, cy, r, scale=1.0):
    # speech bubble circle with tail + question mark
    d.ellipse([cx-r,cy-r,cx+r,cy+r], fill=YEL)
    tail=[(cx-r*0.55,cy+r*0.62),(cx-r*0.95,cy+r*1.12),(cx-r*0.05,cy+r*0.88)]
    d.polygon(tail, fill=YEL)
    f=font(900,int(r*1.55))
    d.text((cx,cy+r*0.02),"?",font=f,fill=NAVY,anchor="mm")
    # teal dot accent replacing glyph dot area
    
def atom(d,cx,cy,r,col,w):
    for a in (0,60,120):
        pts=[]
        for t in range(0,361,4):
            x=r*math.cos(math.radians(t)); y=r*0.36*math.sin(math.radians(t))
            ca,sa=math.cos(math.radians(a)),math.sin(math.radians(a))
            pts.append((cx+x*ca-y*sa, cy+x*sa+y*ca))
        d.line(pts,fill=col,width=w,joint="curve")
    d.ellipse([cx-r*0.16,cy-r*0.16,cx+r*0.16,cy+r*0.16],fill=col)

def coin(d,cx,cy,r,col,w):
    d.ellipse([cx-r,cy-r,cx+r,cy+r],outline=col,width=w)
    d.ellipse([cx-r*0.78,cy-r*0.78,cx+r*0.78,cy+r*0.78],outline=col,width=max(2,w//2))
    d.text((cx,cy),"₪",font=font(700,int(r*1.0)),fill=col,anchor="mm")

def planet(d,cx,cy,r,col,w):
    d.ellipse([cx-r*0.6,cy-r*0.6,cx+r*0.6,cy+r*0.6],fill=col)
    d.arc([cx-r*1.1,cy-r*0.35,cx+r*1.1,cy+r*0.35],start=-20,end=200,fill=col,width=w)

def heart(d,cx,cy,r,col,w):
    pts=[]
    for t in range(0,360,3):
        tt=math.radians(t)
        x=16*math.sin(tt)**3; y=13*math.cos(tt)-5*math.cos(2*tt)-2*math.cos(3*tt)-math.cos(4*tt)
        pts.append((cx+x*r/17, cy-y*r/17))
    d.line(pts+[pts[0]],fill=col,width=w,joint="curve")

def paw(d,cx,cy,r,col,w):
    d.ellipse([cx-r*0.45,cy-r*0.05,cx+r*0.45,cy+r*0.7],fill=col)
    for dx,dy in ((-0.62,-0.25),(-0.25,-0.62),(0.25,-0.62),(0.62,-0.25)):
        d.ellipse([cx+dx*r-r*0.2,cy+dy*r-r*0.24,cx+dx*r+r*0.2,cy+dy*r+r*0.24],fill=col)

def bg(img,ss):
    W,H=img.size; d=ImageDraw.Draw(img)
    # subtle dot grid
    step=int(46*ss)
    for y in range(0,H,step):
        for x in range(0,W,step):
            d.ellipse([x-2*ss,y-2*ss,x+2*ss,y+2*ss],fill=NAVY2)
    return d

# ---------- profile 800x800 ----------
ss=3; S=800*ss
img=Image.new("RGB",(S,S),NAVY); d=bg(img,ss)
bubble_q(d,S*0.52,S*0.45,S*0.30)
d.ellipse([S*0.73,S*0.17,S*0.81,S*0.25],fill=TEAL)
d.ellipse([S*0.18,S*0.20,S*0.24,S*0.26],fill=CORAL)
d.ellipse([S*0.78,S*0.70,S*0.82,S*0.74],fill=CREAM)
img.resize((800,800),Image.LANCZOS).save(OUT+"profile-800.png")

# ---------- cover 2560x1440 (safe area 1546x423 centered) ----------
ss=2; W,H=2560*ss,1440*ss
img=Image.new("RGB",(W,H),NAVY); d=bg(img,ss)
cx,cy=W/2,H/2
# safe area: x 507..2053, y 508..931 (in 1x)
bubble_q(d,cx+560*ss,cy-10*ss,150*ss)
d.text((cx+330*ss,cy-60*ss),"שאלה טובה",font=font(900,190*ss),fill=CREAM,anchor="rm")
d.text((cx+330*ss,cy+100*ss),"שאלה אחת. תשובה אחת. בלי לחפף.",font=font(500,62*ss),fill=YEL,anchor="rm")
# icons row outside safe-ish area (visible on TV/desktop)
icons=[(atom,TEAL),(coin,YEL),(heart,CORAL),(planet,CREAM),(paw,TEAL),(atom,CORAL),(coin,TEAL),(planet,YEL)]
xs=[-1080,-860,-640,640+380,860+380,1080+380]
pos=[(-1150,-420),(-880,-480),(-1180,380),(-900,440),(1150,-430),(880,-470),(1180,400),(900,460)]
for (fn,col),(dx,dy) in zip(icons,pos):
    fn(d,cx+dx*ss,cy+dy*ss,70*ss,col,10*ss)
img=img.resize((2560,1440),Image.LANCZOS)
img.save(OUT+"cover-2560x1440.png")
# preview with safe-area guide
p=img.copy(); pd=ImageDraw.Draw(p)
pd.rectangle([507,508,2053,931],outline=(255,0,0),width=4)
p.resize((1280,720)).save("/tmp/cover-preview.png")
print("done")
