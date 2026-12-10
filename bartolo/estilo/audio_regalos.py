# Audio del video de regalos de Navidad: voz (Gemini TTS, +0.3 s) + música alegre + campanitas y efectos.
import subprocess, numpy as np, wave
SR=44100; DUR=35.0; N=int(DUR*SR); V=0.3
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
voz=load('../regalos/voz.wav',1); vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=load('../musica/alegre_golden_hour_fiesta.mp3'); mus=np.concatenate([mus,mus])[:N]; n=int(0.5*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def chime(at,g=0.3):
    for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.07,g)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,0.6)
for q in range(6): t=T(0.05); add(np.sin(2*np.pi*(900+q*60)*t)*np.exp(-t*60),0.2+q*0.28,0.3)   # cascabeles al sacudir
for at in [6.2,8.7,10.7,13.0]: pop(at); chime(at+0.3,0.25)
chime(19.7,0.3); chime(24.6,0.25)
mix=mus*(0.34-0.22*pres)[:,None]+vt[:,None]+fx[:,None]*0.4
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_regalos_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
