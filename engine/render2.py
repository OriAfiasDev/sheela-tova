import json, sys, os, subprocess, math, wave
import numpy as np
from multiprocessing import Pool
sys.path.insert(0,'/home/user/scripts')
EP='/mnt/project-files/explainer-channel/episodes/001-onion-v2'
AUD='/home/claude/sheela-tova/tts/out/ep001-onion-v3'
OUT='/home/user/build2'; os.makedirs(OUT,exist_ok=True)
FPS=30; PAD_IN=0.35; PAD_OUT=0.55
sc=json.load(open(EP+'/script.json'))['scenes']
def dur(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).strip())
plan=[]; t0=0
for i,s in enumerate(sc):
    a=f"{AUD}/{i:02d}-{s['id']}.mp3"; ad=dur(a); D=ad+PAD_IN+PAD_OUT
    plan.append(dict(id=s['id'],audio=a,ad=ad,D=D,start=t0)); t0+=D
total=t0
def render_scene(k):
    from scenes2 import render_frame
    p=plan[k]; n=int(round(p['D']*FPS)); fn=f"{OUT}/seg{k:02d}.mp4"
    if os.path.exists(fn):
        try:
            if abs(dur(fn)-n/FPS)<0.05: return fn
        except Exception: pass
    proc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1920x1080','-r',str(FPS),'-i','-',
        '-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p',fn],stdin=subprocess.PIPE)
    for f in range(n):
        proc.stdin.write(render_frame(p['id'],f/FPS,p['D']).tobytes())
    proc.stdin.close(); proc.wait(); return fn
if __name__=='__main__':
    json.dump(plan,open(OUT+'/plan.json','w'),ensure_ascii=False,indent=1)
    print('total',round(total,1))
    order=sorted(range(len(plan)),key=lambda k:-plan[k]['D'])
    with Pool(4) as pool: pool.map(render_scene,order)
    with open(OUT+'/list.txt','w') as f:
        for k in range(len(plan)): f.write(f"file 'seg{k:02d}.mp4'\n")
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i',OUT+'/list.txt','-c','copy',OUT+'/video.mp4'],check=True)
    # narration track
    sr=48000; narr=np.zeros(int((total+1)*sr),dtype=np.float32)
    for p in plan:
        raw=subprocess.check_output(['ffmpeg','-v','error','-i',p['audio'],'-f','f32le','-ac','1','-ar',str(sr),'-'])
        x=np.frombuffer(raw,dtype=np.float32); s0=int((p['start']+PAD_IN)*sr); narr[s0:s0+len(x)]+=x
    # music bed: soft pad progression + gentle plucks
    t=np.arange(len(narr))/sr; mus=np.zeros_like(narr)
    chords=[[57,60,64],[53,57,60],[48,52,55],[55,59,62]]  # Am F C G
    cl=4.0
    for ci in range(int(total/cl)+2):
        ch=chords[ci%4]; a=int(ci*cl*sr); b=min(len(mus),int((ci+1)*cl*sr)+sr)
        if a>=len(mus): break
        tt=np.arange(b-a)/sr; env=np.minimum(1,tt/1.2)*np.exp(-np.maximum(0,tt-cl)*3)
        for m in ch:
            fr=440*2**((m-69)/12)
            mus[a:b]+=0.035*env*(np.sin(2*np.pi*fr*tt)+0.3*np.sin(2*np.pi*fr*2*tt+0.5))
        for j in range(4):
            pa=a+int(j*cl/4*sr); pb=min(len(mus),pa+int(1.2*sr))
            if pa>=len(mus): break
            m=ch[j%3]+12; fr=440*2**((m-69)/12); tt=np.arange(pb-pa)/sr
            mus[pa:pb]+=0.03*np.exp(-tt*4)*np.sin(2*np.pi*fr*tt)
    # ducking under narration
    envn=np.convolve(np.abs(narr),np.ones(int(0.3*sr))/(0.3*sr),mode='same')
    duck=np.where(envn>0.01,0.45,1.0).astype(np.float32)
    duck=np.convolve(duck,np.ones(int(0.25*sr))/(0.25*sr),mode='same')
    fade=np.minimum(1,np.minimum(t/1.5,(total-t)/2.5)).clip(0,1)
    mix=narr*1.0+mus*duck*fade
    mix=mix/ max(1e-6,np.abs(mix).max())*0.89
    pcm=(mix*32767).astype(np.int16)
    with wave.open(OUT+'/audio.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm.tobytes())
    subprocess.run(['ffmpeg','-y','-v','error','-i',OUT+'/video.mp4','-i',OUT+'/audio.wav','-c:v','copy','-c:a','aac','-b:a','192k','-shortest',OUT+'/final.mp4'],check=True)
    # captions
    def ts(x): h=int(x//3600); m=int(x%3600//60); s=x%60; return f"{h:02d}:{m:02d}:{s:06.3f}".replace('.',',')
    lines=[]; n=1
    for i,p in enumerate(plan):
        words=json.load(open(p['audio'].replace('.mp3','.json')))
        toks=sc[i]['text'].split()
        if len(toks)==len(words):
            for w,tk in zip(words,toks): w['w']=tk
        chunk=[]
        for w in words:
            chunk.append(w)
            if len(chunk)>=7 or w['w'].endswith(('.','?',',')) and len(chunk)>=3:
                a=p['start']+PAD_IN+chunk[0]['t']; b=p['start']+PAD_IN+chunk[-1]['t']+chunk[-1]['d']
                lines.append(f"{n}\n{ts(a)} --> {ts(b)}\n{' '.join(c['w'] for c in chunk)}\n"); n+=1; chunk=[]
        if chunk:
            a=p['start']+PAD_IN+chunk[0]['t']; b=p['start']+PAD_IN+chunk[-1]['t']+chunk[-1]['d']
            lines.append(f"{n}\n{ts(a)} --> {ts(b)}\n{' '.join(c['w'] for c in chunk)}\n"); n+=1
    open(OUT+'/captions.he.srt','w').write('\n'.join(lines))
    print('done')
