# Arma la línea de tiempo del capítulo 1 (3D) a partir de la duración real de cada voz.
# Si falta una voz, usa una duración estimada (para pruebas). Escribe bartolo3d/src/videos/cap01/timeline.json
import json, os, subprocess
VD='../bartonovela/cap01_voz/'
L=[ # (clave del archivo, quién, texto, toma)
 ('r2','R','¡En esta casa NO entra un perro!','grito'),
 ('na','N','Pero empecemos por el principio...','rebobina'),
 (None,None,None,'titulo'),
 ('nb','N','En Sevilla, corregimiento de Ebéjico, al que llaman el Balconcito de Occidente, el tiempo se medía con dos relojes: las campanas de la iglesia... y la sombra de la vieja ceiba del parque.','pano'),
 ('nc','N','Allí vivía doña Rosa, la maestra de la escuela. Cariñosa con sus alumnos, estricta con las tareas... y con una regla que nadie se atrevía a romper: en su casa, cada cosa en su lugar.','escuela'),
 ('nd','N','Le gustaban sus begonias del corredor, el tinto de las cinco y las novelas de la radio. Lo que no le gustaba... era el desorden.','corredor'),
 ('ne','N','Su hijo mayor, Joaquín, "Joaco", tenía nueve años y cabeza de viejo: hacía cuentas de todo, ahorraba cada moneda en un tarro de galletas... y soñaba con tener, algún día, su propio negocio.','joaco'),
 ('nf','N','Y Esteban, "Teban", de cinco, no podía ver un animal sin querer curarlo: pajaritos con el ala rota, gatos flacos... y hasta una gallina coja que lo seguía a todas partes.','teban'),
 ('ng','N','Y en la tienda de la plaza vivía Tico, el loro, que se sabía la vida de todo el pueblo... y la contaba gratis.','tienda'),
 ('tico0','C','¡Buenos días, chismosos!','tienda'),
 ('nh','N','Pero una tarde de aguacero... bajo la vieja ceiba, alguien lloraba.','ceiba'),
 ('t1','T','¡Ey, chiquito! ¿Y vos qué hacés aquí solito? Está helado, hay que secarlo y abrigarlo.','encuentro'),
 ('j1','J','Teban, vámonos, que nos coge el agua.','encuentro'),
 ('t2','T','No lo podemos dejar aquí, Joaco.','encuentro'),
 ('j2','J','Ay, hermanito... mi mamá nos mata.','encuentro'),
 ('tico','C','¡Chisme, chisme! ¡Los muchachos de doña Rosa llevan un perro! ¡Un perro!','carrera'),
 ('r1','R','¿Y eso qué es?','puerta'),
 ('t3','T','Un perrito, amá...','puerta'),
 ('r2','R','¡En esta casa NO entra un perro!','puerta'),
 ('ni','N','Doña Rosa nunca rompía una regla. Pero esa noche, por primera vez... la lluvia no fue lo único que tocó a su puerta. ¿Se quedará el cachorro? No se pierda el próximo capítulo... este jueves.','final'),
 (None,None,None,'firma'),
]
def dur(k,txt):
    f=VD+k+'.wav'
    if os.path.exists(f):
        return float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout), True
    w=len(txt.split()); return round(w/2.3+txt.count('...')*0.5+0.4,2), False
t=0.25; lines=[]; shots=[]; cur=None; faltan=[]
EXTRA={'titulo':3.2,'firma':2.6}
LEAD={'tienda':0.4,'ceiba':0.3,'encuentro':0.8,'carrera':0.5,'puerta':0.6,'final':0.4,'pano':0.3,'escuela':0.2,'corredor':0.2,'joaco':0.2,'teban':0.2}
for k,who,txt,shot in L:
    if shot!=cur:
        if shots: shots[-1]['b']=round(t,2)
        t+=LEAD.get(shot,0)
        shots.append({'id':shot,'a':round(t-LEAD.get(shot,0),2)}); cur=shot
    if k is None: t+=EXTRA[shot]; continue
    d,real=dur(k,txt)
    if not real: faltan.append(k)
    lines.append({'k':k,'who':who,'a':round(t,2),'d':round(d,2),'text':txt,'shot':shot})
    t+=d+(0.45 if who=='N' else 0.3)
    if k=='nh': t+=1.2   # gemido del cachorro
shots[-1]['b']=round(t,2)
shots[0]['a']=0.0
DUR=round(t+0.2,2)
ev={'truenos':[0.15]+[l['a'] for l in lines if l['shot']=='puerta' and l['k']=='r2'],'zoom':[l['a'] for l in lines if l['shot']=='puerta' and l['k']=='r2']}
json.dump({'DUR':DUR,'shots':shots,'lines':lines,'events':ev,'faltan':faltan},open('../../bartolo3d/src/videos/cap01/timeline.json','w'),ensure_ascii=False,indent=1)
print('DUR',DUR,'faltan',faltan)
for s in shots: print(s)
