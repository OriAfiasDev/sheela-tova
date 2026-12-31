import json, os
from engine2 import *
import illus as I
EP='/mnt/project-files/explainer-channel/episodes/001-onion-v2'
AUD=os.environ.get('AUD','/home/claude/sheela-tova/tts/out/ep001-onion-v3')
PAD_IN=0.35
_sc=json.load(open(EP+'/script.json'))['scenes']
_words={}
for i,s in enumerate(_sc):
    p=f"{AUD}/{i:02d}-{s['id']}.json"
    if os.path.exists(p):
        w=json.load(open(p)); toks=s['text'].split()
        _words[s['id']]=[(tk,x['t']) for tk,x in zip(toks,w)]
def cue(sid,sub,n=1,default=0.0):
    k=0
    for tk,t in _words.get(sid,[]):
        if sub in tk:
            k+=1
            if k==n: return t+PAD_IN
    return default
def title(c,t,s,st,y=960,size=50):
    a=eo(prog(t,st,0.5)); text(c,960,y+(1-a)*25,s,size,800,CREAM,"mm",a)
def particles(c,t,n,seed,x0,y0,spread,speed,life,st,col=GAS,r=5,grav=200,streak=True):
    random.seed(seed); d=D(c)
    for i in range(n):
        ang=random.uniform(*spread); sp=random.uniform(*speed); s0=st+random.random()*1.5
        tt=t-s0
        if tt<0: continue
        tt=tt%life
        vx,vy=math.cos(ang)*sp,math.sin(ang)*sp
        x=x0+vx*tt; y=y0+vy*tt+grav*tt*tt
        a=int(255*(1-tt/life))
        if streak:
            line(c,[(x,y),(x-vx*0.03,y-(vy+2*grav*tt)*0.03)],col+(a,),r*0.9)
        circle(c,x,y,r,fill=col+(a,))
# ----------------------------------------------------------- scenes
def sc_hook(c,t,D_):
    set_cam(960+20*math.sin(t*0.3),540,1.0+0.04*eio(prog(t,0,D_)))
    shadow(c,520,790,420,90)
    rrect(c,180,790,880,830,16,fill=(150,105,70,255)); rrect(c,180,790,880,800,8,fill=(185,135,95,255))
    put(c,I.onion_spr(),520,560,0.55*eback(prog(t,0.1,0.7)))
    k=eio(prog(t,0.8,0.8)); chop=abs(math.sin(max(0,t-1.6)*6))*30 if 1.6<t<4.5 else 0
    put(c,I.knife_spr(),lerp(-200,330,k),330+chop,0.45,rot=0.32*(1-k)+0.18)
    particles(c,t,60,3,560,470,(-0.9,0.35),(500,1100),1.0,1.9,GAS,4,120)
    e=eback(prog(t,1.5,0.6))
    if e>0: I.eye_front(c,1450,430,150*e,1-0.3*prog(t,cue('hook','דמעות',default=9),1))
    td=cue('hook','דמעות',default=9)
    if t>td:
        for i in range(3):
            ph=((t-td)*0.8+i*0.33)%1; put(c,I.drop_spr(),1410+i*40,560+ph*260,0.45*(1-ph*0.3))
    a=eo(prog(t,cue('hook','ארבעים',default=4),0.6))
    if a>0:
        n=int(40*eo(prog(t,cue('hook','ארבעים',default=4),1.2)))
        panel(c,1450,760,420,150,30,(255,255,255),0.08)
        text(c,1450,745,f"{n}",86,900,YEL,"mm",a); text(c,1450,815,"מטר בשנייה",30,700,CREAM,"mm",a)
    cs=cue('hook','שיעול',default=8)
    if t>cs: chip(c,1450,880,"פי 2 משיעול",30,CORAL,NAVY,eo(prog(t,cs,0.4)))
    qa=cue('hook','איך',default=11)
    if t>qa:
        title(c,t,"איך ירק מצליח לגרום לנו לבכות מחצי מטר?",qa,y=170,size=54)
    st=cue('hook','ארבעה',default=18)
    for i in range(4):
        ai=eback(prog(t,st+i*0.25,0.5))
        if ai>0: put(c,I.ball([TEAL,YEL,CORAL,CREAM][i],40),1140-i*120,980,ai); text(c,1140-i*120,982,str(i+1),34,900,NAVY,"mm",ai,False)
