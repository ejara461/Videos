# Voces del capítulo 4 con Gemini TTS (cupo gratuito: 3 por minuto, 10 por día): 9 solicitudes, agrupadas por personaje.
import json, subprocess, base64, time, os, numpy as np, wave
VD='../bartonovela/cap04_voz/'
NAR="Narrador de telenovela colombiana, cálido, dramático y con picardía; ritmo ágil, pausas cortas entre frases y una pausa larga entre párrafos"
ROS="Señora antioqueña de 55 años, mamá brava y enérgica de pueblo, tono de regaño dramático de telenovela, pero con cariño, hablando por celular"
TIC="Loro chismoso de pueblo, voz chillona, rápida y exagerada, muy cómica"
PAN="Yegua vieja y sabia de pueblo antioqueño, voz lenta, grave y cariñosa, como una abuela campesina que da consejos"
BAR="Perro joven, noble y simpático, voz juvenil y entusiasta, habla paisa; pausa larga entre frases"
JOA="Hombre colombiano de 25 años, antioqueño, práctico, seco pero cálido, habla paisa; pausa larga entre frases"
TEB="Hombre joven colombiano de 20 años, antioqueño, alegre, dulce y expresivo, habla paisa; pausa larga entre frases"
GLO="Señora administradora de un conjunto residencial en Bello, de 55 años, estricta, formal y un poco altiva, habla paisa con mucha seriedad; pausa larga entre frases"
CON="Conductor de bus intermunicipal antioqueño de 50 años, voz ronca, desconfiado y mandón, habla paisa; pausa larga entre frases"
GRUPOS=[('es-419-podcaster-1',NAR,[('n1','Pero no nos adelantemos... volvamos a la flota.'),('n2','En el capítulo anterior, Bartolo viajó de polizón en una maleta... y el conductor lo descubrió.'),('n3','Y después de muchas horas de curvas... llegaron a la ciudad. Pitos, motos, edificios... y luces de diciembre por todas partes.'),('n4','Por fin, el conjunto donde iban a vivir... y en la portería, la administradora: doña Gloria.')]),
 ('es-419-podcaster-1',NAR,[('n5','¿Cómo se queda Bartolo en el conjunto? Comenta: A, si Bartolo encuentra las llaves perdidas de doña Gloria. B, si Teban le muestra el carné de vacunas: todo en regla. C, si Max, Lila y Canela arman alboroto a favor de Bartolo. ¡Tú decides cómo sigue la Bartonovela!')]),
 ('Algenib',CON,[('k1','A ver, a ver... ¿y este polizón de dónde salió?'),('k2','Mmm... yo también tengo mi perrita en la casa.'),('k3','Bueno, que siga el viaje. Pero esa maleta, abierta... que el animal respire.')]),
 ('Charon',JOA,[('j1','Se nos metió solito, señor... no lo vaya a bajar.'),('j2','Eh... sí, amá... aquí está con nosotros.')]),
 ('Achird',TEB,[('t1','Tranquilo, Bartolo... aquí estamos con usted.')]),
 ('es-419-podcaster-13',ROS,[('r1','¡Aló! ¿Ya llegaron, mijos? ¿Y Bartolo? ¡Desde ayer no aparece!'),('r2','¡Lo sabía! ¡Cada cosa en su lugar, pues!')]),
 ('Despina',GLO,[('g1','Bienvenidos. Aquí se respeta el reglamento: nada de ruido después de las diez, nada de ropa en los balcones...'),('g2','¿Y ese perro? Aquí el reglamento es claro...')])]
def tts(voice,style,text,out,model='gemini-3.8-flash-tts'):
    body={"model":model,"input":[{"type":"user_input","content":[{"type":"text","text":text,"annotations":[{"type":"speech_metadata","style":style}]}]}],"response_format":{"type":"audio"},"generation_config":{"speech_config":[{"voice":voice}]}}
    r=subprocess.run(['curl','-s','-X','POST','https://generativelanguage.googleapis.com/v1beta/interactions','-H','x-goog-api-key: dummy','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
    try: d=json.loads(r)
    except Exception: return 'respuesta no JSON: '+r[:200]
    if 'error' in d: return d['error'].get('message','')[:200]
    aud=[c for s in d['steps'] if s.get('type')=='model_output' for c in s.get('content',[]) if c.get('type')=='audio'][-1]
    open(out,'wb').write(base64.b64decode(aud['data'])); return None
def cortar(src,keys):
    with wave.open(src) as w: sr=w.getframerate(); x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
    if len(keys)==1: os.replace(src,VD+keys[0]+'.wav'); return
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
        with wave.open(VD+k+'.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((x[a:b]*32767).astype(np.int16).tobytes())
    os.remove(src)
for voice,style,items in GRUPOS:
    keys=[i[0] for i in items]
    if all(os.path.exists(VD+k+'.wav') for k in keys): print('ya existe',keys); continue
    text='\n\n'.join(i[1] for i in items); tmp=VD+'_tmp.wav'
    for intento in range(2):
        err=tts(voice,style,text,tmp)
        if err is None: break
        print('error',keys,err,flush=True); time.sleep(25)
    if err is None: cortar(tmp,keys); print('ok',keys,flush=True)
    time.sleep(22)
print('listo')
