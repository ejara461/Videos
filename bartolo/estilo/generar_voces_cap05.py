# Voces del capítulo 5 con Gemini TTS (cupo gratuito: 3 por minuto, 10 por día): 8 solicitudes, agrupadas por personaje.
import json, subprocess, base64, time, os, numpy as np, wave
VD='../bartonovela/cap05_voz/'
NAR="Narrador de telenovela colombiana, cálido, dramático y con picardía; ritmo ágil, pausas cortas entre frases y una pausa larga entre párrafos"
ROS="Señora antioqueña de 55 años, mamá brava y enérgica de pueblo, tono de regaño dramático de telenovela, pero con cariño, hablando por celular"
TIC="Loro chismoso de pueblo, voz chillona, rápida y exagerada, muy cómica"
PAN="Yegua vieja y sabia de pueblo antioqueño, voz lenta, grave y cariñosa, como una abuela campesina que da consejos"
BAR="Perro joven, noble y simpático, voz juvenil y entusiasta, habla paisa; pausa larga entre frases"
JOA="Hombre colombiano de 25 años, antioqueño, práctico, seco pero cálido, habla paisa; pausa larga entre frases"
TEB="Hombre joven colombiano de 20 años, antioqueño, alegre, dulce y expresivo, habla paisa; pausa larga entre frases"
GLO="Señora administradora de un conjunto residencial en Bello, de 55 años, estricta, formal y un poco altiva, habla paisa con mucha seriedad; pausa larga entre frases"
CON="Conductor de bus intermunicipal antioqueño de 50 años, voz ronca, desconfiado y mandón, habla paisa; pausa larga entre frases"
MAXS="Perro grande, bonachón y tragón, voz grave, alegre y torpe, muy simpático, habla paisa; pausa larga entre frases"
LILS="Gata elegante y desconfiada, voz suave, pausada y un poco altiva, como una señora fina; pausa larga entre frases"
CANS="Perrita joven, dulce, coqueta y risueña, voz cálida y alegre, habla paisa; pausa larga entre frases"
GRUPOS=[('es-419-podcaster-1',NAR,[('n1','Pero no nos adelantemos... volvamos a la portería.'),('n2','En el capítulo anterior, Bartolo llegó por fin a Bello... y doña Gloria lo vio.'),('n3','A la mañana siguiente, Bartolo salió a conocer a sus nuevos vecinos.'),('n4','Y entonces... la vio.'),('n5','Pero alguien más lo observaba todo... desde la ventana.'),('n6','¿Tu mascota también se enamoró a primera vista? Cuéntanos en los comentarios.')]),
 ('Despina',GLO,[('g1','Mmm... a ver, a ver...'),('g2','Bueno. Pero con correa en las zonas comunes... y lo que haga, lo recogen.'),('g3','Está bien... se queda. Pero lo tengo vigilado.')]),
 ('Achird',TEB,[('t1','Todo en regla, doña Gloria. Aquí está su carné, con las vacunas al día.')]),
 ('Charon',JOA,[('j1','Sí, señora. Muchas gracias.')]),
 ('Puck',BAR,[('b1','Eh... no. Me llamo Bartolo. Vengo de Sevilla.'),('b2','Entendido, señora Lila.'),('b3','Eh... yo... sí... Bar... Bartolo. Me llamo Bartolo.')]),
 ('Umbriel',MAXS,[('ma','¡Guau! ¡Guau! ¡Guau!'),('m1','¡Hola, nuevo! Yo soy Max. ¿Trajiste algo de comer?'),('m2','No le pare bolas, ella es así con todos.'),('m3','Uy... se enamoró.')]),
 ('Vindemiatrix',LILS,[('la','¡Miaaau!'),('l1','Mucho gusto. Yo soy Lila... y en mi balcón no se sube nadie, ¿entendido?')]),
 ('Aoede',CANS,[('ca','¡Guau! ¡Guau!'),('c1','Hola... ¿tú eres el nuevo?'),('c2','Bienvenido al conjunto, Bartolo.')])]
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
