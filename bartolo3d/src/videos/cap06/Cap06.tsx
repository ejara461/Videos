// Bartonovela, capítulo 6 "La idea" (3D). Lienzo three.js + capas HTML: subtítulos con el nombre de cada personaje,
// "Anteriormente", título, libreta de pedidos, destellos cuando Bartolo estrena gorra y maletín, imagen congelada,
// "Continuará... EL MARTES", tarjeta de marca con la promoción y firma. Audio aparte: public/cap06_audio.mp3.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, getInputProps, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { World, loadTextures, TOTAL, FPS, SHOTS, LINES, SUBS, shotAt, CONGELA } from "./world";
import TL from "./timeline.json";
import { InkPass, noInkFallback } from "../prueba/ink";
import { LensBlur } from "../prueba/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../prueba/grade";

export const CAP06_FRAMES = TOTAL;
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
const WHO: Record<string, [string, string]> = { N: ["", CREAM], T: ["TEBAN", "#8FD8FF"], J: ["JOACO", "#FFB86B"], R: ["DOÑA ROSA", PINK], C: ["CANELA", "#FFB0C8"], M: ["MAX", "#FF9A7A"], L: ["LILA", "#C8D6E0"], D: ["DOÑA MARTA", "#7FE0C8"], E: ["DOÑA LUZ", "#FFB0C8"], B: ["BARTOLO", GOLD], P: ["PANCHA", "#E8C07A"], K: ["EL CONDUCTOR", "#FF9A9A"], G: ["DOÑA GLORIA", "#C9A8FF"] };
const Subs: React.FC<{ t: number }> = ({ t }) => {
  const id = shotAt(t).id; if (id === "titulo" || id === "firma" || id === "marca") return null;
  const l = SUBS.find((x) => t >= x.a - 0.05 && t < x.a + x.d + 0.2); if (!l) return null;
  const op = Math.min(seg(t, l.a - 0.05, l.a + 0.15), 1 - seg(t, l.a + l.d, l.a + l.d + 0.2));
  const [nm, col] = WHO[l.who];
  return (
    <AbsoluteFill style={{ top: 120, height: 330, alignItems: "center", justifyContent: "flex-start", opacity: op, padding: "0 50px" }}>
      {nm ? <div style={{ fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 40, letterSpacing: 4, color: col, textShadow: outline(4) }}>{nm}</div> : null}
      <div style={{ fontFamily: FONT, fontSize: 56, lineHeight: 1.18, color: l.who === "N" ? CREAM : "#fff", fontStyle: l.who === "N" ? "italic" : "normal", textAlign: "center", textShadow: outline(4) }}>{l.text}</div>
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
        <div style={{ fontSize: 60, color: CREAM, marginTop: 24, opacity: seg(u, 0.5, 0.9), textShadow: outline(5) }}>De Sevilla a Bello</div>
        <div style={{ fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 48, letterSpacing: 10, color: PINK, marginTop: 70, opacity: seg(u, 1.1, 1.5), textShadow: outline(4) }}>CAPÍTULO 6</div>
        <div style={{ fontSize: 88, color: "#fff", lineHeight: 1.05, opacity: seg(u, 1.3, 1.7), textShadow: outline(6, WINE) }}>La idea</div>
      </div>
    </AbsoluteFill>
  );
};
const Anterior: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("anterior"); if (t < s.a || t >= s.b) return null;
  return (
    <AbsoluteFill style={{ top: 1500, height: 200, alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: FONT, fontSize: 64, color: GOLD, background: "rgba(40,10,20,.65)", padding: "10px 36px", borderRadius: 18, transform: `scale(${back(seg(t, s.a, s.a + 0.4))})`, textShadow: outline(4, WINE) }}>Anteriormente en Bartonovela...</div>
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
const Libreta: React.FC<{ t: number }> = ({ t }) => {
  const sh = SHOTS.find((x) => t >= x.a && t < x.b); if (!sh || (sh.id !== "idea" && sh.id !== "entregas")) return null;
  const j2 = LINES.find((l) => l.k === "j2")!, m1 = LINES.find((l) => l.k === "m1")!, l2 = LINES.find((l) => l.k === "l2")!;
  const a = sh.id === "idea" ? j2.a + 0.4 : sh.a; if (t < a) return null;
  const p = seg(t, a, a + 0.4);
  const items: [string, number, boolean][] = [["Comida para Max", sh.id === "idea" ? j2.a + 1.4 : 0, t > m1.a + 0.3], ["Arena para Lila", sh.id === "idea" ? j2.a + 2.6 : 0, t > l2.a + 0.3], ["Pedido de Canela", sh.id === "idea" ? j2.a + 3.8 : 0, false]];
  return (
    <AbsoluteFill style={{ alignItems: "flex-end", top: 1250, paddingRight: 50 }}>
      <div style={{ width: 520, background: "#F7F3EA", border: `7px solid ${NAVY}`, borderLeft: "26px solid #C2243A", borderRadius: 18, padding: "18px 26px", transform: `scale(${back(p)}) rotate(3deg)`, opacity: p, boxShadow: "0 10px 0 rgba(0,0,0,.3)" }}>
        <div style={{ fontFamily: FONT, fontSize: 50, color: "#C2243A", marginBottom: 6 }}>PEDIDOS · 31 DIC</div>
        {items.map(([txt, at, ok], i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, fontSize: 42, color: NAVY, opacity: seg(t, at, at + 0.3), lineHeight: 1.35 }}><span style={{ display: "inline-block", width: 44, color: ok ? "#3FA65A" : "#9AA", fontFamily: "Inter, Arial", fontWeight: 900 }}>{ok ? "✓" : "☐"}</span>{txt}</div>)}
      </div>
    </AbsoluteFill>
  );
};
const Estrellas: React.FC<{ t: number }> = ({ t }) => {
  const l = LINES.find((x) => x.k === "t3")!; const a = l.a + l.d + 0.25; if (t < a || t > a + 1.6) return null;
  const q = (t - a) / 1.6;
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: "#fff", opacity: Math.max(0, 0.6 - q * 3) }} />
      {Array.from({ length: 12 }, (_, i) => { const ang = (i / 12) * Math.PI * 2, r = 120 + q * 420; return <div key={i} style={{ position: "absolute", left: 520 + Math.cos(ang) * r, top: 1100 + Math.sin(ang) * r * 0.8, fontSize: 60 + (i % 3) * 24, color: ["#FFD25A", "#FFFFFF", "#F7A1C4"][i % 3], opacity: 1 - q, textShadow: outline(4) }}>★</div>; })}
    </AbsoluteFill>
  );
};
const Marca: React.FC<{ t: number }> = ({ t }) => {
  const s = SHOTS.find((x) => x.id === "marca")!; if (t < s.a || t >= s.b) return null; const u = t - s.a;
  const row = (d: number) => ({ opacity: seg(u, d, d + 0.35), transform: `scale(${back(seg(u, d, d + 0.45))})` });
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 170 }}>
      <div style={{ ...row(0.3), fontFamily: FONT, fontSize: 70, color: GOLD, textShadow: outline(6, WINE), textAlign: "center", lineHeight: 1.05 }}>Así nació<br />Bartolo Pet Shop Delivery</div>
      <div style={{ ...row(4.4), marginTop: 26, fontFamily: FONT, fontSize: 52, color: "#fff", textShadow: outline(5), textAlign: "center" }}>Comida y arena a domicilio en Bello</div>
      <div style={{ position: "absolute", top: 1240, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
        <div style={{ ...row(7.6), background: "#FFD25A", border: `7px solid ${NAVY}`, borderRadius: 30, padding: "14px 36px", textAlign: "center", fontFamily: FONT, color: NAVY }}><div style={{ fontSize: 42 }}>Primera compra:</div><div style={{ fontSize: 50, color: "#C2243A" }}>domicilio gratis + 5% de descuento</div></div>
        <div style={{ ...row(9.8), background: "#fff", border: `7px solid ${NAVY}`, borderRadius: 30, padding: "10px 40px", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 70, color: "#B5503F" }}>WhatsApp 314 585 6688</div>
        <div style={{ ...row(10.4), fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 60, color: CREAM, textShadow: outline(4) }}>patitas.win</div>
        <div style={{ ...row(11.5), fontFamily: FONT, fontSize: 72, color: GOLD, textShadow: outline(6, WINE) }}>¡Feliz 2027!</div>
      </div>
    </AbsoluteFill>
  );
};
const Continua: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("continua"); if (t < s.a || t >= s.b) return null;
  const l = SUBS.find((x) => x.a >= s.a && x.text.startsWith("¿Quién se llevó")); const p = l ? seg(t, l.a, l.a + 0.5) : 0;
  return p > 0 ? (
    <AbsoluteFill style={{ top: 1380, height: 300, alignItems: "center", justifyContent: "center" }}>
      <div style={{ fontFamily: FONT, fontSize: 96, color: GOLD, textShadow: outline(7, WINE), transform: `scale(${back(p)}) rotate(-3deg)` }}>Continuará...</div>
      <div style={{ fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 52, letterSpacing: 6, color: "#fff", textShadow: outline(4), opacity: seg(t, l!.a + 0.4, l!.a + 0.8) }}>EL MARTES</div>
    </AbsoluteFill>
  ) : null;
};
const Destellos: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  let o = 0; const pulse = (e: number, k = 0.85, d0 = 0.3) => { const d = t - e; if (d >= 0 && d < d0) o = Math.max(o, k * (1 - d / d0)); };
  pulse(0.05); pulse(shot("anterior").a + 0.1);
  for (const z of [0, 0.6]) pulse(CONGELA() + z, 0.45, 0.2);
  pulse(CONGELA(), 0.9, 0.35);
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

export const Cap06Short: React.FC = () => {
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
  const congelado = id === "continua" || (id === "final" && t >= CONGELA());
  const filtro = id === "rebobina" ? "grayscale(1) contrast(1.15)" : id === "anterior" ? "sepia(.7) contrast(1.05)" : congelado ? "sepia(.75) contrast(1.08)" : "none";
  return (
    <AbsoluteFill style={{ background: "#101826" }}>
      <Audio src={staticFile("cap06_audio.mp3")} />
      {t < shot("firma").a + 0.4 ? (
        <AbsoluteFill style={{ filter: filtro }}>
          <ThreeCanvas width={1080} height={1920} shadows="percentage" gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }} camera={{ fov: 44, near: 0.05, far: 1500 }}>
            <Inner tex={tex} />
          </ThreeCanvas>
        </AbsoluteFill>
      ) : null}
      <Rebobina t={t} />
      <Anterior t={t} />
      <Titulo t={t} />
      <Subs t={t} />
      <Libreta t={t} />
      <Estrellas t={t} />
      <Marca t={t} />
      <Continua t={t} />
      <Franja t={t} />
      <Firma t={t} />
      <Destellos t={t} f={f} />
    </AbsoluteFill>
  );
};
