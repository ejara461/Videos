// Short "Lila y el árbol de Navidad" en 3D (personajes 2D en un mundo 3D, mismo motor del video musical).
// Una sala de noche con el árbol, luces, adornos, escarcha y cables. Tiempos ajustados a la voz (voz_arbol_elevenlabs.mp3, +0.3 s).
import * as THREE from "three";
import { staticFile } from "remotion";
import { TONE, CHAR, twoTone, untone } from "../prueba/shade";
import { LIGHTS, LOOK } from "../prueba/lights";
import { NOINK } from "../prueba/ink";
import { ctex, rep, rng, planksHD } from "../prueba/paint";
import { cardShade } from "../prueba/cardshade";
import SPR from "../../sprites.json";

export const FPS = 30;
export const DUR = 61.5;
export const TOTAL = Math.round(DUR * FPS);
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smoother = (x: number) => { const u = clamp01(x); return u * u * u * (u * (u * 6 - 15) + 10); };
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const lam = (o: THREE.MeshLambertMaterialParameters) => twoTone(new THREE.MeshLambertMaterial(o));

export type Shot = { id: string; a: number; b: number };
export const SHOTS: Shot[] = [
  { id: "intro", a: 0, b: 4.6 },
  { id: "mira", a: 4.6, b: 8.3 },
  { id: "trepa", a: 8.3, b: 13.9 },
  { id: "escarcha", a: 13.9, b: 18.6 },
  { id: "abre", a: 18.6, b: 23.4 },
  { id: "base", a: 23.4, b: 28.6 },
  { id: "adornos", a: 28.6, b: 33.2 },
  { id: "cables", a: 33.2, b: 42.6 },
  { id: "nota", a: 42.6, b: 48.1 },
  { id: "final", a: 48.1, b: 51.4 },
  { id: "cierre", a: 51.4, b: DUR },
];
export const shotAt = (t: number) => SHOTS.find((s) => t >= s.a && t < s.b) ?? SHOTS[SHOTS.length - 1];

// luz de interior de noche: lámpara cálida + relleno azulado (sobre el preset "golden" del motor)
const NOCHE = { ...LIGHTS.golden, az: 70, el: 32, lit: [1.35, 1.0, 0.72] as [number, number, number], shade: [0.2, 0.2, 0.34] as [number, number, number], lift: [0.05, 0.06, 0.14] as [number, number, number],
  charTint: [1.0, 0.9, 0.82] as [number, number, number], fog: "#1a2433", fogNear: 40, fogFar: 200, sunCol: "#ffd7a8", sunI: 2.2, sky: "#b8c6e8", ground: "#6a5040", hemiI: 0.45 };
const TREE = V(1.3, 0, -2.4);           // pie del árbol
const LUCES = ["#ff5a4a", "#ffd25a", "#5ad7ff", "#ff8ad0", "#8cff7a"];

type Card = { mesh: THREE.Mesh; blob: THREE.Mesh | null; tex: Record<string, THREE.Texture>; w: number; h: number };
export class World {
  root = new THREE.Group();
  private sun = new THREE.DirectionalLight("#ffd7a8", 2.2);
  private hemi = new THREE.HemisphereLight("#b8c6e8", "#6a5040", 0.45);
  private glow = new THREE.PointLight("#ffcf8a", 6, 7, 1.6);
  private fog = new THREE.Fog("#1a2433", 40, 200);
  private T: Record<string, THREE.Texture>;
  private cards: Record<string, Card> = {};
  private tree = new THREE.Group();
  private bulbs: THREE.InstancedMesh; private bulbCol: THREE.Color[] = [];
  private star: THREE.Mesh;
  private glass: THREE.Mesh[] = []; private soft: THREE.Mesh[] = [];
  private fallBall: THREE.Mesh;
  private shards: THREE.InstancedMesh;
  private tinsel: THREE.Mesh; private tinselLila: THREE.Mesh;
  private cableLoose: THREE.Mesh; private cableTidy: THREE.Group;
  private base: THREE.Mesh; private strap: THREE.Mesh; private gifts: THREE.Mesh[] = [];

