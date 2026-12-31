// Bartonovela, capítulo 6 "La idea", en 3D. 31 de diciembre en el conjunto: los vecinos no alcanzan a comprar la
// comida y la arena de sus mascotas; Joaco y Teban tienen la idea de llevarla a domicilio y Bartolo estrena su gorra
// y su maletín (el Bartolo del logo). Entregan a Max y a Lila... y el pedido de Canela desaparece.
// Personajes: tarjetas 2D (public/sprites_cap06) dentro del mundo 3D.
import * as THREE from "three";
import { staticFile } from "remotion";
import { TONE, CHAR, twoTone, untone } from "../prueba/shade";
import { LIGHTS, LOOK } from "../prueba/lights";
import { NOINK } from "../prueba/ink";
import { ctex, rep, rng, cobbleHD } from "../prueba/paint";
import { cardShade } from "../prueba/cardshade";
import SPR from "../../sprites_cap06.json";
import TL from "./timeline.json";

export const FPS = 30;
export const DUR = TL.DUR;
export const TOTAL = Math.round(DUR * FPS);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));

export type Shot = { id: string; a: number; b: number };
export const SHOTS: Shot[] = TL.shots as Shot[];
export const LINES = TL.lines as { k: string; who: string; a: number; d: number; text: string; shot: string }[];
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];
export const talking = (who: string, t: number) => LINES.some((l) => l.who === who && t >= l.a && t < l.a + l.d);
const shot = (id: string) => SHOTS.find((s) => s.id === id)!;
const lineOf = (k: string, shot?: string) => LINES.find((l) => l.k === k && (!shot || l.shot === shot));
export const SUBS = TL.subs as { who: string; a: number; d: number; text: string }[];
/** imagen congelada: al final del "¿Y ese perro?..." de la toma "final" */
export const CONGELA = () => { const l = LINES.find((x) => x.k === "t4" && x.shot === "final")!; return l.a + l.d + 0.1; };
export const NOCHE = new Set<string>([]);
export const BUS_SHOTS = new Set<string>([]);

// sets separados en el espacio
const HOUSE = V(220, 0, 0), PANO = V(-600, 0, -200), BI = V(600, 0, 0), CI = V(0, 0, -300), CO = V(800, 0, 0), ZV = V(1000, 0, 0);
const CEIBA = V(0, 0, 0), IGLESIA = V(0, 0, -22), TIENDA = V(19, 0, 0);

