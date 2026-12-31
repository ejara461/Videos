# Línea de tiempo del capítulo 6 (3D) a partir de la duración real de cada voz. Los parlamentos largos se parten
# en frases para los subtítulos, usando los silencios del audio. Escribe bartolo3d/src/videos/cap06/timeline.json
import json, os, re, wave, numpy as np
VD='../bartonovela/cap06_voz/'
L=[ # (archivo, quién, texto, toma)
 ('t4','T','¡El pedido de Canela... desapareció!','gancho'),
 ('n1','N','Pero no nos adelantemos... volvamos al conjunto.','rebobina'),
 ('n2','N','En el capítulo anterior, Bartolo conoció a sus vecinos... y se enamoró de Canela.','anterior'),
 ('m0','M','Uy... se enamoró.','anterior'),
 (None,None,None,'titulo'),
 ('n3','N','Era treinta y uno de diciembre, y en el conjunto todos andaban a las carreras.','problema'),
 ('d1','D','¡Ay, se me acabó la comida de Max y no alcanzo a ir a la tienda!','problema'),
 ('e1','E','Y yo con la cena, las visitas... y Canela sin su comida.','problema'),
 ('l1','L','¿Y mi arena qué? Esto es una emergencia.','problema'),
 ('j1','J','¿Y si se la llevamos a la casa?','idea'),
 ('t2','T','¡Eso! ¡A domicilio!','idea'),
 ('b1','B','¡Guau! ¡Guau!','idea'),
 ('j2','J','Anote, Teban: comida para Max, arena para Lila... y el pedido de Canela.','idea'),
 ('t3','T','Y usted, Bartolo... va a ser la imagen.','montaje'),
 ('m1','M','¡Por fin! ¡Comida!','entregas'),
 ('b2','B','A la orden, Max.','entregas'),
 ('l2','L','Mmm... aceptable.','entregas'),
 ('e2','E','¿Y el pedido de Canela?','final'),
 ('t4','T','¡El pedido de Canela... desapareció!','final'),
 ('n4','N','¿Quién se llevó el pedido de Canela? No te pierdas el próximo capítulo.','continua'),
 ('n5','N','Y así, en esta historia, nació Bartolo Pet Shop Delivery. Pide la comida y la arena de tu mascota a domicilio en Bello: en tu primera compra, domicilio gratis y cinco por ciento de descuento. ¡Feliz año nuevo!','marca'),
 (None,None,None,'firma'),
]
EXTRA={'titulo':3.0,'firma':2.8}
LEAD={'gancho':1.4,'rebobina':0.2,'anterior':0.3,'problema':0.4,'idea':0.4,'montaje':0.4,'entregas':0.6,'final':1.2,'continua':0.3,'marca':0.4}
TAIL={'gancho':1.0,'anterior':0.4,'problema':0.5,'idea':0.6,'montaje':2.4,'entregas':0.8,'final':1.4,'continua':1.2,'marca':1.5}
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
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'subs':subs,'cuts':cuts},open('../../bartolo3d/src/videos/cap06/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR)
for s in shots: print(s['id'],s['a'],s['b'],round(s['b']-s['a'],2))
for s in subs:
    if s['who']=='N': print(' ',s['a'],s['d'],s['text'][:60])
