# Audio "Las uñas de Canela": música de día (Gemini) + voz (ElevenLabs, continua, +0.3 s) + efectos.
import subprocess, numpy as np, wave
SR=44100; DUR=59.5; N=int(DUR*SR); rng=np.random.default_rng(31); V=0.3
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
mus=np.zeros((N,2)); x=load('../musica/dia_coffee_and_clear_skies.mp3')
if len(x)<N: x=np.concatenate([x,x])
mus[:]=x[:N]; n=int(0.5*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
voz=load('../voz/voz_unas_elevenlabs.mp3',1)
vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
sq=lambda f,d: np.sign(np.sin(2*np.pi*f*T(d)))*0.5
def lose(at):
    for q,f in enumerate([660,494,330]): add(sq(f,0.09)*env(int(SR*0.09)),at+q*0.08,0.5)
def gain(at):
    for q,f in enumerate([523,659,784,1046]): add(sq(f,0.07)*env(int(SR*0.07)),at+q*0.06,0.4)
def tac(at,g=0.5): t=T(0.05); add((np.sin(2*np.pi*1800*t)+0.6*np.sin(2*np.pi*3100*t))*np.exp(-t*120),at,g)
def snip(at): t=T(0.08); add(rng.uniform(-1,1,len(t))*np.exp(-t*60)*0.6+np.sin(2*np.pi*2600*t)*np.exp(-t*80),at,0.5)
def clic(at): t=T(0.03); add(np.sin(2*np.pi*3500*t)*np.exp(-t*200),at,0.4)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,700,int(SR*0.07)))/SR)*env(int(SR*0.07)),at,0.6)
# timbre al llegar
t=T(0.6); add(np.sin(2*np.pi*988*t)*np.exp(-t*5),0.5,0.35); add(np.sin(2*np.pi*784*T(0.9))*np.exp(-T(0.9)*4),0.9,0.35)
for a in [1.6,2.1,2.6,3.1,3.6]: tac(a,0.35)
for q in range(6): tac(4.5+q*0.5); tac(4.75+q*0.5,0.35)
for q in range(4): tac(7.6+q*0.25,0.4)
add(np.sin(2*np.pi*np.cumsum(np.linspace(900,500,int(SR*0.3)))/SR)*env(int(SR*0.3)),8.6,0.3)   # resbalón
lose(9.9); lose(11.6); lose(18.1)
for q in range(4): snip(15.0+q*0.35)
for q in range(8): tac(17.6+q*0.12,0.3)
for q in range(5): clic(32.5+q*0.45)
t=T(0.25); add(rng.uniform(-1,1,len(t))*np.exp(-t*20)*0.4,35.9,0.4)   # premio
for q in range(2): gain(35.6+q*0.5)
gain(45.2)
for at in [24.4,27.5,31.6,33.5,35.6,38.0,40.0]: pop(at)
mix=mus*(0.30-0.20*pres)[:,None]+vt[:,None]+fx[:,None]*0.35
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_unas_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
