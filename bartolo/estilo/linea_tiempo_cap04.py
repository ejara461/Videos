# Línea de tiempo del capítulo 4 (3D) a partir de la duración real de cada voz. Los parlamentos largos se parten
# en frases para los subtítulos, usando los silencios del audio. Escribe bartolo3d/src/videos/cap04/timeline.json
import json, os, re, wave, numpy as np
VD='../bartonovela/cap04_voz/'
N5='¿Cómo se queda Bartolo en el conjunto? Comenta: A, si Bartolo encuentra las llaves perdidas de doña Gloria. B, si Teban le muestra el carné de vacunas: todo en regla. C, si Max, Lila y Canela arman alboroto a favor de Bartolo. ¡Tú decides cómo sigue la Bartonovela!'
L=[ # (archivo, quién, texto, toma)
 ('g2','G','¿Y ese perro? Aquí el reglamento es claro...','gancho'),
 ('n1','N','Pero no nos adelantemos... volvamos a la flota.','rebobina'),
 ('n2','N','En el capítulo anterior, Bartolo viajó de polizón en una maleta... y el conductor lo descubrió.','anterior'),
 ('k0','K','¿Quién trae un perro en este bus?','anterior'),
 (None,None,None,'titulo'),
 ('k1','K','A ver, a ver... ¿y este polizón de dónde salió?','conductor'),
 ('j1','J','Se nos metió solito, señor... no lo vaya a bajar.','conductor'),
 ('bg','B','¡Guau! ¡Guau!','conductor'),
 ('k2','K','Mmm... yo también tengo mi perrita en la casa.','conductor'),
 ('k3','K','Bueno, que siga el viaje. Pero esa maleta, abierta... que el animal respire.','conductor'),
 ('n3','N','Y después de muchas horas de curvas... llegaron a la ciudad. Pitos, motos, edificios... y luces de diciembre por todas partes.','ciudad'),
 ('t1','T','Tranquilo, Bartolo... aquí estamos con usted.','ciudad'),
 ('r1','R','¡Aló! ¿Ya llegaron, mijos? ¿Y Bartolo? ¡Desde ayer no aparece!','llamada'),
 ('j2','J','Eh... sí, amá... aquí está con nosotros.','llamada'),
 ('r2','R','¡Lo sabía! ¡Cada cosa en su lugar, pues!','llamada'),
 ('n4','N','Por fin, el conjunto donde iban a vivir... y en la portería, la administradora: doña Gloria.','conjunto'),
 ('g1','G','Bienvenidos. Aquí se respeta el reglamento: nada de ruido después de las diez, nada de ropa en los balcones...','conjunto'),
 ('g2','G','¿Y ese perro? Aquí el reglamento es claro...','final'),
 ('n5','N',N5,'voto'),
 (None,None,None,'firma'),
]
EXTRA={'titulo':3.0,'firma':2.8}
LEAD={'gancho':0.8,'rebobina':0.2,'anterior':0.3,'conductor':0.4,'ciudad':0.6,'llamada':0.4,'conjunto':0.5,'final':0.4,'voto':0.4}
TAIL={'gancho':0.4,'anterior':0.4,'conductor':0.6,'ciudad':0.5,'llamada':0.6,'conjunto':3.0,'final':1.2,'voto':0.8}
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
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'subs':subs,'cuts':cuts},open('../../bartolo3d/src/videos/cap04/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR)
for s in shots: print(s['id'],s['a'],s['b'],round(s['b']-s['a'],2))
for s in subs:
    if s['who']=='N': print(' ',s['a'],s['d'],s['text'][:60])
