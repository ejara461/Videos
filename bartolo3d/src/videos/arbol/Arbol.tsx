// Short "Lila y el árbol de Navidad" (61,5 s) en 3D. Lienzo three.js + capas HTML (subtítulos, corazones, etiquetas,
// título del consejo, nota del veterinario, franja de contacto y cierre). Audio ya mezclado: public/arbol_audio.mp3.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { World, loadTextures, TOTAL, FPS, SHOTS } from "./world";
import { InkPass, noInkFallback } from "../prueba/ink";
import { LensBlur } from "../prueba/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../prueba/grade";

export const ARBOL_FRAMES = TOTAL;
const FONT = "ComicNeueBartolo";
const NAVY = "#182939", CREAM = "#F4DBB9", TERRA = "#C2624F", TERRAL = "#D58877", TEAL = "#2F8F8D", GOLD = "#FFD25A";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const back = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2));
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.9, luminanceThreshold: 0.9, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();

const Inner: React.FC<{ tex: Record<string, THREE.Texture> }> = ({ tex }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(tex), [tex]);
  const p = getInputProps() as { msaa?: number; nopost?: boolean };
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 18, nearScale: 1.2 }), bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.golden, GRADE_STRENGTH.golden),
  }), [camera, scene]);
  const comp = useMemo(() => {
    const c = new EffectComposer(gl, { frameBufferType: THREE.HalfFloatType, multisampling: p.msaa ?? 4 });
    c.addPass(new RenderPass(scene, camera)); c.addPass(fx.ink);
    c.addPass(new EffectPass(camera, fx.lens.pre)); c.addPass(new EffectPass(camera, fx.lens.main));
    c.addPass(new EffectPass(camera, fx.bloom, fx.tone, fx.grade));
    return c;
  }, [gl, scene, camera, fx]);
  useEffect(() => { comp.setSize(size.width, size.height); }, [comp, size]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  useFrame(() => { if (p.nopost) gl.render(scene, camera); else comp.render(); }, 1);
  const cam = camera as THREE.PerspectiveCamera;
  const c = world.update(f / FPS, cam, scene);
  noInkFallback(world.root);
  cam.getWorldDirection(fwd);
  fx.lens.focus = Math.max(0.3, c.focus.clone().sub(cam.position).dot(fwd));
  fx.lens.cInf = c.cInf;
  gradeFor(fx.grade, "golden");
  return <primitive object={world.root} dispose={null} />;
};

