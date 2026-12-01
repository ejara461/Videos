# Audio del promo "Hecho en Bello" (18 s): coro de "¡Bartolo ya llegó!" + efectos del guion.
import subprocess, numpy as np, wave
SR=44100; DUR=18.0; N=int(DUR*SR); rng=np.random.default_rng(61)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch)
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
mus=load('../musica/cancion_bartolo_ya_llego.mp3')[int(45.6*SR):int(45.6*SR)+N].copy()
n=int(0.3*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(0.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def pop(at,g=0.7): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,g)
for at in [1.25,1.65,2.05]: pop(at)                                     # pines
t=T(0.15); add(rng.uniform(-1,1,len(t))*np.exp(-t*40)+np.sin(2*np.pi*180*t)*np.exp(-t*30),4.85,0.7)   # clac del sello
t=T(1.0); add((np.sin(2*np.pi*1318*t)+0.5*np.sin(2*np.pi*2637*t))*np.exp(-t*5),7.15,0.45)               # ding
for k in range(6): t=T(0.04); add(np.sin(2*np.pi*(2400 if k%2 else 1900)*t)*np.exp(-t*150),9.3+k*0.25,0.5)   # tic-tac
t=T(0.6); add(np.sin(2*np.pi*988*t)*np.exp(-t*5),11.0,0.4); add(np.sin(2*np.pi*784*T(0.9))*np.exp(-T(0.9)*4),11.35,0.4)  # timbre
pop(12.75,0.9); t=T(1.2); add(rng.uniform(-1,1,len(t))*np.exp(-t*3)*0.15,12.8,0.6)                     # caja + confeti
mix=mus*0.6+fx[:,None]*0.45
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_promo_bello_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
