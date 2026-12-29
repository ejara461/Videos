# Línea de tiempo del capítulo 5 (3D) a partir de la duración real de cada voz. Los parlamentos largos se parten
# en frases para los subtítulos, usando los silencios del audio. Escribe bartolo3d/src/videos/cap05/timeline.json
import json, os, re, wave, numpy as np
VD='../bartonovela/cap05_voz/'
L=[ # (archivo, quién, texto, toma)
 ('c1','C','Hola... ¿tú eres el nuevo?','gancho'),
 ('n1','N','Pero no nos adelantemos... volvamos a la portería.','rebobina'),
 ('n2','N','En el capítulo anterior, Bartolo llegó por fin a Bello... y doña Gloria lo vio.','anterior'),
 ('g0','G','¿Y ese perro? Aquí el reglamento es claro...','anterior'),
 (None,None,None,'titulo'),
 ('t1','T','Todo en regla, doña Gloria. Aquí está su carné, con las vacunas al día.','porteria'),
 ('g1','G','Mmm... a ver, a ver...','porteria'),
 ('g2','G','Bueno. Pero con correa en las zonas comunes... y lo que haga, lo recogen.','porteria'),
 ('ma','M','¡Guau! ¡Guau! ¡Guau!','porteria'),
 ('la','L','¡Miaaau!','porteria'),
 ('ca','C','¡Guau! ¡Guau!','porteria'),
 ('g3','G','Está bien... se queda. Pero lo tengo vigilado.','porteria'),
 ('j1','J','Sí, señora. Muchas gracias.','porteria'),
 ('n3','N','A la mañana siguiente, Bartolo salió a conocer a sus nuevos vecinos.','zona'),
 ('m1','M','¡Hola, nuevo! Yo soy Max. ¿Trajiste algo de comer?','zona'),
 ('b1','B','Eh... no. Me llamo Bartolo. Vengo de Sevilla.','zona'),
 ('l1','L','Mucho gusto. Yo soy Lila... y en mi balcón no se sube nadie, ¿entendido?','zona'),
 ('b2','B','Entendido, señora Lila.','zona'),
 ('m2','M','No le pare bolas, ella es así con todos.','zona'),
 ('n4','N','Y entonces... la vio.','canela'),
 ('c1','C','Hola... ¿tú eres el nuevo?','canela'),
 ('b3','B','Eh... yo... sí... Bar... Bartolo. Me llamo Bartolo.','canela'),
 ('c2','C','Bienvenido al conjunto, Bartolo.','canela'),
 ('m3','M','Uy... se enamoró.','canela'),
 ('n5','N','Pero alguien más lo observaba todo... desde la ventana.','final'),
 ('n6','N','¿Tu mascota también se enamoró a primera vista? Cuéntanos en los comentarios.','continua'),
 (None,None,None,'firma'),
]
EXTRA={'titulo':3.0,'firma':2.8}
LEAD={'gancho':1.6,'rebobina':0.2,'anterior':0.3,'porteria':0.4,'zona':0.4,'canela':0.4,'final':0.3,'continua':0.3}
TAIL={'gancho':2.2,'anterior':0.4,'porteria':0.8,'zona':0.5,'canela':1.2,'final':2.2,'continua':1.5}
def load(f):
    w=wave.open(f); sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16)/32768; return sr,x
def voiced(x,sr):  # tramos con voz (inicio, fin) en segundos
    win=int(.02*sr); e=np.array([np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0,len(x)-win,win)]); on=e>0.01; out=[]; i=0
    while i<len(on):
        if on[i]:
            j=i
            while j<len(on) and (on[j] or on[j:j+12].any()): j+=1
            out.append([i*.02,j*.02]); i=j
        else: i+=1
    return out
def trim(x,sr):  # quita silencio al inicio y al final (deja 0,05 s)
    v=voiced(x,sr); return (max(0,v[0][0]-0.05), min(len(x)/sr, v[-1][1]+0.08)) if v else (0,len(x)/sr)
def frases(txt):
    p=re.findall(r'[^.!?:]+(?:\.\.\.|[.!?:]+)?["»]?\s*',txt); out=[]
    for s in [q.strip() for q in p if q.strip()]:
        if out and len(s.split())<=2 and not s.startswith(('¡','¿')): out[-1]+=' '+s
        else: out.append(s)
    return out
t=0.0; lines=[]; subs=[]; shots=[]; cur=None; cuts={}
for k,who,txt,shot in L:
    if shot!=cur:
        if shots: t+=TAIL.get(cur,0); shots[-1]['b']=round(t,2)
        shots.append({'id':shot,'a':round(t,2)}); cur=shot; t+=LEAD.get(shot,0)
    if k is None: t+=EXTRA[shot]; continue
    sr,x=load(VD+k+'.wav'); a0,b0=trim(x,sr); d=b0-a0; cuts[k]=[round(a0,3),round(b0,3)]
    lines.append({'k':k,'who':who,'a':round(t,2),'d':round(d,2),'text':txt,'shot':shot})
    fr=frases(txt)
    if who=='N' and len(txt.split())>14:   # subtítulos por frase, ubicados en los tramos con voz
        v=[[max(a0,s),min(b0,e)] for s,e in voiced(x,sr) if e>a0 and s<b0]; tot=sum(e-s for s,e in v); W=[len(f.split()) for f in fr]; acc=0; marks=[]
        for w in W:
            target=acc/sum(W)*tot; r=target
            for s,e in v:
                if r<=e-s: marks.append(s+r-a0); break
                r-=e-s
            acc+=w
        # encaja cada inicio con el tramo con voz más cercano
        starts=[0.0]+[min((s-a0 for s,e in v), key=lambda q:abs(q-m)) for m in marks[1:]]
        for i,f in enumerate(fr):
            a=starts[i]; b=starts[i+1] if i+1<len(fr) else d; subs.append({'who':who,'a':round(t+a,2),'d':round(max(0.6,b-a-0.05),2),'text':f})
    else: subs.append({'who':who,'a':round(t,2),'d':round(d,2),'text':txt})
    t+=d+(0.4 if who=='N' else 0.3)
t+=TAIL.get(cur,0); shots[-1]['b']=round(t,2)
DUR=round(t,2)
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'subs':subs,'cuts':cuts},open('../../bartolo3d/src/videos/cap05/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR)
for s in shots: print(s['id'],s['a'],s['b'],round(s['b']-s['a'],2))
for s in subs:
    if s['who']=='N': print(' ',s['a'],s['d'],s['text'][:60])
