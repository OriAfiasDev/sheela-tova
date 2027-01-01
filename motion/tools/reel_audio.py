# Sound design for the style reel: pad, pulse, whooshes into cuts, impacts on text slams, logo chime.
import numpy as np, subprocess, wave, sys
from scipy.signal import lfilter
SR=48000; D=27.5; N=int(SR*D); t=np.arange(N)/SR
rng=np.random.default_rng(4); out=np.zeros((N,2))
def lp1(x,k): return lfilter([k],[1,-(1-k)],x)
beat=60/96
chords=[(0,[55.0,65.41,82.41,110.0]),(6.5,[49.0,61.74,73.42,98.0]),(13,[43.65,55.0,65.41,87.31]),(19.5,[55.0,69.3,82.41,110.0]),(24.4,[65.41,82.41,98.0,130.81])]
pad=np.zeros(N)
for ci,(st,fr) in enumerate(chords):
    en=chords[ci+1][0] if ci+1<len(chords) else D
    w=np.clip(np.minimum((t-st+0.3)/0.6,(en+0.3-t)/0.6),0,1)
    for f in fr:
        for det in (-0.12,0.12): pad+=w*np.sin(2*np.pi*f*(1+det/100)*t+rng.random()*6)*0.05
        pad+=w*np.sin(2*np.pi*f*2*t)*0.012
pad*=0.6+0.4*np.clip(t/3,0,1)
kick=np.zeros(N)
for k in np.arange(2.0,24.2,beat):
    i0=int(k*SR); n=int(0.35*SR); x=np.arange(n)/SR
    s=np.sin(2*np.pi*(45+70*np.exp(-x*30))*x)*np.exp(-x*9)*0.55; kick[i0:i0+n]+=s[:max(0,min(n,N-i0))]
hat=np.zeros(N)
for k in np.arange(13.0,19.4,beat/2):
    i0=int(k*SR); n=int(0.05*SR); hat[i0:i0+n]+=rng.standard_normal(n)*np.exp(-np.arange(n)/SR*90)*0.05
hat=hat-lp1(hat,0.3)
def add(i0,y,pan=0):
    n=min(len(y),N-i0); out[i0:i0+n,0]+=y[:n]*(1-pan); out[i0:i0+n,1]+=y[:n]*(1+pan)
def impact(at,g):
    n=int(1.6*SR); x=np.arange(n)/SR
    add(int(at*SR),(np.sin(2*np.pi*(38+120*np.exp(-x*25))*x)*np.exp(-x*3.5)+rng.standard_normal(n)*np.exp(-x*14)*0.35)*g)
for a,g in [(0.5,0.9),(1.35,0.75),(24.75,1.0),(25.0,0.6)]: impact(a,g)
def whoosh(end,length=0.9,g=0.5):
    n=int((length+0.25)*SR); x=np.arange(n)/SR; nz=rng.standard_normal(n)
    k=0.02+0.4*np.clip(x/length,0,1); y=np.zeros(n); acc=0.0
    for i in range(n): acc+=k[i]*(nz[i]-acc); y[i]=acc
    y*=np.clip(x/length,0,1)**2.2*np.exp(-np.maximum(0,x-length)*18)*g*2.2
    i0=int((end-length)*SR); pan=np.linspace(-0.6,0.6,n); m=min(n,N-i0)
    out[i0:i0+m,0]+=(y*(1-pan)/1.2)[:m]; out[i0:i0+m,1]+=(y*(1+pan)/1.2)[:m]
for c in (6.5,13.0,19.5): whoosh(c)
whoosh(24.4,1.3,0.7)
sp=np.zeros(N)
for k in rng.uniform(2.9,5.5,70):
    i0=int(k*SR); n=int(0.12*SR); x=np.arange(n)/SR; sp[i0:i0+n]+=np.sin(2*np.pi*rng.uniform(2500,6000)*x)*np.exp(-x*40)*0.03
for f,d in [(523.25,0),(659.25,0.08),(783.99,0.16),(1046.5,0.24)]:
    n=int(1.8*SR); x=np.arange(n)/SR; add(int((24.78+d)*SR),np.sin(2*np.pi*f*x)*np.exp(-x*2.2)*0.07)
mono=pad+kick+hat+sp; out[:,0]+=mono; out[:,1]+=mono
out*=(np.clip((D-t)/1.3,0,1)*np.clip(t/0.4,0,1))[:,None]; out/=np.max(np.abs(out))*1.12
with wave.open('/tmp/reel.wav','wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((out*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/reel.wav','-af','loudnorm=I=-15:TP=-1.5','-c:a','aac','-b:a','192k',sys.argv[1]],check=True); print('ok')
