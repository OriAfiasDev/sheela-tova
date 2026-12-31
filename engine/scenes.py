from engine import *
def tline(d,t,D,s,y=930,size=46,start=0.3):
    a=eo(prog(t,start,0.5)); text(d,960,y+(1-a)*20,s,size,700,CREAM,"mm",a)

def sc_hook(d,t,D):
    a=eback(prog(t,0.1,0.7)); onion(d,640,560,150*a)
    # knife swings in and chops
    k=prog(t,1.0,1.0); ang=lerp(-0.9,-0.35,eo(k)); chop=abs(math.sin(max(0,t-2.0)*5))*25 if 2.0<t<4.5 else 0
    if k>0: knife(d,380,360+chop,330,ang)
    e=eback(prog(t,2.5,0.6)); 
    if e>0: eye(d,1340,460,140*e,open_=1.0 - 0.25*prog(t,5,1))
    if t>4:
        for i in range(3):
            ph=((t-4)*0.9+i*0.33)%1; drop(d,1300+i*40,560+ph*260,16*(1-ph*0.3))
    a2=eo(prog(t,15.5,0.8))
    if a2>0:
        y=330; line(d,[(800,y),(800+(1180-800)*a2,y)],YEL,6)
        poly(d,[(1180*a2+800*(1-a2),y-14),(1180*a2+800*(1-a2)+22,y),(1180*a2+800*(1-a2),y+14)],YEL)
        chip(d,990,280,"חצי מטר",34,YEL,NAVY,a2)
    a3=prog(t,11,0.6)
    tline(d,t,D,"איך בצל מצליח לגרום לנו לבכות מרחוק?",start=8.5)
    if t>D-6:
        for i in range(4):
            ai=eback(prog(t,D-6+i*0.5,0.5)); 
            if ai>0: circle(d,1140-i*120,820,30*ai,fill=[TEAL,YEL,CORAL,CREAM][i]); text(d,1140-i*120,822,str(i+1),34,800,NAVY,"mm",ai)

def cellgrid(d,cx,cy,cols,rows,cw,ch,alpha=1.0,broken=None,t=0):
    for r in range(rows):
        for c in range(cols):
            x=cx+(c-(cols-1)/2)*cw+(cw/2 if r%2 else 0); y=cy+(r-(rows-1)/2)*ch
            col=mix(NAVY,(110,80,140),alpha); oc=mix(NAVY,ONION,alpha)
            if broken and broken(x,y): 
                rrect(d,x-cw*0.45,y-ch*0.42,x+cw*0.45,y+ch*0.42,14,fill=mix(NAVY,(90,60,110),alpha))
            else:
                rrect(d,x-cw*0.45,y-ch*0.42,x+cw*0.45,y+ch*0.42,14,fill=col,outline=oc,width=4)

def sc_zoom(d,t,D):
    z=eio(prog(t,0,D*0.55)); r=lerp(150,900,z)
    if z<0.95: onion(d,960,560+z*300,r)
    a=eo(prog(t,D*0.45,D*0.4))
    if a>0: cellgrid(d,960,540,9,6,200,150,a)
    if a>0.5: chip(d,960,120,"בתוך הבצל: אלפי תאים",36,YEL,NAVY,eo(prog(t,D*0.6,0.4)))

