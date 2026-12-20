# Audio del tip "No regales una mascota en Navidad": voz (Gemini TTS, +0.3 s) + música alegre + efectos.
import subprocess, numpy as np, wave
SR=44100; DUR=45.5; N=int(DUR*SR); V=0.3
rng=np.random.default_rng(7)
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
def lp(x,k): return np.convolve(x,np.ones(k)/k,'same')
voz=load('../no_regales/voz.wav',1); vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=load('../musica/alegre_golden_hour_fiesta.mp3'); mus=np.concatenate([mus,mus])[:N]; n=int(0.5*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
# la música se corta en el "¡ESPERA!" y vuelve suave
a,b=int((2.5+V)*SR),int((4.2+V)*SR); mus[a:b]*=0.15; r=int(0.6*SR); mus[b:b+r]*=np.linspace(0.15,1,r)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def chime(at,g=0.3):
    for q,f in enumerate([1568,2093,2637,3136]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.07,g)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*env(int(SR*0.08)),at,0.6)
def golpe(at):  # sello "¡ESPERA!"
    t=T(0.35); add(np.sin(2*np.pi*70*t)*np.exp(-t*14)+lp(rng.standard_normal(len(t)),6)*np.exp(-t*30)*0.5,at,1.0)
def boom(at,g=0.8):  # pólvora lejana
    t=T(1.2); add(lp(rng.standard_normal(len(t)),40)*np.exp(-t*4)*3+np.sin(2*np.pi*55*t)*np.exp(-t*6),at,g)
def crack(at):
    for q in range(8): t=T(0.03); add(rng.standard_normal(len(t))*np.exp(-t*120),at+q*0.06+rng.random()*0.03,0.25)
for q in range(6): t=T(0.05); add(np.sin(2*np.pi*(900+q*60)*t)*np.exp(-t*60),0.2+q*0.28,0.3)  # cascabeles del regalo
golpe(2.5+V)
for at in [6.9,7.3,7.7]: pop(at+V)                     # hojas del calendario
for at in [9.5,11.9,12.6,13.3]: pop(at+V+0.3); chime(at+V+0.35,0.2)
boom(17.48+V,0.9); crack(17.48+V+0.5); boom(19.0+V,0.5); boom(20.7+V,0.7)
golpe(21.6+V)
chime(24.3+V,0.3)
for at in [26.4,27.5,28.4]: pop(at+V)                  # cama, collar, comida
chime(30.4+V,0.3); chime(33.2+V,0.3); chime(41.9+V,0.25)
mix=mus*(0.34-0.22*pres)[:,None]+vt[:,None]+fx[:,None]*0.4
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_no_regales_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
