# Corta un audio con varias líneas (generadas juntas) en archivos separados, buscando los silencios más cercanos
# a donde debería terminar cada línea según su número de palabras. Uso: cortar_voz.py entrada.wav carpeta "k1:texto1" "k2:texto2" ...
import sys, wave, numpy as np
src, out = sys.argv[1], sys.argv[2]; items = [a.split(':', 1) for a in sys.argv[3:]]
with wave.open(src) as w: sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768
tot = len(x) / sr; W = [max(1, len(t.split())) for _, t in items]
win = int(0.02 * sr); e = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, len(x) - win, win)]); on = e > max(0.008, np.percentile(e, 95) * 0.06)
gaps = []; i = 0
while i < len(on):
    if not on[i]:
        j = i
        while j < len(on) and not on[j]: j += 1
        if i > 0 and j < len(on) and (j - i) * 0.02 >= 0.22: gaps.append(((i + j) / 2 * 0.02, (j - i) * 0.02))
        i = j
    else: i += 1
cum = np.cumsum(W) / sum(W); bounds = [0.0]
for c in cum[:-1]:
    target = c * tot; cand = [g for g in gaps if g[0] > bounds[-1] + 0.4]
    best = min(cand, key=lambda g: abs(g[0] - target) - 0.6 * g[1]) if cand else (target, 0); bounds.append(best[0])
bounds.append(tot)
for (k, t), a, b in zip(items, bounds[:-1], bounds[1:]):
    seg = x[int(a * sr):int(b * sr)]
    with wave.open(f'{out}/{k}.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((seg * 32767).astype(np.int16).tobytes())
    print(f'{k}: {b - a:.2f}s  ({len(t.split()) / (b - a):.2f} p/s)  {t[:50]}')