  constructor(tex: Record<string, THREE.Texture>) {
    this.T = tex;
    const R = this.root;
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(4096, 4096);
    R.add(this.sun, this.sun.target, this.hemi, this.glow);
    this.buildSala();
    this.buildTree();
    const mk = (key: string, names: string[], blob = true) => this.cards[key] = this.card(names, blob);
    mk("lila", ["lila_feliz", "lila_neutral"]);
    mk("bartolo", ["bartolo_caja", "bartolo_feliz"]);
    // vidrios rotos
    this.shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.05), new THREE.MeshBasicMaterial({ color: new THREE.Color("#d8f2ff").multiplyScalar(1.4), fog: false }), 40);
    this.shards.layers.set(NOINK); this.shards.frustumCulled = false; this.shards.visible = false; R.add(this.shards);
  }

  private card(names: string[], blob: boolean): Card {
    const s0 = (SPR as Record<string, { w: number; h: number }>)[names[0]];
    const geo = new THREE.PlaneGeometry(s0.w, s0.h); geo.translate(0, s0.h / 2, 0);
    const tex: Record<string, THREE.Texture> = {}; names.forEach((n) => (tex[n] = this.T[n]));
    const mat = cardShade(new THREE.MeshLambertMaterial({ map: tex[names[0]], alphaTest: 0.5, side: THREE.DoubleSide }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex[names[0]], alphaTest: 0.5, side: THREE.DoubleSide });
    mesh.receiveShadow = true; mesh.castShadow = true; mesh.layers.set(NOINK); mesh.renderOrder = 1; mesh.visible = false; this.root.add(mesh);
    let b: THREE.Mesh | null = null;
    if (blob) {
      const bt = ctex("blob", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(0,0,0,.45)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
      b = new THREE.Mesh(new THREE.PlaneGeometry(s0.w * 1.05, s0.w * 0.4), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, fog: false }));
      b.rotation.x = -Math.PI / 2; b.layers.set(NOINK); b.visible = false; this.root.add(b);
    }
    return { mesh, blob: b, tex, w: s0.w, h: s0.h };
  }
  private put(key: string, p: THREE.Vector3, cam: THREE.Camera, o: { face?: string; yaw?: number; tilt?: number; sq?: number; scale?: number; hop?: number; blob?: boolean } = {}) {
    const c = this.cards[key]; c.mesh.visible = true;
    if (o.face && c.tex[o.face]) { const m = c.mesh.material as THREE.MeshLambertMaterial; if (m.map !== c.tex[o.face]) { m.map = c.tex[o.face]; (c.mesh.customDepthMaterial as THREE.MeshDepthMaterial).map = c.tex[o.face]; } }
    c.mesh.position.set(p.x, p.y + (o.hop ?? 0), p.z);
    const yaw = o.yaw ?? Math.atan2(cam.position.x - p.x, cam.position.z - p.z);
    c.mesh.rotation.set(0, yaw, o.tilt ?? 0);
    const k = o.scale ?? 1, sq = o.sq ?? 0; c.mesh.scale.set(k * (1 + sq * 0.5), k * (1 - sq), k);
    if (c.blob && o.blob !== false) { c.blob.visible = true; c.blob.position.set(p.x, 0.02, p.z); c.blob.scale.setScalar(k * (1 - (o.hop ?? 0) * 1.5)); }
  }

  private buildSala() {
    const R = this.root;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), lam({ map: rep(planksHD(), 3, 2.6) })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; R.add(floor);
    const wallTex = ctex("paredNav", 512, 512, (g, r) => { g.fillStyle = "#e9dcc6"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? "rgba(194,98,79,.10)" : "rgba(47,143,141,.07)"; g.fillRect(i * 32, 0, 32, 512); } });
    const wallM = lam({ map: rep(wallTex, 3, 1) });
    const back = new THREE.Mesh(new THREE.BoxGeometry(14, 4.2, 0.3), wallM); back.position.set(0, 2.1, -4.5); back.receiveShadow = true; R.add(back);
    const left = new THREE.Mesh(new THREE.BoxGeometry(0.3, 4.2, 12), wallM); left.position.set(-5, 2.1, 1); left.receiveShadow = true; R.add(left);
    const zoc = lam({ color: "#8a5a3c" });
    const z1 = new THREE.Mesh(new THREE.BoxGeometry(14, 0.16, 0.06), zoc); z1.position.set(0, 0.08, -4.33); R.add(z1);
    // ventana de noche con estrellas
    const noche = ctex("ventanaNoche", 512, 340, (g, r) => { const gr = g.createLinearGradient(0, 0, 0, 340); gr.addColorStop(0, "#0b1424"); gr.addColorStop(1, "#22385a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 340);
      for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255," + (0.4 + r() * 0.6) + ")"; g.fillRect(r() * 512, r() * 200, 2, 2); }
      g.fillStyle = "#13233a"; for (let i = 0; i < 6; i++) { const h = 80 + r() * 120; g.fillRect(i * 88, 340 - h, 70, h); g.fillStyle = "#ffd25a"; for (let k = 0; k < 6; k++) if (r() < 0.5) g.fillRect(i * 88 + 10 + (k % 3) * 20, 340 - h + 14 + Math.floor(k / 3) * 26, 10, 12); g.fillStyle = "#13233a"; } });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.75), new THREE.MeshBasicMaterial({ map: noche, fog: false })); win.position.set(-1.9, 2.3, -4.34); win.layers.set(NOINK); R.add(win);
    const frameM = lam({ color: "#f4f0e8" });
    for (const [w, h, x, y] of [[2.9, 0.14, 0, 0.9], [2.9, 0.14, 0, -0.9], [0.14, 1.95, -1.37, 0], [0.14, 1.95, 1.37, 0], [0.08, 1.75, 0, 0]]) { const f = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.1), frameM); f.position.set(-1.9 + x, 2.3 + y, -4.3); R.add(f); }
    // guirnalda de luces en la ventana
    // sofá, alfombra, regalos, lámpara
    const sofaM = lam({ color: "#2F8F8D" }), sofaL = lam({ color: "#3BA3A0" });
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 3.2), sofaM); s1.position.set(-4.3, 0.42, 0.6); s1.castShadow = true; s1.receiveShadow = true; R.add(s1);
    const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.0, 3.2), sofaL); s2.position.set(-4.75, 1.1, 0.6); s2.castShadow = true; R.add(s2);
    const rug = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.03, 40), lam({ color: "#C2624F" })); rug.position.set(0.4, 0.015, -0.6); rug.receiveShadow = true; R.add(rug);
    const r = rng(5), gc = ["#C2624F", "#2F8F8D", "#E3A93B", "#8E6BB0", "#F4DBB9"];
    for (let i = 0; i < 5; i++) {
      const w = 0.35 + r() * 0.25, h = 0.25 + r() * 0.25;
      const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), lam({ color: gc[i] })); box.position.set(TREE.x - 0.9 + i * 0.42, h / 2 + 0.24, TREE.z + 0.75 + (i % 2) * 0.25); box.rotation.y = r(); box.castShadow = true; box.receiveShadow = true; R.add(box); this.gifts.push(box);
      const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, 0.06), lam({ color: i === 4 ? "#C2624F" : "#F4DBB9" })); rib.position.copy(box.position); rib.rotation.y = box.rotation.y; R.add(rib); this.gifts.push(rib);
    }
    const tomas = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.04), lam({ color: "#f4f0e8" })); tomas.position.set(3.4, 0.35, -4.33); R.add(tomas);
    this.base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.24, 32), lam({ color: "#E3A93B" })); this.base.position.set(TREE.x, 0.12, TREE.z); this.base.castShadow = true; this.base.receiveShadow = true; R.add(this.base);
    // cable suelto (del árbol al tomacorriente, cruzando el piso) y cable recogido (pegado a la pared en canaleta)
    const loose = new THREE.CatmullRomCurve3([V(TREE.x + 0.3, 0.05, TREE.z + 0.3), V(TREE.x + 0.9, 0.03, TREE.z + 1.4), V(2.8, 0.03, -1.2), V(3.6, 0.03, -2.6), V(3.4, 0.25, -4.28)]);
    this.cableLoose = new THREE.Mesh(new THREE.TubeGeometry(loose, 60, 0.025, 8), lam({ color: "#2b3640" })); this.cableLoose.castShadow = true; R.add(this.cableLoose);
    this.cableTidy = new THREE.Group();
    const can = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.08), lam({ color: "#f4f0e8" })); can.position.set(2.4, 0.06, -4.28); this.cableTidy.add(can);
    const can2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.7), lam({ color: "#f4f0e8" })); can2.position.set(TREE.x + 0.1, 0.06, -3.45); this.cableTidy.add(can2);
    this.cableTidy.visible = false; R.add(this.cableTidy);
    // correa a la pared
    const sc = new THREE.LineCurve3(V(TREE.x, 2.55, TREE.z), V(TREE.x, 2.6, -4.33));
    this.strap = new THREE.Mesh(new THREE.TubeGeometry(sc, 4, 0.02, 6), lam({ color: "#E3A93B" })); this.strap.visible = false; R.add(this.strap);
  }

  private buildTree() {
    const R = this.root, G = this.tree;
    G.position.copy(TREE); R.add(G);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.8, 10), lam({ color: "#6b4630" })); trunk.position.y = 0.4; trunk.castShadow = true; G.add(trunk);
    const greens = ["#2f7d4f", "#358a57", "#3c9660", "#43a066"];
    const tiers: [number, number, number][] = [[1.05, 1.0, 0.65], [0.85, 0.9, 1.2], [0.64, 0.8, 1.7], [0.42, 0.7, 2.15]];
    tiers.forEach(([rad, h, y], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 28, 1), lam({ color: greens[i] })); c.position.y = y; c.castShadow = true; c.receiveShadow = true; G.add(c); });
    // estrella
    const sh = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.08 : 0.19; i ? sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    this.star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd25a").multiplyScalar(2.2), fog: false }));
    this.star.position.set(0, 2.62, -0.02); this.star.layers.set(NOINK); G.add(this.star);
    // luces en espiral
    const N = 70; this.bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ fog: false }), N);
    const m = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const p = i / N, y = 0.25 + p * 2.15, rad = lerp(1.0, 0.12, p) * 0.98, a = p * Math.PI * 2 * 5.5;
      m.makeTranslation(Math.cos(a) * rad, y, Math.sin(a) * rad); this.bulbs.setMatrixAt(i, m);
      this.bulbCol.push(new THREE.Color(LUCES[i % LUCES.length])); this.bulbs.setColorAt(i, this.bulbCol[i]);
    }
    this.bulbs.layers.set(NOINK); G.add(this.bulbs);
    // adornos: abajo irrompibles (fieltro mate, estrellas y cubos), arriba bolas de vidrio brillantes
    const softCols = ["#C2624F", "#F4DBB9", "#E3A93B", "#2F8F8D"];
    for (let i = 0; i < 8; i++) {
      const a = i * 0.8 + 0.3, y = 0.4 + (i % 2) * 0.32, rad = (y < 0.6 ? 0.92 : 0.78);
      const o = new THREE.Mesh(i % 2 ? new THREE.BoxGeometry(0.12, 0.12, 0.12) : new THREE.OctahedronGeometry(0.09), lam({ color: softCols[i % 4] }));
      o.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); o.rotation.set(0.3, a, 0.2); o.castShadow = true; G.add(o); this.soft.push(o);
    }
    const glassCols = ["#ff6a5a", "#5ad7ff", "#ffd25a", "#c08aff", "#ff8ad0"];
    for (let i = 0; i < 9; i++) {
      const a = i * 1.1, y = 1.25 + (i % 3) * 0.3, rad = lerp(0.82, 0.38, (y - 1.2) / 0.9);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshPhongMaterial({ color: glassCols[i % 5], shininess: 120, specular: new THREE.Color("#ffffff") }));
      b.position.set(Math.cos(a) * rad, y, Math.sin(a) * rad); b.castShadow = true; G.add(b); this.glass.push(b);
    }
    // bola de vidrio baja (la que se cae), al frente
    this.fallBall = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshPhongMaterial({ color: "#5ad7ff", shininess: 120, specular: new THREE.Color("#ffffff") }));
    this.fallBall.castShadow = true; R.add(this.fallBall);
    // escarcha: guirnalda plateada en espiral baja + una tira suelta para Lila
    const pts: THREE.Vector3[] = []; for (let i = 0; i <= 80; i++) { const p = i / 80, a = p * Math.PI * 2 * 1.6 + 1, y = 0.35 + p * 0.85, rad = lerp(1.0, 0.72, p) + 0.04; pts.push(V(Math.cos(a) * rad, y + Math.sin(i * 1.7) * 0.02, Math.sin(a) * rad)); }
    const silver = new THREE.MeshPhongMaterial({ color: "#dfe6ee", shininess: 90, specular: new THREE.Color("#ffffff"), emissive: new THREE.Color("#3a4250") });
    this.tinsel = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.03, 6), silver); G.add(this.tinsel);
    G.children.forEach((ch) => { if (ch !== trunk) ch.position.y += 0.25; });
    const lp: THREE.Vector3[] = []; for (let i = 0; i <= 30; i++) { const p = i / 30; lp.push(V(lerp(-0.45, 0.45, p), 0.03 + Math.abs(Math.sin(p * 9)) * 0.06, Math.sin(p * 7) * 0.08)); }
    this.tinselLila = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lp), 60, 0.025, 6), silver); this.tinselLila.visible = false; R.add(this.tinselLila);
  }

  private camera(t: number): { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll: number; focus: THREE.Vector3; cInf: number } {
    const s = shotAt(t), u = smoother((t - s.a) / (s.b - s.a));
    const L = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, u);
    const T = TREE;
    switch (s.id) {
      case "intro": return { pos: L(V(-1.2, 1.9, 5.2), V(-0.2, 1.6, 3.2)), look: L(V(0.6, 1.2, -2.4), V(0.9, 1.1, -2.2)), fov: 48, roll: 0, focus: V(T.x, 1.1, T.z), cInf: 8 };
      case "mira": return { pos: L(V(T.x - 1.5, 0.45, T.z + 3.6), V(T.x - 1.2, 0.4, T.z + 3.1)), look: L(V(T.x - 0.3, 1.2, T.z), V(T.x - 0.2, 1.5, T.z)), fov: 54, roll: THREE.MathUtils.degToRad(-3), focus: V(T.x - 0.8, 0.5, T.z + 1.8), cInf: 10 };
      case "trepa": return { pos: L(V(T.x - 0.8, 1.5, T.z + 4.4), V(T.x - 0.5, 1.6, T.z + 3.9)), look: L(V(T.x - 0.1, 0.9, T.z), V(T.x - 0.1, 1.0, T.z)), fov: 50, roll: 0, focus: V(T.x, 1.0, T.z + 0.9), cInf: 10 };
      case "escarcha": return { pos: L(V(T.x + 0.1, 0.95, T.z + 4.0), V(T.x + 0.4, 0.8, T.z + 3.5)), look: V(T.x + 0.4, 0.35, T.z + 1.9), fov: 48, roll: 0, focus: V(T.x + 0.4, 0.3, T.z + 1.9), cInf: 12 };
      case "abre": return { pos: L(V(T.x - 0.8, 1.2, T.z + 3.0), V(-1.6, 2.3, 4.6)), look: L(V(T.x, 0.9, T.z), V(0.6, 1.1, -2.4)), fov: 48, roll: 0, focus: V(T.x, 1.0, T.z), cInf: 6 };
      case "base": { const w = smoother(seg(t, 26.0, 28.3)); const Lw = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().lerp(b, w); return { pos: Lw(V(T.x - 0.6 + 0.2 * u, 0.32, T.z + 2.3), V(T.x - 1.7, 2.0, T.z + 2.3)), look: Lw(V(T.x, 0.2, T.z), V(T.x, 2.3, T.z - 1.0)), fov: 50, roll: 0, focus: V(T.x, 0.6, T.z), cInf: 8 }; }
      case "adornos": return { pos: L(V(T.x + 0.6, 0.8, T.z + 2.6), V(T.x - 0.2, 1.5, T.z + 2.9)), look: L(V(T.x, 0.6, T.z), V(T.x, 1.4, T.z)), fov: 46, roll: 0, focus: V(T.x, 1.0, T.z + 0.6), cInf: 9 };
      case "cables": { const a = lerp(-0.25, 0.35, u); return { pos: V(T.x + 0.6 + Math.sin(a) * 4.0, 1.4 + 0.3 * u, T.z + Math.cos(a) * 4.0), look: V(T.x + 0.6, 0.5, T.z - 0.3), fov: 50, roll: 0, focus: V(T.x + 0.4, 0.5, T.z), cInf: 8 }; }
      case "nota": return { pos: L(V(T.x - 0.4, 1.2, T.z + 4.2), V(T.x - 0.2, 1.3, T.z + 3.8)), look: V(T.x, 1.2, T.z), fov: 46, roll: 0, focus: V(T.x, 1.2, T.z), cInf: 14 };
      case "final": { const a = lerp(-0.35, 0.2, u); return { pos: V(T.x + Math.sin(a) * 3.0, 0.8 + 0.2 * u, T.z + Math.cos(a) * 3.0), look: V(T.x, 0.7, T.z + 0.4), fov: 48, roll: 0, focus: V(T.x - 0.2, 0.4, T.z + 1.1), cInf: 10 }; }
      default: return { pos: V(T.x, 1.3, T.z + 4), look: V(T.x, 1.2, T.z), fov: 46, roll: 0, focus: V(T.x, 1.2, T.z), cInf: 14 };
    }
  }

  update(t: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = shotAt(t), u = t - s.a, Lp = NOCHE, K = LOOK.golden, T = TREE;
    Object.values(this.cards).forEach((c) => { c.mesh.visible = false; if (c.blob) c.blob.visible = false; });
    const c = this.camera(t);
    cam.position.copy(c.pos); cam.up.set(0, 1, 0); cam.lookAt(c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 300; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    const hopL = (tt: number) => Math.abs(Math.sin(tt * 6)) * 0.04;

    // estado del árbol por toma
    const seguro = t >= 23.4;
    let tilt = 0, lightsOn = 1;
    if (s.id === "trepa") tilt = Math.sin(seg(u, 1.4, 3.2) * Math.PI) * 0.16 * (1 - seg(u, 3.2, 4.5));
    if (s.id === "cables") lightsOn = 1 - seg(u, 7.4, 7.9);
    this.tree.rotation.set(0, 0, -tilt);
    this.base.scale.setScalar(seguro ? 1.25 : 0.75); this.base.position.y = seguro ? 0.15 : 0.09;
    this.strap.visible = seguro && s.id !== "cierre";
    this.gifts.forEach((g) => (g.visible = s.id !== "base"));
    this.glass.forEach((g) => (g.visible = true));
    this.soft.forEach((g) => (g.visible = seguro));
    // bola que cae (antes del cambio) / ya no está (después)
    this.fallBall.visible = false; this.shards.visible = false;
    if (t < 23.4) {
      const bx = T.x - 0.55, bz = T.z + 0.78, by0 = 0.87;
      if (t < 8.3 + 3.0) { this.fallBall.visible = true; const p = s.id === "trepa" ? seg(u, 2.2, 3.0) : 0; this.fallBall.position.set(bx - p * 0.2, lerp(by0, 0.09, p * p), bz + p * 0.25); }
      if (t >= 8.3 + 3.0) this.shardsAt(t - (8.3 + 3.0), V(bx - 0.2, 0.02, bz + 0.25));
    }
    // escarcha
    const quitar = s.id === "cables" ? seg(u, 0.2, 1.4) : (seguro ? 1 : 0);
    this.tinsel.visible = quitar < 1; this.tinsel.scale.setScalar(1 - quitar * 0.999);
    this.tinselLila.visible = s.id === "escarcha";
    // cables
    this.cableLoose.visible = !(s.id === "cables" && u > 2.6) && !(t >= 42.6);
    this.cableTidy.visible = (s.id === "cables" && u > 2.6) || t >= 42.6;
    // luces que titilan
    for (let i = 0; i < this.bulbCol.length; i++) {
      const k = (0.55 + 0.45 * Math.max(0, Math.sin(t * 3.1 + i * 1.7))) * 3.0 * lightsOn + 0.15 * (1 - lightsOn);
      this.bulbs.setColorAt(i, this.bulbCol[i].clone().multiplyScalar(k));
    }
    if (this.bulbs.instanceColor) this.bulbs.instanceColor.needsUpdate = true;
    (this.star.material as THREE.MeshBasicMaterial).color.set("#ffd25a").multiplyScalar(lerp(0.4, 2.2 + 0.4 * Math.sin(t * 2), lightsOn));
    this.glow.intensity = 5 * lightsOn + 0.5; this.glow.position.set(T.x, 1.3, T.z + 0.6);

    // personajes
    if (s.id === "intro") {
      const p = smoother(seg(u, 0.2, 2.2));
      this.put("bartolo", V(lerp(-2.6, -0.6, p), 0.0, -0.5), cam, { face: "bartolo_caja", hop: p < 1 ? hopL(t) : 0 });
      this.put("lila", V(T.x - 1.0, 0.0, T.z + 1.3), cam, { face: "lila_neutral" });
    } else if (s.id === "mira") {
      this.put("lila", V(T.x - 0.8, 0.0, T.z + 1.8), cam, { face: u > 1.2 ? "lila_feliz" : "lila_neutral", hop: u > 1.2 ? hopL(t * 1.4) : 0 });
    } else if (s.id === "trepa") {
      const up = smoother(seg(u, 0.3, 1.8));
      const fall = seg(u, 3.4, 4.2);
      const y = lerp(0, 1.05, up) * (1 - fall), x = T.x - 0.1 - fall * 0.7, z = T.z + 0.95 - up * 0.15 + fall * 0.5;
      this.put("lila", V(x, y, z), cam, { face: "lila_feliz", tilt: -tilt * 1.5 + (up > 0 && up < 1 ? Math.sin(t * 12) * 0.08 : 0), scale: 0.85, blob: y < 0.1 });
    } else if (s.id === "escarcha") {
      const chew = u > 2.0 ? Math.abs(Math.sin(t * 14)) * 0.03 : 0;
      const lx = lerp(T.x + 0.05, T.x + 0.45, smoother(seg(u, 2.0, 2.8)));
      this.put("lila", V(lx, 0.0, T.z + 1.95), cam, { face: "lila_feliz", hop: chew, tilt: Math.sin(t * 5) * 0.05 });
      this.tinselLila.position.set(T.x + 0.15, 0, T.z + 2.2); this.tinselLila.rotation.y = 0.3;
    } else if (s.id === "abre") {
      this.put("lila", V(T.x - 1.0, 0.0, T.z + 1.4), cam, { face: "lila_neutral" });
    } else if (s.id === "base" || s.id === "adornos") {
      this.put("lila", V(T.x + 1.4, 0.0, T.z + 1.4), cam, { face: "lila_neutral" });
    } else if (s.id === "cables") {
      this.put("lila", V(T.x - 1.1, 0.0, T.z + 1.3), cam, { face: u > 3.0 ? "lila_feliz" : "lila_neutral" });
    } else if (s.id === "nota" || s.id === "final" || s.id === "cierre") {
      this.put("lila", V(T.x - 0.25, 0.0, T.z + 1.15), cam, { face: "lila_feliz", hop: s.id === "final" ? hopL(t * 0.8) * 0.5 : 0 });
    }
    if (s.id === "final" || s.id === "nota") lightsOn = 1;

    // ---- luz: "sol" (lámpara) relativo a la cámara, dos tonos ----
    const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
    const az = THREE.MathUtils.degToRad(Lp.az), el = THREE.MathUtils.degToRad(Lp.el);
    const right = new THREE.Vector3().crossVectors(fwd, V(0, 1, 0)).normalize();
    const sunDir = fwd.clone().multiplyScalar(Math.cos(az)).addScaledVector(right, Math.sin(az)).normalize().multiplyScalar(Math.cos(el)).add(V(0, Math.sin(el), 0)).normalize();
    this.sun.color.set(Lp.sunCol); this.sun.intensity = Lp.sunI; this.hemi.color.set(Lp.sky); this.hemi.groundColor.set(Lp.ground); this.hemi.intensity = Lp.hemiI;
    const Rr = 8;
    this.sun.position.copy(c.look).addScaledVector(sunDir, 60); this.sun.target.position.copy(c.look);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 5; sc.far = 140; sc.updateProjectionMatrix();
    this.sun.shadow.bias = Lp.bias; this.sun.shadow.normalBias = Lp.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...Lp.lit); TONE.uShadeCol.value.set(...Lp.shade); TONE.uShadeLift.value.set(...Lp.lift);
    TONE.uLambert.value = Lp.lambert; TONE.uSideK.value = Lp.sideK; TONE.uTerm.value = Lp.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...Lp.charTint); CHAR.uCharShade.value = Lp.charShade; CHAR.uGrad.value = Lp.charGrad; CHAR.uBodyGrad.value = Lp.bodyGrad; CHAR.uSideTint.value.set(...Lp.sideTint);
    untone(Lp.fog, this.fog.color); this.fog.near = Lp.fogNear; this.fog.far = Lp.fogFar; scene.fog = this.fog; scene.background = new THREE.Color("#101826");
    return c;
  }
  private shardsAt(dt: number, p: THREE.Vector3) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    this.shards.visible = true;
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4, sp = 0.25 + ((i * 37) % 10) / 20, pr = Math.min(1, dt / 0.35);
      const x = p.x + Math.cos(a) * sp * pr, z = p.z + Math.sin(a) * sp * pr * 0.7, y = p.y + Math.sin(pr * Math.PI) * 0.12;
      e.set(i, i * 0.7, 0); q.setFromEuler(e); m.compose(V(x, y, z), q, V(1, 1, 1)); this.shards.setMatrixAt(i, m);
    }
    this.shards.instanceMatrix.needsUpdate = true;
  }
}

export const SPRITES = Object.keys(SPR).filter((n) => n.startsWith("lila") || n.startsWith("bartolo_c") || n === "bartolo_feliz");
export const loadTextures = () => Promise.all(SPRITES.map((n) => new Promise<[string, THREE.Texture]>((res) => {
  new THREE.TextureLoader().load(staticFile(`sprites/${n}.png`), (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; res([n, t]); });
}))).then((l) => Object.fromEntries(l) as Record<string, THREE.Texture>);