// ---------------- texturas pintadas ----------------
const tejaTex = () => ctex("teja", 512, 512, (g, r) => { g.fillStyle = "#9C4A36"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) { for (let x = (y / 32) % 2 ? -24 : 0; x < 512; x += 48) { g.fillStyle = r() < 0.5 ? "#A85440" : "#8E4030"; g.beginPath(); g.ellipse(x + 24, y + 22, 22, 14, 0, 0, Math.PI); g.fill(); } g.fillStyle = "rgba(40,20,15,.35)"; g.fillRect(0, y + 28, 512, 4); } });
const paredTex = (key: string, wall: string, door = true) => ctex("pared" + key, 512, 512, (g, r) => {
  g.fillStyle = wall; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${0.02 + r() * 0.03})`; g.fillRect(r() * 512, r() * 512, 2 + r() * 6, 2 + r() * 6); }
  g.fillStyle = "#B53A2E"; g.fillRect(0, 440, 512, 72);                 // zócalo rojo
  if (door) { g.fillStyle = "#B53A2E"; g.fillRect(70, 180, 120, 262); g.fillStyle = "#8E2A20"; g.fillRect(80, 190, 46, 120); g.fillRect(134, 190, 46, 120); g.fillRect(80, 320, 46, 110); g.fillRect(134, 320, 46, 110); }
  g.fillStyle = "#B53A2E"; g.fillRect(300, 200, 130, 130); g.fillStyle = "#3B3040"; g.fillRect(312, 212, 106, 106); g.fillStyle = "#B53A2E"; g.fillRect(360, 212, 10, 106); g.fillRect(312, 260, 106, 10);
});
const piedraTex = () => ctex("piedraIglesia", 512, 512, (g, r) => { g.fillStyle = "#6E6256"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 380; i++) { g.fillStyle = ["#5A4E44", "#7E7266", "#8A7E70", "#4E443C"][Math.floor(r() * 4)]; g.beginPath(); g.ellipse(r() * 512, r() * 512, 8 + r() * 14, 6 + r() * 10, r() * 3, 0, 7); g.fill(); } });
const vitralTex = () => ctex("vitral", 512, 512, (g) => { g.fillStyle = "#5A6470"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 64) for (let x = 0; x < 512; x += 64) { g.fillStyle = ((x + y) / 64) % 3 ? "#8E9AA8" : "#A9B6C2"; g.fillRect(x + 5, y + 5, 54, 54); } g.fillStyle = "#F4F0E8"; g.fillRect(244, 40, 24, 440); g.fillRect(150, 150, 212, 22); });
const relojTex = () => ctex("reloj", 256, 256, (g) => { g.fillStyle = "#F4F0E8"; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill(); g.strokeStyle = "#182939"; g.lineWidth = 10; g.stroke(); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillStyle = "#182939"; g.fillRect(128 + Math.cos(a) * 96 - 4, 128 + Math.sin(a) * 96 - 4, 8, 8); } g.lineWidth = 9; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 50); g.moveTo(128, 128); g.lineTo(180, 140); g.stroke(); });
const puertaIglesiaTex = () => ctex("puertaIglesia", 256, 512, (g) => { g.fillStyle = "#B53A2E"; g.fillRect(0, 0, 256, 512); g.strokeStyle = "#F4F0E8"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 60); g.lineTo(128, 460); g.moveTo(40, 200); g.lineTo(216, 320); g.moveTo(216, 200); g.lineTo(40, 320); g.moveTo(60, 120); g.lineTo(196, 400); g.moveTo(196, 120); g.lineTo(60, 400); g.stroke(); });
const letreroTex = () => ctex("letreroTienda", 512, 128, (g) => { g.fillStyle = "#E3C23A"; g.fillRect(0, 0, 512, 128); g.strokeStyle = "#182939"; g.lineWidth = 8; g.strokeRect(4, 4, 504, 120); g.fillStyle = "#182939"; g.font = "bold 72px sans-serif"; g.textAlign = "center"; g.fillText("TIENDA", 256, 92); });
const anaquelTex = () => ctex("anaquel", 512, 512, (g, r) => { g.fillStyle = "#C9A982"; g.fillRect(0, 0, 512, 512); for (let y = 60; y < 512; y += 130) { g.fillStyle = "#8A5A3B"; g.fillRect(0, y + 70, 512, 14); for (let x = 20; x < 500; x += 44) { g.fillStyle = ["#F25C54", "#4FA3E0", "#7BD36A", "#FFD25A", "#F4F0E8"][Math.floor(r() * 5)]; const h = 30 + r() * 40; g.fillRect(x, y + 70 - h, 34, h); } } });
const pastoTex = () => ctex("pastoSevilla", 512, 512, (g, r) => { g.fillStyle = "#6FA35A"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.fillStyle = ["#62964F", "#7DB066", "#5A8C48"][Math.floor(r() * 3)]; g.fillRect(r() * 512, r() * 512, 3, 8); } });
const radioTex = () => ctex("radio", 256, 160, (g) => { g.fillStyle = "#8A5A3B"; g.fillRect(0, 0, 256, 160); g.fillStyle = "#E9D8B0"; g.fillRect(20, 20, 140, 120); for (let i = 0; i < 6; i++) { g.fillStyle = "#8A5A3B"; g.fillRect(24, 30 + i * 18, 132, 6); } g.fillStyle = "#F4F0E8"; g.beginPath(); g.arc(205, 55, 22, 0, 7); g.fill(); g.beginPath(); g.arc(205, 115, 22, 0, 7); g.fill(); });

type Card = { mesh: THREE.Mesh; blob: THREE.Mesh | null; tex: Record<string, THREE.Texture>; w: number; h: number };

export class World {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight("#fff3e0", 2.8);
  private hemi = new THREE.HemisphereLight("#dcecff", "#b49a78", 0.55);
  private warm = new THREE.PointLight("#ffbf70", 0, 9, 1.6);
  private fog = new THREE.Fog("#b8d0ec", 30, 260);
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh;
  private T: Record<string, THREE.Texture>;
  private cards: Record<string, Card> = {};
  private rain: THREE.InstancedMesh;
  private bulbs: THREE.InstancedMesh; private bulbCols: THREE.Color[] = [];
  private canopy = new THREE.Group();
  private doorLeaf!: THREE.Mesh;
  private sano = new THREE.Group();
  private flowers: THREE.Mesh[] = [];

  constructor(tex: Record<string, THREE.Texture>) {
    this.T = tex; const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 c0, c1, c2; varying vec3 vP; void main(){ float e = clamp(normalize(vP).y, 0.0, 1.0); vec3 c = mix(c0, c1, smoothstep(0.0, 0.12, e)); c = mix(c, c2, smoothstep(0.12, 0.6, e)); gl_FragColor = vec4(c, 1.0); }",
      side: THREE.BackSide, depthWrite: false, fog: false,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096); R.add(this.sun, this.sun.target, this.hemi, this.warm);
    this.buildCasa(); this.buildBusIn(); this.buildMaleta(); this.buildConj(); this.buildZona();
    const mk = (key: string, names: string[], blob = true) => (this.cards[key] = this.card(names, blob));
    mk("adulto", ["adulto", "adulto_habla", "adulto_enamorado", "adulto_logo", "adulto_logo_habla"]);
    mk("bmaleta", ["adulto"], false); mk("rosa", ["rosa_celular"]); mk("conductor", ["conductor"]); mk("gloria", ["gloria"]);
    mk("jjoaco", ["joven_joaco", "joven_joaco_habla", "joven_joaco_libreta", "joven_joaco_libreta_habla"]);
    mk("jteban", ["joven_teban", "joven_teban_habla", "joven_teban_bolsas", "joven_teban_sorpresa"]);
    mk("marta", ["vecina_marta", "vecina_marta_habla"]); mk("luz", ["vecina_luz", "vecina_luz_habla"]);
    mk("max", ["max", "max_flip"]); mk("lila", ["lila", "lila_asco"]); mk("canela", ["canela_feliz"]); mk("michi", ["michi"]);
    mk("pcomida", ["prop_comida"]); mk("parena", ["prop_arena"]);
    for (const n of ["ex_campesino", "ex_senora_sombrilla", "ex_senora_canasta", "ex_senor", "ex_nina", "ex_nino"]) mk(n, [n]);
    // lluvia
    this.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.42, 0.012), new THREE.MeshBasicMaterial({ color: new THREE.Color("#cfe0ea"), transparent: true, opacity: 0.55, fog: false }), 900);
    this.rain.layers.set(NOINK); this.rain.frustumCulled = false; R.add(this.rain);
  }

  private card(names: string[], blob: boolean): Card {
    const s0 = (SPR as Record<string, { w: number; h: number; foot: number; cx: number }>)[names[0]];
    const geo = new THREE.PlaneGeometry(s0.w, s0.h); geo.translate(s0.w / 2 - s0.cx, s0.h / 2 - s0.foot, 0);
    const tex: Record<string, THREE.Texture> = {}; names.forEach((n) => (tex[n] = this.T[n]));
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: tex[names[0]], alphaTest: 0.5, side: THREE.DoubleSide }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex[names[0]], alphaTest: 0.5, side: THREE.DoubleSide });
    mesh.receiveShadow = true; mesh.castShadow = true; mesh.layers.set(NOINK); mesh.renderOrder = 1; mesh.visible = false; this.root.add(mesh);
    let b: THREE.Mesh | null = null;
    if (blob) {
      const bt = ctex("blob", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(0,0,0,.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
      b = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(s0.w, 1.2) * 1.0, Math.min(s0.w, 1.2) * 0.45), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, fog: false }));
      b.rotation.x = -Math.PI / 2; b.layers.set(NOINK); b.visible = false; this.root.add(b);
    }
    return { mesh, blob: b, tex, w: s0.w, h: s0.h };
  }
  private put(key: string, p: THREE.Vector3, cam: THREE.Camera, o: { face?: string; yaw?: number; tilt?: number; scale?: number; hop?: number; flip?: boolean } = {}) {
    const c = this.cards[key]; c.mesh.visible = true;
    if (o.face && c.tex[o.face]) { const m = c.mesh.material as THREE.MeshLambertMaterial; if (m.map !== c.tex[o.face]) { m.map = c.tex[o.face]; (c.mesh.customDepthMaterial as THREE.MeshDepthMaterial).map = c.tex[o.face]; } }
    c.mesh.position.set(p.x, p.y + (o.hop ?? 0), p.z);
    const yaw = o.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
    c.mesh.rotation.set(0, yaw, o.tilt ?? 0);
    const k = o.scale ?? 1; c.mesh.scale.set(o.flip ? -k : k, k, k);
    if (c.blob) { c.blob.visible = true; c.blob.position.set(p.x, p.y + 0.02, p.z); c.blob.scale.setScalar(k); }
  }

  // ---------------- escenarios ----------------
  private casa(x: number, z: number, w: number, d: number, h: number, wall: string, yaw: number, key: string, door = true) {
    const g = new THREE.Group(); const front = lam({ map: paredTex(key, wall, door) }), side = lam({ map: paredTex(key + "s", wall, false) });
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, lam({ color: "#8a7a6a" }), side, front, side]); body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
    const roofM = lam({ map: rep(tejaTex(), w / 2.5, 1.2) });
    const sh = new THREE.Shape(); sh.moveTo(-w / 2 - 0.5, 0); sh.lineTo(w / 2 + 0.5, 0); sh.lineTo(0, h * 0.32); sh.lineTo(-w / 2 - 0.5, 0);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: d + 1.2, bevelEnabled: false }), roofM); roof.position.set(0, h, -d / 2 - 0.6); roof.castShadow = true; g.add(roof);
    const alero = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.12, 1.2), roofM); alero.position.set(0, h - 0.05, d / 2 + 0.5); alero.rotation.x = 0.25; alero.castShadow = true; g.add(alero);
    g.position.set(x, 0, z); g.rotation.y = yaw; this.root.add(g); return g;
  }
  private buildPlaza() {
    const R = this.root;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), lam({ map: rep(cobbleHD(), 16, 16) })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; R.add(floor);
    // marco de casas de la plaza (como en la foto: blancas, una amarilla, puertas y zócalos rojos)
    const walls = ["#F4F0E8", "#F4F0E8", "#EED98A", "#F4F0E8", "#F1E6D0"];
    for (let i = 0; i < 5; i++) this.casa(-16 + i * 8.1, 14, 8, 7, 4.2 + (i % 2) * 0.6, walls[i], Math.PI, "s" + i);
    for (let i = 0; i < 4; i++) this.casa(-24, -10 + i * 7.6, 7.5, 7, 4.4, walls[(i + 2) % 5], Math.PI / 2, "w" + i);
    for (let i = 0; i < 2; i++) this.casa(26, 8 - i * 7.6, 7.5, 7, 4.6, walls[(i + 1) % 5], -Math.PI / 2, "e" + i);
    // la ceiba: tronco con raíces tablares, ramas abiertas y copa enorme
    const barkT = ctex("cortezaCeiba", 256, 512, (g, r) => { g.fillStyle = "#8C7B66"; g.fillRect(0, 0, 256, 512); for (let i = 0; i < 70; i++) { g.strokeStyle = ["#6E5E4C", "#9C8A72", "#7A6A56"][Math.floor(r() * 3)]; g.lineWidth = 2 + r() * 5; g.beginPath(); const x = r() * 256; g.moveTo(x, 0); g.bezierCurveTo(x + r() * 20 - 10, 170, x + r() * 20 - 10, 340, x + r() * 16 - 8, 512); g.stroke(); } });
    const bark = lam({ map: rep(barkT, 3, 2) }), barkD = lam({ color: "#7A6A56" });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 7.5, 16), bark); trunk.position.set(CEIBA.x, 3.75, CEIBA.z); trunk.castShadow = true; trunk.receiveShadow = true; R.add(trunk);
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; const fin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.22), bark); fin.position.set(CEIBA.x + Math.cos(a) * 1.5, 0.35, CEIBA.z + Math.sin(a) * 1.5); fin.rotation.y = -a; fin.rotation.z = 0.3; fin.castShadow = true; R.add(fin); }
    const rr = rng(12);
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2, len = 6 + rr() * 2; const br = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.5, len, 8), barkD); br.position.set(CEIBA.x + Math.cos(a) * len * 0.42, 7.2 + len * 0.18, CEIBA.z + Math.sin(a) * len * 0.42); br.lookAt(CEIBA.x + Math.cos(a) * len, 7.2 + len * 0.45, CEIBA.z + Math.sin(a) * len); br.rotateX(Math.PI / 2); br.castShadow = true; R.add(br); }
    const greens = ["#3F7E3A", "#4C8E44", "#5AA050", "#66AC5A"].map((c) => lam({ color: c }));
    for (let i = 0; i < 46; i++) { const a = rr() * Math.PI * 2, d = rr() * 8.5, s = 1.8 + rr() * 1.9; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), greens[i % 4]); m.scale.y = 0.55; m.position.set(Math.cos(a) * d, 9.2 + rr() * 2.4 - d * 0.12, Math.sin(a) * d); m.castShadow = true; m.receiveShadow = true; this.canopy.add(m); }
    this.canopy.position.copy(CEIBA); R.add(this.canopy);
    // bombillas de colores cruzando la plaza
    const BC = ["#FFD25A", "#F25C54", "#4FA3E0", "#7BD36A", "#F7A1C4"]; const N = 120;
    this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), N); this.bulbs.layers.set(NOINK);
    const m4 = new THREE.Matrix4(); const cable = lam({ color: "#2b3640" });
    for (let s = 0; s < 4; s++) {
      const p0 = s < 2 ? V(-22, 5.2, -6 + s * 10) : V(-14 + (s - 2) * 22, 5.4, -18), p1 = s < 2 ? V(24, 5.2, -2 + s * 10) : V(-6 + (s - 2) * 18, 5.4, 13);
      const pts: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const u = i / 30; const p = p0.clone().lerp(p1, u); p.y -= Math.sin(u * Math.PI) * 1.6; pts.push(p); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.02, 4), cable); R.add(tube);
      for (let i = 0; i < 30; i++) { const idx = s * 30 + i; const p = pts[i]; m4.makeTranslation(p.x, p.y - 0.25, p.z); this.bulbs.setMatrixAt(idx, m4); const c = new THREE.Color(BC[idx % 5]); this.bulbCols.push(c); this.bulbs.setColorAt(idx, c); }
    }
    R.add(this.bulbs);
    // kiosco y bancas
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.0), lam({ color: "#E3C23A" })); kiosk.position.set(-8, 0.55, 8); kiosk.castShadow = true; R.add(kiosk);
    const sombr = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 12), lam({ color: "#3A7ACC" })); sombr.position.set(-8, 2.2, 8); R.add(sombr);
    const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), lam({ color: "#5A5A5A" })); palo.position.set(-8, 1.1, 8); R.add(palo);
    for (const [x, z, ry] of [[-5, -4, 0.3], [5, -4, -0.3], [-5, 5, 2.8], [5, 5, -2.8]]) { const b = new THREE.Group(); const s = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.5), lam({ color: "#8A5A3B" })); s.position.y = 0.45; b.add(s); const r2 = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.08), lam({ color: "#8A5A3B" })); r2.position.set(0, 0.75, -0.22); b.add(r2); b.position.set(x, 0, z); b.rotation.y = ry; b.traverse((o) => { (o as THREE.Mesh).castShadow = true; }); R.add(b); }
    // postes de luz
    for (const [x, z] of [[-10, -10], [10, -10], [-12, 10], [12, 10]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8), lam({ color: "#D8DCDC" })); p.position.set(x, 2.2, z); p.castShadow = true; R.add(p); const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: "#FFF1C8", fog: false })); l.position.set(x, 4.5, z); l.layers.set(NOINK); R.add(l); }
  }
  private buildIglesia() {
    const R = this.root, P = IGLESIA, Y = "#F3E3A6", RED = "#B53A2E";
    const yel = lam({ color: Y }), red = lam({ color: RED });
    const nave = new THREE.Mesh(new THREE.BoxGeometry(12, 6, 16), yel); nave.position.set(P.x + 1, 3 + 2.6, P.z - 8); nave.castShadow = true; nave.receiveShadow = true; R.add(nave);
    const banda = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.5, 16.1), red); banda.position.set(P.x + 1, 2.85, P.z - 8); R.add(banda);
    // torre con reloj y celosía roja
    const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 15, 3.2), yel); tower.position.set(P.x - 6.4, 7.5 + 2.6, P.z - 1); tower.castShadow = true; R.add(tower);
    const tcap = new THREE.Mesh(new THREE.ConeGeometry(2.5, 1.2, 4), red); tcap.rotation.y = Math.PI / 4; tcap.position.set(P.x - 6.4, 18.2, P.z - 1); R.add(tcap);
    const tband = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.4, 3.3), red); tband.position.set(P.x - 6.4, 9, P.z - 1); R.add(tband);
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.9, 32), new THREE.MeshLambertMaterial({ map: relojTex() })); clock.position.set(P.x - 6.4, 16.4, P.z + 0.62); R.add(clock);
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), lam({ color: "#7A2A22" })); lat.position.set(P.x - 6.4, 13, P.z + 0.62); R.add(lat);
    // frontón triangular con vitral y cruz
    const sh = new THREE.Shape(); sh.moveTo(-5, 0); sh.lineTo(5, 0); sh.lineTo(0, 5.2); sh.lineTo(-5, 0);
    const gable = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }), yel); gable.position.set(P.x + 1, 8.6, P.z - 0.3); gable.castShadow = true; R.add(gable);
    const sh2 = new THREE.Shape(); sh2.moveTo(-4, 0); sh2.lineTo(4, 0); sh2.lineTo(0, 4.1); sh2.lineTo(-4, 0);
    const vgeo = new THREE.ShapeGeometry(sh2); const uv = vgeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 4) / 8, uv.getY(i) / 4.1);
    const vit = new THREE.Mesh(vgeo, new THREE.MeshLambertMaterial({ map: vitralTex() })); vit.position.set(P.x + 1, 8.75, P.z + 0.33); R.add(vit);
    const marco = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-4.6, 0, 0), V(0, 4.8, 0), V(4.6, 0, 0)], false, "catmullrom", 0), 20, 0.18, 6), red); marco.position.set(P.x + 1, 8.7, P.z + 0.35); R.add(marco);
    // fachada baja: muro de piedra y puerta roja
    const fach = new THREE.Mesh(new THREE.BoxGeometry(10, 6, 0.6), [yel, yel, yel, yel, lam({ map: rep(piedraTex(), 3, 2) }), yel]); fach.position.set(P.x + 1, 5.6, P.z); fach.castShadow = true; R.add(fach);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4), new THREE.MeshLambertMaterial({ map: puertaIglesiaTex() })); door.position.set(P.x + 1, 4.6, P.z + 0.32); R.add(door);
    // gran escalera roja
    for (let i = 0; i < 9; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(14 + i * 0.9, 0.29, 0.62), lam({ color: i % 2 ? "#C7584A" : "#B84A3E" })); st.position.set(P.x + 1, 2.6 - i * 0.29 - 0.145, P.z + 0.6 + i * 0.62); st.castShadow = true; st.receiveShadow = true; R.add(st); }
    const base = new THREE.Mesh(new THREE.BoxGeometry(14, 2.6, 6), lam({ color: "#B84A3E" })); base.position.set(P.x + 1, 1.3, P.z - 2.9); R.add(base);
    // palmas
    for (const px of [-8, 10]) { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 5, 8), lam({ color: "#8A6A4A" })); tr.position.set(P.x + px, 2.5, P.z + 4); tr.castShadow = true; R.add(tr);
      for (let i = 0; i < 7; i++) { const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 2.6), lam({ color: "#4E9A44", side: THREE.DoubleSide })); lf.position.set(P.x + px, 5.1, P.z + 4); lf.rotation.set(0.9, i / 7 * Math.PI * 2, 0); lf.translateY(1.1); lf.castShadow = true; R.add(lf); } }
    // escuela al lado de la iglesia (casa larga con letrero)
    const esc = this.casa(P.x + 14, P.z + 2, 9, 7, 4.4, "#F4F0E8", 0, "escuela"); esc.position.set(P.x + 13, 0, P.z + 4);
  }
  private buildTienda() {
    const R = this.root, P = TIENDA;
    const g = this.casa(P.x + 4, P.z, 7.5, 7, 4.8, "#F4F0E8", -Math.PI / 2, "tienda", false);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshLambertMaterial({ map: letreroTex() })); sign.position.set(P.x + 0.22, 4.1, P.z); sign.rotation.y = -Math.PI / 2; R.add(sign);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), new THREE.MeshLambertMaterial({ map: anaquelTex() })); win.position.set(P.x + 0.13, 1.9, P.z + 1.2); win.rotation.y = -Math.PI / 2; R.add(win);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.8, 4.0), lam({ color: "#B53A2E" })); fr.position.set(P.x + 0.2, 1.9, P.z + 1.2); R.add(fr);
    const mostr = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.0, 3.4), lam({ color: "#8A5A3B" })); mostr.position.set(P.x - 0.1, 0.5, P.z + 1.2); mostr.castShadow = true; R.add(mostr);
    void g;
  }
  private buildCasa() {
    const R = this.root, P = HOUSE;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), lam({ map: rep(pastoTex(), 6, 5) })); floor.rotation.x = -Math.PI / 2; floor.position.copy(P); floor.receiveShadow = true; R.add(floor);
    const g = this.casa(P.x, P.z - 3, 12, 7, 4.2, "#F4F0E8", 0, "rosa", false);
    void g;
    // corredor: piso de baldosa roja, columnas y chambrana de madera
    const corr = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 2.6), lam({ color: "#B84A3E" })); corr.position.set(P.x, 0.15, P.z + 1.8); corr.receiveShadow = true; R.add(corr);
    const wood = lam({ color: "#8A5A3B" });
    for (let i = 0; i < 5; i++) { if (i === 2) continue; const c = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.9, 0.18), wood); c.position.set(P.x - 5.6 + i * 2.8, 2.1, P.z + 3); c.castShadow = true; R.add(c); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(12, 0.12, 0.12), wood); top.position.set(P.x, 1.0, P.z + 3); R.add(top);
    for (let i = 0; i < 40; i++) { if (i > 17 && i < 23) continue; const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.75, 0.07), wood); b.position.set(P.x - 5.8 + i * 0.3, 0.65, P.z + 3); R.add(b); }
    // puerta (hoja que abre) con luz del fogón adentro
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.5), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFCF8A").multiplyScalar(1.6), fog: false })); hole.position.set(P.x, 1.55, P.z + 0.52); hole.layers.set(NOINK); R.add(hole);
    const leafG = new THREE.BoxGeometry(1.5, 2.5, 0.08); leafG.translate(0.75, 0, 0);
    this.doorLeaf = new THREE.Mesh(leafG, wood); this.doorLeaf.position.set(P.x - 0.75, 1.55, P.z + 0.56); this.doorLeaf.castShadow = true; R.add(this.doorLeaf);
    for (const dx of [-3.4, 3.4]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.2), lam({ color: "#8A5A3B" })); w.position.set(P.x + dx, 2.0, P.z + 0.52); R.add(w); }
    // begonias en materas a lo largo de la chambrana
    for (let i = 0; i < 7; i++) { const x = P.x - 5 + i * 1.6; if (Math.abs(x - P.x) < 1.2) continue;
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 10), lam({ color: "#C2624F" })); pot.position.set(x, 1.24, P.z + 3); pot.castShadow = true; this.sano.add(pot);
      const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), lam({ color: "#4E8E40" })); pl.position.set(x, 1.55, P.z + 3); pl.castShadow = true; this.sano.add(pl);
      for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), lam({ color: ["#F25C54", "#F7A1C4", "#F25C54", "#FFFFFF"][k] })); f.position.set(x + Math.cos(k * 1.6) * 0.22, 1.68 + (k % 2) * 0.08, P.z + 3 + Math.sin(k * 1.6) * 0.22); this.sano.add(f); this.flowers.push(f); } }
    R.add(this.sano);
    // mesa con la radio y el tarro de Joaco
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.8), wood); mesa.position.set(P.x + 3.6, 0.95, P.z + 1.4); mesa.castShadow = true; R.add(mesa);
    for (const [dx, dz] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.8, 0.07), wood); l.position.set(P.x + 3.6 + dx, 0.55, P.z + 1.4 + dz); R.add(l); }
    const radio = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.38, 0.28), [wood, wood, wood, wood, new THREE.MeshLambertMaterial({ map: radioTex() }), wood]); radio.position.set(P.x + 3.9, 1.18, P.z + 1.4); radio.castShadow = true; R.add(radio);
    // patio: gallinero y un árbol de mango
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 8), lam({ color: "#7A5A3A" })); tr.position.set(P.x - 9, 1.5, P.z + 6); tr.castShadow = true; R.add(tr);
    for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), lam({ color: ["#4C8E44", "#5AA050"][i % 2] })); c.position.set(P.x - 9 + Math.cos(i) * 1.1, 3.6 + (i % 2) * 0.5, P.z + 6 + Math.sin(i) * 1.1); c.castShadow = true; R.add(c); }
    const cerca = lam({ color: "#9A7A5A" }); for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), cerca); p.position.set(P.x - 14 + i * 2, 0.55, P.z + 10); R.add(p); }
    const tabla = new THREE.Mesh(new THREE.BoxGeometry(28, 0.1, 0.06), cerca); tabla.position.set(P.x - 1, 0.8, P.z + 10); R.add(tabla);
    // montañas detrás de la casa
    for (const [dx, dz, s] of [[-30, -40, 22], [10, -50, 28], [40, -38, 20]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.8, 10), lam({ color: "#6E9A6A" })); m.position.set(P.x + dx, s * 0.35, P.z + dz); R.add(m); }
  }
  private buildPano() {
    const R = this.root, P = PANO;
    // loma con el pueblo en la cima, montañas alrededor
    const hill = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lam({ map: rep(pastoTex(), 10, 6) })); hill.scale.set(1.6, 0.42, 1.1); hill.position.copy(P); hill.receiveShadow = true; R.add(hill);
    const rr = rng(33);
    const walls = ["#F4F0E8", "#E9C9A8", "#D9B48A", "#F4F0E8", "#E6D5BD"];
    for (let i = 0; i < 46; i++) { const a = rr() * Math.PI * 2, d = rr() * 13; const x = P.x + Math.cos(a) * d * 1.4, z = P.z + Math.sin(a) * d; const y = 16.8 * Math.sqrt(Math.max(0, 1 - (Math.pow((x - P.x) / 64, 2) + Math.pow((z - P.z) / 44, 2)))) - 0.4;
      const w = 2 + rr() * 2, h = 1.6 + rr() * 2.6; const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2 + rr() * 1.5), lam({ color: walls[i % 5] })); b.position.set(x, y + h / 2, z); b.rotation.y = rr(); b.castShadow = true; R.add(b);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.85, 0.9, 4), lam({ color: ["#9C4A36", "#8A4A3A", "#A8584A"][i % 3] })); roof.position.set(x, y + h + 0.42, z); roof.rotation.y = b.rotation.y + Math.PI / 4; roof.castShadow = true; R.add(roof); }
    const tw = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7, 1.4), lam({ color: "#F3E3A6" })); tw.position.set(P.x + 2, 19.5, P.z - 2); tw.castShadow = true; R.add(tw);
    const twc = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.8, 4), lam({ color: "#B53A2E" })); twc.position.set(P.x + 2, 23.4, P.z - 2); twc.rotation.y = Math.PI / 4; R.add(twc);
    // plataneras y árboles en las laderas
    for (let i = 0; i < 60; i++) { const a = rr() * Math.PI * 2, d = 18 + rr() * 30; const x = P.x + Math.cos(a) * d * 1.3, z = P.z + Math.sin(a) * d; const yy = Math.max(0, 16.8 * Math.sqrt(Math.max(0, 1 - (Math.pow((x - P.x) / 64, 2) + Math.pow((z - P.z) / 44, 2))))) - 0.3;
      const t = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + rr() * 1.4, 0), lam({ color: ["#4C8E44", "#3F7E3A", "#6FAE52"][i % 3] })); t.position.set(x, yy + 1.4, z); t.castShadow = true; R.add(t); }
    // cordilleras al fondo (con niebla de la mañana)
    for (let i = 0; i < 9; i++) { const s = 50 + rr() * 50; const m = new THREE.Mesh(new THREE.ConeGeometry(s, s * 0.55, 12), lam({ color: ["#6E9A6A", "#7FA87A", "#5E8A5E"][i % 3] })); m.position.set(P.x - 160 + i * 42, s * 0.2 - 6, P.z - 130 - (i % 3) * 30); R.add(m); }
    const valle = new THREE.Mesh(new THREE.PlaneGeometry(600, 400), lam({ color: "#6FA35A" })); valle.rotation.x = -Math.PI / 2; valle.position.set(P.x, -0.5, P.z - 60); R.add(valle);
  }
  private makeBus() {
    const lado = ctex("busLado", 1024, 320, (g) => { g.fillStyle = "#2F8F8D"; g.fillRect(0, 0, 1024, 320); g.fillStyle = "#FFD25A"; g.fillRect(0, 190, 1024, 40); g.fillStyle = "#F25C54"; g.fillRect(0, 232, 1024, 14);
      for (let x = 30; x < 820; x += 112) { g.fillStyle = "#BFE0F5"; g.fillRect(x, 40, 96, 110); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(x + 8, 48, 20, 90); }
      g.fillStyle = "#BFE0F5"; g.fillRect(870, 40, 110, 230); g.strokeStyle = "#182939"; g.lineWidth = 6; g.strokeRect(870, 40, 110, 230);
      g.fillStyle = "#182939"; g.font = "bold 38px Arial"; g.textAlign = "center"; g.fillText("EXPRESO BALCONCITO", 420, 222); });
    const frente = ctex("busFrente", 320, 320, (g) => { g.fillStyle = "#2F8F8D"; g.fillRect(0, 0, 320, 320); g.fillStyle = "#BFE0F5"; g.fillRect(20, 30, 280, 140); g.fillStyle = "#182939"; g.fillRect(40, 6, 240, 22); g.fillStyle = "#FFD25A"; g.font = "bold 18px Arial"; g.textAlign = "center"; g.fillText("SEVILLA - MEDELLIN - BELLO", 160, 23); g.fillStyle = "#FFF1C8"; g.beginPath(); g.arc(50, 250, 22, 0, 7); g.arc(270, 250, 22, 0, 7); g.fill(); });
    const lm = lam({ map: lado }), tm = lam({ color: "#2F8F8D" }), fm = lam({ map: frente });
    const G = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(10, 3, 2.5), [fm, tm, tm, tm, lm, lm]); body.position.y = 1.9; body.castShadow = true; body.receiveShadow = true; G.add(body);
    for (const dx of [-3.3, 3.2]) for (const dz of [-1.25, 1.25]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.3, 16), lam({ color: "#2A2A33" })); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); G.add(w); }
    const parrilla = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 2.2), lam({ color: "#5A5A5A" })); parrilla.position.set(0, 3.55, 0); G.add(parrilla);
    this.root.add(G); return G;
  }
  // ---------------- interior del bus ----------------
  private winTex: THREE.Texture[] = []; private busShake = new THREE.Group();
  private buildBusIn() {
    const P = BI, G = this.busShake; G.position.copy(P); this.root.add(G);
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = cast; b.receiveShadow = true; G.add(b); return b; };
    const piso = lam({ color: "#5A5A66" }), pared = lam({ color: "#E9E2D2" }), teal = lam({ color: "#2F8F8D" }), cojin = lam({ color: "#3A6FA0" }), cab = lam({ color: "#F4F0E8" }), negro = lam({ color: "#2A2A33" });
    box(2.6, 0.06, 10.4, 0, -0.03, 0, piso, false);
    const pasillo = box(0.5, 0.01, 10, 0, 0.005, 0, lam({ color: "#8A3A3A" }), false); void pasillo;
    // paredes con ventanas: zócalo, franja de arriba y parales
    for (const sx of [-1, 1]) { box(0.08, 0.95, 10.4, sx * 1.3, 0.475, 0, pared, false); box(0.08, 0.5, 10.4, sx * 1.3, 1.95, 0, pared, false); box(0.1, 0.12, 10.4, sx * 1.25, 0.95, 0, teal, false);
      for (let z = -5; z <= 5; z += 0.85) box(0.1, 0.8, 0.12, sx * 1.3, 1.3, z, pared, false); }
    box(2.6, 0.06, 10.4, 0, 2.2, 0, pared, false);                    // techo
    for (const sx of [-1, 1]) box(0.35, 0.18, 9.6, sx * 1.05, 1.95, 0.2, lam({ color: "#C9BFAF" }), false);   // portaequipajes
    box(2.6, 2.2, 0.08, 0, 1.1, 5.2, pared, false);                   // pared de atrás
    // ventanas: paisaje que pasa (textura que se desplaza)
    const paisaje = (seed: number) => ctex("paisajeBus" + seed, 1024, 256, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#8ec4e8"); gr.addColorStop(1, "#d8ecf6"); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
      for (let l = 0; l < 3; l++) { g.fillStyle = ["#86B07A", "#6E9A6A", "#4C8E44"][l]; g.beginPath(); g.moveTo(0, 256); for (let x = 0; x <= 1024; x += 16) g.lineTo(x, 120 + l * 45 - 40 * Math.sin((x / 1024) * Math.PI * (2 + l) + seed + l) - 20 * r()); g.lineTo(1024, 256); g.fill(); }
      for (let i = 0; i < 30; i++) { g.fillStyle = ["#3F7E3A", "#5AA050"][i % 2]; g.beginPath(); g.arc(r() * 1024, 215 + r() * 30, 14 + r() * 18, 0, 7); g.fill(); } });
    for (const sx of [-1, 1]) { const tx = paisaje(sx > 0 ? 1 : 2); tx.wrapS = THREE.RepeatWrapping; tx.repeat.set(1.5, 1); this.winTex.push(tx);
      const v = new THREE.Mesh(new THREE.PlaneGeometry(30, 7.5), new THREE.MeshBasicMaterial({ map: tx, fog: false, color: new THREE.Color(1.15, 1.15, 1.15) })); v.position.set(sx * 3.2, 1.6, 0); v.rotation.y = -sx * Math.PI / 2; v.layers.set(NOINK); G.add(v); }
    // parabrisas con la carretera
    const via = ctex("parabrisas", 512, 256, (g) => { const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#8ec4e8"); gr.addColorStop(0.5, "#d8ecf6"); g.fillStyle = gr; g.fillRect(0, 0, 512, 256); g.fillStyle = "#6E9A6A"; g.beginPath(); g.moveTo(0, 150); g.lineTo(140, 90); g.lineTo(300, 140); g.lineTo(420, 80); g.lineTo(512, 130); g.lineTo(512, 256); g.lineTo(0, 256); g.fill(); g.fillStyle = "#6E6A66"; g.beginPath(); g.moveTo(180, 256); g.lineTo(250, 130); g.lineTo(270, 130); g.lineTo(380, 256); g.fill(); g.fillStyle = "#FFD25A"; g.fillRect(258, 150, 4, 20); g.fillRect(257, 190, 6, 30); });
    const pb = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.3), new THREE.MeshBasicMaterial({ map: via, fog: false })); pb.position.set(0, 1.45, -5.25); pb.layers.set(NOINK); G.add(pb);
    box(2.6, 0.8, 0.08, 0, 0.4, -5.25, teal, false); box(2.6, 0.3, 0.08, 0, 2.05, -5.25, teal, false);
    box(2.4, 0.35, 0.5, 0, 0.95, -4.95, negro);                        // tablero
    const timon = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 24), negro); timon.position.set(-0.6, 1.12, -4.55); timon.rotation.x = -1.0; G.add(timon);
    const espejo = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 0.04), negro); espejo.position.set(-0.1, 1.98, -5.1); G.add(espejo);
    // virgencita y cortinas del conductor (detalle de flota)
    const cort = lam({ color: "#C2243A" }); for (const sx of [-1, 1]) box(0.25, 0.2, 0.05, sx * 1.1, 2.05, -5.18, cort, false);
    // sillas: filas a lado y lado del pasillo (la fila de enfrente de Joaco y Teban va vacía para ver la maleta)
    const silla = (x: number, z: number) => { box(0.44, 0.45, 0.46, x, 0.225, z, negro); box(0.44, 0.1, 0.46, x, 0.5, z, cojin); box(0.44, 0.62, 0.08, x, 0.84, z + 0.22, cojin); box(0.3, 0.14, 0.08, x, 1.2, z + 0.22, cab); };
    for (let r = 0; r < 9; r++) { const z = -3.25 + r * 0.85; for (const x of [-0.95, -0.5, 0.5, 0.95]) { if ((r === 3 || r === 4) && x < 0) continue; silla(x, z); } }
    silla(-0.6, -4.1);                                                  // silla del conductor
  }
  // ---------------- la maleta de Bartolo (nunca cerrada del todo) ----------------
  private maleta = new THREE.Group(); private lid = new THREE.Group();
  private buildMaleta() {
    const M = this.maleta, cu = lam({ color: "#8A4A3A" }), bo = lam({ color: "#6B3428" }), W = 0.8, H = 0.5, D = 0.36, e = 0.03;
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, g: THREE.Group = M) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
    box(W, e, D, 0, e / 2, 0, cu); box(W, H, e, 0, H / 2, D / 2, cu); box(W, H, e, 0, H / 2, -D / 2, cu); box(e, H, D, -W / 2, H / 2, 0, cu); box(e, H, D, W / 2, H / 2, 0, cu);
    box(W + 0.01, 0.05, D + 0.01, 0, H * 0.35, 0, bo); box(0.05, H + 0.01, D + 0.02, -W * 0.25, H / 2, 0, bo); box(0.05, H + 0.01, D + 0.02, W * 0.25, H / 2, 0, bo);
    const asa = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.018, 6, 12, Math.PI), bo); asa.position.set(0, 0.04, D / 2 + 0.02); asa.rotation.x = Math.PI / 2; this.lid.add(asa);
    box(W, e, D, 0, 0, D / 2, cu, this.lid); this.lid.children[this.lid.children.length - 1].position.set(0, 0.015, -D / 2 + D / 2);
    this.lid.children.forEach((c) => (c.position.z -= D / 2)); this.lid.position.set(0, H, D / 2); M.add(this.lid);
    M.visible = false; this.root.add(M);
  }
  /** pone la maleta: p = centro de la base, k = escala, abre = ángulo de la tapa (0 cerrada, 1.9 abierta) */
  private putMaleta(p: THREE.Vector3, k: number, abre: number, yaw = 0, wob = 0) { const M = this.maleta; M.visible = true; M.position.copy(p); M.scale.setScalar(k); M.rotation.set(0, yaw, wob); this.lid.rotation.x = -abre; }

  // ---------------- la ciudad de noche: edificios, ventanas encendidas, alumbrados, motos ----------------
  private motos: THREE.Group[] = []; private lucesCalle: THREE.InstancedMesh[] = []; private lucesCols: THREE.Color[][] = [];
  private ventanasTex(key: string, wall: string, seed: number) {
    return ctex(key, 512, 1024, (g, r) => { g.fillStyle = wall; g.fillRect(0, 0, 512, 1024);
      for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; g.fillRect(r() * 512, r() * 1024, 3 + r() * 8, 2 + r() * 5); }
      for (let y = 60; y < 1000; y += 120) for (let x = 40; x < 480; x += 115) { const on = r() < 0.62; g.fillStyle = "#2A2430"; g.fillRect(x - 4, y - 4, 78, 78); g.fillStyle = on ? (r() < 0.5 ? "#FFD98A" : "#FFE9B8") : "#3A4258"; g.fillRect(x, y, 70, 70); g.fillStyle = "#2A2430"; g.fillRect(x + 33, y, 4, 70); }
      void seed; });
  }
  private edificio(x: number, z: number, w: number, d: number, h: number, wall: string, key: string, yaw = 0) {
    const tx = this.ventanasTex("edif" + key, wall, 0); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(Math.max(1, Math.round(w / 5)), Math.max(1, Math.round(h / 9)));
    const m = new THREE.MeshBasicMaterial({ map: tx, fog: true, color: new THREE.Color(0.75, 0.72, 0.78) }), top = lam({ color: "#3A3440" });
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [m, m, top, top, m, m]); b.position.set(x, h / 2, z); b.rotation.y = yaw; b.layers.set(NOINK); this.root.add(b); return b;
  }
  private guirnalda(p0: THREE.Vector3, p1: THREE.Vector3, n: number, sag: number) {
    const BC = ["#FFD25A", "#F25C54", "#4FA3E0", "#7BD36A", "#F7A1C4", "#FFFFFF"];
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), n); im.layers.set(NOINK);
    const m4 = new THREE.Matrix4(); const cols: THREE.Color[] = [];
    for (let i = 0; i < n; i++) { const u = i / (n - 1); const p = p0.clone().lerp(p1, u); p.y -= Math.sin(u * Math.PI) * sag; m4.makeTranslation(p.x, p.y, p.z); im.setMatrixAt(i, m4); const c = new THREE.Color(BC[i % BC.length]).multiplyScalar(1.6); cols.push(c); im.setColorAt(i, c); }
    this.root.add(im); this.lucesCalle.push(im); this.lucesCols.push(cols);
  }
  private buildCity() {
    const R = this.root, P = CI;
    const asf = ctex("asfaltoNoche", 512, 512, (g, r) => { g.fillStyle = "#4A4650"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 1500; i++) { g.fillStyle = ["#423E48", "#55515A", "#3C3842"][Math.floor(r() * 3)]; g.fillRect(r() * 512, r() * 512, 3, 3); } });
    const calle = new THREE.Mesh(new THREE.PlaneGeometry(160, 60), lam({ map: rep(asf, 20, 8) })); calle.rotation.x = -Math.PI / 2; calle.position.copy(P); calle.receiveShadow = true; R.add(calle);
    for (const sz of [-1, 1]) { const and = new THREE.Mesh(new THREE.BoxGeometry(160, 0.15, 3.2), lam({ color: "#8E8A84" })); and.position.set(P.x, 0.075, P.z + sz * 4.6); and.receiveShadow = true; R.add(and); }
    for (let x = -70; x < 70; x += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.14), new THREE.MeshBasicMaterial({ color: "#E8E2D0", fog: true })); l.rotation.x = -Math.PI / 2; l.position.set(P.x + x, 0.01, P.z); R.add(l); }
    const walls = ["#B5654A", "#C98A6A", "#9A5A48", "#D9B48A", "#A86A58", "#E6D5BD"]; const rr = rng(71);
    let x = -70; let k = 0;
    while (x < 70) { const w = 7 + rr() * 6, h = 10 + rr() * 22; this.edificio(P.x + x + w / 2, P.z - 6.2 - 4, w, 8, h, walls[k % 6], "n" + k); this.edificio(P.x + x + w / 2 + 2, P.z + 6.2 + 4, w, 8, h * 0.8, walls[(k + 3) % 6], "s" + k); x += w + 0.4; k++; }
    for (let i = 0; i < 10; i++) { const hx = P.x - 80 + i * 18; this.edificio(hx, P.z - 40, 14, 10, 30 + rr() * 30, walls[i % 6], "f" + i); }
    // postes de luz con farol cálido
    for (let x2 = -60; x2 <= 60; x2 += 12) for (const sz of [-1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 5, 8), lam({ color: "#5A5A66" })); p.position.set(P.x + x2, 2.5, P.z + sz * 5.6); R.add(p);
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFD9A0").multiplyScalar(2.2), fog: false })); f.position.set(P.x + x2, 5.1, P.z + sz * 5.0); f.layers.set(NOINK); R.add(f); }
    // alumbrados de diciembre cruzando la calle y figuras de luces
    for (let x2 = -54; x2 <= 54; x2 += 9) this.guirnalda(V(P.x + x2, 6.2, P.z - 6), V(P.x + x2 + 3, 6.2, P.z + 6), 34, 1.4);
    const estrella = (cx: number, cy: number, cz: number, s: number, col: string) => { const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? s * 0.45 : s; i ? sh.lineTo(Math.cos(a) * r, Math.sin(a) * r) : sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
      const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(1.8), fog: false, side: THREE.DoubleSide })); m.position.set(cx, cy, cz); m.layers.set(NOINK); R.add(m); };
    for (let x2 = -50; x2 <= 50; x2 += 18) { estrella(P.x + x2, 8.5, P.z - 5.9, 1.2, "#FFD25A"); estrella(P.x + x2 + 9, 7.5, P.z + 5.9, 1.0, "#8FD8FF"); }
    // motos y carros que pasan
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const moto = i % 2 === 0; const c = ["#C2243A", "#2F6F8D", "#E3C23A", "#F4F0E8", "#3A3A44", "#7A4E8E"][i];
      const b = new THREE.Mesh(new THREE.BoxGeometry(moto ? 1.6 : 4, moto ? 0.6 : 1.3, moto ? 0.35 : 1.8), lam({ color: c })); b.position.y = moto ? 0.6 : 0.85; b.castShadow = true; g.add(b);
      if (!moto) { const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.6, 1.7), lam({ color: "#2A2A33" })); top.position.set(-0.2, 1.75, 0); g.add(top); }
      if (moto) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 0.4), lam({ color: "#2A2A33" })); r.position.set(-0.2, 1.3, 0); g.add(r); const cas = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lam({ color: c })); cas.position.set(-0.1, 1.95, 0); g.add(cas); }
      const luz = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFF6D8").multiplyScalar(2.5), fog: false })); luz.position.set(moto ? 0.85 : 2.05, moto ? 0.8 : 0.9, 0); luz.layers.set(NOINK); g.add(luz);
      R.add(g); this.motos.push(g); }
    const bus = this.makeBus(); bus.position.set(P.x - 14, 0, P.z - 2.2);
  }
  // ---------------- el conjunto en Bello: reja, portería, torres de ladrillo con balcones ----------------
  private buildConj() {
    const R = this.root, P = CO;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), lam({ map: rep(ctex("asfaltoNoche", 512, 512, () => {}), 10, 8) })); piso.rotation.x = -Math.PI / 2; piso.position.copy(P); piso.receiveShadow = true; R.add(piso);
    const and = new THREE.Mesh(new THREE.BoxGeometry(40, 0.15, 4), lam({ color: "#8E8A84" })); and.position.set(P.x, 0.075, P.z + 2.2); and.receiveShadow = true; R.add(and);
    const ladrillo = ctex("ladrillo", 512, 512, (g, r) => { g.fillStyle = "#B5654A"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 24) for (let x = (y / 24) % 2 ? -32 : 0; x < 512; x += 64) { g.fillStyle = ["#A85A42", "#BE6E52", "#9E5440"][Math.floor(r() * 3)]; g.fillRect(x + 2, y + 2, 60, 20); } });
    const lad = lam({ map: rep(ladrillo, 4, 6) });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(P.x + x, y, P.z + z); b.castShadow = cast; b.receiveShadow = true; R.add(b); return b; };
    // torre principal detrás de la reja, con balcones y ventanas encendidas
    box(14, 15, 8, 0, 7.5, -10, lad);
    const vent = (x: number, y: number, on: boolean) => { const v = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(on ? "#FFD98A" : "#3A4258").multiplyScalar(on ? 1.4 : 1), fog: false })); v.position.set(P.x + x, y, P.z - 5.98); v.layers.set(NOINK); R.add(v); };
    for (let f = 0; f < 5; f++) for (const x of [-5, -2.5, 0, 2.5, 5]) { const y = 1.9 + f * 2.9; vent(x, y, (f * 7 + x * 3) % 5 !== 0);
      if (f >= 1 && f <= 2) { box(1.9, 0.12, 0.9, x, y - 0.75, -5.5, lam({ color: "#C9BFAF" })); box(1.9, 0.55, 0.05, x, y - 0.42, -5.07, lam({ color: "#5A5A66" })); } }
    for (const x of [-12, 12]) { box(9, 21, 8, x, 10.5, -16, lad); }
    // reja con portería
    const negro = lam({ color: "#2A2A33" });
    for (let x = -12; x <= 12; x += 0.22) { if (x > -1.2 && x < 3.4) continue; box(0.05, 2.2, 0.05, x, 1.1, -1.2, negro); }
    box(24, 0.08, 0.08, 0, 2.2, -1.2, negro); box(24, 0.08, 0.08, 0, 0.3, -1.2, negro);
    box(2.6, 2.8, 2.2, 2.2, 1.4, -2.4, lam({ color: "#E6D5BD" }));
    const vid = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.0), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFE9B8").multiplyScalar(1.3), fog: false })); vid.position.set(P.x + 2.2, 1.8, P.z - 1.28); vid.layers.set(NOINK); R.add(vid);
    box(3.0, 0.15, 2.6, 2.2, 2.85, -2.3, lam({ color: "#B53A2E" }));
    const cartel = ctex("cartelConj", 512, 128, (g) => { g.fillStyle = "#182939"; g.fillRect(0, 0, 512, 128); g.fillStyle = "#FFD25A"; g.font = "bold 52px Arial"; g.textAlign = "center"; g.fillText("PORTERÍA", 256, 84); });
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshBasicMaterial({ map: cartel, fog: false })); cp.position.set(P.x + 2.2, 2.55, P.z - 1.28); cp.layers.set(NOINK); R.add(cp);
    // puerta peatonal abierta y lámpara
    const lampara = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFD9A0").multiplyScalar(2.2), fog: false })); lampara.position.set(P.x + 0.4, 2.6, P.z - 1.1); lampara.layers.set(NOINK); R.add(lampara);
    // alumbrado en la reja y en la torre
    this.guirnalda(V(P.x - 12, 2.35, P.z - 1.1), V(P.x - 1.2, 2.35, P.z - 1.1), 40, 0.25);
    this.guirnalda(V(P.x + 3.4, 2.35, P.z - 1.1), V(P.x + 12, 2.35, P.z - 1.1), 30, 0.25);
    for (let f = 0; f < 4; f++) this.guirnalda(V(P.x - 7, 3.4 + f * 2.9, P.z - 5.9), V(P.x + 7, 3.4 + f * 2.9, P.z - 5.9), 44, 0.4);
    // matas y un árbol en la acera
    for (const x of [-6, 7]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.4, 8), lam({ color: "#6B4A33" })); t.position.set(P.x + x, 1.2, P.z + 3.6); t.castShadow = true; R.add(t); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 1), lam({ color: "#3F7E3A" })); c.position.set(P.x + x, 3.0, P.z + 3.6); c.castShadow = true; R.add(c); }
  }

  // ---------------- zona verde del conjunto (de día): pasto, sendero, bancas, árboles, muro bajo y torre con ventanas ----------------
  private buildZona() {
    const R = this.root, P = ZV;
    const pasto = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), lam({ map: rep(pastoTex(), 14, 10) })); pasto.rotation.x = -Math.PI / 2; pasto.position.copy(P); pasto.receiveShadow = true; R.add(pasto);
    const sendero = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.6), lam({ color: "#C9BFAF" })); sendero.rotation.x = -Math.PI / 2; sendero.position.set(P.x, 0.02, P.z + 2.3); sendero.receiveShadow = true; R.add(sendero);
    const ladrillo = ctex("ladrilloDia", 512, 512, (g, r) => { g.fillStyle = "#B5654A"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 24) for (let x = (y / 24) % 2 ? -32 : 0; x < 512; x += 64) { g.fillStyle = ["#A85A42", "#BE6E52", "#9E5440"][Math.floor(r() * 3)]; g.fillRect(x + 2, y + 2, 60, 20); } });
    const lad = lam({ map: rep(ladrillo, 5, 6) });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(P.x + x, y, P.z + z); b.castShadow = cast; b.receiveShadow = true; R.add(b); return b; };
    box(30, 16, 8, 0, 8, -10, lad);
    for (let f = 0; f < 5; f++) for (let x = -12; x <= 12; x += 3) { const y = 1.7 + f * 2.9; if (f === 0 && x === -3) continue;
      if (f === 1 && x === 3) { // la ventana de Michi: marco y vidrio oscuro con cortina
        box(1.5, 1.6, 0.1, x, y, -5.95, lam({ color: "#F4F0E8" })); const vd = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), new THREE.MeshBasicMaterial({ color: "#3A4258", fog: true })); vd.position.set(P.x + x, y, P.z - 5.89); R.add(vd);
        box(1.7, 0.1, 0.45, x, y - 0.75, -5.75, lam({ color: "#C9BFAF" })); continue; }
      const v = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.4), lam({ color: (f + x) % 2 ? "#9FC9E0" : "#B8D8EA" })); v.position.set(P.x + x, y, P.z - 5.98); R.add(v);
      box(1.5, 0.1, 0.3, x, y - 0.75, -5.85, lam({ color: "#E6D5BD" })); }
    // puerta del apartamento de doña Luz y Canela, con tapete y corona de Navidad
    box(1.3, 2.3, 0.12, -3, 1.15, -5.94, lam({ color: "#8A5A3B" })); box(1.6, 0.1, 0.25, -3, 2.35, -5.9, lam({ color: "#F4F0E8" }));
    box(1.2, 0.02, 0.7, -3, 0.03, -5.4, lam({ color: "#C2243A" }), false);
    const pomo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), lam({ color: "#E3C23A" })); pomo.position.set(P.x - 2.55, 1.1, P.z - 5.86); R.add(pomo);
    const corona = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.07, 8, 20), lam({ color: "#3F7E3A" })); corona.position.set(P.x - 3, 2.05, P.z - 5.85); R.add(corona);
    // muro bajo con matera, bancas y árboles
    box(4, 0.6, 0.5, 2.4, 0.3, 0.6, lam({ color: "#E6D5BD" })); box(4, 0.08, 0.6, 2.4, 0.62, 0.6, lam({ color: "#C9BFAF" }));
    for (const x of [-4.5, 6]) { box(1.8, 0.1, 0.5, x, 0.45, 0.4, lam({ color: "#8A5A3B" })); box(1.8, 0.5, 0.08, x, 0.75, 0.2, lam({ color: "#8A5A3B" })); for (const dx of [-0.75, 0.75]) box(0.08, 0.45, 0.4, x + dx, 0.22, 0.4, lam({ color: "#3A3A44" })); }
    const rr = rng(55);
    for (const [x, z] of [[-7, -1.5], [8.5, -2], [-12, 1], [13, 0.5]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 3, 8), lam({ color: "#6B4A33" })); t.position.set(P.x + x, 1.5, P.z + z); t.castShadow = true; R.add(t);
      for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1 + rr() * 0.5, 1), lam({ color: ["#3F7E3A", "#4E8F45", "#5A9E4E"][k % 3] })); c.position.set(P.x + x + (rr() - 0.5) * 1.4, 3.4 + rr() * 1.0, P.z + z + (rr() - 0.5) * 1.2); c.castShadow = true; R.add(c); } }
    for (let k = 0; k < 14; k++) { if (Math.abs(-14 + k * 2.1 + 3) < 1.6) continue; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rr() * 0.25, 0), lam({ color: ["#4E8F45", "#5A9E4E"][k % 2] })); m.position.set(P.x - 14 + k * 2.1, 0.3, P.z - 5.4); m.castShadow = true; R.add(m); }
    const flores = (x: number, z: number) => { for (let k = 0; k < 5; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), lam({ color: ["#F25C54", "#FFD25A", "#F7A1C4"][k % 3] })); f.position.set(P.x + x + (k - 2) * 0.25, 0.72, P.z + z); R.add(f); } };
    flores(0.9, 0.6);
  }

  // ---------------- cámara por toma ----------------
  private camera(t: number): { pos: THREE.Vector3; look: THREE.Vector3; fov: number; focus: THREE.Vector3; cInf: number } {
    const s = shotAt(t), u = smoother((t - s.a) / Math.max(0.01, s.b - s.a));
    const L = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, u);
    const Z = ZV;
    const cam = (pos: THREE.Vector3, look: THREE.Vector3, fov: number, cInf = 12, focus?: THREE.Vector3) => ({ pos, look, fov, focus: focus ?? look, cInf });
    const tc = Math.min(t, CONGELA());
    const P = (x: number, y: number, z: number) => V(Z.x + x, y, Z.z + z);
    const humano = (x: number, z: number) => cam(P(x - 0.25, 1.45, z + 2.4), P(x, 1.35, z), 38);
    const perro = (x: number, z: number, fov = 40) => cam(P(x - 0.6, 0.55, z + 2.3), P(x, 0.42, z), fov);
    const puerta = (fov: number) => cam(P(-2.9, 1.35, -1.0), P(-3.0, 1.0, -4.6), fov, 12);
    const zoomTeban = (z: number) => cam(P(-2.45, 1.45, -2.4), P(-2.3, 1.42, -4.4), z < 0.6 ? 40 : z < 1.2 ? 33 : 27);
    switch (s.id) {
      case "gancho": { const t4 = lineOf("t4", "gancho")!; if (t >= t4.a - 0.15) return zoomTeban(t - t4.a); return puerta(lerp(46, 42, u)); }
      case "rebobina": return cam(P(-2.9, lerp(1.35, 1.6, u), lerp(-1.0, 3.0, u)), P(-2.0, 1.0, -3.6), 46, 14);
      case "anterior": return cam(V(Z.x + 0.4, 0.95, Z.z + 6.6), V(Z.x + 0.3, 0.45, Z.z + 2.2), 42);
      case "titulo": return cam(L(P(-10, 7, 14), P(-6, 6, 11)), P(0, 2.5, -2), 50, 6);
      case "problema": {
        const n3 = lineOf("n3")!;
        if (t < n3.a + n3.d) return cam(L(P(-3.5, 2.0, 9.5), P(-1.5, 1.6, 7.6)), P(0, 0.9, 1.8), 46, 14);
        if (talking("D", t)) return humano(0.6, 1.9);
        if (talking("E", t)) return humano(1.3, 1.5);
        if (talking("L", t)) return cam(P(2.2, 0.95, 3.9), P(2.9, 0.8, 0.9), 38);
        return cam(P(0, 1.5, 6.5), P(0, 0.9, 1.8), 46);
      }
      case "idea": {
        if (talking("J", t)) return humano(-0.5, 1.4);
        if (talking("T", t)) return humano(-1.2, 1.8);
        if (talking("B", t)) return perro(0.1, 2.6);
        return cam(P(-0.3, 1.5, 6.2), P(-0.2, 0.9, 1.9), 46);
      }
      case "montaje": {
        const t3 = lineOf("t3")!;
        if (t < t3.a + t3.d + 0.2) return cam(P(-0.5, 1.15, 6.2), P(-0.5, 0.85, 2.2), 48);
        return perro(0.1, 2.6, lerp(40, 32, seg(t, t3.a + t3.d + 0.2, s.b)));
      }
      case "entregas": {
        if (talking("M", t)) return perro(-0.75, 2.15);
        if (talking("L", t)) return cam(P(0.6, 0.95, 3.9), P(1.45, 0.8, 0.9), 38);
        if (talking("B", t)) return perro(0.1, 2.6);
        return cam(P(-0.5, 1.0, 5.8), P(-0.15, 0.5, 1.8), 46);
      }
      case "final": case "continua": {
        const t4 = lineOf("t4", "final")!;
        if (tc >= t4.a - 0.15) return zoomTeban(tc - t4.a);
        if (talking("E", t)) return cam(P(-3.3, 1.45, -2.4), P(-3.0, 1.35, -5.0), 38);
        return puerta(44);
      }
      case "marca": return cam(P(-0.4, 0.6, 4.6), P(0.1, 0.5, 2.6), lerp(44, 38, u));
      default: return cam(P(0, 6, 20), P(0, 3, 0), 46, 8);
    }
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = shotAt(t), u = t - s.a, Z = ZV, B = BI;
    Object.values(this.cards).forEach((c) => { c.mesh.visible = false; if (c.blob) c.blob.visible = false; });
    this.maleta.visible = false;
    const congelado = s.id === "continua" || (s.id === "final" && t >= CONGELA());
    const tm = congelado ? CONGELA() : t;
    const c = this.camera(t);
    this.busShake.position.set(B.x, 0, B.z); this.busShake.rotation.z = 0;
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.fov = c.fov; cam.near = 0.05; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const face = (who: string, base: string, habla: string) => (talking(who, t) && Math.floor(t * 9) % 2 === 0 ? habla : base);
    const bob = (who: string) => (talking(who, t) ? Math.abs(Math.sin(t * 14)) * 0.025 : 0);
    const noche = NOCHE.has(s.id);
    this.lucesCalle.forEach((im, k) => { this.lucesCols[k].forEach((cc, i) => im.setColorAt(i, cc.clone().multiplyScalar(0.7 + 0.5 * (Math.sin(tm * 3 + i * 0.7 + k) > 0 ? 1 : 0.4)))); if (im.instanceColor) im.instanceColor.needsUpdate = true; });
    this.doorLeaf.rotation.y = 0; this.warm.intensity = 0;
    const P = (x: number, y: number, z: number) => V(Z.x + x, y, Z.z + z);
    const t3 = lineOf("t3")!, conLogo = !["anterior", "problema", "idea"].includes(s.id) && !(s.id === "montaje" && t < t3.a + t3.d + 0.25);
    const bart = (p: THREE.Vector3, hop = 0) => this.put("adulto", p, cam, { face: conLogo ? face("B", "adulto_logo", "adulto_logo_habla") : face("B", "adulto", "adulto_habla"), hop: hop + bob("B") });
    if (s.id === "anterior") {
      this.put("adulto", P(0, 0.1, 2.0), cam, { face: "adulto_enamorado" }); this.put("canela", P(1.05, 0.1, 2.4), cam, { face: "canela_feliz", flip: true });
      this.put("max", P(-0.75, 0.1, 2.15), cam, { face: "max", hop: bob("M") });
    } else if (["gancho", "rebobina", "final", "continua"].includes(s.id)) {
      // puerta de doña Luz y Canela
      const sorpresa = (s.id === "gancho" ? t >= lineOf("t4", "gancho")!.a - 0.1 : s.id !== "rebobina" && tm >= lineOf("t4", "final")!.a - 0.1);
      this.put("luz", P(-3.0, 0.1, -5.3), cam, { face: face("E", "vecina_luz", "vecina_luz_habla") });
      this.put("canela", P(-3.55, 0.1, -5.0), cam, { face: "canela_feliz", flip: false });
      this.put("jteban", P(-2.3, 0.1, -4.4), cam, { face: sorpresa ? (talking("T", t) && Math.floor(t * 9) % 2 === 0 ? "joven_teban_habla" : "joven_teban_sorpresa") : "joven_teban" });
      this.put("jjoaco", P(-3.75, 0.1, -4.2), cam, { face: "joven_joaco_libreta" });
      bart(P(-2.95, 0.1, -3.9));
    } else if (s.id === "titulo") {
      bart(P(0, 0.1, 2.0));
    } else {
      // zona verde: problema, idea, montaje, entregas, marca
      const marca = s.id === "marca";
      if (!marca) {
        const hayVecinas = s.id === "problema" || s.id === "idea";
        if (hayVecinas) { this.put("marta", P(0.6, 0.1, 1.9), cam, { face: face("D", "vecina_marta", "vecina_marta_habla"), hop: s.id === "problema" ? Math.abs(Math.sin(t * 7)) * 0.02 : 0 });
          this.put("luz", P(1.3, 0.1, 1.5), cam, { face: face("E", "vecina_luz", "vecina_luz_habla") }); }
        const lib = s.id === "idea" && t >= lineOf("j2")!.a || s.id === "montaje" || s.id === "entregas";
        this.put("jjoaco", P(-0.5, 0.1, 1.4), cam, { face: lib ? face("J", "joven_joaco_libreta", "joven_joaco_libreta_habla") : face("J", "joven_joaco", "joven_joaco_habla") });
        this.put("jteban", P(-1.2, 0.1, 1.8), cam, { face: s.id === "entregas" ? "joven_teban_bolsas" : face("T", "joven_teban", "joven_teban_habla") });
        this.put("max", P(s.id === "entregas" ? -0.75 : 0.95, 0.1, s.id === "entregas" ? 2.15 : 2.6), cam, { face: s.id === "entregas" ? "max" : "max_flip", hop: bob("M") + (s.id === "entregas" && t > lineOf("m1")!.a ? Math.abs(Math.sin(t * 9)) * 0.04 : 0) });
        this.put("lila", P(s.id === "entregas" ? 1.45 : 2.9, 0.66, 0.75), cam, { face: talking("L", t) ? "lila_asco" : "lila", hop: bob("L") });
        if (s.id === "entregas") { const m1 = lineOf("m1")!, l2 = lineOf("l2")!;
          if (t > m1.a - 0.8) this.put("pcomida", P(-0.35, 0.1, 2.45), cam, {});
          if (t > l2.a - 0.8) this.put("parena", P(1.95, 0.66, 0.8), cam, {}); }
      }
      const salta = s.id === "idea" && talking("B", t) ? Math.abs(Math.sin(t * 12)) * 0.06 : 0;
      bart(P(0.1, 0.1, 2.6), salta);
    }

    // ---- luz: noche en la portería, día en la zona verde ----
    const Lp = noche ? { ...LIGHTS.day, az: 30, el: 40, lit: [0.62, 0.66, 0.92] as [number, number, number], shade: [0.26, 0.27, 0.42] as [number, number, number], sunI: 1.0, hemiI: 0.6, sky: "#506088", ground: "#3a3038", sunCol: "#b8c4e8", charTint: [0.85, 0.84, 0.95] as [number, number, number] }
      : LIGHTS.day;
    const K = LOOK.day;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const az = THREE.MathUtils.degToRad(Lp.az), el = THREE.MathUtils.degToRad(Lp.el);
    const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize();
    const sunDir = fwd.clone().multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize().multiplyScalar(Math.cos(el)).add(V(0, Math.sin(el), 0)).normalize();
    this.sun.color.set(Lp.sunCol); this.sun.intensity = Lp.sunI; this.hemi.color.set(Lp.sky); this.hemi.groundColor.set(Lp.ground); this.hemi.intensity = Lp.hemiI;
    const Rr = s.id === "titulo" ? 34 : 14;
    this.sun.position.copy(c.look).addScaledVector(sunDir, 240); this.sun.target.position.copy(c.look);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 520; sc.updateProjectionMatrix();
    this.sun.shadow.bias = Lp.bias; this.sun.shadow.normalBias = Lp.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...Lp.lit); TONE.uShadeCol.value.set(...Lp.shade); TONE.uShadeLift.value.set(...Lp.lift);
    TONE.uLambert.value = Lp.lambert; TONE.uSideK.value = Lp.sideK; TONE.uTerm.value = Lp.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = noche ? 0.85 : K.sat;
    CHAR.uCharTint.value.set(...Lp.charTint); CHAR.uCharShade.value = Lp.charShade; CHAR.uGrad.value = Lp.charGrad; CHAR.uBodyGrad.value = Lp.bodyGrad; CHAR.uSideTint.value.set(...Lp.sideTint);
    const su = this.skyMat.uniforms;
    if (noche) { untone("#2a3458", su.c0.value); untone("#1a2244", su.c1.value); untone("#0c1228", su.c2.value); }
    else { untone("#f3e3c4", su.c0.value); untone("#bcd8ea", su.c1.value); untone("#6a9fe0", su.c2.value); }
    this.sky.position.copy(cam.position);
    untone(noche ? "#232c48" : "#cfe0ec", this.fog.color); this.fog.near = noche ? 25 : 40; this.fog.far = noche ? 140 : 300; scene.fog = this.fog; scene.background = null;
    this.rain.visible = false;
    return c;
  }
}

export const SPRITES = Object.keys(SPR);
export const loadTextures = () => Promise.all(SPRITES.map((n) => new Promise<[string, THREE.Texture]>((res) => {
  new THREE.TextureLoader().load(staticFile(`sprites_cap06/${n}.png`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res([n, t]); });
}))).then((l) => Object.fromEntries(l) as Record<string, THREE.Texture>);
