# Audio de la prueba "estilo serie": narrador (Gemini TTS, +0.8 s) + música (Gemini) + lluvia, trueno, moto.
import subprocess, numpy as np, wave
SR=44100; DUR=22.0; N=int(DUR*SR); rng=np.random.default_rng(71); V=0.8
def load(p,ch=2):
    raw=subprocess.run(['ffmpeg','-loglevel','error','-i',p,'-f','s16le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(raw,np.int16).astype(float)/32768; return x.reshape(-1,ch) if ch>1 else x
def T(d): return np.arange(int(SR*d))/SR
def lpf(x,k):
    y=np.zeros_like(x); a=0.0
    for i in range(len(x)): a+=k*(x[i]-a); y[i]=a
    return y
M='../musica/'
PARTES=[(M+'triste_the_fading_afternoon.mp3',0.0,14.4,0.0),(M+'esperanza_first_light_on_the_porch.mp3',0.0,8.6,13.6)]
mus=np.zeros((N,2))
for k,(f,a,b,at) in enumerate(PARTES):
    x=load(f)[int(a*SR):int(b*SR)].copy(); n=int(0.8*SR)
    if k>0: x[:n]*=np.linspace(0,1,n)[:,None]
    if k<len(PARTES)-1: x[-n:]*=np.linspace(1,0,n)[:,None]
    i=int(at*SR); j=min(N,i+len(x)); mus[i:j]+=x[:j-i]
fo=int(1.2*SR); mus[-fo:]*=np.linspace(1,0,fo)[:,None]
voz=load('../prueba_serie/voz.wav',1)
vt=np.zeros(N); i=int(V*SR); j=min(N,i+len(voz)); vt[i:j]=voz[:j-i]
pres=(np.abs(vt)>0.02).astype(float); k=int(0.4*SR); pres=np.clip(np.convolve(pres,np.ones(k)/k,'same')*3,0,1)
fx=np.zeros(N)
def add(sig,at,g): i=int(at*SR); j=min(N,i+len(sig)); fx[i:j]+=sig[:j-i]*g
r=rng.uniform(-1,1,int(SR*6.0)); r=r-lpf(r,0.4); e=np.ones(len(r)); n=int(0.4*SR); e[:n]=np.linspace(0,1,n); e[-n:]=np.linspace(1,0,n); add(r*e*0.12,7.9,1)   # lluvia
d=2.2; y=lpf(rng.uniform(-1,1,int(SR*d)),0.015); y/=np.max(np.abs(y)); ee=np.exp(-T(d)*1.6); ee[:int(0.02*SR)]*=np.linspace(0,1,int(0.02*SR)); add(y*ee,9.55,0.6)  # trueno suave
t=T(0.9); add(np.sin(2*np.pi*110*t)*np.exp(-t*3)+0.5*np.sin(2*np.pi*165*t)*np.exp(-t*3),12.45,0.35)   # golpe de revelación
t=T(5.0); m=np.sign(np.sin(2*np.pi*np.cumsum(70+6*np.sin(2*np.pi*0.7*t))/SR))*0.3; m=lpf(m,0.05); e=np.ones(len(m)); n=int(0.5*SR); e[:n]=np.linspace(0,1,n); e[-n:]=np.linspace(1,0,n); add(m*e,13.8,1.0)  # moto
mix=mus*(0.32-0.2*pres)[:,None]+vt[:,None]+fx[:,None]*0.5
mix=mix/np.max(np.abs(mix))*0.9
with wave.open('mezcla_serie_tmp.wav','wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype(np.int16).tobytes())
print('ok')
