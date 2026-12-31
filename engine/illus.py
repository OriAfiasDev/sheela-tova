from engine2 import *
def _layer(w,h): return Image.new("RGBA",(w,h),(0,0,0,0))
def onion_spr():
    def mk():
        S_=600; im=_layer(S_,S_+260)
        body=shaded_ellipse(S_,int(S_*0.94),ONION,0.25,0.55,True,rim=ONION_D)
        # neck
        d=ImageDraw.Draw(im)
        neck=lin_grad(180,240,(214,170,226),(150,96,170))
        m=Image.new("L",(180,240),0); ImageDraw.Draw(m).polygon([(10,240),(90,0),(170,240)],fill=255); neck.putalpha(m)
        im.alpha_composite(neck,(S_//2-90,30))
        im.alpha_composite(body,(0,230))
        ov=_layer(S_,S_+260); od=ImageDraw.Draw(ov)
        for k,a in ((0.28,90),(0.55,70),(0.8,50)):
            od.arc([S_/2-S_/2*k,230+20,S_/2+S_/2*k,230+S_*0.94-20],200,340,fill=(110,60,140,a),width=10)
            od.arc([S_/2-S_/2*k,230+20,S_/2+S_/2*k,230+S_*0.94-20],20,160,fill=(110,60,140,a),width=10)
        od.line([(S_/2,40),(S_/2-30,-10)],fill=(110,170,80,255),width=14)
        od.line([(S_/2,40),(S_/2+34,0)],fill=(110,170,80,255),width=14)
        for dx in (-60,-20,25,65): od.line([(S_/2+dx*0.6,230+S_*0.9),(S_/2+dx,230+S_*0.94+30)],fill=(220,200,170,255),width=7)
        im.alpha_composite(ov)
        return im
    return cached(("onion",),mk)
def onion_half_spr():
    def mk():
        S_=700; im=_layer(S_,S_); d=ImageDraw.Draw(im)
        rings=11
        for i in range(rings):
            r=S_/2*(1-i/rings)
            c=(150,96,170) if i==0 else ((246,236,246) if i%2 else (222,196,230))
            d.ellipse([S_/2-r,S_/2-r*0.96,S_/2+r,S_/2+r*0.96],fill=c)
            if i>0: d.ellipse([S_/2-r,S_/2-r*0.96,S_/2+r,S_/2+r*0.96],outline=(196,150,210),width=4)
        hl=soft_blob(S_,S_,(255,255,255),0.25,1.0); im.alpha_composite(hl,(-S_//6,-S_//6))
        return im
    return cached(("onionhalf",),mk)
def ball(col,r):
    return cached(("ball",col,r),lambda: shaded_ellipse(r*2,r*2,col,0.35,0.55,True))
def drop_spr(r=40,col=(120,200,255)):
    def mk():
        w=r*2; h=int(r*3.1); im=_layer(w,h); d=ImageDraw.Draw(im)
        b=shaded_ellipse(w,w,col,0.4,0.4,True); im.alpha_composite(b,(0,h-w))
        d.polygon([(w/2,0),(w*0.08,h-w*0.62),(w*0.92,h-w*0.62)],fill=col+(255,))
        d.ellipse([w*0.3,h-w*0.8,w*0.45,h-w*0.55],fill=(255,255,255,170))
        return im
    return cached(("drop",r,col),mk)
def puff_spr(): return cached(("puff",),lambda: soft_blob(160,160,GAS,0.85,0.7))
def knife_spr():
    def mk():
        Lh=900; im=_layer(Lh,200); d=ImageDraw.Draw(im)
        blade=lin_grad(600,130,(238,242,250),(150,160,185))
        m=Image.new("L",(600,130),0); ImageDraw.Draw(m).polygon([(0,130),(600,130),(600,0),(70,20)],fill=255); blade.putalpha(m)
        im.alpha_composite(blade,(0,40))
        d.line([(10,166),(600,166)],fill=(255,255,255,200),width=5)
        handle=lin_grad(300,110,(150,100,70),(80,50,35),radius=40); im.alpha_composite(handle,(590,55))
        for x in (660,760,850): d.ellipse([x-12,98,x+12,122],fill=(220,220,230,255))
        return im
    return cached(("knife",),mk)
def cell_spr(w=1100,h=560):
    def mk():
        im=_layer(w,h); d=ImageDraw.Draw(im)
        d.rounded_rectangle([0,0,w-1,h-1],radius=90,fill=(196,140,210,255))
        inner=lin_grad(w-40,h-40,(132,92,168),(96,62,132),radius=74); im.alpha_composite(inner,(20,20))
        vac=shaded_ellipse(int(w*0.42),int(h*0.72),(170,130,205),0.35,0.35,True); im.alpha_composite(vac,(int(w*0.53),int(h*0.14)))
        nuc=shaded_ellipse(170,150,(90,50,120),0.25,0.5,True); im.alpha_composite(nuc,(90,h-220))
        random.seed(2)
        for i in range(30):
            x=random.uniform(60,w*0.48); y=random.uniform(50,h-50); r=random.uniform(4,9)
            d.ellipse([x-r,y-r,x+r,y+r],fill=(170,130,200,140))
        hl=soft_blob(w,int(h*0.5),(255,255,255),0.10,1.0); im.alpha_composite(hl,(0,-int(h*0.15)))
        return im
    return cached(("cell",w,h),mk)
def small_cell_spr(w=190,h=140):
    def mk():
        im=_layer(w,h); d=ImageDraw.Draw(im)
        d.rounded_rectangle([0,0,w-1,h-1],radius=34,fill=(196,140,210,255))
        inner=lin_grad(w-12,h-12,(138,98,172),(100,66,136),radius=30); im.alpha_composite(inner,(6,6))
        v=shaded_ellipse(int(w*0.4),int(h*0.6),(170,130,205),0.3,0.3,True); im.alpha_composite(v,(int(w*0.52),int(h*0.2)))
        return im
    return cached(("scell",w,h),mk)
def enzyme_spr(col,r=70):
    def mk():
        im=shaded_ellipse(r*2,r*2,col,0.35,0.5,True)
        m=im.getchannel("A"); md=ImageDraw.Draw(m); md.pieslice([0,0,r*2,r*2],-28,28,fill=0); im.putalpha(m)
        return im
    return cached(("enz",col,r),mk)
def brain_spr():
    def mk():
        im=_layer(420,320)
        for dx,dy,k in ((-90,0,0.62),(90,0,0.62),(0,-60,0.66),(-50,60,0.52),(55,60,0.52),(0,30,0.6)):
            b=shaded_ellipse(int(260*k),int(240*k),(255,150,170),0.3,0.4,True); im.alpha_composite(b,(int(210+dx-130*k),int(160+dy-120*k)))
        d=ImageDraw.Draw(im)
        for a in range(6):
            x=110+a*40; d.arc([x-30,90,x+30,210],200,330,fill=(200,90,120,160),width=7)
        d.line([(210,40),(210,280)],fill=(200,90,120,200),width=8)
        return im
    return cached(("brain",),mk)
def eye_side_spr():
    def mk():
        im=_layer(700,560); d=ImageDraw.Draw(im)
        ball_=shaded_ellipse(460,460,(245,242,248),0.2,0.35,True,rim=(220,190,200)); im.alpha_composite(ball_,(60,50))
        # red vessels
        random.seed(4)
        for i in range(7):
            x0=80+random.random()*60; y0=150+random.random()*260
            d.line([(x0,y0),(x0+60+random.random()*60,y0+random.uniform(-30,30)),(x0+120,y0+random.uniform(-50,50))],fill=(230,120,130,150),width=4)
        # iris/lens at front (right side)
        d.ellipse([440,190,520,370],fill=(46,150,170,255)); d.ellipse([465,240,505,320],fill=(20,24,52,255))
        lens=shaded_ellipse(70,150,(210,230,255),0.3,0.2,True); im.alpha_composite(lens,(430,205))
        # cornea bulge (transparent)
        d.chord([470,150,620,410],-80,80,fill=(180,230,255,90),outline=(220,245,255,230),width=6)
        return im
    return cached(("eyeside",),mk)
def eye_front(canvas,x,y,r,open_=1.0):
    h=r*0.62*open_; pts=[]
    for i in range(41):
        tt=i/40; pts.append((x-r+2*r*tt,y-h*math.sin(math.pi*tt)))
    for i in range(41):
        tt=1-i/40; pts.append((x-r+2*r*tt,y+h*math.sin(math.pi*tt)))
    poly(canvas,pts,(250,250,252,255))
    if open_>0.3:
        put(canvas,ball(TEAL,90),x,y,r*0.42/90*min(1,open_*1.2))
        circle(canvas,x,y,r*0.17,fill=NAVY+(255,)); circle(canvas,x+r*0.12,y-r*0.12,r*0.06,fill=(255,255,255,255))
def mouse_spr():
    def mk():
        im=_layer(520,300); d=ImageDraw.Draw(im)
        d.line([(400,200),(470,170),(510,230)],fill=(150,150,175,255),width=10)
        b=shaded_ellipse(300,200,(170,172,195),0.3,0.45,True); im.alpha_composite(b,(160,90))
        hd=shaded_ellipse(180,150,(180,182,205),0.3,0.45,True); im.alpha_composite(hd,(40,90))
        e=shaded_ellipse(100,100,(180,182,205),0.3,0.4,False); im.alpha_composite(e,(110,20))
        d.ellipse([128,38,192,102],fill=(240,180,200,255))
        d.ellipse([70,140,88,158],fill=(20,24,52,255)); d.ellipse([34,160,52,178],fill=(255,140,170,255))
        for dy in (-12,0,12): d.line([(40,170+dy),(0,160+dy*2)],fill=(230,230,240,200),width=3)
        return im
    return cached(("mouse",),mk)
def trophy_spr():
    def mk():
        im=_layer(300,340); d=ImageDraw.Draw(im)
        cup=lin_grad(200,150,(255,225,120),(210,150,30)); m=Image.new("L",(200,150),0); ImageDraw.Draw(m).chord([0,-150,200,150],0,180,fill=255); cup.putalpha(m)
        im.alpha_composite(cup,(50,40))
        d.arc([10,50,90,150],90,270,fill=(240,190,60,255),width=14); d.arc([210,50,290,150],270,90,fill=(240,190,60,255),width=14)
        d.rectangle([135,185,165,250],fill=(220,165,40,255)); d.rounded_rectangle([80,250,220,300],radius=10,fill=(200,150,30,255))
        d.ellipse([95,55,125,110],fill=(255,255,255,120))
        return im
    return cached(("trophy",),mk)
def tube_spr():
    def mk():
        im=_layer(180,520); d=ImageDraw.Draw(im)
        d.rounded_rectangle([30,0,150,500],radius=60,fill=(220,235,255,70),outline=(230,240,255,230),width=7)
        liq=lin_grad(106,250,(255,190,90),(230,120,40),radius=50); im.alpha_composite(liq,(37,243))
        d.rectangle([20,0,160,24],fill=(230,240,255,230))
        d.line([(55,40),(55,440)],fill=(255,255,255,110),width=10)
        return im
    return cached(("tube",),mk)
def snow_spr():
    def mk():
        im=_layer(260,260); d=ImageDraw.Draw(im); c=(160,215,255,255); cx=cy=130; r=110
        for k in range(6):
            a=k*math.pi/3; d.line([(cx,cy),(cx+math.cos(a)*r,cy+math.sin(a)*r)],fill=c,width=16)
            for s2 in (1,-1):
                mx,my=cx+math.cos(a)*r*0.6,cy+math.sin(a)*r*0.6
                d.line([(mx,my),(mx+math.cos(a+s2*0.8)*r*0.33,my+math.sin(a+s2*0.8)*r*0.33)],fill=c,width=12)
        g=im.filter(ImageFilter.GaussianBlur(10)); out=_layer(260,260); out.alpha_composite(g); out.alpha_composite(im); return out
    return cached(("snow",),mk)
def goggles_spr():
    def mk():
        im=_layer(420,200); d=ImageDraw.Draw(im)
        d.line([(10,90),(410,90)],fill=(255,107,107,255),width=18)
        for x in (60,230):
            lens=lin_grad(140,100,(150,220,255),(60,140,220),radius=40); im.alpha_composite(lens,(x,40))
            d.rounded_rectangle([x,40,x+140,140],radius=40,outline=(247,244,234,255),width=10)
            d.line([(x+30,60),(x+60,60)],fill=(255,255,255,200),width=8)
        d.line([(200,90),(230,90)],fill=(247,244,234,255),width=10)
        return im
    return cached(("gog",),mk)
def hourglass_spr(k):
    im=_layer(200,280); d=ImageDraw.Draw(im)
    d.rounded_rectangle([10,0,190,24],radius=8,fill=(200,150,90,255)); d.rounded_rectangle([10,256,190,280],radius=8,fill=(200,150,90,255))
    d.polygon([(30,24),(170,24),(108,140),(170,256),(30,256),(92,140)],fill=(200,230,255,110),outline=(230,245,255,255))
    d.polygon([(30+50*k,24+90*k),(170-50*k,24+90*k),(100,135)],fill=(255,201,60,255))
    d.polygon([(100,250-90*(k)),(160,252),(40,252)],fill=(255,201,60,255))
    if k<0.98: d.line([(100,140),(100,250)],fill=(255,201,60,255),width=4)
    return im
def qbubble_spr():
    def mk():
        im=_layer(400,420); d=ImageDraw.Draw(im)
        b=shaded_ellipse(360,360,YEL,0.3,0.3,True); 
        d.polygon([(110,290),(40,400),(200,330)],fill=YEL+(255,)); im.alpha_composite(b,(20,10))
        d.text((200,195),"?",font=font(900,300),fill=NAVY,anchor="mm")
        return im
    return cached(("qb",),mk)
