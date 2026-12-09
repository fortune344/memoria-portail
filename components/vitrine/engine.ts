/**
 * Moteur de la vitrine 3D. Chargé à la demande (import dynamique) : three.js
 * n'est jamais téléchargé par les pages ordinaires du portail.
 *
 * Deux modes :
 *  - « spirale » : une affiche par événement public, enroulée sur une hélice
 *    chronologique que l'on remonte au défilement ;
 *  - « foule » : un point lumineux par participant, qui se réorganise
 *    (nébuleuse, total, part de jeunes, par communauté).
 */
import * as THREE from "three";
import { drawPoster, POSTER_RATIO, seeded, type VCommunity, type VEvent } from "./posters";

export type Mode = "spirale" | "foule";
export type Layout = "galaxie" | "total" | "jeunes" | "communautes";

export type EngineOptions = {
  canvas: HTMLCanvasElement;
  labels: HTMLElement;
  scrubHead: () => HTMLElement | null;
  events: VEvent[];
  communities: VCommunity[];
  compact: boolean;
  reducedMotion: boolean;
  startIndex: number;
  onFocus: (id: string | null) => void;
  onNearest: (index: number) => void;
  onPosters: (done: number, total: number) => void;
  onContextLost: () => void;
};

export type Engine = {
  setMode: (m: Mode) => void;
  setLayout: (l: Layout) => void;
  focus: (id: string) => void;
  closeFocus: () => void;
  step: (dir: 1 | -1) => void;
  scrubTo: (p: number) => void;
  particleUnit: number;
  dispose: () => void;
};

// Géométrie de l'hélice (une affiche tous les SPACING le long du cercle)
const HR = 7.5;
const PW = 2;
const PH = PW * POSTER_RATIO;
const SPACING = 2.7;
const DTHETA = SPACING / HR;
const PER_TURN = (Math.PI * 2) / DTHETA;
const HSTEP = 5.6;
const DY = HSTEP / PER_TURN;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const nf = (n: number) => new Intl.NumberFormat("fr-FR").format(n).replace(/ | /g, " ");

function helix(s: number) {
  const a = s * DTHETA;
  return { a, x: Math.sin(a) * HR, y: -s * DY, z: Math.cos(a) * HR };
}

