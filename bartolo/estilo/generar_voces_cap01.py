# Genera las voces nuevas del capítulo 1 (versión 2) con Gemini TTS, cuidando el cupo gratuito (3 por minuto, 10 por día):
# agrupa las líneas del narrador en pocas solicitudes y luego las corta por los silencios más largos.
import json, subprocess, base64, time, os, numpy as np, wave
VD='../bartonovela/cap01_voz/'
NAR="Narrador de telenovela colombiana, cálido, dramático y con picardía; ritmo ágil, pausas cortas entre frases y una pausa larga entre párrafos"
ROS="Señora antioqueña de 55 años, mamá brava y enérgica de pueblo, tono de regaño dramático de telenovela"
TIC="Loro chismoso de pueblo, voz chillona, rápida y exagerada, muy cómica"
L={k:t for k,t in [
 ('na','Pero empecemos por el principio...'),
 ('nb','En Sevilla, corregimiento de Ebéjico, al que llaman el Balconcito de Occidente, el tiempo se medía con dos relojes: las campanas de la iglesia... y la sombra de la vieja ceiba del parque.'),
 ('nc','Allí vivía doña Rosa, la maestra de la escuela. Cariñosa con sus alumnos, estricta con las tareas... y con una regla que nadie se atrevía a romper: en su casa, cada cosa en su lugar.'),
 ('nd','Le gustaban sus begonias del corredor, el tinto de las cinco y las novelas de la radio. Lo que no le gustaba... era el desorden.'),
 ('ne','Su hijo mayor, Joaquín, "Joaco", tenía nueve años y cabeza de viejo: hacía cuentas de todo, ahorraba cada moneda en un tarro de galletas... y soñaba con tener, algún día, su propio negocio.'),
 ('nf','Y Esteban, "Teban", de cinco, no podía ver un animal sin querer curarlo: pajaritos con el ala rota, gatos flacos... y hasta una gallina coja que lo seguía a todas partes.'),
 ('ng','Y en la tienda de la plaza vivía Tico, el loro, que se sabía la vida de todo el pueblo... y la contaba gratis.'),
 ('nh','Pero una tarde de aguacero... bajo la vieja ceiba, alguien lloraba.'),
 ('ni','Doña Rosa nunca rompía una regla. Pero esa noche, por primera vez... la lluvia no fue lo único que tocó a su puerta. ¿Se quedará el cachorro? No se pierda el próximo capítulo... este jueves.')]}
GRUPOS=[('es-419-podcaster-1',NAR,['na','nb','nc','nd']),('es-419-podcaster-1',NAR,['ne','nf','ng','nh']),('es-419-podcaster-1',NAR,['ni']),
        ('Fenrir',TIC,[('tico0','¡Buenos días, chismosos!')]),('es-419-podcaster-13',ROS,[('r2','¡En esta casa no entra un perro!')])]
def tts(voice,style,text,out,model='gemini-3.8-flash-tts'):
    body={"model":model,"input":[{"type":"user_input","content":[{"type":"text","text":text,"annotations":[{"type":"speech_metadata","style":style}]}]}],"response_format":{"type":"audio"},"generation_config":{"speech_config":[{"voice":voice}]}}
    r=subprocess.run(['curl','-s','-X','POST','https://generativelanguage.googleapis.com/v1beta/interactions','-H','x-goog-api-key: dummy','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
    d=json.loads(r)
    if 'error' in d: return d['error'].get('message','')[:200]
    aud=[c for s in d['steps'] if s.get('type')=='model_output' for c in s.get('content',[]) if c.get('type')=='audio'][-1]
    open(out,'wb').write(base64.b64decode(aud['data'])); return None
def cortar(src,keys):
    with wave.open(src) as w: sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
    if len(keys)==1:
        os.replace(src,VD+keys[0]+'.wav'); return
    win=int(0.02*sr); e=np.array([np.sqrt(np.mean(x[i:i+win]**2)) for i in range(0,len(x)-win,win)]); on=e>max(0.008,np.percentile(e,95)*0.06)
    gaps=[];i=0
    while i<len(on):
        if not on[i]:
            j=i
            while j<len(on) and not on[j]: j+=1
            if i>0 and j<len(on): gaps.append((j-i,i,j))
            i=j
        else: i+=1
    cuts=sorted(sorted(gaps,reverse=True)[:len(keys)-1],key=lambda g:g[1])
    bounds=[0]+[int(((a+b)/2)*win) for _,a,b in cuts]+[len(x)]
    for k,(a,b) in zip(keys,zip(bounds[:-1],bounds[1:])):
        seg=x[a:b]; 
        with wave.open(VD+k+'.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((seg*32767).astype(np.int16).tobytes())
    os.remove(src)
for voice,style,items in GRUPOS:
    keys=[i if isinstance(i,str) else i[0] for i in items]
    if all(os.path.exists(VD+k+'.wav') for k in keys): print('ya existe',keys); continue
    text='\n\n'.join(L[i] if isinstance(i,str) else i[1] for i in items)
    tmp=VD+'_tmp.wav'
    for intento in range(3):
        err=tts(voice,style,text,tmp)
        if err is None: break
        print('error',keys,err); time.sleep(25)
    if err is None: cortar(tmp,keys); print('ok',keys)
    time.sleep(22)
print('listo')
