import subprocess,time,os
L='/tmp/claude-0/-home-user/cd4aceac-f920-5352-ac42-8124143853a1/scratchpad/gem/linea.py'
NAR="Narrador de telenovela colombiana, dramático, misterioso, pausas largas"
TEB="Niño colombiano de 5 años, de Antioquia, voz aguda, tierna y emocionada, habla paisa con voseo"
ROS="Señora antioqueña de 55 años, mamá brava y enérgica de pueblo, tono de regaño dramático de telenovela"
TIC="Loro chismoso de pueblo, voz chillona, rápida y exagerada, muy cómica"
J=[('Leda',TEB,"No lo podemos dejar aquí, Joaco.",'t2.wav'),('Fenrir',TIC,"¡Chisme, chisme! ¡Los muchachos de doña Rosa llevan un perro! ¡Un perro!",'tico.wav'),
   ('es-419-podcaster-13',ROS,"¿Y eso qué es?",'r1.wav'),('Leda',TEB,"Un perrito, amá...",'t3.wav'),
   ('es-419-podcaster-13',ROS,"¡En esta casa no entra un perro!",'r2.wav'),('es-419-podcaster-1',NAR,"¿Se quedará el cachorro? No se pierda el próximo capítulo... este jueves.",'n4.wav')]
for v,s,t,o in J:
    for intento in range(4):
        if os.path.exists(o): break
        r=subprocess.run(['python3',L,v,s,t,o],capture_output=True,text=True); print(r.stdout.strip(),r.stderr.strip()[:200],flush=True)
        time.sleep(22)
print('fin',sorted(os.listdir('.')))
