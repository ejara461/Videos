# Audio del tip del rascador: voz (Gemini TTS, +0.3 s) + música de día + efectos (rasguños, pop, premio).
import subprocess, numpy as np, wave
SR=44100; DUR=35.2; N=int(DUR*SR); V=0.3; rng=np.random.default_rng(101)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
voz=load('../rascador/voz.wav',1); vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=load('../musica/dia_coffee_and_clear_skies.mp3'); mus=np.concatenate([mus,mus])[:N]; n=int(0.5*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def rasguno(at): t=T(0.18); y=rng.uniform(-1,1,len(t)); y=y-np.concatenate([[0],y[:-1]]); add(y*np.exp(-t*12)*0.5,at,0.5)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,0.6)
for q in range(8): rasguno(0.1+q*0.28)
for at in [4.4,7.4,8.6,10.8,13.1,16.3,18.0,19.9,21.6]: pop(at)
for q in range(6): rasguno(13.4+q*0.3)
t=T(0.9)
for q,f in enumerate([1568,2093,2637]): add(np.sin(2*np.pi*f*t)*np.exp(-t*5),20.8+q*0.07,0.3)
for q,f in enumerate([1568,2093,2637,3136]): add(np.sin(2*np.pi*f*t)*np.exp(-t*5),23.8+q*0.07,0.3)
mix=mus*(0.32-0.2*pres)[:,None]+vt[:,None]+fx[:,None]*0.4
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_rascador_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
