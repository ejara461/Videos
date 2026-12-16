# Línea de tiempo del capítulo 2 (3D) a partir de la duración real de cada voz. Los parlamentos largos se parten
# en frases para los subtítulos, usando los silencios del audio. Escribe bartolo3d/src/videos/cap02/timeline.json
import json, os, re, wave, numpy as np
VD='../bartonovela/cap02_voz/'
N2='Y así, una noche se volvió dos... dos se volvieron una semana... y esa semana fue la peor en la vida de doña Rosa.'
N3='A las cinco de la tarde, doña Rosa se sentaba sola, con su tinto... y su programa favorito. Esa tarde... no estuvo sola.'
N4='Bartolo se ganó un nombre, un hogar... y el corazón de doña Rosa. Años después, llegó una carta desde Bello: había trabajo para Joaco. Los hermanos empacaron sus maletas... pero en la flota les dijeron: "perros no suben al bus".'
N5='¿Qué debería pasar? Comenta: A, si Bartolo se esconde en una maleta y viaja de polizón. B, si Bartolo corre detrás del bus por toda la carretera. C, si doña Rosa se le planta al conductor hasta que Bartolo suba. ¡Tú decides cómo sigue la Bartonovela!'
L=[ # (archivo, quién, texto, toma)
 ('r_beg','R','¡¿Quién se comió mis begonias?!','grito'),
 ('n1','N','Pero no nos adelantemos... volvamos a aquella noche.','rebobina'),
 ('r_eco','R','¡En esta casa NO entra un perro!','anterior'),
 (None,None,None,'titulo'),
 ('t1','T','Amá, solo por esta noche... mírelo, está temblando.','noche'),
 ('j1','J','Yo lo cuido, amá. Y no gasta nada... bueno, casi nada.','noche'),
 ('r_noche','R','Una noche. ¡Una sola! Y en el corredor.','mirada'),
 ('n2','N',N2,'rapida'),
 ('r_cada','R','¡Cada cosa en su lugar! ¡Cada cosa en su lugar!','huellas'),
 ('r_chancla','R','¡Mi chancla!','chancla'),
 ('tico1','C','¡Chisme, chisme! ¡El perro acabó con las matas de doña Rosa!','begonias'),
 ('b1','B','Ella no me quiere, Pancha.','pancha'),
 ('p1','P','Mijo... a doña Rosa no se le gana con travesuras. Se le gana con el corazón.','pancha'),
 ('b2','B','¿Y eso cómo se hace?','pancha'),
 ('n3','N',N3,'sala'),
 ('jz','Z','¿Que el perro se comió sus begonias? Señora... ¡el perro solo quería compañía! ¡Caso juzgado!','tv'),
 ('r_acomp','R','Usted sí sabe acompañar, ¿cierto?','acomp'),
 ('r_nombre','R','Como en la canción de "Peso sobre peso"... la Bartola... ¡Bartolo! Usted se va a llamar Bartolo.','nombre'),
 ('t2','T','¿Entonces se queda, amá?','asoman'),
 ('r_queda','R','Se queda... pero cada cosa en su lugar.','asoman'),
 ('r_bartolo','R','¡Bartolooo!','huida'),
 ('n4','N',N4,'tiempo'),
 ('n5','N',N5,'voto'),
 (None,None,None,'firma'),
]
EXTRA={'titulo':3.0,'firma':2.8}
LEAD={'mirada':1.6,'begonias':1.5,'pancha':0.6,'sala':0.6,'tv':0.4,'acomp':1.2,'nombre':0.8,'asoman':0.5,'huida':0.3,'tiempo':0.4,'voto':0.4,'noche':0.4,'rapida':0.2,'huellas':0.3,'chancla':0.5,'grito':0.3}
TAIL={'tv':1.2,'huida':1.4,'chancla':1.0,'grito':0.4,'anterior':0.3,'tiempo':0.8,'voto':0.8}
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
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'subs':subs,'cuts':cuts},open('../../bartolo3d/src/videos/cap02/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR)
for s in shots: print(s['id'],s['a'],s['b'],round(s['b']-s['a'],2))
for s in subs:
    if s['who']=='N': print(' ',s['a'],s['d'],s['text'][:60])
