import sys; sys.path.insert(0,'/home/user/scripts')
from engine2 import *
import illus as I
c=background(2,(40,46,100)); set_cam()
shadow(c,480,900,520,110,0.55)
put(c,I.onion_spr(),480,560,0.75)
particles=[(700,430),(760,380),(820,340),(880,300),(930,280)]
for i,(x,y) in enumerate(particles): put(c,I.puff_spr(),x,y,0.25+i*0.08,alpha=0.85)
I.eye_front(c,1080,300,120)
for x,y,s in ((1040,440,0.55),(1095,540,0.45),(1035,620,0.38)): put(c,I.drop_spr(),x,y,s)
text(c,1820,560,"למה",160,900,CREAM,"rm")
text(c,1820,760,"בוכים?",180,900,YEL,"rm")
put(c,I.qbubble_spr(),1830,120,0.14)
c.convert("RGB").resize((1920,1080),Image.BOX).resize((1280,720),Image.LANCZOS).save('/mnt/project-files/explainer-channel/episodes/001-onion-v2/thumbnail.png')
