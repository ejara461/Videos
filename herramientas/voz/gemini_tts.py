import json,sys,base64,subprocess
voice,out=sys.argv[1],sys.argv[2]
text="La noche de velitas... Bello se ilumina. La familia de Max prendió las velas en el andén... y Max estaba suelto, feliz, al lado. Con un movimiento de la cola... casi se quema, y tumbó un farol. Bartolo Pet Shop Delivery, en Bello. Pide por WhatsApp al tres catorce, quinientos ochenta y cinco, sesenta y seis, ochenta y ocho... o en patitas punto win."
style="Narrador colombiano de Medellín, alegre, cálido y cercano, como un repartidor amable contando una historia; ritmo pausado, con pausas en los puntos suspensivos."
body={"model":"gemini-3.8-flash-tts","input":[{"type":"user_input","content":[{"type":"text","text":text,"annotations":[{"type":"speech_metadata","style":style}]}]}],"response_format":{"type":"audio"},"generation_config":{"speech_config":[{"voice":voice}]}}
r=subprocess.run(['curl','-s','-X','POST','https://generativelanguage.googleapis.com/v1beta/interactions','-H','x-goog-api-key: dummy','-H','Content-Type: application/json','-d',json.dumps(body)],capture_output=True,text=True).stdout
d=json.loads(r)
if 'error' in d: print('ERR',voice,d['error'].get('message','')[:300]); sys.exit()
aud=[c for s in d['steps'] if s.get('type')=='model_output' for c in s.get('content',[]) if c.get('type')=='audio'][-1]
open(out,'wb').write(base64.b64decode(aud['data'])); print('ok',voice,aud.get('mime_type'))
