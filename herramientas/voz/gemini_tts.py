# Voz de Bartolo con Gemini TTS (nivel gratuito). Voz elegida: es-419-podcaster-1 ("Podcaster 1").
# Uso: python3 gemini_tts.py texto.txt salida.wav [voz] [estilo]
# La clave se agrega como "network secret" del entorno (host generativelanguage.googleapis.com, header x-goog-api-key);
# el proxy la inyecta, por eso aquí va un valor de relleno.
import json, sys, base64, subprocess
src, out = sys.argv[1], sys.argv[2]
voice = sys.argv[3] if len(sys.argv) > 3 else "es-419-podcaster-1"
estilo = sys.argv[4] if len(sys.argv) > 4 else None   # estilo opcional; si no, el estilo de Bartolo de siempre
text = open(src).read().strip()
style = ("Narrador colombiano de Medellín, alegre, cálido y cercano, como un repartidor amable contando una historia; "
         "ritmo pausado, con pausas en los puntos suspensivos.")
body = {"model": "gemini-3.8-flash-tts",
        "input": [{"type": "user_input", "content": [{"type": "text", "text": text, "annotations": [{"type": "speech_metadata", "style": estilo or style}]}]}],
        "response_format": {"type": "audio"}, "generation_config": {"speech_config": [{"voice": voice}]}}
r = subprocess.run(["curl", "-s", "-X", "POST", "https://generativelanguage.googleapis.com/v1beta/interactions",
                    "-H", "x-goog-api-key: dummy", "-H", "Content-Type: application/json", "-d", json.dumps(body)], capture_output=True, text=True).stdout
d = json.loads(r)
if "error" in d: sys.exit("ERROR: " + d["error"].get("message", "")[:400])
aud = [c for s in d["steps"] if s.get("type") == "model_output" for c in s.get("content", []) if c.get("type") == "audio"][-1]
open(out, "wb").write(base64.b64decode(aud["data"]))
print("ok", voice, out)
