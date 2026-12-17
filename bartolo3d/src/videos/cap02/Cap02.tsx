// Bartonovela, capítulo 2 "Un nombre para el intruso" (3D). Lienzo three.js + capas HTML: subtítulos por frase con el
// nombre de cada personaje, "Anteriormente", título, contador de días, notas de la radio, imagen congelada en sepia,
// votación A/B/C con fecha de cierre, franja de contacto y firma. Audio mezclado aparte: public/cap02_audio.mp3.
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Img, continueRender, delayRender, getInputProps, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree, useFrame } from "@react-three/fiber";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, EffectComposer, RenderPass, EffectPass } from "postprocessing";
import { World, loadTextures, TOTAL, FPS, SHOTS, LINES, SUBS, shotAt, CONGELA } from "./world";
import TL from "./timeline.json";
import { InkPass, noInkFallback } from "../prueba/ink";
import { LensBlur } from "../prueba/lensblur";
import { GradeEffect, GRADES, GRADE_STRENGTH, gradeFor } from "../prueba/grade";

export const CAP02_FRAMES = TOTAL;
/** fecha de cierre de la votación; se puede cambiar al renderizar con --props='{"cierre":"..."}' */
const CIERRE_POR_DEFECTO = "domingo 20 de diciembre";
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
const WHO: Record<string, [string, string]> = { N: ["", CREAM], T: ["TEBAN", "#8FD8FF"], J: ["JOACO", "#FFB86B"], R: ["DOÑA ROSA", PINK], C: ["TICO", "#A8E86C"], B: ["BARTOLO", GOLD], P: ["PANCHA", "#E8C07A"], Z: ["LA JUEZA (TV)", "#FF9A9A"] };
const Subs: React.FC<{ t: number }> = ({ t }) => {
  const id = shotAt(t).id; if (id === "titulo" || id === "firma" || id === "voto") return null;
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
        <div style={{ fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 48, letterSpacing: 10, color: PINK, marginTop: 70, opacity: seg(u, 1.1, 1.5), textShadow: outline(4) }}>CAPÍTULO 2</div>
        <div style={{ fontSize: 88, color: "#fff", lineHeight: 1.05, opacity: seg(u, 1.3, 1.7), textShadow: outline(6, WINE) }}>Un nombre<br />para el intruso</div>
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
const Dias: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("rapida"); if (t < s.a || t >= s.b) return null;
  const n = Math.min(7, 1 + Math.floor(seg(t, s.a + 0.3, s.b - 2.4) * 6.99));
  return (
    <AbsoluteFill style={{ top: 1360, height: 300, alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 300, background: "#F4F0E8", border: `8px solid ${NAVY}`, borderRadius: 24, textAlign: "center", overflow: "hidden", transform: "rotate(-4deg)" }}>
        <div style={{ background: TERRA, color: "#fff", fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 40, padding: 8 }}>DÍA</div>
        <div key={n} style={{ fontFamily: FONT, fontSize: 150, color: NAVY, lineHeight: 1.1 }}>{n}</div>
      </div>
    </AbsoluteFill>
  );
};
const Notas: React.FC<{ t: number }> = ({ t }) => {
  const s = shot("nombre"); if (t < s.a || t >= s.b) return null;
  return (
    <AbsoluteFill>
      {Array.from({ length: 6 }, (_, i) => { const p = ((t - s.a) * 0.35 + i / 6) % 1; return <div key={i} style={{ position: "absolute", left: 160 + i * 140 + Math.sin(t * 2 + i) * 30, top: 1250 - p * 700, fontSize: 90, color: [GOLD, PINK, "#8FD8FF"][i % 3], opacity: Math.sin(p * Math.PI), textShadow: outline(4) }}>{i % 2 ? "♪" : "♫"}</div>; })}
    </AbsoluteFill>
  );
};
const OPC = [
  { l: "A", c: "#2F8F8D", img: "voto_a", txt: "Bartolo se esconde en una maleta" },
  { l: "B", c: TERRA, img: "voto_b", txt: "Bartolo corre detrás del bus" },
  { l: "C", c: "#A8326E", img: "voto_c", txt: "Doña Rosa se le planta al conductor" },
];
const Voto: React.FC<{ t: number; cierre: string }> = ({ t, cierre }) => {
  const s = shot("voto"); if (t < s.a || t >= s.b) return null;
  const sub = (p: string) => SUBS.find((x) => x.a >= s.a && x.text.startsWith(p));
  const tit = seg(t, s.a, s.a + 0.5), fin = sub("¡Tú");
  return (
    <AbsoluteFill style={{ background: `rgba(16,10,20,${0.55 * tit})`, alignItems: "center", paddingTop: 150 }}>
      <div style={{ fontFamily: FONT, fontSize: 92, color: GOLD, textShadow: outline(7, WINE), transform: `scale(${back(tit)})`, textAlign: "center", lineHeight: 1 }}>¿Qué debería pasar?</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 26, marginTop: 40, width: 960 }}>
        {OPC.map((o) => { const a = sub(o.l + ","); const p = a ? seg(t, a.a - 0.1, a.a + 0.35) : 0; const hi = a && t >= a.a && t < a.a + a.d;
          return (
            <div key={o.l} style={{ display: "flex", alignItems: "center", gap: 24, background: o.c, border: `7px solid ${hi ? GOLD : NAVY}`, borderRadius: 34, padding: "14px 24px", opacity: p, transform: `translateX(${(1 - back(p)) * 200}px) scale(${hi ? 1.04 : 1})`, boxShadow: "0 10px 0 rgba(0,0,0,.35)" }}>
              <div style={{ fontFamily: "Inter, Arial", fontWeight: 900, fontSize: 130, color: "#fff", width: 120, textAlign: "center", textShadow: outline(6) }}>{o.l}</div>
              <Img src={staticFile(`sprites_cap02/${o.img}.png`)} style={{ height: 210, width: 300, objectFit: "contain", background: "rgba(255,255,255,.85)", borderRadius: 22 }} />
              <div style={{ fontFamily: FONT, fontSize: 52, color: "#fff", lineHeight: 1.1, textShadow: outline(4) }}>{o.txt}</div>
            </div>
          ); })}
      </div>
      <div style={{ marginTop: 44, textAlign: "center", opacity: fin ? seg(t, fin.a - 0.2, fin.a + 0.3) : 0, transform: `scale(${back(fin ? seg(t, fin.a - 0.2, fin.a + 0.4) : 0)})` }}>
        <div style={{ fontFamily: FONT, fontSize: 84, color: "#fff", textShadow: outline(6, WINE) }}>Comenta A, B o C</div>
        <div style={{ fontFamily: "Inter, Arial", fontWeight: 800, fontSize: 40, color: CREAM, marginTop: 10, textShadow: outline(3) }}>Votación abierta hasta el {cierre}</div>
        <div style={{ fontFamily: FONT, fontSize: 44, color: PINK, marginTop: 8, textShadow: outline(3) }}>¡El capítulo 3 se hace con la ganadora!</div>
      </div>
    </AbsoluteFill>
  );
};
const Destellos: React.FC<{ t: number; f: number }> = ({ t, f }) => {
  let o = 0; const pulse = (e: number, k = 0.85, d0 = 0.3) => { const d = t - e; if (d >= 0 && d < d0) o = Math.max(o, k * (1 - d / d0)); };
  pulse(0.05); pulse(shot("anterior").a + 0.1);
  const rb = LINES.find((l) => l.k === "r_beg"); if (rb) for (const z of [0, 0.55, 1.1]) pulse(rb.a + 1.6 + z, 0.55, 0.2);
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

export const Cap02Short: React.FC = () => {
  const f = useCurrentFrame(), t = f / FPS;
  const cierre = (getInputProps() as { cierre?: string }).cierre ?? CIERRE_POR_DEFECTO;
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
  const congelado = (id === "tiempo" || id === "voto") && t >= CONGELA();
  const filtro = id === "rebobina" ? "grayscale(1) contrast(1.15)" : id === "anterior" ? "sepia(.7) contrast(1.05)" : congelado ? "sepia(.75) contrast(1.08)" : "none";
  return (
    <AbsoluteFill style={{ background: "#101826" }}>
      <Audio src={staticFile("cap02_audio.mp3")} />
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
      <Dias t={t} />
      <Notas t={t} />
      <Subs t={t} />
      <Voto t={t} cierre={cierre} />
      <Franja t={t} />
      <Firma t={t} />
      <Destellos t={t} f={f} />
    </AbsoluteFill>
  );
};
