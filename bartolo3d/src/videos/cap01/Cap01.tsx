// Bartonovela, capítulo 1 "Bajo la ceiba" (versión 2, 3D). Lienzo three.js + capas HTML: subtítulos con el nombre
// de cada personaje, título, tarjeta del capítulo, rebobinado en blanco y negro, sepia final con "Continuará...",
// destellos de los zooms de novela, franja de contacto y firma. Audio mezclado aparte: public/cap01_audio.mp3.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { World, loadTextures, TOTAL, FPS, SHOTS, LINES, shotAt } from "./world";
import TL from "./timeline.json";
import { InkPass, noInkFallback } from "../prueba/ink";
import { LensBlur } from "../prueba/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../prueba/grade";

export const CAP01_FRAMES = TOTAL;
const FONT = "ComicNeueBartolo";
const NAVY = "#182939", CREAM = "#F4DBB9", TERRA = "#C2624F", GOLD = "#FFD25A", WINE = "#7A1E2E", PINK = "#F7A1C4";
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const back = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.7 * Math.pow(p - 1, 3) + 1.7 * Math.pow(p - 1, 2));
const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 0.92, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass; const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};
const fwd = new THREE.Vector3();
const shot = (id: string) => SHOTS.find((s) => s.id === id)!;

const Inner: React.FC<{ tex: Record<string, THREE.Texture> }> = ({ tex }) => {
  const f = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();
  const world = useMemo(() => new World(tex), [tex]);
  const p = getInputProps() as { msaa?: number; nopost?: boolean };
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera), lens: new LensBlur({ maxCoC: 18, nearScale: 1.2 }), bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade: new GradeEffect(GRADES.day, GRADE_STRENGTH.day),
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
  gradeFor(fx.grade, "day");
  return <primitive object={world.root} dispose={null} />;
};

