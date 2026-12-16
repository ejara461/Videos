# Audio del capítulo 2 en 3D: voces (según timeline.json) + música + lluvia + efectos. Incluye la fanfarria y el
# martillo de "Caso Juzgado" (parodia propia, sintetizados aquí) y la melodía de la radio (propia, no es la canción real).
# Salida: bartolo3d/public/cap02_audio.mp3
import subprocess, numpy as np, wave, os, json
SR=44100; TLF='../../bartolo3d/src/videos/cap02/timeline.json'; VD='../bartonovela/cap02_voz/'
TL=json.load(open(TLF)); DUR=TL['DUR']; N=int(DUR*SR); rng=np.random.default_rng(92)
SP='/tmp/claude-0/-home-user/cd4aceac-f920-5352-ac42-8124143853a1/scratchpad/cap02_3d.wav'
def load(p,ch=2,af=None):
    cmd=['ffmpeg','-loglevel','error','-i',p]+(['-af',af] if af else [])+['-f','s16le','-ac',str(ch),'-ar',str(SR),'-']
    x=np.frombuffer(subprocess.run(cmd,capture_output=True).stdout,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
def lp(x,k):  # pasabajos rápido (vectorizado por bloques suaves)
    n=max(1,int(1/k)); return np.convolve(x,np.ones(n)/n,'same')
PITCH={'T':1.26,'J':1.15,'C':1.45}
shot={s['id']:s for s in TL['shots']}; line={l['k']:l for l in TL['lines']}
vt=np.zeros(N)
for l in TL['lines']:
    a0,b0=TL['cuts'][l['k']]; p=PITCH.get(l['who'])
    af=f'atrim={a0}:{b0},asetpts=PTS-STARTPTS'+(f',asetrate=24000*{p},aresample=24000,atempo={1/p:.4f}' if p else '')
    if l['k']=='r_eco': af+=',aecho=0.8:0.7:180|360:0.45|0.25'
    if l['who']=='Z': af+=',highpass=f=300,lowpass=f=3800'          # suena por el televisor
    x=load(VD+l['k']+'.wav',1,af); x=x/max(1e-6,np.max(np.abs(x)))*(0.75 if l['who']=='Z' else 0.85)
    i=int(l['a']*SR); j=min(N,i+len(x)); vt[i:j]+=x[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
# ---- música ----
mus=np.zeros((N,2)); M='../musica/'
def put_m(f,a0,at,bt,fade=0.8,g=1.0):
    x=load(M+f); x=np.concatenate([x,x,x]); n=int((bt-at)*SR); x=x[int(a0*SR):int(a0*SR)+n].copy()*g; fn=int(fade*SR)
    x[:fn]*=np.linspace(0,1,fn)[:,None]; x[-fn:]*=np.linspace(1,0,fn)[:,None]; i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
S=lambda k: shot[k]
put_m('triste_the_fading_afternoon.mp3',0,S('anterior')['a']-0.2,S('rapida')['a']+0.4)
put_m('dia_coffee_and_clear_skies.mp3',0,S('rapida')['a'],S('begonias')['b']+0.3)
put_m('esperanza_first_light_on_the_porch.mp3',0,S('pancha')['a']-0.2,S('sala')['a']+4.6)
put_m('esperanza_first_light_on_the_porch.mp3',20,S('acomp')['a']-0.2,S('nombre')['a']+0.8)
put_m('alegre_golden_hour_fiesta.mp3',0,S('asoman')['a']-0.2,S('huida')['b']+0.4)
put_m('esperanza_first_light_on_the_porch.mp3',30,S('tiempo')['a']-0.2,S('tiempo')['a']+11.0)
put_m('triste_the_fading_afternoon.mp3',20,S('tiempo')['a']+10.5,S('tiempo')['b']+0.3)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
def piano(at,notes,g=0.35,d=1.6):
    t=T(d); s=sum(np.sin(2*np.pi*f*t)*np.exp(-t*2.2)+0.3*np.sin(4*np.pi*f*t)*np.exp(-t*4) for f in notes); add(s/len(notes),at,g)
def trueno(at,g):
    d=2.0; y=lpf(rng.uniform(-1,1,int(SR*d)),0.02); y/=np.max(np.abs(y)); e=np.exp(-T(d)*1.8); e[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*e,at,g)
def golpe(at,g,f0=70):   # martillazo: golpe grave + clic de madera
    t=T(0.5); add(np.sin(2*np.pi*f0*t)*np.exp(-t*9)+0.6*rng.uniform(-1,1,len(t))*np.exp(-t*60),at,g)
def metal(at,notes,d,g):  # metales de fanfarria: diente de sierra suavizado
    t=T(d); env=np.minimum(1,t/0.04)*np.exp(-t*0.6); s=sum((2*((f*t)%1)-1) for f in notes)/len(notes); add(lp(s,0.12)*env,at,g)
# lluvia en las tomas de noche
storm=np.zeros(N)
for sid in ['anterior','noche','mirada']: s=shot[sid]; storm[int(s['a']*SR):int(s['b']*SR)]=1
storm=np.convolve(storm,np.ones(int(0.5*SR))/int(0.5*SR),'same'); r=rng.uniform(-1,1,N); r=r-lpf(r,0.35); fx+=r*storm*0.10
# 1 gancho: trueno y piano de novela con zoom
trueno(0.05,0.6); piano(0.1,[110,165,220,262],0.5,2.5)
for z,ch in zip([0.0,0.55,1.1],[[196,247,294],[185,233,277],[174,220,262]]): piano(line['r_beg']['a']+z+1.6,ch,0.35,0.9)
t=T(1.0); add(np.sin(2*np.pi*np.cumsum(np.linspace(1200,300,len(t)))/SR)*0.25,S('rebobina')['a']+0.1,0.5)   # rebobinado
trueno(S('anterior')['a']+0.1,0.45)
piano(S('titulo')['a'],[147,220,294,349],0.5,2.5)
# cámara rápida: tic tac
for q in range(14): t=T(0.05); add(np.sin(2*np.pi*(1800 if q%2 else 1400)*t)*np.exp(-t*80),S('rapida')['a']+0.3+q*0.62,0.25)
# huellas: chapoteo de barro; chancla: carrera de patitas
for q in range(6): t=T(0.12); add(lp(rng.uniform(-1,1,len(t)),0.05)*np.exp(-t*25),S('huellas')['a']+0.2+q*0.3,0.6)
for q in range(14): t=T(0.05); add(rng.uniform(-1,1,len(t))*np.exp(-t*50),S('chancla')['a']+0.1+q*0.09,0.25)
for q in range(14): t=T(0.05); add(rng.uniform(-1,1,len(t))*np.exp(-t*50),S('huida')['a']+0.8+q*0.09,0.25)
piano(S('begonias')['a']+0.05,[98,147,196],0.45,1.6)      # golpe dramático ante las matas
t=T(0.35); add(np.sin(2*np.pi*np.cumsum(np.linspace(1500,2600,len(t)))/SR)*np.exp(-t*6),S('begonias')['a']+1.3,0.2)  # graznido de Tico
# reloj de las cinco (campanadas) y fanfarria de "Caso Juzgado" en el televisor (composición propia)
for q in range(5): t=T(1.4); add((np.sin(2*np.pi*523*t)+0.5*np.sin(2*np.pi*1046*t))*np.exp(-t*2.2),S('sala')['a']+0.1+q*0.5,0.12)
fan=line['n3']['a']+4.4
golpe(fan,0.7)
for z,ch in [(0.35,[220,277,330]),(0.75,[247,311,370]),(1.15,[262,330,392]),(1.6,[294,370,440])]: metal(fan+z,ch,0.6 if z<1.5 else 1.8,0.28)
golpe(fan+2.5,0.8,60); t=T(2.2); add(np.sin(2*np.pi*55*t)*np.exp(-t*1.5),fan+2.5,0.3)   # timbal
jz=line['jz']; tv=shot['tv']
metal(tv['a']+0.05,[196,247,294],0.9,0.15)
golpe(jz['a']+jz['d']+0.1,0.9,60); golpe(jz['a']+jz['d']+0.45,0.7,60)
metal(jz['a']+jz['d']+0.5,[262,330,392,523],1.6,0.25)
# radio: melodía alegre propia, con sonido de radio vieja
na=S('nombre'); t=T(na['b']-na['a']+0.4); beat=0.32
mel=[392,440,494,523,494,440,392,330,349,392,440,392,349,330,294,330]; s=np.zeros(len(t))
for q in range(int(len(t)/SR/beat)):
    f=mel[q%len(mel)]; n=int(beat*SR); tt=np.arange(n)/SR; a=q*n
    if a+n>len(s): break
    s[a:a+n]+=np.sin(2*np.pi*f*tt)*np.exp(-tt*5)*0.6+np.sin(2*np.pi*(f/2 if q%2==0 else f*3/4)/2*tt)*0.25*np.exp(-tt*4)
    s[a:a+int(0.03*SR)]+=rng.uniform(-1,1,int(0.03*SR))*0.25          # guacharaca
s=lp(s,0.25)-lp(s,0.02); add(s/np.max(np.abs(s)),na['a']-0.2,0.18)
# terminal: motor del bus y pito
ti=shot['tiempo']; ter=ti['a']+0.4+12.4
t=T(ti['b']-ter); add(lp(rng.uniform(-1,1,len(t)),0.01)*3*(0.6+0.4*np.sin(2*np.pi*3*t)),ter,0.25)
t=T(0.7); add((np.sign(np.sin(2*np.pi*415*t))+np.sign(np.sin(2*np.pi*523*t)))*0.3*np.minimum(1,(0.7-t)*10),ter+0.6,0.18)
piano(line['n4']['a']+14.8,[110,131,165],0.5,2.2)        # imagen congelada
# votación: pulso de suspenso y "pop" al salir cada tarjeta
vo=shot['voto']; t=T(vo['b']-vo['a']); add(np.sin(2*np.pi*55*t)*(0.5+0.5*np.sin(2*np.pi*1.0*t))**4,vo['a'],0.25)
for sb in [x for x in TL['subs'] if x['a']>=vo['a'] and x['text'][:2] in ('A,','B,','C,')]: t=T(0.18); add(np.sin(2*np.pi*np.cumsum(np.linspace(400,1200,len(t)))/SR)*np.exp(-t*14),sb['a']-0.1,0.4)
piano(S('firma')['a'],[262,330,392],0.35,2.5)
mix=mus*(0.22-0.14*pres)[:,None]+vt[:,None]+fx[:,None]*0.6
fo=int(0.8*SR); mix[-fo:]*=np.linspace(1,0,fo)[:,None]
mix=mix/np.max(np.abs(mix))*0.9
with wave.open(SP,'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg','-y','-loglevel','error','-i',SP,'-af','loudnorm=I=-14:TP=-1.5:LRA=11','-ar','44100','-c:a','libmp3lame','-b:a','192k','../../bartolo3d/public/cap02_audio.mp3'])
print('ok',DUR)
