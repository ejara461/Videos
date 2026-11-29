# Audio "El refugio de Michi": música (Gemini) + voz (ElevenLabs, continua, +0.3 s) + efectos suaves.
# Estallidos amortiguados y bajos, para no asustar a las mascotas de quien vea el video.
import subprocess, numpy as np, wave
SR=44100; DUR=63.0; N=int(DUR*SR); rng=np.random.default_rng(23); V=0.3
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
PARTES=[(M+'triste_the_fading_afternoon.mp3',0.0,14.4,0.0),(M+'esperanza_first_light_on_the_porch.mp3',0.0,50.0,13.6)]
mus=np.zeros((N,2))
for k,(f,a,b,at) in enumerate(PARTES):
    x=load(f)[int(a*SR):int(b*SR)].copy(); n=int(0.8*SR)
    if k>0: x[:n]*=np.linspace(0,1,n)[:,None]
    if k<len(PARTES)-1: x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
voz=load('../voz/voz_michi_elevenlabs.mp3',1)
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
def hiss(at,d,g):
    y=rng.uniform(-1,1,int(SR*d)); y=y-lpf(y,0.3); add(y*env(len(y),0.05,0.1),at,g)
for at in [4.6,5.4,10.5,12.6]: lose(at)
G=36.2+4.5
for q in range(4): gain(G+q*0.7)
for at in [4.3,5.1,6.4,9.6,11.2,12.3]: soft_boom(at,0.35)
for at in [33.5,38.0,50.6]: soft_boom(at,0.08)
for at in [19.0,20.4,22.4,25.3,28.2,37.9,41.0,55.1]: pop(at)
for q in range(4): hiss(28.1+q*0.85,0.45,0.25)   # spray de feromonas
hiss(32.9,1.3,0.12)                                # cortinas
mix=mus*(0.30-0.20*pres)[:,None]+vt[:,None]+fx[:,None]*0.35
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_michi_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
