# Línea de tiempo del capítulo 3 (3D) a partir de la duración real de cada voz. Los parlamentos largos se parten
# en frases para los subtítulos, usando los silencios del audio. Escribe bartolo3d/src/videos/cap03/timeline.json
import json, os, re, wave, numpy as np
VD='../bartonovela/cap03_voz/'
L=[ # (archivo, quién, texto, toma)
 ('bg','B','¡Guau! ¡Guau!','gancho'),
 ('k1','K','¿Quién trae un perro en este bus?','gancho'),
 ('n1','N','Pero no nos adelantemos... volvamos a la víspera del viaje.','rebobina'),
 ('n2','N','En el capítulo anterior, en la flota les dijeron: "perros no suben al bus". Ustedes votaron... y ganó la A.','anterior'),
 (None,None,None,'titulo'),
 ('b1','B','Pancha, mañana se van para Bello... y a mí no me dejan subir al bus.','pancha'),
 ('p1','P','Mijo, el que quiere de verdad... siempre encuentra la manera.','pancha'),
 ('b2','B','¿Y si me meto en una maleta?','pancha'),
 ('p2','P','Ay, mijo... eso no se lo aconsejo a nadie.','pancha'),
 ('n3','N','Esa noche, mientras todos dormían... alguien se metió en la maleta más grande.','maleta'),
 ('r1','R','Me llaman apenas lleguen. ¡Y se me portan bien!','despedida'),
 ('r2','R','¿Y Bartolo? Desde anoche no lo veo.','despedida'),
 ('t1','T','Debe estar donde Pancha, amá.','despedida'),
 ('c1','C','¡Chisme, chisme! ¡Esa maleta está más gorda que ayer!','tico'),
 ('k2','K','¿Esa maleta tan grande va para la bodega?','conductor'),
 ('j1','J','No, señor. Esta va conmigo.','conductor'),
 ('k3','K','¿Y qué lleva ahí, tan pesada?','conductor'),
 ('j2','J','Arepas... de mi amá.','conductor'),
 ('n4','N','Y la flota arrancó, curva tras curva, montaña abajo... rumbo a Bello.','carretera'),
 ('t2','T','¡Bartolo! ¿Usted qué hace aquí?','adentro'),
 ('j3','J','¡Shhh! Si nos ven, nos bajan a los tres.','adentro'),
 ('bg','B','¡Guau! ¡Guau!','hueco'),
 ('k1','K','¿Quién trae un perro en este bus?','hueco'),
 ('n5','N','¿Los bajarán del bus a mitad de camino? No se pierda el próximo capítulo... este jueves.','continua'),
 ('n6','N','Ojo: en la vida real, nunca meta a su mascota en una maleta. Para viajar, use un guacal con ventilación y pregunte antes las condiciones de la empresa de transporte.','aviso'),
 (None,None,None,'firma'),
]
EXTRA={'titulo':3.0,'firma':2.8}
LEAD={'gancho':0.9,'rebobina':0.2,'anterior':0.3,'pancha':0.6,'maleta':0.8,'despedida':0.5,'tico':0.4,'conductor':0.5,'carretera':0.6,'adentro':1.4,'hueco':0.9,'continua':0.2,'aviso':0.4}
TAIL={'gancho':0.3,'anterior':0.9,'maleta':1.2,'tico':0.4,'conductor':0.9,'carretera':0.6,'adentro':0.3,'hueco':0.4,'continua':0.9,'aviso':1.6}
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
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'subs':subs,'cuts':cuts},open('../../bartolo3d/src/videos/cap03/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR)
for s in shots: print(s['id'],s['a'],s['b'],round(s['b']-s['a'],2))
for s in subs:
    if s['who']=='N': print(' ',s['a'],s['d'],s['text'][:60])