def sc_zoom(c,t,D_):
    z=eio(prog(t,0.2,D_*0.8))
    set_cam(960,540,1+z*5.5)
    put(c,I.onion_half_spr(),960,540,0.9)
    a=eo(prog(t,D_*0.55,D_*0.35))
    if a>0:
        set_cam()
        for r in range(6):
            for k in range(10):
                x=60+k*200+(100 if r%2 else 0); y=120+r*165
                put(c,I.small_cell_spr(),x,y,1.0,alpha=a)
        chip(c,960,1000,"בתוך הבצל: אלפי תאים",36,YEL,NAVY,eo(prog(t,D_*0.7,0.4)))
def sc_cell(c,t,D_):
    set_cam(960+30*math.sin(t*0.2),540,1.0+0.03*t/D_)
    a=eback(prog(t,0,0.8)); shadow(c,960,830,1000,90,0.5)
    put(c,I.cell_spr(),960,520,a)
    gs=cue('cell','גופרית',default=6)
    random.seed(3)
    for i in range(10):
        ai=eback(prog(t,gs-0.6+i*0.08,0.4)); px=330+random.random()*420; py=330+random.random()*360
        if ai>0:
            put(c,I.ball(YEL,26),px+math.sin(t*1.5+i)*6,py,ai); put(c,I.ball(YEL,16),px+28+math.sin(t*1.5+i)*6,py-18,ai)
    if t>gs: chip(c,560,210,"חומר עם גופרית",32,YEL,NAVY,eo(prog(t,gs,0.4)))
    en=cue('cell','אנזים',default=9)
    for i in range(5):
        ai=eback(prog(t,en-0.3+i*0.12,0.4)); px=1180+(i%3)*120; py=400+(i//3)*150+((i%3)%2)*50
        if ai>0: put(c,I.enzyme_spr(TEAL,50),px,py+math.sin(t*2+i)*8,ai,rot=math.sin(t*1.5+i)*0.3)
    if t>en: chip(c,1360,210,"אנזים",32,TEAL,NAVY,eo(prog(t,en,0.4)))
    sl=cue('cell','שלם,',default=14)
    if t>sl: title(c,t,"כל עוד התא שלם, הם לא נפגשים",sl,y=900)
    gl=cue('cell','דבק',default=17)
    g=eback(prog(t,gl,0.6))
    if g>0:
        panel(c,960,540,900,420,40,(10,12,30),0.75)
        mixp=eio(prog(t,cue('cell','שמערבבים',default=gl+3),1.2))
        for side,col in ((-1,YEL),(1,TEAL)):
            x=960+side*lerp(230,40,mixp)
            rrect(c,x-60,380,x+60,620,40,fill=col+(255,)); rrect(c,x-30,330,x+30,385,10,fill=(230,230,240,255))
        if mixp>0.9:
            for i in range(8): circle(c,960+math.cos(i+t*3)*160,500+math.sin(i*1.3+t*3)*120,10,fill=(255,150,60,220))
        text(c,960,690,"כל רכיב לבד לא עושה כלום",34,700,CREAM,"mm",g)
def sc_knife(c,t,D_):
    set_cam(960,540,1.05)
    k=eio(prog(t,0.6,2.2)); cut_x=lerp(-200,2100,k)
    for r in range(5):
        for kk in range(10):
            x=60+kk*200+(100 if r%2 else 0); y=200+r*165
            broken=abs(y-530)<90 and x<cut_x
            put(c,I.small_cell_spr(),x,y+(8*math.sin(t*20) if broken and x>cut_x-200 else 0),1.0,alpha=0.45 if broken else 1.0)
    put(c,I.knife_spr(),cut_x-160,540,0.55)
    if t>1:
        random.seed(7)
        for i in range(60):
            bx=random.uniform(0,1920)
            if bx>cut_x: continue
            ph=prog(t,1+bx/2100*2.2,1.4); orange=eo(prog(t,cue('knife','חומר',2,default=6)+bx/4000,0.8))
            col=mix(YEL,(255,140,50),orange)
            put(c,I.ball(col,18),bx+math.sin(i)*50*ph,530+(random.random()-0.5)*200*ph,1.0)
            if i%4==0 and orange<0.5: put(c,I.enzyme_spr(TEAL,30),bx+40+math.cos(i)*40*ph,530+(random.random()-0.5)*160*ph,1.0)
    nc=cue('knife','ונוצר',default=6)
    if t>nc: chip(c,960,130,"נוצר חומר ביניים",36,(255,140,50),NAVY,eo(prog(t,nc,0.4)))
def sc_enzyme2(c,t,D_):
    set_cam(960,540,1.0)
    a=eo(prog(t,0,0.6))
    line(c,[(300,150),(300+1320*a,150)],(150,156,190,255),5)
    for yr,x,st in (("השערה ישנה",500,0.3),("2002",1300,cue('enzyme2','אלפיים',default=6))):
        ai=eback(prog(t,st,0.5))
        if ai>0: put(c,I.ball(YEL if yr=="2002" else GRAY,18),x,150,ai); text(c,x,100,yr,32,800,CREAM,"mm",ai)
    ex=cue('enzyme2','ערבבו',default=10)
    old=1-prog(t,ex-2.2,0.5)
    if old>0 and t>0.6:
        o=eo(prog(t,0.6,0.6))*old
        for i in range(5): put(c,I.ball((255,140,50),20),560+i*45,560+math.sin(t*2+i)*12,1.0,alpha=o)
        line(c,[(800,560),(800+340*eo(prog(t,1.2,0.8)),560)],(247,244,234,int(200*o)),5)
        if t>2: put(c,I.puff_spr(),1300,540,0.8,alpha=o*0.9)
        chip(c,1040,470,"הופך לבד לגז?",32,CREAM,NAVY,eo(prog(t,1.6,0.4))*old)
    tb=eback(prog(t,ex-1.5,0.6))
    if tb>0:
        shadow(c,700,840,220,50); put(c,I.tube_spr(),700,600,0.5*tb)
        pour=prog(t,ex,1.5)
        if 0<pour<1:
            for i in range(5): put(c,I.ball(YEL,14),700+math.sin(i)*20,300+((t*3+i/5)%1)*180,1.0)
            put(c,I.enzyme_spr(TEAL,26),740,300+((t*2)%1)*160,1.0)
    wt=cue('enzyme2','לא',default=14)
    if t>wt and t<cue('enzyme2','שני,',default=20)-0.5:
        b=eback(prog(t,wt,0.4))
        text(c,1150,560,"?",220,900,CORAL,"mm",b)
        chip(c,1150,760,"אין גז",34,CORAL,NAVY,b)
    e2=cue('enzyme2','שני,',default=20)
    e=eback(prog(t,e2-0.4,0.6))
    if e>0:
        mouth=abs(math.sin(t*6))*30
        put(c,I.enzyme_spr(CORAL,90),1250,560,e,rot=math.radians(180+mouth*0.3))
        chip(c,1250,740,"אנזים שני",34,CORAL,NAVY,e)
        for i in range(6):
            ph=((t-e2)*0.5+i/6)%1
            if ph>0: put(c,I.ball((255,140,50),16),lerp(900,1170,ph),560+math.sin(i*2)*30,1.0)
        for i in range(6):
            ph=((t-e2-0.5)*0.35+i/6)%1
            if t>e2+0.5: put(c,I.puff_spr(),lerp(1330,1650,ph),lerp(560,300,ph),lerp(0.3,0.9,ph),alpha=1-ph*0.7)
        gz=cue('enzyme2','לגז',2,default=e2+3)
        if t>gz: chip(c,1650,420,"גז מדמיע",34,GAS,NAVY,eo(prog(t,gz,0.4)))
# ball-and-stick molecule CH3-CH2-CH=S=O (3D, projected)
MOL=[("C",(-2.4,0.3,0)),("C",(-1.2,-0.4,0)),("C",(0.0,0.3,0)),("S",(1.35,-0.3,0)),("O",(2.5,0.4,0)),
     ("H",(-3.2,-0.2,0.7)),("H",(-2.6,1.2,-0.4)),("H",(-2.5,0.6,-1.0)),("H",(-1.2,-1.1,0.8)),("H",(-1.1,-0.9,-0.8)),("H",(0.0,1.3,0.2))]
BONDS=[(0,1),(1,2),(2,3),(3,4),(0,5),(0,6),(0,7),(1,8),(1,9),(2,10)]
COL={"C":(80,86,110),"S":YEL,"O":CORAL,"H":(235,235,245)}; RAD={"C":44,"S":56,"O":46,"H":26}
def molecule(c,cx,cy,scale,ang,alpha=1.0,hide_h=False):
    pts=[]
    for el,(x,y,z) in MOL:
        X=x*math.cos(ang)+z*math.sin(ang); Z=-x*math.sin(ang)+z*math.cos(ang)
        pts.append((el,cx+X*scale,cy+y*scale,Z))
    for a,b in BONDS:
        A,B=pts[a],pts[b]; w=12 if "H" not in (A[0],B[0]) else 8
        line(c,[(A[1],A[2]),(B[1],B[2])],(200,205,225,int(255*alpha)),w)
        if (a,b) in ((2,3),(3,4)):
            dx,dy=B[2]-A[2],-(B[1]-A[1]); n=math.hypot(dx,dy) or 1
            line(c,[(A[1]+dx/n*14,A[2]+dy/n*14),(B[1]+dx/n*14,B[2]+dy/n*14)],(200,205,225,int(255*alpha)),8)
    for el,x,y,z in sorted(pts,key=lambda p:p[3]):
        s=(1+z*0.08)*scale/110
        put(c,I.ball(COL[el],RAD[el]*2),x,y,s*0.5,alpha=alpha)
def sc_molecule(c,t,D_):
    set_cam(960,560,1.0+0.05*t/D_)
    a=eo(prog(t,0.2,0.8))
    molecule(c,900,520,125*eback(prog(t,0.2,0.9)),0.55*math.sin(t*0.45),a)
    for i,(lab,col,w) in enumerate((("פחמן",COL["C"],"פחמן"),("גופרית",YEL,"גופרית"),("חמצן",CORAL,"חמצן"))):
        st=cue('molecule',w,default=3+i)
        ai=eo(prog(t,st,0.4))
        if ai>0:
            y=330+i*110; put(c,I.ball(col,40),1650,y,ai); text(c,1600,y,lab,40,800,CREAM,"rm",ai)
    ev=cue('molecule','מתאדה',default=10)
    if t>ev:
        for i in range(8):
            ph=((t-ev)*0.4+i/8)%1; put(c,I.puff_spr(),700+i*60,lerp(700,250,ph),0.35,alpha=(1-ph)*0.5)
    ig=cue('molecule','איג',default=D_-6)
    g=eback(prog(t,ig-0.5,0.6))
    if g>0:
        panel(c,960,560,760,460,40,(12,14,34),0.88,border=YEL)
        put(c,I.trophy_spr(),960,470,0.5*g); text(c,960,690,"פרס איג נובל 2013",48,900,YEL,"mm",g)
        text(c,960,750,"כימיה",34,700,CREAM,"mm",g)
def sc_mist(c,t,D_):
    z=1.0+0.35*eio(prog(t,cue('mist','שכשהסכין',default=10)-1,2))
    set_cam(960,600,z)
    shadow(c,960,830,700,80)
    rrect(c,300,820,1620,860,16,fill=(150,105,70,255)); rrect(c,300,820,1620,830,8,fill=(185,135,95,255))
    put(c,I.onion_half_spr(),960,690,0.42,rot=math.pi/2)
    kp=cue('mist','שכשהסכין',default=10); kd=eio(prog(t,kp,1.2))
    put(c,I.knife_spr(),900,lerp(420,610,kd),0.5)
    particles(c,t,90,11,960,610,(-2.5,-0.6),(300,700),1.2,kp+1.0,GAS,5,260)
    chip(c,960,140,"צילום במהירות גבוהה",34,TEAL,NAVY,eo(prog(t,cue('mist','צילמו',default=5),0.5)))
    title(c,t,"התאים נדחסים, והלהב משחרר ערפל",cue('mist','נדחסים',default=13),y=980)
def sc_speed(c,t,D_):
    set_cam()
    text(c,960,130,"מי הכי מהיר?",56,900,CREAM,"mm",eo(prog(t,0,0.5)))
    rows=[("סכין של שף",1,STEEL,cue('speed','שף',default=10)),("טיפות שיעול",20,TEAL,cue('speed','שיעול',default=7)),("ערפל בצל",40,GAS,0.6)]
    for i,(lab,v,col,st) in enumerate(rows):
        y=330+i*200; g=eo(prog(t,st,1.6))
        text(c,1760,y,lab,42,800,CREAM,"rm",eo(prog(t,st-0.3,0.3)))
        rrect(c,300,y-50,1420,y+50,50,fill=(255,255,255,18))
        Lx=max(30,1100*v/40)*g
        if g>0:
            rrect(c,1420-Lx,y-50,1420,y+50,50,fill=col+(255,))
            text(c,1420-Lx+60 if Lx>140 else 1420-Lx-60,y,str(int(round(v*g))),46,900,NAVY if Lx>140 else CREAM,"mm",1,False)
    text(c,960,940,"מטרים לשנייה",32,700,GRAY,"mm",eo(prog(t,1,0.4)))
    hg=cue('speed','לגובה',default=15)
    h=eback(prog(t,hg,0.6))
    if h>0:
        panel(c,960,540,700,560,40,(12,14,34),0.9)
        rrect(c,700,800,1220,815,6,fill=(185,135,95,255))
        line(c,[(1100,800),(1100,800-450*eo(prog(t,hg,1.2)))],YEL+(255,),6)
        chip(c,1100,320,"2/3 מטר",32,YEL,NAVY,h)
        circle(c,860,380,70,fill=(240,200,170,255)); rrect(c,790,450,930,800,50,fill=(90,110,200,255))
        I.eye_front(c,885,375,28)
def sc_eye(c,t,D_):
    set_cam(960+80*eio(prog(t,0,3)),560,1.0)
    put(c,I.eye_side_spr(),1050,600,0.62*eback(prog(t,0,0.7)))
    for i in range(7):
        ph=((t*0.45)+i/7)%1
        put(c,I.puff_spr(),1500-ph*120+math.sin(i*3)*30,lerp(300,560,ph),0.3,alpha=(1-ph)*0.8)
    cr=cue('eye','בקרנית,',default=4)
    if t>cr:
        chip(c,1430,820,"קרנית",30,(180,230,255),NAVY,eo(prog(t,cr,0.4)))
        for i in range(6):
            y=470+i*30; line(c,[(1290,y),(1250,y+math.sin(t*8+i)*10)],(255,201,60,int(255*(0.5+0.5*math.sin(t*10+i)))),5,glow=True)
    bm=cue('eye','למוח',default=8)
    b=eback(prog(t,bm-0.6,0.5))
    if b>0:
        put(c,I.brain_spr(),420,260,0.45*b); chip(c,420,420,"מוח",30,CORAL,NAVY,b)
        path=[(1260,520),(900,420),(560,300)]; p=prog(t,bm-0.3,1.2)
        line(c,path,(255,201,60,150),5,glow=True)
        for k in range(3):
            q=(t*0.9+k/3)%1; x=lerp(1260,560,q); y=lerp(520,300,q); circle(c,x,y,10,fill=YEL+(255,))
    bl=cue('eye','בלוטות',default=11)
    g=eback(prog(t,bl-0.4,0.5))
    if g>0:
        put(c,I.ball((255,170,190),70),1180,300,g); chip(c,1180,200,"בלוטת דמעות",30,(255,170,190),NAVY,g)
        line(c,[(560,300),(1120,300)],(120,200,255,170),5,glow=True)
    if t>bl+1:
        for i in range(4):
            ph=((t-bl-1)*0.8+i/4)%1; put(c,I.drop_spr(),1320+i*25,380+ph*420,0.5)
def sc_tears3(c,t,D_):
    set_cam()
    text(c,960,130,"שלושה סוגים של דמעות",56,900,CREAM,"mm",eo(prog(t,0,0.5)))
    cards=[("דמעות בסיס","מגינות על העין כל הזמן",(120,200,255),cue('tears3','בסיס,',default=4)),
           ("דמעות רפלקס","שוטפות עשן, אבק ובצל",GAS,cue('tears3','רפלקס,',default=9)),
           ("דמעות רגש","עדיין בחקירה",CORAL,cue('tears3','רגש,',default=18))]
    for i,(lab,sub,col,st) in enumerate(cards):
        a=eback(prog(t,st-0.3,0.5))
        if a<=0: continue
        x=1500-i*540; y=560
        hi=(i==1 and t>cue('tears3','כלומר,',default=D_-6))
        panel(c,x,y,460*a,560*a,40,(255,255,255),0.16 if hi else 0.08,border=YEL if hi else None)
        if a>0.8:
            put(c,I.drop_spr(50,col),x,y-120,1.0+0.06*math.sin(t*3+i))
            text(c,x,y+60,lab,44,900,CREAM); text(c,x,y+130,sub,30,500,GRAY)
    if t>cue('tears3','בצל,',default=12):
        put(c,I.onion_spr(),960+300,900,0.16*eback(prog(t,cue('tears3','בצל,',default=12),0.5)))
    cl=cue('tears3','כלומר,',default=D_-6)
    if t>cl: chip(c,960,960,"דמעות של בצל: רפלקס, לא עצב",36,YEL,NAVY,eo(prog(t,cl,0.4)))
def sc_trap(c,t,D_):
    set_cam(960,560,1.0)
    rd=cue('trap','מוכנים?',default=9)
    if t<rd+0.8:
        f=1-prog(t,rd+0.3,0.4)
        chip(c,960,180,"נחשו לפני שממשיכים",42,YEL,NAVY,eo(prog(t,cue('trap','רגע,',default=3),0.4))*f)
        text(c,960,470,"?",300,900,YEL,"mm",eback(prog(t,cue('trap','נסו',default=3.5),0.5))*f)
        if t>cue('trap','כתבו',default=5): chip(c,960,720,"כתבו בתגובות",34,TEAL,NAVY,eo(prog(t,cue('trap','כתבו',default=5),0.4))*f)
        return
    tr=cue('trap','מלכודת.',default=11)
    chip(c,960,150,"מלכודת הגנה",42,CORAL,NAVY,eo(prog(t,tr,0.5)))
    shadow(c,900,830,360,70); put(c,I.onion_spr(),900,600,0.5)
    an=cue('trap','חיות',default=15)
    mx=lerp(1900,1270,eo(prog(t,an,1.5)))
    gz=cue('trap','משחרר',default=22)
    mx+=160*eo(prog(t,gz+0.6,0.8))
    put(c,I.mouse_spr(),mx,760,0.38)
    if t>gz:
        for i in range(6):
            ph=((t-gz)*0.4+i/6)%1; put(c,I.puff_spr(),1050+math.sin(i)*70,lerp(600,250,ph),lerp(0.3,0.9,ph),alpha=1-ph*0.6)
    title(c,t,"אנחנו נופלים לאותה מלכודת, רק עם סכין",cue('trap','אנחנו',default=25),y=980)
def sc_tips(c,t,D_):
    set_cam()
    text(c,960,140,"מה באמת עוזר",56,900,YEL,"mm",eo(prog(t,0,0.4)))
    cards=[("סכין חדה",lambda x,y:put(c,I.knife_spr(),x,y,0.32),cue('tips','חדה,',default=2.6)),
           ("לחתוך לאט",lambda x,y:put(c,I.hourglass_spr((t*0.2)%1),x,y,0.62),cue('tips','לאט,',default=7.6)),
           ("בצל קר",lambda x,y:put(c,I.snow_spr(),x,y,0.62,rot=t*0.3),cue('tips','קר',default=11)),
           ("משקפי שחייה",lambda x,y:put(c,I.goggles_spr(),x,y,0.62),cue('tips','שחייה.',default=17))]
    for i,(lab,draw,st) in enumerate(cards):
        a=eback(prog(t,st-0.3,0.5))
        if a<=0: continue
        x=1560-i*400; y=560
        panel(c,x,y,340*a,420*a,40,(255,255,255),0.09)
        if a>0.8: draw(x,y-50); text(c,x,y+130,lab,40,900,CREAM)
def sc_recap(c,t,D_):
    set_cam()
    steps=[("מלכודת בתא",lambda x,y:put(c,I.small_cell_spr(),x,y,0.8),'התאים'),("סכין",lambda x,y:put(c,I.knife_spr(),x,y,0.22),'הסכין'),
           ("ערפל",lambda x,y:put(c,I.puff_spr(),x,y,0.7),'ערפל'),("דמעות רפלקס",lambda x,y:put(c,I.drop_spr(),x,y,0.8),'והעין')]
    for i,(lab,draw,w) in enumerate(steps):
        st=cue('recap',w,default=1+i*2.8); a=eback(prog(t,st-0.3,0.5)); x=1560-i*400; y=400
        if a>0:
            put(c,I.ball(NAVY3,120),x,y,a)
            if a>0.8: draw(x,y); text(c,x,y+170,lab,36,800,CREAM)
        if i<3 and t>st+0.6:
            p=eo(prog(t,st+0.6,0.5)); line(c,[(x-140,y),(x-140-120*p,y)],YEL+(255,),6)
    b=eback(prog(t,cue('recap','ובונוס',default=11),0.6))
    if b>0:
        panel(c,960,780,900*b,200*b,40,(255,255,255),0.09,border=TEAL)
        if b>0.8:
            put(c,I.onion_spr(),1290,765,0.16); circle(c,1290,780,95,outline=TEAL+(255,),width=6)
            text(c,880,780,"כבר יש בצל שלא מדמיע",44,900,TEAL)
def sc_end(c,t,D_):
    set_cam()
    cut=cue('end','ובפרק',default=D_-4.5)-0.2
    if t<cut:
        put(c,I.qbubble_spr(),1560,330,0.42*eback(prog(t,0,0.6)))
        text(c,1400,320,"יש לכם שאלה טובה?",66,900,CREAM,"rm",eo(prog(t,0.3,0.5)))
        a=eback(prog(t,1.0,0.5))
        if a>0:
            panel(c,1000,560,1000*a,140*a,30,CREAM,1.0)
            n=int(9*prog(t,1.5,2.0)); text(c,1460,560,"למה...?"[:n],44,800,NAVY,"rm",1,False)
            chip(c,1000,690,"כתבו בתגובות",30,TEAL,NAVY,eo(prog(t,1.8,0.4)))
        sb=cue('end','ותעקבו,',default=6)
        s=eback(prog(t,sb-0.3,0.5))
        if s>0:
            pressed=t>sb+1.0
            rrect(c,1000-160*s,800-48*s,1000+160*s,800+48*s,48,fill=(GRAY if pressed else CORAL)+(255,))
            text(c,1000,800,"עוקבים" if pressed else "מעקב",38,900,WHITE,"mm",s,False)
            bl=eback(prog(t,sb+1.3,0.4))
            if bl>0:
                bx=760+math.sin(t*14)*6*(1-prog(t,sb+2,0.6)); put(c,I.ball(YEL,40),bx,790,bl); rrect(c,bx-42,805,bx+42,820,6,fill=YEL+(255,))
    else:
        tt=t-cut
        put(c,I.qbubble_spr(),1300,500,0.6*eback(prog(tt,0,0.7)))
        text(c,1080,440,"שאלה טובה",112,900,CREAM,"rm",eo(prog(tt,0.3,0.5)))
        chip(c,1080,600,"בפרק הבא: למה השמיים כחולים?",36,YEL,NAVY,eo(prog(tt,0.8,0.5)),anchor="rm")
SCENES={k[3:]:v for k,v in globals().items() if k.startswith("sc_")}
STEPS={"cell":1,"knife":2,"enzyme2":3,"molecule":3,"mist":4,"speed":4}
def render_frame(sid,t,D_):
    c=background(t)
    SCENES[sid](c,t,D_)
    set_cam()
    if sid in STEPS: chip(c,1840,70,f"צעד {STEPS[sid]} מתוך 4",28,TEAL,NAVY,eo(prog(t,0,0.4)),anchor="rm")
    if sid!="end":
        put(c,I.qbubble_spr(),70,1020,0.065); text(c,108,1022,"שאלה טובה",26,700,GRAY,"lm",1,False)
    out=c.convert("RGB").resize((W,H),Image.BOX)
    f=min(prog(t,0,0.25),1-prog(t,D_-0.25,0.25))
    if f<1: out=Image.blend(Image.new("RGB",(W,H),NAVY),out,f)
    return out
