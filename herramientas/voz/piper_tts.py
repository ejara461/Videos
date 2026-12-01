# Voz con Piper (onnxruntime + espeak-ng es-419). Uso: python3 piper_tts.py modelo texto.txt salida.wav [length_scale]
import sys, json, re, numpy as np, onnxruntime as ort, soundfile as sf
from phonemizer.backend import EspeakBackend
mod, src, out = sys.argv[1], sys.argv[2], sys.argv[3]; ls = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
cfg = json.load(open(mod + '.onnx.json')); pid = cfg['phoneme_id_map']; inf = cfg['inference']; SR = cfg['audio']['sample_rate']
sess = ort.InferenceSession(mod + '.onnx')
be = EspeakBackend(cfg['espeak']['voice'], preserve_punctuation=True, with_stress=True)
text = open(src).read().strip().replace('...', '…')
parts = [p.strip() for p in re.split(r'(?<=[\.\!\?…])\s+', text) if p.strip()]
audio = []
for p in parts:
    ph = be.phonemize([p])[0].strip()
    ids = list(pid['^'])
    for c in ph:
        if c in pid: ids += pid[c] + pid['_']
    ids += pid['$']
    x = np.array([ids], dtype=np.int64)
    wav = sess.run(None, {'input': x, 'input_lengths': np.array([x.shape[1]], dtype=np.int64), 'scales': np.array([inf['noise_scale'], ls, inf['noise_w']], dtype=np.float32)})[0].reshape(-1)
    audio.append(wav); audio.append(np.zeros(int(SR * (0.4 if p.endswith('…') else 0.28)), dtype=np.float32))
sf.write(out, np.concatenate(audio), SR); print('ok', out)