export function createEngine(o: EngineOptions): Engine {
  const { canvas, events: EV, communities: COMS } = o;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !o.compact, powerPreference: "high-performance", alpha: false });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#07060d");
  scene.fog = new THREE.FogExp2("#07060d", 0.028);
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 300);
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2(-9, -9);
  const UP = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(x: T) => (disposables.push(x), x);

  // Texture de halo partagée
  const gc = document.createElement("canvas");
  gc.width = gc.height = 128;
  const gg = gc.getContext("2d")!;
  const rg = gg.createRadialGradient(64, 64, 0, 64, 64, 64);
  rg.addColorStop(0, "rgba(255,255,255,1)");
  rg.addColorStop(0.25, "rgba(255,255,255,.5)");
  rg.addColorStop(1, "rgba(255,255,255,0)");
  gg.fillStyle = rg;
  gg.fillRect(0, 0, 128, 128);
  const GLOW = track(new THREE.CanvasTexture(gc));

  /* ---------- poussière d'ambiance ---------- */
  let dust: THREE.Points;
  {
    const N = o.compact ? 900 : 2000;
    const pos = new Float32Array(N * 3);
    const r = seeded("poussiere");
    const depth = EV.length * DY + 30;
    for (let i = 0; i < N; i++) {
      const a = r() * Math.PI * 2, rr = 3 + r() * 24;
      pos[i * 3] = Math.cos(a) * rr;
      pos[i * 3 + 1] = 10 - r() * depth;
      pos[i * 3 + 2] = Math.sin(a) * rr;
    }
    const g = track(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const m = track(new THREE.PointsMaterial({ size: 0.14, map: GLOW, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, color: "#cfc8ff" }));
    dust = new THREE.Points(g, m);
    scene.add(dust);
  }

  /* ---------- fil chronologique + étiquettes de mois ---------- */
  const pts: THREE.Vector3[] = [];
  for (let s = -2; s <= EV.length + 1; s += 0.25) {
    const h = helix(s);
    pts.push(new THREE.Vector3(h.x, h.y - PH * 0.62, h.z));
  }
  const threadGeo = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.min(2400, pts.length * 3), 0.022, 6, false));
  const threadMat = track(new THREE.MeshBasicMaterial({ color: "#ffc01f", transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(new THREE.Mesh(threadGeo, threadMat));

  const monthMats: THREE.MeshBasicMaterial[] = [];
  const monthGeo = track(new THREE.PlaneGeometry(4.2, 1));
  EV.forEach((e, i) => {
    if (i > 0 && EV[i - 1].monthKey === e.monthKey) return;
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 240;
    const g = c.getContext("2d")!;
    g.font = `900 150px Impact, "Arial Black", system-ui, sans-serif`;
    g.textBaseline = "middle";
    g.lineWidth = 3;
    g.strokeStyle = "rgba(255,255,255,.6)";
    g.strokeText(e.monthLabel, 10, 128);
    const t = track(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    const m = track(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    monthMats.push(m);
    const pl = new THREE.Mesh(monthGeo, m);
    const h = helix(i - 0.3);
    const rr = HR + 0.02;
    pl.position.set(Math.sin(h.a) * rr, h.y - PH * 0.62 - 0.72, Math.cos(h.a) * rr);
    pl.lookAt(Math.sin(h.a) * rr * 2, pl.position.y, Math.cos(h.a) * rr * 2);
    pl.translateX(1.6);
    scene.add(pl);
  });

  /* ---------- affiches (créées par lots pour ne pas bloquer) ---------- */
  type Poster = {
    e: VEvent;
    grp: THREE.Group;
    m: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    bk: THREE.MeshBasicMaterial;
    gl: THREE.MeshBasicMaterial;
    hp: THREE.Vector3;
    hq: THREE.Quaternion;
    hov: number;
    wait: number;
  };
  const posters: (Poster | null)[] = EV.map(() => null);
  const GP = track(new THREE.PlaneGeometry(PW, PH));
  const GG = track(new THREE.PlaneGeometry(PW * 2.3, PH * 1.9));
  const texW = o.compact ? 256 : 384;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const dm = new THREE.Object3D();
  let built = 0;
  // ordre de création : d'abord autour du point de départ, puis vers l'extérieur
  const order = EV.map((_, i) => i).sort((a, b) => Math.abs(a - o.startIndex) - Math.abs(b - o.startIndex));

  function makePoster(i: number) {
    const e = EV[i];
    const tex = track(new THREE.CanvasTexture(drawPoster(e, texW)));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, maxAniso);
    const mat = track(new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    const m = new THREE.Mesh(GP, mat);
    const bk = track(new THREE.MeshBasicMaterial({ color: new THREE.Color(e.color).multiplyScalar(0.28), side: THREE.BackSide, transparent: true }));
    const gl = track(new THREE.MeshBasicMaterial({ map: GLOW, color: e.color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    const glow = new THREE.Mesh(GG, gl);
    glow.position.z = -0.08;
    glow.renderOrder = -1;
    const grp = new THREE.Group();
    grp.add(glow, new THREE.Mesh(GP, bk), m);
    m.userData.index = i;
    const h = helix(i);
    const hp = new THREE.Vector3(h.x, h.y, h.z);
    dm.position.copy(hp);
    dm.lookAt(h.x * 2, h.y, h.z * 2);
    grp.position.set(h.x * 0.4, h.y - 4, h.z * 0.4);
    grp.quaternion.copy(dm.quaternion);
    grp.scale.setScalar(0.001);
    scene.add(grp);
    posters[i] = { e, grp, m, bk, gl, hp, hq: dm.quaternion.clone(), hov: 0, wait: performance.now() };
  }

  /* ---------- particules : un point = une personne ---------- */
  const done = EV.map((e, i) => ({ e, i })).filter((x) => !x.e.upcoming);
  const totalPeople = done.reduce((a, x) => a + x.e.participants, 0);
  const totalYouth = done.reduce((a, x) => a + x.e.youth, 0);
  const cap = o.compact ? 3500 : 7000;
  const pK = Math.max(1, Math.ceil(totalPeople / cap));
  const pEv: number[] = [];
  const pYouth: boolean[] = [];
  done.forEach(({ e, i }) => {
    const n = Math.ceil(e.participants / pK);
    const ny = Math.round(e.youth / pK);
    for (let k = 0; k < n; k++) {
      pEv.push(i);
      pYouth.push(k < ny);
    }
  });
  const PN = pEv.length;
  const pCur = new Float32Array(PN * 3), pFrom = new Float32Array(PN * 3), pTo = new Float32Array(PN * 3), pDel = new Float32Array(PN);
  const partGeo = track(new THREE.BufferGeometry());
  {
    const col = new Float32Array(PN * 3), alt = new Float32Array(PN * 3), sz = new Float32Array(PN);
    const r = seeded("foule");
    const cc = new THREE.Color();
    const youthC = new THREE.Color("#ffc01f"), otherC = new THREE.Color("#4a4760");
    for (let i = 0; i < PN; i++) {
      cc.set(EV[pEv[i]].color);
      const w = 0.75 + r() * 0.35;
      col[i * 3] = cc.r * w;
      col[i * 3 + 1] = cc.g * w;
      col[i * 3 + 2] = cc.b * w;
      const a = pYouth[i] ? youthC : otherC;
      alt[i * 3] = a.r * w;
      alt[i * 3 + 1] = a.g * w;
      alt[i * 3 + 2] = a.b * w;
      sz[i] = 0.7 + r() * 1.1;
      pDel[i] = r() * 0.7;
    }
    partGeo.setAttribute("position", new THREE.BufferAttribute(pCur, 3));
    partGeo.setAttribute("aCol", new THREE.BufferAttribute(col, 3));
    partGeo.setAttribute("aAlt", new THREE.BufferAttribute(alt, 3));
    partGeo.setAttribute("aSize", new THREE.BufferAttribute(sz, 1));
  }
  const partMat = track(
    new THREE.ShaderMaterial({
      uniforms: { uPR: { value: 1 }, uA: { value: 0 }, uAlt: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        "attribute vec3 aCol;attribute vec3 aAlt;attribute float aSize;uniform float uPR;uniform float uAlt;varying vec3 vC;void main(){vC=mix(aCol,aAlt,uAlt);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=aSize*uPR*(70./-mv.z);gl_Position=projectionMatrix*mv;}",
      fragmentShader:
        "uniform float uA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;float a=smoothstep(.5,0.,d);gl_FragColor=vec4(vC*(.6+a),a*uA);}",
    }),
  );
  const partPts = new THREE.Points(partGeo, partMat);
  partPts.frustumCulled = false;
  scene.add(partPts);

  /* ---------- état ---------- */
  let mode: Mode = "spirale";
  let layout: Layout = "galaxie";
  let focusIdx: number | null = null;
  let hoverIdx: number | null = null;
  let u = o.startIndex, uT = o.startIndex;
  let pT0 = 0;
  let anchors: { p: THREE.Vector3; h: string }[] = [];
  let lastLabels = "";
  let lastNearest = -1;
  const camPos = new THREE.Vector3(0, 30, 45), camLook = new THREE.Vector3(0, helix(o.startIndex).y, 0);
  const camPosT = new THREE.Vector3(), camLookT = new THREE.Vector3();
  const par = { x: 0, y: 0 };
  const uMax = Math.max(0, EV.length - 1);
  const clampU = (v: number) => Math.max(0, Math.min(uMax, v));
  const morph = o.reducedMotion ? 0.01 : 1.6;

  function size() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, o.compact ? 1.5 : 2));
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    partMat.uniforms.uPR.value = renderer.getPixelRatio();
    if (mode === "foule") layoutTo(layout, false);
  }

  function viewWH(dist: number) {
    const h = 2 * dist * Math.tan((cam.fov * Math.PI) / 360);
    return { w: h * cam.aspect, h };
  }

  function textPoints(str: string) {
    const c = document.createElement("canvas");
    c.width = 1400;
    c.height = 420;
    const g = c.getContext("2d")!;
    g.font = `900 320px Impact, "Arial Black", system-ui, sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    g.fillText(str, 700, 215);
    const d = g.getImageData(0, 0, 1400, 420).data;
    const out: number[] = [];
    for (let y = 0; y < 420; y += 3) for (let x = 0; x < 1400; x += 3) if (d[(y * 1400 + x) * 4 + 3] > 140) out.push(x, y);
    let minX = 1e9, maxX = -1e9;
    for (let i = 0; i < out.length; i += 2) {
      minX = Math.min(minX, out[i]);
      maxX = Math.max(maxX, out[i]);
    }
    return { pts: out, minX, maxX };
  }

  function layoutTo(name: Layout, animate = true) {
    layout = name;
    const r = seeded("l" + name);
    const V = viewWH(26);
    const narrow = cam.aspect < 0.95;
    anchors = [];
    if (animate) {
      pFrom.set(pCur);
      pT0 = performance.now();
    }
    if (name === "galaxie") {
      for (let i = 0; i < PN; i++) {
        const arm = i % 4, t = Math.pow(r(), 0.7), a = (arm * Math.PI) / 2 + t * 5.2 + (r() - 0.5) * 0.6, rad = 1 + t * 13;
        pTo[i * 3] = Math.cos(a) * rad;
        pTo[i * 3 + 1] = (r() - 0.5) * (1.6 - t);
        pTo[i * 3 + 2] = Math.sin(a) * rad;
      }
    }
    if (name === "total") {
      const T = textPoints(nf(totalPeople));
      const wpx = T.maxX - T.minX + 1, sc = Math.min(V.w * 0.86, 24) / wpx, n = T.pts.length / 2;
      for (let i = 0; i < PN; i++) {
        const k = Math.floor(r() * n);
        pTo[i * 3] = (T.pts[k * 2] - 700) * sc + (r() - 0.5) * 0.06;
        pTo[i * 3 + 1] = -(T.pts[k * 2 + 1] - 210) * sc + 0.6 + (r() - 0.5) * 0.06;
        pTo[i * 3 + 2] = (r() - 0.5) * 0.8;
      }
    }
    if (name === "jeunes") {
      // anneau : l'arc doré = la part de jeunes 15–35 ans
      const share = totalPeople ? totalYouth / totalPeople : 0;
      const R2 = Math.min(6.4, V.w * 0.36, V.h * 0.28), R1 = R2 * 0.68;
      const cy = narrow ? -0.6 : 1.2;
      let yi = 0, oi = 0;
      const ny = pYouth.filter(Boolean).length, no = PN - ny;
      for (let i = 0; i < PN; i++) {
        const isY = pYouth[i];
        const f = isY ? (yi++ + r()) / Math.max(1, ny) : (oi++ + r()) / Math.max(1, no);
        const gap = 0.025;
        const a = isY ? gap + f * (share * Math.PI * 2 - 2 * gap) : share * Math.PI * 2 + gap + f * ((1 - share) * Math.PI * 2 - 2 * gap);
        const rad = R1 + Math.sqrt(r()) * (R2 - R1);
        pTo[i * 3] = Math.sin(a) * rad;
        pTo[i * 3 + 1] = Math.cos(a) * rad + cy;
        pTo[i * 3 + 2] = (r() - 0.5) * 0.6;
      }
      // sur écran étroit, les deux étiquettes vont au centre de l'anneau
      const mid = (a: number, k: number) =>
        narrow ? new THREE.Vector3(0, cy + (k === 0 ? 0.5 : -1.1), 0) : new THREE.Vector3(Math.sin(a) * (R2 + 1.3), Math.cos(a) * (R2 + 1.3) + cy, 0);
      anchors.push({ p: mid(share * Math.PI, 0), h: `<b>${nf(totalYouth)}</b>jeunes de 15 à 35 ans` });
      anchors.push({ p: mid(share * Math.PI * 2 + (1 - share) * Math.PI, 1), h: `<b>${nf(totalPeople - totalYouth)}</b>autres participants` });
    }
    if (name === "communautes") {
      const byC = new Map<string, number[]>();
      for (let i = 0; i < PN; i++) {
        const c = EV[pEv[i]].communityId;
        if (!byC.has(c)) byC.set(c, []);
        byC.get(c)!.push(i);
      }
      const C = COMS.filter((c) => byC.has(c.id));
      const cols = narrow ? 2 : Math.min(4, C.length), rows = Math.ceil(C.length / cols);
      const cw = (V.w * (narrow ? 0.9 : 0.8)) / cols, rh = (V.h * (narrow ? 0.62 : 0.56)) / rows;
      C.forEach((c, ci) => {
        const L = byC.get(c.id)!;
        const rad = Math.min(cw * 0.34, rh * 0.3, 0.26 * Math.cbrt(L.length));
        const cx = ((ci % cols) - (cols - 1) / 2) * cw, cy = ((rows - 1) / 2 - Math.floor(ci / cols)) * rh + (narrow ? 0.2 : -0.6);
        L.forEach((i) => {
          const u1 = r(), v = r(), th = u1 * Math.PI * 2, ph = Math.acos(2 * v - 1), rr = rad * Math.cbrt(r());
          pTo[i * 3] = cx + rr * Math.sin(ph) * Math.cos(th);
          pTo[i * 3 + 1] = cy + rr * Math.cos(ph);
          pTo[i * 3 + 2] = rr * Math.sin(ph) * Math.sin(th);
        });
        anchors.push({ p: new THREE.Vector3(cx, cy - rad - 0.55, 0), h: `<b>${nf(L.length * pK)}</b>${esc(c.acronym || c.name)}` });
      });
    }
    if (!animate) pCur.set(pTo);
  }

  /* ---------- modes ---------- */
  function setMode(m: Mode) {
    if (m === mode) return;
    mode = m;
    if (focusIdx !== null) closeFocus();
    const now = performance.now();
    posters.forEach((p, i) => p && (p.wait = now + Math.abs(i - u) * 22));
    if (m === "foule") {
      // les personnes jaillissent des affiches
      for (let i = 0; i < PN; i++) {
        const p = posters[pEv[i]];
        const b = p ? p.grp.position : helix(pEv[i]);
        pCur[i * 3] = b.x + (Math.random() - 0.5) * PW;
        pCur[i * 3 + 1] = b.y + (Math.random() - 0.5) * PH - helix(u).y;
        pCur[i * 3 + 2] = b.z + (Math.random() - 0.5) * 0.2;
      }
      layoutTo(layout);
    }
  }

  function focus(id: string) {
    const i = EV.findIndex((e) => e.id === id);
    if (i < 0) return;
    if (mode !== "spirale") setMode("spirale");
    focusIdx = i;
    uT = i;
    o.onFocus(id);
  }
  function closeFocus() {
    if (focusIdx === null) return;
    focusIdx = null;
    o.onFocus(null);
  }
  function step(dir: 1 | -1) {
    if (mode !== "spirale") setMode("spirale");
    const base = focusIdx ?? Math.round(uT);
    const n = clampU(base + dir);
    if (focusIdx !== null) focus(EV[n].id);
    else uT = n;
  }

  /* ---------- entrée ---------- */
  let down: { x: number; y: number; u: number; moved: number } | null = null;
  const rect = () => canvas.getBoundingClientRect();
  function pick(cx: number, cy: number): number | null {
    if (mode !== "spirale") return null;
    const b = rect();
    mouse.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(mouse, cam);
    const meshes = posters.filter((p): p is Poster => !!p && p.grp.scale.x > 0.2).map((p) => p.m);
    const hit = ray.intersectObjects(meshes)[0];
    return hit ? (hit.object.userData.index as number) : null;
  }
  const onDown = (e: PointerEvent) => {
    down = { x: e.clientX, y: e.clientY, u: uT, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    const b = rect();
    mouse.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    if (down) {
      const dx = e.clientX - down.x, dy = e.clientY - down.y;
      down.moved = Math.max(down.moved, Math.abs(dx) + Math.abs(dy));
      if (down.moved > 6 && mode === "spirale") {
        if (focusIdx !== null) closeFocus();
        uT = clampU(down.u - (dy * 0.9 + dx * 0.6) * 0.045);
      }
    } else if (e.pointerType === "mouse") {
      hoverIdx = pick(e.clientX, e.clientY);
      canvas.style.cursor = hoverIdx !== null ? "pointer" : mode === "spirale" ? "grab" : "default";
    }
  };
  const onUp = (e: PointerEvent) => {
    if (down && down.moved < 7) {
      const i = pick(e.clientX, e.clientY);
      if (i !== null) focus(EV[i].id);
      else closeFocus();
    }
    down = null;
  };
  const onLeave = () => {
    hoverIdx = null;
    mouse.set(-9, -9);
  };
  const onWheel = (e: WheelEvent) => {
    if (mode !== "spirale") return;
    e.preventDefault();
    if (focusIdx !== null) closeFocus();
    uT = clampU(uT + e.deltaY * 0.012);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  const onLost = (e: Event) => {
    e.preventDefault();
    o.onContextLost();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size();
  layoutTo("galaxie", false);

  /* ---------- boucle ---------- */
  const t0 = performance.now();
  let last = t0;
  function frame() {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    const t = (now - t0) / 1000;
    const narrow = cam.aspect < 0.95;

    // création progressive des affiches
    if (built < EV.length) {
      const until = now + 6;
      while (built < EV.length && performance.now() < until) makePoster(order[built++]);
      o.onPosters(built, EV.length);
    }

    u += (uT - u) * Math.min(1, dt * 4.2);

    // affiches
    const near = Math.round(u);
    for (let i = 0; i < posters.length; i++) {
      const p = posters[i];
      if (!p) continue;
      const vis = mode === "spirale" && Math.abs(i - u) < PER_TURN * 2.2;
      const go = now > p.wait;
      const k = go ? Math.min(1, dt * 3.2) : 0;
      if (mode === "spirale") {
        p.grp.position.lerp(p.hp, k);
        p.grp.quaternion.slerp(p.hq, k);
      }
      p.hov += ((hoverIdx === i || focusIdx === i ? 1 : 0) - p.hov) * Math.min(1, dt * 8);
      const target = vis ? 1 + p.hov * 0.08 : 0.001;
      const sc = p.grp.scale.x + (target - p.grp.scale.x) * (go ? Math.min(1, dt * 4) : 0);
      p.grp.scale.setScalar(Math.max(0.001, sc));
      p.grp.visible = p.grp.scale.x > 0.01;
      const dim = focusIdx !== null && focusIdx !== i ? 0.35 : 1;
      p.m.material.opacity += (dim - p.m.material.opacity) * Math.min(1, dt * 5);
      p.bk.opacity = p.m.material.opacity * 0.9;
      p.gl.opacity = (0.24 + p.hov * 0.5 + (i === near && focusIdx === null ? 0.12 : 0)) * p.m.material.opacity;
    }

    const sp = mode === "spirale";
    threadMat.opacity += ((sp ? 0.55 : 0) - threadMat.opacity) * Math.min(1, dt * 3);
    monthMats.forEach((m) => (m.opacity += ((sp ? 1 : 0) - m.opacity) * Math.min(1, dt * 3)));
    dust.rotation.y += dt * 0.01;

    // particules
    const uA = partMat.uniforms.uA;
    uA.value += ((sp ? 0 : 1) - uA.value) * Math.min(1, dt * 3);
    const uAlt = partMat.uniforms.uAlt;
    uAlt.value += ((!sp && layout === "jeunes" ? 1 : 0) - uAlt.value) * Math.min(1, dt * 3);
    if (uA.value > 0.01) {
      const el = (now - pT0) / 1000;
      for (let i = 0; i < PN; i++) {
        let q = (el - (o.reducedMotion ? 0 : pDel[i])) / morph;
        q = q < 0 ? 0 : q > 1 ? 1 : q;
        const ez = q < 0.5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2;
        const i3 = i * 3;
        pCur[i3] = pFrom[i3] + (pTo[i3] - pFrom[i3]) * ez;
        pCur[i3 + 1] = pFrom[i3 + 1] + (pTo[i3 + 1] - pFrom[i3 + 1]) * ez;
        pCur[i3 + 2] = pFrom[i3 + 2] + (pTo[i3 + 2] - pFrom[i3 + 2]) * ez;
      }
      if (layout === "galaxie" && !o.reducedMotion) partPts.rotation.y += dt * 0.06;
      else partPts.rotation.y += (Math.round(partPts.rotation.y / (Math.PI * 2)) * Math.PI * 2 - partPts.rotation.y) * Math.min(1, dt * 2);
      partGeo.attributes.position.needsUpdate = true;
    }
    // la foule se dessine autour de l'origine : on la recentre sur le point de vue courant
    partPts.position.y = helix(u).y;

    // caméra
    const fy = helix(u).y;
    if (sp) {
      const fp = focusIdx !== null ? posters[focusIdx] : null;
      if (fp) {
        const n = new THREE.Vector3(fp.hp.x, 0, fp.hp.z).normalize();
        const right = new THREE.Vector3().crossVectors(UP, n);
        camPosT.copy(fp.hp).addScaledVector(n, narrow ? 9.5 : 5.8);
        camLookT.copy(fp.hp);
        if (narrow) camLookT.y -= 2.3;
        else camLookT.addScaledVector(right, 1.9);
      } else {
        const h = helix(u), D = narrow ? 13 : 8.6;
        camPosT.set(Math.sin(h.a) * (HR + D), h.y + 0.8, Math.cos(h.a) * (HR + D));
        camLookT.set(0, h.y - 0.3, 0);
      }
    } else if (layout === "galaxie") {
      const a = o.reducedMotion ? 0.6 : t * 0.05;
      const R = narrow ? 34 : 27;
      camPosT.set(Math.sin(a) * R, fy + R * 0.5, Math.cos(a) * R);
      camLookT.set(0, fy, 0);
    } else {
      camPosT.set(0, fy, 26);
      camLookT.set(0, fy + 0.2, 0);
    }
    camPos.lerp(camPosT, Math.min(1, dt * 2.2));
    camLook.lerp(camLookT, Math.min(1, dt * 2.8));
    if (!o.reducedMotion && mouse.x > -5) {
      par.x += (mouse.x * 0.35 - par.x) * 0.05;
      par.y += (mouse.y * 0.25 - par.y) * 0.05;
    }
    cam.position.copy(camPos);
    cam.lookAt(camLook);
    if (focusIdx === null) {
      cam.translateX(par.x);
      cam.translateY(par.y);
      cam.lookAt(camLook);
    }

    // étiquettes HTML projetées (mode foule)
    let lh = "";
    if (!sp && uA.value > 0.6) {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      for (const a of anchors) {
        tmp.copy(a.p).applyAxisAngle(UP, partPts.rotation.y);
        tmp.y += partPts.position.y;
        tmp.project(cam);
        lh += `<div style="left:${((tmp.x * 0.5 + 0.5) * w).toFixed(0)}px;top:${((-tmp.y * 0.5 + 0.5) * h).toFixed(0)}px">${a.h}</div>`;
      }
    }
    if (lh !== lastLabels) {
      o.labels.innerHTML = lh;
      lastLabels = lh;
    }

    // HUD
    if (sp) {
      const n = Math.max(0, Math.min(uMax, Math.round(u)));
      if (n !== lastNearest) {
        lastNearest = n;
        o.onNearest(n);
      }
      const head = o.scrubHead();
      if (head) head.style.left = `${(uMax ? (u / uMax) * 100 : 0).toFixed(2)}%`;
    }

    renderer.render(scene, cam);
  }

  let running = false;
  const play = () => {
    if (!running) {
      running = true;
      last = performance.now();
      renderer.setAnimationLoop(frame);
    }
  };
  const pause = () => {
    running = false;
    renderer.setAnimationLoop(null);
  };
  const onVis = () => (document.hidden ? pause() : play());
  document.addEventListener("visibilitychange", onVis);
  play();

  return {
    setMode,
    setLayout: (l) => {
      if (mode !== "foule") {
        layout = l;
        setMode("foule");
      } else layoutTo(l);
    },
    focus,
    closeFocus,
    step,
    scrubTo: (p) => {
      if (focusIdx !== null) closeFocus();
      if (mode !== "spirale") setMode("spirale");
      uT = clampU(p * uMax);
    },
    particleUnit: pK,
    dispose: () => {
      pause();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("wheel", onWheel);
      canvas.removeEventListener("webglcontextlost", onLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    },
  };
}
