# Audio "Lila y el árbol de Navidad" (3D): música (Gemini) + voz (ElevenLabs, continua, +0.3 s) + efectos.
# Sale a bartolo3d/public/arbol_audio.mp3; la composición "Arbol" de Remotion lo incluye en el render.
import subprocess, numpy as np, wave
SR=44100; DUR=61.5; N=int(DUR*SR); rng=np.random.default_rng(41); V=0.3
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
M='../musica/'
PARTES=[(M+'alegre_golden_hour_fiesta.mp3',0.0,8.9,0.0),(M+'triste_the_fading_afternoon.mp3',0.0,13.6,8.3),(M+'esperanza_first_light_on_the_porch.mp3',0.0,40.5,21.3)]
mus=np.zeros((N,2))
for k,(f,a,b,at) in enumerate(PARTES):
    x=load(f)[int(a*SR):int(b*SR)].copy(); n=int(0.6*SR)
    if k>0: x[:n]*=np.linspace(0,1,n)[:,None]
    if k<len(PARTES)-1: x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
voz=load('../voz/voz_arbol_elevenlabs.mp3',1)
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
def chime(at,g=0.3):
    for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.07,g)
def crash(at):
    t=T(0.7); n=rng.uniform(-1,1,len(t)); y=n-np.concatenate([[0],n[:-1]])
    add(y*np.exp(-t*7)*0.5,at,0.8)
    for q in range(8): tt=T(0.12); add(np.sin(2*np.pi*(2500+q*410)*tt)*np.exp(-tt*40),at+0.02+q*0.05,0.25)
chime(0.3); chime(5.4,0.2); chime(48.4)
t=T(1.2); add(np.sin(2*np.pi*(90+20*np.sin(2*np.pi*3*t))*t)*env(len(t),0.2,0.4)*0.5,9.8,0.6)   # crujido del árbol
crash(11.3)
for q in range(6): t=T(0.06); add(rng.uniform(-1,1,len(t))*np.exp(-t*60),16.0+q*0.18,0.3)    # mordisqueo
lose(11.4); lose(16.5); lose(17.5)
pop(21.8)
for at in [24.4,26.6,29.8,31.6,33.6,38.6,40.6]: pop(at)
t=T(0.05); add(np.sin(2*np.pi*1200*t)*np.exp(-t*90),40.9,0.6)                                     # interruptor
for q in range(3): gain(48.5+q*0.45)
mix=mus*(0.30-0.20*pres)[:,None]+vt[:,None]+fx[:,None]*0.35
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_arbol_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