// ---------------- capas HTML ----------------
const outline = (w: number, c = NAVY) => [[-w, 0], [w, 0], [0, -w], [0, w], [-w, -w], [w, w], [-w, w], [w, -w]].map(([x, y]) => `${x}px ${y}px 0 ${c}`).join(",");
const WHO: Record<string, [string, string]> = { N: ["", CREAM], T: ["TEBAN", "#8FD8FF"], J: ["JOACO", "#FFB86B"], R: ["DOÑA ROSA", PINK], C: ["TICO", "#A8E86C"] };
const Subs: React.FC<{ t: number }> = ({ t }) => {
  const l = LINES.find((x) => t >= x.a - 0.05 && t < x.a + x.d + 0.25); if (!l) return null;
  if (shotAt(t).id === "titulo" || shotAt(t).id === "firma") return null;
  const op = Math.min(seg(t, l.a - 0.05, l.a + 0.2), 1 - seg(t, l.a + l.d, l.a + l.d + 0.25));
  const [nm, col] = WHO[l.who];
  return (
    <AbsoluteFill style={{ top: 120, height: 330, alignItems: "center", justifyContent: "flex-start", opacity: op, padding: "0 50px" }}>
      {nm ? <div style={{ fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 40, letterSpacing: 4, color: col, textShadow: outline(4) }}>{nm}</div> : null}
      <div style={{ fontFamily: FONT, fontSize: 54, lineHeight: 1.18, color: l.who === "N" ? CREAM : "#fff", fontStyle: l.who === "N" ? "italic" : "normal", textAlign: "center", textShadow: outline(4) }}>{l.text}</div>
    </AbsoluteFill>
  );
};
const Titulo: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("titulo"); if (t < s.a || t >= s.b) return null; const u = t - s.a;
  const op = 1 - seg(t, s.b - 0.3, s.b);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", opacity: op, background: "rgba(20,10,16,.35)" }}>
      <div style={{ transform: `scale(${back(seg(u, 0.1, 0.6))})`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontSize: 170, color: GOLD, letterSpacing: 6, lineHeight: 1, textShadow: outline(9, WINE) }}>BARTO<br />NOVELA</div>
        <div style={{ fontSize: 60, color: CREAM, marginTop: 24, opacity: seg(u, 0.6, 1.0), textShadow: outline(5) }}>De Sevilla a Bello</div>
        <div style={{ fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 48, letterSpacing: 10, color: PINK, marginTop: 70, opacity: seg(u, 1.4, 1.8), textShadow: outline(4) }}>CAPÍTULO 1</div>
        <div style={{ fontSize: 96, color: "#fff", opacity: seg(u, 1.6, 2.0), textShadow: outline(6, WINE) }}>Bajo la ceiba</div>
      </div>
    </AbsoluteFill>
  );
};
const Rebobina: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("rebobina"); if (t < s.a || t >= s.b) return null;
  return (
    <AbsoluteFill>
      {Array.from({ length: 7 }, (_, i) => { const y = ((t * 900 + i * 300) % 2000) - 40; return <div key={i} style={{ position: "absolute", left: 0, right: 0, top: y, height: 6 + (i % 3) * 4, background: "rgba(255,255,255,.35)" }} />; })}
      <div style={{ position: "absolute", left: 70, top: 470, fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 64, color: "#fff", textShadow: outline(4) }}>◀◀</div>
    </AbsoluteFill>
  );
};
const Continuara: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("final"); if (t < s.b - 3.2 || t >= s.b) return null;
  const p = seg(t, s.b - 3.2, s.b - 2.7);
  return (
    <AbsoluteFill style={{ top: 1180, height: 300, alignItems: "center", justifyContent: "center" }}>
      <div style={{ transform: `scale(${back(p)}) rotate(-3deg)`, textAlign: "center", fontFamily: FONT }}>
        <div style={{ fontSize: 110, color: GOLD, textShadow: outline(8, WINE) }}>Continuará...</div>
        <div style={{ fontSize: 66, color: "#fff", textShadow: outline(5) }}>el jueves</div>
      </div>
    </AbsoluteFill>
  );
};
const Destellos: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  let o = 0;
  for (const e of TL.events.truenos as number[]) { const d = t - e; if (d >= 0 && d < 0.35) o = Math.max(o, d < 0.06 ? 0.85 : 0.85 * (1 - (d - 0.06) / 0.29)); }
  const r2 = (TL.lines as { k: string; shot: string; a: number }[]).find((l) => l.k === "r2" && l.shot === "puerta");
  if (r2) for (const z of [0, 0.55, 1.1]) { const d = t - (r2.a + z); if (d >= 0 && d < 0.2) o = Math.max(o, 0.6 * (1 - d / 0.2)); }
  for (const s of SHOTS.slice(1)) { const c = Math.round(s.a * FPS); if (f >= c && f < c + 3) o = Math.max(o, [0.5, 0.3, 0.12][f - c]); }
  const fin = TOTAL - f; const negro = fin < 18 ? 1 - fin / 18 : 0;
  return <>{o > 0 ? <AbsoluteFill style={{ background: "#fff", opacity: o }} /> : null}{negro > 0 ? <AbsoluteFill style={{ background: "#000", opacity: negro }} /> : null}</>;
};
const Franja: React.FC<{ t: number }> = ({ t }) => (t >= shot("firma").a ? null : (
  <AbsoluteFill style={{ height: 96, background: "rgba(10,18,26,.6)", alignItems: "center", justifyContent: "center" }}>
    <div style={{ fontFamily: FONT, fontSize: 36, color: CREAM, letterSpacing: 1 }}>patitas.win · WhatsApp 314 585 6688</div>
  </AbsoluteFill>
));
const Firma: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("firma"); if (t < s.a) return null; const u = t - s.a;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 45%, rgba(47,143,141,.75), #2A1A22 62%)`, alignItems: "center", justifyContent: "center", fontFamily: FONT, opacity: seg(u, 0, 0.3) }}>
      <Img src={staticFile("sprites/bartolo_feliz.png")} style={{ width: 460, transform: `translateY(${-Math.abs(Math.sin(t * 5)) * 10}px)` }} />
      <div style={{ fontSize: 64, color: CREAM, marginTop: 20 }}>Bartolo Pet Shop Delivery</div>
      <div style={{ fontSize: 50, color: PINK }}>presenta</div>
      <div style={{ fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 52, color: "#fff", marginTop: 30, opacity: seg(u, 0.3, 0.6) }}>patitas.win</div>
    </AbsoluteFill>
  );
};

export const Cap01Short: React.FC = () => {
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
  const id = shotAt(t).id;
  const filtro = id === "rebobina" ? "grayscale(1) contrast(1.15)" : id === "final" ? "sepia(.85) contrast(1.05)" : "none";
  return (
    <AbsoluteFill style={{ background: "#101826" }}>
      <Audio src={staticFile("cap01_audio.mp3")} />
      {t < shot("firma").a + 0.4 ? (
        <AbsoluteFill style={{ filter: filtro }}>
          <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 44, near: 0.1, far: 1500 }}>
            <Inner tex={tex} />
          </ThreeCanvas>
        </AbsoluteFill>
      ) : null}
      <Rebobina t={t} />
      <Titulo t={t} />
      <Subs t={t} />
      <Continuara t={t} />
      <Franja t={t} />
      <Firma t={t} />
      <Destellos t={t} f={f} />
    </AbsoluteFill>
  );
};
