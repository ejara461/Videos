# Audio "Max y la noche de velitas": música (Gemini) + voz (ElevenLabs, continua, +0.3 s) + efectos suaves.
import subprocess, numpy as np, wave
SR=44100; DUR=56.0; N=int(DUR*SR); rng=np.random.default_rng(53); V=0.3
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
M='../musica/'
PARTES=[(M+'alegre_golden_hour_fiesta.mp3',0.0,10.9,0.0),(M+'triste_the_fading_afternoon.mp3',0.0,9.4,10.3),(M+'esperanza_first_light_on_the_porch.mp3',0.0,37.4,19.1)]
mus=np.zeros((N,2))
for k,(f,a,b,at) in enumerate(PARTES):
    x=load(f)[int(a*SR):int(b*SR)].copy(); n=int(0.6*SR)
    if k>0: x[:n]*=np.linspace(0,1,n)[:,None]
    if k<len(PARTES)-1: x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
voz=load('../voz/voz_velitas_elevenlabs.mp3',1)
vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
sq=lambda f,d: np.sign(np.sin(2*np.pi*f*T(d)))*0.5
def lose(at):
    for q,f in enumerate([660,494,330]): add(sq(f,0.09)*env(int(SR*0.09)),at+q*0.08,0.5)
def gain(at):
    for q,f in enumerate([523,659,784,1046]): add(sq(f,0.07)*env(int(SR*0.07)),at+q*0.06,0.4)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,700,int(SR*0.07)))/SR)*env(int(SR*0.07)),at,0.6)
def soft_boom(at,g):
    d=1.4; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); e=np.exp(-T(d)*3.0); e[:int(0.03*SR)]*=np.linspace(0,1,int(0.03*SR))
    add(y/np.max(np.abs(y))*e,at,g)
def chime(at,g=0.3):
    for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.07,g)
def match(at): t=T(0.4); add(rng.uniform(-1,1,len(t))*np.exp(-t*12)*0.5,at,0.4)
chime(0.3,0.25)
for at in [4.2,5.0,5.8]: match(at)
t=T(0.35); add(np.sin(2*np.pi*np.cumsum(np.linspace(500,1100,len(t)))/SR)*env(len(t))*0.5,11.5,0.4)  # ¡uy!
t=T(0.3); add(rng.uniform(-1,1,len(t))*np.exp(-t*15),13.1,0.5)                                       # farol cae
lose(12.1); lose(13.3); lose(17.0)
for at in [16.2,16.8,17.3]: soft_boom(at,0.3)
pop(21.8)
for at in [23.7,25.5,26.4,28.0,30.0,32.1,34.4]: pop(at)
for q in range(3): gain(41.3+q*0.5)
chime(43.6,0.2)
mix=mus*(0.30-0.20*pres)[:,None]+vt[:,None]+fx[:,None]*0.35
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_velitas_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
