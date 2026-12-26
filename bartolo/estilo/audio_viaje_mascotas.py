# Audio del tip "¿Viajas con tu mascota? Así NO": voz (Gemini TTS, +0.3 s) + música + efectos.
import subprocess, numpy as np, wave
SR=44100; DUR=59.7; N=int(DUR*SR); V=0.3
rng=np.random.default_rng(11)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
voz=load('../viaje_mascotas/voz.wav',1); vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=load('../musica/dia_coffee_and_clear_skies.mp3'); mus=np.concatenate([mus,mus,mus])[:N]; n=int(0.5*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
a,b=int((4.2+V)*SR),int((5.8+V)*SR); mus[a:b]*=0.15; r=int(0.6*SR); mus[b:b+r]*=np.linspace(0.15,1,r)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def chime(at,g=0.3):
    for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.07,g)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,0.6)
def golpe(at):
    t=T(0.35); add(np.sin(2*np.pi*70*t)*np.exp(-t*14)+lp(rng.standard_normal(len(t)),6)*np.exp(-t*30)*0.5,at,1.0)
def tache(at):  # trazo de la X roja
    t=T(0.25); add(lp(rng.standard_normal(len(t)),3)*np.exp(-t*12)*0.6,at,0.5)
for q in range(4): t=T(0.06); add(np.sin(2*np.pi*(220+q*30)*t)*np.exp(-t*40),1.4+V+q*0.12,0.3)   # Bartolo se asoma
golpe(4.2+V); tache(4.25+V)
for at in [8.54,15.38,21.04,26.02,33.8,40.84]: chime(at+V-0.05,0.25)      # cada número
tache(10.9+V)
for at in [11.84,12.78,13.88,18.82,19.6,20.38,23.9,30.22,35.6,36.48,37.7,38.7,39.5]: pop(at+V)
tache(31.86+V); tache(42.94+V); golpe(42.94+V)
chime(47.96+V,0.3); chime(52.5+V,0.25); chime(56.46+V,0.25)
mix=mus*(0.34-0.22*pres)[:,None]+vt[:,None]+fx[:,None]*0.4
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_viaje_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
