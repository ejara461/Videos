// Bartonovela, capítulo 1, en 3D: Sevilla (Ebéjico). Escenarios a partir de las fotos de referencia de Jairo:
// la plaza con la gran ceiba y las bombillas, la iglesia amarillo claro con torre de reloj y escalera roja,
// casas de teja con puertas y zócalos rojos, la tienda de Tico, la casa de doña Rosa con corredor y la panorámica del pueblo.
// Personajes: tarjetas 2D (public/sprites_cap01) dentro del mundo 3D, mismo motor del video musical y del árbol.
import * as THREE from "three";
import { staticFile } from "remotion";
import { TONE, CHAR, twoTone, untone } from "../prueba/shade";
import { LIGHTS, LOOK } from "../prueba/lights";
import { NOINK } from "../prueba/ink";
import { ctex, rep, rng, cobbleHD } from "../prueba/paint";
import { cardShade } from "../prueba/cardshade";
import SPR from "../../sprites_cap01.json";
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
const lineOf = (k: string, shot?: string) => LINES.find((l) => l.k === k && (!shot || l.shot === shot));
export const TORMENTA = new Set(["grito", "rebobina", "titulo", "ceiba", "encuentro", "carrera", "puerta", "final"]);

// sets separados en el espacio
const HOUSE = V(220, 0, 0), PANO = V(-600, 0, -200);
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
    this.buildPlaza(); this.buildIglesia(); this.buildTienda(); this.buildCasa(); this.buildPano();
    const mk = (key: string, names: string[], blob = true) => (this.cards[key] = this.card(names, blob));
    mk("rosa", ["rosa_sonrisa", "rosa_habla", "rosa_brava", "rosa_brava_habla", "rosa_cuchara", "rosa_cuchara_habla", "rosa_maestra", "rosa_regadera"]);
    mk("joaco", ["joaco", "joaco_habla", "joaco_paraguas", "joaco_paraguas_habla", "joaco_monedas"]);
    mk("teban", ["teban", "teban_habla", "teban_cachorro", "teban_cachorro_habla", "teban_pajarito"]);
    mk("cachorro", ["cachorro_triste", "cachorro_preocupado"]);
    mk("tico", ["tico", "tico_habla"], false);
    mk("pancha", ["pancha"]); mk("gallina", ["gallina"]);
    for (const n of ["ex_campesino", "ex_senora_sombrilla", "ex_senora_canasta", "ex_senor", "ex_nina", "ex_nino"]) { mk(n, [n]); mk(n + "2", [n]); }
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
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.32, 10), lam({ color: "#C2624F" })); pot.position.set(x, 1.24, P.z + 3); pot.castShadow = true; R.add(pot);
      const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 0), lam({ color: "#4E8E40" })); pl.position.set(x, 1.55, P.z + 3); pl.castShadow = true; R.add(pl);
      for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), lam({ color: ["#F25C54", "#F7A1C4", "#F25C54", "#FFFFFF"][k] })); f.position.set(x + Math.cos(k * 1.6) * 0.22, 1.68 + (k % 2) * 0.08, P.z + 3 + Math.sin(k * 1.6) * 0.22); R.add(f); this.flowers.push(f); } }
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

  // ---------------- cámara por toma ----------------
  private camera(t: number): { pos: THREE.Vector3; look: THREE.Vector3; fov: number; focus: THREE.Vector3; cInf: number } {
    const s = shotAt(t), u = smoother((t - s.a) / Math.max(0.01, s.b - s.a));
    const L = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, u);
    const H = HOUSE, C = CEIBA, I = IGLESIA, Pn = PANO, Ti = TIENDA;
    switch (s.id) {
      case "grito": case "rebobina": return { pos: L(V(H.x, 1.75, H.z + 3.0), V(H.x, 1.72, H.z + 2.6)), look: V(H.x, 1.62, H.z + 0.6), fov: 34, focus: V(H.x, 1.6, H.z + 0.9), cInf: 14 };
      case "titulo": return { pos: L(V(C.x - 18, 14, C.z + 26), V(C.x - 12, 12, C.z + 20)), look: V(C.x, 6, C.z), fov: 46, focus: V(C.x, 5, C.z), cInf: 4 };
      case "pano": return { pos: L(V(Pn.x - 70, 22, Pn.z + 95), V(Pn.x - 40, 26, Pn.z + 70)), look: L(V(Pn.x, 14, Pn.z), V(Pn.x + 2, 16, Pn.z)), fov: 42, focus: V(Pn.x, 16, Pn.z), cInf: 2 };
      case "escuela": { if (u < 0.42) { const w = u / 0.42; return { pos: V(I.x + 9 - w * 1.5, 2.4, I.z + 28 - w * 2), look: V(I.x, 7.5, I.z - 2), fov: 46, focus: V(I.x, 6, I.z), cInf: 4 }; } const w = (u - 0.42) / 0.58; return { pos: V(I.x + 13.4 - w * 0.6, 1.5, I.z + 12 - w * 1.2), look: V(I.x + 12.2, 1.2, I.z + 7.6), fov: 40, focus: V(I.x + 12.2, 1.2, I.z + 7.6), cInf: 12 }; }
      case "corredor": return { pos: L(V(H.x - 4.6, 2.1, H.z + 7.6), V(H.x - 3.6, 1.95, H.z + 6.4)), look: V(H.x - 2.0, 1.3, H.z + 2.3), fov: 40, focus: V(H.x - 2.2, 1.2, H.z + 2.4), cInf: 10 };
      case "joaco": return { pos: L(V(H.x + 5.4, 1.25, H.z + 2.75), V(H.x + 4.9, 1.2, H.z + 2.7)), look: V(H.x + 3.0, 1.0, H.z + 2.0), fov: 42, focus: V(H.x + 3.0, 1.0, H.z + 2.1), cInf: 12 };
      case "teban": return { pos: L(V(H.x - 4.8, 0.95, H.z + 8.4), V(H.x - 5.8, 0.85, H.z + 7.6)), look: V(H.x - 6.6, 0.6, H.z + 5.0), fov: 44, focus: V(H.x - 6.8, 0.6, H.z + 5.0), cInf: 12 };
      case "tienda": return { pos: L(V(Ti.x - 4.5, 1.9, Ti.z + 3.4), V(Ti.x - 4.4, 2.1, Ti.z + 3.4)), look: V(Ti.x - 0.35, 2.3, Ti.z + 0.6), fov: 46, focus: V(Ti.x - 0.35, 1.5, Ti.z + 1.2), cInf: 12 };
      case "ceiba": return { pos: L(V(C.x - 3, 3.6, C.z + 14), V(C.x - 0.6, 0.9, C.z + 4.6)), look: L(V(C.x, 5, C.z), V(C.x + 0.2, 0.4, C.z + 2.2)), fov: 46, focus: V(C.x + 0.2, 0.3, C.z + 2.3), cInf: 10 };
      case "encuentro": {
        const tl = lineOf("t1"), jl = lineOf("j1");
        if (talking("T", t) && t > (tl?.a ?? 0)) return { pos: V(C.x + 1.6, 0.85, C.z + 4.6), look: V(C.x - 0.5, 0.75, C.z + 2.4), fov: 40, focus: V(C.x - 0.6, 0.7, C.z + 2.6), cInf: 12 };
        if (talking("J", t) && t > (jl?.a ?? 0)) return { pos: V(C.x - 2.8, 1.25, C.z + 5.4), look: V(C.x - 1.4, 1.1, C.z + 2.8), fov: 40, focus: V(C.x - 1.5, 1.0, C.z + 3.0), cInf: 12 };
        return { pos: L(V(C.x + 0.5, 1.6, C.z + 8.5), V(C.x - 0.2, 1.4, C.z + 7.5)), look: V(C.x - 0.4, 0.8, C.z + 2.6), fov: 42, focus: V(C.x - 0.4, 0.7, C.z + 2.6), cInf: 10 };
      }
      case "carrera": return { pos: L(V(Ti.x - 8, 1.7, Ti.z + 7.5), V(Ti.x - 6, 1.8, Ti.z + 6.5)), look: L(V(Ti.x - 4, 1.0, Ti.z + 1.8), V(Ti.x - 0.6, 1.5, Ti.z + 1.4)), fov: 48, focus: V(Ti.x - 2, 1.0, Ti.z + 1.8), cInf: 10 };
      case "puerta": case "final": {
        const r2 = lineOf("r2", "puerta"); const z = r2 ? t - r2.a : -1;
        if (s.id === "puerta" && z >= 0 && z < 0.55) return { pos: V(H.x, 1.72, H.z + 2.3), look: V(H.x, 1.62, H.z + 0.6), fov: 30, focus: V(H.x, 1.6, H.z + 0.9), cInf: 14 };
        if (s.id === "puerta" && z >= 0.55 && z < 1.1) return { pos: V(H.x - 0.9, 0.95, H.z + 2.6), look: V(H.x - 0.9, 0.85, H.z + 1.6), fov: 30, focus: V(H.x - 0.9, 0.85, H.z + 1.8), cInf: 14 };
        if (s.id === "puerta" && z >= 1.1 && z < 2.2) return { pos: V(H.x, 1.7, H.z + 2.6), look: V(H.x, 1.6, H.z + 0.6), fov: 32, focus: V(H.x, 1.6, H.z + 0.9), cInf: 14 };
        return { pos: L(V(H.x + 0.1, 1.45, H.z + 5.2), V(H.x, 1.42, H.z + 4.6)), look: V(H.x - 0.6, 1.1, H.z + 1.4), fov: 46, focus: V(H.x - 0.6, 1.0, H.z + 1.6), cInf: 12 };
      }
      default: return { pos: V(C.x, 6, C.z + 20), look: V(C.x, 4, C.z), fov: 46, focus: V(C.x, 4, C.z), cInf: 8 };
    }
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = shotAt(t), u = t - s.a, H = HOUSE, C = CEIBA, I = IGLESIA, Ti = TIENDA;
    Object.values(this.cards).forEach((c) => { c.mesh.visible = false; if (c.blob) c.blob.visible = false; });
    const c = this.camera(t);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.fov = c.fov; cam.near = 0.1; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const storm = TORMENTA.has(s.id);
    const step = (tt: number) => Math.abs(Math.sin(tt * 8)) * 0.05, sway = (tt: number, k = 1) => Math.sin(tt * 1.6 + k) * 0.03;
    const face = (who: string, base: string, habla: string) => (talking(who, t) && Math.floor(t * 9) % 2 === 0 ? habla : base);
    // copa de la ceiba al viento y bombillas
    this.canopy.rotation.z = Math.sin(t * (storm ? 1.6 : 0.6)) * (storm ? 0.015 : 0.005);
    for (let i = 0; i < this.bulbCols.length; i++) this.bulbs.setColorAt(i, this.bulbCols[i].clone().multiplyScalar(storm ? 1.6 + 0.6 * Math.sin(t * 3 + i) : 1.1));
    if (this.bulbs.instanceColor) this.bulbs.instanceColor.needsUpdate = true;
    this.doorLeaf.rotation.y = 0; this.warm.intensity = 0;

    // ---- personajes y extras por toma ----
    if (s.id === "grito" || s.id === "rebobina") {
      this.doorLeaf.rotation.y = -1.9; this.warm.intensity = 4; this.warm.position.set(H.x, 1.8, H.z - 0.5);
      this.put("rosa", V(H.x, 0.3, H.z + 0.95), cam, { face: s.id === "grito" ? face("R", "rosa_cuchara", "rosa_cuchara_habla") : "rosa_cuchara" });
    } else if (s.id === "escuela") {
      this.put("rosa", V(I.x + 12.2, 0, I.z + 7.6), cam, { face: "rosa_maestra" });
      const kids: [string, number][] = [["ex_nina", 0], ["ex_nino", 0.7], ["ex_nina2", 1.4], ["ex_nino2", 2.1]];
      kids.forEach(([k, d], i) => { const p = clamp01((u - d) / 4); this.put(k, V(lerp(I.x + 4 + i * 0.5, I.x + 11.4, p), 0, lerp(I.z + 11 + i * 0.6, I.z + 7.4, p)), cam, { hop: p < 1 ? step(t + i) : 0, flip: false }); });
      this.put("ex_senora_sombrilla", V(I.x - 3, 0, I.z + 9), cam, { hop: step(t) * 0.5 });
      this.put("ex_campesino", V(I.x + 2, 0, I.z + 12), cam, { tilt: sway(t) });
    } else if (s.id === "corredor") {
      this.put("rosa", V(H.x - 2.2, 0.3, H.z + 2.4), cam, { face: "rosa_regadera", yaw: 0.3 });
    } else if (s.id === "joaco") {
      this.put("joaco", V(H.x + 3.0, 0.3, H.z + 2.1), cam, { face: "joaco_monedas" });
    } else if (s.id === "teban") {
      this.put("teban", V(H.x - 6.8, 0, H.z + 5.0), cam, { face: "teban_pajarito" });
      const gp = Math.sin(u * 1.2) * 0.3; this.put("gallina", V(H.x - 5.9 + gp, 0, H.z + 5.5), cam, { hop: Math.abs(Math.sin(u * 5)) * 0.04, tilt: Math.sin(u * 5) * 0.08 });
    } else if (s.id === "tienda" || s.id === "carrera") {
      this.put("tico", V(Ti.x - 0.35, 1.0, Ti.z + 1.2), cam, { face: face("C", "tico", "tico_habla"), yaw: -Math.PI / 2 + 0.25, scale: 1.7 });
      if (s.id === "tienda") { this.put("ex_senora_canasta", V(Ti.x - 3 + u * 0.4, 0, Ti.z + 3.5), cam, { hop: step(t) * 0.6 }); this.put("ex_senor", V(Ti.x - 2.2, 0, Ti.z - 1.5), cam, { tilt: sway(t) }); }
      else { const p = smoother(clamp01(u / Math.max(1, (s.b - s.a) * 0.7))); const x = lerp(Ti.x - 7, Ti.x - 1.6, p);
        this.put("teban", V(x, 0, Ti.z + 1.9), cam, { face: "teban_cachorro", hop: step(t * 1.4) * 2 }); this.put("joaco", V(x - 1.4, 0, Ti.z + 2.4), cam, { face: "joaco_paraguas", hop: step(t * 1.4 + 0.3) * 2 });
        this.put("ex_senora_sombrilla2", V(Ti.x - 4, 0, Ti.z - 2), cam, {}); }
    } else if (s.id === "ceiba") {
      this.put("cachorro", V(C.x + 0.2, 0, C.z + 2.2), cam, { face: "cachorro_triste", hop: Math.sin(t * 50) * 0.004 });
      this.put("pancha", V(C.x + 9, 0, C.z + 9), cam, {});
    } else if (s.id === "encuentro") {
      const t1 = lineOf("t1"), j1 = lineOf("j1"); const enter = smoother(clamp01((t - s.a) / 0.9)); const jent = j1 ? smoother(clamp01((t - (j1.a - 1.2)) / 1.0)) : 1;
      this.put("cachorro", V(C.x + 0.2, 0, C.z + 2.2), cam, { face: t1 && t > t1.a + 2 ? "cachorro_preocupado" : "cachorro_triste", hop: Math.sin(t * 50) * 0.004 });
      this.put("teban", V(lerp(C.x - 3, C.x - 0.6, enter), 0, C.z + 2.6), cam, { face: face("T", "teban", "teban_habla"), hop: enter < 1 ? step(t) * 2 : 0 });
      if (j1 && t > j1.a - 1.2) this.put("joaco", V(lerp(C.x - 4.5, C.x - 1.5, jent), 0, C.z + 3.0), cam, { face: face("J", "joaco_paraguas", "joaco_paraguas_habla"), hop: jent < 1 ? step(t) * 2 : 0 });
      this.put("pancha", V(C.x + 9, 0, C.z + 9), cam, {});
    } else if (s.id === "puerta" || s.id === "final") {
      const r1 = lineOf("r1"); const open = r1 ? smoother(clamp01((t - (r1.a - 0.7)) / 0.6)) : 1;
      this.doorLeaf.rotation.y = -1.9 * (s.id === "final" ? 1 : open); this.warm.intensity = 4 * (s.id === "final" ? 1 : open); this.warm.position.set(H.x, 1.8, H.z - 0.5);
      const r2 = lineOf("r2", "puerta"); const brava = s.id === "final" || (r2 && t > r2.a - 0.3);
      this.put("rosa", V(H.x, 0.3, H.z + 0.95), cam, { face: brava ? face("R", "rosa_cuchara", "rosa_cuchara_habla") : face("R", "rosa_brava", "rosa_brava_habla") });
      this.put("teban", V(H.x - 0.9, 0.3, H.z + 2.0), cam, { face: face("T", "teban_cachorro", "teban_cachorro_habla") });
      this.put("joaco", V(H.x - 2.0, 0.3, H.z + 2.4), cam, { face: "joaco_paraguas" });
    }

    // ---- luz: día de mañana o aguacero (sol relativo a la cámara, como en el motor) ----
    const Lp = storm ? { ...LIGHTS.day, lit: [0.85, 0.88, 0.95] as [number, number, number], shade: [0.32, 0.34, 0.42] as [number, number, number], sunI: 1.1, hemiI: 0.8, sky: "#9aa6b8", ground: "#5a5048", sunCol: "#d8e0ec" } : LIGHTS.day;
    const K = LOOK.day;
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const az = THREE.MathUtils.degToRad(Lp.az), el = THREE.MathUtils.degToRad(Lp.el);
    const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize();
    const sunDir = fwd.clone().multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize().multiplyScalar(Math.cos(el)).add(V(0, Math.sin(el), 0)).normalize();
    this.sun.color.set(Lp.sunCol); this.sun.intensity = Lp.sunI; this.hemi.color.set(Lp.sky); this.hemi.groundColor.set(Lp.ground); this.hemi.intensity = Lp.hemiI;
    const Rr = s.id === "pano" ? 90 : s.id === "titulo" || s.id === "escuela" ? 34 : 16;
    this.sun.position.copy(c.look).addScaledVector(sunDir, 240); this.sun.target.position.copy(c.look);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 520; sc.updateProjectionMatrix();
    this.sun.shadow.bias = Lp.bias; this.sun.shadow.normalBias = Lp.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...Lp.lit); TONE.uShadeCol.value.set(...Lp.shade); TONE.uShadeLift.value.set(...Lp.lift);
    TONE.uLambert.value = Lp.lambert; TONE.uSideK.value = Lp.sideK; TONE.uTerm.value = Lp.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = storm ? 0.8 : K.sat;
    CHAR.uCharTint.value.set(...(storm ? [0.86, 0.9, 1.0] as [number, number, number] : Lp.charTint)); CHAR.uCharShade.value = Lp.charShade; CHAR.uGrad.value = Lp.charGrad; CHAR.uBodyGrad.value = Lp.bodyGrad; CHAR.uSideTint.value.set(...Lp.sideTint);
    const su = this.skyMat.uniforms;
    if (storm) { untone("#7c8794", su.c0.value); untone("#5b6574", su.c1.value); untone("#3a4250", su.c2.value); }
    else { untone("#f3e3c4", su.c0.value); untone("#bcd8ea", su.c1.value); untone("#6a9fe0", su.c2.value); }
    this.sky.position.copy(cam.position);
    untone(storm ? "#8a94a0" : (s.id === "pano" ? "#dfe8ee" : "#cfe0ec"), this.fog.color); this.fog.near = storm ? 12 : (s.id === "pano" ? 60 : 40); this.fog.far = storm ? 90 : (s.id === "pano" ? 420 : 300); scene.fog = this.fog; scene.background = null;
    // lluvia alrededor de la cámara
    this.rain.visible = storm && s.id !== "titulo";
    if (this.rain.visible) { const m = new THREE.Matrix4(); for (let i = 0; i < 900; i++) { const x = cam.position.x + (((i * 97) % 200) / 10 - 10), z = cam.position.z + (((i * 53) % 200) / 10 - 14), y = cam.position.y + 6 - ((t * 9 + i * 0.137) % 1) * 10; m.makeTranslation(x, y, z); this.rain.setMatrixAt(i, m); } this.rain.instanceMatrix.needsUpdate = true; }
    void I;
    return c;
  }
}

export const SPRITES = Object.keys(SPR);
export const loadTextures = () => Promise.all(SPRITES.map((n) => new Promise<[string, THREE.Texture]>((res) => {
  new THREE.TextureLoader().load(staticFile(`sprites_cap01/${n}.png`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res([n, t]); });
}))).then((l) => Object.fromEntries(l) as Record<string, THREE.Texture>);
