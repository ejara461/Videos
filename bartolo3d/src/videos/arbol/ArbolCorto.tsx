// Versión corta (~46 s) de "Lila y el árbol de Navidad": arranca en el conflicto (Lila trepa) y salta la introducción.
// Reutiliza la composición larga: cada pieza muestra un tramo del tiempo original. Audio propio: public/arbol_corto_audio.mp3.
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from "remotion";
import { ArbolShort } from "./Arbol";

const FPS = 30;
// tramos del video largo (segundos): trepa + escarcha | consejo completo + nota | cierre
export const CORTES: [number, number][] = [[8.6, 18.75], [21.6, 48.0], [51.4, 60.7]];
const PIEZAS = (() => { let acc = 0; return CORTES.map(([a, b]) => { const p = { from: acc, oldFrom: Math.round(a * FPS), dur: Math.round((b - a) * FPS) }; acc += p.dur; return p; }); })();
export const CORTO_FRAMES = PIEZAS.reduce((s, p) => s + p.dur, 0);
const FONT = "ComicNeueBartolo", NAVY = "#182939", GOLD = "#FFD25A";
const outline = (w: number) => [[-w, 0], [w, 0], [0, -w], [0, w], [-w, -w], [w, w], [-w, w], [w, -w]].map(([x, y]) => `${x}px ${y}px 0 ${NAVY}`).join(",");
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const back = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2));

const Gancho: React.FC = () => {
  const t = useCurrentFrame() / FPS;
  if (t > 3.0) return null;
  const p = clamp01((t - 0.15) / 0.35), op = 1 - clamp01((t - 2.6) / 0.4);
  return (
    <AbsoluteFill style={{ top: 520, height: 400, alignItems: "center", justifyContent: "center", opacity: op }}>
      <div style={{ transform: `scale(${back(Math.min(1, p * 1.4))})`, textAlign: "center", fontFamily: FONT, lineHeight: 1.1 }}>
        <div style={{ fontSize: 108, color: GOLD, textShadow: outline(6) }}>¿Gatos y</div>
        <div style={{ fontSize: 108, color: "#fff", textShadow: outline(6) }}>árbol de Navidad?</div>
      </div>
    </AbsoluteFill>
  );
};
const Fundido: React.FC = () => {
  const f = useCurrentFrame(), fin = CORTO_FRAMES - f;
  return fin < 24 ? <AbsoluteFill style={{ background: "#000", opacity: 1 - fin / 24 }} /> : null;
};

export const ArbolCortoShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#101826" }}>
    <Audio src={staticFile("arbol_corto_audio.mp3")} />
    {PIEZAS.map((p, i) => (
      <Sequence key={i} from={p.from} durationInFrames={p.dur}>
        <Sequence from={-p.oldFrom}>
          <ArbolShort sinAudio />
        </Sequence>
      </Sequence>
    ))}
    <Gancho />
    <Fundido />
  </AbsoluteFill>
);
