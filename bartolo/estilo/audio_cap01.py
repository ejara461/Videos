# Audio de Bartonovela cap. 1: voces (Gemini TTS por personaje) + lluvia + música + efectos de novela.
import subprocess, numpy as np, wave, os
SR=44100; DUR=58.0; N=int(DUR*SR); rng=np.random.default_rng(81)
VD='../bartonovela/cap01_voz/'
def load(p,ch=2,af=None):
    cmd=['ffmpeg','-loglevel','error','-i',p]+(['-af',af] if af else [])+['-f','s16le','-ac',str(ch),'-ar',str(SR),'-']
    raw=subprocess.run(cmd,capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def env(n,a=0.003,r=0.03):
    e=np.ones(n); ai=max(1,int(a*SR)); ri=max(1,int(r*SR)); e[:ai]=np.linspace(0,1,ai); e[-ri:]*=np.linspace(1,0,ri); return e
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
PITCH={'t':1.26,'j':1.15,'tico':1.45}
LINES=[('n1',0.2),('n2',5.9),('n3',14.1),('t1',20.0),('j1',27.4),('t2',30.4),('j2',33.3),('tico',36.9),('r1',42.0),('t3',43.4),('r2',46.3),('n4',48.6)]
vt=np.zeros(N)
for name,at in LINES:
    f=VD+name+'.wav'
    if not os.path.exists(f): print('FALTA',name); continue
    key='tico' if name=='tico' else name[0]
    p=PITCH.get(key)
    af=f'asetrate=24000*{p},aresample=24000,atempo={1/p:.4f}' if p else None
    x=load(f,1,af); x=x/np.max(np.abs(x))*0.85
    i=int(at*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2)); x=load('../musica/triste_the_fading_afternoon.mp3')
x=np.concatenate([x,x])[:N]; mus[:len(x)]=x; n=int(1.0*SR); mus[:n]*=np.linspace(0,1,n)[:,None]; fo=int(1.5*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
# lluvia (todo el capítulo menos tarjetas y firma)
r=rng.uniform(-1,1,N); r=r-lpf(r,0.35); e=np.ones(N); e[int(4.2*SR):int(5.9*SR)]=0.15; e[int(55.5*SR):]=0
e=np.convolve(e,np.ones(int(0.3*SR))/int(0.3*SR),'same'); fx+=r*e*0.10
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); ee=np.exp(-T(d)*1.8); ee[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*ee,at,g)
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
trueno(0.15,0.7); trueno(1.9,0.5); piano(0.3,[110,165,220,262],0.5,2.5)
piano(4.25,[147,220,294,349],0.45,2.0)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(900,600,len(t)))/SR)*np.exp(-t*2)*0.5,18.8,0.4)   # gemido del cachorro
t=T(0.7); add(np.sin(2*np.pi*np.cumsum(np.linspace(950,650,len(t)))/SR)*np.exp(-t*3)*0.5,26.6,0.25)
for q in range(8): tt=T(0.06); add(rng.uniform(-1,1,len(tt))*np.exp(-tt*40),36.9+q*0.11,0.25)   # aleteo de Tico
for k2,at in enumerate([46.3,46.85,47.4]): trueno(at,0.45); piano(at,[[196,247,294],[185,233,277],[174,220,262]][k2],0.5,0.9)   # tan, tan, taaan
piano(48.6,[110,131,165,220],0.4,3.0); piano(53.6,[147,175,220,294],0.4,2.5)
piano(55.5,[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_cap01_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
