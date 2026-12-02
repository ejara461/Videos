# Audio de la versión de 40 s de velitas: bloques de la voz original (ElevenLabs) reordenados + música + efectos mapeados.
import subprocess, numpy as np, wave, json
SR=44100; m=json.load(open('velitas40_map.json')); DUR=m['DUR']; N=int(DUR*SR); rng=np.random.default_rng(57)
rows=m['rows']   # [escena, inicio nuevo, inicio viejo, voz a, voz b, inicio del bloque nuevo]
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
def nt(old):  # tiempo viejo -> tiempo nuevo (si cae en una escena conservada)
    for k,r in enumerate(rows):
        end_old=r[2]+((rows[k+1][1] if k+1<len(rows) else DUR)-r[1])
        if r[2]<=old<end_old: return r[1]+(old-r[2])
    return None
voz=load('../voz/voz_velitas_elevenlabs.mp3',1)
vt=np.zeros(N)
for r in rows:
    a,b,bs=r[3],r[4],r[5]
    s=voz[int((a-0.04)*SR):int((b+0.18)*SR)].copy(); f=int(0.01*SR); s[:f]*=np.linspace(0,1,f); s[-f:]*=np.linspace(1,0,f)
    i=int((bs-0.04)*SR); j=min(N,i+len(s)); vt[i:j]+=s[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
M='../musica/'; cut=rows[2][1]
PARTES=[(M+'triste_the_fading_afternoon.mp3',0.0,cut+0.6,0.0),(M+'esperanza_first_light_on_the_porch.mp3',0.0,DUR-cut+0.6,cut)]
mus=np.zeros((N,2))
for q,(f,a,b,at) in enumerate(PARTES):
    x=load(f)[int(a*SR):int(b*SR)].copy(); n=int(0.6*SR)
    if q>0: x[:n]*=np.linspace(0,1,n)[:,None]
    if q<len(PARTES)-1: x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
fo=int(1.2*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
fx=np.zeros(N)
def add(sig,at,g):
    if at is None: return
    i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
sq=lambda f,d: np.sign(np.sin(2*np.pi*f*T(d)))*0.5
def lose(at):
    for q,f in enumerate([660,494,330]): add(sq(f,0.09)*env(int(SR*0.09)),None if at is None else at+q*0.08,0.5)
def pop(at): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,700,int(SR*0.07)))/SR)*env(int(SR*0.07)),at,0.6)
def soft_boom(at,g):
    d=1.4; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); e=np.exp(-T(d)*3.0); e[:int(0.03*SR)]*=np.linspace(0,1,int(0.03*SR)); add(y/np.max(np.abs(y))*e,at,g)
t=T(0.35); add(np.sin(2*np.pi*np.cumsum(np.linspace(500,1100,len(t)))/SR)*env(len(t))*0.5,nt(11.5),0.4)
t=T(0.3); add(rng.uniform(-1,1,len(t))*np.exp(-t*15),nt(13.1),0.5)
for o in [12.1,13.3,17.0]: lose(nt(o))
for o in [16.2,16.8,17.3]: soft_boom(nt(o),0.3)
pop(nt(21.8))
for o in [23.7,25.5,26.4,28.0,30.0,32.1,34.4]: pop(nt(o))
pop(0.2)
mix=mus*(0.30-0.20*pres)[:,None]+vt[:,None]+fx[:,None]*0.35
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_velitas40_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok',DUR)