// ---------------- capas HTML ----------------
const outline = (w: number, c = NAVY) => [[-w, 0], [w, 0], [0, -w], [0, w], [-w, -w], [w, w], [-w, w], [w, -w]].map(([x, y]) => `${x}px ${y}px 0 ${c}`).join(",");
const SUBS: [number, number, string, string][] = [
  [0.3, 4.5, "En diciembre, en casa de Lila", "armaron el árbol de Navidad."],
  [5.1, 8.3, "Para Lila, era el juguete", "más grande del mundo."],
  [8.8, 13.8, "Se trepó... el árbol se ladeó", "y una bola de vidrio se rompió."],
  [14.3, 18.6, "Después, jugó con la escarcha", "y mordisqueó el cable de las luces."],
  [19.0, 21.6, "Por suerte, su dueña", "lo notó a tiempo."],
  [24.0, 28.5, "Pon el árbol firme, en una base pesada,", "y si puedes, sujétalo a la pared."],
  [29.0, 33.2, "Abajo, adornos irrompibles.", "Nada de vidrio a su alcance."],
  [33.6, 38.3, "Evita la escarcha y las cintas: si se", "las traga, pueden hacerle mucho daño."],
  [38.6, 42.5, "Recoge y protege los cables,", "y apaga las luces cuando no estés."],
  [48.4, 51.3, "Ahora el árbol brilla...", "y Lila también."],
];
const Subs: React.FC<{ t: number }> = ({ t }) => {
  const s = SUBS.find(([a, b]) => t >= a && t < b); if (!s) return null;
  const [a, b, l1, l2] = s; const op = Math.min(seg(t, a, a + 0.25), 1 - seg(t, b - 0.25, b));
  return (
    <AbsoluteFill style={{ top: 130, height: 220, alignItems: "center", justifyContent: "center", opacity: op }}>
      <div style={{ fontFamily: FONT, fontSize: 56, lineHeight: 1.2, color: CREAM, textAlign: "center", textShadow: outline(4) }}>{l1}<br />{l2}</div>
    </AbsoluteFill>
  );
};
const HEART = [".XX...XX.", "XWRX.XRRX", "XRRRXRRRX", "XRRRRRRRX", ".XRRRRRX.", "..XRRRX..", "...XRX...", "....X...."];
const Pix: React.FC<{ rows: string[]; k: number; pal: Record<string, string> }> = ({ rows, k, pal }) => (
  <svg width={rows[0].length * k} height={rows.length * k} shapeRendering="crispEdges">
    {rows.flatMap((r, j) => [...r].map((ch, i) => (pal[ch] ? <rect key={`${i}-${j}`} x={i * k} y={j * k} width={k} height={k} fill={pal[ch]} /> : null)))}
  </svg>
);
const HON = { X: NAVY, R: TERRA, W: CREAM }, HOFF = { X: NAVY, R: "#3A404D", W: "#3A404D" };
const heartState = (t: number): { n: number; hit: number; shine: boolean } | null => {
  if (t >= 4.6 && t < 18.6) { const hits = [11.4, 16.5, 17.5]; let n = 5, hit = 0; for (const h of hits) if (t >= h) { n--; hit = seg(t, h, h + 0.4) < 1 ? seg(t, h, h + 0.4) : hit; } return { n, hit, shine: false }; }
  if (t >= 48.1 && t < 51.4) { const n = Math.min(5, 2 + Math.max(0, Math.floor((t - 48.4) / 0.45) + 1)); return { n, hit: 0, shine: n === 5 }; }
  return null;
};
const Corazones: React.FC<{ t: number }> = ({ t }) => {
  const st = heartState(t); if (!st) return null;
  const sh = st.hit > 0 && st.hit < 1 ? Math.sin(t * 90) * 8 : 0, k = st.shine ? 7 * (1 + 0.08 * Math.sin(t * 8)) : 7;
  return <AbsoluteFill style={{ top: 1560, height: 120, flexDirection: "row", gap: 16, justifyContent: "center", alignItems: "center", transform: `translateX(${sh}px)` }}>{[0, 1, 2, 3, 4].map((i) => <Pix key={i} rows={HEART} k={k} pal={i < st.n ? HON : HOFF} />)}</AbsoluteFill>;
};
const LABELS: [number, number, string][] = [
  [24.4, 28.6, "BASE PESADA"], [26.6, 28.6, "SUJETO A LA PARED"],
  [29.8, 33.2, "ABAJO: IRROMPIBLES"], [31.6, 33.2, "NADA DE VIDRIO A SU ALCANCE"],
  [33.6, 42.6, "SIN ESCARCHA NI CINTAS"], [38.6, 42.6, "CABLES RECOGIDOS"], [40.6, 42.6, "LUCES APAGADAS SI NO ESTÁS"],
];
const Etiquetas: React.FC<{ t: number }> = ({ t }) => {
  const on = LABELS.filter(([a, b]) => t >= a && t < b); if (!on.length) return null;
  return (
    <AbsoluteFill style={{ top: 1380, height: 420, alignItems: "center", justifyContent: "flex-start", gap: 18, flexDirection: "column" }}>
      {on.map(([a, b, l]) => { const k = back(seg(t, a, a + 0.4)), op = 1 - seg(t, b - 0.2, b); return (
        <div key={l} style={{ transform: `scale(${k})`, opacity: op, fontFamily: FONT, fontSize: 46, color: NAVY, background: CREAM, border: `5px solid ${NAVY}`, borderRadius: 40, padding: "10px 36px" }}>{l}</div>); })}
    </AbsoluteFill>
  );
};
const Titulo: React.FC<{ t: number }> = ({ t }) => {
  const p = seg(t, 21.8, 22.3); if (p <= 0 || t >= 23.4) return null;
  const op = 1 - seg(t, 23.1, 23.4);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op, background: "rgba(15,27,38,.45)" }}>
      <div style={{ transform: `rotate(-3deg) scale(${back(p)})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ color: CREAM, fontSize: 90, textShadow: outline(5) }}>Así se arma un</div>
        <div style={{ background: TERRA, color: "#fff", fontSize: 120, padding: "6px 50px", borderRadius: 36, border: `6px solid ${CREAM}`, marginTop: 10 }}>árbol seguro</div>
      </div>
    </AbsoluteFill>
  );
};
const Nota: React.FC<{ t: number }> = ({ t }) => {
  if (t < 42.6 || t >= 48.1) return null; const u = t - 42.6;
  const op = Math.min(seg(u, 0, 0.3), 1 - seg(t, 47.8, 48.1));
  const line = (txt: string, a: number, c: string) => <div style={{ opacity: seg(u, a, a + 0.4), color: c }}>{txt}</div>;
  return (
    <AbsoluteFill style={{ background: "rgba(15,27,38,.78)", opacity: op, alignItems: "center", justifyContent: "center", fontFamily: FONT, textAlign: "center", fontSize: 72, lineHeight: 1.25 }}>
      <svg width={300} height={300} viewBox="-160 -160 320 320" style={{ transform: `scale(${back(seg(u, 0.1, 0.6))})`, marginBottom: 60 }}>
        <circle r={150} fill={CREAM} stroke={NAVY} strokeWidth={10} />
        <path d="M-30,-90 h60 v60 h60 v60 h-60 v60 h-60 v-60 h-60 v-60 h60 Z" fill={TERRA} stroke={NAVY} strokeWidth={8} />
      </svg>
      {line("¿Se tragó una cinta", 0.2, CREAM)}{line("o un hilo?", 0.5, CREAM)}
      <div style={{ height: 40 }} />
      {line("No se lo saques tú:", 2.4, GOLD)}{line("llévalo al veterinario.", 3.6, TERRAL)}
    </AbsoluteFill>
  );
};
const Franja: React.FC<{ t: number }> = ({ t }) => (t >= 51.4 ? null : (
  <AbsoluteFill style={{ height: 96, background: "rgba(10,18,26,.6)", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: FONT, fontSize: 36, color: CREAM, letterSpacing: 1 }}>patitas.win · WhatsApp 314 585 6688</div>
  </AbsoluteFill>
));
const Cierre: React.FC<{ t: number }> = ({ t }) => {
  const p = seg(t, 51.4, 51.9); if (p <= 0) return null; const u = t - 51.4;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(47,143,141,.9), rgba(15,27,38,.97) 62%)`, opacity: p, alignItems: "center", fontFamily: FONT }}>
      <div style={{ marginTop: 260, fontSize: 112, color: CREAM }}>Bartolo</div>
      <div style={{ fontSize: 52, color: TERRAL }}>Pet Shop Delivery · Bello</div>
      <Img src={staticFile("sprites/bartolo_feliz.png")} style={{ width: 560, marginTop: 50, transform: `translateY(${-Math.abs(Math.sin(t * 5)) * 10}px)` }} />
      <div style={{ marginTop: 40, fontSize: 52, color: "#fff", opacity: seg(u, 2.2, 2.5) }}>Pide por WhatsApp</div>
      <div style={{ marginTop: 20, background: "#fff", border: `8px solid ${NAVY}`, borderRadius: 40, padding: "14px 60px", fontSize: 104, color: TERRA, fontFamily: "Inter, Arial, sans-serif", fontWeight: 800, transform: `scale(${back(seg(u, 2.4, 2.8))})` }}>314 585 6688</div>
      <div style={{ marginTop: 40, fontSize: 64, color: CREAM, opacity: seg(u, 7.3, 7.7) }}>patitas.win</div>
    </AbsoluteFill>
  );
};
const Destello: React.FC<{ f: number }> = ({ f }) => {
  for (const s of SHOTS.slice(1, -1)) { const c = Math.round(s.a * FPS); if (f >= c && f < c + 4) return <AbsoluteFill style={{ background: "#fff", opacity: [0.5, 0.32, 0.18, 0.06][f - c] }} />; }
  const fin = TOTAL - f; if (fin < 24) return <AbsoluteFill style={{ background: "#000", opacity: 1 - fin / 24 }} />;
  return null;
};

