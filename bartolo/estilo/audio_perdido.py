# Audio del tip "animalito perdido": voz (Gemini TTS, +0.3 s) + lluvia al inicio + música + efectos.
import subprocess, numpy as np, wave
SR=44100; DUR=53.5; N=int(DUR*SR); V=0.3; rng=np.random.default_rng(111)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
voz=load('../perdido/voz.wav',1); vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2))
def put(f,a0,b0,at,fade=0.8):
    x=load(f); x=np.concatenate([x,x]); x=x[int(a0*SR):int(b0*SR)].copy(); n=int(fade*SR); x[:n]*=np.linspace(0,1,n)[:,None]; x[-n:]*=np.linspace(1,0,n)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
put('../musica/triste_the_fading_afternoon.mp3',0,7.0,0)
put('../musica/esperanza_first_light_on_the_porch.mp3',0,DUR-5.8,5.8)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
r=rng.uniform(-1,1,int(6.6*SR)); r=r-lpf(r,0.35); e=np.ones(len(r)); n=int(0.6*SR); e[-n:]=np.linspace(1,0,n); add(r*e*0.12,0,1)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(900,600,len(t)))/SR)*np.exp(-t*2)*0.5,1.2,0.3)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,0.6)
for at in [10.9,14.4,18.6,22.5,27.1,30.9]: pop(at)
for q in range(2): t=T(0.15); add(np.sin(2*np.pi*2400*t)*env(len(t)),24.6+q*0.25,0.35)   # bip del lector de microchip
for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),37.4+q*0.07,0.3)
mix=mus*(0.3-0.2*pres)[:,None]+vt[:,None]+fx[:,None]*0.45
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_perdido_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
