# Audio del capítulo 5 en 3D: voces (según timeline.json) + música + efectos (motor de la flota, ciudad de noche con
# pitos y motos, trueno de la imagen congelada, pulso y pops de la votación). Salida: bartolo3d/public/cap05_audio.mp3
import subprocess, numpy as np, wave, json
SR=44100; TLF='../../bartolo3d/src/videos/cap05/timeline.json'; VD='../bartonovela/cap05_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(93)
SP='/tmp/claude-0/s/723891530807/scratchpad/cap05_3d.wav'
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
    if l['k']=='g0': af+=',aecho=0.8:0.7:180|360:0.45|0.25'
    x=load(VD+l['k']+'.wav',1,af); x=x/max(1e-6,np.max(np.abs(x)))*0.85
    i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,at,bt,fade=0.8,g=1.0):
    x=load(M+f); x=np.concatenate([x,x,x]); n=int((bt-at)*SR); x=x[int(a0*SR):int(a0*SR)+n].copy()*g; fn=int(fade*SR)
    x[:fn]*=np.linspace(0,1,fn)[:,None]; x[-fn:]*=np.linspace(1,0,fn)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
put_m('esperanza_first_light_on_the_porch.mp3',0,S('gancho')['a'],S('gancho')['b']+0.2,g=0.9)
put_m('triste_the_fading_afternoon.mp3',0,S('anterior')['a']-0.2,S('titulo')['a']+0.3)
put_m('dia_coffee_and_clear_skies.mp3',0,S('porteria')['a']-0.2,S('porteria')['b']+0.3,g=0.7)
put_m('alegre_golden_hour_fiesta.mp3',0,S('zona')['a']-0.2,S('zona')['b']+0.3,g=0.75)
put_m('esperanza_first_light_on_the_porch.mp3',20,S('canela')['a']-0.2,S('canela')['b']+0.3)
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
lines=TL['lines']; line=lambda k,sh=None: next(l for l in lines if l['k']==k and (sh is None or l['shot']==sh))
c1g=line('c1','gancho'); campanitas(c1g['a']+c1g['d']+0.05); latido(c1g['a']+c1g['d']+0.2,3)
pajaros(S('gancho')['a'],S('gancho')['b'],0.08)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,S('rebobina')['a']+0.1,0.5)
grillos(S('anterior')['a'],S('porteria')['b'],0.03); trueno(S('anterior')['a']+0.1,0.3)
g0=line('g0')
for z,ch in zip([0.0,0.6,1.2],[[196,247,294],[185,233,277],[174,220,262]]): piano(g0['a']+z,ch,0.3,0.9)
piano(S('titulo')['a'],[147,220,294,349],0.5,2.5)
t1=line('t1'); campanitas(t1['a']+1.6,0.2)
g3=line('g3'); piano(g3['a']+g3['d']+0.1,[262,330,392,523],0.4,2.0)
pajaros(S('zona')['a'],S('canela')['b'],0.07)
n4=line('n4'); campanitas(n4['a']+0.6,0.25); latido(n4['a']+0.7,4,0.4)
m3=line('m3'); t=T(0.6); add(np.sin(2*np.pi*np.cumsum(np.linspace(900,400,len(t)))/SR)*np.exp(-t*4),m3['a']+m3['d']+0.05,0.25)
n5=line('n5'); piano(n5['a'],[110,165,220],0.4,2.2)
cg=n5['a']+n5['d']+0.5; trueno(cg,0.55); piano(cg,[110,131,165],0.5,2.2)
piano(S('firma')['a'],[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open(SP,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',SP,'-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap05_audio.mp3'])
print('ok',DUR)