export const ArbolShort: React.FC<{ sinAudio?: boolean }> = ({ sinAudio }) => {
  const f = useCurrentFrame(), t = f / FPS;
  const [tex, setTex] = useState<Record<string, THREE.Texture> | null>(null);
  const [h1] = useState(() => delayRender("texturas"));
  const [h2] = useState(() => delayRender("fuente"));
  useEffect(() => { loadTextures().then((x) => { setTex(x); continueRender(h1); }); }, [h1]);
  useEffect(() => {
    const ff = new FontFace(FONT, `url(${staticFile("ComicNeue-Bold.otf")})`, { weight: "700" });
    ff.load().then((x) => { (document.fonts as unknown as { add: (f: FontFace) => void }).add(x); continueRender(h2); }).catch(() => continueRender(h2));
  }, [h2]);
  if (!tex) return null;
  return (
    <AbsoluteFill style={{ background: "#101826" }}>
      {sinAudio ? null : <Audio src={staticFile("arbol_audio.mp3")} />}
      {t < 51.9 ? (
        <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 46, near: 0.1, far: 300 }}>
          <Inner tex={tex} />
        </ThreeCanvas>
      ) : null}
      <Subs t={t} />
      <Etiquetas t={t} />
      <Corazones t={t} />
      <Titulo t={t} />
      <Nota t={t} />
      <Franja t={t} />
      <Cierre t={t} />
      <Destello f={f} />
    </AbsoluteFill>
  );
};