def sc_cell(d,t,D):
    a=eback(prog(t,0,0.7))
    x0,y0,x1,y1=960-520*a,540-260*a,960+520*a,540+260*a
    rrect(d,x0,y0,x1,y1,40,fill=(110,80,140),outline=ONION,width=8)
    if a>0.9:
        line(d,[(960,y0+20),(960,y1-20)],ONION,10)
        random.seed(3)
        for i in range(9):
            ai=eback(prog(t,5.6+i*0.12,0.4)); px=1100+random.random()*330; py=320+random.random()*360
            wob=math.sin(t*2+i)*6
            if ai>0: molecule(d,px,py+wob,22*ai,YEL)
        for i in range(5):
            ai=eback(prog(t,8.6+i*0.15,0.4)); px=560+(i%3)*130; py=380+(i//3)*170+((i%3)%2)*60
            if ai>0: scissors(d,px,py,48*ai,TEAL,math.sin(t*3+i)*0.3)
        chip(d,1265,215,"חומר עם גופרית",32,YEL,NAVY,eo(prog(t,6.6,0.4)))
        chip(d,655,215,"אנזים",32,TEAL,NAVY,eo(prog(t,9.2,0.4)))
    tline(d,t,D,"כל עוד התא שלם, הם לא נפגשים",y=900,start=D*0.62)

def sc_knife(d,t,D):
    k=eio(prog(t,0.6,2.2)); cut_x=lerp(-200,2100,k)
    def broken(x,y): return abs((y-540)-(x-cut_x)*0)<120 and x<cut_x and abs(y-540)<130
    cellgrid(d,960,540,9,5,200,150,1.0,broken=lambda x,y: abs(y-540)<100 and x<cut_x)
    knife(d,cut_x-380,575,420,0)
    if t>1.2:
        random.seed(7)
        for i in range(40):
            bx=random.uniform(0,1920); 
            if bx>cut_x: continue
            ph=prog(t,1.2+bx/2100*2.2,1.4)
            col=mix(YEL,(255,150,60),eo(prog(t,3.2+bx/2100,0.8)))
            molecule(d,bx+math.sin(i)*40*ph,540+(random.random()-0.5)*180*ph,14,col)
    chip(d,960,150,"נוצר חומר חדש",36,(255,150,60),NAVY,eo(prog(t,D-3.5,0.5)))

def sc_enzyme2(d,t,D):
    # timeline: belief then 2002
    a=eo(prog(t,0,0.6))
    line(d,[(300,250),(300+1320*a,250)],GRAY,6)
    for yr,x,st in (("1990",420,0.3),("2002",1100,7.0),("2013",1500,D-7)):
        ai=eback(prog(t,st,0.5))
        if ai>0: circle(d,x,250,16*ai,fill=YEL if yr!="1990" else GRAY); text(d,x,200,yr,34,800,CREAM,"mm",ai)
    if t<7.0: text(d,420,320,"״הוא הופך לגז לבד״",30,500,GRAY,"mm",eo(prog(t,1,0.5)))
    # orange molecules → pacman enzyme → gas
    e=eback(prog(t,10.8,0.6))
    if e>0:
        mouth=abs(math.sin(t*6))*0.6
        d.pieslice([S(960-110*e),S(600-110*e),S(960+110*e),S(600+110*e)],start=int(math.degrees(mouth/2)),end=int(360-math.degrees(mouth/2)),fill=CORAL)
        chip(d,960,780,"אנזים שני",34,CORAL,NAVY,eo(prog(t,11.3,0.4)))
        for i in range(6):
            ph=((t-10.8)*0.5+i/6)%1
            molecule(d,lerp(1500,1080,ph),600+math.sin(i*2)*40,16,(255,150,60))
        for i in range(5):
            ph=((t-11.3)*0.35+i/5)%1
            gas(d,lerp(860,520,ph),lerp(600,330,ph),lerp(14,40,ph),alpha=1-ph*0.6)
        chip(d,520,450,"גז מדמיע",34,GAS,NAVY,eo(prog(t,14.5,0.4)))
    tr=eback(prog(t,D-7,0.6))
    if tr>0: trophy(d,1500,400,60*tr); chip(d,1500,520,"פרס איג נובל",30,YEL,NAVY,tr)

def sc_mist(d,t,D):
    # side view
    line(d,[(300,820),(1620,820)],(140,100,70),18)
    onion(d,960,700,110)
    kd=eio(prog(t,10.3,1.2)); knife(d,760,lerp(420,640,kd),420,0)
    if t>3.2:
        random.seed(11)
        for i in range(70):
            ang=random.uniform(-2.4,-0.7); spd=random.uniform(250,600); st=12.0+random.random()*1.5
            tt=t-st
            if tt<0: continue
            tt=tt%1.3
            x=960+math.cos(ang)*spd*tt; y=620+math.sin(ang)*spd*tt+180*tt*tt
            if y<820: circle(d,x,y,5,fill=GAS)
    a=eo(prog(t,17,0.6))
    if a>0:
        line(d,[(1700,820),(1700,820-420*a)],YEL,4)
        chip(d,1700,370,"עד 2/3 מטר",30,YEL,NAVY,a)
    chip(d,960,130,"מצלמות מהירות במיוחד",34,TEAL,NAVY,eo(prog(t,0.5,0.5)))
    tline(d,t,D,"התאים נדחסים, והלהב משחרר ערפל של טיפות",y=930,start=13.2)

def sc_speed(d,t,D):
    text(d,960,140,"מהירות, במטרים לשנייה",44,800,CREAM,"mm",eo(prog(t,0,0.5)))
    rows=[("סכין של שף",1,STEEL,10.2),("טיפות שיעול",20,TEAL,7.0),("ערפל בצל",40,GAS,0.8)]
    order=[1,2,0]
    for idx,(lab,v,col,st) in enumerate(rows):
        y=330+idx*190; g=eo(prog(t,st,1.2))
        text(d,1740,y,lab,40,700,CREAM,"rm",eo(prog(t,st-0.3,0.3)))
        L=max(14,950*v/40)*g
        if g>0: rrect(d,1400-L,y-45,1400,y+45,20,fill=col)
        if g>0.05: text(d,1400-L-30,y,str(int(round(v*g))),44,800,CREAM,"rm")
    tline(d,t,D,"הערפל מגיע בדיוק לגובה הפנים",y=950,start=D-6)

def sc_eye(d,t,D):
    eye(d,960,620,240,open_=1-0.2*prog(t,D-6,1))
    chip(d,960,900,"קרנית",30,CREAM,NAVY,eo(prog(t,2,0.4)))
    for i in range(6):
        ph=((t*0.5)+i/6)%1
        if t>0.5: gas(d,960+math.sin(i*3)*200,lerp(300,560,ph),16,alpha=1-ph*0.5)
    b=eback(prog(t,7.8,0.5))
    if b>0: brain(d,420,260,90*b)
    if t>8: 
        p=prog(t,8.2,1.5); line(d,[(820,560),(lerp(820,480,p),lerp(560,320,p))],YEL,8)
        chip(d,420,400,"מוח",30,CORAL,NAVY,eo(prog(t,8.2,0.4)))
    gl=eback(prog(t,11,0.5))
    if gl>0:
        circle(d,1300,360,50*gl,fill=(120,200,255)); chip(d,1300,260,"בלוטת דמעות",30,(120,200,255),NAVY,gl)
        p=prog(t,11.3,1.5); line(d,[(480,320),(lerp(480,1250,p),lerp(320,360,p))],YEL,8)
    if t>12.6:
        for i in range(4):
            ph=((t-12.6)*0.8+i/4)%1; drop(d,1120+i*30,700+ph*300,18)
    tline(d,t,D,"לא עצב, מערכת שטיפה",y=980,start=D-4.5)

def sc_trap(d,t,D):
    onion(d,1100,600,140)
    mx=lerp(1700,1330,eo(prog(t,14.5,1.5)))-0
    mouse(d,mx+(140*eo(prog(t,23.5,0.8))),640,60,flip=1)
    if t>22.5:
        for i in range(5):
            ph=((t-22.5)*0.4+i/5)%1; gas(d,1250+math.sin(i)*60,lerp(560,250,ph),lerp(18,45,ph),alpha=1-ph*0.6)
    if t<10.8:
        chip(d,960,150,"נחשו לפני שממשיכים",40,YEL,NAVY,eo(prog(t,2.6,0.4))*(1-prog(t,10.3,0.4)))
        text(d,960,300,"?",160,900,YEL,"mm",eo(prog(t,3.0,0.4))*(1-prog(t,10.3,0.4)))
        if 4<t<10.3: chip(d,960,430,"כתבו בתגובות",30,TEAL,NAVY,eo(prog(t,4,0.4)))
    else:
        chip(d,960,150,"מלכודת הגנה",40,CORAL,NAVY,eo(prog(t,10.9,0.5)))
    tline(d,t,D,"אנחנו נופלים לאותה מלכודת, רק עם סכין",y=930,start=D-5)

def sc_tips(d,t,D):
    cards=[("סכין חדה",lambda x,y:knife(d,x-90,y+20,180,0),2.6),("לחתוך לאט",lambda x,y:hourglass(d,x,y,65,t),7.8),
           ("בצל קר",lambda x,y:snowflake(d,x,y,60),11.2),("משקפי שחייה",lambda x,y:goggles(d,x,y,60),17.8)]
    for i,(lab,draw,st) in enumerate(cards):
        a=eback(prog(t,st,0.5))
        if a<=0: continue
        x=1560-i*400; y=520
        rrect(d,x-170*a,y-200*a,x+170*a,y+200*a,36,fill=NAVY3)
        if a>0.8: draw(x,y-40); text(d,x,y+120,lab,38,800,CREAM)
    text(d,960,150,"מה באמת עוזר",48,800,YEL,"mm",eo(prog(t,0,0.4)))

def sc_recap(d,t,D):
    steps=[("תא",lambda x,y:(rrect(d,x-60,y-45,x+60,y+45,14,fill=(110,80,140),outline=ONION,width=4))),
           ("סכין",lambda x,y:knife(d,x-80,y+15,160,0)),("ערפל",lambda x,y:gas(d,x,y,35)),("דמעות",lambda x,y:(eye(d,x,y-10,70),drop(d,x+30,y+60,12)))]
    for i,(lab,draw) in enumerate(steps):
        st=0.5+i*2.8; a=eback(prog(t,st,0.5)); x=1560-i*400; y=420
        if a>0:
            circle(d,x,y,120*a,fill=NAVY3)
            if a>0.8: draw(x,y); text(d,x,y+170,lab,38,800,CREAM)
        if i<3 and t>st+1:
            p=eo(prog(t,st+1,0.6)); line(d,[(x-140,y),(x-140-120*p,y)],YEL,6)
    b=eback(prog(t,10.9,0.6))
    if b>0:
        rrect(d,960-430*b,760-110*b,960+430*b,760+110*b,30,fill=NAVY3)
        if b>0.8:
            onion(d,1270,770,55); circle(d,1270,770,90,outline=TEAL,width=6)
            text(d,880,760,"כבר יש בצל שלא מדמיע",42,800,TEAL)

def comment_box(d,x,y,w,h,txt,t,st):
    a=eback(prog(t,st,0.5))
    if a<=0: return
    rrect(d,x-w/2*a,y-h/2*a,x+w/2*a,y+h/2*a,28,fill=CREAM)
    poly(d,[(x+w*0.3,y+h/2*a-2),(x+w*0.38,y+h/2*a+40*a),(x+w*0.2,y+h/2*a-2)],CREAM)
    if a>0.9:
        n=int(len(txt)*prog(t,st+0.5,2.0)); shown=txt[:n]
        text(d,x+w/2-40,y,shown,40,700,NAVY,"rm")
        if int(t*2)%2==0: d.rectangle([S(x+w/2-50-0),S(y-25),S(x+w/2-44),S(y+25)],fill=NAVY) if n==0 else None
def sub_button(d,x,y,t,st):
    a=eback(prog(t,st,0.5))
    if a<=0: return
    pressed=prog(t,st+1.2,0.2)>0
    col=GRAY if pressed else CORAL
    sc=1-0.08*math.sin(math.pi*prog(t,st+1.1,0.25))
    rrect(d,x-150*a*sc,y-45*a*sc,x+150*a*sc,y+45*a*sc,45,fill=col)
    if a>0.9: text(d,x,y,"עוקבים" if pressed else "מעקב",38,800,WHITE)
    b=eback(prog(t,st+1.6,0.4))
    if b>0:
        bx=x-230; circle(d,bx,y-5,32*b,fill=YEL); rrect(d,bx-40*b,y+10*b,bx+40*b,y+22*b,6,fill=YEL); circle(d,bx,y+32*b,9*b,fill=YEL)
        if b>0.9:
            sw=math.sin(t*14)*0.2*(1-prog(t,st+2.2,0.6))
            line(d,[(bx-55,y-30),(bx-70,y-45)],YEL,5); line(d,[(bx+55,y-30),(bx+70,y-45)],YEL,5)
def sc_end(d,t,D):
    # part 1: CTA, part 2: next episode
    cut=9.6
    if t<cut:
        qbubble(d,1560,330,110*eback(prog(t,0,0.6)))
        text(d,1400,320,"יש לכם שאלה טובה?",64,900,CREAM,"rm",eo(prog(t,0.3,0.5)))
        comment_box(d,1000,560,1000,130,"למה... ?",t,1.0)
        chip(d,1000,680,"כתבו בתגובות",30,TEAL,NAVY,eo(prog(t,1.8,0.4)))
        sub_button(d,1000,820,t,6.3)
    else:
        tt=t-cut
        a=eback(prog(tt,0,0.7)); qbubble(d,1300,500,150*a)
        text(d,1080,440,"שאלה טובה",110,900,CREAM,"rm",eo(prog(tt,0.4,0.5)))
        chip(d,1080,600,"בפרק הבא: למה השמיים כחולים?",36,YEL,NAVY,eo(prog(tt,1,0.5)),anchor="rm")

SCENES={"hook":sc_hook,"zoom":sc_zoom,"cell":sc_cell,"knife":sc_knife,"enzyme2":sc_enzyme2,"mist":sc_mist,
        "speed":sc_speed,"eye":sc_eye,"trap":sc_trap,"tips":sc_tips,"recap":sc_recap,"end":sc_end}
STEPS={"cell":1,"knife":2,"enzyme2":3,"mist":4,"speed":4}
def render_frame(sid,t,D):
    img=background(); d=ImageDraw.Draw(img)
    SCENES[sid](d,t,D)
    if sid in STEPS: step_badge(d,t,STEPS[sid])
    if sid!="end": brandmark(d)
    # fade in/out
    out=img.resize((W,H),Image.BOX)
    f=min(prog(t,0,0.25),1-prog(t,D-0.25,0.25))
    if f<1: out=Image.blend(Image.new("RGB",(W,H),NAVY),out,f)
    return out
