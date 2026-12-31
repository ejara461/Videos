# Audio del capítulo 6 en 3D: voces (según timeline.json) + música + efectos (motor de la flota, ciudad de noche con
# pitos y motos, trueno de la imagen congelada, pulso y pops de la votación). Salida: bartolo3d/public/cap06_audio.mp3
import subprocess, numpy as np, wave, json
SR=44100; TLF='../../bartolo3d/src/videos/cap06/timeline.json'; VD='../bartonovela/cap06_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(93)
SP='/tmp/claude-0/s/723891530807/scratchpad/cap06_3d.wav'
def load(p,ch=2,af=None):
    cmd=['ffmpeg','-loglevel','error','-i',p]+(['-af',af] if af else [])+['-f','s16le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
def lp(x,k): n=max(1,int(1/k)); return np.convolve(x,np.ones(n)/n,'same')
PITCH={'B':1.08}
shot={s['id']:s for s in TL['shots']}; S=lambda k: shot[k]
vt=np.zeros(N)
for l in TL['lines']:
    a0,b0=TL['cuts'][l['k']]; p=PITCH.get(l['who'])
    af=f'atrim={a0}:{b0},asetpts=PTS-STARTPTS'+(f',asetrate=24000*{p},aresample=24000,atempo={1/p:.4f}' if p else '')
    if l['k']=='m0': af+=',aecho=0.8:0.7:180|360:0.45|0.25'
    x=load(VD+l['k']+'.wav',1,af); x=x/max(1e-6,np.max(np.abs(x)))*0.85
    i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,at,bt,fade=0.8,g=1.0):
    x=load(M+f); x=np.concatenate([x,x,x]); n=int((bt-at)*SR); x=x[int(a0*SR):int(a0*SR)+n].copy()*g; fn=int(fade*SR)
    x[:fn]*=np.linspace(0,1,fn)[:,None]; x[-fn:]*=np.linspace(1,0,fn)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
put_m('triste_the_fading_afternoon.mp3',0,S('gancho')['a'],S('titulo')['a']+0.3,g=0.8)
put_m('dia_coffee_and_clear_skies.mp3',0,S('problema')['a']-0.2,S('problema')['b']+0.3,g=0.75)
put_m('alegre_golden_hour_fiesta.mp3',0,S('idea')['a']-0.2,S('entregas')['b']+0.3,g=0.75)
put_m('esperanza_first_light_on_the_porch.mp3',0,S('marca')['a']-0.2,S('marca')['b']+0.6)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); e=np.exp(-T(d)*1.8); e[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*e,at,g)
def campanitas(at,g=0.22):
    for q,f in enumerate([1568,2093,2637,3136,2637]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),at+q*0.12,g)
def latido(at,n=4,g=0.35):
    for q in range(n):
        for z in (0,0.18): t=T(0.15); add(np.sin(2*np.pi*55*t)*np.exp(-t*30),at+q*0.75+z,g)
def grillos(a,b,g):
    n=int((b-a)*SR); t=np.arange(n)/SR; x=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>0.3)*(np.sin(2*np.pi*0.9*t)>0)*0.5; add(x,a,g)
def pajaros(a,b,g):
    for at in np.arange(a+0.3,b,1.7+rng.random()):
        t=T(0.18); f=2600+900*np.sin(2*np.pi*12*t); add(np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*t/0.18),at,g)
def pop(at,g=0.5): add(np.sin(2*np.pi*np.cumsum(np.linspace(300,800,int(SR*0.08)))/SR)*np.hanning(int(SR*0.08)),at,g)
lines=TL['lines']; line=lambda k,sh=None: next(l for l in lines if l['k']==k and (sh is None or l['shot']==sh))
for sh in ['gancho','final']:
    t4=line('t4',sh)
    for z,ch in zip([0.0,0.6,1.2],[[196,247,294],[185,233,277],[174,220,262]]): piano(t4['a']+z,ch,0.3,0.9)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,S('rebobina')['a']+0.1,0.5)
m0=line('m0'); campanitas(m0['a']+0.1,0.2)
piano(S('titulo')['a'],[147,220,294,349],0.5,2.5)
pajaros(S('anterior')['a'],S('entregas')['b'],0.07)
# carreras del 31: pólvora lejana suave
for at in [S('problema')['a']+1.0,S('problema')['a']+9.5,S('problema')['a']+15.0]: t=T(0.9); add(lpf(rng.uniform(-1,1,len(t)),0.05)*np.exp(-t*5)*2,at,0.12)
j1=line('j1'); campanitas(j1['a']+j1['d']+0.1,0.25)
j2=line('j2')
for z in [0.4,1.4,2.6,3.8]: pop(j2['a']+z,0.35)
t3=line('t3'); a=t3['a']+t3['d']+0.25; campanitas(a,0.3); t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(400,1600,len(t)))/SR)*np.exp(-t*3),a,0.2)
for k in ['m1','l2']: l=line(k); pop(l['a']-0.8,0.4)
m1=line('m1'); campanitas(m1['a']+0.3,0.15); l2=line('l2'); campanitas(l2['a']+l2['d']+0.1,0.15)
cg=line('t4','final')['a']+line('t4','final')['d']+0.1; trueno(cg,0.55); piano(cg,[110,131,165],0.5,2.2)
mc=S('marca'); campanitas(mc['a']+0.4,0.25); campanitas(mc['a']+7.6,0.25); campanitas(mc['a']+11.5,0.3)
for q in range(6): t=T(1.0); add(lpf(rng.uniform(-1,1,len(t)),0.08)*np.exp(-t*3)*1.5,mc['a']+11.7+q*0.35,0.1)
piano(S('firma')['a'],[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open(SP,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',SP,'-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap06_audio.mp3'])
print('ok',DUR)
