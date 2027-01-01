# Build timeline.json (scene starts + absolute word timings) and the mixed audio track for an episode.
import json, sys, subprocess, wave, numpy as np
from scipy.signal import lfilter
SCRIPT, AUD, OUTD = sys.argv[1], sys.argv[2], sys.argv[3]
PAD_IN, PAD_OUT = 0.3, 0.45
sc = json.load(open(SCRIPT))['scenes']
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).strip())
plan=[]; t0=0.0
for i,s in enumerate(sc):
    a=f"{AUD}/{i:02d}-{s['id']}.mp3"; ad=dur(a); D=round(ad+PAD_IN+PAD_OUT,3)
    words=json.load(open(a.replace('.mp3','.json'))); toks=s['text'].split()
    if len(toks)==len(words):
        for w,tk in zip(words,toks): w['w']=tk
    for w in words: w['t']=round(t0+PAD_IN+w['t'],3); w['d']=round(w['d'],3)
    plan.append(dict(id=s['id'],start=round(t0,3),D=D,text=s['text'],words=words,audio=a)); t0+=D
total=round(t0,3)
json.dump({'total':total,'scenes':[{k:v for k,v in p.items() if k!='audio'} for p in plan]},open(OUTD+'/timeline.json','w'),ensure_ascii=False)
sr=48000; N=int((total+0.5)*sr); narr=np.zeros(N,dtype=np.float32)
for p in plan:
    x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',p['audio'],'-f','f32le','-ac','1','-ar',str(sr),'-']),dtype=np.float32)
    s0=int((p['start']+PAD_IN)*sr); narr[s0:s0+len(x)]+=x[:N-s0]
t=np.arange(N)/sr; rng=np.random.default_rng(7); mus=np.zeros(N)
def lp1(x,k): return lfilter([k],[1,-(1-k)],x)
# music: minor progression pad + soft pulse, changes every 4 bars, brighter in second half
bpm=92; beat=60/bpm; bar=4*beat
prog_=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]
for ci in range(int(total/(2*bar))+2):
    ch=prog_[ci%4]; a=int(ci*2*bar*sr); b=min(N,int((ci+1)*2*bar*sr)+sr)
    if a>=N: break
    tt=np.arange(b-a)/sr; env=np.minimum(1,tt/1.0)*np.exp(-np.maximum(0,tt-2*bar)*3)
    for m in ch:
        fr=440*2**((m-69-12)/12)
        for det in (-0.1,0.1): mus[a:b]+=0.03*env*np.sin(2*np.pi*fr*(1+det/100)*tt+rng.random()*6)
        mus[a:b]+=0.008*env*np.sin(2*np.pi*fr*2*tt)
k=np.zeros(N)
for kk in np.arange(0.0,total,beat):
    i0=int(kk*sr); n=int(0.3*sr); x=np.arange(n)/sr; s=np.sin(2*np.pi*(45+60*np.exp(-x*30))*x)*np.exp(-x*10)*0.18
    k[i0:i0+n]+=s[:max(0,min(n,N-i0))]
arp=np.zeros(N)
for j,kk in enumerate(np.arange(0.0,total,beat/2)):
    ch=prog_[int(kk/(2*bar))%4]; m=ch[j%3]+12; fr=440*2**((m-69)/12); i0=int(kk*sr); n=int(0.4*sr); x=np.arange(n)/sr
    arp[i0:i0+n]+=(0.012*np.exp(-x*7)*np.sin(2*np.pi*fr*x))[:max(0,min(n,N-i0))]
mus+=k+arp
# transitions: whoosh into every scene start
def whoosh(end,length=0.7,g=0.35):
    n=int((length+0.2)*sr); x=np.arange(n)/sr; nz=rng.standard_normal(n); y=np.zeros(n); acc=0.0
    kk=0.02+0.35*np.clip(x/length,0,1)
    for i in range(n): acc+=kk[i]*(nz[i]-acc); y[i]=acc
    y*=np.clip(x/length,0,1)**2*np.exp(-np.maximum(0,x-length)*18)*g*2
    i0=max(0,int((end-length)*sr)); m=min(n,N-i0); return i0,y[:m]
sfx=np.zeros(N)
for p in plan[1:]:
    i0,y=whoosh(p['start']); sfx[i0:i0+len(y)]+=y
envn=np.convolve(np.abs(narr),np.ones(int(0.3*sr))/(0.3*sr),mode='same')
duck=np.convolve(np.where(envn>0.01,0.38,1.0),np.ones(int(0.25*sr))/(0.25*sr),mode='same')
fade=np.clip(np.minimum(t/1.0,(total-t)/2.5),0,1)
mix=narr+mus*duck*fade+sfx
mix=mix/max(1e-6,np.abs(mix).max())*0.89
with wave.open('/tmp/ep.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/ep.wav','-af','loudnorm=I=-15:TP=-1.5','-c:a','aac','-b:a','192k',OUTD+'/audio.m4a'],check=True)
print('total',total); [print(p['id'],p['start'],p['D']) for p in plan]
