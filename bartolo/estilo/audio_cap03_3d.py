# Audio del capítulo 3 en 3D: voces (según timeline.json) + música + efectos (motor de la flota, hueco en la vía,
# cremallera de la maleta, grillos de la noche, trueno de la imagen congelada). Salida: bartolo3d/public/cap03_audio.mp3
import subprocess, numpy as np, wave, json
SR=44100; TLF='../../bartolo3d/src/videos/cap03/timeline.json'; VD='../bartonovela/cap03_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(93)
SP='/tmp/claude-0/s/723891530807/scratchpad/cap03_3d.wav'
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
    x=load(VD+l['k']+'.wav',1,af); x=x/max(1e-6,np.max(np.abs(x)))*0.85
    i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,at,bt,fade=0.8,g=1.0):
    x=load(M+f); x=np.concatenate([x,x,x]); n=int((bt-at)*SR); x=x[int(a0*SR):int(a0*SR)+n].copy()*g; fn=int(fade*SR)
    x[:fn]*=np.linspace(0,1,fn)[:,None]; x[-fn:]*=np.linspace(1,0,fn)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
put_m('triste_the_fading_afternoon.mp3',0,S('anterior')['a']-0.2,S('titulo')['a']+0.3)
put_m('esperanza_first_light_on_the_porch.mp3',0,S('pancha')['a']-0.2,S('maleta')['b']+0.3)
put_m('dia_coffee_and_clear_skies.mp3',0,S('despedida')['a']-0.2,S('conductor')['b']+0.3)
put_m('alegre_golden_hour_fiesta.mp3',0,S('carretera')['a']-0.2,S('adentro')['b']+0.2,g=0.8)
put_m('triste_the_fading_afternoon.mp3',25,S('continua')['a']-0.2,S('continua')['b']+0.3)
put_m('dia_coffee_and_clear_skies.mp3',30,S('aviso')['a']-0.2,S('firma')['b'],g=0.7)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); e=np.exp(-T(d)*1.8); e[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*e,at,g)
def golpe(at,g,f0=60): t=T(0.5); add(np.sin(2*np.pi*f0*t)*np.exp(-t*9)+0.6*rng.uniform(-1,1,len(t))*np.exp(-t*40),at,g)
def cremallera(at,d=0.7):
    t=T(d); s=np.zeros(len(t))
    for q in range(int(d*55)): i=int(q/55*SR); n=int(0.006*SR); s[i:i+n]+=rng.uniform(-1,1,n)*np.exp(-np.arange(n)/SR*600)
    add(s,at,0.35)
def motor(a,b,g):   # motor diésel de la flota, dentro del bus
    n=int((b-a)*SR); t=np.arange(n)/SR; x=lp(rng.uniform(-1,1,n),0.008)*6*(0.7+0.3*np.sin(2*np.pi*2.4*t))+0.25*np.sin(2*np.pi*48*t)*(0.8+0.2*np.sin(2*np.pi*0.7*t))
    f=int(0.4*SR); x[:f]*=np.linspace(0,1,f); x[-f:]*=np.linspace(1,0,f); add(x,a,g)
cg=TL['lines']; line=lambda k,sh: next(l for l in cg if l['k']==k and l['shot']==sh)
# 1 gancho: motor, sacudida de la maleta y piano de novela con zoom al conductor
motor(0,S('gancho')['b']+0.1,0.22)
for q in range(8): t=T(0.06); add(lp(rng.uniform(-1,1,len(t)),0.1)*np.exp(-t*40),line('bg','gancho')['a']-0.3+q*0.09,0.4)
piano(0.1,[110,165,220,262],0.45,2.5)
k1=line('k1','gancho'); 
for z,ch in zip([0.0,0.5,1.0],[[196,247,294],[185,233,277],[174,220,262]]): piano(k1['a']+z,ch,0.32,0.9)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,S('rebobina')['a']+0.1,0.5)   # rebobinado
trueno(S('anterior')['a']+0.1,0.35)
gano=next(s for s in TL['subs'] if s['text'].startswith('y ganó'))
for q,f in enumerate([523,659,784,1046]): t=T(0.8); add(np.sin(2*np.pi*f*t)*np.exp(-t*4),gano['a']+q*0.08,0.25)   # fanfarria corta
piano(S('titulo')['a'],[147,220,294,349],0.5,2.5)
# maleta: grillos de la noche, patitas y cremallera al cerrar
ma=S('maleta'); n=int((ma['b']-ma['a'])*SR); t=np.arange(n)/SR; gr=np.sin(2*np.pi*4200*t)*(np.sin(2*np.pi*24*t)>0.3)*(np.sin(2*np.pi*0.9*t)>0)*0.5; add(gr,ma['a'],0.05)
d=ma['b']-ma['a']
for q in range(8): t=T(0.05); add(rng.uniform(-1,1,len(t))*np.exp(-t*50),ma['a']+0.5+q*0.3,0.15)
cremallera(ma['a']+d*0.62,0.8)
# tico: graznido
t=T(0.35); add(np.sin(2*np.pi*np.cumsum(np.linspace(1500,2600,len(t)))/SR)*np.exp(-t*6),S('tico')['a']+0.1,0.2)
# conductor: la maleta se mueve sola después de "arepas"
j2=line('j2','conductor')
for q in range(6): t=T(0.06); add(lp(rng.uniform(-1,1,len(t)),0.1)*np.exp(-t*40),j2['a']+j2['d']-0.1+q*0.11,0.45)
t=T(0.6); add(np.sin(2*np.pi*np.cumsum(np.linspace(300,140,len(t)))/SR)*np.exp(-t*4),j2['a']+j2['d']+0.6,0.2)   # tuba de "uy"
# carretera y bus por dentro: motor y pito en la curva
motor(S('carretera')['a'],S('hueco')['a']+0.6,0.2)
t=T(0.7); add((np.sign(np.sin(2*np.pi*415*t))+np.sign(np.sin(2*np.pi*523*t)))*0.3*np.minimum(1,(0.7-t)*10),S('carretera')['a']+3.0,0.14)
cremallera(S('adentro')['a']+0.3,0.8)
# hueco: golpe del bus, ladrido, piano dramático y trueno en la imagen congelada
hu=S('hueco'); motor(hu['a'],hu['a']+3.6,0.2); golpe(hu['a']+0.35,0.9,45); t=T(0.3); add(rng.uniform(-1,1,len(t))*np.exp(-t*20),hu['a']+0.37,0.25)
k1h=line('k1','hueco')
for z,ch in zip([0.0,0.5,1.0],[[196,247,294],[185,233,277],[174,220,262]]): piano(k1h['a']+z,ch,0.32,0.9)
cong=k1h['a']+k1h['d']+0.1; trueno(cong,0.55); piano(cong,[110,131,165],0.5,2.2)
piano(S('firma')['a'],[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open(SP,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',SP,'-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap03_audio.mp3'])
print('ok',DUR)
