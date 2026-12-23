# Audio del capítulo 4 en 3D: voces (según timeline.json) + música + efectos (motor de la flota, ciudad de noche con
# pitos y motos, trueno de la imagen congelada, pulso y pops de la votación). Salida: bartolo3d/public/cap04_audio.mp3
import subprocess, numpy as np, wave, json
SR=44100; TLF='../../bartolo3d/src/videos/cap04/timeline.json'; VD='../bartonovela/cap04_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(93)
SP='/tmp/claude-0/s/723891530807/scratchpad/cap04_3d.wav'
def load(p,ch=2,af=None):
    cmd=['ffmpeg','-loglevel','error','-i',p]+(['-af',af] if af else [])+['-f','s16le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
def lp(x,k): n=max(1,int(1/k)); return np.convolve(x,np.ones(n)/n,'same')
PITCH={'B':1.08,'C':1.45}
shot={s['id']:s for s in TL['shots']}; S=lambda k: shot[k]
vt=np.zeros(N)
for l in TL['lines']:
    a0,b0=TL['cuts'][l['k']]; p=PITCH.get(l['who'])
    af=f'atrim={a0}:{b0},asetpts=PTS-STARTPTS'+(f',asetrate=24000*{p},aresample=24000,atempo={1/p:.4f}' if p else '')
    if l['k']=='k0': af+=',aecho=0.8:0.7:180|360:0.45|0.25'
    x=load(VD+l['k']+'.wav',1,af); x=x/max(1e-6,np.max(np.abs(x)))*0.85
    i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,at,bt,fade=0.8,g=1.0):
    x=load(M+f); x=np.concatenate([x,x,x]); n=int((bt-at)*SR); x=x[int(a0*SR):int(a0*SR)+n].copy()*g; fn=int(fade*SR)
    x[:fn]*=np.linspace(0,1,fn)[:,None]; x[-fn:]*=np.linspace(1,0,fn)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
put_m('triste_the_fading_afternoon.mp3',0,S('anterior')['a']-0.2,S('titulo')['a']+0.3)
put_m('dia_coffee_and_clear_skies.mp3',0,S('conductor')['a']-0.2,S('conductor')['b']+0.3,g=0.8)
put_m('alegre_golden_hour_fiesta.mp3',0,S('ciudad')['a']-0.2,S('llamada')['b']+0.3,g=0.8)
put_m('esperanza_first_light_on_the_porch.mp3',0,S('conjunto')['a']-0.2,S('conjunto')['b']+0.3)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); e=np.exp(-T(d)*1.8); e[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*e,at,g)
def motor(a,b,g):
    n=int((b-a)*SR); t=np.arange(n)/SR; x=lp(rng.uniform(-1,1,n),0.008)*6*(0.7+0.3*np.sin(2*np.pi*2.4*t))+0.25*np.sin(2*np.pi*48*t)*(0.8+0.2*np.sin(2*np.pi*0.7*t))
    f=int(0.4*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f); add(x,a,g)
def pito(at,f1=415,f2=523,d=0.5,g=0.12):
    t=T(d); add((np.sign(np.sin(2*np.pi*f1*t))+np.sign(np.sin(2*np.pi*f2*t)))*0.3*np.minimum(1,(d-t)*10),at,g)
def moto(at,d=2.2,g=0.18):  # moto que pasa: zumbido que sube y baja
    t=T(d); f=90+40*np.sin(np.pi*t/d); ph=2*np.pi*np.cumsum(f)/SR; add((np.sign(np.sin(ph))*0.5+np.sin(2*ph)*0.3)*np.sin(np.pi*t/d)**2,at,g)
lines=TL['lines']; line=lambda k,sh=None: next(l for l in lines if l['k']==k and (sh is None or l['shot']==sh))
# gancho y final: piano dramático con zoom a doña Gloria
for sh in ['gancho','final']:
    g2=line('g2',sh); piano(S(sh)['a']+0.05,[110,165,220,262],0.4,2.2)
    for z,ch in zip([0.0,0.6,1.2],[[196,247,294],[185,233,277],[174,220,262]]): piano(g2['a']+z,ch,0.3,0.9)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,S('rebobina')['a']+0.1,0.5)
motor(S('anterior')['a'],S('anterior')['b'],0.18); trueno(S('anterior')['a']+0.1,0.3)
piano(S('titulo')['a'],[147,220,294,349],0.5,2.5)
motor(S('conductor')['a'],S('conductor')['b'],0.2)
# ciudad: ruido de calle, pitos y motos
ci=S('ciudad'); n=int((S('llamada')['b']-ci['a'])*SR); x=lp(rng.uniform(-1,1,n),0.02)*2; add(x,ci['a'],0.12)
for q,at in enumerate([0.6,2.4,5.1,8.0,11.2,14.0,17.5,21.0,24.5]): moto(ci['a']+at,2.0+q%3*0.4,0.14)
for at in [1.5,4.2,9.6,13.1,19.0,26.0]: pito(ci['a']+at,[415,392,466][int(at)%3],[523,494,587][int(at)%3],0.35+0.2*(int(at)%2),0.1)
# llamada: timbre de celular antes de doña Rosa
ll=S('llamada')
for q in range(2):
    t=T(0.35); add(np.sin(2*np.pi*1320*t)*(np.sin(2*np.pi*20*t)>0)*np.exp(-t*2),ll['a']+0.0+q*0.45,0.12)
# conjunto: corazones (campanitas) cuando Bartolo ve a Canela
g1=line('g1'); h=g1['a']+g1['d']+1.1
for q,f in enumerate([1568,2093,2637,3136,2637]): t=T(0.9); add(np.sin(2*np.pi*f*t)*np.exp(-t*5),h+q*0.12,0.22)
cong=line('g2','final'); cg=cong['a']+cong['d']+0.1; trueno(cg,0.55); piano(cg,[110,131,165],0.5,2.2)
vo=S('voto'); t=T(vo['b']-vo['a']); add(np.sin(2*np.pi*55*t)*(0.5+0.5*np.sin(2*np.pi*1.0*t))**4,vo['a'],0.25)
for sb in [x for x in TL['subs'] if x['a']>=vo['a'] and x['text'][:2] in ('A,','B,','C,')]: t=T(0.18); add(np.sin(2*np.pi*np.cumsum(np.linspace(400,1200,len(t)))/SR)*np.exp(-t*14),sb['a']-0.1,0.4)
piano(S('firma')['a'],[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open(SP,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',SP,'-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap04_audio.mp3'])
print('ok',DUR)
