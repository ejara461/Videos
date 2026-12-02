# Audio del capítulo 1 en 3D: lee la línea de tiempo (timeline.json) y mezcla voces + lluvia + música + efectos de novela.
# Salida: bartolo3d/public/cap01_audio.mp3
import subprocess, numpy as np, wave, os, json
SR=44100; TLF='../../bartolo3d/src/videos/cap01/timeline.json'; VD='../bartonovela/cap01_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(91)
def load(p,ch=2,af=None):
    cmd=['ffmpeg','-loglevel','error','-i',p]+(['-af',af] if af else [])+['-f','s16le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
PITCH={'T':1.26,'J':1.15,'C':1.45}
shot={s['id']:s for s in TL['shots']}
vt=np.zeros(N)
for l in TL['lines']:
    f=VD+l['k']+'.wav'
    if not os.path.exists(f): print('FALTA',l['k']); continue
    p=PITCH.get(l['who']); af=f'asetrate=24000*{p},aresample=24000,atempo={1/p:.4f}' if p else None
    x=load(f,1,af); x=x/max(1e-6,np.max(np.abs(x)))*0.85; i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
# música: mañana tranquila (pueblo) y tensión en la tormenta
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,b0,at,fade=1.0):
    x=load(f); x=np.concatenate([x,x,x]); x=x[int(a0*SR):int(b0*SR)].copy(); n=int(fade*SR); x[:n]*=np.linspace(0,1,n)[:,None]; x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
pa=shot['pano']['a']; ce=shot['ceiba']['a']
put_m(M+'triste_the_fading_afternoon.mp3',0,pa+0.5,0)
put_m(M+'dia_coffee_and_clear_skies.mp3',0,ce-pa+1.0,pa-0.5)
put_m(M+'triste_the_fading_afternoon.mp3',10,10+DUR-ce+1,ce-0.5)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
# lluvia en las tomas de tormenta
storm=np.zeros(N)
for sid in ['grito','rebobina','titulo','ceiba','encuentro','carrera','puerta','final']:
    s=shot[sid]; storm[int(s['a']*SR):int(s['b']*SR)]=1
storm=np.convolve(storm,np.ones(int(0.5*SR))/int(0.5*SR),'same'); r=rng.uniform(-1,1,N); r=r-lpf(r,0.35); fx+=r*storm*0.10
# pájaros y gallo en la mañana
for q in range(10): at=pa+0.8+q*1.7; t=T(0.18); add(np.sin(2*np.pi*np.cumsum(np.linspace(2600,3400,len(t)))/SR)*np.exp(-t*12)*0.3,at,0.5)
t=T(1.2); add(np.sin(2*np.pi*np.cumsum(np.concatenate([np.linspace(500,900,int(SR*0.3)),np.linspace(900,700,int(SR*0.9))]))/SR)*np.exp(-t*1.2)*0.25,pa+1.0,0.5)
# campanas de la iglesia
for q in range(3): t=T(2.0); add((np.sin(2*np.pi*392*t)+0.6*np.sin(2*np.pi*784*t)+0.3*np.sin(2*np.pi*1176*t))*np.exp(-t*1.6),shot['escuela']['a']+q*1.1,0.25)
# radio (melodía suave) en el corredor
co=shot['corredor']; t=T(co['b']-co['a']); add(lpf(np.sign(np.sin(2*np.pi*330*t))*0.2*(0.5+0.5*np.sin(2*np.pi*0.5*t)),0.08),co['a'],0.12)
# monedas en el tarro de Joaco
for q in range(5): t=T(0.12); add(np.sin(2*np.pi*(3000+q*300)*t)*np.exp(-t*40),shot['joaco']['a']+1.0+q*0.9,0.3)
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); e=np.exp(-T(d)*1.8); e[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*e,at,g)
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
for e in TL['events']['truenos']: trueno(e,0.6)
piano(0.2,[110,165,220,262],0.5,2.5)
t=T(1.0); rb=shot['rebobina']; add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,rb['a']+0.1,0.5)   # rebobinado
piano(shot['titulo']['a'],[147,220,294,349],0.5,2.5)
nh=[l for l in TL['lines'] if l['k']=='nh']
if nh: t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(900,600,len(t)))/SR)*np.exp(-t*2)*0.5,nh[0]['a']+nh[0]['d']+0.1,0.4)
for q in range(8): tt=T(0.06); add(rng.uniform(-1,1,len(tt))*np.exp(-tt*40),shot['carrera']['a']+0.5+q*0.11,0.25)
r2=[l for l in TL['lines'] if l['k']=='r2' and l['shot']=='puerta']
if r2:
    for k2,z in enumerate([0,0.55,1.1]): piano(r2[0]['a']+z,[[196,247,294],[185,233,277],[174,220,262]][k2],0.5,0.9)
fi=shot['final']; piano(fi['a'],[110,131,165,220],0.4,3.0); piano(fi['b']-3.2,[147,175,220,294],0.45,2.8); piano(shot['firma']['a'],[262,330,392],0.35,2.5)
mix=mus*(0.24-0.15*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('/tmp/claude-0/-home-user/cd4aceac-f920-5352-ac42-8124143853a1/scratchpad/cap01_3d.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/claude-0/-home-user/cd4aceac-f920-5352-ac42-8124143853a1/scratchpad/cap01_3d.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap01_audio.mp3'])
print('ok',DUR)
