# Voz con Kokoro-82M (Apache 2.0) en ONNX + espeak-ng (español latino). Uso: python3 tts.py voz texto.txt salida.wav [velocidad]
import sys, json, re, numpy as np, onnxruntime as ort, soundfile as sf
from phonemizer.backend import EspeakBackend
voz, src, out = sys.argv[1], sys.argv[2], sys.argv[3]; speed = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
vocab = json.load(open('tokenizer.json'))['model']['vocab']
pack = np.fromfile(f'voices/{voz}.bin', dtype=np.float32).reshape(-1, 1, 256)
sess = ort.InferenceSession('onnx/model.onnx')
be = EspeakBackend('es-419', preserve_punctuation=True, with_stress=True)
text = open(src).read().strip()
# frases: se corta en "..." y puntos; cada trozo se sintetiza y se une con una pausa
parts = [p.strip() for p in re.split(r'(?<=[\.\!\?…])\s+', text.replace('...', '…')) if p.strip()]
SR = 24000; audio = []
for p in parts:
    ph = be.phonemize([p])[0].strip()
    ids = [vocab[c] for c in ph if c in vocab][:510]
    st = pack[len(ids)]
    wav = sess.run(None, {'input_ids': np.array([[0, *ids, 0]], dtype=np.int64), 'style': st, 'speed': np.array([speed], dtype=np.float32)})[0].reshape(-1)
    audio.append(wav); audio.append(np.zeros(int(SR * (0.42 if p.endswith('…') else 0.3)), dtype=np.float32))
sf.write(out, np.concatenate(audio), SR)
print('ok', out, len(parts), 'frases')
