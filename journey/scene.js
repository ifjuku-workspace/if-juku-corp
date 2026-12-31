// if塾株式会社 3Dの旅「コードが世界になる」: 夜明け前 → 朝 → 昼 → 夕 → 星空 → 夜明けの光
// スクロール位置から渡される旅程 t（0〜1）でカメラを一本道に沿って進める。場面ごとに目印の立体を 1 つ置く。
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonify } from './toon.js';
import { trimNape } from './nape.js';
import { makeTrain } from './train.js';
import { muralSpot } from './spray.js';
import buildKata from './scenes/kata.js';
import buildWorks from './scenes/works.js';
import buildDevzone from './scenes/devzone.js';
import buildTalent from './scenes/talent.js';
import buildPricing from './scenes/pricing.js';
import buildContact from './scenes/contact.js';

// 場面の表: 空の色・地面の色・目印・登場キャラクター（who）とその動き（act）・立つ側（side）
export const STAGES = [   // cam = その場面を出たあとの走り方（0 上から / 1 低く速く / 2 右へ回りこむ / 3 傾いて曲がる / 4 空から / 5 左から寄る）
  { id: 'hero', sky: 0x070a22, ground: 0x10163a, kind: 'gate',      cam: 3, hero: 1 },
  { id: 'services', sky: 0x161b52, ground: 0x1a2050, kind: 'islands',   cam: 1, who: 'ai',       act: 'wave', side: 1 },
  { id: 'kata', sky: 0x8a4a78, ground: 0x4a3a5a, kind: 'stairs',    cam: 3, who: 'suguru',   act: 'hop',  side: 1 },
  { id: 'auto', sky: 0xf09a62, ground: 0x7a5a48, kind: 'screen',    cam: 4, who: 'toshiya',  act: 'nod',  side: -1 },
  { id: 'works', sky: 0x9fb2c4, ground: 0x6f8088, kind: 'board',     cam: 4, who: 'ai',  act: 'hop',  side: 1 },
  { id: 'stats', sky: 0x7cc6f2, ground: 0x5fa35a, kind: 'podium',    cam: 0, who: 'gengoro',  act: 'nod',  side: -1 },
  { id: 'tools', sky: 0x4aa8ee, ground: 0x3f8c4a, kind: 'books',     cam: 1, who: 'toshiya',  act: 'wave', side: 1 },
  { id: 'game', sky: 0x6cc0f2, ground: 0x62a85a, kind: 'forest',    cam: 2 },
  { id: 'field', sky: 0x8ad0f5, ground: 0x66ac5e, kind: 'stage',     cam: 3, who: 'getabako', act: 'wave', side: 1 },
  { id: 'talent', sky: 0x1c2f7a, ground: 0x1e2a5a, kind: 'mountains', cam: 4, who: 'suguru',   act: 'hop',  side: 1 },
  { id: 'stories', sky: 0xf08a4a, ground: 0x80603e, kind: 'panels',    cam: 5 },
  { id: 'pricing', sky: 0xc2506c, ground: 0x5a3a4a, kind: 'signs',     cam: 3, who: 'ai',       act: 'nod',  side: 1 },
  { id: 'company', sky: 0x4c3274, ground: 0x2c2848, kind: 'city',      cam: 1, who: 'getabako', act: 'nod',  side: -1 },
  { id: 'contact', sky: 0x2c2266, ground: 0x2a2a58, kind: 'post',      cam: 3, all: 1 },
  { id: 'finale', sky: 0xffd9a0, ground: 0xc9a86a, kind: 'door',      cam: 0, walk: 1 },
];
const GAP = 70, LEN = GAP * (STAGES.length - 1);
const clamp = (v) => Math.min(1, Math.max(0, v));
// ---- 道すじ: 場面の前後はまっすぐ、場面と場面の間で大きく曲がる（HEAD = 場面ごとの進む向き・度）----
const HEAD = [0, 30, -26, -56, -100, -66, -30, -18, -60, -98, -72, -34, -92, -48, -96, -122, -88];   // 場面ごとの曲がる向きは前の版と同じ（2場面ぬいた分をつめた）
const S0 = -140, STEP = 0.5, SN = Math.ceil((LEN + 260 - S0) / STEP) + 1;
const PX = new Float32Array(SN), PZ = new Float32Array(SN), PH = new Float32Array(SN);
{ const headAt = (s) => { const i = Math.min(HEAD.length - 1, Math.max(0, Math.floor((s + 12) / GAP))), u = s - i * GAP, a = HEAD[i], b = HEAD[Math.min(HEAD.length - 1, i + 1)];
    if (u < 34) return a * Math.PI / 180; const k = Math.min(1, (u - 34) / 24), e = k * k * (3 - 2 * k); return (a + (b - a) * e) * Math.PI / 180; };
  let x = 0, z = 0; const i0 = Math.round(-S0 / STEP); const hs = []; for (let i = 0; i < SN; i++) hs.push(headAt(S0 + i * STEP));
  PX[i0] = 0; PZ[i0] = 0;
  for (let i = i0 + 1; i < SN; i++) { x += Math.sin(hs[i - 1]) * STEP; z -= Math.cos(hs[i - 1]) * STEP; PX[i] = x; PZ[i] = z; }
  x = 0; z = 0; for (let i = i0 - 1; i >= 0; i--) { x -= Math.sin(hs[i]) * STEP; z += Math.cos(hs[i]) * STEP; PX[i] = x; PZ[i] = z; }
  for (let i = 0; i < SN; i++) PH[i] = hs[i]; }
const samp = (A, s) => { const f = Math.min(SN - 1.001, Math.max(0, (s - S0) / STEP)), i = Math.floor(f), k = f - i; return A[i] + (A[i + 1] - A[i]) * k; };
// 道の上の点（s = 道のり、side = 右へのずれ）
const onPath = (s, side, out) => { const h = samp(PH, s); out.x = samp(PX, s) + Math.cos(h) * side; out.z = samp(PZ, s) + Math.sin(h) * side; return h; };

export function createJourney(canvas, { onProgress } = {}) {
  const mobile = innerWidth < 820;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(STAGES[0].sky, 40, 190);
  const camera = new THREE.PerspectiveCamera(mobile ? 78 : 56, innerWidth / innerHeight, 0.1, 420);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x303050, 1.25); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d8, 1.3); sun.position.set(18, 40, 14); scene.add(sun); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  { const c = sun.shadow.camera; c.left = -46; c.right = 46; c.top = 46; c.bottom = -46; c.near = 1; c.far = 140; }
  // 金属やつやのある面に、まわりの明るさが映りこむようにする
  { const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }

  // 空: 上が濃く、地平線が明るいグラデーション（カメラについてくる）
  const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(390, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 bot; varying float h; void main(){ float k = smoothstep(-0.05, 0.62, h); gl_FragColor = vec4(mix(bot, top, k), 1.0); }' }));
  sky.renderOrder = -10; scene.add(sky);
  // 遠くの山なみ（どの場面でも地平線がさびしくならない）
  const hillMat = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
  const hills = new THREE.Group(); for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, r = 250 + (i % 3) * 22, hh = 26 + ((i * 37) % 30); const m = new THREE.Mesh(new THREE.ConeGeometry(52 + (i % 4) * 12, hh, 5), hillMat); m.position.set(Math.cos(a) * r, hh / 2 - 2, Math.sin(a) * r); hills.add(m); } scene.add(hills);
  // ---- 部品 ----
  const texL = new THREE.TextureLoader(), texs = new Map(), imgs = new Map();
  const maxAni = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  // T = 質感の絵（つなぎ目なしで繰り返す）、I = サイトの写真や画面（1枚で貼る）
  const T = (name, rx = 1, ry = 1) => { const k = name + '|' + rx + '|' + ry; if (!texs.has(k)) { const t = texL.load(new URL(`./tex/${name}.webp`, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = maxAni; texs.set(k, t); } return texs.get(k); };
  const I = (name) => { if (!imgs.has(name)) { const t = texL.load(new URL(`./img/${name}`, import.meta.url).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAni; imgs.set(name, t); } return imgs.get(name); };
  const mats = new Map();
  // M(色, { tex: [名前, 横の繰り返し, 縦の繰り返し], lit: 自分で光る強さ, ... })
  const M = (c, o) => { const k = c + JSON.stringify(o || 0); if (!mats.has(k)) { const { tex, lit, ...r } = o || {}; const map = tex ? T(...tex) : null; mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, map, ...(lit ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: lit } : {}), ...r })); } return mats.get(k); };
  const glM = new Map(), Gl = (c, o) => { const k = c + JSON.stringify(o || 0); if (!glM.has(k)) glM.set(k, new THREE.MeshBasicMaterial({ color: c, ...o })); return glM.get(k); };   // 同じ色の光る面は使いまわす
  const live = []; // 動くもの { o, spin, bob, ph, y }
  const put = (g, geo, mat, x = 0, y = 0, z = 0, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (r) m.rotation.set(r[0], r[1], r[2]); if (mat.isMeshStandardMaterial && !mat.transparent) { m.castShadow = true; m.receiveShadow = true; } g.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), rbox = (w, h, d, r = 0.18) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)), FINE = (s, lo) => (s <= 6 ? s : Math.max(lo, s * 2)), cyl = (a, b, h, s = 24) => new THREE.CylinderGeometry(a, b, h, Math.max(a, b) < 0.3 ? Math.max(s, 10) : FINE(s, 40)), cone = (r, h, s = 20) => new THREE.ConeGeometry(r, h, FINE(s, 40)), ball = (r, s = 22) => (s <= 8 ? new THREE.SphereGeometry(r, s, Math.max(8, s - 6)) : new THREE.SphereGeometry(r, r < 0.25 ? Math.max(16, s) : Math.max(48, s * 2), r < 0.25 ? 12 : Math.max(32, s + 10))), torus = (r, t, arc = Math.PI * 2, s = 40) => new THREE.TorusGeometry(r, t, t < 0.12 ? 10 : 16, Math.max(Math.round(s * 1.5), Math.round(64 * arc / (Math.PI * 2))), arc);
  const anim = (o, a) => { live.push({ o, y: o.position.y, ph: Math.random() * 6, ...a }); return o; };
  let seed = 20261205; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  // 写真や画面を板に貼る（cut = 切り抜きの絵）
  const pic = (g, img, w, h, x, y, z, r, o) => put(g, new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: I(img), side: THREE.DoubleSide, toneMapped: false, ...o }), x, y, z, r);
  const cut = (g, img, w, h, x, y, z, r) => pic(g, img, w, h, x, y, z, r, { transparent: true, alphaTest: 0.35 });
  // 木の額に入った写真
  const framed = (g, img, w, h, x, y, z, r, wood = 0xffffff) => { const f = new THREE.Group(); f.position.set(x, y, z); if (r) f.rotation.set(r[0], r[1], r[2]); put(f, rbox(w + 0.7, h + 0.7, 0.36, 0.1), M(wood, { tex: ['wood', 2, 1], roughness: 0.6 })); pic(f, img, w, h, 0, 0, 0.2); g.add(f); return f; };
  // 画面つきのモニター（枠・画面・首・台）
  const monitor = (g, x, y, z, w, h, screen) => { const m = new THREE.Group(); m.position.set(x, y, z);
    put(m, rbox(w + 0.7, h + 0.7, 0.7, 0.25), M(0xffffff, { tex: ['metal', 2, 1], roughness: 0.45, metalness: 0.6 })); put(m, rbox(w + 0.2, h + 0.2, 0.2, 0.08), M(0x05070f, { roughness: 0.2 }), 0, 0, 0.3);
    if (typeof screen === 'string') pic(m, screen, w, h, 0, 0, 0.42); else put(m, new THREE.PlaneGeometry(w, h), Gl(screen), 0, 0, 0.42);
    put(m, ball(0.1, 8), Gl(0x7df0a0), w / 2 - 0.3, -h / 2 - 0.17, 0.36);
    put(m, cyl(0.35, 0.45, y - h / 2 - 0.3, 16), M(0x8a93b0, { roughness: 0.35, metalness: 0.8 }), 0, -(y + h / 2 + 0.3) / 2 + 0.3, -0.1); put(m, rbox(Math.min(w * 0.6, 5), 0.3, 2.2, 0.12), M(0x8a93b0, { roughness: 0.35, metalness: 0.8 }), 0, -y + 0.15, 0.1);
    g.add(m); return m; };
  // 旗（さお・玉・はためく布）
  const flag = (g, x, z, h, c, w = 3.6) => { put(g, cyl(0.14, 0.18, h, 10), M(0xe8e8ee, { roughness: 0.3, metalness: 0.8 }), x, h / 2, z); put(g, ball(0.3, 12), M(0xffffff, { tex: ['gold', 1, 1], roughness: 0.3, metalness: 0.9 }), x, h + 0.2, z); const f = new THREE.Group(); f.position.set(x, h - 1.3, z); put(f, new THREE.PlaneGeometry(w, 2.2, 8, 1), M(c, { tex: ['cloth', 2, 1], side: THREE.DoubleSide, roughness: 0.9 }), w / 2, 0, 0); g.add(f); anim(f, { wave: 1 }); return f; };
  // 金のコイン
  const coin = (g, x, y, z, r = 0.8) => { const c = new THREE.Group(); c.position.set(x, y, z); put(c, cyl(r, r, r * 0.22, 28), M(0xffffff, { tex: ['gold', 1, 1], roughness: 0.25, metalness: 1 }), 0, 0, 0, [Math.PI / 2, 0, 0]); put(c, torus(r * 0.82, r * 0.07, Math.PI * 2, 28), M(0xffe9a0, { roughness: 0.25, metalness: 1 }), 0, 0, r * 0.11); g.add(c); return c; };
  // 文字や記号の札（canvas に描いて板に貼る）
  function sign(text, { h = 4, color = '#ffffff', glow = '#39d0ff', font = '900 200px "Zen Maru Gothic", sans-serif', bg } = {}) {
    const c = document.createElement('canvas'), x = c.getContext('2d'); x.font = font;
    const w = Math.ceil(x.measureText(text).width) + 80; c.width = w; c.height = 280; x.font = font;
    if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, 272, 44); x.fill(); }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = glow; x.shadowBlur = glow ? 26 : 0; x.fillStyle = color; x.fillText(text, w / 2, 148); x.fillText(text, w / 2, 148);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(h * w / 280, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide }));
  }
  const putSign = (g, text, x, y, z, o) => { const s = sign(text, o); s.position.set(x, y, z); g.add(s); return s; };

  // ---- 地面と道 ----
  const groundTex = T('grass', 190, 190); const groundMat = new THREE.MeshStandardMaterial({ color: STAGES[0].ground, roughness: 1, map: groundTex });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.02, 0); ground.receiveShadow = true; scene.add(ground);
  const roadMat = new THREE.MeshStandardMaterial({ color: 0xf4e6c8, roughness: 0.85, map: T('road', 1, 1) });
  const tp = { x: 0, z: 0 };
  { const pos = [], uv = [], idx = [], cp = [], cuv = [], ci = []; let n = 0;
    for (let s = -120; s <= LEN + 240; s += 1.5, n++) {
      onPath(s, -3, tp); pos.push(tp.x, 0.09, tp.z); onPath(s, 3, tp); pos.push(tp.x, 0.09, tp.z); uv.push(0, s / 6, 1, s / 6);
      // ふち石（道の両わきを少し高く）
      for (const d of [-3.5, -3, 3, 3.5]) { onPath(s, d, tp); cp.push(tp.x, 0.26, tp.z); cuv.push(Math.abs(d) > 3.2 ? 0.2 : 0, s / 3); }
      if (n) { const a = (n - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); const c = (n - 1) * 4; ci.push(c, c + 1, c + 4, c + 1, c + 5, c + 4, c + 2, c + 3, c + 6, c + 3, c + 7, c + 6); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); roadMat.side = THREE.DoubleSide; roadMat.polygonOffset = true; roadMat.polygonOffsetFactor = -2; roadMat.polygonOffsetUnits = -4;
    const road = new THREE.Mesh(geo, roadMat); road.receiveShadow = true; scene.add(road);
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(cuv, 2)); cg.setIndex(ci); cg.computeVertexNormals();
    const curb = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: 0xd8d2c8, roughness: 0.9, map: T('rock', 1, 1), side: THREE.DoubleSide })); curb.receiveShadow = true; scene.add(curb); }
  // はじまりの「コードの世界」の格子
  const grid = new THREE.GridHelper(400, 80, 0x39d0ff, 0x2a4a9a); grid.position.set(0, 0.03, -80); grid.material.transparent = true; scene.add(grid);

  // ---- 星・ただようもの ----
  const starN = mobile ? 500 : 1100, sp = new Float32Array(starN * 3);
  for (let i = 0; i < starN; i++) { const a = Math.random() * Math.PI * 2, r = 150 + Math.random() * 60; sp.set([Math.cos(a) * r, 18 + Math.random() * 120, Math.sin(a) * r * 0.9 - 40], i * 3); }
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 1.1, transparent: true, fog: false, sizeAttenuation: true });
  const stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), starMat); scene.add(stars);
  const dustN = mobile ? 420 : 900, dp = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) { onPath(Math.random() * (LEN + 160) - 40, (Math.random() - 0.5) * 70, tp); dp.set([tp.x, 0.5 + Math.random() * 22, tp.z], i * 3); }
  const dustMat = new THREE.PointsMaterial({ color: 0xfff0b8, size: 0.3, transparent: true, opacity: 0.85 });
  const dust = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dp, 3)), dustMat); scene.add(dust);

  // ---- 場面ごとの目印 ----
  const WOOD = (rx = 1, ry = 1, c = 0xffffff) => M(c, { tex: ['wood', rx, ry], roughness: 0.65 });
  const ROCK = (rx = 1, ry = 1, c = 0xffffff) => M(c, { tex: ['rock', rx, ry], roughness: 0.95 });
  const GOLD = M(0xffffff, { tex: ['gold', 1, 1], roughness: 0.25, metalness: 1 }), STEEL = M(0xb8c0d8, { roughness: 0.3, metalness: 0.85 }), DARK = M(0xffffff, { tex: ['metal', 2, 2], roughness: 0.45, metalness: 0.6 });
  // 杉の木（樹皮の幹と、葉の質感の3段）
const firG = [];
  // 杉の枝の段: 円すいのすそを波うたせ、先を垂らす（図形そのままに見えないように）
  function fir(k) { if (firG[k]) return firG[k]; const r = 2.5 - k * 0.33, h = 2.7 - k * 0.12, geo = new THREE.ConeGeometry(r, h, 22, 3, true), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) + h / 2) / h, a = Math.atan2(p.getZ(i), p.getX(i)), w = Math.sin(a * 7 + k * 1.3), lobe = 1 + 0.2 * (1 - t) * w + 0.06 * Math.sin(a * 13 + k); p.setXYZ(i, p.getX(i) * lobe, p.getY(i) - (1 - t) * (1 - t) * h * 0.22 * (0.6 + 0.4 * w), p.getZ(i) * lobe); } geo.computeVertexNormals(); return (firG[k] = geo); }
  function tree(g, x, z, s = 1, c = 0xffffff) { const bark = M(0xffffff, { tex: ['bark', 2, 3], roughness: 1 }), leaf = M(c, { tex: ['leaves', 3, 2], roughness: 1, side: THREE.DoubleSide }), ry = Math.abs(x * 12.9898 + z * 78.233) % 6.28;
    put(g, cyl(0.2 * s, 0.5 * s, 4.4 * s, 10), bark, x, 2.2 * s, z); put(g, cyl(0.5 * s, 0.85 * s, 0.7 * s, 10), bark, x, 0.3 * s, z);
    for (let k = 0; k < 7; k++) { const m = put(g, fir(k), leaf, x, (3.5 + k * 1.3) * s, z, [0, ry + k * 0.8, 0]); m.scale.setScalar(s); }
    put(g, cone(0.5 * s, 1.8 * s, 8), leaf, x, 13 * s, z); }
  // ごつごつした岩（頂点をゆらして形をくずす）
  function boulder(r, sy = 1) { const geo = new THREE.IcosahedronGeometry(r, r < 0.5 ? 2 : 3), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + (Math.sin(p.getX(i) * 3.1 + p.getY(i) * 1.7) + Math.sin(p.getZ(i) * 2.3 + p.getX(i))) * 0.09; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sy, p.getZ(i) * k); } geo.computeVertexNormals(); return geo; }
  // 浮島（芝の天面・土の層・岩の底・下がるつらら）
  function island(g, x, y, z, r) { const i = new THREE.Group(); i.position.set(x, y, z);
    put(i, cyl(r, r * 0.96, 0.7, 28), M(0xffffff, { tex: ['grass', 3, 3] }), 0, 0.2, 0); put(i, cyl(r * 0.97, r * 0.8, 1.3, 28), M(0xffffff, { tex: ['earth', 4, 1], roughness: 1 }), 0, -0.8, 0);
    put(i, new THREE.ConeGeometry(r * 0.82, r * 1.5, 9), ROCK(3, 2, 0xb8a898), 0, -1.4 - r * 0.75, 0, [Math.PI, 0.3, 0]);
    for (let k = 0; k < 5; k++) put(i, new THREE.ConeGeometry(r * 0.2, r * (0.5 + rnd() * 0.5), 6), ROCK(1, 1, 0xa89888), Math.cos(k * 1.3) * r * 0.5, -1.6 - r * 0.3, Math.sin(k * 1.3) * r * 0.5, [Math.PI, 0, 0]);
    for (let k = 0; k < 5; k++) put(i, boulder(0.3 + rnd() * 0.3), ROCK(), Math.cos(k * 2.2) * r * 0.78, 0.7, Math.sin(k * 2.2) * r * 0.78);
    g.add(i); anim(i, { bob: 0.7 }); return i; }
  // 石の灯ろう
  function lantern(g, x, z, s = 1) { put(g, cyl(0.7 * s, 0.9 * s, 0.5 * s, 6), ROCK(), x, 0.25 * s, z); put(g, cyl(0.28 * s, 0.34 * s, 2 * s, 8), ROCK(1, 2), x, 1.5 * s, z); put(g, box(1.1 * s, 0.9 * s, 1.1 * s), ROCK(), x, 2.9 * s, z); put(g, box(0.6 * s, 0.5 * s, 1.14 * s), Gl(0xffd98a), x, 2.9 * s, z); put(g, new THREE.ConeGeometry(1.2 * s, 0.9 * s, 4), ROCK(1, 1, 0x8a8a8a), x, 3.8 * s, z, [0, Math.PI / 4, 0]); }
  const SILVER = M(0xeef2fa, { roughness: 0.22, metalness: 1 });
  const gear = (g, x, y, z, r, c, d, n = 10) => { const w = new THREE.Group(); w.position.set(x, y, z); const mt = M(c, { roughness: 0.3, metalness: 0.85 }); put(w, torus(r, r * 0.3, Math.PI * 2, 30), mt); put(w, cyl(r * 0.4, r * 0.4, r * 0.5, 20), mt, 0, 0, 0, [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) put(w, rbox(r * 1.5, r * 0.16, r * 0.2, 0.04), mt, 0, 0, 0, [0, 0, i * Math.PI / 4]); for (let i = 0; i < n; i++) { const a = i * Math.PI * 2 / n; put(w, rbox(r * 0.42, r * 0.46, r * 0.5, 0.06), mt, Math.cos(a) * r * 1.32, Math.sin(a) * r * 1.32, 0, [0, 0, a]); } g.add(w); anim(w, { spinZ: d }); return w; };
  const scatter = (p, geo, mat, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D(); list.forEach((t, i) => { d.position.set(t[0], t[1], t[2]); d.rotation.set(t[3] || 0, t[4] || 0, t[5] || 0); d.scale.setScalar(t[6] || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); }); m.castShadow = true; m.frustumCulled = false; p.add(m); return m; };
  // よその作品のキャラクター（立体）を、場面の中に立たせる
  const guests = [];
  const guest = (g, file, x, z, ry = 0, sc = 3.4, kind = 'nod') => { const holder = new THREE.Group(); holder.position.set(x, 0, z); holder.rotation.y = ry; g.add(holder); guests.push({ file, holder, sc, kind, g, ph: guests.length * 1.3, sp: 0.82 + ((guests.length * 37) % 10) * 0.04 }); };
  // メンバーの似顔絵の人形: まるい頭・小さな体・点の目
  const mii = (g, x, z, o) => { const a = new THREE.Group(); a.position.set(x, 0.36, z); a.scale.setScalar(o.s || 1.95); a.rotation.y = o.ry || 0;
    const skin = M(o.skin || 0xf6cfa6, { roughness: 0.6 }), shirt = M(o.shirt, { roughness: 0.7 }), pants = M(o.pants || 0x2a3050, { roughness: 0.8 }), hair = M(o.hair, { roughness: 0.55 }), ink = M(0x241a16, { roughness: 0.5 });
    for (const s of [-1, 1]) { put(a, cyl(0.13, 0.11, 0.62, 10), pants, s * 0.17, 0.33, 0); put(a, ball(0.16, 10), M(0xffffff, { roughness: 0.5 }), s * 0.17, 0.07, 0.06).scale.set(1, 0.6, 1.5); }
    put(a, cyl(0.2, 0.36, 0.72, 16), shirt, 0, 0.96, 0); put(a, ball(0.2, 12), shirt, 0, 1.3, 0).scale.set(1, 0.5, 1);
    const arm = (s, up) => { const r = new THREE.Group(); r.position.set(s * 0.24, 1.24, 0); put(r, cyl(0.075, 0.065, 0.5, 8), shirt, 0, -0.25, 0); put(r, ball(0.09, 10), skin, 0, -0.53, 0); r.rotation.z = s * (up ? 2.5 : 0.35); a.add(r); return r; };
    arm(-1, false); const ar = arm(1, o.wave); if (o.wave) anim(ar, { swing: 0.3, base: 2.5 });
    const hd = new THREE.Group(); hd.position.set(0, 1.86, 0); put(hd, ball(0.5, 24), skin).scale.set(1, 1.06, 0.96);
    for (const s of [-1, 1]) { put(hd, ball(0.055, 10), ink, s * 0.17, 0.03, 0.445).scale.set(1, 1.5, 0.5); put(hd, rbox(0.15, 0.03, 0.03, 0.01), ink, s * 0.17, 0.2, 0.445, [0, 0, s * -0.12]); put(hd, ball(0.07, 8), M(0xffa8a0, { roughness: 0.8 }), s * 0.3, -0.1, 0.37).scale.set(1, 0.6, 0.4); }
    put(hd, ball(0.045, 8), M(0xe8b088, { roughness: 0.6 }), 0, -0.07, 0.48); put(hd, torus(0.12, 0.018, Math.PI, 12), ink, 0, -0.17, 0.44, [0, 0, Math.PI]);
    if (o.glasses) { for (const s of [-1, 1]) put(hd, torus(0.105, 0.014, Math.PI * 2, 16), ink, s * 0.17, 0.03, 0.47); put(hd, rbox(0.12, 0.02, 0.02, 0.005), ink, 0, 0.04, 0.49); }
    if (o.beard) put(hd, new THREE.SphereGeometry(0.505, 20, 10, 0, Math.PI, 1.95, 0.7), hair, 0, 0.02, 0.01).scale.set(1, 1.06, 0.97);
    const cap = (r, th, mat = hair) => { const m = put(hd, new THREE.SphereGeometry(r, 24, 14, 0, Math.PI * 2, 0, th), mat, 0, 0.03, -0.02); m.rotation.x = -0.42; return m; };
    const back = (th1, sy = 1) => { const m = put(hd, new THREE.SphereGeometry(0.545, 24, 14, Math.PI - 0.5, Math.PI + 1, 0.5, th1), hair, 0, 0.02, -0.02); m.scale.y = sy; return m; };
    if (o.style === 'beanie') { back(1.3); const hat = M(o.hat, { tex: ['cloth', 3, 2], roughness: 0.95 }); cap(0.56, 1.28, hat); put(hd, torus(0.5, 0.075, Math.PI * 2, 24), hat, 0, 0.2, -0.06, [Math.PI / 2 - 0.42, 0, 0]); }
    else { cap(0.535, 1.22); back(o.style === 'bob' ? 1.75 : o.style === 'pony' ? 1.5 : 1.3, o.style === 'bob' ? 1.12 : 1); }
    if (o.style === 'spiky') for (let k = 0; k < 7; k++) { const t = k / 6 * Math.PI; put(hd, cone(0.13, 0.36, 6), hair, Math.cos(t) * 0.36, 0.44 + Math.sin(t) * 0.14, 0.1 - (k % 2) * 0.24, [0.2, 0, (Math.cos(t)) * -0.8]); }
    if (o.style === 'pony') { put(hd, ball(0.16, 10), M(0xff5a5a, { roughness: 0.4 }), 0, 0.28, -0.5); put(hd, ball(0.24, 12), hair, 0, 0.04, -0.66).scale.set(0.8, 1.6, 0.8); }
    a.add(hd); anim(hd, { nodz: 1 }); g.add(a); if (o.hop) anim(a, { hop: o.hop }); return a; };
  // ---- 作り込み用の部品 ----
  const V3 = (p) => new THREE.Vector3(p[0], p[1], p[2]), UP = new THREE.Vector3(0, 1, 0);
  const TILE = (rx = 4, ry = 2, c = 0xffffff) => M(c, { tex: ['tile', rx, ry], roughness: 0.5, metalness: 0.2 }), GRAN = (rx = 2, ry = 2, c = 0xffffff) => M(c, { tex: ['granite', rx, ry], roughness: 0.7 }), VERM = (rx = 1, ry = 2) => M(0xffffff, { tex: ['vermilion', rx, ry], roughness: 0.45 }), PLAST = (rx = 2, ry = 1) => M(0xffffff, { tex: ['plaster', rx, ry], roughness: 0.8 });
  const INK = M(0x16161c, { roughness: 0.5 }), WHITE = M(0xffffff, { roughness: 0.5 }), GLASS = M(0x0c0f1c, { roughness: 0.12, metalness: 0.5 }), COPPER = M(0xd9844a, { roughness: 0.3, metalness: 0.9 });
  // 足し算で光る面（魔法陣・光の柱・炎）。Sm = けむり
  const Ad = (c, op = 0.5, o) => Gl(c, { transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
  const Sm = (c = 0xffffff, op = 0.45) => Gl(c, { transparent: true, opacity: op, depthWrite: false });
  // 回転体（杯・つぼ・ロケット）、管（ケーブル・手すり・縄）、押し出し（羽・星・破風）
  const lathe = (pts, seg = 20) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), Math.max(56, seg * 2));
  const tube = (pts, r = 0.1, seg = 20, rs = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(V3), closed), Math.round(seg * 1.5), r, Math.max(rs, 8), closed);
  const ext = (pts, depth, bevel = 0) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const q = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 24 }); q.translate(0, 0, -depth / 2); return q; };
  const starG = (r, depth = 0.3, n = 5, k = 0.45) => ext(Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + Math.PI / 2, q = i % 2 ? r * k : r; return [Math.cos(a) * q, Math.sin(a) * q]; }), depth, depth * 0.25);
  const heartG = (s = 1, depth = 0.2) => { const h = new THREE.Shape(); h.moveTo(0, -0.6 * s); h.bezierCurveTo(-1.2 * s, 0.2 * s, -0.7 * s, 1.1 * s, 0, 0.5 * s); h.bezierCurveTo(0.7 * s, 1.1 * s, 1.2 * s, 0.2 * s, 0, -0.6 * s); const q = new THREE.ExtrudeGeometry(h, { depth, bevelEnabled: false }); q.translate(0, 0, -depth / 2); return q; };
  // 2点をむすぶ丸棒と角材（部品どうしをきちんと繋ぐ）
  const rod = (g, mat, a, b, r = 0.08, r2 = r, seg = 8) => { const A = V3(a), d = V3(b).sub(A), m = put(g, cyl(r2, r, d.length(), seg), mat, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
  const beam = (g, mat, a, b, w = 0.2, t = w) => { const A = V3(a), d = V3(b).sub(A), m = put(g, box(w, d.length(), t), mat, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
  // 四角い錐台: 高さごとに幅を変える（curve = 石垣や屋根の反り、lift = 軒先の四すみの跳ね上げ、dT・dB = 奥行きの半分）
  const frust = (hwT, hwB, h, { dT = hwT, dB = hwB, curve = 0, lift = 0, rs = 4, hs = 1, flat = true } = {}) => { const q = new THREE.CylinderGeometry(1, 1, h, rs, hs, false, Math.PI / 4), p = q.attributes.position, R2 = Math.SQRT2 - 1;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < 1e-6) continue; const t = p.getY(i) / h + 0.5, f = Math.pow(Math.max(0, 1 - t), 1 + curve), c = x / r, s = z / r, m = Math.max(Math.abs(c), Math.abs(s)), cn = (1 / m - 1) / R2; p.setXYZ(i, c / m * (hwT + (hwB - hwT) * f), p.getY(i) + lift * cn * cn * f, s / m * (dT + (dB - dT) * f)); }
    const out = flat ? q.toNonIndexed() : q; out.computeVertexNormals(); return out; };
  // ぼんやりした光（灯り・きらめき）と、canvas に描く模様（魔法陣・しま模様）
  const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const glowT = cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const glowM = new Map(), glowK = { value: 500 };
  const glow = (g, x, y, z, s, c = 0xfff0b8, op = 0.8) => { const k = c + '|' + op; if (!glowM.has(k)) glowM.set(k, new THREE.SpriteMaterial({ map: glowT, color: c, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending })); const sp = new THREE.Sprite(glowM.get(k)); sp.position.set(x, y, z); sp.scale.setScalar(s); g.add(sp); return sp; };
  // 上が透ける光の柱（下から立ちのぼる）
  const beamT = cv(8, 128, (x) => { const gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,1)'); x.fillStyle = gr; x.fillRect(0, 0, 8, 128); });
  const pillar = (g, x, y, z, r, h, c, op = 0.5, r2 = r) => put(g, new THREE.CylinderGeometry(r2, r, h, 24, 1, true), new THREE.MeshBasicMaterial({ color: c, map: beamT, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), x, y + h / 2, z);
  // 矢じるし（地面に寝かせる。ry = 進む向き）
  const arrowG = ext([[-0.9, -0.35], [0.1, -0.35], [0.1, -0.8], [1, 0], [0.1, 0.8], [0.1, 0.35], [-0.9, 0.35]], 0.12); arrowG.rotateX(-Math.PI / 2);
  const arrow = (g, x, y, z, ry, c, s = 1) => { const m = put(g, arrowG, Gl(c), x, y, z, [0, ry, 0]); m.scale.setScalar(s); return m; };
  // 読みこんだ立体の小道具: 読めたら置く。高さ h にそろえ、足もとを y に合わせる。読めなくても何も起きない
  const propL = new GLTFLoader(); propL.setMeshoptDecoder(MeshoptDecoder); const propC = new Map(), pBox = new THREE.Box3(), pCen = new THREE.Vector3();
  const prop = (g, file, x, y, z, ry = 0, h = 4, o = {}) => { const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = ry; g.add(holder);
    if (!propC.has(file)) propC.set(file, new Promise((res) => propL.load(new URL(`./props/${file}`, import.meta.url).href, (gl) => res(gl.scene), undefined, () => res(null))));
    propC.get(file).then((src) => { if (!src) return; const m = src.clone(true); pBox.setFromObject(m); const s = h / (pBox.max.y - pBox.min.y); pBox.getCenter(pCen); m.scale.setScalar(s); m.position.set(-pCen.x * s, -pBox.min.y * s, -pCen.z * s);
      m.traverse((q) => { if (!q.isMesh) return; q.castShadow = true; q.receiveShadow = true; if (q.material.map) { q.material.map.anisotropy = 4; if (o.lit && !q.userData.lit) { q.material = q.material.clone(); q.material.emissive = new THREE.Color(0xffffff); q.material.emissiveMap = q.material.map; q.material.emissiveIntensity = o.lit; q.userData.lit = 1; } } }); holder.add(m); }).catch(() => {});
    return holder; };
  // 特注の白いだるま（七転び八起き）: 回転体の胴に、写真から起こした顔と腹のロゴ、左右に「コロブ×7」「オキル×8」。起き上がりこぼしのようにゆれる
  const daruma = (g, x, y, z, h = 10, ry = 0) => { const D = new THREE.Group(); D.position.set(x, y, z); D.rotation.y = ry; g.add(D); const R = new THREE.Group(); D.add(R); anim(R, { tilt: 0.09 });
    const P = [[0.001, 0], [0.36, 0], [0.4, 0.03], [0.42, 0.07], [0.5, 0.14], [0.6, 0.3], [0.655, 0.48], [0.64, 0.66], [0.57, 0.84], [0.44, 0.98], [0.27, 1.07], [0.1, 1.11], [0.001, 1.12]].map((q) => new THREE.Vector2(q[0], q[1])), S = h / 1.12;
    const K = new THREE.Group(); K.scale.set(S * 0.74, S, S * 0.7); R.add(K); put(K, new THREE.LatheGeometry(P, 48), M(0xf7f5ef, { roughness: 0.92 })); put(K, ball(0.085, 14), M(0xf7f5ef, { roughness: 0.92 }), 0, 0.6, 0.6).scale.set(1.15, 1, 0.7);
    const decal = (map, p0, uv) => { const geo = new THREE.LatheGeometry(P, 28, p0, Math.PI), a = geo.attributes.position, t = geo.attributes.uv; for (let i = 0; i < a.count; i++) t.setXY(i, uv(a.getX(i), a.getZ(i)), a.getY(i) / 1.12); const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.scale.setScalar(1.004); K.add(m); };
    decal(I('daruma_face.webp'), -Math.PI / 2, (px) => (px + 0.655) / 1.31);
    const word = (w, n, cx) => cv(512, 512, (c) => { c.fillStyle = '#101014'; c.textBaseline = 'middle'; c.font = '700 58px "Zen Maru Gothic", sans-serif'; const x0 = cx * 512 - 92; [...w].forEach((ch, i) => { c.textAlign = 'center'; c.fillText(ch, x0 + i * 92, 262); }); c.font = '700 44px ui-monospace, Menlo, monospace'; c.fillText('×', x0, 322); c.fillText(n, x0 + 184, 322); c.fillRect(x0 - 34, 350, 252, 4); });
    decal(word('コロブ', '7', 0.3), -Math.PI, (px, pz) => (pz + 0.655) / 1.31); decal(word('オキル', '8', 0.7), 0, (px, pz) => (0.655 - pz) / 1.31);
    return D; };
  // スマホ: 面取りした金属の枠・ガラス・画面の中の部品・ノッチ・側面ボタン・背面カメラ
  const UI0 = [[0, 3.05, 3.2, 0.7, 0xff8a3c], [-0.85, 1.55, 1.5, 1.7, 0x7fe3ff], [0.85, 1.55, 1.5, 1.7, 0xffd24a], [0, -0.1, 3.2, 1, 0xe6ecff], [0, -1.3, 3.2, 1, 0xe6ecff], [0, -2.75, 2.2, 0.8, 0x06c755]];
  const phoneObj = (g, x, y, z, s = 1, o = {}) => { const p = new THREE.Group(); p.position.set(x, y, z); p.scale.setScalar(s); if (o.r) p.rotation.set(o.r[0], o.r[1], o.r[2]);
    put(p, rbox(4.2, 8.4, 0.5, 0.5), M(0xaab2c8, { tex: ['metal', 1, 2], roughness: 0.3, metalness: 0.9 })); put(p, rbox(3.96, 8.16, 0.56, 0.4), GLASS);
    if (o.img) pic(p, o.img, 3.6, 7.5, 0, 0, 0.29); else { put(p, rbox(3.6, 7.6, 0.04, 0.3), Gl(o.bg ?? 0xf4f8ff), 0, 0, 0.275); (o.ui || UI0).forEach(([ux, uy, w, h, c]) => put(p, rbox(w, h, 0.08, 0.14), M(c, { roughness: 0.5 }), ux, uy, 0.31)); if (!o.ui) { for (const k of [-0.1, -1.3]) { put(p, cyl(0.28, 0.28, 0.06, 14), M(0x39d0ff, { roughness: 0.4 }), -1.15, k, 0.36, [Math.PI / 2, 0, 0]); put(p, rbox(1.7, 0.16, 0.04, 0.05), M(0x9aa3c0, { roughness: 0.6 }), 0.2, k + 0.14, 0.36); put(p, rbox(1.1, 0.14, 0.04, 0.05), M(0xc8cee0, { roughness: 0.6 }), -0.1, k - 0.16, 0.36); } } }
    put(p, rbox(1.1, 0.24, 0.06, 0.1), INK, 0, 3.6, 0.3); put(p, ball(0.07, 8), M(0x2a3a6a, { roughness: 0.1, metalness: 0.8 }), 0.3, 3.6, 0.32);
    put(p, rbox(0.1, 1.2, 0.22, 0.04), STEEL, 2.12, 1.5, 0); for (const yy of [2.3, 1.3]) put(p, rbox(0.1, 0.7, 0.22, 0.04), STEEL, -2.12, yy, 0);
    put(p, rbox(1.7, 1.7, 0.16, 0.4), M(0x2a3050, { roughness: 0.25, metalness: 0.7 }), -0.95, 2.9, -0.3); for (const [cx, cy] of [[-1.35, 3.3], [-0.55, 3.3], [-1.35, 2.5]]) { put(p, cyl(0.3, 0.3, 0.14, 16), STEEL, cx, cy, -0.4, [Math.PI / 2, 0, 0]); put(p, cyl(0.2, 0.2, 0.16, 14), GLASS, cx, cy, -0.41, [Math.PI / 2, 0, 0]); } put(p, cyl(0.12, 0.12, 0.15, 10), Gl(0xfff3c0), -0.55, 2.5, -0.4, [Math.PI / 2, 0, 0]);
    put(p, rbox(0.7, 0.1, 0.2, 0.04), INK, 0, -4.18, 0); for (const k of [-1, 1]) for (let j = 0; j < 3; j++) put(p, cyl(0.045, 0.045, 0.06, 6), INK, k * (0.75 + j * 0.2), -4.2, 0);
    g.add(p); return p; };
  // 円い石の台（場所の土台）。c = ふちの光の色
  const dais = (g, x, z, r, h, c) => { put(g, cyl(r, r * 1.06, h, 28), ROCK(4, 1, 0xcfc8bc), x, h / 2, z); put(g, cyl(r * 0.94, r * 0.94, 0.12, 28), GRAN(3, 3, 0xe8e4dc), x, h + 0.05, z); put(g, torus(r * 0.97, 0.09, Math.PI * 2, 36), Gl(c), x, h + 0.04, z, [Math.PI / 2, 0, 0]); };
  // 植木鉢の花
  const flowers = (g, x, y, z, s = 1, c = 0xff7aa8) => { put(g, lathe([[0.01, 0], [0.3 * s, 0], [0.42 * s, 0.6 * s], [0.36 * s, 0.6 * s]], 10), M(0xb8623c, { roughness: 0.8 }), x, y, z); put(g, ball(0.42 * s, 8), M(0x3f8c4a, { tex: ['leaves', 1, 1], roughness: 1 }), x, y + 0.75 * s, z).scale.y = 0.7; scatter(g, ball(0.13 * s, 6), M(c, { roughness: 0.6 }), Array.from({ length: 7 }, (_, k) => [x + Math.cos(k * 0.9) * 0.3 * s, y + (0.92 + (k % 3) * 0.08) * s, z + Math.sin(k * 0.9) * 0.3 * s])); };
  // かんたんな人（お客さん）: すそ広がりの体と丸い頭
  const pawn = (g, x, y, z, c, s = 1, skin = 0xf6cfa6) => { put(g, lathe([[0.01, 0], [0.5 * s, 0], [0.42 * s, 0.5 * s], [0.26 * s, 1.5 * s], [0.01, 1.62 * s]], 12), M(c, { roughness: 0.7 }), x, y, z); put(g, ball(0.36 * s, 12), M(skin, { roughness: 0.6 }), x, y + 1.95 * s, z); put(g, new THREE.SphereGeometry(0.38 * s, 12, 8, 0, Math.PI * 2, 0, 1.5), M(0x2a2018, { roughness: 0.6 }), x, y + 1.98 * s, z - 0.03 * s); };
  const GOLDE = M(0xffe08a, { tex: ['gold', 1, 1], roughness: 0.3, metalness: 0.75, emissive: 0xb87400, emissiveIntensity: 0.55 });   // 暗い所でも金色に見える金
  let gateCtl = null, gateP = 0, gateT = 0, heroCtl = null;   // はじまりの門の扉（0 = 閉じている、1 = ひらいた）
  let doorCtl = null, stepCtl = null;   // 扉のひらき具合・流れの今の段を、場面の外（スクロール）から動かす受け口
  const fuseRoots = [];   // まとめて描く単位（似顔絵の人形など）
  // しま模様（ひさし・サインポール）。diag = ななめ
  const stripeM = new Map(), stripe = (a, b, rx = 4, ry = 1, diag = false, c3) => { const k = [a, b, rx, ry, diag, c3].join(); if (!stripeM.has(k)) { const t = cv(64, 64, (x) => { x.fillStyle = a; x.fillRect(0, 0, 64, 64); if (diag) { x.lineWidth = 15; [[b, 0], [c3 || b, 32]].forEach(([c, o]) => { x.strokeStyle = c; for (let i = -64; i < 128; i += 64) { x.beginPath(); x.moveTo(i + o, 70); x.lineTo(i + o + 64, -6); x.stroke(); } }); } else { x.fillStyle = b; x.fillRect(0, 0, 32, 64); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); stripeM.set(k, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, side: THREE.DoubleSide })); } return stripeM.get(k); };
  // 流れを示す光の線: 点をなめらかにむすび、矢じりを並べ、光の粒を走らせる
  const flowLine = (g, pts, closed = false, n = 6, sp = 0.07, c = 0xfff3b0, cones = 16) => { const cv3 = new THREE.CatmullRomCurve3(pts.map(V3), closed); put(g, new THREE.TubeGeometry(cv3, 100, 0.1, 6, closed), Gl(c)); put(g, new THREE.TubeGeometry(cv3, 100, 0.34, 6, closed), Ad(c, 0.2));
    for (let k = closed ? 0 : 1; k < cones; k++) { const t = k / cones, p = cv3.getPointAt(t), m = put(g, cone(0.36, 0.95, 8), Gl(0xffe27a), p.x, p.y, p.z); m.quaternion.setFromUnitVectors(UP, cv3.getTangentAt(t)); }
    for (let k = 0; k < n; k++) anim(glow(g, 0, 0, 0, 2.6, 0xffffff, 0.95), { along: cv3, sp, ph: k / n / sp }); return cv3; };
  const ticks = [];   // 場面ごとの毎フレームの処理（その場面が見えている間だけ呼ぶ）
  const kit = { setStepCtl(f) { stepCtl = f; }, onFrame(g, f) { ticks.push([g, f]); }, renderer }; let build = null;
  build = {
    gate(g) { // ロゴの「2台のモニター」が門になっている。基板の台座と、光る柱の並木
      const slab = put(g, rbox(26, 0.8, 12, 0.2), M(0xffffff, { tex: ['circuit', 4, 2], lit: 0.55, roughness: 0.5 }), 0, 0.2, -1); slab.position.x = 0; anim(slab, {});   // 入り口の台。5 人が走り抜けたら沈んで、ふつうの道になる
      // 本物のロゴ（「IF」と「塾」の2台のモニター）をそのまま立体にして、道をまたぐ門にする。下をくぐって走る
      { const L = new THREE.Group(), u = 8.6 / 501, BK = M(0x121216, { roughness: 0.35, metalness: 0.3 }), CIR = M(0xffffff, { tex: ['circuit', 1, 3], lit: 0.7, roughness: 0.4 }); L.position.set(0, 10.6, 0); g.add(L);
        for (const s of [-1, 1]) { const x = s * 261 * u;
          put(L, rbox(501 * u, 345 * u, 1.1, 0.34), BK, x, 318.5 * u, 0);
          for (const f of [1, -1]) put(L, new THREE.PlaneGeometry(396 * u, 262 * u), new THREE.MeshBasicMaterial({ map: I((s * f < 0) ? 'logo_if.webp' : 'logo_juku.webp'), toneMapped: false }), x, 318.5 * u, f * 0.56, [0, f < 0 ? Math.PI : 0, 0]);
          put(L, rbox(68 * u, 84 * u, 0.7, 0.1), BK, x, 106 * u, 0); put(L, rbox(50 * u, 11 * u, 0.1, 0.04), Gl(0xffffff), x, 75 * u, 0.62);
          put(L, rbox(448 * u, 74 * u, 1.3, 0.3), BK, x, 37 * u, 0); put(L, ball(0.11, 8), Gl(0xff7a00), x + 190 * u, 37 * u, 0.66);
          glow(g, x, 10.6 + 318.5 * u, 1.2, 16, s < 0 ? 0xff9a4a : 0xbfe6ff, 0.22);
          // 門の柱（基板の質感）と、ロゴをのせる梁
          put(g, rbox(1.7, 10.2, 1.7, 0.2), CIR, s * 8.6, 5.1, 0); put(g, rbox(2.3, 0.5, 2.3, 0.1), Gl(s < 0 ? 0xff9a4a : 0x7fe3ff), s * 8.6, 0.55, 0); put(g, rbox(2.1, 0.4, 2.1, 0.1), Gl(s < 0 ? 0xff9a4a : 0x7fe3ff), s * 8.6, 10.0, 0);
        for (let i = 0; i < (s > 0 ? 3 : 6); i++) { const z = -12 - i * 9, h = 7 + (i % 3) * 3;   /* 右の列は、道が右へ曲がる手前まで（柱が道に立たないように） */ put(g, rbox(1.5, h, 1.5, 0.2), M(0xffffff, { tex: ['circuit', 1, 3], lit: 0.7, roughness: 0.4 }), s * (13 + (i % 2) * 5), h / 2, z); put(g, rbox(1.8, 0.4, 1.8, 0.1), Gl(s < 0 ? 0xff9a4a : 0x7fe3ff), s * (13 + (i % 2) * 5), h + 0.2, z); }
      }
        put(g, rbox(19.6, 0.5, 2.4, 0.15), M(0xffffff, { tex: ['circuit', 6, 1], lit: 0.6, roughness: 0.45 }), 0, 10.35, 0); put(g, rbox(19.8, 0.12, 2.5, 0.05), Gl(0x7fe3ff), 0, 10.05, 0); }
      // 門の扉: 光の格子の 2 枚の扉。5 人が走り抜けるときに、左右へ勢いよくひらく
      { const W = 7.75, H = 9.5, tex = cv(256, 320, (x, w, h) => { x.fillStyle = 'rgba(10,22,70,.78)'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(127,227,255,.9)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke(); } for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(0, i * h / 5); x.lineTo(w, i * h / 5); x.stroke(); }
          x.fillStyle = 'rgba(255,190,90,.95)'; x.font = '700 44px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['{ }', 'if', '=>', '< >', '( )', '0 1'].forEach((t, i) => x.fillText(t, (i % 2 ? 0.75 : 0.25) * w + (i % 3 - 1) * 8, (Math.floor(i / 2) * 2 + 1.5 + (i % 2)) * h / 5 - h / 10)); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); });
        const dm = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), seam = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, toneMapped: false }), leaves = [];
        for (const sd of [-1, 1]) { const D = new THREE.Group(); D.position.set(sd * 7.75, 0.6, 0); g.add(D); const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), dm); m.position.set(-sd * W / 2, H / 2, 0); D.add(m); const e = new THREE.Mesh(new THREE.PlaneGeometry(0.16, H), seam); e.position.set(-sd * (W - 0.08), H / 2, 0.02); D.add(e); leaves.push([D, sd]); }
        const burst = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: 0xfff0b8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); burst.position.set(0, 5.2, 0.3); g.add(burst);
        gateCtl = (p) => { const e = p * p * (3 - 2 * p); for (const [D, sd] of leaves) { D.rotation.y = sd * e * 1.75; D.visible = true; } dm.opacity = 0.9 - e * 0.35; const f = Math.sin(Math.PI * clamp(p * 1.3)); burst.material.opacity = f * 0.9; burst.scale.setScalar(6 + f * 22); slab.position.y = 0.2 - e * 1.0; slab.visible = e < 0.995; }; gateCtl(0); }
      for (let i = 0; i < 14; i++) anim(putSign(g, ['{ }', '< >', '0 1', '( )', '=>', '+ +'][i % 6], (rnd() - 0.5) * 44, 3 + rnd() * 16, -8 - rnd() * 40, { h: 1.6 + rnd() * 1.6, color: '#bfeaff', font: '700 190px ui-monospace, Menlo, monospace' }), { bob: 1.2 });
      buildDevzone(g, kit);
    },
    podium(g) { // 数字と受賞歴・メディア出演: 赤じゅうたんの両わきに、月桂冠つきのトロフィー・メダル・賞状・テレビカメラ・マイクとラジオ・新聞の束。奥に 48・20・55 の柱
      const silver = M(0xf4f8ff, { roughness: 0.25, metalness: 0.8, emissive: 0x6a7a9a, emissiveIntensity: 0.5 }), bronze = M(0xe09a5a, { roughness: 0.3, metalness: 0.75, emissive: 0x7a3a10, emissiveIntensity: 0.5 }), dkw = WOOD(1, 1, 0x4a2c1c), leafG = ball(0.3, 8); leafG.scale(0.42, 1.25, 0.18);
      // 赤じゅうたんと、金の柱・ビロードの綱
      put(g, box(5.6, 0.06, 33), M(0xc8283a, { tex: ['cloth', 3, 16], roughness: 1 }), 0, 0.15, 3); for (const s of [-1, 1]) { put(g, box(0.2, 0.07, 33), GOLDE, s * 2.6, 0.16, 3); const tops = []; for (let k = 0; k < 6; k++) { const z = 18 - k * 6; put(g, lathe([[0.01, 0], [0.42, 0], [0.4, 0.12], [0.1, 0.24], [0.08, 1.9], [0.16, 2], [0.01, 2.05]], 12), GOLDE, s * 4.1, 0, z); put(g, ball(0.17, 10), GOLDE, s * 4.1, 2.14, z); tops.push([s * 4.1, 1.9, z]); if (k) { const p = tops[k - 1]; put(g, tube([p, [s * 4.1, 1.35, z + 3], [s * 4.1, 1.9, z]], 0.07, 10, 6), M(0xa81c30, { tex: ['cloth', 6, 1], roughness: 1 })); } } }
      // トロフィー: 石と木の台座・銘板・脚・杯・左右の持ち手・月桂冠・てっぺんの星
      const trophy = (x, z, s, mat, ry = 0) => { const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(s); t.rotation.y = ry; g.add(t); const dm = mat.clone(); dm.side = THREE.DoubleSide;
        put(t, cyl(2, 2.2, 0.5, 8), GRAN(2, 1, 0x8a8f9c), 0, 0.25, 0); put(t, cyl(1.55, 1.75, 1, 8), dkw, 0, 1, 0); put(t, cyl(1.62, 1.62, 0.12, 8), mat, 0, 1.56, 0); put(t, rbox(1.1, 0.5, 0.06, 0.04), mat, 0, 1, 1.52); for (let k = 0; k < 2; k++) put(t, box(0.7, 0.05, 0.02), INK, 0, 1.08 - k * 0.16, 1.56);
        put(t, lathe([[0.95, 1.6], [0.5, 1.8], [0.22, 2.2], [0.18, 3], [0.36, 3.15], [0.2, 3.35], [0.32, 3.55]], 20), mat); put(t, lathe([[0.3, 3.55], [0.9, 3.85], [1.35, 4.6], [1.52, 5.6], [1.58, 6.4]], 28), dm); put(t, torus(1.58, 0.07, Math.PI * 2, 28), mat, 0, 6.4, 0, [Math.PI / 2, 0, 0]); put(t, torus(1.37, 0.05, Math.PI * 2, 28), mat, 0, 4.6, 0, [Math.PI / 2, 0, 0]);
        for (const d of [-1, 1]) { put(t, torus(0.68, 0.09, Math.PI, 16), mat, d * 1.5, 5.3, 0, [0, 0, d * -Math.PI / 2]); put(t, ball(0.12, 8), mat, d * 1.5, 5.98, 0); }
        const lv = []; for (const d of [-1, 1]) for (let j = 0; j < 11; j++) { const a = -1.25 + j * 0.2; lv.push([d * 2.75 * Math.cos(a), 4.1 + 2.75 * Math.sin(a), 0.5, 0, 0, d * (a + 0.5) * -1 + (j % 2 ? 0.5 : -0.5) * d, 1 - j * 0.03]); } scatter(t, leafG, mat, lv); for (const d of [-1, 1]) put(t, torus(2.75, 0.045, 2.2, 20), mat, 0, 4.1, 0.46, [0, 0, d > 0 ? -1.25 : Math.PI - 0.95]);
        anim(put(t, starG(0.8, 0.22), mat, 0, 7.6, 0), { spinY: 1.2, bob: 0.3 }); glow(t, 0, 7.6, 0, 5, 0xffe9a0, 0.7); return t; };
      trophy(-9.8, -9, 1.75, GOLDE, 0.35); trophy(10.4, -12, 1.15, silver, -0.4); trophy(-14.5, 1, 0.8, bronze, 0.6); trophy(13.6, -3.5, 0.62, GOLDE, -0.6);
      // メダルの台: 金・銀・銅がリボンで下がる
      { const X = 11.6, Z = 5.5, T = new THREE.Group(); T.position.set(X, 0, Z); T.rotation.y = -0.55; g.add(T); put(T, rbox(5, 0.3, 1.2, 0.08), dkw, 0, 0.15, 0); for (const s of [-1, 1]) put(T, rbox(0.2, 5, 0.2, 0.05), dkw, s * 2.2, 2.7, 0); put(T, rbox(4.8, 0.24, 0.24, 0.05), dkw, 0, 5.2, 0); [[-1.4, silver, 0x2f6fb8], [0, GOLDE, 0xd8341f], [1.4, bronze, 0x3f8f4a]].forEach(([x, m, c], k) => { const y = k === 1 ? 2.9 : 3.3, rb = M(c, { tex: ['cloth', 1, 2], roughness: 0.9 }); for (const d of [-1, 1]) beam(T, rb, [x + d * 0.34, 5.1, 0.06], [x + d * 0.05, y + 0.6, 0.06], 0.3, 0.04); put(T, torus(0.12, 0.035, Math.PI * 2, 10), m, x, y + 0.58, 0.06); put(T, cyl(0.62, 0.62, 0.12, 28), m, x, y, 0.06, [Math.PI / 2, 0, 0]); put(T, torus(0.55, 0.05, Math.PI * 2, 24), m, x, y, 0.13); put(T, starG(0.32, 0.06), m, x, y, 0.16); }); }
      // 賞状: 額・紙・金の印とリボン・3本脚の台
      [[-13.4, -3.5, 0.75, 3.2], [14, -8.5, -0.7, 3.4], [-8, 4.6, 0.5, 2.6]].forEach(([x, z, ry, w]) => { const e = new THREE.Group(); e.position.set(x, 0, z); e.rotation.y = ry; g.add(e); const h = w * 0.72, y = 2 + h / 2; rod(e, dkw, [-w * 0.42, 0, 0.5], [-0.2, y + h * 0.7, -0.2], 0.07); rod(e, dkw, [w * 0.42, 0, 0.5], [0.2, y + h * 0.7, -0.2], 0.07); rod(e, dkw, [0, 0, -1.3], [0, y + h * 0.7, -0.2], 0.07); put(e, rbox(w * 0.9, 0.12, 0.3, 0.03), dkw, 0, 1.86, 0.3);
        const f = new THREE.Group(); f.position.set(0, y, 0.22); f.rotation.x = -0.16; put(f, rbox(w + 0.5, h + 0.5, 0.16, 0.06), GOLDE); put(f, box(w, h, 0.04), M(0xffffff, { tex: ['paper', 1, 1], roughness: 0.9 }), 0, 0, 0.08); put(f, rbox(w * 0.5, 0.12, 0.02, 0.02), INK, 0, h * 0.3, 0.105); for (let k = 0; k < 4; k++) put(f, box(w * (k % 2 ? 0.6 : 0.72), 0.045, 0.02), M(0x6a6a72, { roughness: 0.7 }), 0, h * 0.1 - k * h * 0.11, 0.105); put(f, cyl(0.26, 0.26, 0.05, 16), M(0xd8341f, { roughness: 0.4 }), w * 0.3, -h * 0.32, 0.12, [Math.PI / 2, 0, 0]); for (const d of [-1, 1]) put(f, box(0.14, 0.44, 0.02), M(0xd8341f, { roughness: 0.6 }), w * 0.3 + d * 0.1, -h * 0.32 - 0.3, 0.11, [0, 0, d * 0.25]); e.add(f); });
      // テレビカメラ: 三脚・雲台・本体・レンズ・ファインダー・持ち手・ガンマイク・赤いランプ
      { const C = new THREE.Group(); C.position.set(8, 0, 5.5); C.rotation.y = -2.2; g.add(C); const bk = M(0x23262e, { roughness: 0.5, metalness: 0.4 }); for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; rod(C, bk, [Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7], [Math.cos(a) * 0.25, 3.3, Math.sin(a) * 0.25], 0.09, 0.07); rod(C, STEEL, [Math.cos(a) * 0.95, 1.5, Math.sin(a) * 0.95], [0, 1.3, 0], 0.035); put(C, ball(0.14, 8), INK, Math.cos(a) * 1.7, 0.08, Math.sin(a) * 1.7); } rod(C, STEEL, [0, 1.3, 0], [0, 3.4, 0], 0.07); put(C, cyl(0.4, 0.3, 0.3, 14), bk, 0, 3.45, 0); put(C, rbox(0.9, 0.2, 1.3, 0.06), STEEL, 0, 3.7, 0); rod(C, bk, [0.3, 3.6, -0.3], [1.3, 3, -1.5], 0.04); put(C, cyl(0.07, 0.07, 0.5, 8), INK, 1.36, 2.96, -1.56, [0.8, 0, 0.6]);
        put(C, rbox(1.1, 1.3, 2.6, 0.14), bk, 0, 4.45, -0.1); put(C, rbox(1.14, 0.4, 1.2, 0.08), M(0x3a4270, { roughness: 0.4 }), 0, 4.5, -0.3); put(C, rbox(0.9, 1, 0.7, 0.1), M(0x16161c, { roughness: 0.6 }), 0, 4.4, -1.6); put(C, cyl(0.52, 0.56, 0.5, 20), bk, 0, 4.45, 1.4, [Math.PI / 2, 0, 0]); put(C, cyl(0.46, 0.46, 0.7, 20), STEEL, 0, 4.45, 1.95, [Math.PI / 2, 0, 0]); put(C, cyl(0.6, 0.5, 0.5, 20), bk, 0, 4.45, 2.5, [Math.PI / 2, 0, 0]); put(C, cyl(0.5, 0.5, 0.04, 20), M(0x1a2a5a, { roughness: 0.05, metalness: 0.9 }), 0, 4.45, 2.76, [Math.PI / 2, 0, 0]); glow(C, 0, 4.45, 2.8, 1.4, 0x9ac8ff, 0.5); for (const z of [1.7, 2.2]) put(C, torus(0.48, 0.03, Math.PI * 2, 18), INK, 0, 4.45, z);
        rod(C, bk, [0, 5.1, -0.9], [0, 5.5, -0.8], 0.06); rod(C, bk, [0, 5.1, 0.7], [0, 5.5, 0.6], 0.06); rod(C, bk, [0, 5.5, -0.8], [0, 5.5, 0.6], 0.08); put(C, rbox(0.4, 0.4, 0.9, 0.06), bk, -0.8, 4.9, 0.3); put(C, cyl(0.22, 0.26, 0.2, 12), INK, -0.8, 4.9, -0.25, [Math.PI / 2, 0, 0]); put(C, cyl(0.13, 0.13, 1.8, 10), M(0x5a5a62, { tex: ['cloth', 1, 2], roughness: 1 }), 0.45, 5.35, 1.2, [Math.PI / 2, 0, 0]); rod(C, bk, [0.45, 5.1, 0.6], [0.45, 5.3, 0.7], 0.04); anim(put(C, ball(0.1, 8), Gl(0xff3a3a), 0.2, 5.14, 1.2), { pulse: 1 }); glow(C, 0.2, 5.14, 1.2, 1.2, 0xff3a3a, 0.8); }
      // ラジオとマイク: 小さな机・木のラジオ（スピーカー・つまみ・アンテナ）・卓上マイク・ひろがる音の輪
      { const T = new THREE.Group(); T.position.set(mobile ? -8.2 : -9, 0, 9.5); T.rotation.y = 0.7; g.add(T); put(T, cyl(1.7, 1.7, 0.14, 24), WOOD(2, 2, 0xd8a868), 0, 2.2, 0); put(T, lathe([[0.01, 0], [0.9, 0], [0.8, 0.12], [0.14, 0.3], [0.12, 2], [0.4, 2.14]], 14), dkw);
        put(T, rbox(2, 1.3, 0.8, 0.2), WOOD(2, 1, 0xb87a48), -0.3, 2.94, -0.2); put(T, cyl(0.46, 0.46, 0.06, 20), M(0x3a2a20, { tex: ['cloth', 3, 3], roughness: 1 }), -0.75, 2.95, 0.21, [Math.PI / 2, 0, 0]); put(T, torus(0.46, 0.04, Math.PI * 2, 20), GOLDE, -0.75, 2.95, 0.22); put(T, rbox(0.8, 0.3, 0.04, 0.03), M(0xfff0c0, { roughness: 0.3, emissive: 0xffd98a, emissiveIntensity: 0.6 }), 0.2, 3.2, 0.21); put(T, box(0.03, 0.26, 0.02), M(0xd8341f), 0.34, 3.2, 0.24); for (const x of [0, 0.42]) { put(T, cyl(0.13, 0.13, 0.1, 12), GOLDE, x, 2.76, 0.24, [Math.PI / 2, 0, 0]); } rod(T, STEEL, [0.5, 3.58, -0.4], [1.3, 5.2, -0.5], 0.025); put(T, ball(0.05, 6), STEEL, 1.3, 5.22, -0.5); put(T, torus(0.6, 0.05, Math.PI, 12), dkw, -0.3, 3.56, -0.2);
        put(T, cyl(0.3, 0.34, 0.08, 14), INK, 0.9, 2.31, 0.8); rod(T, STEEL, [0.9, 2.3, 0.8], [0.9, 2.9, 0.8], 0.03); rod(T, STEEL, [0.9, 2.9, 0.8], [0.6, 3.2, 1], 0.03); put(T, cyl(0.1, 0.08, 0.3, 10), INK, 0.52, 3.28, 1.06, [0.7, 0, 0.8]); put(T, ball(0.17, 10), M(0x8a8f9c, { tex: ['cloth', 2, 2], roughness: 0.8, metalness: 0.5 }), 0.42, 3.4, 1.14);
        for (let k = 0; k < 3; k++) anim(put(T, torus(0.9 + k * 0.5, 0.045, Math.PI * 0.6, 14), Gl(0xffb24a), -0.75, 2.95, 0.4, [0, 0, Math.PI * 0.2]), { pulse: 1 }); }
      // 新聞の束と、立てかけた記事
      { const N = new THREE.Group(); N.position.set(7.2, 0, -3); N.rotation.y = -0.5; g.add(N); const pp = M(0xf0ece0, { tex: ['paper', 1, 1], roughness: 0.95 }); for (let k = 0; k < 7; k++) put(N, rbox(2.2, 0.2, 1.6, 0.04), pp, (k % 2) * 0.06, 0.1 + k * 0.2, (k % 3) * 0.05, [0, (k % 3 - 1) * 0.06, 0]); put(N, box(0.08, 1.46, 1.64), INK, 0.4, 0.72, 0); put(N, box(2.24, 1.46, 0.08), INK, 0, 0.72, 0.2);
        const a = new THREE.Group(); a.position.set(2.4, 0, 0.3); a.rotation.set(-0.3, -0.5, 0); put(a, box(2.4, 3.2, 0.04), pp, 0, 1.6, 0); put(a, box(2, 0.3, 0.02), INK, 0, 2.9, 0.03); pic(a, 'lecture-group.webp', 2, 1.3, 0, 1.95, 0.03); for (let k = 0; k < 6; k++) put(a, box(k % 3 === 2 ? 1.3 : 2, 0.05, 0.02), M(0x6a6a72, { roughness: 0.7 }), k % 3 === 2 ? -0.35 : 0, 1.1 - k * 0.16, 0.03); N.add(a); rod(N, dkw, [2.4, 1.6, -0.6], [2.4, 0, -1.2], 0.05); }
      // 奥: 数字の柱（溝のある白い柱・金の輪と柱頭）
      [[-17, -19, 14, '48'], [16.5, -17, 16.5, '55'], [-6.4, -25, 8.5, '20']].forEach(([x, z, h, n]) => { put(g, cyl(2.7, 2.9, 0.5, 8), GRAN(2, 1, 0x9aa0b0), x, 0.25, z); put(g, cyl(2.3, 2.5, 0.5, 24), GRAN(2, 1), x, 0.75, z); put(g, cyl(1.85, 2, h, 28), PLAST(4, Math.ceil(h / 3)), x, 1 + h / 2, z); scatter(g, cyl(0.16, 0.18, h - 0.6, 6), PLAST(1, 3), Array.from({ length: 14 }, (_, k) => [x + Math.cos(k * 0.449) * 1.9, 1 + h / 2, z + Math.sin(k * 0.449) * 1.9]));
        for (const yy of [1.3, h + 0.7]) put(g, torus(2, 0.14, Math.PI * 2, 28), GOLDE, x, yy, z, [Math.PI / 2, 0, 0]); put(g, cyl(2.6, 2, 0.7, 28), GOLDE, x, h + 1.35, z); put(g, rbox(5.4, 0.4, 5.4, 0.1), GRAN(2, 1), x, h + 1.9, z); putSign(g, n, x, h + 4.6, z, { h: 3.6, color: '#fff3c0', glow: '#ff9a2f' }); anim(coin(g, x, h + 8, z, 1), { spinY: 1.2, bob: 0.3 }); });
      // 足もとの照明と、光の筋・フラッシュ
      [[-5.6, -15, -9.8, -9, 0xfff3b0], [-14.5, -13, -9.8, -9, 0x7fe3ff], [6, -17, 10.4, -12, 0xffb24a], [15, -7, 10.4, -12, 0xfff3b0]].forEach(([x, z, tx, tz, c]) => { put(g, cyl(0.5, 0.6, 0.3, 12), INK, x, 0.15, z); const l = new THREE.Group(); l.position.set(x, 0.7, z); l.lookAt(tx, 13, tz); put(l, cyl(0.5, 0.36, 0.9, 14), M(0x20222c, { roughness: 0.4, metalness: 0.7 }), 0, 0, 0, [Math.PI / 2, 0, 0]); put(l, new THREE.CylinderGeometry(2.6, 0.4, 17, 16, 1, true), Ad(c, 0.1), 0, 0, 9, [Math.PI / 2, 0, 0]); g.add(l); glow(g, x, 1, z, 2, c, 0.8); });
      for (let i = 0; i < 16; i++) anim(put(g, new THREE.OctahedronGeometry(0.22 + rnd() * 0.2), Gl(0xfffbe0), (rnd() < 0.5 ? -1 : 1) * (5 + rnd() * 13), 2 + rnd() * 15, 6 - rnd() * 26), { pulse: 1, spinY: 2 });
    },
    brackets(g) { // つくり方: 人が決めた枠（オレンジ）に、相棒のAIロボットが部品（水色）をはめて、1つのアプリを組み立てている。左の作業台と組み立てアーム、空には運ぶドローン
      const [bx, bz] = mobile ? [7.3, 3] : [7.2, 12]; const [hx, hz] = mobile ? [-3.5, 5.8] : [-4.6, 11.5];   // ロボットの立つ所と、人（キャラクター）の立つ所
      const white = M(0xf6f8ff, { roughness: 0.25, metalness: 0.1 }), blue = M(0x6fc4ff, { roughness: 0.3 }), cyan = Gl(0x7fe3ff), jt = M(0x8a93b0, { roughness: 0.3, metalness: 0.9 });
      // ---- AIロボット: 頭・バイザー・目の光・耳のアンテナ・首・胸のパネル・肩ひじ手首の関節・指 ----
      const rb = new THREE.Group(); rb.position.set(bx, 0.6, bz); rb.rotation.y = mobile ? 0 : -0.6; /* スマホはカメラが右を通るので、腕が道へ出ない向きに */ g.add(rb); anim(rb, { bob: 0.6 });
      put(rb, lathe([[0.3, 2], [0.78, 2.2], [0.98, 2.9], [0.92, 3.6], [0.62, 4], [0.3, 4.1]], 24), white); put(rb, torus(0.96, 0.07, Math.PI * 2, 28), blue, 0, 2.9, 0, [Math.PI / 2, 0, 0]); put(rb, torus(0.34, 0.09, Math.PI * 2, 20), jt, 0, 2.02, 0, [Math.PI / 2, 0, 0]);
      put(rb, rbox(1, 0.66, 0.14, 0.1), GLASS, 0, 3.35, 0.84, [-0.12, 0, 0]); [0.5, 0.8, 0.35].forEach((w, k) => put(rb, rbox(w, 0.08, 0.05, 0.03), Gl([0x7df0a0, 0x7fe3ff, 0xffb24a][k]), -0.38 + w / 2, 3.5 - k * 0.14, 0.93)); for (const s of [-1, 1]) put(rb, cyl(0.07, 0.07, 0.06, 10), Gl(s < 0 ? 0xff6b6b : 0x7df0a0), s * 0.3, 3.13, 0.95, [Math.PI / 2, 0, 0]);
      put(rb, rbox(0.9, 1, 0.5, 0.15), M(0xd8dce8, { roughness: 0.3, metalness: 0.6 }), 0, 3.2, -0.86); for (const s of [-1, 1]) put(rb, cyl(0.14, 0.18, 0.4, 10), jt, s * 0.24, 2.6, -0.95);
      put(rb, cyl(0.26, 0.32, 0.36, 16), jt, 0, 4.2, 0); put(rb, torus(0.3, 0.05, Math.PI * 2, 16), blue, 0, 4.24, 0, [Math.PI / 2, 0, 0]);
      const hd = new THREE.Group(); hd.position.set(0, 5.3, 0); rb.add(hd); anim(hd, { nodz: 1 });
      put(hd, rbox(2.4, 1.8, 2, 0.75), white); put(hd, rbox(2, 1.15, 0.5, 0.45), GLASS, 0, 0, 0.82); for (const s of [-1, 1]) { put(hd, ball(0.2, 12), cyan, s * 0.45, 0.1, 1.04).scale.set(1, 1.35, 0.4); put(hd, cyl(0.38, 0.38, 0.22, 18), blue, s * 1.22, 0, 0, [0, 0, Math.PI / 2]); put(hd, cyl(0.2, 0.2, 0.3, 14), jt, s * 1.28, 0, 0, [0, 0, Math.PI / 2]); }
      put(hd, torus(0.26, 0.05, Math.PI, 14), cyan, 0, -0.2, 1.06, [0, 0, Math.PI]); glow(hd, 0, 0, 1.2, 2.6, 0x7fe3ff, 0.5); rod(hd, jt, [1.3, 0.1, 0], [1.6, 1.3, 0], 0.035); anim(put(hd, ball(0.13, 10), Gl(0xffb24a), 1.6, 1.36, 0), { pulse: 1 }); rod(hd, jt, [0, 0.9, 0], [0, 1.5, 0], 0.04); anim(put(hd, ball(0.17, 10), Gl(0x39d0ff), 0, 1.6, 0), { pulse: 1 }); put(hd, cyl(0.2, 0.26, 0.12, 12), jt, 0, 0.92, 0);
      const arm = (s, up) => { const a = new THREE.Group(); a.position.set(s * 1.08, 3.75, 0); put(a, ball(0.3, 14), jt); put(a, rbox(0.3, 0.9, 0.3, 0.12), white, 0, -0.62, 0); put(a, ball(0.22, 12), jt, 0, -1.15, 0); const f = new THREE.Group(); f.position.set(0, -1.15, 0); f.rotation.x = up ? -0.9 : -0.25; put(f, rbox(0.26, 0.8, 0.26, 0.1), white, 0, -0.52, 0); put(f, torus(0.16, 0.05, Math.PI * 2, 12), blue, 0, -0.95, 0, [Math.PI / 2, 0, 0]); put(f, rbox(0.34, 0.26, 0.2, 0.08), jt, 0, -1.12, 0); for (let k = -1; k <= 1; k++) { put(f, rbox(0.085, 0.26, 0.1, 0.03), white, k * 0.115, -1.36, 0.02); put(f, rbox(0.085, 0.16, 0.1, 0.03), white, k * 0.115, -1.52, 0.07, [0.6, 0, 0]); } put(f, rbox(0.09, 0.2, 0.1, 0.03), white, s * -0.2, -1.2, 0.1, [0.4, 0, s * 0.6]);
        if (up) { put(f, rbox(0.9, 0.9, 0.3, 0.14), M(0x7fe3ff, { roughness: 0.3, emissive: 0x0a4a6a }), 0, -1.75, 0.3); glow(f, 0, -1.75, 0.4, 2.4, 0x7fe3ff, 0.5); } a.add(f); a.rotation.z = s * (up ? 2.5 : 0.25); rb.add(a); return a; };
      anim(arm(-1, true), { swing: 0.2, base: -2.5 }); arm(1, false);
      put(rb, new THREE.CylinderGeometry(0.2, 0.75, 1.5, 16, 1, true), Ad(0x7fe3ff, 0.45), 0, 1.2, 0); put(rb, torus(0.7, 0.05, Math.PI * 2, 24), cyan, 0, 0.5, 0, [Math.PI / 2, 0, 0]); glow(rb, 0, 1, 0, 3, 0x7fe3ff, 0.6);
      putSign(g, 'AI', bx, 9.3, bz, { h: 1.5, color: '#ffffff', glow: '#39d0ff', bg: '#12305acc' }); putSign(g, '人', hx, 7.9, hz, { h: 1.5, color: '#ffffff', glow: '#ff8a2f', bg: '#5a2a12cc' });
      // ---- 2人でつくっている大きなスマホ（道の上の空に浮かぶ）: はまった部品と、これからはまる枠 ----
      const PY = 19, PZ = -12, S = 1.9, slot = (x, y) => [x * S, PY + y * S, PZ + 0.7];
      phoneObj(g, 0, PY, PZ, S, { ui: [UI0[0], UI0[1], UI0[3], UI0[5]] }); [UI0[2], UI0[4]].forEach(([x, y, w, h]) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(box(w * S, h * S, 0.1)), new THREE.LineBasicMaterial({ color: 0xff8a3c })); e.position.set(...slot(x, y)); g.add(e); });
      for (const s of [-1, 1]) put(g, torus(9.4, 0.5, Math.PI * 0.6), M(0xf4f6ff, { roughness: 0.25, metalness: 0.5 }), s * 6.4, PY, PZ - 0.6, [0, 0, s > 0 ? -Math.PI * 0.3 : Math.PI * 0.7]); glow(g, 0, PY, PZ + 1, 30, 0xbfeaff, 0.35);
      // ロボットの手もと → 画面のあいた枠へ、部品が弧をえがいて飛んでいく（人の側からは枠が飛ぶ）
      for (let k = 0; k < 5; k++) { anim(put(g, rbox(1.3, 1.3, 0.36, 0.2), M(0x7fe3ff, { roughness: 0.3, emissive: 0x0a4a6a }), 0, 0, 0), { go: 0.16, a: [bx - 0.3, 13.5, bz - 0.5], b: slot(0.85, 1.55), arc: 3, fade: 1.3, ph: k * 1.25, spin: 0.8 }); anim(put(g, rbox(1.3, 1.3, 0.36, 0.2), M(0xff8a3c, { roughness: 0.3, emissive: 0x6a2a00 }), 0, 0, 0), { go: 0.16, a: [hx, 6, hz - 1], b: slot(0, -1.3), arc: 5, fade: 1.3, ph: k * 1.25 + 0.6, spin: 0.8 }); }
      // ---- 左: 組み立てアーム（台座・旋回台・2節の腕・油圧の棒・つかむ爪がスマホの角を支える）----
      { const yel = M(0xffb21a, { roughness: 0.4, metalness: 0.4 }), X = -11.5, Z = PZ; put(g, cyl(2.2, 2.5, 0.8, 8), GRAN(3, 1, 0x9aa0b0), X, 0.4, Z); put(g, cyl(1.5, 1.7, 0.7, 24), DARK, X, 1.15, Z); put(g, torus(1.5, 0.1, Math.PI * 2, 28), yel, X, 1.5, Z, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) put(g, rbox(0.3, 1.8, 1.3, 0.1), yel, X + s * 0.6, 2.3, Z);
        const p0 = [X, 2.6, Z], p1 = [X + 1.6, 9.2, Z], p2 = [-6.4, 12.4, Z + 0.4], p3 = [-4.9, 11.2, Z + 0.5]; put(g, cyl(0.5, 0.5, 1.5, 16), jt, ...p0, [0, 0, Math.PI / 2]); beam(g, yel, p0, p1, 0.9, 0.7); put(g, cyl(0.62, 0.62, 1.1, 16), jt, ...p1, [Math.PI / 2, 0, 0]); beam(g, yel, p1, p2, 0.7, 0.55); put(g, cyl(0.46, 0.46, 0.9, 16), jt, ...p2, [Math.PI / 2, 0, 0]); beam(g, yel, p2, p3, 0.45, 0.4);
        rod(g, STEEL, [X + 1.2, 1.9, Z + 0.5], [X + 1.5, 6.4, Z + 0.5], 0.14); rod(g, jt, [X + 1.2, 1.9, Z + 0.5], [X + 1.36, 4.2, Z + 0.5], 0.22); rod(g, STEEL, [X + 2.2, 7.6, Z - 0.4], [-8, 11.4, Z - 0.2], 0.1); for (let k = 1; k < 5; k++) put(g, box(0.92, 0.12, 0.72), INK, X + 1.6 * k / 5, 2.6 + 6.6 * k / 5, Z, [0, 0, -0.24]);
        put(g, rbox(0.8, 0.5, 0.9, 0.1), jt, ...p3); for (const d of [-1, 1]) { put(g, rbox(1.3, 0.22, 0.2, 0.06), yel, -4.4, 11.25, Z + 0.5 + d * 0.48, [0, 0, 0.1]); put(g, rbox(0.22, 0.6, 0.2, 0.06), yel, -3.84, 11.05, Z + 0.5 + d * 0.48); } anim(put(g, ball(0.22, 8), Gl(0xff8a3c), X, 3.5, Z + 0.72), { pulse: 1 });
        put(g, tube([[X - 0.4, 1.6, Z + 0.8], [X - 0.2, 5, Z + 0.9], [X + 1, 9.6, Z + 0.6], [-8, 12.1, Z + 0.7], [-5.6, 11.9, Z + 0.8]], 0.07, 30, 5), INK); }
      // ---- 左手前: 作業台（設計図・ノートPC・工具・部品の箱）----
      { const T = new THREE.Group(); T.position.set(-9, 0, 3.4); T.rotation.y = 0.55; g.add(T); put(T, rbox(4.6, 0.22, 2.4, 0.06), WOOD(2, 1, 0xd8a868), 0, 2.2, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) put(T, rbox(0.22, 2.1, 0.22, 0.04), WOOD(1, 2, 0x8a5a34), s * 2.05, 1.05, d * 0.95); put(T, rbox(4.2, 0.14, 0.14, 0.03), WOOD(2, 1, 0x8a5a34), 0, 0.6, -0.95); put(T, rbox(4.2, 0.1, 1.9, 0.03), WOOD(2, 1, 0xc9a070), 0, 0.6, 0);
        put(T, box(2.2, 0.02, 1.5), M(0x2f6fb8, { roughness: 0.8 }), -0.9, 2.33, 0.1, [0, 0.12, 0]); [[0, 0.5, 1.6, 0.04], [0, 0, 1.2, 0.04], [0, -0.45, 1.7, 0.04], [-0.7, 0.1, 0.04, 1], [0.6, 0.1, 0.04, 1]].forEach(([x, z, w, d]) => put(T, box(w, 0.012, d), WHITE, -0.9 + x, 2.345, 0.1 + z, [0, 0.12, 0])); put(T, cyl(0.12, 0.12, 2, 10), M(0xe8ecf8, { tex: ['paper', 1, 1] }), -0.6, 2.43, -0.9, [0, 0.3, Math.PI / 2]);
        put(T, rbox(1.3, 0.06, 0.9, 0.03), M(0xd8dce8, { roughness: 0.25, metalness: 0.8 }), 1.2, 2.34, 0.2); const lid = new THREE.Group(); lid.position.set(1.2, 2.36, -0.25); lid.rotation.x = -0.3; put(lid, rbox(1.3, 0.9, 0.05, 0.03), M(0xd8dce8, { roughness: 0.25, metalness: 0.8 }), 0, 0.45, 0); pic(lid, 'codex-screen.webp', 1.18, 0.78, 0, 0.45, 0.03); T.add(lid);
        put(T, lathe([[0.01, 0], [0.16, 0], [0.18, 0.36], [0.15, 0.36]], 12), M(0xff8a3c, { roughness: 0.4, side: THREE.DoubleSide }), 2.0, 2.31, 0.75); put(T, torus(0.1, 0.03, Math.PI, 10), M(0xff8a3c, { roughness: 0.4 }), 2.18, 2.5, 0.75, [0, 0, -Math.PI / 2]);
        rod(T, STEEL, [-2, 2.36, 0.85], [-1.2, 2.36, 0.95], 0.05); put(T, torus(0.12, 0.045, Math.PI * 1.5, 10), STEEL, -2.05, 2.36, 0.84, [Math.PI / 2, 0, 0]); put(T, rbox(0.16, 0.1, 0.6, 0.03), M(0xd8341f, { roughness: 0.5 }), 0.2, 2.36, 0.9); rod(T, STEEL, [0.2, 2.36, 0.6], [0.2, 2.36, 0.2], 0.03);
        put(T, rbox(1.5, 0.8, 0.8, 0.06), M(0xd8341f, { roughness: 0.4, metalness: 0.4 }), -1.2, 1.06, 0.2); put(T, torus(0.3, 0.05, Math.PI, 10), INK, -1.2, 1.46, 0.2); put(T, rbox(0.3, 0.2, 0.06, 0.02), GOLDE, -1.2, 1.2, 0.62);
        [[3.4, 0.6, 0.3, 1.2, 0xff8a3c], [3.2, 1.6, 0.5, 0.8, 0x7fe3ff], [4.4, 0.45, -0.6, 0.9, 0xffd24a]].forEach(([x, y, z, s, c], k) => { put(T, rbox(s, s, s, 0.08), WOOD(1, 1, 0xe8c08a), x, y, z, [0, k * 0.5, 0]); put(T, rbox(s * 0.6, s * 0.6, 0.08, 0.06), M(c, { roughness: 0.4 }), x + Math.sin(k * 0.5) * s * 0.5, y, z + Math.cos(k * 0.5) * s * 0.5, [0, k * 0.5, 0]); }); }
      // ---- 空: 部品を運ぶドローン ----
      [[8.5, 21, -15, 0xffd24a], [-7.5, 26, -17, 0x7fe3ff], [5, 28.5, -19, 0xff8a3c]].forEach(([x, y, z, c], i) => { const d = new THREE.Group(); d.position.set(x, y, z); put(d, rbox(1.3, 0.5, 1.3, 0.2), white); put(d, ball(0.26, 10), GLASS, 0, -0.1, 0.56); put(d, ball(0.1, 8), Gl(0x7fe3ff), 0, -0.1, 0.8);
        for (const s of [-1, 1]) for (const t of [-1, 1]) { rod(d, jt, [s * 0.5, 0.1, t * 0.5], [s * 1.3, 0.2, t * 1.3], 0.06); put(d, cyl(0.12, 0.12, 0.3, 8), jt, s * 1.3, 0.3, t * 1.3); put(d, cyl(0.62, 0.62, 0.03, 16), Sm(0xdfe8ff, 0.45), s * 1.3, 0.47, t * 1.3); }
        for (const s of [-1, 1]) rod(d, jt, [s * 0.4, -0.25, 0], [s * 0.55, -0.95, 0], 0.04); put(d, rbox(1.3, 1, 0.3, 0.14), M(c, { roughness: 0.4 }), 0, -1.45, 0); g.add(d); anim(d, { bob: 1.2, sway: 0.5 }); });
      for (let i = 0; i < 9; i++) anim(put(g, rbox(0.8, 0.8, 0.8, 0.15), M([0xff8a3c, 0x39d0ff, 0xffe27a][i % 3], { roughness: 0.3, metalness: 0.3 }), -6 - rnd() * 22, 6 + rnd() * 16, -16 - rnd() * 18), { spin: 0.6, bob: 0.9 });
    },
    stairs(g) { buildKata(g, kit); },
    islands(g) { // 浮島3つ = たのめること3つ。左: AI導入・アプリ開発の工房 / 奥: 社員のAI研修の教室 / 右: アシュラ（自分で作る道具）の発射台。吊り橋でつながり、いっしょに浮き沈みする
      const W = new THREE.Group(); g.add(W); anim(W, { bob: 0.5 });
      const ix = mobile ? 10.4 : 12.6, PA = [-ix, 7, mobile ? -11 : -5, 5.8], PB = [0, 13.6, -27, 6.6], PC = [ix, 7.6, mobile ? -13 : -7, 5.8];
      // 島: 芝の天面（y=0）・土の層・えぐれた岩の底・つらら岩・ふちの岩と草花
      const isle = ([x, y, z, r], deep = 0.8) => { const i = new THREE.Group(); i.position.set(x, y, z); W.add(i); const under = (q) => -1.7 - r * deep * Math.pow(Math.max(0, 1 - q / (r * 0.87)), 1.25);
        put(i, cyl(r, r * 0.97, 0.6, 28), M(0xffffff, { tex: ['grass', 3, 3] }), 0, -0.3, 0); put(i, cyl(r * 0.98, r * 0.86, 1.1, 28), M(0xffffff, { tex: ['earth', 5, 1], roughness: 1 }), 0, -1.15, 0);
        put(i, lathe([0, 0.2, 0.42, 0.62, 0.8, 0.92, 1].map((k) => [Math.max(0.01, r * 0.87 * k), under(r * 0.87 * k)]), 9), ROCK(4, 2, 0xb8a898));
        const st = [], bd = [], tf = [], fl = []; for (let k = 0; k < 8; k++) { const a = k * 0.83 + r, q = r * (0.25 + rnd() * 0.5), s = 0.7 + rnd() * 0.9; st.push([Math.cos(a) * q, under(q) - 0.6 * s, Math.sin(a) * q, Math.PI, 0, 0, s]); }
        for (let k = 0; k < 9; k++) { const a = k * 0.7 + r * 2; bd.push([Math.cos(a) * r * 0.93, 0.1, Math.sin(a) * r * 0.93, rnd(), rnd() * 3, 0, 0.6 + rnd() * 0.8]); }
        for (let k = 0; k < 26; k++) { const a = rnd() * 6.28, q = r * (0.55 + rnd() * 0.4); (k % 3 ? tf : fl).push([Math.cos(a) * q, k % 3 ? 0.2 : 0.3, Math.sin(a) * q, 0, rnd() * 3, 0, 0.7 + rnd() * 0.7]); }
        scatter(i, cone(0.5, 1.5, 6), ROCK(1, 1, 0xa89888), st); scatter(i, boulder(0.4), ROCK(), bd); scatter(i, cone(0.14, 0.5, 5), M(0x4a9a4a, { roughness: 1 }), tf); scatter(i, ball(0.13, 6), M(0xffd24a, { roughness: 0.6 }), fl); return i; };
      // 絵の看板（2本の柱で立てる）
      const board = (p, img, x, z, ry, w = 3.6) => { const b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = ry; const h = w * 2 / 3; for (const s of [-1, 1]) { put(b, cyl(0.09, 0.11, 1.5 + h, 8), WOOD(1, 2, 0x8a5a34), s * (w / 2 + 0.1), (1.5 + h) / 2, -0.1); put(b, ball(0.14, 8), GOLDE, s * (w / 2 + 0.1), 1.6 + h, -0.1); } put(b, rbox(w + 0.36, h + 0.36, 0.2, 0.08), WOOD(2, 1, 0x9a6a3c), 0, 1.3 + h / 2, 0); pic(b, img, w, h, 0, 1.3 + h / 2, 0.11); put(b, rbox(w + 0.7, 0.14, 0.5, 0.05), TILE(3, 1), 0, 1.56 + h, 0); p.add(b); };
      // 窓: 白い枠・灯りのともるガラス・十字の桟・窓台・よろい戸・花の箱
      const win = (p, x, y, z, ry, w = 1, h = 1.2) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; put(q, rbox(w + 0.26, h + 0.26, 0.16, 0.04), WHITE); put(q, box(w, h, 0.08), Gl(0xffe9a0), 0, 0, 0.06); put(q, box(0.07, h, 0.1), WHITE, 0, 0, 0.09); put(q, box(w, 0.07, 0.1), WHITE, 0, 0, 0.09); put(q, rbox(w + 0.5, 0.12, 0.36, 0.04), GRAN(1, 1), 0, -h / 2 - 0.19, 0.12);
        for (const s of [-1, 1]) put(q, rbox(0.36, h + 0.14, 0.08, 0.03), M(0x2f8f8a, { roughness: 0.6 }), s * (w / 2 + 0.34), 0, 0.04); put(q, rbox(w + 0.1, 0.24, 0.3, 0.04), WOOD(1, 1, 0x8a5a34), 0, -h / 2 - 0.02, 0.3); for (let k = 0; k < 4; k++) put(q, ball(0.13, 6), M(k % 2 ? 0xff7aa8 : 0xff5a5a, { roughness: 0.6 }), -w / 2 + 0.16 + k * (w - 0.3) / 3, -h / 2 + 0.2, 0.3); p.add(q); };
      // ---- 左の島: AI導入・アプリ開発の工房（レンガの家・瓦屋根・煙突・配管とタンク・アンテナ・組み上がったスマホ）----
      const A = isle(PA); { const H = new THREE.Group(); H.position.set(-1.2, 0, -1); H.rotation.y = 0.4; A.add(H); const brick = (rx, ry) => M(0xffffff, { tex: ['brick', rx, ry] }), wd = WOOD(1, 2, 0x6a4426);
        put(H, rbox(5.8, 0.36, 4.6, 0.08), GRAN(3, 1), 0, 0.18, 0); put(H, box(5, 3.4, 3.8), brick(3, 2), 0, 2.06, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) put(H, rbox(0.42, 3.4, 0.42, 0.05), PLAST(1, 2), s * 2.5, 2.06, d * 1.9);
        put(H, rbox(5.6, 0.3, 4.4, 0.06), WOOD(3, 1, 0x8a5a34), 0, 3.9, 0); put(H, frust(1.25, 3.6, 2.3, { dT: 0.08, dB: 3, curve: 0.5, lift: 0.55, rs: 16, hs: 5, flat: false }), TILE(8, 2), 0, 5.2, 0); put(H, rbox(2.8, 0.26, 0.36, 0.1), INK, 0, 6.4, 0); for (const s of [-1, 1]) put(H, ball(0.22, 8), GOLDE, s * 1.4, 6.44, 0);
        put(H, box(0.8, 2.4, 0.8), brick(1, 1), 1.6, 5.7, -0.9); put(H, rbox(1.06, 0.18, 1.06, 0.05), GRAN(1, 1), 1.6, 6.98, -0.9); put(H, cyl(0.2, 0.26, 0.44, 10), INK, 1.6, 7.28, -0.9); for (let k = 0; k < 3; k++) anim(put(H, ball(0.36 + k * 0.2, 10), Sm(0xffffff, 0.5 - k * 0.12), 1.6 + k * 0.35, 7.9 + k * 0.9, -0.9), { bob: 0.6, pulse: 1 });
        // 扉・踏み石・ひさし・灯り
        put(H, rbox(1.5, 2.5, 0.24, 0.06), wd, 0, 1.6, 1.9); put(H, rbox(1.14, 2.14, 0.14, 0.05), M(0x2f6fb8, { roughness: 0.5 }), 0, 1.45, 1.98); for (const yy of [1.95, 0.95]) put(H, rbox(0.8, 0.78, 0.05, 0.04), M(0x4a8ad8, { roughness: 0.5 }), 0, yy, 2.05); put(H, ball(0.09, 8), GOLDE, 0.4, 1.42, 2.1);
        put(H, rbox(2.2, 0.2, 0.8, 0.05), GRAN(1, 1), 0, 0.1, 2.6); put(H, rbox(1.7, 0.2, 0.5, 0.05), GRAN(1, 1), 0, 0.3, 2.45);
        put(H, box(2.3, 0.08, 1.2), M(0xff8a3c, { tex: ['cloth', 2, 1], roughness: 0.9 }), 0, 3.12, 2.42, [0.42, 0, 0]); for (const s of [-1, 1]) rod(H, STEEL, [s * 1.05, 2.75, 1.9], [s * 1.05, 2.9, 2.94], 0.035);
        rod(H, INK, [1.0, 2.6, 1.9], [1.0, 2.6, 2.2], 0.03); put(H, ball(0.14, 8), Gl(0xfff0c0), 1.0, 2.46, 2.2); glow(H, 1.0, 2.46, 2.2, 1.4, 0xffd98a, 0.7);
        win(H, -1.7, 2.3, 1.9, 0); win(H, 1.7, 2.3, 1.9, 0); win(H, 2.5, 2.3, 0, Math.PI / 2, 1.3); win(H, -2.5, 2.3, -0.9, -Math.PI / 2, 0.9);
        // つり看板（歯車）・配管とタンク・屋根のアンテナ
        rod(H, INK, [2.5, 3.6, 1.5], [3.7, 3.6, 1.5], 0.05); rod(H, INK, [2.5, 3.1, 1.5], [3.3, 3.6, 1.5], 0.03); for (const dx of [2.85, 3.45]) rod(H, INK, [dx, 3.6, 1.5], [dx, 3.3, 1.5], 0.02); put(H, rbox(1, 0.9, 0.1, 0.06), WOOD(1, 1, 0xd8a868), 3.15, 2.85, 1.5); gear(H, 3.15, 2.85, 1.58, 0.24, 0xd9a441, 0.8, 8);
        put(H, cyl(0.7, 0.7, 1.9, 16), STEEL, -3.5, 1.55, 0.7); put(H, new THREE.SphereGeometry(0.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), STEEL, -3.5, 2.5, 0.7).scale.y = 0.6; for (const yy of [1.0, 2.1]) put(H, torus(0.71, 0.05, Math.PI * 2, 20), COPPER, -3.5, yy, 0.7, [Math.PI / 2, 0, 0]); for (let k = 0; k < 3; k++) rod(H, INK, [-3.5 + Math.cos(k * 2.1) * 0.55, 0, 0.7 + Math.sin(k * 2.1) * 0.55], [-3.5 + Math.cos(k * 2.1) * 0.55, 0.62, 0.7 + Math.sin(k * 2.1) * 0.55], 0.06);
        put(H, tube([[-3.5, 2.9, 0.7], [-3.5, 3.3, 0.7], [-3.2, 3.5, 0.7], [-2.7, 3.5, 0.7], [-2.5, 3.5, 0.7]], 0.09, 16, 8), COPPER); put(H, tube([[-2.8, 1.2, 0.7], [-2.6, 1.2, 0.7], [-2.5, 1.2, 0.7]], 0.09, 4, 8), COPPER); put(H, cyl(0.16, 0.16, 0.05, 12), WHITE, -3.5, 1.6, 1.41, [Math.PI / 2, 0, 0]); put(H, torus(0.2, 0.04, Math.PI * 2, 14), M(0xd8341f, { roughness: 0.4 }), -2.8, 1.2, 0.92);
        rod(H, STEEL, [-1.7, 5.4, 0.9], [-1.7, 7.4, 0.9], 0.05); put(H, lathe([[0.02, 0], [0.4, 0.08], [0.7, 0.3]], 14), M(0xe8ecf4, { roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide }), -1.7, 7.3, 0.9, [0.9, 0.6, 0]); anim(put(H, ball(0.1, 8), Gl(0xff5a5a), -1.7, 7.5, 0.9), { pulse: 1 });
        // 家の前で組み上がったスマホと、まわる歯車
        const ph = phoneObj(A, 3.1, 3.1, 1.9, 0.56, { r: [-0.1, 0.25, 0] }); put(A, rbox(2.2, 0.5, 1.5, 0.12), M(0xff8a3c, { roughness: 0.4 }), 3.1, 0.25, 1.75, [0, 0.25, 0]); rod(A, STEEL, [3.25, 0.4, 1.2], [3.2, 3, 1.55], 0.07);
        gear(A, 1.6, 0.9, 3.6, 0.5, 0x9fb0c8, -0.7, 8); gear(A, 0.75, 1.25, 3.6, 0.36, 0xd9a441, 1, 8); board(A, 'svc_1.webp', -2.6, 3.9, 0.5, 3); tree(A, -4, -3, 0.45); tree(A, 3.9, -2.4, 0.5); }
      // ---- 奥の島: 社員のAI研修の教室（東屋・机とノートPC・絵の看板・角帽）----
      const B = isle(PB, 0.5); { prop(B, 'Pavilion.glb', 0, 0, -1.8, 0, 7.4); board(B, 'svc_2.webp', -4.1, 3.3, 0.35, 3); const dk = WOOD(1, 1, 0xd8a868), sil = M(0xd8dce8, { roughness: 0.25, metalness: 0.8 });
        [[-1.6, 3.2], [0.6, 3.2], [2.8, 3.2], [-0.5, 4.7], [1.7, 4.7]].forEach(([x, z]) => { put(B, rbox(1.6, 0.1, 0.8, 0.04), dk, x, 0.95, z); for (const s of [-1, 1]) put(B, rbox(0.08, 0.92, 0.7, 0.03), STEEL, x + s * 0.7, 0.46, z); put(B, rbox(0.62, 0.04, 0.42, 0.02), sil, x, 1.02, z); put(B, rbox(0.62, 0.42, 0.03, 0.02), sil, x, 1.22, z - 0.24, [-0.25, 0, 0]); put(B, box(0.54, 0.34, 0.01), Gl(0x7fe3ff), x, 1.22, z - 0.22, [-0.25, 0, 0]); put(B, cyl(0.3, 0.3, 0.1, 12), dk, x, 0.6, z + 0.78); put(B, cyl(0.05, 0.05, 0.56, 6), STEEL, x, 0.3, z + 0.78); put(B, cyl(0.26, 0.28, 0.05, 12), STEEL, x, 0.03, z + 0.78); });
        for (let k = 0; k < 3; k++) put(B, rbox(0.9, 0.22, 0.66, 0.04), M([0xd8341f, 0x2f6fb8, 0x3f8f4a][k], { roughness: 0.6 }), 4.3, 0.11 + k * 0.22, 2.2, [0, k * 0.4, 0]);
        const cap = new THREE.Group(); cap.position.set(0, 9.4, -1.8); put(cap, rbox(2.6, 0.12, 2.6, 0.04), INK, 0, 0.3, 0, [0, Math.PI / 4, 0]); put(cap, cyl(0.8, 0.9, 0.6, 16), INK, 0, 0, 0); put(cap, ball(0.12, 8), GOLDE, 0, 0.4, 0); rod(cap, GOLDE, [0, 0.38, 0], [1.2, 0.36, 0.5], 0.03); rod(cap, GOLDE, [1.2, 0.36, 0.5], [1.25, -0.5, 0.52], 0.03); put(cap, cyl(0.07, 0.11, 0.4, 8), GOLDE, 1.25, -0.7, 0.52); cap.rotation.z = 0.12; B.add(cap); anim(cap, { spinY: 0.6, bob: 0.5 }); glow(B, 0, 9.4, -1.8, 5, 0xffe27a, 0.45); }
      // ---- 右の島: アシュラ（自分で作る道具）の発射台。外板のロケットが噴射して浮き、鉄塔のアームが離れたところ ----
      const C = isle(PC); { put(C, cyl(4.3, 4.6, 0.5, 8), GRAN(4, 1, 0xb8bcc8), 0.3, 0.25, 0); put(C, torus(3.8, 0.12, Math.PI * 2, 32), M(0xffd24a, { roughness: 0.4, emissive: 0x6a5000 }), 0.3, 0.5, 0, [Math.PI / 2, 0, 0]); put(C, cyl(1.9, 1.9, 0.05, 20), INK, 0.3, 0.52, 0);
        const R = new THREE.Group(); R.position.set(0.3, 2.3, 0); C.add(R); anim(R, { bob: 0.5 }); const hull = M(0xffffff, { tex: ['hull', 3, 3], roughness: 0.35, metalness: 0.5 }), red = M(0xe8452c, { roughness: 0.3, metalness: 0.3 }), bell = M(0x30364f, { roughness: 0.4, metalness: 0.8, side: THREE.DoubleSide });
        put(R, lathe([[1.0, 0.9], [0.85, 1.3], [0.6, 1.7], [0.5, 1.95]], 20), bell); put(R, lathe([[0.9, 1.95], [1.42, 2.5], [1.5, 3.2], [1.5, 7.2], [1.42, 8], [1.2, 8.9]], 28), hull); put(R, lathe([[1.2, 8.9], [0.95, 9.8], [0.55, 10.7], [0.2, 11.2], [0.01, 11.38]], 28), red); rod(R, STEEL, [0, 11.3, 0], [0, 12.2, 0], 0.035); put(R, ball(0.09, 8), Gl(0xff5a5a), 0, 12.25, 0);
        for (const yy of [3.3, 7.3]) put(R, torus(1.52, 0.1, Math.PI * 2, 28), red, 0, yy, 0, [Math.PI / 2, 0, 0]); put(R, torus(1.22, 0.08, Math.PI * 2, 28), GOLDE, 0, 8.9, 0, [Math.PI / 2, 0, 0]);
        for (const [yy, r] of [[6.1, 0.62], [4.6, 0.36]]) { put(R, torus(r, r * 0.2, Math.PI * 2, 20), STEEL, 0, yy, 1.47); put(R, cyl(r * 0.92, r * 0.92, 0.1, 20), M(0x39d0ff, { roughness: 0.05, metalness: 0.6, emissive: 0x1a6a9a }), 0, yy, 1.45, [Math.PI / 2, 0, 0]); scatter(R, ball(0.05, 6), STEEL, Array.from({ length: 8 }, (_, k) => [Math.cos(k * Math.PI / 4) * r * 1.02, yy + Math.sin(k * Math.PI / 4) * r * 1.02, 1.56])); }
        put(R, rbox(0.9, 1.5, 0.08, 0.2), M(0xd8dce8, { roughness: 0.3, metalness: 0.6 }), -1.06, 5, 1.06, [0, -Math.PI / 4, 0]); put(R, rbox(0.1, 0.36, 0.08, 0.03), STEEL, -1.3, 5, 0.9, [0, -Math.PI / 4, 0]);
        const fin = ext([[0, 0], [2, -1.3], [2.1, 0.2], [0.9, 1.3], [0, 3.2]], 0.22, 0.05); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; put(R, fin, red, Math.sin(a) * 1.4, 2, Math.cos(a) * 1.4, [0, a - Math.PI / 2, 0]); }
        for (const s of [-1, 1]) { put(R, cyl(0.5, 0.5, 4.2, 16), hull, s * 2.06, 4.1, 0); put(R, cone(0.5, 1.2, 16), red, s * 2.06, 6.8, 0); put(R, lathe([[0.5, 1.3], [0.36, 1.7], [0.3, 2]], 14), bell, s * 2.06, 0, 0); for (const yy of [2.8, 5.6]) put(R, rbox(0.34, 0.3, 0.5, 0.06), STEEL, s * 1.54, yy, 0); put(R, torus(0.51, 0.05, Math.PI * 2, 16), red, s * 2.06, 3.2, 0, [Math.PI / 2, 0, 0]); anim(put(R, cone(0.34, 1.9, 10), Ad(0xffb030, 0.8), s * 2.06, 0.4, 0, [Math.PI, 0, 0]), { pulse: 1 }); }
        [[0.9, 3.4, 0xff8a1a, 0.7], [0.62, 2.6, 0xffd24a, 0.8], [0.34, 1.7, 0xffffff, 0.9]].forEach(([r, h, c, op]) => anim(put(R, cone(r, h, 14), Ad(c, op), 0, 0.95 - h / 2, 0, [Math.PI, 0, 0]), { pulse: 1 })); glow(R, 0, 0.3, 0, 6, 0xffb24a, 0.8);
        for (let k = 0; k < 9; k++) { const a = k * 0.7; anim(put(C, ball(0.7 + rnd() * 0.6, 10), Sm(0xffffff, 0.5), 0.3 + Math.cos(a) * (1.6 + rnd() * 2), 0.9 + rnd() * 0.5, Math.sin(a) * (1.6 + rnd() * 2)), { pulse: 1, bob: 0.3 }); }
        // 鉄塔: 4本柱・横桟・筋交い・アーム・てっぺんの灯り
        const T = new THREE.Group(); T.position.set(-3, 0.5, -1.6); C.add(T); const q = 0.6, cs = [[-q, -q], [q, -q], [q, q], [-q, q]]; cs.forEach(([x, z]) => rod(T, STEEL, [x, 0, z], [x, 12, z], 0.07)); for (let l = 0; l <= 6; l++) cs.forEach(([x, z], k) => { const n = cs[(k + 1) % 4]; rod(T, STEEL, [x, l * 2, z], [n[0], l * 2, n[1]], 0.045); if (l < 6) rod(T, M(l % 2 ? 0xe8452c : 0xf4f6fa, { roughness: 0.4, metalness: 0.5 }), [x, l * 2, z], [n[0], l * 2 + 2, n[1]], 0.04); });
        put(T, rbox(1.7, 0.14, 1.7, 0.04), STEEL, 0, 12.07, 0); rod(T, STEEL, [0, 12.1, 0], [0, 13.6, 0], 0.04); anim(put(T, ball(0.16, 8), Gl(0xff4a4a), 0, 13.7, 0), { pulse: 1 }); for (const yy of [6, 10]) { beam(T, STEEL, [0.6, yy, 0.3], [1.5, yy, 0.9], 0.18); put(T, torus(0.5, 0.07, Math.PI, 12), M(0xffd24a, { roughness: 0.4 }), 1.75, yy, 1.05, [Math.PI / 2, 0, 2.6]); }
        put(T, tube([[0.6, 0.2, 0.6], [1.6, 0.1, 1.2], [2.6, 0.05, 1.3]], 0.09, 10, 6), INK);
        prop(C, 'AshuraStatue.glb', -2.3, 0, 3.4, -0.45, 3.6); board(C, 'svc_3.webp', 2.9, 3.7, -0.5, 3); put(C, ball(0.9, 14), WHITE, 3.3, 1.5, -2.9); put(C, torus(0.91, 0.05, Math.PI * 2, 18), red, 3.3, 1.5, -2.9, [Math.PI / 2, 0, 0]); for (let k = 0; k < 3; k++) rod(C, STEEL, [3.3 + Math.cos(k * 2.1) * 0.8, 0, -2.9 + Math.sin(k * 2.1) * 0.8], [3.3 + Math.cos(k * 2.1) * 0.5, 1, -2.9 + Math.sin(k * 2.1) * 0.5], 0.06); }
      // 吊り橋: 板・手すりの縄・柱。島のふちからふちへきちんと渡す
      for (const [P, Q] of [[PA, PB], [PC, PB]]) { const dx = Q[0] - P[0], dz = Q[2] - P[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, a = [P[0] + ux * (P[3] - 0.5), P[1], P[2] + uz * (P[3] - 0.5)], b = [Q[0] - ux * (Q[3] - 0.5), Q[1], Q[2] - uz * (Q[3] - 0.5)], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(len / 0.8), yaw = Math.atan2(ux, uz), at = (t, up = 0, sd = 0) => [a[0] + (b[0] - a[0]) * t - uz * sd, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.1 + up, a[2] + (b[2] - a[2]) * t + ux * sd];
        for (let k = 0; k <= n; k++) { const t = k / n, p0 = at(Math.max(0, t - 0.02)), p1 = at(Math.min(1, t + 0.02)), m = put(W, rbox(1.8, 0.12, 0.62, 0.04), WOOD(1, 1, 0xc9a070), ...at(t, 0.02)); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(p1[1] - p0[1], Math.hypot(p1[0] - p0[0], p1[2] - p0[2])), yaw, 0); }
        for (const s of [-1, 1]) { const top = [], low = []; for (let k = 0; k <= 8; k++) { top.push(at(k / 8, 1.15, s * 0.86)); low.push(at(k / 8, 0.06, s * 0.86)); } put(W, tube(top, 0.05, 24, 5), M(0xc9a070, { tex: ['cloth', 8, 1], roughness: 1 })); put(W, tube(low, 0.05, 24, 5), M(0xc9a070, { tex: ['cloth', 8, 1], roughness: 1 })); for (let k = 0; k <= 8; k++) rod(W, WOOD(1, 1, 0x8a5a34), low[k], top[k], k % 8 ? 0.035 : 0.12); } }
      for (let i = 0; i < 10; i++) glow(g, (rnd() - 0.5) * 40, 6 + rnd() * 16, -6 - rnd() * 26, 1.2, 0xbfeaff, 0.7);
    },
    screen(g) { // 美容室の例「集客が回りつづける輪」: 6つの場所が大きな輪になり、光の矢じるしが回りつづける（①SNS自動投稿 ②お客さんが来る ③予約 ④決済 ⑤接客 ⑥口コミ → ①）。まん中に美容室（道は建物の下をくぐる）
      const CZ = -13, R = 14.5, cols = [0x7fe3ff, 0xffb24a, 0x6ad36a, 0xffd24a, 0xff7aa8, 0xb08cff], angs = [-40, -90, -140, 140, 90, 40].map((d) => d * Math.PI / 180), pos = angs.map((a) => [Math.sin(a) * R, CZ + Math.cos(a) * R]);
      const at = (k) => { const [x, z] = pos[k], r = 3.4, h = 0.5; dais(g, x, z, r, h, cols[k]); const o = new THREE.Group(); o.position.set(x, h + 0.11, z); o.rotation.y = Math.atan2(-x, 7 - z) * 0.8; g.add(o);
        const B = new THREE.Group(); B.position.set(0, 0, -r * 0.78); for (const s of [-1, 1]) put(B, cyl(0.07, 0.09, 4.6, 8), WOOD(1, 2, 0x8a5a34), s * 1.3, 2.3, -0.08); put(B, rbox(2.9, 2.9, 0.16, 0.06), WOOD(2, 1, 0x9a6a3c), 0, 3.6, 0); pic(B, `loop_${k + 1}.webp`, 2.6, 2.6, 0, 3.6, 0.09); put(B, rbox(3.3, 0.12, 0.44, 0.04), TILE(3, 1), 0, 5.14, 0); o.add(B);
        putSign(o, String(k + 1), -2.3, 1, 2.3, { h: 1.1, color: '#ffffff', glow: '', bg: '#' + cols[k].toString(16).padStart(6, '0') + 'ee', font: '900 190px ui-monospace, Menlo, monospace' }); return o; };
      const polaroid = (p, c) => { put(p, rbox(1, 1.2, 0.05, 0.04), WHITE); put(p, box(0.84, 0.8, 0.02), Gl(c), 0, 0.12, 0.03); };
      // ① SNSに自動投稿: スタンドのスマホから写真といいねが飛んでいく
      { const o = at(0); put(o, rbox(1.8, 0.3, 1.3, 0.1), M(0xff8a3c, { roughness: 0.4 }), 0, 0.15, 0.2); rod(o, STEEL, [0, 0.3, -0.2], [0, 2.3, 0.1], 0.08); phoneObj(o, 0, 2.5, 0.5, 0.5, { r: [-0.2, 0, 0], ui: [[0, 1.2, 3.2, 3.6, 0xff9ab8], [-1.1, -1.4, 0.7, 0.7, 0xff5a7a], [0.3, -1.4, 1.8, 0.3, 0x9aa3c0], [0, -2.6, 3.2, 0.9, 0x39a0e0]] });
        for (let k = 0; k < 4; k++) { const f = new THREE.Group(); polaroid(f, [0xff9ab8, 0x7fe3ff, 0xffd24a, 0x8ad0a0][k]); o.add(f); anim(f, { go: 0.12, a: [0, 4.4, 0.5], b: [-5 - k, 9, -3 - k * 1.5], arc: 2, fade: 1.2, ph: k * 2.1, spin: 0.5 }); }
        for (let k = 0; k < 5; k++) anim(put(o, heartG(0.34, 0.1), Gl(0xff5a7a), -1.8 + k * 0.9, 5 + (k % 3) * 0.8, 0.8 - (k % 2) * 0.6), { bob: 0.9, pulse: 1 }); glow(o, 0, 3, 1, 5, 0xff9ab8, 0.4); }
      // ② お客さんが来る: 地図のピンと、歩いてくる人たち
      { const o = at(1); [[-1.6, 1.4, 0xff8a3c, 0.8], [-0.4, 0.6, 0x39a0e0, 0.9], [0.9, 1.5, 0x6ad36a, 0.7], [1.8, 0.4, 0xff7aa8, 0.85], [0.3, 2.3, 0xffd24a, 0.55]].forEach(([x, z, c, s], k) => { const q = new THREE.Group(); q.position.set(x, 0, z); pawn(q, 0, 0, 0, c, s); o.add(q); anim(q, { hop: 2.4 + k * 0.3 }); });
        const pin = new THREE.Group(); pin.position.set(0, 3.6, -0.6); put(pin, lathe([[0.01, 0], [0.3, 0.7], [0.75, 1.5], [0.85, 2.1], [0.6, 2.7], [0.01, 2.95]], 20), M(0xe8452c, { roughness: 0.3 })); put(pin, ball(0.34, 12), WHITE, 0, 2.1, 0.62); o.add(pin); anim(pin, { hop: 2 }); put(o, cyl(0.8, 0.8, 0.03, 20), Sm(0x000000, 0.25), 0, 0.02, -0.6);
        scatter(o, cyl(0.12, 0.12, 0.02, 8), M(0x8a7a6a, { roughness: 0.9 }), Array.from({ length: 8 }, (_, k) => [-2.4 + k * 0.6, 0.02, 2.6 + (k % 2) * 0.24])); }
      // ③ 予約が自動で入る: 大きなカレンダー・チェック・呼び鈴
      { const o = at(2), c = new THREE.Group(); c.position.set(0, 0, 0.4); c.rotation.x = -0.2; put(c, rbox(3, 3.1, 0.2, 0.08), WHITE, 0, 2.2, 0); put(c, rbox(3, 0.8, 0.22, 0.08), M(0xd8341f, { roughness: 0.5 }), 0, 3.36, 0); for (const s of [-1, 1]) { put(c, torus(0.2, 0.05, Math.PI * 2, 12), STEEL, s * 0.9, 3.8, 0, [0, Math.PI / 2, 0]); rod(c, WOOD(1, 1, 0x8a5a34), [s * 1.2, 3.6, -0.14], [s * 1.5, -0.1, -1.4], 0.06); }
        const l = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) l.push([-1.12 + q * 0.56, 2.72 - r * 0.56, 0.11]); scatter(c, rbox(0.46, 0.46, 0.04, 0.04), M(0xd8e2f4, { roughness: 0.6 }), l); [[1, 0, 0x06c755], [3, 1, 0x06c755], [0, 2, 0xff8a3c], [2, 3, 0x06c755], [4, 2, 0x06c755]].forEach(([q, r, cc]) => put(c, rbox(0.46, 0.46, 0.06, 0.04), Gl(cc), -1.12 + q * 0.56, 2.72 - r * 0.56, 0.12)); o.add(c);
        anim(put(o, ext([[-0.6, 0], [-0.2, -0.45], [0.7, 0.55], [0.45, 0.75], [-0.2, 0.05], [-0.38, 0.22]], 0.16), Gl(0x06c755), 1.9, 4.6, 0.8), { bob: 0.3 }).scale.setScalar(1.4);
        put(o, cyl(0.6, 0.66, 0.14, 16), INK, -2, 0.07, 1.6); put(o, new THREE.SphereGeometry(0.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), GOLDE, -2, 0.14, 1.6); put(o, ball(0.1, 8), GOLDE, -2, 0.7, 1.6); for (let k = 0; k < 2; k++) anim(put(o, torus(0.8 + k * 0.4, 0.035, Math.PI * 0.5, 12), Gl(0xffd24a), -2, 0.9, 1.6, [0, 0, Math.PI * 0.25]), { pulse: 1 }); }
      // ④ その場で決済: カード端末・カード・コイン
      { const o = at(3), t = new THREE.Group(); t.position.set(-0.5, 0, 0.3); t.rotation.set(-0.5, 0.3, 0); put(t, rbox(1.9, 3.2, 0.7, 0.2), M(0x2a3050, { roughness: 0.35, metalness: 0.4 }), 0, 1.9, 0); put(t, rbox(1.5, 1, 0.1, 0.06), Gl(0x7df0a0), 0, 2.8, 0.36); put(t, ext([[-0.3, 0], [-0.1, -0.22], [0.36, 0.28], [0.24, 0.38], [-0.1, 0.02], [-0.19, 0.11]], 0.05), WHITE, 0, 2.75, 0.44); const l = []; for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) l.push([-0.46 + q * 0.46, 1.9 - r * 0.36, 0.38]); scatter(t, rbox(0.34, 0.24, 0.1, 0.04), M(0xd8dce8, { roughness: 0.4 }), l); put(t, rbox(1.3, 0.1, 0.1, 0.03), INK, 0, 3.56, 0); o.add(t);
        const cd = new THREE.Group(); cd.position.set(1.5, 3.3, 0.6); cd.rotation.set(0.2, -0.4, 0.3); put(cd, rbox(2.2, 1.4, 0.06, 0.12), M(0x2f6fb8, { roughness: 0.3, metalness: 0.4 })); put(cd, rbox(0.4, 0.32, 0.03, 0.05), GOLDE, -0.65, 0.15, 0.04); put(cd, box(2.2, 0.26, 0.02), INK, 0, 0.3, -0.04); scatter(cd, ball(0.045, 6), M(0xdfe8ff, { roughness: 0.3, metalness: 0.8 }), Array.from({ length: 12 }, (_, k) => [-0.8 + k * 0.13 + Math.floor(k / 4) * 0.1, -0.3, 0.04])); o.add(cd); anim(cd, { bob: 0.5 });
        for (let k = 0; k < 3; k++) put(o, torus(0.5 + k * 0.3, 0.04, Math.PI * 0.5, 12), Gl(0x7fe3ff), 0.6, 3.4, 0.5, [0, -0.4, -Math.PI * 0.25]);
        scatter(o, cyl(0.42, 0.42, 0.1, 16), GOLDE, [...Array.from({ length: 7 }, (_, k) => [-2.1, 0.05 + k * 0.1, 1.9]), ...Array.from({ length: 4 }, (_, k) => [-1.2, 0.05 + k * 0.1, 2.3]), ...Array.from({ length: 2 }, (_, k) => [-1.9, 0.05 + k * 0.1, 2.7])]); for (let k = 0; k < 3; k++) anim(coin(o, 1.8 + k * 0.5, 1.2 + k * 0.9, 1.9 - k * 0.4, 0.42), { spinY: 2 + k, bob: 0.5 }); }
      // ⑤ 人は接客だけ: 美容室のいす・鏡・びんの棚・サインポール・はさみ
      { const o = at(4), pink = M(0xff9ab8, { tex: ['cloth', 1, 1], roughness: 0.8 }); put(o, cyl(0.9, 1, 0.14, 20), STEEL, -0.6, 0.07, 0.6); put(o, cyl(0.16, 0.2, 0.9, 12), STEEL, -0.6, 0.55, 0.6); put(o, rbox(1.4, 0.34, 1.3, 0.14), pink, -0.6, 1.14, 0.6); put(o, rbox(1.3, 1.6, 0.3, 0.14), pink, -0.6, 1.95, 0.02, [-0.12, 0, 0]); put(o, rbox(0.7, 0.4, 0.26, 0.1), pink, -0.6, 3, -0.1, [-0.12, 0, 0]); for (const s of [-1, 1]) { put(o, rbox(0.16, 0.14, 1.1, 0.05), STEEL, -0.6 + s * 0.74, 1.6, 0.5); rod(o, STEEL, [-0.6 + s * 0.74, 1.2, 0.9], [-0.6 + s * 0.74, 1.56, 0.9], 0.04); } put(o, rbox(0.9, 0.08, 0.4, 0.03), STEEL, -0.6, 0.5, 1.5); rod(o, STEEL, [-0.6, 0.6, 0.7], [-0.6, 0.5, 1.4], 0.04);
        pawn(o, -0.6, 1.3, 0.55, 0xf4f6fa, 0.72); pawn(o, 1, 0, 0.2, 0x2a3050, 0.95); put(o, cyl(0.3, 0.42, 0.8, 12), M(0xff8a3c, { tex: ['cloth', 1, 1], roughness: 0.9 }), 1, 0.85, 0.2);
        put(o, rbox(2, 2.8, 0.16, 0.5), GOLDE, 1.9, 2.6, -1.3, [0, -0.3, 0]); put(o, rbox(1.7, 2.5, 0.18, 0.4), M(0xdfefff, { roughness: 0.04, metalness: 1 }), 1.9, 2.6, -1.28, [0, -0.3, 0]); put(o, rbox(2.4, 1.1, 0.7, 0.06), WOOD(2, 1, 0xd8a868), 1.9, 0.55, -1.2, [0, -0.3, 0]); [[1.3, 0xff7aa8], [1.75, 0x7fe3ff], [2.2, 0xffd24a], [2.6, 0x8ad0a0]].forEach(([x, c]) => { put(o, cyl(0.12, 0.14, 0.44, 10), M(c, { roughness: 0.3 }), x, 1.32, -0.95 - (x - 1.9) * 0.3); put(o, cyl(0.05, 0.05, 0.16, 8), WHITE, x, 1.62, -0.95 - (x - 1.9) * 0.3); });
        const sc = new THREE.Group(); sc.position.set(-0.4, 5, 0.4); for (const s of [-1, 1]) { const b = new THREE.Group(); b.rotation.z = s * 0.35; put(b, ext([[-0.09, 0], [0.09, 0], [0.02, 1.5], [-0.02, 1.5]], 0.05), STEEL, 0, 0, s * 0.03); put(b, torus(0.22, 0.05, Math.PI * 2, 14), M(0xff5a7a, { roughness: 0.4 }), s * -0.1, -0.36, s * 0.03); rod(b, STEEL, [0, 0, s * 0.03], [s * -0.08, -0.16, s * 0.03], 0.04); sc.add(b); } put(sc, ball(0.06, 8), GOLDE, 0, 0.2, 0.08); sc.rotation.z = 0.6; o.add(sc); anim(sc, { bob: 0.5, sway: 0.6 }); }
      // ⑥ 口コミと事例がたまる: ふたの開いた宝箱から星がのぼる・星つきのふきだし
      { const o = at(5), wd = WOOD(2, 1, 0x7a4ab8), c = new THREE.Group(); c.position.set(0, 0, 0.3); c.rotation.y = -0.2; put(c, rbox(3, 1.5, 2, 0.1), wd, 0, 0.75, 0); for (const x of [-1.3, 0, 1.3]) put(c, rbox(0.28, 1.56, 2.06, 0.05), GOLDE, x, 0.75, 0); put(c, rbox(3.06, 0.2, 2.06, 0.06), GOLDE, 0, 1.46, 0); put(c, rbox(0.5, 0.56, 0.14, 0.06), GOLDE, 0, 1.1, 1.04); const lid = new THREE.Group(); lid.position.set(0, 1.5, -1); lid.rotation.x = -1.15; put(lid, rbox(3, 0.8, 2, 0.4), wd, 0, 0.4, 1); for (const x of [-1.3, 0, 1.3]) put(lid, rbox(0.28, 0.86, 2.06, 0.36), GOLDE, x, 0.4, 1); c.add(lid); put(c, ball(1.3, 14), GOLDE, 0, 1.4, 0).scale.set(1.05, 0.4, 0.7); o.add(c); pillar(o, 0, 1.6, 0.3, 1.3, 7, 0xffe27a, 0.5, 2.2); glow(o, 0, 2.4, 0.5, 6, 0xffe27a, 0.6);
        const sg = starG(0.42, 0.14); for (let k = 0; k < 6; k++) anim(put(o, sg, GOLDE, 0, 0, 0), { go: 0.16, a: [-0.8 + (k % 3) * 0.8, 1.8, 0.3], b: [-1.6 + (k % 3) * 1.6, 8.4, 0.3 - (k % 2)], fade: 1.3, ph: k * 1.05, spinY: 2 });
        [[-2, 4.6, 0.8], [2.1, 5.6, 0.2]].forEach(([x, y, z], k) => { const b = new THREE.Group(); b.position.set(x, y, z); put(b, rbox(2.3, 0.9, 0.2, 0.42), WHITE); put(b, cone(0.2, 0.44, 4), WHITE, k ? -0.5 : 0.5, -0.56, 0, [0, 0, Math.PI]); scatter(b, starG(0.16, 0.05), M(0xffb21a, { roughness: 0.4, emissive: 0x8a5a00 }), Array.from({ length: 5 }, (_, j) => [-0.8 + j * 0.4, 0, 0.12])); o.add(b); anim(b, { bob: 0.5 }); }); }
      // ---- 輪: 地面の光の輪・回りつづける矢じるしと光の粒・場所どうしをむすぶ光の弧（道の上は高く渡す）----
      for (const r of [R - 0.5, R + 0.5]) put(g, torus(r, 0.07, Math.PI * 2, 96), Gl(0xffd98a), 0, 0.3, CZ, [Math.PI / 2, 0, 0]);
      { const ring = new THREE.Group(); ring.position.set(0, 0.42, CZ); g.add(ring); anim(ring, { spinY: -0.3 }); for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; arrow(ring, Math.sin(a) * R, 0, Math.cos(a) * R, Math.PI + a, k % 2 ? 0xffb24a : 0xfff3b0, 0.85); glow(ring, Math.sin(a + 0.17) * R, 1.3, Math.cos(a + 0.17) * R, 1.5, 0xffe27a, 0.9); }
        const pts = []; for (let k = 0; k < 6; k++) { const a = angs[k], b = angs[(k + 1) % 6], cross = k === 2 || k === 5, am = cross ? (k === 2 ? Math.PI : 0) : (a + b) / 2; pts.push([pos[k][0] * 0.92, 6.4, CZ + (pos[k][1] - CZ) * 0.92]); pts.push([Math.sin(am) * R * 0.9, cross ? 13 : 8.6, CZ + Math.cos(am) * R * 0.9]); } flowLine(g, pts, true, 9, 0.05, 0xfff3b0, 24); }
      // ---- まん中の美容室: 左右の店と、道をまたぐ2階。店の窓・しまのひさし・サインポール・屋根の大きなはさみ ----
      { const S = new THREE.Group(); S.position.set(0, 0, CZ); g.add(S); const wall = M(0xffe8ee, { tex: ['plaster', 2, 1], roughness: 0.8 }), trim = M(0xd8607a, { roughness: 0.5 }), aw = stripe('#ff7a9a', '#ffffff', 6, 1);
        for (const s of [-1, 1]) { const X = s * 7.4; put(S, rbox(6.2, 0.5, 8.6, 0.1), GRAN(3, 1), X, 0.25, 0); put(S, box(5.6, 9.2, 8), wall, X, 5.1, 0); put(S, rbox(5.9, 0.4, 8.3, 0.08), trim, X, 0.9, 0);
          for (const f of [-1, 1]) { const z = f * 4.02; put(S, rbox(3.9, 3.9, 0.2, 0.08), WHITE, X, 3.6, z); put(S, box(3.5, 3.5, 0.1), M(0xfff0d0, { roughness: 0.1, emissive: 0xffd9a0, emissiveIntensity: 0.7 }), X, 3.6, z + f * 0.08); put(S, box(0.1, 3.5, 0.14), WHITE, X, 3.6, z + f * 0.1); put(S, box(4.6, 0.1, 1.5), aw, X, 6.3, z + f * 0.7, [f * 0.4, 0, 0]); put(S, box(4.6, 0.36, 0.06), aw, X, 5.86, z + f * 1.4); for (const d of [-1, 1]) rod(S, STEEL, [X + d * 2.2, 5.6, z], [X + d * 2.2, 6.02, z + f * 1.38], 0.035);
            put(S, rbox(4, 0.4, 0.5, 0.06), WOOD(2, 1, 0x8a5a34), X, 1.5, z + f * 0.3); for (let k = 0; k < 6; k++) put(S, ball(0.24, 6), M([0xff7aa8, 0xffd24a, 0xffffff][k % 3], { roughness: 0.6 }), X - 1.6 + k * 0.64, 1.86, z + f * 0.3); glow(S, X, 3.6, z + f * 0.6, 7, 0xffd9a0, 0.35); }
          put(S, rbox(0.24, 6.6, 3.2, 0.06), WHITE, X - s * 2.82, 4.3, 0); put(S, box(0.1, 6.1, 2.8), M(0xfff0d0, { roughness: 0.1, emissive: 0xffd9a0, emissiveIntensity: 0.6 }), X - s * 2.86, 4.3, 0);
          // サインポール（赤白青のらせんが回る）
          for (const f of [-1, 1]) { const px = s * 4.25, pz = f * 4.5; put(S, cyl(0.42, 0.5, 0.6, 14), STEEL, px, 1.3, pz); put(S, cyl(0.3, 0.42, 1, 14), STEEL, px, 0.5, pz); anim(put(S, cyl(0.34, 0.34, 3.4, 20), stripe('#ffffff', '#e8452c', 2, 3, true, '#2f6fb8'), px, 3.3, pz), { spinY: 1.6 }); put(S, cyl(0.42, 0.42, 0.3, 14), STEEL, px, 5.15, pz); put(S, ball(0.4, 14), M(0xffffff, { roughness: 0.2, emissive: 0xfff0c0, emissiveIntensity: 0.8 }), px, 5.6, pz); glow(S, px, 5.6, pz, 2.6, 0xfff0c0, 0.7); } }
        put(S, box(21, 4, 8), wall, 0, 11.7, 0); put(S, rbox(21.4, 0.5, 8.4, 0.1), trim, 0, 9.75, 0); put(S, rbox(21.6, 0.4, 8.6, 0.1), trim, 0, 13.8, 0); for (const f of [-1, 1]) for (let k = -3; k <= 3; k++) { put(S, rbox(1.9, 2.2, 0.16, 0.5), WHITE, k * 2.8, 11.7, f * 4.02); put(S, rbox(1.6, 1.9, 0.1, 0.4), Gl(0xffe9a0), k * 2.8, 11.7, f * 4.09); }
        put(S, frust(6.5, 11.4, 2.8, { dT: 0.1, dB: 5, curve: 0.35, lift: 0.5, rs: 16, hs: 5, flat: false }), TILE(10, 2, 0xff9ab0), 0, 15.4, 0); put(S, rbox(13.2, 0.3, 0.4, 0.1), trim, 0, 16.86, 0);
        // 屋根の看板: 丸い板に大きなはさみ
        for (const f of [-1, 1]) { const b = new THREE.Group(); b.position.set(0, 16.4, f * 3.4); b.rotation.y = f < 0 ? Math.PI : 0; put(b, cyl(2.6, 2.6, 0.3, 32), WHITE, 0, 1.6, 0, [Math.PI / 2, 0, 0]); put(b, torus(2.6, 0.16, Math.PI * 2, 32), trim, 0, 1.6, 0.1); for (const s of [-1, 1]) { const q = new THREE.Group(); q.position.set(0, 1.6, 0.24); q.rotation.z = s * 0.4; put(q, ext([[-0.26, -0.3], [0.26, -0.3], [0.05, 2.1], [-0.05, 2.1]], 0.1), M(0x8a93b0, { roughness: 0.3, metalness: 0.6 }), 0, 0, s * 0.06); put(q, torus(0.5, 0.13, Math.PI * 2, 16), trim, s * -0.26, -1.05, s * 0.06); rod(q, M(0x8a93b0, { roughness: 0.3, metalness: 0.6 }), [0, -0.3, s * 0.06], [s * -0.16, -0.6, s * 0.06], 0.12); b.add(q); } put(b, ball(0.12, 8), GOLDE, 0, 1.56, 0.36); for (const s of [-1, 1]) rod(b, STEEL, [s * 1.6, -1.4, -0.2], [s * 1.4, 0, -0.1], 0.08); S.add(b); }
        for (let k = -3; k <= 3; k++) for (const f of [-1, 1]) glow(S, k * 1.3, 9.2 - Math.cos(k * 0.5) * 0.5 + 0.4, f * 4.2, 1, [0xffd24a, 0xff7aa8, 0x7fe3ff][(k + 3) % 3], 0.9); }
      for (let i = 0; i < 10; i++) glow(g, (rnd() - 0.5) * 40, 4 + rnd() * 14, -rnd() * 30, 1, 0xfff3b0, 0.8);
    },
    books(g) { // アシュラの奥義: 空に浮かぶアシュラくんを、何重もの魔法陣と光の柱がつつむ。六つの水晶から光が集まり、六方向へ作品（サイト・本・動画・ゲーム・漫画・スライド）が飛び出す
      const CZ = -14, SY = 10.4;
      const magicT = (hex) => cv(512, 512, (x) => { x.translate(256, 256); x.strokeStyle = x.fillStyle = hex; x.lineCap = 'round'; const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); };
        ring(248, 7); ring(228, 2.5); ring(190, 5); ring(118, 3); ring(64, 2.5); ring(20, 4);
        for (let k = 0; k < 2; k++) { x.lineWidth = 3.5; x.beginPath(); for (let i = 0; i < 3; i++) { const a = k * Math.PI / 3 + i * 2.0944 - Math.PI / 2; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 190, Math.sin(a) * 190); } x.closePath(); x.stroke(); }
        x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 118, Math.sin(a) * 118); } x.closePath(); x.stroke();
        for (let i = 0; i < 36; i++) { x.save(); x.rotate(i * Math.PI / 18); x.lineWidth = 3; x.beginPath(); if (i % 3 === 0) { x.moveTo(-7, -210); x.lineTo(0, -222); x.lineTo(7, -210); x.lineTo(0, -198); x.closePath(); } else if (i % 3 === 1) { x.moveTo(0, -222); x.lineTo(0, -198); x.moveTo(-6, -214); x.lineTo(6, -214); } else { x.moveTo(-6, -200); x.lineTo(0, -220); x.lineTo(6, -200); } x.stroke(); x.restore(); }
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6, cx = Math.cos(a) * 154, cy = Math.sin(a) * 154; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, 24, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cy, 7, 0, 7); x.fill(); } });
      const tG = magicT('#ffe27a'), tC = magicT('#7fe3ff'), tP = magicT('#ff9ae0'), mm = (t, op = 0.9) => new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
      const circle = (t, r, x, y, z, rot, d, op) => { const m = put(g, new THREE.PlaneGeometry(r * 2, r * 2), mm(t, op), x, y, z, rot); anim(m, { spinZ: d }); return m; };
      // 魔法陣: 地面に2重、足もとに1つ、頭上に2つ、背中に光背
      circle(tG, 14, 0, 0.34, CZ, [-Math.PI / 2, 0, 0], 0.25, 0.85); circle(tC, 9, 0, 0.42, CZ, [-Math.PI / 2, 0, 0], -0.5, 0.9); circle(tG, 6.2, 0, SY - 0.9, CZ, [-Math.PI / 2, 0, 0], 0.8, 1); circle(tP, 9.5, 0, SY + 13.5, CZ, [-Math.PI / 2 + 0.16, 0, 0], -0.4, 0.8); circle(tC, 5, 0, SY + 16.5, CZ, [-Math.PI / 2 - 0.12, 0, 0], 0.9, 0.8); circle(tG, 9, 0, SY + 5.4, CZ - 3.6, [0, 0, 0], 0.3, 0.75); circle(tP, 12.5, 0, SY + 5.4, CZ - 4.4, [0, 0, 0], -0.18, 0.4);
      // 立ちのぼる光の柱と、うずを巻く光
      pillar(g, 0, SY - 0.6, CZ, 3.2, 44, 0xffe27a, 0.3, 5.5); pillar(g, 0, SY - 0.6, CZ, 1.3, 50, 0xffffff, 0.28, 2.2); pillar(g, 0, 0.3, CZ, 1.6, SY, 0xfff3c0, 0.1, 1.2); /* 台より下はうすく（カメラが中を通るため） */ glow(g, 0, SY + 5, CZ, 34, 0xffd98a, 0.4);
      { const sw = new THREE.Group(); sw.position.set(0, 0, CZ); g.add(sw); anim(sw, { spinY: 1.1 }); for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = k * 2.0944 + t * 9, r = 7.2 - t * 3.6; pts.push([Math.cos(a) * r, 9.5 + t * 24, Math.sin(a) * r]); } put(sw, tube(pts, 0.09, 80, 5), Ad([0xffe27a, 0x7fe3ff, 0xff9ae0][k], 0.8)); for (let i = 2; i < 40; i += 3) glow(sw, pts[i][0], pts[i][1], pts[i][2], 1.3, [0xffe27a, 0x7fe3ff, 0xff9ae0][k], 0.9); } }
      for (let k = 0; k < 22; k++) { const a = rnd() * 6.28, r = 2 + rnd() * 9; anim(glow(g, 0, 0, 0, 0.9 + rnd() * 0.9, [0xfff3b0, 0x7fe3ff, 0xff9ae0][k % 3], 0.9), { go: 0.07 + rnd() * 0.08, a: [Math.cos(a) * r, 1, CZ + Math.sin(a) * r], b: [Math.cos(a + 1.5) * r * 0.5, 30, CZ + Math.sin(a + 1.5) * r * 0.5], fade: 1.4, ph: rnd() * 14 }); }
      // まん中: 金の蓮台にのったアシュラくん（3つの顔と6本の腕）
      { const A = new THREE.Group(); A.position.set(0, SY, CZ); g.add(A); anim(A, { bob: 0.7 }); put(A, lathe([[0.01, -1.3], [1.2, -1.2], [2.6, -0.7], [3.5, -0.2], [3.3, 0], [0.01, 0]], 24), GOLDE); put(A, torus(3.4, 0.14, Math.PI * 2, 32), GOLDE, 0, -0.14, 0, [Math.PI / 2, 0, 0]);
        const pet = ball(0.7, 8); pet.scale(0.62, 1.2, 0.2); scatter(A, pet, M(0xffb2d0, { roughness: 0.4, emissive: 0x8a2a5a, emissiveIntensity: 0.4 }), Array.from({ length: 14 }, (_, k) => { const a = k * Math.PI / 7; return [Math.sin(a) * 3.5, -0.1, Math.cos(a) * 3.5, -0.7, a, 0]; })); scatter(A, pet, GOLDE, Array.from({ length: 14 }, (_, k) => { const a = (k + 0.5) * Math.PI / 7; return [Math.sin(a) * 3.1, -0.75, Math.cos(a) * 3.1, -1.25, a, 0, 0.8]; }));
        prop(A, 'AshuraStatue.glb', 0, 0.02, 0, 0, 11.5, { lit: 0.4 }); put(A, cone(1.2, 3, 12), Ad(0xffe27a, 0.5), 0, -2.8, 0, [Math.PI, 0, 0]); }
      // 六つの水晶（石の台・金の輪）から、アシュラくんへ光が集まる
      for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, x = Math.cos(a) * 9.8, z = CZ + Math.sin(a) * 9.8, c = [0x7fe3ff, 0xffe27a, 0xff9ae0][k % 3]; put(g, cyl(1, 1.25, 0.9, 6), GRAN(2, 1, 0x8a8f9c), x, 0.45, z); put(g, cyl(0.8, 0.9, 0.24, 6), GOLDE, x, 1, z); const cr = new THREE.Group(); cr.position.set(x, 3.3, z); put(cr, new THREE.OctahedronGeometry(0.8), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0.1, clearcoat: 1, emissive: c, emissiveIntensity: 0.7, flatShading: true })).scale.y = 2.1; g.add(cr); anim(cr, { spinY: 0.9, bob: 0.4 }); put(g, torus(1.2, 0.05, Math.PI * 2, 24), Gl(c), x, 3.3, z, [Math.PI / 2 + 0.3, 0, 0]); glow(g, x, 3.3, z, 5, c, 0.7);
        rod(g, Ad(c, 0.5), [x, 4.8, z], [x * 0.25, SY - 1, CZ + (z - CZ) * 0.25], 0.09, 0.03); anim(glow(g, 0, 0, 0, 1.6, 0xffffff, 0.95), { go: 0.45, a: [x, 4.8, z], b: [x * 0.25, SY - 1, CZ + (z - CZ) * 0.25], ph: k * 0.4 }); }
      // 六方向へ飛び出す作品の板（金のふち・光の尾つき）
      const dk = M(0x1a1e36, { roughness: 0.25, metalness: 0.6 }), wh = M(0xffffff, { roughness: 0.5 });
      const works = [
        [-9.6, 8.6, 6.6, 3.9, (o) => { put(o, rbox(6.4, 4.3, 0.2, 0.14), wh, 0, -0.1, 0); put(o, rbox(6.4, 0.5, 0.22, 0.1), M(0xd8dce8, { roughness: 0.5 }), 0, 1.8, 0.01); [0xff5f57, 0xfebc2e, 0x28c840].forEach((c, i) => put(o, ball(0.11, 8), Gl(c), -2.8 + i * 0.36, 1.8, 0.14)); pic(o, 'slide_06.webp', 6, 3.38, 0, -0.3, 0.12); }],                                          // サイト
        [-12, 16.4, 4, 5.6, (o) => { put(o, rbox(3.5, 5.1, 0.7, 0.08), M(0x2f6fb8, { roughness: 0.5 })); put(o, box(3.3, 4.9, 0.6), M(0xffffff, { tex: ['paper', 1, 4] }), 0.12, 0, 0); pic(o, 'book_vol1.webp', 3.4, 5, 0, 0, 0.37); }],                                                                          // 本
        [-7.8, 24, 5.8, 4.2, (o) => { put(o, rbox(5.4, 3.3, 0.4, 0.14), dk, 0, -0.3, 0); pic(o, 'story_2.webp', 5, 2.9, 0, -0.3, 0.21); const t = new THREE.Group(); t.position.set(-2.7, 1.45, 0); t.rotation.z = 0.24; put(t, rbox(5.4, 0.7, 0.4, 0.08), dk, 2.7, 0.3, 0); for (let k = 0; k < 5; k++) put(t, rbox(0.5, 0.72, 0.42, 0.02), wh, 0.6 + k * 1.05, 0.3, 0, [0, 0, -0.5]); o.add(t); put(o, new THREE.CircleGeometry(0.7, 3), Gl(0xffffff, { transparent: true, opacity: 0.85 }), 0, -0.3, 0.24); }], // 動画
        [7.8, 24, 3.6, 6, (o) => { phoneObj(o, 0, 0, 0, 0.72, { img: 'kitazuna-title.webp' }); }],                                                                                                                                                                                    // ゲーム
        [12, 16.4, 6.2, 4.1, (o) => { put(o, rbox(6, 4, 0.2, 0.1), wh); pic(o, 'manga_1.webp', 5.6, 3.73, 0, 0, 0.11); }],                                                                                                                                                              // 漫画
        [9.6, 8.6, 6.4, 3.9, (o) => { put(o, rbox(6.2, 3.7, 0.2, 0.08), dk); pic(o, 'slide_01.webp', 5.8, 3.26, 0, 0, 0.11); }],                                                                                                                                                        // スライド
      ];
      works.forEach(([x, y, w, h, fn], k) => { const o = new THREE.Group(); o.position.set(x, y, CZ + 1.5); o.rotation.y = -x * 0.03; fn(o); const e = new THREE.LineSegments(new THREE.EdgesGeometry(box(w + 0.6, h + 0.6, 0.5)), new THREE.LineBasicMaterial({ color: 0xffe27a })); o.add(e); for (const s of [-1, 1]) for (const d of [-1, 1]) put(o, new THREE.OctahedronGeometry(0.22), GOLDE, s * (w / 2 + 0.3), d * (h / 2 + 0.3), 0.2); g.add(o); anim(o, { bob: 0.9 });
        const a = [x * 0.3, SY + 5 + (y - SY - 5) * 0.3, CZ + 0.5], b = [x * 0.82, SY + 5 + (y - SY - 5) * 0.82, CZ + 1.3]; rod(g, Ad(0xffe27a, 0.45), a, b, 0.5, 0.06, 10); for (let j = 0; j < 2; j++) anim(glow(g, 0, 0, 0, 1.8, 0xfff3b0, 0.95), { go: 0.5, a, b, ph: k * 0.3 + j }); glow(g, x, y, CZ + 1, Math.max(w, h) * 2, 0xffe27a, 0.3); });
      // 奥義の巻物（左右の手前に浮かぶ）: 金の軸・巻いた紙・魔法陣の印
      for (const s of [-1, 1]) { const o = new THREE.Group(); o.position.set(s * 9, 6.2, 3); o.rotation.set(0, s * -0.45, s * 0.06); const pp = M(0xf4e6c0, { tex: ['paper', 1, 2], roughness: 0.9, side: THREE.DoubleSide }), rl = WOOD(1, 1, 0x6a2a1c);
        for (const d of [-1, 1]) { put(o, cyl(0.34, 0.34, 3.6, 16), pp, 0, d * 2.9, -0.05, [0, 0, Math.PI / 2]); put(o, cyl(0.12, 0.12, 4.4, 10), rl, 0, d * 2.9, -0.05, [0, 0, Math.PI / 2]); for (const e of [-1, 1]) put(o, ball(0.2, 10), GOLDE, e * 2.2, d * 2.9, -0.05); }
        put(o, box(3.5, 5.6, 0.04), pp); put(o, box(3.5, 0.3, 0.05), M(0x9a1a3a, { tex: ['cloth', 2, 1], roughness: 0.9 }), 0, 2.4, 0.01); put(o, box(3.5, 0.3, 0.05), M(0x9a1a3a, { tex: ['cloth', 2, 1], roughness: 0.9 }), 0, -2.4, 0.01); put(o, new THREE.PlaneGeometry(3, 3), new THREE.MeshBasicMaterial({ map: magicT('#b8281f'), transparent: true, depthWrite: false }), 0, 0.3, 0.04); for (let k = 0; k < 3; k++) put(o, box(0.1, 0.9 - k * 0.2, 0.02), INK, -0.5 + k * 0.5, -1.75, 0.035);
        put(o, tube([[1.9, 2.9, 0], [2.5, 2.2, 0.1], [2.3, 1.2, 0.1], [2.6, 0.4, 0]], 0.04, 12, 5), M(0xd8341f, { roughness: 0.6 })); g.add(o); anim(o, { bob: 0.8 }); glow(g, s * 9, 6.2, 3.4, 9, 0xffe27a, 0.3); }
    },
    forest(g) { // Kitazuna（秋田が舞台）: 水田のなかの参道。明神鳥居・石灯籠・茅ぶきの農家・はさ掛けの稲・竿燈・かまくら・なまはげ。道の右手前〜奥はカメラが回りこむので背の低い物だけ
      // ---- 水田: 畦で区切った田んぼ（水面が空を映して少し光る）----
      const water = M(0x9fd4ff, { tex: ['paddy', 3, 4], roughness: 0.12, metalness: 0.4, emissive: 0x2a6a9a, emissiveIntensity: 0.8 }), aze = M(0xb8c890, { tex: ['grass', 1, 6], roughness: 1 }), azeX = M(0xb8c890, { tex: ['grass', 14, 1], roughness: 1 }), pg = new THREE.PlaneGeometry(9.4, 12.8); pg.rotateX(-Math.PI / 2);
      for (const s of [-1, 1]) { for (let c = 0; c < 3; c++) for (let r = 0; r < 5; r++) put(g, pg, water, s * (14.6 + c * 10.6), 0.1, 20 - r * 14); for (let c = 0; c <= 3; c++) put(g, rbox(1.2, 0.5, 71.2, 0.2), aze, s * (9.3 + c * 10.6), 0.2, -8); for (let r = 0; r <= 5; r++) put(g, rbox(33, 0.5, 1.2, 0.2), azeX, s * 25.2, 0.2, 27 - r * 14); for (let k = 0; k < 9; k++) glow(g, s * (11 + rnd() * 28), 0.4, 24 - rnd() * 58, 1.6, 0xffffff, 0.5); }
      { const sd = []; for (const s of [-1, 1]) for (let c = 0; c < 2; c++) for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) for (let j = 0; j < 11; j++) sd.push([s * (14.6 + c * 10.6) - 3.85 + i * 1.1, 0.3, 20 - r * 14 - 5.5 + j * 1.1, 0, (i * 7 + j * 3) % 5, 0]); const sg = new THREE.ConeGeometry(0.11, 0.5, 4, 1); scatter(g, sg, M(0x3fae3a, { roughness: 0.9, emissive: 0x0f3a0a, emissiveIntensity: 0.4 }), sd).castShadow = false; }   // 植えたばかりの苗（1つにまとめて描く）
      for (let k = 0; k < 8; k++) put(g, rbox(3.6, 0.3, 1.7, 0.08), ROCK(1, 1, 0x9a9aa0), 0, 0.15, 21 - k * 2.5);
      // ---- 明神鳥居: 亀腹の台石・黒い根巻き・内へ傾く柱・貫とくさび・額束と額・反りのある島木と笠木・しめ縄と紙垂 ----
      { const TZ = mobile ? 1.5 : 7.4, verm = VERM(2, 4), vermB = VERM(6, 1), blk = M(0x1c1a1e, { roughness: 0.45, metalness: 0.2 }), T = new THREE.Group(); T.position.z = TZ; T.scale.setScalar(mobile ? 1.15 : 1); g.add(T);   // スマホはカメラが右上へ回りこむので、少し大きくして縄の下を広くあける
        const sori = (L, t, d, rise, grow = 0.3) => { const n = 20, lo = [], hi = []; for (let i = 0; i <= n; i++) { const x = -L + 2 * L * i / n, k = (x / L) * (x / L); lo.push([x * (1 - 0.02), rise * k]); hi.push([x * (1 + 0.012), rise * k * 1.25 + t * (1 + grow * k)]); } return ext([...lo, ...hi.reverse()], d, 0.05); };
        for (const s of [-1, 1]) { put(T, lathe([[0.01, 0], [1.75, 0], [1.7, 0.3], [1.35, 0.75], [1.1, 0.95], [0.01, 0.95]], 20), GRAN(2, 1, 0xb8bcc4), s * 7.7, 0, 0); rod(T, verm, [s * 7.7, 0.9, 0], [s * 7.2, 14.6, 0], 0.94, 0.78, 24); rod(T, blk, [s * 7.7, 0.9, 0], [s * 7.64, 2.6, 0], 1.0, 0.99, 24); put(T, torus(0.99, 0.06, Math.PI * 2, 24), GOLDE, s * 7.64, 2.6, 0, [Math.PI / 2, 0, 0]); put(T, cyl(1.02, 0.98, 0.5, 24), blk, s * 7.2, 14.5, 0);
          for (const d of [-1, 1]) put(T, ext([[-0.5, 0], [0.5, 0], [0.5, 0.2], [-0.5, 0.5]], 0.5), blk, s * 7.33 + d * 1.2, 11.5, 0).scale.x = -d; }
        put(T, rbox(19.8, 1.05, 0.72, 0.06), vermB, 0, 10.95, 0); for (const s of [-1, 1]) put(T, rbox(0.14, 1.09, 0.76, 0.03), blk, s * 9.9, 10.95, 0);
        put(T, rbox(1.3, 2.8, 0.56, 0.06), verm, 0, 12.85, 0); put(T, rbox(2.5, 3.3, 0.3, 0.08), GOLDE, 0, 12.9, 0.42, [-0.1, 0, 0]); put(T, rbox(2.1, 2.9, 0.3, 0.06), M(0x14306a, { roughness: 0.4 }), 0, 12.9, 0.47, [-0.1, 0, 0]); put(T, starG(0.6, 0.06, 6, 0.6), GOLDE, 0, 12.9, 0.66, [-0.1, 0, 0]);
        put(T, sori(10.3, 1.05, 1.1, 0.55, 0.1), vermB, 0, 14.4, 0); put(T, sori(11.2, 0.85, 1.6, 0.85), vermB, 0, 15.5, 0); put(T, sori(11.5, 0.3, 1.95, 1.1, 0.5), blk, 0, 16.38, 0);
        // しめ縄・房・紙垂
        put(T, tube([[-6.9, 10.3, 0.5], [-3.6, 9.5, 0.6], [0, 9.2, 0.6], [3.6, 9.5, 0.6], [6.9, 10.3, 0.5]], 0.3, 30, 8), M(0xe8d8a0, { tex: ['cloth', 14, 1], roughness: 1 })); for (const s of [-1, 1]) put(T, torus(1.0, 0.24, Math.PI * 2, 20), M(0xe8d8a0, { tex: ['cloth', 6, 1], roughness: 1 }), s * 7.3, 10.3, 0, [Math.PI / 2, 0, 0]);
        const shide = ext([[0, 0], [0.5, 0], [0.5, -0.6], [0.9, -0.6], [0.9, -1.2], [1.3, -1.2], [1.3, -1.9], [0.8, -1.9], [0.8, -1.3], [0.4, -1.3], [0.4, -0.7], [0, -0.7]], 0.03); [-4.6, -1.6, 1.6, 4.6].forEach((x) => put(T, shide, M(0xffffff, { roughness: 0.8, side: THREE.DoubleSide }), x - 0.6, 9.3 + Math.abs(x) * 0.07, 0.75).scale.y = 0.7); [-3.1, 0, 3.1].forEach((x) => put(T, cone(0.34, 1.5, 10), M(0xd8c080, { tex: ['kayabuki', 1, 1], roughness: 1 }), x, 8.75 + Math.abs(x) * 0.06, 0.62, [Math.PI, 0, 0]).scale.y = 0.75);
        { const ly = mobile ? 22.8 : 20.4; cut(g, 'kitazuna-logo.webp', 10.5, 3.55, 0, ly, TZ + 0.2); glow(g, 0, ly, TZ - 0.4, 16, 0xffe9a0, 0.3); } }
      // ---- 石灯籠（灯りつき）----
      [[-5.4, 15], [5.4, 15], [-5.4, 23], [5.4, 23], [-8.4, 2.6], [-8.4, -8]].forEach(([x, z]) => { prop(g, 'LanternPost.glb', x, 0, z, 0, 4.6); glow(g, x, 3.2, z, 2.4, 0xffc870, 0.9); });
      // ---- 茅ぶきの農家: 石の土台・板壁と白壁・障子・縁側・厚い茅の屋根・棟おさえ・けむり・まき・干し大根 ----
      // （ゲームで使っている茅ぶき民家の立体をそのまま置く。けむりと、まきの山だけ手で足す）
      { const H = new THREE.Group(); H.position.set(-18, 0, -18); H.rotation.y = 0.6; g.add(H); put(H, cyl(9.5, 10, 0.4, 24), M(0xa89070, { tex: ['earth', 3, 3], roughness: 1 }), 0, 0.15, 0.5); prop(H, 'kayabuki.glb', 0, 0.3, 0.5, 0, 11.5);
        for (let k = 0; k < 3; k++) anim(put(H, ball(0.6 + k * 0.3, 10), Sm(0xffffff, 0.42 - k * 0.1), 1.2 + k * 0.6, 12 + k * 1.3, 0.5), { bob: 0.7, pulse: 1 });
        const logs = []; for (let r = 0; r < 4; r++) for (let k = 0; k < 6 - r; k++) logs.push([8.2, 0.62 + r * 0.42, -2 + (k + r * 0.5) * 0.46, 0, 0, Math.PI / 2]); scatter(H, cyl(0.21, 0.21, 1.3, 8), M(0xc9a070, { tex: ['bark', 1, 1], roughness: 1 }), logs); glow(H, 0, 3, 6, 9, 0xffb84a, 0.35); }
      // ---- はさ掛けの稲: 丸太の脚・横木・たわわな稲束 ----
      const hasa = (x, z, ry, n = 9) => { const R = new THREE.Group(); R.position.set(x, 0, z); R.rotation.y = ry; g.add(R); const wd = M(0xc9a070, { tex: ['bark', 1, 3], roughness: 1 }), L = n * 0.9; for (const e of [-1, 0, 1]) for (const d of [-1, 1]) rod(R, wd, [e * L / 2, 0, d * 1.1], [e * L / 2, 4.4, d * -0.12], 0.11); for (const y of [2.1, 3.9]) rod(R, wd, [-L / 2 - 0.5, y, 0], [L / 2 + 0.5, y, 0], 0.1);
        const sh = [], tp = []; for (const y of [2.1, 3.9]) for (let k = 0; k < n; k++) for (const d of [-1, 1]) { sh.push([-L / 2 + 0.45 + k * 0.9, y - 0.75, d * 0.28, d * 0.2, 0, 0]); tp.push([-L / 2 + 0.45 + k * 0.9, y + 0.1, 0, 0, 0, 0]); } scatter(R, cone(0.4, 1.7, 8), M(0xe8c860, { tex: ['kayabuki', 1, 1], roughness: 1 }), sh); scatter(R, ball(0.26, 6), M(0xc8a84a, { tex: ['kayabuki', 1, 1], roughness: 1 }), tp); };
      hasa(-13.5, 12.5, Math.PI / 2 + 0.15); hasa(-30, 3, 0.3, 8); hasa(18, 17, Math.PI / 2 - 0.2); hasa(27, -2, 0.4, 10);
      // ---- 竿燈: 竹ざおに46個の提灯、差し手がささえて、ゆらゆら揺れる ----
      { const K = new THREE.Group(); K.position.set(-11.6, 2.5, -2); put(g, cyl(3.2, 3.6, 0.5, 20), M(0xa89070, { tex: ['earth', 2, 2], roughness: 1 }), -11.6, 0.2, -1.6); g.add(K); const bam = M(0xb8c070, { roughness: 0.5 }); rod(K, bam, [0, 0, 0], [0, 17, 0], 0.11, 0.07); const lan = []; [[5.2, 2], [6.5, 4], [7.8, 6], [9.1, 6], [10.4, 6], [11.7, 6], [13, 6], [14.3, 6], [15.6, 4]].forEach(([y, n]) => { rod(K, bam, [-(n - 1) * 0.5 - 0.3, y + 0.5, 0], [(n - 1) * 0.5 + 0.3, y + 0.5, 0], 0.045); for (let k = 0; k < n; k++) lan.push([(k - (n - 1) / 2) * 1, y, 0]); });
        scatter(K, cyl(0.34, 0.34, 0.8, 12), M(0xfff0c8, { tex: ['paper', 1, 1], roughness: 0.7, emissive: 0xffb84a, emissiveIntensity: 0.9 }), lan); scatter(K, cyl(0.36, 0.36, 0.1, 12), INK, lan.flatMap(([x, y]) => [[x, y + 0.42, 0], [x, y - 0.42, 0]])); put(K, cone(0.5, 1.2, 8), M(0xffffff, { tex: ['paper', 1, 1], roughness: 0.8 }), 0, 17.4, 0); glow(K, 0, 10.5, 0.4, 16, 0xffb84a, 0.4); anim(K, { tilt: 0.07 });
        pawn(g, -11.6, 0.4, -1.7, 0x2f4a9a, 1.05); put(g, torus(0.4, 0.07, Math.PI * 2, 14), WHITE, -11.6, 2.68, -1.72, [Math.PI / 2 + 0.3, 0, 0]); pawn(g, -10, 0.4, -0.4, 0x2f4a9a, 0.8); pawn(g, -13.2, 0.4, -0.8, 0x2f4a9a, 0.7); }
      // ---- かまくら: 雪の山・入口・中のあかり・小さなかまくらのろうそく ----
      { const X = 15, Z = -12; put(g, cyl(6.4, 6.9, 0.4, 28), M(0xf4f8ff, { roughness: 1 }), X, 0.3, Z); const dome = new THREE.SphereGeometry(3.6, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2); put(g, dome, M(0xffffff, { tex: ['plaster', 2, 1], roughness: 1 }), X, 0.4, Z).scale.y = 0.95; const E = new THREE.Group(); E.position.set(X, 0.5, Z); E.rotation.y = -1.15; g.add(E);
        put(E, new THREE.CylinderGeometry(1.5, 1.5, 0.9, 20, 1, false, -Math.PI / 2, Math.PI), M(0xffffff, { roughness: 1 }), 0, 0, 3.2, [Math.PI / 2, 0, 0]); put(E, new THREE.CircleGeometry(1.25, 20, 0, Math.PI), Gl(0xffb84a), 0, 0, 3.68); put(E, rbox(1, 0.7, 0.5, 0.06), WOOD(1, 1, 0x8a5a34), 0, 0.36, 3.3); put(E, box(0.5, 0.4, 0.04), Gl(0xfff3c0), 0, 0.9, 3.4); glow(E, 0, 1, 3.9, 6, 0xffb84a, 0.8);
        [[-4, 2.2], [-2.6, 4.2], [0.4, 5.2], [3.4, 4.4]].forEach(([dx, dz]) => { put(g, new THREE.SphereGeometry(0.6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xffffff, { roughness: 1 }), X + dx, 0.5, Z + dz); glow(g, X + dx, 0.8, Z + dz, 1.6, 0xffb84a, 0.95); }); }
      // ---- なまはげ: わらのケデ・赤と青の面・金の角・牙・出刃包丁と手桶 ----
      const namahage = (x, z, ry, s, c) => { const N = new THREE.Group(); N.position.set(x, 0, z); N.rotation.y = ry; N.scale.setScalar(s); g.add(N); const straw = M(0xe8cc80, { tex: ['kayabuki', 2, 1], roughness: 1 }), face = M(c, { roughness: 0.45 });
        for (const d of [-1, 1]) { put(N, cyl(0.34, 0.42, 1.1, 10), straw, d * 0.5, 0.6, 0); put(N, rbox(0.6, 0.3, 0.9, 0.1), M(0xc8a84a, { roughness: 1 }), d * 0.5, 0.15, 0.12); }
        [[1.5, 1, 1.5, 1.1], [1.25, 1.9, 1.3, 1.1], [1.0, 2.75, 1.1, 1.0]].forEach(([r, y, h]) => put(N, new THREE.ConeGeometry(r, h, 14, 1, true), M(0xe8cc80, { tex: ['kayabuki', 3, 1], roughness: 1, side: THREE.DoubleSide }), 0, y + 0.3, 0));
        const hd = new THREE.Group(); hd.position.set(0, 4.1, 0.1); N.add(hd); anim(hd, { nodz: 1 }); put(hd, ball(0.95, 20), face).scale.set(1, 1.1, 0.9); for (const d of [-1, 1]) { put(hd, lathe([[0.01, 0.9], [0.1, 0.6], [0.2, 0.25], [0.24, 0]], 10), GOLDE, d * 0.5, 0.75, 0.1, [0, 0, d * -0.35]); put(hd, ball(0.24, 12), WHITE, d * 0.38, 0.22, 0.74); put(hd, ball(0.11, 8), INK, d * 0.38, 0.22, 0.95); put(hd, torus(0.25, 0.04, Math.PI * 2, 14), GOLDE, d * 0.38, 0.22, 0.8); put(hd, rbox(0.56, 0.14, 0.14, 0.05), INK, d * 0.4, 0.56, 0.74, [0, 0, d * -0.45]); put(hd, cone(0.09, 0.3, 6), WHITE, d * 0.34, -0.36, 0.78); put(hd, cone(0.07, 0.22, 6), WHITE, d * 0.13, -0.6, 0.8, [Math.PI, 0, 0]); }
        put(hd, ball(0.2, 10), face, 0, -0.05, 0.9).scale.set(1.2, 0.8, 1); put(hd, rbox(0.9, 0.3, 0.2, 0.1), M(0x1a0c0c, { roughness: 0.6 }), 0, -0.5, 0.72); scatter(hd, cone(0.16, 1.5, 5), straw, Array.from({ length: 22 }, (_, k) => { const a = Math.PI * 0.2 + k * Math.PI * 1.6 / 21; return [Math.sin(a) * 0.82, 0.3 + (k % 3) * 0.14, -Math.cos(a) * 0.72 - 0.05, 2.6 + (k % 2) * 0.2, 0, Math.sin(a) * 0.5]; }));
        for (const d of [-1, 1]) { const a = new THREE.Group(); a.position.set(d * 0.95, 3.1, 0.1); a.rotation.set(-0.5, 0, d * 0.5); put(a, cyl(0.26, 0.34, 1.3, 10), straw, 0, -0.6, 0); put(a, ball(0.2, 8), face, 0, -1.34, 0); N.add(a); if (d > 0) { rod(a, WOOD(1, 1, 0x8a5a34), [0, -1.4, -0.1], [0, -1.3, 0.5], 0.06); put(a, ext([[0, -0.2], [1.3, -0.14], [1.5, 0.12], [0, 0.2]], 0.04), STEEL, 0, -1.3, 0.5, [0, -Math.PI / 2, 0]); anim(a, { swing: 0.25, base: 0.5 }); } else { put(a, lathe([[0.01, 0], [0.34, 0], [0.4, 0.6], [0.36, 0.6]], 12), WOOD(2, 1, 0xb88a5a), 0, -2.1, 0.1); put(a, torus(0.34, 0.035, Math.PI, 10), WOOD(1, 1, 0x8a5a34), 0, -1.5, 0.1); } } };
      // （ゲームのなまはげ像の立体を置く。石の台にのせ、ゆっくり体をゆらす）
      [[11, 2.4, -0.7, 7], [13.4, 12.6, -0.9, 5.8]].forEach(([x, z, ry, h]) => { put(g, cyl(h * 0.3, h * 0.34, 0.5, 14), ROCK(), x, 0.25, z); const n = prop(g, 'namahage_statue.glb', x, 0.5, z, ry, h); anim(n, { tilt: 0.05 }); });
      // ---- かかし・米俵ロボ・遠くの秋田杉 ----
      { const S = new THREE.Group(); S.position.set(-19.5, 0.1, 7); S.rotation.y = 0.5; g.add(S); rod(S, WOOD(1, 2, 0x8a5a34), [0, 0, 0], [0, 4.2, 0], 0.09); rod(S, WOOD(1, 2, 0x8a5a34), [-1.7, 3, 0], [1.7, 3, 0], 0.07); put(S, new THREE.ConeGeometry(0.9, 1.9, 10, 1, true), M(0x3a5a9a, { tex: ['cloth', 2, 1], roughness: 1, side: THREE.DoubleSide }), 0, 2.4, 0); put(S, rbox(3, 0.5, 0.3, 0.1), M(0x3a5a9a, { tex: ['cloth', 2, 1], roughness: 1 }), 0, 3, 0); put(S, ball(0.5, 12), M(0xf4e6c0, { tex: ['cloth', 1, 1], roughness: 1 }), 0, 3.9, 0); put(S, cone(1, 0.6, 12), M(0xe8c860, { tex: ['kayabuki', 2, 1], roughness: 1 }), 0, 4.45, 0); for (const d of [-1, 1]) put(S, ball(0.06, 6), INK, d * 0.17, 3.95, 0.45); }
      prop(g, 'sakihokore.glb', 18, 0.4, -25, -0.8, 6.6); for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1; tree(g, s * (43 + rnd() * 6), 24 - i * 4.6, 1.5 + rnd() * 1.4, i % 3 ? 0xd8e8d0 : 0xffffff); }
      // ---- Kitazuna のキャラクターたち（参道の両わき）----
      [['kenta', mobile ? -2.7 : -3.6, 13.4, 0.35, 'hi'], ['torio', mobile ? -5.8 : -6.4, 10.4, 0.5, 'look'], ['akita', 3.6, 11, -0.4, 'hop'], ['kanto', 4.8, 4.6, -0.4, 'cheer'], ['komachi', -5.6, 2.4, 0.4, 'bow'], ['nagisa', 5.8, 1, -0.4, 'step'], ['tatsuko', -4.4, -1.8, 0.35, 'clap'], ['inaniwa', 4.4, -2.6, -0.35, 'point'], ['tanpo', -6.6, -5.4, 0.3, 'wave2'], ['hachiro', -4.8, -10, 0.25, 'stretch'], ['suginoou', -7.4, -15, 0.3, 'nod']].forEach(([n, x, z, ry, k]) => guest(g, `kz/${n}.glb`, x, z, ry, n === 'suginoou' ? (mobile ? 17 : 19) : n === 'hachiro' ? 4.8 : 3.9, n === 'suginoou' ? 'roar' : k)); { const b = guests[guests.length - 1]; b.boss = 1; b.holder.position.set(mobile ? -7.5 : -10, 0, -20); b.grow = 0; }
      for (let i = 0; i < 16; i++) anim(glow(g, (rnd() - 0.5) * 50, 1 + rnd() * 5, 22 - rnd() * 50, 0.9, 0xd8ff8a, 0.9), { bob: 1.4 });
    },
    board(g) { buildWorks(g, kit); },
    stage(g) { // 秋田での活動: お祭りの広場。道の上に吊るした写真の列・写真の壁・立て看板・屋台・桜・奥の舞台の大きな写真。みんなが写っている写真をたくさん
      const PH = ['ekimaiku-1', 'lecture-group', 'minecraft-1', 'yokote-2', 'esports-1', 'work-1', 'ekimaiku-2', 'yokote-1', 'minecraft-2', 'award-1', 'talk', 'lecture-3'].map((n) => n + '.webp'), cols = [0xff6b6b, 0xffb24a, 0x6ad36a, 0x39d0ff, 0xb08cff, 0xff7aa8], wd = WOOD(1, 3, 0x9a6a3c);
      // 白ふちの写真（上の木ばさみで吊るす。原点 = 吊り点）
      const snap = (p, img, w, x, y, z, tilt = 0) => { const o = new THREE.Group(); o.position.set(x, y, z); const h = w * 0.75; put(o, rbox(w + 0.5, h + 0.9, 0.08, 0.05), WHITE, 0, -0.4 - h / 2 - 0.15, 0); pic(o, img, w, h, 0, -0.4 - h / 2, 0.05); put(o, rbox(0.22, 0.5, 0.16, 0.04), WOOD(1, 1, 0xd8a868), 0, -0.1, 0); o.rotation.z = tilt; p.add(o); return o; };
      // ---- 道の上をわたる写真の列（3本）: 高い柱・たるんだ綱・写真と三角の旗 ----
      [[7, 0], [-5.5, 5], [-18, 10]].forEach(([z, off], r) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([-12 + 24 * t, 16.2 - Math.sin(t * Math.PI) * 2.6, z]); }
        for (const s of [-1, 1]) { put(g, cyl(0.2, 0.28, 16.6, 10), wd, s * 12, 8.3, z); put(g, cyl(0.7, 0.9, 0.6, 8), ROCK(), s * 12, 0.3, z); put(g, ball(0.34, 10), GOLDE, s * 12, 16.8, z); glow(g, s * 12, 16.8, z, 2.4, 0xfff0c0, 0.7); } put(g, tube(pts, 0.05, 40, 5), M(0xe8d8a0, { roughness: 1 }));
        for (let k = 0; k < 5; k++) { const t = (k + 1) / 6, x = -12 + 24 * t, y = 16.2 - Math.sin(t * Math.PI) * 2.6; anim(snap(g, PH[(off + k) % PH.length], 2.9, x, y, z, 0), { tilt: 0.07 }); }
        const fl = [[], [], []]; for (let k = 0; k < 12; k++) { const t = (k + 0.5) / 12, x = -12 + 24 * t; if (Math.abs(((t * 6) % 1) - 0.5) < 0.2) continue; fl[k % 3].push([x, 16.2 - Math.sin(t * Math.PI) * 2.6 - 0.45, z, 0, 0, Math.PI]); } const tri = new THREE.ConeGeometry(0.42, 0.9, 3, 1); tri.scale(1, 1, 0.08); fl.forEach((l, k) => l.length && scatter(g, tri, M(cols[(k + r) % 6], { roughness: 0.8 }), l)); });
      // ---- 左: 写真の壁（木の格子・小屋根・画びょうで留めた6枚・電球のひも）----
      { const W = new THREE.Group(); W.position.set(-11.4, 0, -11.5); W.rotation.y = 0.62; g.add(W); for (const s of [-1, 0, 1]) { put(W, rbox(0.4, 10, 0.4, 0.06), wd, s * 6.2, 5, 0); put(W, rbox(0.9, 0.5, 0.9, 0.08), ROCK(), s * 6.2, 0.25, 0); } put(W, rbox(13, 7.6, 0.24, 0.06), WOOD(4, 3, 0xd8b98a), 0, 5.6, -0.05); for (let k = 0; k < 6; k++) put(W, rbox(12.9, 0.1, 0.3, 0.03), wd, 0, 2.2 + k * 1.36, 0);
        for (const s of [-1, 1]) put(W, rbox(7.4, 0.3, 2.6, 0.06), TILE(4, 1), s * 3.4, 10.6, 0, [0, 0, s * -0.22]); put(W, rbox(1, 0.4, 2.8, 0.14), INK, 0, 11.4, 0);
        [3, 9, 1, 7, 5, 10].forEach((pi, k) => { const x = -4.2 + (k % 3) * 4.2, y = 7.5 - Math.floor(k / 3) * 3.7, t = ((k * 7) % 5 - 2) * 0.025; put(W, rbox(3.7, 3, 0.08, 0.05), WHITE, x, y, 0.16, [0, 0, t]); pic(W, PH[pi], 3.3, 2.48, x, y + 0.1, 0.21, [0, 0, t]); put(W, ball(0.13, 8), M(cols[k], { roughness: 0.3 }), x, y + 1.36, 0.26); });
        for (let k = 0; k < 9; k++) glow(W, -6 + k * 1.5, 9.9 - Math.sin(k / 8 * Math.PI) * 0.5, 0.5, 1.1, [0xffd24a, 0xff7aa8, 0x7fe3ff][k % 3], 0.95); }
      // ---- 道ばたの立て看板（A型）: 写真つき ----
      [[-5.4, 15, 0.45, 2], [5.6, 13, -0.45, 4], [-5.6, 3, 0.4, 6], [-6.8, -19.5, 0.35, 8], [5.8, -9, -0.4, 11]].forEach(([x, z, ry, pi]) => { const A = new THREE.Group(); A.position.set(x, 0, z); A.rotation.y = ry; g.add(A); for (const s of [-1, 1]) { rod(A, wd, [s * 1.5, 0, 0.75], [s * 1.5, 3.5, 0], 0.07); rod(A, wd, [s * 1.5, 0, -0.75], [s * 1.5, 3.5, 0], 0.07); } const f = new THREE.Group(); f.position.set(0, 1.85, 0.4); f.rotation.x = -0.21; put(f, rbox(3.3, 2.6, 0.12, 0.05), WOOD(2, 1, 0xd8b98a)); pic(f, PH[pi], 2.9, 2.18, 0, 0, 0.07); A.add(f); put(A, rbox(3.2, 0.16, 0.2, 0.04), wd, 0, 3.5, 0); });
      // ---- 右: 屋台と桜、風船 ----
      prop(g, 'Stall.glb', 10.6, 0, -1.5, -0.55, 6.6); prop(g, 'Stall.glb', -9.6, 0, 9.6, 0.7, 5.6); prop(g, 'Sakura.glb', 16, 0, -10, 0.4, 12); prop(g, 'Sakura.glb', -17.5, 0, 0.5, 2, 10.5);
      [[7.3, 1.5], [-6.8, 8.4], [13.5, -5.5]].forEach(([x, z], i) => { const b = new THREE.Group(); b.position.set(x, 0, z); for (let k = 0; k < 5; k++) { const bx = Math.cos(k * 1.3) * 0.8, by = 6 + (k % 3) * 0.8, bz = Math.sin(k * 1.3) * 0.8; put(b, ball(0.62, 12), M(cols[(k + i * 2) % 6], { roughness: 0.25 }), bx, by, bz).scale.y = 1.15; rod(b, WHITE, [0, 1.2, 0], [bx, by - 0.7, bz], 0.012); } put(b, cyl(0.3, 0.36, 1.2, 10), ROCK(), 0, 0.6, 0); g.add(b); anim(b, { sway: 0.2 }); });
      // ---- 奥の右: 舞台（石の縁・木の床・階段・鉄骨と照明・大きな写真）----
      { const S = new THREE.Group(); S.position.set(8.5, 0, -25); S.rotation.y = -0.38; g.add(S); put(S, rbox(15, 0.6, 8, 0.1), ROCK(5, 1, 0x8a8a92), 0, 0.3, 0); put(S, rbox(14.4, 1, 7.4, 0.08), WOOD(6, 3), 0, 1.1, 0); for (let k = 0; k < 3; k++) put(S, rbox(4, 0.36, 0.8, 0.06), WOOD(2, 1, 0xc9a070), 0, 0.2 + k * 0.4, 5.3 - k * 0.7);
        for (const s of [-1, 1]) { for (const d of [-0.4, 0.4]) rod(S, STEEL, [s * 6.6 + d, 1.6, -2.6], [s * 6.6 + d, 13.2, -2.6], 0.1); for (let k = 0; k < 8; k++) rod(S, STEEL, [s * 6.6 - 0.4, 1.8 + k * 1.4, -2.6], [s * 6.6 + 0.4, 3.2 + k * 1.4 - (k % 2 ? 1.4 : 0) + (k % 2 ? 0 : 0), -2.6], 0.05); } for (const y of [12.4, 13.2]) rod(S, STEEL, [-7, y, -2.6], [7, y, -2.6], 0.1); for (let k = 0; k < 14; k++) rod(S, STEEL, [-7 + k, 12.4, -2.6], [-6.5 + k, 13.2, -2.6], 0.045);
        put(S, rbox(11.4, 8.3, 0.3, 0.08), INK, 0, 6.7, -2.9); pic(S, PH[1], 10.8, 8.1, 0, 6.7, -2.72); [-5, -2.5, 0, 2.5, 5].forEach((x, i) => { const c = [0xfff3b0, 0x7fe3ff, 0xffb24a][i % 3], sp = new THREE.Group(); sp.position.set(x, 12, -2.3); sp.rotation.x = 0.6; put(sp, cyl(0.4, 0.55, 0.9, 12), M(0x20222c, { roughness: 0.4, metalness: 0.7 })); put(sp, cyl(0.44, 0.44, 0.06, 12), Gl(c), 0, -0.47, 0); put(sp, new THREE.ConeGeometry(2.6, 11, 14, 1, true), Ad(c, 0.09), 0, -6, 0); S.add(sp); });
        for (const s of [-1, 1]) { put(S, rbox(1.3, 2.4, 1.2, 0.1), INK, s * 5.6, 2.8, 2); for (const y of [2.2, 3.3]) put(S, cyl(0.42, 0.42, 0.06, 16), M(0x3a3a44, { roughness: 0.6 }), s * 5.6, y, 2.62, [Math.PI / 2, 0, 0]); } rod(S, STEEL, [1.6, 1.6, 2.2], [1.6, 4.6, 2.2], 0.04); put(S, ball(0.2, 10), M(0x30303a, { roughness: 0.6, metalness: 0.5 }), 1.6, 4.7, 2.2); put(S, cyl(0.5, 0.56, 0.08, 14), STEEL, 1.6, 1.64, 2.2); }
      [0xff6b6b, 0x39d0ff, 0xffb24a, 0x6ad36a].forEach((c, i) => flag(g, (i % 2 ? 1 : -1) * (15.5 + (i > 1 ? 4 : 0)), 12 - i * 9, 12, c));
      for (let i = 0; i < 18; i++) anim(glow(g, (rnd() - 0.5) * 36, 3 + rnd() * 14, 14 - rnd() * 40, 0.9, [0xfff3b0, 0xff9ab8, 0x9ae0ff][i % 3], 0.9), { bob: 1.4 });
    },
    mountains(g) { buildTalent(g, kit); },
    panels(g) { // メンバーの成長物語: ルーキー → ブロンズ → シルバー → ゴールド。右手に、段ごとに色のちがう階段の舞台。人形たちが段を上がっていき、光の矢じりが上へ昇り、てっぺんに星（名前は出さない）
      daruma(g, mobile ? -6.6 : -10.5, 0, mobile ? -10 : -9, mobile ? 11 : 12, 0.5); glow(g, mobile ? -6.6 : -10.5, 7, -13, 22, 0xfff0d0, 0.35);   // 七転び八起きのだるま（特注の実物を3Dに）
      const ranks = [[6.8, -1, 1.4, 0x6ad36a], [10, -8, 4, 0xd08a4a], [13.2, -15, 6.8, 0xdfe6f4], [16.4, -22, 9.8, 0xffc840]];   // [x, z, 高さ, 色]
      // 人形は本人たちに寄せる（名前は出さない）。下の段から: 黒髪センター分け・銀縁メガネ・紺ブレザーに水色ネクタイ / 重めのマッシュ・白Tシャツ / もさっとしたマッシュ・丸メガネ・紺のトレーナー / 茶の短髪・黄色い服。地面で見送る代表は、はねた黒髪の短髪・カーキのパーカーに黒い上着
      const who = [{ style: 'short', hair: 0x17161a, shirt: 0x1c2444, pants: 0x1c2444, wave: 1, part: 1, blazer: 1 }, { style: 'short', hair: 0x141318, shirt: 0xf4f4f0, pants: 0x3a4a5a, hop: 2.4, mush: 1 }, { style: 'short', hair: 0x1a181c, shirt: 0x23305a, pants: 0x4a6a9a, glasses: 1, wave: 1, mush: 2 }, { style: 'short', hair: 0x4a3222, shirt: 0xf2c230, pants: 0x2f4a8a, hop: 2.2 }, { style: 'short', hair: 0x18161a, shirt: 0x1c1c20, pants: 0x3a3c44, wave: 1, tuft: 1, hood: 0x6b7a45 }];
      // 人形を置く（胸に段の色のメダル）
      const person = (x, y, z, o, ry, c, s = 1.7) => { const h = new THREE.Group(); h.position.set(x, y, z); g.add(h); const a = mii(h, 0, 0, { ...o, ry, s }), hair = M(o.hair, { roughness: 0.55 }), hd = a.children.find((q) => q.isGroup && Math.abs(q.position.y - 1.86) < 0.01); a.position.y = 0;
        if (o.hood) { put(a, torus(0.27, 0.11, Math.PI * 2, 18), M(o.hood, { tex: ['cloth', 2, 1], roughness: 0.9 }), 0, 1.36, -0.03, [Math.PI / 2 + 0.25, 0, 0]); put(a, rbox(0.17, 0.62, 0.06, 0.03), M(o.hood, { tex: ['cloth', 1, 1], roughness: 0.9 }), 0, 1, 0.3, [-0.22, 0, 0]); for (const d of [-1, 1]) put(a, cyl(0.012, 0.012, 0.22, 5), WHITE, d * 0.05, 1.2, 0.3); }
        if (o.part) { for (const d of [-1, 1]) { put(hd, ball(0.3, 12), hair, d * 0.23, 0.33, 0.3, [0, 0, d * -0.55]).scale.set(1, 0.42, 0.62); put(hd, ball(0.16, 10), hair, d * 0.45, 0.1, 0.16).scale.set(0.5, 1.2, 0.9); } const rim = M(0xd8dde8, { roughness: 0.25, metalness: 0.9 }); for (const d of [-1, 1]) { put(hd, torus(0.105, 0.009, Math.PI * 2, 16), rim, d * 0.17, 0.03, 0.47).scale.set(1.25, 0.8, 1); rod(hd, rim, [d * 0.3, 0.04, 0.44], [d * 0.47, 0.06, 0.1], 0.008); } rod(hd, rim, [-0.05, 0.05, 0.49], [0.05, 0.05, 0.49], 0.008); }
        if (o.blazer) { put(a, ext([[-0.13, 0.22], [0.13, 0.22], [0, -0.16]], 0.03), WHITE, 0, 1.08, 0.27, [-0.2, 0, 0]); put(a, rbox(0.07, 0.34, 0.03, 0.015), M(0x7fb8e8, { tex: ['cloth', 1, 1], roughness: 0.7 }), 0, 1.08, 0.31, [-0.2, 0, 0]); for (const d of [-1, 1]) put(a, rbox(0.1, 0.36, 0.03, 0.015), M(0x141a34, { roughness: 0.6 }), d * 0.12, 1.1, 0.29, [-0.2, 0, d * 0.42]); }
        if (o.mush) { const m = put(hd, new THREE.SphereGeometry(0.575, 24, 14, 0, Math.PI * 2, 0, o.mush === 1 ? 1.5 : 1.42), hair, 0, 0.07, 0); m.rotation.x = -0.1; m.scale.set(1.02, 1, 1.02); if (o.mush === 2) { for (let k = 0; k < 16; k++) { const t = k / 16 * Math.PI * 2; put(hd, ball(0.15, 8), hair, Math.cos(t) * 0.5, 0.2 + (k % 2) * 0.1, Math.sin(t) * 0.5); } for (let k = 0; k < 7; k++) { const t = k / 7 * Math.PI * 2; put(hd, ball(0.17, 8), hair, Math.cos(t) * 0.26, 0.56, Math.sin(t) * 0.26 - 0.03); } } else for (let k = 0; k < 7; k++) put(hd, rbox(0.11, 0.2, 0.05, 0.02), hair, -0.3 + k * 0.1, 0.18 - Math.abs(k - 3) * 0.012, 0.5 - Math.abs(k - 3) * 0.035, [0.25, 0, (k - 3) * -0.05]); }
        if (o.tuft) { [[-0.24, 0.5, 0.2, 0.5, 0.5], [-0.06, 0.56, 0.24, 0.1, 0.62], [0.14, 0.55, 0.22, -0.35, 0.58], [0.3, 0.46, 0.14, -0.75, 0.5], [-0.36, 0.4, 0.04, 0.9, 0.2], [0.04, 0.6, 0, -0.1, 0.1], [0.24, 0.54, -0.08, -0.5, -0.1], [-0.2, 0.56, -0.1, 0.4, -0.2], [0.4, 0.32, -0.06, -1.1, 0.1]].forEach(([tx, ty, tz, rz, rx]) => put(hd, cone(0.13, 0.4, 6), hair, tx, ty, tz, [rx, 0, rz])); for (const d of [-1, 1]) put(hd, ball(0.14, 8), hair, d * 0.47, 0.12, 0.08).scale.set(0.5, 1.3, 1); }
        if (c) { const md = M(c, { roughness: 0.25, metalness: 0.9 }); put(a, cyl(0.12, 0.12, 0.04, 14), md, 0, 0.98, 0.3, [Math.PI / 2 - 0.2, 0, 0]); for (const d of [-1, 1]) beam(a, M(0xd8341f, { roughness: 0.8 }), [d * 0.12, 1.3, 0.2], [0, 1.02, 0.29], 0.05, 0.015); } return h; };
      // ---- 段: 石の土台・白い壁・色の天板とふち・正面の幕とメダル・段の旗・のぼる小さな階段 ----
      ranks.forEach(([x, z, h, c], k) => { const mt = M(c, { roughness: 0.3, metalness: 0.75, emissive: c, emissiveIntensity: 0.18 }), cl = M(c, { tex: ['cloth', 2, 2], roughness: 0.9 });
        put(g, rbox(6.6, 0.5, 7, 0.1), GRAN(3, 1, 0x9aa0b0), x, 0.25, z); put(g, box(6, h, 6.4), PLAST(2, Math.max(1, Math.round(h / 3))), x, h / 2, z); put(g, rbox(6.4, 0.3, 6.8, 0.08), mt, x, h + 0.05, z); put(g, rbox(5.8, 0.12, 6.2, 0.04), WOOD(3, 3, 0xe8c89a), x, h + 0.24, z); for (const s of [-1, 1]) for (const d of [-1, 1]) put(g, rbox(0.4, h, 0.4, 0.06), mt, x + s * 3, h / 2, z + d * 3.2);
        // 正面と道がわの幕・メダル
        for (const [bx, bz, ry] of [[x, z + 3.24, 0], [x - 3.04, z, -Math.PI / 2]]) { const b = new THREE.Group(); b.position.set(bx, h, bz); b.rotation.y = ry; g.add(b); const bh = Math.min(h - 0.3, 3.4); put(b, box(2.6, bh, 0.06), cl, 0, -bh / 2 - 0.1, 0); put(b, ext([[-1.3, 0], [1.3, 0], [0, -0.9]], 0.06), cl, 0, -bh - 0.1, 0); put(b, rbox(3, 0.16, 0.16, 0.04), GOLDE, 0, -0.08, 0.02); if (bh > 2) { put(b, cyl(0.8, 0.8, 0.12, 28), mt, 0, -1.2, 0.1, [Math.PI / 2, 0, 0]); put(b, torus(0.72, 0.06, Math.PI * 2, 24), GOLDE, 0, -1.2, 0.17); put(b, starG(0.42, 0.06), GOLDE, 0, -1.2, 0.2); } }
        flag(g, x - 2.6, z - 2.8, h + 6.4, c, 3);
        // 上にうかぶ大きなメダル（段の色）と星の数
        const m = new THREE.Group(); m.position.set(x + 0.6, h + 8.6, z - 1); put(m, cyl(1.25, 1.25, 0.2, 32), mt, 0, 0, 0, [Math.PI / 2, 0, 0]); put(m, torus(1.12, 0.09, Math.PI * 2, 28), GOLDE, 0, 0, 0.11); put(m, torus(1.12, 0.09, Math.PI * 2, 28), GOLDE, 0, 0, -0.11); for (let j = 0; j <= k; j++) for (const f of [-1, 1]) put(m, starG(k > 1 ? 0.3 : 0.38, 0.05), GOLDE, (j - k / 2) * 0.62, 0, f * 0.13); for (const d of [-1, 1]) beam(m, M(d < 0 ? 0xd8341f : 0x2f6fb8, { tex: ['cloth', 1, 2], roughness: 0.9 }), [d * 0.5, 2.2, 0], [d * 0.14, 1.2, 0], 0.5, 0.05); put(m, torus(0.2, 0.05, Math.PI * 2, 12), GOLDE, 0, 1.3, 0, [0, Math.PI / 2, 0]); g.add(m); anim(m, { bob: 0.6, sway: 0.7 }); glow(g, x + 0.6, h + 8.6, z - 1, 6, c, 0.4);
        if (k < 3) { const nh = ranks[k + 1][2]; for (let j = 1; j <= 5; j++) { const sh = (nh - h) * j / 6; put(g, box(2.2, sh, 0.8), PLAST(1, 1), x + 1.7, h + sh / 2, z + 1.4 - j * 0.86); put(g, box(2.3, 0.14, 0.86), mt, x + 1.7, h + sh + 0.07, z + 1.4 - j * 0.86); } } });
      // ---- 人形たち: 地面で見送る先輩 → 段を上がっていく ----
      person(4.7, 0.1, 5.4, who[4], -0.5, 0, 1.9); person(6.4, 1.7, 1.2, who[0], -0.5, ranks[0][3], 1.8); person(8.8, 4.3, -8, who[1], -0.6, ranks[1][3], 1.8); person(11.9, 7.1, -14.4, who[2], -0.6, ranks[2][3], 1.8);
      { const top = person(15.6, 10.1, -20.6, who[3], -0.6, ranks[3][3], 1.8); put(top, lathe([[0.01, 0], [0.2, 0.04], [0.06, 0.2], [0.05, 0.5], [0.24, 0.62], [0.3, 1]], 12), M(0xffe08a, { tex: ['gold', 1, 1], roughness: 0.3, metalness: 0.75, emissive: 0xb87400, emissiveIntensity: 0.55, side: THREE.DoubleSide }), 1.3, 0, 0.6); }
      // ---- てっぺんの星と光の柱、段をのぼる光の線と矢じり ----
      { const [x, z, h] = ranks[3]; const s = new THREE.Group(); s.position.set(x, h + 15, z); put(s, starG(2.4, 0.7), M(0xffffff, { tex: ['gold', 1, 1], roughness: 0.2, metalness: 1, emissive: 0xffb21a, emissiveIntensity: 0.5 })); g.add(s); anim(s, { spinY: 0.9, bob: 0.7 }); glow(g, x, h + 15, z, 20, 0xffe27a, 0.6); pillar(g, x, h + 0.4, z, 2.6, 30, 0xffe27a, 0.4, 4.4);
        for (let k = 0; k < 8; k++) anim(put(g, starG(0.3, 0.08), Gl(0xfff3b0), 0, 0, 0), { go: 0.1, a: [x - 2.4 + (k % 4) * 1.6, h + 1.5, z - 1 + (k % 3)], b: [x - 5 + (k % 4) * 3.3, h + 19, z - 2 + (k % 3) * 2], fade: 1.5, ph: k * 1.3, spinY: 2 });
        flowLine(g, [[8.6, 3.4, 7], ...ranks.map(([rx, rz, rh]) => [rx + 2.7, rh + 6.4, rz - 1.4]), [x - 1, h + 11, z - 0.5], [x, h + 13.4, z]], false, 7, 0.08, 0xfff3b0, 18); }
      // ---- 左の空: 成長の4場面の絵（高く吊るす。カメラが左へ回りこむので地面には置かない）----
      ['grow_1.webp', 'grow_2.webp', 'grow_3.webp', 'grow_4.webp'].forEach((im, i) => { const w = 6.6, h = w * 346 / 520, f = framed(g, im, w, h, -6.6 - (i % 2) * 2.6, 15.5 + i * 1.7, 2 - i * 9, [0, 0.55, ((i * 3) % 5 - 2) * 0.03]); put(f, cyl(0.03, 0.03, 16, 4), Gl(0xffffff), 0, h / 2 + 8.3, 0); put(f, ball(0.2, 10), GOLDE, 0, h / 2 + 0.4, 0.1); put(f, rbox(1, 1, 0.3, 0.3), M(ranks[i][3], { roughness: 0.3, metalness: 0.7 }), -w / 2 - 0.1, h / 2 + 0.1, 0.2); anim(f, { bob: 0.5 }); });
      scatter(g, ball(0.5, 8), M(0xffffff, { tex: ['leaves', 1, 1], roughness: 1 }), Array.from({ length: 12 }, (_, k) => [-6 - (k % 3) * 2.2, 0.3, 14 - k * 3.6, 0, k, 0, 0.8 + (k % 3) * 0.3])); scatter(g, ball(0.16, 6), M(0xff7aa8, { roughness: 0.6 }), Array.from({ length: 24 }, (_, k) => [-6 - (k % 3) * 2.2 + Math.cos(k * 2) * 0.4, 0.62 + (k % 2) * 0.1, 14 - Math.floor(k / 2) * 3.6 + Math.sin(k * 2) * 0.4]));
      for (let i = 0; i < 16; i++) anim(glow(g, (rnd() - 0.5) * 36, 2 + rnd() * 18, 6 - rnd() * 36, 0.9, 0xfff3b0, 0.9), { bob: 1.4 });
    },
    signs(g) { buildPricing(g, kit); },   // 料金: 明朗会計の市（3つの料金の店・天秤・宝箱・蔵・提灯）
    city(g) { // 会社概要: いつか建てる本社 = 城とデータセンターが合わさった建物。反りのある石垣・櫓門・白壁と格子窓・サーバー棚の見える階・瓦屋根と破風・しゃちほこ。道は門の下をくぐる（門は道がまっすぐな所に置く）
      const CZ = mobile ? -17 : -9.4, SC = mobile ? 1 : 0.8, C = new THREE.Group(); C.position.set(0, 0, CZ); C.scale.setScalar(SC); g.add(C);   // パソコンは道のまっすぐな所が短いので、少し小さくして手前に収める
      { const L = new THREE.Group(); L.position.set(mobile ? 5.6 : 7.5, 1.2, mobile ? 4 : 7); g.add(L); anim(L, { sway: 0.7, bob: 0.5 }); prop(L, 'IfLogo.glb', 0, 0, 0, -Math.PI / 2, mobile ? 4.6 : 5.6); glow(g, L.position.x, 4.2, L.position.z - 1.2, 11, 0xffb070, 0.45); put(g, cyl(2.3, 2.7, 0.9, 8), GRAN(2, 1, 0x8a8f9c), L.position.x, 0.45, L.position.z); put(g, torus(2.3, 0.1, Math.PI * 2, 32), GOLDE, L.position.x, 0.92, L.position.z, [Math.PI / 2, 0, 0]); }   // 立体のロゴ（もらった3Dデータ）
      const ishi = M(0xffffff, { tex: ['ishigaki', 8, 3], roughness: 0.95 }), tile = M(0xffffff, { tex: ['tile', 14, 2], roughness: 0.5, metalness: 0.2, lit: 0.45 }), shoji = (rx) => M(0xffffff, { tex: ['shoji', rx, 1], roughness: 0.8 }), dw = WOOD(2, 1, 0x4a2e1c), iron = M(0x23262e, { roughness: 0.4, metalness: 0.8 }), verm = VERM(4, 1), srv = (rx) => M(0xffffff, { tex: ['server', rx, 1], lit: 1.5, roughness: 0.3 });
      const roof = (hwT, hwB, h, dT, dB, y, lift = 1.1) => { put(C, frust(hwT, hwB, h, { dT, dB, curve: 0.65, lift, rs: 16, hs: 6, flat: false }), tile, 0, y + h / 2, 0); put(C, box(hwB * 2 - 1.2, 0.3, dB * 2 - 1.2), dw, 0, y - 0.1, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) put(C, cone(0.3, 1.2, 8), GOLDE, s * (hwB + 0.1), y + lift + 0.15, d * (dB + 0.1), [d * -0.9, 0, s * 0.9]); };
      const gable = (w, h, d, x, y, z, ry) => { const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.y = ry; put(G, ext([[-w, 0], [w, 0], [0, h]], 0.2), PLAST(1, 1), 0, 0, d / 2 - 0.12); const L = Math.hypot(w, h) + 0.7, a = Math.atan2(h, w); for (const s of [-1, 1]) { put(G, box(L, 0.3, d + 0.6), tile, s * (w / 2 + 0.12), h / 2 + 0.2, 0, [0, 0, s * -a]); put(G, box(L, 0.14, 0.2), GOLDE, s * (w / 2 + 0.12), h / 2 + 0.06, d / 2 + 0.3, [0, 0, s * -a]); } put(G, rbox(0.5, 0.4, d + 0.9, 0.12), iron, 0, h + 0.5, 0); put(G, starG(0.5, 0.1, 6, 0.6), GOLDE, 0, h * 0.42, d / 2 + 0.02); put(G, ball(0.26, 8), GOLDE, 0, h + 0.56, d / 2 + 0.5); C.add(G); };
      // ---- 石垣（反りのある勾配）と天端の石・ふちの灯り ----
      for (const s of [-1, 1]) { put(C, frust(6, 8.2, 12, { dT: 5.6, dB: 7.2, curve: 0.9, rs: 4, hs: 8 }), ishi, s * 12.6, 6, 0); put(C, rbox(12.5, 0.5, 11.7, 0.1), GRAN(4, 4, 0xc8c8cc), s * 12.6, 12.2, 0); put(C, box(12.56, 0.12, 11.76), Gl(0x7fe3ff), s * 12.6, 12.0, 0); }
      // ---- 櫓門: 鏡柱・冠木・鉄の帯と鋲・開いた扉・門の上の板壁とロゴ ----
      for (const z of [5.4, -5.4]) { for (const s of [-1, 1]) { put(C, rbox(0.9, 9.3, 0.9, 0.08), dw, s * 4.25, 4.65, z); for (const y of [0.5, 3.2, 6, 8.6]) put(C, rbox(1, 0.4, 1, 0.05), iron, s * 4.25, y, z); } put(C, rbox(12.6, 1.3, 1.2, 0.1), dw, 0, 9.55, z); for (const x of [-5.6, -2.8, 0, 2.8, 5.6]) put(C, rbox(0.5, 1.4, 1.3, 0.05), iron, x, 9.55, z); put(C, box(13.4, 2.4, 0.7), WOOD(4, 1, 0x5a3a24), 0, 11.4, z); for (let k = -4; k <= 4; k++) put(C, box(0.12, 2.4, 0.74), iron, k * 1.5, 11.4, z); }
      for (const s of [-1, 1]) { const D = new THREE.Group(); D.position.set(s * 3.82, 0.3, 5.1); D.rotation.y = s * -1.42; put(D, rbox(3.7, 8.4, 0.3, 0.06), WOOD(1, 3, 0x6a4426), s * -1.85, 4.2, 0); for (const y of [1, 4.2, 7.4]) put(D, box(3.74, 0.36, 0.36), iron, s * -1.85, y, 0); const st = []; for (const y of [1, 4.2, 7.4]) for (let k = 0; k < 6; k++) for (const f of [-1, 1]) st.push([s * (-0.35 - k * 0.6), y, f * 0.2]); scatter(D, ball(0.1, 6), GOLDE, st); put(D, torus(0.3, 0.05, Math.PI * 2, 12), GOLDE, s * -3.2, 4.9, s * -0.2); C.add(D); }
      { const lg = cut(C, 'ifjuku-logo.webp', 5.2, 2.5, 0, 11.4, 5.78); lg.material.polygonOffset = true; lg.material.polygonOffsetFactor = -4; for (let k = 0; k < 5; k++) for (const s of [-1, 1]) glow(C, s * 3.4, 7.6, 4 - k * 2, 1.4, k % 2 ? 0x7fe3ff : 0xffb24a, 0.9); for (const s of [-1, 1]) { put(C, rbox(0.5, 0.7, 0.5, 0.1), iron, s * 5.2, 8.2, 6.1); put(C, box(0.36, 0.5, 0.36), Gl(0xffd98a), s * 5.2, 8.2, 6.1); glow(C, s * 5.2, 8.2, 6.4, 3, 0xffc870, 0.8); } }
      // ---- 1層め: 石垣の上にわたる櫓（白壁と黒い格子窓）。両はしは冷却機のテラス ----
      put(C, box(26.4, 0.4, 10.4), dw, 0, 12.65, 0); put(C, box(26, 4.2, 10), shoji(9), 0, 14.95, 0); for (const s of [-1, 1]) for (const d of [-1, 1]) put(C, rbox(0.5, 4.2, 0.5, 0.06), dw, s * 13, 14.95, d * 5); put(C, box(26.3, 0.5, 10.3), dw, 0, 16.9, 0); roof(10.8, 15.4, 3.2, 3.9, 7.2, 17.25); gable(3.6, 2.6, 3, 0, 17.9, 5.3, 0); gable(3.6, 2.6, 3, 0, 17.9, -5.3, Math.PI);
      for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) { const x = s * 16.6, z = -2.6 + k * 5.2; put(C, rbox(2.6, 1.3, 2.6, 0.1), iron, x, 13.1, z); const f = gear(C, x, 13.8, z, 0.85, 0x9fb0c8, s * 2.6, 6); f.rotation.x = Math.PI / 2; put(C, torus(1.15, 0.1, Math.PI * 2, 20), STEEL, x, 13.78, z, [Math.PI / 2, 0, 0]); } put(C, tube([[s * 16.6, 12.9, -2.6], [s * 16.6, 12.7, 0], [s * 16.6, 12.9, 2.6], [s * 15, 12.7, 4.4], [s * 13.3, 13, 4.6]], 0.16, 20, 6), COPPER);
        // テラスの松
        const px = s * 17.2, pz = 4.6; put(C, tube([[px, 12.4, pz], [px + s * 0.3, 13.6, pz + 0.2], [px - s * 0.2, 14.8, pz + 0.5], [px + s * 0.5, 15.8, pz + 0.3]], 0.2, 12, 6), M(0xffffff, { tex: ['bark', 1, 2], roughness: 1 })); [[0.5, 16, 0.3, 1.5], [-0.9, 15, 0.9, 1.1], [1.2, 14.6, -0.2, 0.9]].forEach(([dx, y, dz, r]) => put(C, ball(r, 10), M(0x7ab07a, { tex: ['leaves', 2, 1], roughness: 1 }), px + s * dx, y, pz + dz).scale.y = 0.42); }
      // ---- 2層め: サーバー棚が見える大きな窓の階 ----
      { const led = [[], [], []]; for (let c = 0; c < 28; c++) for (let r = 0; r < 7; r++) if ((c * 7 + r * 3) % 4) led[(c + r * 2) % 3].push([-8.2 + c * 0.607, 20.75 + r * 0.42, 0]); led.forEach((l, k) => { const ledG = box(0.3, 0.1, 0.06); for (const d of [-1, 1]) scatter(C, ledG, Gl([0x7df0a0, 0x7fe3ff, 0xffb24a][k]), l.map(([x, y]) => [x, y, d * 3.7])); }); }
      put(C, box(20.6, 5.6, 7.2), PLAST(4, 1), 0, 22.35, 0); for (const d of [-1, 1]) { put(C, box(17.6, 3.2, 0.12), srv(7), 0, 22.1, d * 3.62); for (let k = -8; k <= 8; k++) put(C, box(0.06, 3.2, 0.16), iron, k * 0.98 + 0.49, 22.1, d * 3.64); put(C, box(17.9, 0.16, 0.2), Gl(0x7fe3ff), 0, 23.9, d * 3.66); put(C, box(17.9, 0.2, 0.24), iron, 0, 20.4, d * 3.66); for (let k = -3; k <= 3; k++) put(C, box(0.22, 3.4, 0.24), iron, k * 2.93, 22.1, d * 3.66); } for (const s of [-1, 1]) { put(C, box(0.12, 3.2, 5), srv(2), s * 10.32, 22.1, 0); for (const d of [-1, 1]) put(C, rbox(0.5, 5, 0.5, 0.06), dw, s * 10.3, 22.05, d * 3.6); } put(C, box(20.9, 0.4, 7.5), dw, 0, 25.25, 0); roof(7.6, 12.4, 2.9, 2.5, 5.6, 25.5, 0.95); gable(2.8, 2.1, 2.4, 0, 26.1, 4.1, 0);
      // ---- 3層め: 白壁と格子窓・朱の廻り縁 ----
      put(C, box(14.4, 4.6, 5), shoji(5), 0, 30.4, 0); put(C, rbox(17, 0.24, 7.4, 0.06), WOOD(4, 2, 0x8a5a34), 0, 28.5, 0); { const ps = []; for (let k = 0; k <= 12; k++) for (const d of [-1, 1]) ps.push([-8.2 + k * 1.367, 29.1, d * 3.5]); for (let k = 1; k < 5; k++) for (const s of [-1, 1]) ps.push([s * 8.2, 29.1, -3.5 + k * 1.4]); scatter(C, cyl(0.08, 0.08, 1.1, 6), verm, ps); for (const y of [29.2, 29.65]) { for (const d of [-1, 1]) put(C, box(16.6, 0.12, 0.14), verm, 0, y, d * 3.5); for (const s of [-1, 1]) put(C, box(0.14, 0.12, 7.1), verm, s * 8.2, y, 0); } }
      for (const s of [-1, 1]) for (const d of [-1, 1]) put(C, rbox(0.44, 4.6, 0.44, 0.06), dw, s * 7.2, 30.4, d * 2.5); put(C, box(14.7, 0.4, 5.3), dw, 0, 32.75, 0);
      // ---- 大屋根: 軒の反り・棟・両はしの破風・金のしゃちほこ ----
      roof(5.4, 9.8, 4.2, 0.2, 4.5, 33, 1.2); put(C, rbox(11.6, 0.56, 0.7, 0.14), iron, 0, 37.35, 0); for (let k = -3; k <= 3; k++) put(C, cyl(0.24, 0.24, 0.9, 10), iron, k * 1.7, 37.37, 0, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { put(C, ext([[-2.2, 0], [2.2, 0], [0, 1.8]], 0.16), PLAST(1, 1), s * 5.5, 35.3, 0, [0, Math.PI / 2, 0]); put(C, starG(0.5, 0.1, 6, 0.6), GOLDE, s * 5.62, 35.9, 0, [0, Math.PI / 2, 0]);
        const F = new THREE.Group(); F.position.set(s * 5.3, 37.65, 0); F.scale.x = s; put(F, torus(0.9, 0.34, Math.PI * 0.62, 16), GOLDE, -0.9, 0, 0, [0, 0, -0.25]); put(F, ball(0.5, 12), GOLDE, 0.02, -0.12, 0).scale.set(1.1, 1, 0.8); put(F, cone(0.16, 0.5, 6), GOLDE, 0.3, 0.3, 0, [0, 0, -0.6]); for (const d of [-1, 1]) { put(F, ball(0.1, 6), INK, 0.3, 0, d * 0.34); put(F, ext([[0, 0], [0.7, 0.5], [0.5, -0.1]], 0.06), GOLDE, -1.05, 0.7, d * 0.22, [0, d * 0.5, 0.9]); put(F, ext([[0, 0], [0.5, 0.2], [0.4, -0.3]], 0.05), GOLDE, -0.2, -0.1, d * 0.42, [0, d * -0.5, -0.4]); } for (let k = 0; k < 3; k++) put(F, cone(0.14, 0.4, 5), GOLDE, -0.3 + k * -0.28, 0.42 + k * 0.2, 0, [0, 0, 0.4 + k * 0.3]); C.add(F); }
      // ---- データセンター: 頂上のアンテナと赤い灯・光の柱・まわる光の輪・両わきのサーバー棟と配管 ----
      rod(C, STEEL, [0, 37.5, 0], [0, 43.5, 0], 0.09, 0.04); put(C, lathe([[0.02, 0], [0.5, 0.1], [0.9, 0.4]], 14), M(0xe8ecf4, { roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide }), 0.3, 40, 0, [0.9, 0.4, 0]); anim(put(C, ball(0.3, 10), Gl(0xff4a4a), 0, 43.7, 0), { pulse: 1 }); glow(C, 0, 43.7, 0, 3, 0xff4a4a, 0.8); pillar(C, 0, 37, 0, 0.8, 50, 0x7fe3ff, 0.35, 2.4);
      [[15.5, 22, 0x7fe3ff, 0.5], [11.5, 30, 0xffb24a, -0.7], [7, 39.5, 0x7fe3ff, 0.9]].forEach(([r, y, c, d]) => anim(put(C, torus(r, 0.1, Math.PI * 2, 72), Gl(c), 0, y, 0, [Math.PI / 2 + 0.1, 0, 0]), { spinZ: d }));
      for (const s of [-1, 1]) { const x = s * 26; put(C, rbox(8, 8.4, 11, 0.2), M(0x1a1e36, { roughness: 0.35, metalness: 0.6 }), x, 4.2, 0); put(C, box(6.8, 6.4, 0.12), srv(3), x, 4.4, 5.56); put(C, rbox(8.4, 0.4, 11.4, 0.1), STEEL, x, 8.6, 0); for (const y of [1, 7.9]) put(C, box(8.06, 0.14, 11.06), Gl(s < 0 ? 0xffb24a : 0x7fe3ff), x, y, 0); for (let k = 0; k < 2; k++) { const f = gear(C, x, 9, -2.6 + k * 5.2, 1.3, 0x9fb0c8, s * 2.2, 6); f.rotation.x = Math.PI / 2; put(C, cyl(1.7, 1.8, 0.5, 20), iron, x, 8.9, -2.6 + k * 5.2); } put(C, tube([[x - s * 4, 6.5, 2], [x - s * 5.5, 6.8, 2], [s * 20.6, 7.5, 2], [s * 20.3, 9.6, 2], [s * 19.4, 12.3, 2]], 0.24, 20, 6), COPPER); put(C, tube([[x - s * 4, 3, -2], [x - s * 5.2, 3, -2], [s * 20.9, 3.2, -2]], 0.2, 12, 6), STEEL); }
      // ---- 堀と橋の欄干（朱の手すり・ぎぼし）・のぼり旗・石灯籠・城壁 ----
      const F = CZ + 7.4 * SC; { const wm = M(0x4a86b8, { roughness: 0.08, metalness: 0.55, emissive: 0x0a2a4a, emissiveIntensity: 0.6 }); for (const s of [-1, 1]) { put(g, box(30, 0.06, 7), wm, s * 18.8, 0.05, F + 5.5); for (const d of [-1, 1]) put(g, rbox(30, 0.6, 0.7, 0.1), GRAN(8, 1), s * 18.8, 0.3, F + 5.5 + d * 3.7); put(g, rbox(0.7, 0.6, 8, 0.1), GRAN(2, 1), s * 3.9, 0.3, F + 5.5);
          const top = [], low = []; for (let k = 0; k <= 6; k++) { const t = k / 6, z = F + 10 - t * 9, y = 1.6 + Math.sin(t * Math.PI) * 0.7; top.push([s * 3.9, y, z]); low.push([s * 3.9, y - 0.6, z]); put(g, cyl(0.16, 0.18, y + 0.2, 8), VERM(1, 1), s * 3.9, (y + 0.2) / 2, z); put(g, lathe([[0.01, 0.62], [0.12, 0.5], [0.22, 0.3], [0.14, 0.12], [0.2, 0]], 10), k % 3 ? iron : GOLDE, s * 3.9, y + 0.2, z); } put(g, tube(top, 0.11, 24, 6), VERM(6, 1)); put(g, tube(low, 0.07, 24, 6), VERM(6, 1));
          for (let k = 0; k < 3; k++) { const z = F + (mobile ? 14 : 6) + k * (mobile ? 5.4 : 4.2), P = new THREE.Group(); P.position.set(s * 7.2, 0, z); g.add(P); put(P, cyl(0.1, 0.13, 10, 8), WOOD(1, 4, 0x8a6a44), 0, 5, 0); put(P, cyl(0.4, 0.5, 0.5, 8), ROCK(), 0, 0.25, 0); rod(P, WOOD(1, 1, 0x8a6a44), [0, 9.7, 0], [s * 1.9, 9.7, 0], 0.05); const fl = new THREE.Group(); fl.position.set(0, 6.2, 0); const cl = (k + (s > 0 ? 1 : 0)) % 2 ? 0xff8a2f : 0x2f6fb8; put(fl, new THREE.PlaneGeometry(1.5, 6.8, 2, 6), M(cl, { tex: ['cloth', 1, 3], roughness: 0.9, side: THREE.DoubleSide }), s * 0.95, 0, 0); put(fl, new THREE.PlaneGeometry(1.7, 0.9), M(0xffffff, { tex: ['cloth', 1, 1], roughness: 0.9, side: THREE.DoubleSide }), s * 0.95, 2.2, 0.02); put(fl, new THREE.PlaneGeometry(1.7, 0.9), M(0xffffff, { tex: ['cloth', 1, 1], roughness: 0.9, side: THREE.DoubleSide }), s * 0.95, 2.2, -0.02); P.add(fl); anim(fl, { wave: 1 }); }
          prop(g, 'LanternPost.glb', s * 6.2, 0, F + 10.8, 0, 4.4); glow(g, s * 6.2, 3.1, F + 10.8, 2.4, 0xffc870, 0.9);
          put(g, box(9, 3.2, 0.9), PLAST(4, 1), s * 34.4, 1.9, CZ + 4); put(g, box(9.4, 0.5, 1.5), TILE(6, 1), s * 34.4, 3.7, CZ + 4); put(g, box(9.2, 0.6, 1.1), ishi, s * 34.4, 0.3, CZ + 4); } }
      // 城下のビルと街灯
      for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, h = 7 + rnd() * 12, w = 4.4 + rnd() * 3, x = s * (24 + rnd() * 14), z = F + 30 - i * 3.4;
        put(g, box(w, h, w), M([0xffffff, 0xd8d0ff, 0xc8e0ff][i % 3], { tex: ['windows', 1, Math.max(1, Math.round(h / w))], lit: 0.9, roughness: 0.4, metalness: 0.3 }), x, h / 2, z); put(g, rbox(w + 0.3, 0.4, w + 0.3, 0.08), M(0x2a3050, { roughness: 0.5 }), x, h + 0.2, z); }
    },
    heart(g) { // このサイト: コードの画面のノートPCと、その上にともるハート
      const s = new THREE.Shape(); s.moveTo(0, -3); s.bezierCurveTo(-6, 1, -3.6, 5.4, 0, 2.4); s.bezierCurveTo(3.6, 5.4, 6, 1, 0, -3);
      const h = new THREE.Group(); h.position.set(0, 14.5, -12); const geo = new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 8, curveSegments: 24 }); geo.translate(0, -0.6, -0.6);
      put(h, geo, new THREE.MeshPhysicalMaterial({ color: 0xff5a8a, emissive: 0x8a1a3a, emissiveIntensity: 0.7, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.1 })).scale.setScalar(1.05); put(h, ball(6.4, 16), Gl(0xff8ab0, { transparent: true, opacity: 0.1, depthWrite: false })); g.add(h); anim(h, { pulse: 1, sway: 0.4 });
      [[8, 0xffe27a, 0.4], [10.6, 0x7fe3ff, -0.3], [13, 0xffffff, 0.2]].forEach(([r, c, d], i) => { const t = put(g, torus(r, 0.12, Math.PI * 2, 80), Gl(c), 0, 14.5, -12, [1.2 + i * 0.3, i * 0.6, 0]); anim(t, { spinY: d, spin: d * 0.3 }); });
      const lp = new THREE.Group(); lp.position.set(0, 0, -12); put(lp, rbox(16, 1.6, 9, 0.2), WOOD(4, 2), 0, 0.8, 0); put(lp, rbox(11, 0.4, 7, 0.2), M(0xd8dce8, { roughness: 0.25, metalness: 0.8 }), 0, 1.8, 0.6); put(lp, rbox(9.6, 0.06, 3.4, 0.03), M(0x10142a, { roughness: 0.5 }), 0, 2.02, -0.2); put(lp, rbox(3.4, 0.05, 2, 0.03), M(0xb8bccc, { roughness: 0.3, metalness: 0.8 }), 0, 2.02, 2.7);
      const lid = new THREE.Group(); lid.position.set(0, 2, -2.9); lid.rotation.x = -0.28; put(lid, rbox(11, 7.2, 0.3, 0.2), M(0xd8dce8, { roughness: 0.25, metalness: 0.8 }), 0, 3.6, 0); pic(lid, 'codex-screen.webp', 10.2, 6.4, 0, 3.6, 0.17); lp.add(lid); g.add(lp);
      for (let i = 0; i < 10; i++) anim(putSign(g, ['</>', '{ }', '=>', '( )', '#'][i % 5], (rnd() - 0.5) * 36, 4 + rnd() * 16, -4 - rnd() * 26, { h: 1.6 + rnd() * 1.4, color: '#ffd6e4', glow: '#ff5a8a', font: '700 190px ui-monospace, Menlo, monospace' }), { bob: 1.2 });
    },
    post(g) { buildContact(g, kit); },   // お問い合わせ: 相談窓口の小さな事務所・丸ポスト・大きなスマホ（scenes/contact.js）
    door(g) { // 終幕: 道の先に立つ大きな両開きの扉。スクロールで扉が奥へひらき、中から光があふれる（キャラクターたちは歩いて中へ入っていく）
      const DZ = -15, y0 = 0.6, stone = GRAN(3, 2, 0xd8d2c4), wdF = WOOD(1, 4, 0x7a4a26), wdL = WOOD(1, 3, 0xa86a34), wdP = WOOD(1, 1, 0xc08040), iron = M(0x2a2622, { roughness: 0.45, metalness: 0.8 });
      // ---- 石段と敷石・じゅうたん ----
      put(g, rbox(30, 0.3, 14, 0.08), GRAN(8, 4, 0xc8c2b4), 0, 0.15, DZ + 1); put(g, rbox(24, 0.3, 10, 0.08), GRAN(6, 3, 0xd8d2c4), 0, 0.45, DZ + 0.4); put(g, rbox(7.4, 0.06, 26, 0.02), M(0xc8281f, { tex: ['cloth', 2, 8], roughness: 0.9 }), 0, 0.17, DZ + 19); for (const s of [-1, 1]) put(g, box(0.3, 0.07, 26), GOLDE, s * 3.5, 0.18, DZ + 19); put(g, rbox(7.4, 0.06, 6, 0.02), M(0xc8281f, { tex: ['cloth', 2, 2], roughness: 0.9 }), 0, 0.63, DZ + 2.6);
      // ---- 門がまえ: 石の柱（台座・溝・柱頭）・まぐさ・半円の明かり窓・かなめ石 ----
      for (const s of [-1, 1]) { const x = s * 7.6; put(g, rbox(3.2, 1.2, 3.2, 0.1), stone, x, y0 + 0.6, DZ); put(g, rbox(2.8, 0.4, 2.8, 0.1), stone, x, y0 + 1.4, DZ); put(g, cyl(1.05, 1.15, 14.4, 20), PLAST(3, 4), x, y0 + 8.8, DZ); scatter(g, box(0.1, 13.6, 0.1), M(0xb8b0a0, { roughness: 0.9 }), Array.from({ length: 12 }, (_, k) => [x + Math.cos(k * Math.PI / 6) * 1.1, y0 + 8.8, DZ + Math.sin(k * Math.PI / 6) * 1.1]));
        put(g, torus(1.12, 0.16, Math.PI * 2, 20), GOLDE, x, y0 + 1.75, DZ, [Math.PI / 2, 0, 0]); put(g, torus(1.08, 0.16, Math.PI * 2, 20), GOLDE, x, y0 + 15.9, DZ, [Math.PI / 2, 0, 0]); put(g, rbox(2.9, 0.7, 2.9, 0.12), stone, x, y0 + 16.5, DZ); put(g, rbox(3.3, 0.4, 3.3, 0.1), stone, x, y0 + 17.05, DZ);
        // 柱の灯り
        put(g, rbox(0.7, 0.2, 0.9, 0.05), iron, s * 6.2, y0 + 8.6, DZ + 1.3); put(g, rbox(0.66, 0.12, 0.66, 0.04), iron, s * 6.2, y0 + 7.5, DZ + 1.6); put(g, box(0.5, 0.9, 0.5), Gl(0xffd98a), s * 6.2, y0 + 8, DZ + 1.6); glow(g, s * 6.2, y0 + 8, DZ + 2, 4, 0xffc870, 0.8); }
      put(g, rbox(19.4, 1.5, 3, 0.12), stone, 0, y0 + 18, DZ); put(g, rbox(20.4, 0.5, 3.4, 0.1), stone, 0, y0 + 19, DZ);
      { const A = new THREE.Group(); A.position.set(0, y0 + 19.25, DZ); g.add(A); put(A, torus(6, 0.7, Math.PI, 40), stone, 0, 0, 0); put(A, torus(5.2, 0.22, Math.PI, 40), GOLDE, 0, 0, 0.5); for (let k = 1; k < 6; k++) { const a = k * Math.PI / 6; rod(A, GOLDE, [0, 0, 0.2], [Math.cos(a) * 5.3, Math.sin(a) * 5.3, 0.2], 0.1); } put(A, new THREE.CircleGeometry(5.3, 40, 0, Math.PI), Gl(0xfff6d8, { fog: false }), 0, 0, 0); put(A, new THREE.CircleGeometry(1.5, 24, 0, Math.PI), GOLDE, 0, 0, 0.3); put(A, rbox(1.6, 2, 1.2, 0.15), stone, 0, 6.3, 0.2); put(A, starG(0.6, 0.2), GOLDE, 0, 6.3, 0.9); glow(A, 0, 2.5, 0.6, 12, 0xffe9b0, 0.45); }
      // 木のわく
      for (const s of [-1, 1]) put(g, rbox(0.9, 16.6, 1.2, 0.08), wdF, s * 6.05, y0 + 8.3, DZ); put(g, rbox(13, 0.9, 1.2, 0.08), wdF, 0, y0 + 17, DZ);
      // ---- 扉（左右）: 縦板・かまち・3段の鏡板・鉄の帯ちょうつがいと鋲・輪の取っ手・すそ金 ----
      const leaves = [];
      for (const s of [-1, 1]) { const D = new THREE.Group(); D.position.set(s * 5.6, y0, DZ); g.add(D); anim(D, {}); leaves.push([D, s]); const cx = -s * 2.8, W = 5.56, H = 16.4;
        put(D, rbox(W, H, 0.44, 0.06), wdL, cx, H / 2, 0); for (const f of [-1, 1]) { for (const x of [-1, 1]) put(D, rbox(0.62, H, 0.14, 0.04), wdF, cx + x * (W / 2 - 0.31), H / 2, f * 0.26); for (const y of [0.4, 5.5, 10.6, H - 0.4]) put(D, rbox(W - 1.2, 0.8, 0.14, 0.04), wdF, cx, y, f * 0.26);
          [[2.95, 3.9], [8.05, 3.9], [13.3, 4.4]].forEach(([y, h]) => { put(D, rbox(W - 2, h - 0.5, 0.12, 0.12), wdP, cx, y, f * 0.24); put(D, rbox(W - 3, h - 1.5, 0.1, 0.1), wdL, cx, y, f * 0.3); });
          for (const y of [1.6, 8.2, 14.8]) { put(D, rbox(3.6, 0.42, 0.08, 0.03), iron, -s * 1.8, y, f * 0.34); put(D, cone(0.3, 0.7, 4), iron, -s * 3.75, y, f * 0.34, [0, 0, s * Math.PI / 2]); scatter(D, ball(0.09, 6), GOLDE, Array.from({ length: 6 }, (_, k) => [-s * (0.3 + k * 0.6), y, f * 0.39])); }
          put(D, rbox(W - 0.1, 0.9, 0.06, 0.02), M(0xb8862a, { tex: ['gold', 2, 1], roughness: 0.35, metalness: 0.8 }), cx, 0.5, f * 0.34); }
        put(D, cyl(0.42, 0.42, 0.12, 20), GOLDE, -s * 4.9, 7.9, 0.36, [Math.PI / 2, 0, 0]); put(D, ball(0.2, 10), GOLDE, -s * 4.9, 8.1, 0.46); put(D, torus(0.5, 0.09, Math.PI * 2, 20), GOLDE, -s * 4.9, 7.5, 0.5, [0.15, 0, 0]);
        for (const y of [1.6, 8.2, 14.8]) put(D, cyl(0.2, 0.2, 1.1, 10), iron, 0, y, 0); }
      // ---- 扉の向こうの光・ひろがる光のすじ・足もとへもれる光 ----
      const lightM = new THREE.MeshBasicMaterial({ color: 0xfffbe6, fog: false, toneMapped: false }), rayM = new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, fog: false, blending: THREE.AdditiveBlending }), spillM = new THREE.MeshBasicMaterial({ color: 0xfff3c0, map: beamT, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
      put(g, new THREE.PlaneGeometry(11.4, 16.6), lightM, 0, y0 + 8.3, DZ - 0.9);
      const rays = new THREE.Group(); rays.position.set(0, y0 + 8.5, DZ - 0.6); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4 + (i % 3) * 0.9, 80), rayM); m.rotation.z = i * Math.PI / 10; m.position.z = -i * 0.02; rays.add(m); } g.add(rays); anim(rays, { spinZ: 0.1 });
      const spill = new THREE.Mesh(new THREE.PlaneGeometry(11, 30), spillM); spill.rotation.x = -Math.PI / 2; spill.rotation.z = Math.PI; spill.position.set(0, 0.7, DZ + 15); g.add(spill); anim(spill, {});
      const halo = glow(g, 0, y0 + 8.3, DZ + 0.4, 8, 0xfff6d8, 0.9); halo.material = halo.material.clone(); halo.material.fog = false; anim(halo, {});
      doorCtl = (p, now) => { const o = clamp(p / 0.42), e = o * o * (3 - 2 * o), w = clamp((p - 0.3) / 0.7); for (const [D, s] of leaves) D.rotation.y = -s * e * 1.9; rayM.opacity = 0.03 + e * 0.1 + w * 0.12; spillM.opacity = e * 0.5; halo.scale.setScalar(8 + e * 16 + w * w * 120); halo.material.opacity = 0.5 + e * 0.45; rays.scale.setScalar(0.5 + e * 0.5 + w * 0.6); };
      doorCtl(0, 0);
      // ---- まわり: 低い石垣と生け垣・鉢植え・のぼる小さな光 ----
      for (const s of [-1, 1]) { put(g, rbox(13, 2.4, 1.6, 0.1), GRAN(5, 1, 0xc8c2b4), s * 15.8, 1.5, DZ); put(g, rbox(13.4, 0.4, 2, 0.08), stone, s * 15.8, 2.9, DZ); put(g, rbox(12.6, 1.5, 1.3, 0.5), M(0xffffff, { tex: ['leaves', 6, 1], roughness: 1 }), s * 15.8, 3.8, DZ); put(g, rbox(2, 4.6, 2, 0.1), stone, s * 22.8, 2.3, DZ); put(g, ball(0.8, 12), Gl(0xfff3b0), s * 22.8, 5.5, DZ); glow(g, s * 22.8, 5.5, DZ, 5, 0xffe9a0, 0.7);
        for (let k = 0; k < 3; k++) { flowers(g, s * (5 + k * 0.3), 0, DZ + 9 + k * 6.5, 1.5, [0xff7aa8, 0xffd24a, 0xffffff][k]); const z = DZ + 12 + k * 6.5; put(g, cyl(0.12, 0.16, 3.4, 8), iron, s * 5.6, 1.7, z); put(g, rbox(0.7, 0.12, 0.7, 0.04), iron, s * 5.6, 3.36, z); put(g, cone(0.5, 0.4, 4), iron, s * 5.6, 4.26, z, [0, Math.PI / 4, 0]); put(g, box(0.5, 0.7, 0.5), Gl(0xffd98a), s * 5.6, 3.74, z); glow(g, s * 5.6, 3.7, z, 3, 0xffc870, 0.8); }
        tree(g, s * 20, DZ - 8, 1.6); tree(g, s * 27, DZ + 4, 1.3); }
      for (let i = 0; i < 22; i++) { const x = (rnd() - 0.5) * 26, z = DZ + 2 + rnd() * 24; anim(glow(g, 0, 0, 0, 0.8 + rnd() * 0.8, 0xfff3b0, 0.9), { go: 0.05 + rnd() * 0.05, a: [x, 0.5, z], b: [x * 0.6, 18, z - 3], fade: 1.3, ph: rnd() * 20 }); }
    },
  };
  Object.assign(kit, { THREE, mobile, reduce, clamp, T, I, M, Gl, Ad, Sm, put, box, rbox, cyl, cone, ball, torus, anim, rnd, pic, cut, framed, monitor, flag, coin, sign, putSign, WOOD, ROCK, TILE, GRAN, VERM, PLAST, INK, WHITE, GLASS, COPPER, DARK, STEEL, GOLDE, tree, boulder, island, lantern, gear, scatter, mii, V3, UP, lathe, tube, ext, starG, heartG, rod, beam, frust, cv, glow, pillar, arrow, prop, phoneObj, dais, flowers, pawn, stripe, flowLine, build, live, onPath, GAP, STAGES });
  const groups = STAGES.map((s, i) => { const g = new THREE.Group(); const h = onPath(i * GAP + (mobile ? 12 : 20), 0, g.position); g.rotation.y = -h; g.userData.s = i * GAP + (mobile ? 12 : 20); if (mobile) g.scale.setScalar(0.78); g.userData.i = i; build[s.kind](g); scene.add(g); return g; });
  // ---- 道ばたの景色（場面と場面の間もさびしくしない）: 杉・岩・基板の柱・街灯。数が多いのでまとめて描く ----
  { const dm = new THREE.Object3D(), q = { x: 0, z: 0 };
    const inst = (geo, mat, list, shadow = true) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((t, i) => { dm.position.set(t[0], t[1], t[2]); dm.rotation.set(0, t[4] || 0, 0); dm.scale.set(t[3], t[5] || t[3], t[3]); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); }); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m); return m; };
    const trees = [], rocks = [], pillars = [], lamps = [];
    const nT = mobile ? 170 : 280;
    for (let i = 0; i < nT; i++) { const s = 130 + rnd() * (LEN - 90), u = ((s % GAP) + GAP) % GAP, between = u > 46 && u < 68; const d = (between ? 15 + rnd() * 34 : 24 + rnd() * 34) * (rnd() < 0.5 ? -1 : 1); onPath(s, d, q); trees.push([q.x, 0, q.z, 0.9 + rnd() * 1.3, rnd() * 6]); }
    for (let i = 0; i < (mobile ? 50 : 90); i++) { const s = 60 + rnd() * LEN, u = ((s % GAP) + GAP) % GAP, d = ((u > 44 && u < 68) ? 5.5 + rnd() * 30 : 22 + rnd() * 30) * (rnd() < 0.5 ? -1 : 1); onPath(s, d, q); const r = 0.5 + rnd() * 1.6; rocks.push([q.x, r * 0.3, q.z, r, rnd() * 6, r * (0.6 + rnd() * 0.5)]); }
    for (let i = 0; i < 46; i++) { const s = -30 + rnd() * 170, u = ((s % GAP) + GAP) % GAP, d = (16 + rnd() * 30) * (rnd() < 0.5 ? -1 : 1); onPath(s, d, q); const h = 3 + rnd() * 12; pillars.push([q.x, h / 2, q.z, 1, rnd() * 3, h]); }
    for (let s = -40, k = 0; s < LEN + 120; s += 12, k++) { onPath(s, k % 2 ? 4.3 : -4.3, q); lamps.push([q.x, 0, q.z, 1, 0]); }
    const bark = M(0xffffff, { tex: ['bark', 2, 2], roughness: 1 }), leaf = M(0xffffff, { tex: ['leaves', 3, 2], roughness: 1 });
    const tg = (geo, y) => { geo.translate(0, y, 0); return geo; };
    // 道ばたの杉: 根もとの張り・まっすぐな幹・折れ残った枝・すそが波うって垂れる枝の段を 8 段（1 段ごとに向きと大きさを変える）・てっぺんの芽。1 本ぶんを 1 つの形にまとめて、数だけ並べる
    { const K = 0.74, pre = (geo, x, y, z, ry = 0, rz = 0, sc = 1) => { const c = geo.index ? geo.toNonIndexed() : geo.clone(); for (const k of Object.keys(c.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') c.deleteAttribute(k); if (rz) c.rotateZ(rz); if (ry) c.rotateY(ry); if (sc !== 1) c.scale(sc, sc, sc); c.translate(x, y, z); return c; };
      const bk = [pre(cyl(0.2, 0.5, 4.6, 10), 0, 2.3, 0), pre(lathe([[0.01, 0], [1.05, 0], [0.78, 0.25], [0.56, 0.7], [0.48, 1.3]], 10), 0, 0, 0)];
      for (let j = 0; j < 5; j++) { const a = j * 2.4 + 0.6, y = 1.5 + j * 0.42; bk.push(pre(cyl(0.03, 0.07, 0.9, 5), Math.cos(a) * 0.62, y, -Math.sin(a) * 0.62, a, -Math.PI / 2 + 0.35)); }
      const lf = []; for (let k = 0; k < 8; k++) { const kk = Math.min(6, k), sc = k < 7 ? 1 + (k % 2 ? -0.08 : 0.06) : 0.62; lf.push(pre(fir(kk), Math.sin(k * 2.1) * 0.09, 3.3 + k * 1.2, Math.cos(k * 1.7) * 0.09, k * 0.83, Math.sin(k * 1.3) * 0.045, sc)); if (k < 6) lf.push(pre(fir(Math.min(6, k + 2)), 0, 3.9 + k * 1.2, 0, k * 0.83 + 0.45, 0, 0.9)); }
      lf.push(pre(cone(0.42, 2, 8), 0, 13.1, 0));
      const leaf2 = M(0xffffff, { tex: ['leaves', 3, 2], roughness: 1, side: THREE.DoubleSide }), gb = mergeGeometries(bk, false), gl = mergeGeometries(lf, false); gb.scale(K, K, K); gl.scale(K, K, K); gl.computeVertexNormals(); inst(gb, bark, trees); inst(gl, leaf2, trees); }
    inst(boulder(1), ROCK(2, 2), rocks);
    // 場面と場面の間をにぎやかに: しげみ・花・柵・ベンチ・背の高い街灯（背が低いか、道から離してあるのでカメラに当たらない）
    { const bush = [], flw = [[], [], []], post = [], rail = [], bench = [], tall = [];
      for (let i = 0; i < STAGES.length - 1; i++) { const s0 = i * GAP, sd = i % 2 ? 1 : -1;
        for (let k = 0; k < (mobile ? 14 : 24); k++) { const s = s0 + 36 + rnd() * 34, d = (5.8 + rnd() * 9) * (rnd() < 0.5 ? -1 : 1); onPath(s, d, q); const r = 0.5 + rnd() * 0.7; bush.push([q.x, r * 0.45, q.z, r, rnd() * 6, r * 0.75]);
          if (k % 2) for (let j = 0; j < 4; j++) { onPath(s + rnd() * 3 - 1.5, d + (d > 0 ? 1 : -1) * rnd() * 2.4, q); flw[(i + j) % 3].push([q.x, 0.3, q.z, 0.8 + rnd() * 0.6, 0]); } }
        for (let u = 40; u <= 64; u += 3) { const h = onPath(s0 + u, sd * 5.7, q); post.push([q.x, 0, q.z, 1, -h]); if (u < 64) { const h2 = onPath(s0 + u + 1.5, sd * 5.7, q); rail.push([q.x, 0, q.z, 1, -h2]); } }
        { const h = onPath(s0 + 50, -sd * 7.6, q); bench.push([q.x, 0, q.z, 1, -h + sd * Math.PI / 2]); onPath(s0 + 44, -sd * 13.5, q); tall.push([q.x, 0, q.z, 1, 0]); onPath(s0 + 60, sd * 13.5, q); tall.push([q.x, 0, q.z, 1, 0]); } }
      const mg = (list) => mergeGeometries(list.map(([geo, x, y, z]) => { const c = geo.index ? geo.toNonIndexed() : geo.clone(); c.translate(x, y, z); return c; }), false);
      const wd = M(0xffffff, { tex: ['wood', 1, 1], roughness: 0.8 }), dk = M(0x30364f, { roughness: 0.4, metalness: 0.7 });
      inst(new THREE.SphereGeometry(1, 14, 10), M(0xffffff, { tex: ['leaves', 2, 1], roughness: 1 }), bush);
      flw.forEach((l, k) => inst(new THREE.SphereGeometry(0.2, 6, 5), M([0xff7aa8, 0xffd24a, 0xffffff][k], { roughness: 0.6 }), l, false));
      inst(mg([[box(0.22, 1.2, 0.22), 0, 0.6, 0], [box(0.3, 0.1, 0.3), 0, 1.24, 0]]), wd, post); inst(mg([[box(0.1, 0.14, 3.05), 0, 0.5, 0], [box(0.1, 0.14, 3.05), 0, 0.95, 0]]), wd, rail);
      inst(mg([[box(2.6, 0.14, 0.8), 0, 0.72, 0], [box(2.6, 0.7, 0.12), 0, 1.25, -0.4], [box(0.14, 0.7, 0.7), -1.1, 0.35, 0], [box(0.14, 0.7, 0.7), 1.1, 0.35, 0], [box(0.14, 1.5, 0.14), -1.1, 0.85, -0.42], [box(0.14, 1.5, 0.14), 1.1, 0.85, -0.42]]), wd, bench);
      inst(mg([[cyl(0.12, 0.18, 6.4, 8), 0, 3.2, 0], [cyl(0.5, 0.6, 0.5, 8), 0, 0.25, 0], [box(1.9, 0.12, 0.12), 0, 6.3, 0], [cone(0.5, 0.4, 8), -0.9, 6.1, 0], [cone(0.5, 0.4, 8), 0.9, 6.1, 0]]), dk, tall);
      inst(mg([[new THREE.SphereGeometry(0.32, 10, 8), -0.9, 5.75, 0], [new THREE.SphereGeometry(0.32, 10, 8), 0.9, 5.75, 0]]), Gl(0xffe9b0), tall, false); }
    inst(box(1.3, 1, 1.3), M(0xffffff, { tex: ['circuit', 1, 3], lit: 0.7, roughness: 0.4 }), pillars, false);
    inst(tg(cyl(0.07, 0.1, 2.6, 8), 1.3), M(0x30364f, { roughness: 0.4, metalness: 0.7 }), lamps); inst(tg(cyl(0.22, 0.3, 0.3, 8), 0.15), ROCK(), lamps); inst(tg(new THREE.SphereGeometry(0.24, 12, 8), 2.75), Gl(0xffe9b0), lamps, false); }
  const gates = [], gateGeo = [new THREE.TorusGeometry(7.5, 0.2, 10, 72, Math.PI), new THREE.TorusGeometry(7.5, 0.62, 10, 72, Math.PI)];
  const gateTex = ['#7fe3ff', '#ff9a4a'].map((c) => { const t = cv(256, 8, (x) => { x.fillStyle = c; x.fillRect(0, 0, 256, 8); for (const [p, w] of [[40, 46], [150, 26], [215, 14]]) { const g = x.createLinearGradient(p - w, 0, p + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(p - w, 0, w * 2, 8); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1); return t; });
  function updGates(now) { if (reduce) return; const s = now / 1000; gateTex[0].offset.x = -s * 0.45; gateTex[1].offset.x = s * 0.45;
    for (const g of gates) { const b = 0.5 + 0.5 * Math.sin(s * 2.6 - g.ph), k = 1 + b * 0.035; g.a.scale.set(k, k, 1); g.halo.material.opacity = 0.22 + b * 0.5;
      g.sp.forEach((m, q) => { const u = ((s * 0.16 * g.dir + q / g.sp.length + g.ph * 0.1) % 1 + 1) % 1, an = u * Math.PI, z = 1.1 + Math.sin(s * 9 + q * 2 + g.ph) * 0.4; m.position.set(Math.cos(an) * 7.5, Math.sin(an) * 7.5, 0); m.scale.setScalar(z * (0.6 + Math.sin(an) * 0.7)); m.material.opacity = Math.min(1, Math.sin(an) * 3); }); } }
  // 曲がり角の光の門（くぐる走りの回だけ置く。最初の区間は古民家の建て替えを見せるので置かない）
  for (let i = 1; i < STAGES.length - 1; i++) if ((STAGES[i].cam === 1 || STAGES[i].cam === 3) && STAGES[i + 1].kind !== 'mountains') for (let j = 0; j < 4; j++) {
    // 光の門: 芯の管に光の帯が流れ、まわりにぼんやり光るかさ、弧の上を光の粒が走る。4 本が順番に脈を打つ
    const ci = j % 2, col = ci ? 0xff9a4a : 0x7fe3ff, a = new THREE.Group(); a.rotation.y = -onPath(i * GAP + 36 + j * 7, 0, a.position); scene.add(a);
    const core = new THREE.Mesh(gateGeo[0], new THREE.MeshBasicMaterial({ map: gateTex[ci], toneMapped: false, fog: true })); a.add(core);
    const halo = new THREE.Mesh(gateGeo[1], new THREE.MeshBasicMaterial({ map: gateTex[ci], color: col, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false })); a.add(halo);
    const sp = []; for (let q = 0; q < (mobile ? 3 : 5); q++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: q % 2 ? 0xffffff : col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); a.add(m); sp.push(m); }
    gates.push({ a, halo, sp, ph: i * 1.7 + j * 0.9, dir: ci ? -1 : 1 }); }
  live.forEach((l) => { let p = l.o; while (p && p.userData.i === undefined) p = p.parent; l.g = p; });
  // 動かない部品は、場面ごと（動くかたまりはその中で）材質ごとに1つへまとめる。細かく作りこんでも描く回数が増えない
  { const moving = new Set(live.map((l) => l.o)); guests.forEach((q) => moving.add(q.holder)); const mx = new THREE.Matrix4(), inv = new THREE.Matrix4(), v = new THREE.Vector3();
    // 小さな光の粒（動かないもの）は、場面ごとに点の集まり1つにして描く
    const glowPM = new THREE.ShaderMaterial({ uniforms: { map: { value: glowT }, k: glowK }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float size; attribute vec4 col; varying vec4 vc; uniform float k; void main(){ vc = col; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = size * k / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec4 vc; void main(){ gl_FragColor = vec4(vc.rgb, vc.a * texture2D(map, gl_PointCoord).a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const fuse = (root) => { root.updateWorldMatrix(true, true); inv.copy(root.matrixWorld).invert(); const by = new Map(), sps = [];
      const walk = (o) => { for (const c of o.children) { if (moving.has(c)) continue; if (c.isSprite) { if (c.scale.x <= 9 && c.material.map === glowT) sps.push(c); continue; } if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh) { const m = c.material, a = c.geometry.attributes; if (!Array.isArray(m) && !m.transparent && a.uv && a.normal && !c.children.length) { (by.get(m) || by.set(m, []).get(m)).push(c); continue; } } walk(c); } }; walk(root);
      if (sps.length > 1) { const pos = [], col = [], siz = []; for (const sp of sps) { v.setFromMatrixPosition(mx.multiplyMatrices(inv, sp.matrixWorld)); pos.push(v.x, v.y, v.z); const c = sp.material.color; col.push(c.r, c.g, c.b, sp.material.opacity); siz.push(sp.getWorldScale(v).x); sp.parent.remove(sp); }
        const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('col', new THREE.Float32BufferAttribute(col, 4)); pg.setAttribute('size', new THREE.Float32BufferAttribute(siz, 1)); const P = new THREE.Points(pg, glowPM); P.frustumCulled = false; root.add(P); }
      by.forEach((list, m) => { if (list.length < 2) return; const geos = list.map((o) => { const q = o.geometry.clone(); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') q.deleteAttribute(k); q.morphAttributes = {}; if (!q.index) q.setIndex(Array.from({ length: q.attributes.position.count }, (_, i) => i)); mx.multiplyMatrices(inv, o.matrixWorld); q.applyMatrix4(mx); if (mx.determinant() < 0) { const ix = q.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } } return q; });
        let mg = null; try { mg = mergeGeometries(geos, false); } catch (e) { mg = null; } if (!mg) return; const mesh = new THREE.Mesh(mg, m); mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow; root.add(mesh); list.forEach((o) => o.parent.remove(o)); geos.forEach((q) => q.dispose()); }); };
    groups.forEach(fuse); live.forEach((l) => { if (l.o.isGroup && l.o.children.length > 3) fuse(l.o); }); fuseRoots.forEach(fuse); }

  // ---- キャラクター: 骨を少しだけ動かす（手を振る・うなずく・跳ねる）----
  // ---- 最初の場面: 宙に浮く舞台に 5 人が並び、まわりに実写の写真が浮かぶ（写真は光の影響を受けない面なので暗くならない）----
  const HERO = mobile ? { s: 9, d: 0, y: 2.5, sc: 1.42, gap: 1.75 } : { s: 13, d: 7.4, y: 1.7, sc: 1.5, gap: 2.3 };
  { const hg = new THREE.Group(), h0 = onPath(HERO.s, HERO.d, hg.position); hg.rotation.y = -h0; hg.position.y = HERO.y; scene.add(hg); hg.userData.s = HERO.s; 
    const W = HERO.gap * 5.4, glow = new THREE.MeshBasicMaterial({ color: 0x7fe3ff, toneMapped: false }), deck = M(0x1a2466, { roughness: 0.4, metalness: 0.3, lit: 0.25 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2 - 0.7, 0.5, 48), deck); base.scale.z = 0.42; base.position.y = -0.26; hg.add(base);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(W / 2, 0.07, 8, 64), glow); rim.rotation.x = Math.PI / 2; rim.scale.y = 0.42; rim.position.y = -0.02; hg.add(rim);
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(W / 2 - 0.62, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: 0xffb265, toneMapped: false })); rim2.rotation.x = Math.PI / 2; rim2.scale.y = 0.42; rim2.position.y = -0.5; hg.add(rim2);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 - 0.9, 0.3, 3.2, 32, 1, true), new THREE.MeshBasicMaterial({ color: 0x7fe3ff, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.scale.z = 0.42; beam.position.y = -2.1; hg.add(beam);
    heroCtl = (p) => { const e = p * p * (3 - 2 * p), k = 1 - e; for (const m of [base, rim, rim2, beam]) m.visible = k > 0.01; base.scale.set(k, 1, 0.42 * k); rim.scale.set(k, 0.42 * k, 1); rim2.scale.set(k, 0.42 * k, 1); beam.scale.set(k, 1, 0.42 * k); base.position.y = -0.26 - e * HERO.y; rim.position.y = -0.02 - e * HERO.y; rim2.position.y = -0.5 - e * HERO.y; };   // 5 人がいなくなったら、宙の舞台はしぼんで消え、道だけが残る
    const frameM = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const pics = mobile ? [['hero_group_3.webp', 1000 / 647, -2.25, 4.75, -1.5, 0.2, -0.06, 4.3], ['hero_group_1.webp', 1000 / 630, 2.3, 4.5, -1.5, -0.2, 0.05, 4.3], ['hero_group_2.webp', 1000 / 585, 0, 6.55, -2.4, 0, -0.02, 4.0]]
      : [['hero_group_3.webp', 1000 / 647, -3.6, 5.4, -1.8, 0.24, -0.06, 5.6], ['hero_group_1.webp', 1000 / 630, 3.5, 5.2, -1.8, -0.24, 0.05, 5.6], ['hero_group_2.webp', 1000 / 585, 0, 7.6, -2.8, 0, -0.02, 5.0]];
    for (const [f, ar, x, y, z, ry, rz, w] of pics) { const P = new THREE.Group(); P.position.set(x, y, z); P.rotation.set(0, ry, rz);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.3, w / ar + 0.3), frameM); P.add(fr);
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(w, w / ar), new THREE.MeshBasicMaterial({ map: I('real/' + f), toneMapped: false })); ph.position.z = 0.02; P.add(ph); hg.add(P); anim(P, { bob: 0.14 }); }
    }
  const charas = {}; let loaded = 0; const names = ['ai', 'suguru', 'toshiya', 'getabako', 'gengoro']; const CH = 2.7;   // キャラの身長
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const qT = new THREE.Quaternion(), qR = new THREE.Quaternion(), eul = new THREE.Euler();
  // 立体は部品から組んだ版（身長 1・足もとが 0）。絵の色はそのままに、立体の影と輪郭線を足す（toon.js）
  let guideC = null;   // 案内役（たくみくん）: 場面には立たず、移動中に道を先導する
  const loadChara = (n, guide) => loader.load(new URL(`./chara/${n}.glb`, import.meta.url).href + (guide ? '?v=2' : ''), (gltf) => {
    const root = new THREE.Group(), model = gltf.scene; model.scale.setScalar(CH); root.add(model); root.visible = false;
    const bones = {};
    if (n === 'getabako') trimNape(model);   // ちび高崎の襟足は短く
    toonify(model, 0.0072, false);
    model.traverse((o) => {
      if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.material.side !== THREE.BackSide; }
      if (o.isBone) bones[o.name] = { b: o, rest: o.quaternion.clone() };
    });
    model.updateMatrixWorld(true);
    // 親までの向き（モデル基準）を控えておき、「モデルから見た軸」で回せるようにする
    const inv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
    Object.values(bones).forEach((e) => { e.pm = e.b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv); e.pmi = e.pm.clone().invert(); });
    // 影の代わりの丸い地面の色
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; root.add(sh);
    scene.add(root); if (guide) { guideC = { root, model, bones }; return; } charas[n] = { root, model, bones, stage: -1 };
    loaded++; onProgress && onProgress(loaded / names.length);
  }, undefined, () => { if (!guide) { loaded++; onProgress && onProgress(loaded / names.length); } });
  names.forEach((n) => loadChara(n)); loadChara('takumi', true);
  guests.forEach((q) => loader.load(new URL(`./chara/${q.file}`, import.meta.url).href, (gltf) => { const model = gltf.scene, bones = {}; model.scale.setScalar(q.sc * 1.1); toonify(model, 0.0072, false);
    model.traverse((o) => { if (o.isMesh) o.frustumCulled = false; if (o.isBone) bones[o.name] = { b: o, rest: o.quaternion.clone() }; });
    q.holder.add(model); q.holder.updateMatrixWorld(true); const inv = model.getWorldQuaternion(new THREE.Quaternion()).invert();
    Object.values(bones).forEach((e) => { e.pm = e.b.parent.getWorldQuaternion(new THREE.Quaternion()).premultiply(inv); e.pmi = e.pm.clone().invert(); });
    const sh = new THREE.Mesh(new THREE.CircleGeometry(q.sc * 0.34, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.05; q.holder.add(sh); q.c = { model, bones }; }));
  function turn(c, name, rx, ry, rz) { const e = c.bones[name]; if (!e) return; qR.setFromEuler(eul.set(rx, ry, rz)); qT.copy(e.pmi).multiply(qR).multiply(e.pm).multiply(e.rest); e.b.quaternion.copy(qT); }
  function act(c, kind, now, ph) {
    const s = now / 1000 + ph, br = Math.sin(s * 1.7) * 0.03;
    turn(c, 'spine', br, 0, Math.sin(s * 0.9) * 0.03); turn(c, 'armL_upper', 0, 0, -0.05 + br); turn(c, 'armL_fore', 0, 0, 0); turn(c, 'legL', 0, 0, 0); turn(c, 'legR', 0, 0, 0); c.model.position.y = 0;
    if (kind === 'wave') { turn(c, 'armR_upper', 0, 0, 0.95 + Math.sin(s * 5) * 0.16); turn(c, 'armR_fore', 0, 0, 0.5 + Math.sin(s * 5 + 0.6) * 0.42); turn(c, 'head', 0, 0, Math.sin(s * 2.5) * 0.07); }
    else if (kind === 'nod') { turn(c, 'head', Math.max(0, Math.sin(s * 2.6)) * 0.26, Math.sin(s * 0.8) * 0.12, 0); turn(c, 'armR_upper', 0, 0, 0.05 - br); turn(c, 'armR_fore', 0, 0, 0); }
    else if (kind === 'walk') { const q = Math.sin(s * 7.5); c.model.position.y = Math.abs(Math.cos(s * 7.5)) * 0.16; turn(c, 'legL', q * 0.62, 0, 0); turn(c, 'legR', -q * 0.62, 0, 0); turn(c, 'armR_upper', -q * 0.5, 0, 0.08); turn(c, 'armL_upper', q * 0.5, 0, -0.08); turn(c, 'armR_fore', 0, 0, 0.1); turn(c, 'head', 0, 0, q * 0.03); }
    else if (kind === 'hi') { turn(c, 'armR_upper', 0, 0, 1.45 + Math.sin(s * 4.2) * 0.1); turn(c, 'armR_fore', 0, 0, 0.75 + Math.sin(s * 4.2 + 0.6) * 0.45); turn(c, 'head', 0, 0.12, Math.sin(s * 2.1) * 0.08); turn(c, 'spine', 0, 0, Math.sin(s * 2.1) * 0.04); }   // 手を高くあげて、ひじから先をふる
    else if (kind === 'cheer') { const k = Math.sin(s * 3.4); turn(c, 'armR_upper', 0, 0, 1.25 + k * 0.2); turn(c, 'armL_upper', 0, 0, -1.25 + k * 0.2); turn(c, 'armR_fore', 0, 0, 0.3 - k * 0.25); turn(c, 'armL_fore', 0, 0, -0.3 - k * 0.25); turn(c, 'spine', 0, 0, k * 0.07); turn(c, 'head', -0.12, 0, k * 0.06); }   // ばんざいで左右にゆれる
    else if (kind === 'look') { const k = Math.sin(s * 0.9), m = Math.sin(s * 0.9 + 1); turn(c, 'head', Math.sin(s * 1.7) * 0.05, k * 0.55, 0); turn(c, 'spine', 0, k * 0.16, 0); turn(c, 'armR_upper', 0, 0, 0.42); turn(c, 'armR_fore', 0, 0, -0.75); turn(c, 'armL_upper', m * 0.08, 0, -0.06); }   // 手を腰に、きょろきょろ
    else if (kind === 'bow') { const p = (s * 0.42) % 1, k = p < 0.5 ? Math.sin(p * 2 * Math.PI) ** 2 : 0; turn(c, 'spine', k * 0.6, 0, 0); turn(c, 'head', k * 0.25, 0, 0); turn(c, 'armR_upper', k * 0.25, 0, 0.04); turn(c, 'armL_upper', k * 0.25, 0, -0.04); turn(c, 'armR_fore', 0, 0, 0); }   // ていねいにおじぎ
    else if (kind === 'clap') { const k = Math.max(0, Math.sin(s * 8)); turn(c, 'armR_upper', -1.05, 0, 0.1 - k * 0.22); turn(c, 'armL_upper', -1.05, 0, -0.1 + k * 0.22); turn(c, 'armR_fore', -0.5, 0, -0.35 - k * 0.2); turn(c, 'armL_fore', -0.5, 0, 0.35 + k * 0.2); turn(c, 'head', Math.sin(s * 4) * 0.05, 0, Math.sin(s * 2) * 0.06); }   // 拍手
    else if (kind === 'step') { const k = Math.sin(s * 2.6), a = Math.abs(k); c.model.position.y = (1 - a) * 0.1; turn(c, 'spine', 0, 0, k * 0.1); turn(c, 'legL', 0, 0, Math.max(0, k) * 0.22); turn(c, 'legR', 0, 0, Math.min(0, k) * 0.22); turn(c, 'armR_upper', 0, 0, 0.35 + k * 0.3); turn(c, 'armL_upper', 0, 0, -0.35 + k * 0.3); turn(c, 'armR_fore', 0, 0, 0.3); turn(c, 'armL_fore', 0, 0, -0.3); turn(c, 'head', 0, 0, -k * 0.09); }   // 左右に体重をのせて、ゆったりおどる
    else if (kind === 'point') { const k = Math.sin(s * 1.3); turn(c, 'armL_upper', -0.2, 0, -1.2 + k * 0.08); turn(c, 'armL_fore', 0, 0, -0.1); turn(c, 'armR_upper', 0, 0, 0.06); turn(c, 'armR_fore', 0, 0, 0); turn(c, 'head', -0.1, 0.25 + k * 0.1, 0); turn(c, 'spine', 0, 0.12, -0.04); }   // 上を指さして見あげる
    else if (kind === 'stretch') { const p = (s * 0.3) % 1, k = Math.sin(Math.min(1, p * 1.6) * Math.PI) ** 2; turn(c, 'armR_upper', 0, 0, 0.1 + k * 1.35); turn(c, 'armL_upper', 0, 0, -0.1 - k * 1.35); turn(c, 'armR_fore', 0, 0, k * 0.25); turn(c, 'armL_fore', 0, 0, -k * 0.25); turn(c, 'spine', -k * 0.1, 0, 0); turn(c, 'head', -k * 0.2, 0, 0); }   // ときどき大きくのび
    else if (kind === 'roar') { const k = Math.sin(s * 9), m = Math.sin(s * 2.2); turn(c, 'armR_upper', 0, 0, 1.45 + k * 0.1); turn(c, 'armL_upper', 0, 0, -1.45 - k * 0.1); turn(c, 'armR_fore', 0, 0, 0.55 + m * 0.25); turn(c, 'armL_fore', 0, 0, -0.55 - m * 0.25); turn(c, 'spine', 0.26 + m * 0.1, 0, k * 0.035); turn(c, 'head', -0.2 + m * 0.12, 0, Math.sin(s * 13) * 0.07); }   // 両うでを広げて、のしかかるように威嚇
    else if (kind === 'dash') { const q = Math.sin(now / 1000 * 30 + ph); turn(c, 'spine', 0.55, 0, 0); turn(c, 'head', -0.35, 0, 0); turn(c, 'legL', q * 0.95, 0, 0); turn(c, 'legR', -q * 0.95, 0, 0); turn(c, 'armR_upper', 0.9, 0, 0.5); turn(c, 'armL_upper', 0.9, 0, -0.5); turn(c, 'armR_fore', 0, 0, 0.1); turn(c, 'armL_fore', 0, 0, -0.1); }   // 前のめりで、腕を後ろへ流して全力で走る
    else if (kind === 'pop') { const P = [[-1.3, 0.5, -1.3, -0.5], [-1.5, 0.1, 0.4, -0.35], [0.3, 0.6, -1.5, -0.15], [-1.45, 0.05, 0.25, -0.5], [-1.2, 0.9, -0.9, -0.9]][ph % 5], w = Math.sin(now / 1000 * 14) * 0.06;   // 壁画から飛び出す: 手を前へ突き出し、足をけり上げる（5人それぞれ、絵の中と近いポーズ）
      turn(c, 'armR_upper', P[0], 0, P[1] + w); turn(c, 'armL_upper', P[2], 0, P[3] - w); turn(c, 'armR_fore', 0, 0, 0.12); turn(c, 'armL_fore', 0, 0, -0.12); turn(c, 'spine', 0.28, 0, (ph % 2 ? 0.1 : -0.1)); turn(c, 'head', -0.3, 0, 0); turn(c, 'legL', ph % 2 ? 0.75 : -0.6, 0, 0); turn(c, 'legR', ph % 2 ? -0.6 : 0.75, 0, 0); }
    else if (kind === 'wave2') { turn(c, 'armR_upper', 0, 0, 1.2 + Math.sin(s * 3) * 0.12); turn(c, 'armR_fore', 0, 0, 0.3 + Math.sin(s * 3 + 0.5) * 0.3); turn(c, 'armL_upper', 0, 0, -1.2 + Math.sin(s * 3) * 0.12); turn(c, 'armL_fore', 0, 0, -0.3 + Math.sin(s * 3 + 0.5) * 0.3); turn(c, 'head', 0, 0, Math.sin(s * 3) * 0.08); turn(c, 'spine', 0, 0, Math.sin(s * 3) * 0.05); }   // 両手で大きく手をふる
    else { const h = Math.abs(Math.sin(s * 3.1)); c.model.position.y = h * 0.9; turn(c, 'armR_upper', 0, 0, 0.5 + h * 0.6); turn(c, 'armL_upper', 0, 0, -0.5 - h * 0.6); turn(c, 'armR_fore', 0, 0, 0.2); turn(c, 'head', -h * 0.1, 0, 0); turn(c, 'legL', h * 0.25, 0, 0); turn(c, 'legR', -h * 0.2, 0, 0); }
  }
  // 各キャラは、自分が出る場面のうちカメラにいちばん近い場面に立つ
  const spots = {}; STAGES.forEach((s, i) => { if (s.all) names.forEach((n, k) => (spots[n] ||= []).push({ i, act: ['wave', 'hop', 'nod', 'wave', 'hop'][k], side: 0, d: [-3.3, 3.3, -1.7, 1.7, 0][k] * (mobile ? 1 : 1.6), ds: [9, 9, 13.5, 13.5, 18][k] })); if (s.hero) names.forEach((n, k) => (spots[n] ||= []).push({ i, act: ['hi', 'wave2', 'cheer', 'wave', 'step'][k], d: HERO.d + [0, -1, 1, -2, 2][k] * HERO.gap, ds: HERO.s + [0.9, 0.3, 0.3, -0.5, -0.5][k], y: HERO.y, sc: HERO.sc, turn: -[0, -1, 1, -2, 2][k] * 0.13 })); if (s.who) (spots[s.who] ||= []).push({ i, act: s.act, side: s.side }); if (s.who2) (spots[s.who2] ||= []).push({ i, act: 'hop', side: -s.side }); if (s.walk) names.forEach((n, k) => (spots[n] ||= []).push({ i, walk: k + 1, d: [-3.3, 3.3, -1.7, 1.7, 0][k] * (mobile ? 1 : 1.5), ds: [5, 5, 9.5, 9.5, 14][k] })); });
  function placeCharas(camS, now) {
    for (const n in charas) {
      const c = charas[n], list = spots[n] || []; let best = null, bd = 1e9;
      for (const sp of list) { const d = Math.abs(sp.i * GAP + 4 - camS); if (d < bd) { bd = d; best = sp; } }
      if (!best || bd > 190) { c.root.visible = false; continue; }
      c.root.visible = true;
      // 最初の場面は入れ物のない文字が多いので、道の先に立たせて文字に重ねない（走り出すと近づいてくる）
      const h = onPath(best.i * GAP + (best.ds ?? (best.i === 0 ? 30 : mobile ? 7.5 : 8.5)), best.d ?? best.side * (mobile ? 2.7 : 4.6), c.root.position);
      c.root.rotation.y = -h - (best.turn !== undefined ? best.turn : best.d !== undefined ? Math.sign(best.d) * 0.3 : best.side * 0.42); c.root.position.y = best.y || 0;
      if (best.walk) {   // 最後の場面: はじめは手を振り、扉がひらくと向きを変えて、ひとりずつ歩いて光の中へ入る
        const dS = (mobile ? 12 : 20) + 15.5 * (mobile ? 0.78 : 1), q = clamp(doorP * 1.5 - 0.16 - [3, 4, 1, 2, 0][best.walk - 1] * 0.07), e = q * q * (3 - 2 * q), t0 = clamp((doorP - 0.04) / 0.1);
        const hh = onPath(best.i * GAP + best.ds + (dS - best.ds) * e, best.d * (1 - e * 0.45), c.root.position);
        c.root.position.y = 0.6 * (mobile ? 0.78 : 1) * clamp((e - 0.72) / 0.2); c.root.rotation.y = -hh - Math.sign(best.d) * 0.3 * (1 - t0) + Math.PI * t0 * t0 * (3 - 2 * t0);
        c.root.visible = q < 0.985; c.root.scale.setScalar(1 - e * 0.12);
        if (!reduce) act(c, doorP < 0.1 ? 'wave' : q > 0 ? 'walk' : 'nod', now, best.walk);
        continue;
      }
      c.root.scale.setScalar(best.sc || 1);
      // 幕開けの間: 最初の舞台の 5 人は、歩いてきた絵が舞台に着地するまで出さない。着地した瞬間に、はずんで現れる
      if (best.sc && api && api.introHide) { const at = api.introShown[n]; if (!at) { c.root.visible = false; continue; } const k = clamp((performance.now() - at) / 380); if (k < 1) c.root.scale.setScalar(best.sc * (0.45 + 0.55 * k + Math.sin(k * Math.PI) * 0.28)); }
      // 幕開け: 5 人は壁画の中の自分の絵の所から飛び出して、舞台へ降りる
      if (best.sc && best.i === 0 && popT0) { if (popT0 > 0 && performance.now() - popT0 > 3600) popT0 = 0; else { if (popT0 < 0) { c.root.visible = false; continue; } const u = clamp((performance.now() - popT0 - 380 - names.indexOf(n) * 240) / 1150), pt = popPts[n];
        if (u <= 0) { c.root.visible = false; continue; }
        if (u < 1 && pt && muralSpot.o) { const e = u * u * (3 - 2 * u); pV.set((pt[0] - 0.5) * muralSpot.w, (0.5 - pt[1]) * muralSpot.h, 0.25); muralSpot.o.updateWorldMatrix(true, false); muralSpot.o.localToWorld(pV); const q = c.root.position;
          q.set(pV.x + (q.x - pV.x) * e, pV.y + (q.y - pV.y) * e + Math.sin(Math.PI * u) * 2.6, pV.z + (q.z - pV.z) * e); c.root.scale.setScalar(best.sc * (0.5 + 0.5 * e + Math.sin(Math.PI * u) * 0.35)); c.root.rotation.y += Math.sin(Math.PI * u) * (names.indexOf(n) % 2 ? 0.5 : -0.5); c.root.visible = true; act(c, 'pop', now, names.indexOf(n)); if (!c.puf) { c.puf = 1; puff(pV, mobile ? 1.5 : 1.1, 8); } continue; }
        if (c.puf === 1) { c.puf = 2; puff(c.root.position, 1.5, 5); } } }
      // はじまり: 動き出したら、5 人は向こうを向いて門を走り抜け、先回りする。門の扉がひらく。いちばん上へ戻ると、舞台に戻ってくる
      if (best.sc && best.i === 0 && !popT0 && !reduce) { const T = performance.now(), k5 = names.indexOf(n);
        if (!runT0 && camS > -6.3 && mFly <= 0 && fly <= 0) { runT0 = T; backT0 = 0; gateT = 1; for (const m of names) if (charas[m]) charas[m].ran = 0; }
        if (runT0 && !runLock && camS < -7.5) { runT0 = 0; backT0 = T; gateT = 0; }
        if (runT0) { const t = (T - runT0) / 1000 - k5 * 0.08; if (t > 0) { const tk = clamp(t / 0.2), q = clamp((t - 0.16) / 0.62), e = q * q; if (q >= 1) { c.root.visible = false; continue; }
            const base = c.root.rotation.y, hh = onPath(best.i * GAP + best.ds + e * 44, best.d * (1 - clamp(e * 3)), c.root.position); c.root.position.y = (best.y || 0) * (1 - clamp(e * 5)) + Math.abs(Math.sin(t * 22)) * 0.25;
            c.root.rotation.y = (q > 0 ? -hh : base) + Math.PI * tk * tk * (3 - 2 * tk); c.root.scale.set(best.sc * (1 - q * 0.12), best.sc * (1 - q * 0.1), best.sc * (1 + q * 0.5)); act(c, 'dash', now, k5);
            if (q > 0 && !c.ran) { c.ran = 1; puff(c.root.position, 1.1, 5); } else if (q > 0.3 && c.ran === 1) { c.ran = 2; puff(c.root.position, 0.9, 4); } continue; } }
        else if (backT0) { const k = clamp((T - backT0 - k5 * 70) / 380); if (k <= 0) { c.root.visible = false; continue; } if (k < 1) c.root.scale.setScalar(best.sc * (0.45 + 0.55 * k + Math.sin(k * Math.PI) * 0.28)); } }
      if (Math.hypot(c.root.position.x - camera.position.x, c.root.position.z - camera.position.z) < 6) { c.root.visible = false; continue; }
      if (!reduce) act(c, best.act, now, best.i);
    }
  }

  // ---- 特急列車（if塾ラッピング）: 決まった区間では、線路の上を列車が先導して走る ----
  const TRAIN_AFTER = new Set(['works', 'game', 'stories', 'company']);
  const train = makeTrain(); train.group.visible = false; scene.add(train.group);
  { const idxs = STAGES.map((st, i) => TRAIN_AFTER.has(st.id) ? i : -1).filter((i) => i >= 0), per = 66, n = idxs.length * per;
    const mR = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.8, roughness: 0.35 }), mS = new THREE.MeshLambertMaterial({ color: 0x4a3b30 });
    const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.14, 1.06), mR, n * 2), ties = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.1, 0.36), mS, n);
    const o = new THREE.Object3D(), pt = new THREE.Vector3(); let a = 0, b = 0;
    for (const i of idxs) for (let j = 0; j < per; j++) { const sj = i * GAP + 4 + j, h = onPath(sj, 0, pt); o.rotation.set(0, -h, 0); o.position.set(pt.x, 0.07, pt.z); o.updateMatrix(); ties.setMatrixAt(b++, o.matrix);
      for (const sd of [-0.75, 0.75]) { onPath(sj, sd, pt); o.position.set(pt.x, 0.17, pt.z); o.updateMatrix(); rails.setMatrixAt(a++, o.matrix); } }
    rails.frustumCulled = ties.frustumCulled = false; scene.add(rails, ties); }
  const tP1 = new THREE.Vector3(), tP2 = new THREE.Vector3(); const gP = new THREE.Vector3();
  // 案内役: 歩く区間は道の少し先を走り、列車の区間は最後尾の屋根の上から手を振る
  let gWait = false, gJump = -1; const gFrom = new THREE.Vector3();   // 幕開けのあと、たくみくんは壁画の壁を乗り越えて飛び降りてくる
  function placeGuide(s, i, k, now) {
    const c = guideC; if (!c) return; if (gWait || i >= STAGES.length - 2) { c.root.visible = false; return; }
    c.root.visible = true; c.root.scale.setScalar(1);   // カードが開く間も消さず、ずっと出したままにする
    if (TRAIN_AFTER.has(STAGES[i].id) && train.group.visible) { const tc = train.cars[2]; c.root.position.copy(tc.position); c.root.position.y += 4.3 * tc.scale.y; c.root.rotation.y = tc.rotation.y + Math.PI; if (!reduce) act(c, 'wave', now, 0); return; }
    const h = onPath(s + 12.5, 1.9, gP); c.root.position.set(gP.x, 0, gP.z); c.root.rotation.y = -h + Math.PI; if (!reduce) act(c, k > 0.12 && k < 0.92 ? 'walk' : 'wave', now, 0);
    if (gJump > 0 && muralSpot.o) { const u = (performance.now() - gJump) / 2100; if (u >= 1 || i > 0) { gJump = -1; return; }
      muralSpot.o.updateWorldMatrix(true, false); gFrom.copy(muralSpot.l); muralSpot.o.localToWorld(gFrom);
      const v = clamp((u - 0.28) / 0.6), e = v * v * (3 - 2 * v), tx = c.root.position.x, tz = c.root.position.z, land = clamp((u - 0.88) / 0.12);
      const dn = clamp(v / 0.45), rn = clamp((v - 0.4) / 0.6), er = rn * rn * (3 - 2 * rn); c.root.position.set(gFrom.x + (tx - gFrom.x) * er, gFrom.y * (1 - dn * dn), gFrom.z + (tz - gFrom.z) * er); c.root.rotation.y = -h + Math.PI; if (!reduce && rn > 0 && rn < 1) act(c, 'walk', now, 0);   // 描き終えたら、上へは飛ばず壁をそのまま下へおりる → 地面を走って持ち場へ
      c.root.scale.set(1 + Math.sin(Math.PI * land) * 0.12, 1 - Math.sin(Math.PI * land) * 0.2, 1 + Math.sin(Math.PI * land) * 0.12); }
  }
  function placeTrain(s, i, k, now) {
    if (!TRAIN_AFTER.has(STAGES[i].id) || k < 0.16 || k > 0.92) { train.group.visible = false; return; }
    const q = (k - 0.16) / 0.76, ez = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, sc = ez(q / 0.1) * ez((1 - q) / 0.08), d = 20 + 30 * q * q * q, pitch = train.L + train.gap;
    train.group.visible = sc > 0.01;
    train.cars.forEach((c, j) => { const cs = s + d + (2 - j) * pitch * sc; onPath(cs + train.L / 2 - 2.4, 0, tP1); onPath(cs - train.L / 2 + 2.4, 0, tP2);
      c.position.set((tP1.x + tP2.x) / 2, 0.24 + (reduce ? 0 : Math.sin(now / 1000 * 19 + j) * 0.012), (tP1.z + tP2.z) / 2); c.rotation.y = Math.atan2(-(tP1.x - tP2.x), -(tP1.z - tP2.z)); c.scale.setScalar(Math.max(0.001, sc)); });
  }

  // ---- 進行 ----
  let doorP = 0, doorT = 0, stepK = -1, fly = 0, flyT0 = 0; let cardZoom = 0;
  let popT0 = 0, popPts = {}; const pV = new THREE.Vector3();
  let runT0 = 0, backT0 = 0, runLock = false;
  // ボワンと出る煙（飛び出す瞬間と、着地したとき）
  const smoke = (() => { const cs = document.createElement('canvas'); cs.width = cs.height = 96; const x = cs.getContext('2d'), g = x.createRadialGradient(48, 48, 4, 48, 48, 46); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(244,246,250,.85)'); g.addColorStop(1, 'rgba(240,242,248,0)'); x.fillStyle = g; x.beginPath(); x.arc(48, 48, 46, 0, 7); x.fill();
    const tex = new THREE.CanvasTexture(cs); tex.colorSpace = THREE.SRGBColorSpace; const pool = []; for (let i = 0; i < 72; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); sp.visible = false; sp.renderOrder = 9; scene.add(sp); pool.push({ sp, t0: 0, v: new THREE.Vector3(), s: 1 }); } return pool; })();
  let smokeI = 0;
  // 飛び出す前に、壁の絵がキャラごとに光る
  const glows = (() => { const cs = document.createElement('canvas'); cs.width = cs.height = 128; const x = cs.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 62); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,246,170,.95)'); g.addColorStop(0.62, 'rgba(255,190,60,.45)'); g.addColorStop(1, 'rgba(255,150,30,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.globalCompositeOperation = 'lighter'; x.translate(64, 64); for (let i = 0; i < 12; i++) { x.rotate(Math.PI / 6); const r = x.createLinearGradient(0, 0, 62, 0); r.addColorStop(0, 'rgba(255,255,230,.7)'); r.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = r; x.beginPath(); x.moveTo(0, -3); x.lineTo(62, 0); x.lineTo(0, 3); x.fill(); }
    const tex = new THREE.CanvasTexture(cs); tex.colorSpace = THREE.SRGBColorSpace; return names.map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending })); sp.visible = false; sp.renderOrder = 8; scene.add(sp); return sp; }); })();
  function updGlow() { if (popT0 <= 0 || !muralSpot.o) { for (const g of glows) g.visible = false; return; } const t = performance.now() - popT0, m = Math.min(muralSpot.w, muralSpot.h); muralSpot.o.updateWorldMatrix(true, false);
    names.forEach((n, k) => { const g = glows[k], pt = popPts[n], u = (t - k * 240) / 760; if (!pt || u <= 0 || u >= 1) { g.visible = false; return; } g.position.set((pt[0] - 0.5) * muralSpot.w, (0.5 - pt[1]) * muralSpot.h, 0.3); muralSpot.o.localToWorld(g.position); const e = Math.sin(Math.PI * Math.min(1, u * 1.15)); g.scale.setScalar(m * (0.35 + u * 0.75)); g.material.opacity = e; g.material.rotation = u * 1.2; g.visible = true; }); }
  function puff(at, size, n) { const t = performance.now(); for (let i = 0; i < n; i++) { const p = smoke[smokeI++ % smoke.length], a = i / n * Math.PI * 2 + Math.random(), r = size * (0.25 + Math.random() * 0.5); p.sp.position.set(at.x + Math.cos(a) * r * 0.5, at.y + Math.sin(a) * r * 0.5 + size * 0.2, at.z + (Math.random() - 0.5) * 0.4); p.v.set(Math.cos(a) * size * 1.3, Math.sin(a) * size * 1.3 + size * 0.5, 0); p.s = size * (0.6 + Math.random() * 0.5); p.t0 = t; p.sp.visible = true; } }
  function updSmoke(dt) { const t = performance.now(); for (const p of smoke) { if (!p.sp.visible) continue; const u = (t - p.t0) / 850; if (u >= 1) { p.sp.visible = false; continue; } const e = 1 - (1 - u) * (1 - u); p.sp.position.addScaledVector(p.v, dt * (1 - e)); p.sp.scale.setScalar(p.s * (0.5 + e * 1.4)); p.sp.material.opacity = (u < 0.15 ? u / 0.15 : 1 - (u - 0.15) / 0.85) * 0.85; } }
  let mFly = 0, mT0 = 0; const mP = new THREE.Vector3(), mN = new THREE.Vector3(), mS = new THREE.Vector3(), mQ = new THREE.Quaternion();
  let api = { hold: false }, drawn = false; let target = 0, cur = 0, raf = 0, running = true, last = performance.now();
  const look = { x: 0, z: 0 }, baseFov = mobile ? 78 : 56;
  const cA = new THREE.Color(), cB = new THREE.Color(), gA = new THREE.Color(), gB = new THREE.Color(), bossP = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function place(t, now) {
    const s = t * LEN - 8 + doorP * (mobile ? 9 : 12) * clamp((t - 0.985) / 0.015) - fly * 64, w = t * (STAGES.length - 1);   // 最後は扉へ寄っていく
    const i = Math.max(0, Math.min(STAGES.length - 2, Math.floor(w))), k = clamp(w - i), e = k * k * (3 - 2 * k);
    // 走っている間だけ、区間ごとにカメラの動きを変える（止まる場面では必ず同じ正面の構図に戻る）
    const b = reduce ? 0 : Math.pow(Math.sin(Math.PI * Math.pow(clamp(k / 0.72), 1.25)), 2), kind = STAGES[i].cam;   /* 高い所や横からの構図は道のりの 7 割までで終え、次の場面が近づく前にいつもの高さへ戻る（真上まで見せてから手前へ降りると、戻されたように見えるため） */
    let up = 0, side = 0, lookY = 0, ahead = 30, dfov = 0, bank = 9;
    if (kind === 0) { up = 11; lookY = -8; }                       // 上がって見下ろす
    else if (kind === 1) { up = -2.5; dfov = 15; lookY = -2; }     // 地面すれすれを速く
    else if (kind === 2) { side = 9; up = 3; ahead = 24; }         // 右へふくらんで回りこむ
    else if (kind === 3) { bank = 13; dfov = 9; up = -1; }         // 少し傾いて曲がる
    else if (kind === 4) { up = 26; lookY = -13; ahead = 40; dfov = -6; } // 空から道を見わたす
    else { side = -9; up = 2; dfov = -12; ahead = 26; }            // 左から寄って次の場面をねらう
    const h = onPath(s, side * b + Math.sin(w * 1.3) * 1.1, camera.position); camera.position.y = 5.2 + up * b + Math.sin(w * 2.1) * 0.5 + fly * 15;
    onPath(s + ahead, Math.sin(w * 1.3 + 0.6) * 0.8, look); camera.lookAt(look.x, (mobile ? 8.4 : 7) + lookY * b, look.z);
    const curv = (samp(PH, s + 7) - samp(PH, s - 7)) / 14; if (!reduce) camera.rotateZ(Math.max(-0.17, Math.min(0.17, -curv * bank)));   // 傾けすぎない（題名が読めなくなるため）
    const fov = baseFov + dfov * b - cardZoom; if (Math.abs(fov - camera.fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (mFly > 0 && muralSpot.o) {   // 幕開け: 壁画を画面いっぱいに映したところから、同じカメラがそのまま引いて、いつもの構図へ移る
      const o = muralSpot.o; o.updateWorldMatrix(true, false); o.getWorldQuaternion(mQ); o.getWorldScale(mS); mP.set(0, 0, 0); o.localToWorld(mP); mN.set(0, 0, 1).applyQuaternion(mQ);
      const mFov = 36, d = muralSpot.h * mS.y / 2 / Math.tan(mFov * Math.PI / 360), e2 = mFly * mFly * (3 - 2 * mFly); mP.addScaledVector(mN, d);
      camera.position.lerp(mP, e2); camera.quaternion.slerp(mQ, e2); const f2 = camera.fov + (mFov - camera.fov) * e2; camera.fov = f2; camera.updateProjectionMatrix(); }
    const x = camera.position.x, z = camera.position.z;
    cA.set(STAGES[i].sky); cB.set(STAGES[i + 1].sky); cA.lerp(cB, e);
    skyU.top.value.copy(cA).multiplyScalar(0.62); skyU.bot.value.copy(cA).lerp(cB.set(0xffffff), 0.3); scene.fog.color.copy(skyU.bot.value);
    sky.position.set(x, 0, z); hills.position.set(x, 0, z); ground.position.set(x, -0.02, z); groundTex.offset.set(x / (1500 / 190), -z / (1500 / 190)); sun.position.set(x + 20, 44, z + 16); sun.target.position.set(x, 0, z - 10); hillMat.color.copy(cA).multiplyScalar(0.5);
    gA.set(STAGES[i].ground); gB.set(STAGES[i + 1].ground); groundMat.color.copy(gA.lerp(gB, e)).multiplyScalar(1.9);
    const lum = cA.r * 0.3 + cA.g * 0.5 + cA.b * 0.2; // 空が明るいほど星は消え、光は強く
    starMat.opacity = clamp(1.15 - lum * 2.4); stars.position.set(x, 0, z); stars.visible = starMat.opacity > 0.02;
    hemi.intensity = 0.95 + lum * 0.75; sun.intensity = 0.5 + lum * 1.3;
    grid.material.opacity = clamp(1 - w / 2.4) * 0.8; grid.visible = grid.material.opacity > 0.01;
    roadMat.color.setRGB(0.55 + lum * 0.42, 0.52 + lum * 0.4, 0.5 + lum * 0.3);
    for (const g of groups) g.visible = Math.abs(g.userData.s - s - 20) < 215;
    placeCharas(s, now); placeTrain(s, i, k, now); placeGuide(s, i, k, now); updSmoke(0.016); updGlow(); updGates(now);
    if (!reduce) for (const q of guests) if (q.c && q.g.visible) act(q.c, q.kind, now * q.sp, q.ph);
    // スギノオウ: 近づくと、タケノコのように地面からニョキニョキ伸びてきて威嚇する
    for (const q of guests) if (q.boss && q.c && q.g.visible) { q.holder.getWorldPosition(bossP); const d = Math.hypot(bossP.x - x, bossP.z - z), p = reduce ? 1 : clamp((66 - d) / 28), n = 5, st = Math.min(n - 1, Math.floor(p * n)), f = p * n - st, e = p >= 1 ? 1 : (st + (f < 0.45 ? 1 - Math.pow(1 - f / 0.45, 3) * 1 : 1) + (f < 0.45 ? Math.sin(f / 0.45 * Math.PI) * 0.12 : 0)) / n;
      q.grow = e; const H = q.sc * 1.1; q.holder.position.y = -(1 - Math.min(1, e)) * H * 1.02; const sh = p >= 1 && !reduce ? Math.sin(now / 1000 * 2.2) : 0; q.holder.scale.set(1 + sh * 0.03, (0.72 + 0.28 * Math.min(1, e)) * (1 + sh * 0.04), 1 + sh * 0.03); q.holder.rotation.z = p > 0 && p < 1 && !reduce ? Math.sin(now / 1000 * 30) * 0.02 * (f < 0.45 ? 1 : 0) : 0; }
  }
  // ---- カードの枠は、道ばたに置いてある「中身に関係のある物」が変形してできる ----
  // たのめること = 立て看板 / 流れ = 巻物 / 強み = モニター / つくったもの = スマホ / 実績 = 表彰の盾 / 学べる場 = 道具箱 / ゲーム = ゲーム台 / 現場 = 祭りの垂れ幕 / 育つしくみ = 黒板 / 物語 = 本 / 料金 = 駅の看板 / 会社 = 吊り表札 / 相談 = 吹き出し
  // 出てき方も物ごとに変える（はねて来る・ほどける・寄っていく・くるっと返る・せり上がる・ふたが開く・電源が入る・上から下りる・横からすべる・ページが開く・ゆれる・ふくらむ）
  const card = (() => {
    const D = 5, TB = 0.085, DP = 0.2, W0 = 1.2, H0 = 1.6, S0 = 2.3;
    const cv = document.createElement('canvas'); cv.id = 'fx'; cv.setAttribute('aria-hidden', 'true'); canvas.after(cv);
    const r2 = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); r2.setClearColor(0x000000, 0);
    const sc2 = new THREE.Scene(); sc2.add(new THREE.HemisphereLight(0xffffff, 0x8090c0, 1.5)); const d2 = new THREE.DirectionalLight(0xffffff, 1.6); sc2.add(d2); sc2.add(d2.target);
    const size = () => { r2.setPixelRatio(Math.min(devicePixelRatio, 2)); r2.setSize(innerWidth, innerHeight, false); }; size(); addEventListener('resize', size);
    let shown = false;
    const SKIN = { services: ['sign', 1, 'hop'], kata: ['scroll', -1, 'unroll'], auto: ['monitor', 1, 'zoom'], works: ['phone', -1, 'flip'], stats: ['plaque', 1, 'rise'], tools: ['box', -1, 'lid'], game: ['ema', 0, 'drop'], field: ['banner', 0, 'drop'], talent: ['board', -1, 'slide'], stories: ['book', 1, 'page'], pricing: ['station', -1, 'hop2'], company: ['plate', 1, 'swing'], contact: ['bubble', -1, 'pop'] };
    const AIR = { scroll: 1, banner: 1, plate: 1, bubble: 1, ema: 1 };
    const skinOf = (i) => (STAGES[i] && SKIN[STAGES[i].id]) || ['sign', i % 2 ? 1 : -1, 'hop'];
    const uBox = new THREE.BoxGeometry(1, 1, 1), uCyl = new THREE.CylinderGeometry(1, 1, 1, 14), uBall = new THREE.SphereGeometry(1, 12, 8), uOct = new THREE.OctahedronGeometry(1), uCone = new THREE.ConeGeometry(1, 1, 4);
    // 枠（4 本のふち・4 つの角・背の板）と、その物らしい飾りをまとめて作る。道ばたの置き物と、画面のカードの枠で同じ形を使う
    const texOf = T;
    function mkFrame(type, edgeC, fillC, over) {
      const o = over ? { depthTest: false, transparent: true } : {}, g = new THREE.Group(), ro = (m, n) => { if (over) m.renderOrder = n; return m; };
      // 質感: 木・金属・布・金・紙の写真の柄を、部品の大きさに合わせて同じ細かさで貼る（のびた柄にならないよう、部品の実寸から貼る位置を決める。木目は長い向きに流す）
      const uG = { value: 1 }, WH = new THREE.Color(0xffffff), GAIN = { metal: 3, wood: 1.7, gold: 1.25 },   /* 暗い柄は明るさを持ち上げる */
       TXM = (name, c, den = 1.15) => { const m = new THREE.MeshLambertMaterial({ color: c, map: texOf(name), ...o }); m.color.multiplyScalar(GAIN[name] || 1); m.onBeforeCompile = (sh) => { sh.uniforms.uG = uG; sh.uniforms.uD = { value: den }; sh.vertexShader = 'uniform float uG; uniform float uD;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\n{ vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz)) / uG; vec3 pp = position * sc; vec3 an = abs(normal); vec2 q2 = an.z >= an.x && an.z >= an.y ? pp.xy : (an.x >= an.y ? pp.zy : pp.xz); if (sc.y > sc.x * 1.5) q2 = q2.yx; vMapUv = q2 * uD; }\n#endif'); }; m.customProgramCacheKey = () => 'frameTex'; return m; };
      const SKT = { sign: 'wood', scroll: 'cloth', monitor: 'metal', phone: 'metal', plaque: 'gold', box: 'metal', arcade: 'metal', ema: 'wood', banner: 'cloth', board: 'wood', book: 'cloth', station: 'metal', plate: 'wood', bubble: 'plaster' };
      const mE = TXM(SKT[type] || 'wood', 0xffffff), tint = (c) => { mE.color.set(c).lerp(WH, 0.3).multiplyScalar(GAIN[SKT[type]] || 1); mE.emissive.set(c).multiplyScalar(0.1); }; tint(edgeC);
      const mB = new THREE.MeshBasicMaterial({ color: fillC, transparent: true, opacity: over ? 0 : 0.96, depthWrite: !over, fog: !over, ...(over ? { depthTest: false } : {}) });
      const L = (c) => new THREE.MeshLambertMaterial({ color: c, ...o }), wood = TXM('wood', 0xc99a66), dark = TXM('metal', 0x4a5690), white = TXM('paper', 0xffffff), red = TXM('cloth', 0xe8483e), gold = TXM('gold', 0xffffff, 2), green = L(0x39c46a), steel = TXM('metal', 0xdde4f2);
      const back = ro(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mB), 901); g.add(back);
      const beams = [0, 1, 2, 3].map(() => { const m = ro(new THREE.Mesh(uBox, mE), 902); g.add(m); return m; }), bolts = [0, 1, 2, 3].map(() => { const m = ro(new THREE.Mesh(uBox, mE), 903); g.add(m); return m; });
      const orn = [], add = (geo, mat, fn, rz) => { const m = ro(new THREE.Mesh(geo, mat), 905); if (rz) m.rotation.z = rz; g.add(m); orn.push([m, fn]); return m; }, T = TB, P = (m, x, y, z, sx, sy, sz) => { m.position.set(x, y, z); m.scale.set(sx, sy, sz); };
      if (type === 'sign') { for (const sd of [-1, 1]) add(uBox, wood, (m, w, h, z) => P(m, sd * w * 0.32, -h / 2 - 0.3, z, T * 1.5, 0.6, T * 1.5)); add(uBox, wood, (m, w, h, z) => P(m, 0, h / 2 + T * 1.6, z, w * 0.55, T * 1.8, 0.2)); add(uBall, gold, (m, w, h, z) => P(m, 0, h / 2 + T * 3.2, z, T * 1.1, T * 1.1, T * 1.1)); }
      else if (type === 'scroll') { for (const sd of [-1, 1]) { add(uCyl, wood, (m, w, h, z) => P(m, 0, sd * (h / 2 + T * 0.6), z, T * 1.7, w + 0.34, T * 1.7), Math.PI / 2); for (const e of [-1, 1]) add(uBall, gold, (m, w, h, z) => P(m, e * (w / 2 + 0.19), sd * (h / 2 + T * 0.6), z, T * 1.5, T * 1.5, T * 1.5)); } }
      else if (type === 'monitor') { add(uBox, dark, (m, w, h, z) => P(m, 0, -h / 2 - 0.2, z, 0.24, 0.34, T)); add(uBox, dark, (m, w, h, z) => P(m, 0, -h / 2 - 0.38, z, Math.min(0.95, w * 0.6), T, 0.36)); add(uBall, green, (m, w, h, z, dp) => P(m, w / 2 - 0.14, -h / 2, z + dp / 2 + 0.02, T * 0.5, T * 0.5, T * 0.3)); }
      else if (type === 'phone') { add(uBox, dark, (m, w, h, z, dp) => P(m, 0, h / 2, z + 0.02, Math.min(0.6, w * 0.4), T * 1.5, dp + 0.03)); add(uBox, steel, (m, w, h, z) => P(m, w / 2 + T * 0.9, h * 0.2, z, T * 0.7, 0.32, T * 1.2)); add(uBox, white, (m, w, h, z, dp) => P(m, 0, -h / 2, z + dp / 2 + 0.02, Math.min(0.5, w * 0.3), T * 0.4, T * 0.3)); }
      else if (type === 'plaque') { add(uOct, gold, (m, w, h, z) => { P(m, 0, h / 2 + 0.2, z, 0.2, 0.2, 0.09); m.rotation.z = performance.now() / 900; }); for (const sd of [-1, 1]) { add(uBox, red, (m, w, h, z) => P(m, sd * 0.13, -h / 2 - 0.24, z, 0.14, 0.42, T * 0.6), sd * 0.3); add(uBall, gold, (m, w, h, z) => P(m, sd * (w / 2), h / 2, z, T * 1.6, T * 1.6, T * 1.2)); } }
      else if (type === 'box') { add(uBox, steel, (m, w, h, z) => P(m, 0, h / 2 + 0.2, z, 0.52, T * 0.9, T * 1.2)); for (const sd of [-1, 1]) { add(uBox, steel, (m, w, h, z) => P(m, sd * 0.24, h / 2 + 0.11, z, T * 0.9, 0.2, T * 1.2)); add(uBox, gold, (m, w, h, z, dp) => P(m, sd * w * 0.3, -h / 2, z + dp / 2 + 0.02, 0.16, T * 1.9, T * 0.5)); } }
      else if (type === 'arcade') { add(uBox, dark, (m, w, h, z) => P(m, 0, -h / 2 - 0.17, z + 0.12, w * 0.92, 0.24, 0.42)); add(uCyl, steel, (m, w, h, z) => P(m, -w * 0.26, -h / 2 + 0.03, z + 0.2, T * 0.35, 0.22, T * 0.35)); add(uBall, red, (m, w, h, z) => P(m, -w * 0.26, -h / 2 + 0.16, z + 0.2, T, T, T)); [gold, green].forEach((mt, q) => add(uCyl, mt, (m, w, h, z) => P(m, w * (0.12 + q * 0.16), -h / 2 - 0.03, z + 0.24, T * 0.8, T * 0.5, T * 0.8))); }
      else if (type === 'banner') { add(uCyl, red, (m, w, h, z) => P(m, 0, h / 2 + T * 1.4, z, T * 1.2, w + 0.44, T * 1.2), Math.PI / 2); for (const sd of [-1, 1]) add(uBox, wood, (m, w, h, z) => P(m, sd * w * 0.4, h / 2 + 0.5, z, T * 0.4, 0.8, T * 0.4)); for (let q = -1; q <= 1; q++) add(uCone, gold, (m, w, h, z) => { P(m, q * w * 0.36, -h / 2 - 0.14, z, T * 1.3, 0.22, T * 0.7); m.rotation.z = Math.PI + Math.sin(performance.now() / 400 + q) * 0.25; }); }
      else if (type === 'board') { add(uBox, wood, (m, w, h, z) => P(m, 0, -h / 2 - T, z + 0.1, w * 0.72, T * 0.8, 0.2)); [white, red].forEach((mt, q) => add(uBox, mt, (m, w, h, z) => P(m, -w * 0.2 + q * 0.2, -h / 2 - T * 0.2, z + 0.12, 0.14, T * 0.5, T * 0.5))); for (const sd of [-1, 1]) { add(uBox, steel, (m, w, h, z) => P(m, sd * w * 0.42, -h / 2 - 0.3, z, T * 0.9, 0.5, T * 0.9)); add(uBall, dark, (m, w, h, z) => P(m, sd * w * 0.42, -h / 2 - 0.56, z, T * 1.2, T * 1.2, T * 1.2)); } }
      else if (type === 'book') { add(uBox, wood, (m, w, h, z, dp) => P(m, -w / 2 - T * 0.9, 0, z, T * 2.4, h + T * 2.6, dp * 1.5 + 0.06)); add(uBox, white, (m, w, h, z, dp) => P(m, w / 2 + T * 0.9, 0, z, T * 0.8, h * 0.97, dp)); add(uBox, red, (m, w, h, z) => P(m, w * 0.26, -h / 2 - 0.2, z, 0.09, 0.4, T * 0.4)); }
      else if (type === 'station') { for (const sd of [-1, 1]) add(uBox, dark, (m, w, h, z) => P(m, sd * (w / 2 + T * 1.7), -0.22, z, T * 1.4, h + 0.9, T * 1.4)); add(uBox, steel, (m, w, h, z) => P(m, 0, h / 2 + 0.26, z, w + 0.6, T, 0.42)); add(uBall, gold, (m, w, h, z) => P(m, 0, h / 2 + 0.12, z + 0.1, T * 1.1, T * 1.1, T * 1.1)); }
      else if (type === 'plate') { for (const sd of [-1, 1]) add(uBox, gold, (m, w, h, z) => P(m, sd * w * 0.3, h / 2 + 0.34, z, T * 0.45, 0.6, T * 0.45)); add(uBox, wood, (m, w, h, z) => P(m, 0, h / 2 + 0.66, z, w * 0.78, T * 1.3, T * 1.6)); }
      else if (type === 'ema') { for (const sd of [-1, 1]) add(uBox, wood, (m, w, h, z, dp) => { P(m, sd * w * 0.26, h / 2 + 0.2, z, w * 0.58, T * 2.2, dp + 0.08); m.rotation.z = -sd * 0.36; }); add(uBox, red, (m, w, h, z) => P(m, 0, h / 2 + 0.72, z, T * 0.5, 0.7, T * 0.5)); add(uBall, gold, (m, w, h, z) => P(m, 0, h / 2 + 0.36, z + 0.08, T * 1.4, T * 1.4, T * 1.4)); for (const sd of [-1, 1]) add(uBox, white, (m, w, h, z) => { P(m, sd * w * 0.3, -h / 2 - 0.2, z, 0.1, 0.34, T * 0.3); m.rotation.z = Math.sin(performance.now() / 500 + sd) * 0.2; }); }   // 絵馬: 山形の屋根・赤いひも・鈴・紙垂
      else if (type === 'bubble') { add(uCone, mE, (m, w, h, z) => { P(m, -w * 0.26, -h / 2 - 0.15, z, 0.2, 0.34, T * 1.2); m.rotation.z = Math.PI + 0.35; }); for (let q = 0; q < 3; q++) add(uBall, white, (m, w, h, z, dp) => P(m, (q - 1) * 0.16, h / 2 + 0.16 + Math.abs(Math.sin(performance.now() / 300 + q)) * 0.05, z, T * 0.6, T * 0.6, T * 0.6)); }
      const upd = (cw, ch, dp, off, z) => { uG.value = g.scale.x || 1; beams[0].position.set(0, ch / 2 + off, z); beams[0].scale.set(cw + TB, TB, dp); beams[1].position.set(0, -ch / 2 - off, z); beams[1].scale.set(cw + TB, TB, dp); beams[2].position.set(-cw / 2 - off, 0, z); beams[2].scale.set(TB, ch + TB, dp); beams[3].position.set(cw / 2 + off, 0, z); beams[3].scale.set(TB, ch + TB, dp);
        bolts.forEach((b, j) => { b.position.set((j % 2 ? 1 : -1) * (cw / 2 + off), (j < 2 ? 1 : -1) * (ch / 2 + off), z); b.scale.set(TB * 2.3, TB * 2.3, dp + 0.05); }); back.position.z = z - dp / 2; back.scale.set(cw, ch, 1); for (const [m, fn] of orn) fn(m, cw, ch, z, dp); };
      return { g, upd, mE, mB, tint, uG };
    }
    const props = [], rigs = {}; let rect = null, stage = -1, want = false, k = 0, curI = -1, fill = '#17386e', edge = '#8fd0ff', cb = null, rig = null;
    const pS = new THREE.Vector3(), pT = new THREE.Vector3(), qS = new THREE.Quaternion(), qX = new THREE.Quaternion(), eu = new THREE.Euler(), v3 = new THREE.Vector3();
    // 置き場所: 道の左右の地面に立てる物と、宙に吊る物（巻物・垂れ幕・表札・吹き出し）
    const propPos = (i, out) => { const [t, sd] = skinOf(i), hd = onPath(i * GAP + 7, sd * (mobile ? 3.5 : 5.4), out); out.y = AIR[t] ? (sd ? 5.2 : 7.4) : S0 * (H0 / 2 + 0.62); return -hd - sd * 0.55; };
    const ez = (x) => x * x * (3 - 2 * x), bk = (x) => { const c = 1.70158, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
    function init(list) { if (props.length) return; for (const it of list) { const [t] = skinOf(it.i), f = mkFrame(t, it.edge, it.fill || 0x17386e, false); f.upd(W0, H0, 0.3, 0, 0); f.g.scale.setScalar(S0); f.uG.value = S0; const ry = propPos(it.i, f.g.position); f.g.rotation.y = ry; scene.add(f.g);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: it.edge, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); halo.scale.setScalar(3.4); halo.position.z = -0.3; f.g.add(halo);
        props.push({ i: it.i, g: f.g, t, ry, y: f.g.position.y, halo }); } }
    function set(i, r, f, e) { stage = i; if (i >= 0 && r) { rect = r; fill = f; edge = e; } want = i >= 0 && !!r; }
    function tick(dt, now) {
      const s = now / 1000;
      for (const pr of props) { pr.g.visible = !(pr.i === curI && k > 0.02); pr.g.position.y = pr.y + (AIR[pr.t] ? Math.sin(s * 1.3 + pr.i) * 0.3 : 0); pr.g.rotation.y = pr.ry + Math.sin(s * 0.8 + pr.i) * (AIR[pr.t] ? 0.25 : 0.06); pr.halo.material.opacity = 0.35 + Math.sin(s * 2.4 + pr.i) * 0.15; }   // ここが開く、と分かるように光がゆっくり明滅する
      if (curI !== stage && k <= 0.02) { curI = stage; if (rig) { rig.g.visible = false; rig = null; } if (curI >= 0) { const [t] = skinOf(curI); rig = rigs[t] || (rigs[t] = mkFrame(t, 0xffffff, 0x17386e, true)); if (!rig.g.parent) sc2.add(rig.g); rig.tint(edge); rig.mB.color.set(fill); } }
      const on = want && curI === stage;
      k = reduce ? (on ? 1 : 0) : clamp(k + dt * (on ? 1 / 1.15 : -1 / 0.42));
      if (cb) cb(curI, k);
      cardZoom = 0;
      if (curI < 0 || k <= 0 || !rect || !rig) { if (rig) rig.g.visible = false; if (shown) { shown = false; r2.clear(); } return; }
      rig.g.visible = true; shown = true; camera.updateMatrixWorld();
      const hh = D * Math.tan(camera.fov * Math.PI / 360), hw = hh * camera.aspect, W = innerWidth, H = innerHeight;
      const w = rect.w / W * 2 * hw, h = rect.h / H * 2 * hh;
      pT.set(((rect.x + rect.w / 2) / W * 2 - 1) * hw, (1 - (rect.y + rect.h / 2) / H * 2) * hh, -D); camera.localToWorld(pT);
      const [, sd, go] = skinOf(curI), ry0 = propPos(curI, pS), kf = ez(clamp(k / 0.6)), ks = clamp((k - 0.3) / 0.7), e = ez(ks), R = rig.g;
      R.position.lerpVectors(pS, pT, kf); R.scale.setScalar(1 + (S0 - 1) * (1 - kf));
      eu.set(0, ry0, 0); qS.setFromEuler(eu); R.quaternion.copy(qS).slerp(camera.quaternion, kf);
      let sw = e, sh = e, rx = 0, ry = 0, rz = 0, off = 0, lift = 0, side = 0;
      const arc = Math.sin(Math.PI * kf);
      if (go === 'hop' || go === 'hop2') { lift = Math.abs(Math.sin(kf * Math.PI * (go === 'hop' ? 3 : 2))) * 1.1 * (1 - kf); sw = ez(clamp(ks / 0.55)); sh = ez(clamp((ks - 0.45) / 0.55)); if (go === 'hop2') { sh = ez(clamp(ks / 0.5)); sw = ez(clamp((ks - 0.4) / 0.6)); } }   // 看板がぴょんぴょんはねて来て、開く
      else if (go === 'unroll') { sw = ez(clamp(ks / 0.3)); sh = ez(clamp((ks - 0.22) / 0.78)); lift = (h - (H0 + (h - H0) * sh)) / 2 * ez(clamp(k / 0.5)); }   // 巻物が上からほどけていく
      else if (go === 'zoom') { cardZoom = Math.sin(Math.PI * clamp(k / 0.8)) * 24; sw = sh = ez(clamp(ks / 0.6)); }                                             // モニターへカメラがぐっと寄る
      else if (go === 'flip') { ry = (1 - bk(ks)) * Math.PI * 0.95; sw = sh = ez(clamp(ks / 0.5)); side = sd * arc * 1.6; }                                    // スマホがくるっと返って、こちらを向く
      else if (go === 'rise') { lift = -(1 - bk(ks)) * 3.4 + arc * 0.6; sw = ez(clamp(ks / 0.4)); sh = ez(clamp((ks - 0.2) / 0.8)); }                           // 盾が下からせり上がる
      else if (go === 'lid') { rx = (1 - e) * Math.PI * 1.5; sw = ez(clamp(ks / 0.4)); sh = ez(clamp((ks - 0.35) / 0.65)); }                                    // 道具箱のふたが開く
      else if (go === 'power') { sw = ez(clamp(ks / 0.35)); sh = 0.03 + 0.97 * ez(clamp((ks - 0.4) / 0.5)); }                                                    // 電源が入る（横一本の線から画面になる）
      else if (go === 'drop') { lift = (1 - bk(ks)) * 5; sw = ez(clamp(ks / 0.4)); sh = ez(clamp((ks - 0.3) / 0.7)); rz = Math.sin(ks * 9) * (1 - ks) * 0.12; }   // 垂れ幕が上から下りて、ゆれる
      else if (go === 'slide') { side = sd * (1 - bk(ks)) * 4.2 + sd * arc * 0.8; sw = sh = ez(clamp(ks / 0.45)); rz = -sd * (1 - e) * 0.12; }                  // 黒板が横からすべってくる
      else if (go === 'page') { ry = -(1 - bk(ks)) * Math.PI * 0.6; sw = ez(clamp((ks - 0.15) / 0.6)); sh = ez(clamp(ks / 0.4)); }                               // 本の表紙がひらく
      else if (go === 'swing') { lift = (1 - ez(clamp(ks / 0.6))) * 3; rz = Math.sin(ks * 11) * (1 - ks) * 0.3; sw = sh = ez(clamp(ks / 0.5)); }                // 表札が下りてきて、ゆれて止まる
      else { const b = clamp(bk(clamp(ks / 0.8)), 0, 1.2); sw = sh = b; }                                                                                        // 吹き出しがぽんとふくらむ
      eu.set(rx, ry, rz); qX.setFromEuler(eu); R.quaternion.multiply(qX);
      if (lift || side) { v3.set(side, lift, 0).applyQuaternion(camera.quaternion); R.position.add(v3); }
      const cw = W0 + (w - W0) * sw, ch = H0 + (h - H0) * sh, dp = DP + (0.3 - DP) * (1 - e);
      rig.upd(cw, ch, dp, off, dp / 2 * e); rig.mB.opacity = ez(clamp((k - 0.5) / 0.4)) * 0.96;
      v3.set(-0.5, 0.9, 1).applyQuaternion(camera.quaternion); d2.position.copy(R.position).add(v3); d2.target.position.copy(R.position); d2.target.updateMatrixWorld();
      r2.render(sc2, camera);
    }
    return { init, set, tick, onK(f) { cb = f; } };
  })();
  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (reduce) { cur = target; now = 0; }
    else cur += (target - cur) * (1 - Math.exp(-dt * 3.4));
    doorP += (doorT - doorP) * (1 - Math.exp(-dt * 5)); if (mT0) { const q = clamp((performance.now() - mT0) / 3000); mFly = 1 - q * q * (3 - 2 * q); if (q >= 1) { mT0 = 0; mFly = 0; } } if (flyT0) { const q = clamp((now - flyT0) / 2300); fly = Math.pow(1 - q, 3); if (q >= 1) { flyT0 = 0; fly = 0; } }
    gateP += (gateT - gateP) * (1 - Math.exp(-dt * 7)); if (gateCtl) gateCtl(gateP); if (heroCtl) heroCtl(gateP);
    if (doorCtl) doorCtl(doorP, now); if (stepCtl) stepCtl(stepK, now);
    place(cur, now);
    card.tick(dt, now);
    if (!reduce) {
      const s = now / 1000;
      for (const l of live) {
        if (l.g && !l.g.visible) continue; const o = l.o, u = s + l.ph;
        if (l.bob) o.position.y = l.y + Math.sin(u * 0.9) * l.bob * 0.5;
        if (l.spin) { o.rotation.x += dt * l.spin; o.rotation.y += dt * l.spin * 0.7; }
        if (l.spinY) o.rotation.y += dt * l.spinY;
        if (l.spinZ) o.rotation.z += dt * l.spinZ;
        if (l.sway) o.rotation.y = Math.sin(u * 0.8) * l.sway;
        if (l.wave) o.rotation.y = Math.sin(u * 2.2) * 0.22;
        if (l.pulse) o.scale.setScalar(1 + Math.sin(u * 2.4) * 0.07);
        if (l.flap) o.rotation.z = Math.sin(u * 3) * 0.2;
        if (l.swing) o.rotation.z = l.base + Math.sin(u * 4) * l.swing;
        if (l.hop) o.position.y = l.y + Math.abs(Math.sin(u * l.hop)) * 0.55;
        if (l.stamp) o.position.y = l.y - Math.pow(Math.abs(Math.sin(u * l.stamp)), 4) * 0.95;
        if (l.nodz) o.rotation.z = Math.sin(u * 1.6) * 0.08;
        if (l.tilt) o.rotation.z = Math.sin(u * 0.9) * l.tilt;
        if (l.go) { const q = (u * l.go) % 1, a = l.a, b = l.b; o.position.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * (l.arc || 0), a[2] + (b[2] - a[2]) * q); if (l.fade) o.scale.setScalar(l.fade * (0.15 + Math.sin(q * Math.PI) * 0.85)); }
        if (l.along) l.along.getPointAt((u * l.sp) % 1, o.position);
        if (l.flapS) o.rotation.z = Math.sin(u * 7) * 0.45 * l.flapS;
        if (l.fly) { o.position.x += dt * l.fly * 1.2; if (o.position.x > 20) o.position.x = -20; }
      }
      for (const [tg, f] of ticks) if (tg.visible) f(s, dt);
      dust.position.y = Math.sin(s / 4) * 1.2;
    }
    glowK.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
    if (!api.hold || !drawn) { renderer.render(scene, camera); drawn = true; }   // 幕開けの間は描きつづけない（コードを打つ動きを止めないため）
    raf = requestAnimationFrame(frame);
  }
  function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  resize(); place(0, last); raf = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) { last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); });
  api = { hold: false, runAhead() { popT0 = 0; runLock = true; runT0 = performance.now(); backT0 = 0; gateT = 1; for (const m of names) if (charas[m]) charas[m].ran = 0; }, popWait() { popT0 = -1; }, popOut(pts) { popPts = pts || {}; popT0 = performance.now(); for (const n of names) if (charas[n]) charas[n].puf = 0; }, muralHold() { mFly = 1; mT0 = 0; fly = 0; flyT0 = 0; }, muralFly() { mFly = 1; mT0 = performance.now(); fly = 0; flyT0 = 0; }, guideWait() { gWait = true; }, guideJump() { gWait = false; gJump = performance.now(); }, initCards: card.init, setCard: card.set, onCard: card.onK, setTarget(t) { target = clamp(t); }, jump(t) { target = cur = clamp(t); }, resize, stageT: (i) => i / (STAGES.length - 1), setDoor(p) { doorT = clamp(p); if (reduce) doorP = doorT; }, setStep(k) { stepK = k; }, pick(cx, cy) { const r = renderer.domElement.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); for (const h of ray.intersectObjects(scene.children, true)) { for (let o = h.object; o; o = o.parent) { if (o.visible === false) break; if (o.userData.href) return o.userData.href; } } return ''; }, flyPrep() { if (!reduce) fly = 1; }, introHide: false, introShown: {}, showHero(i) { if (!api.introShown[names[i]]) api.introShown[names[i]] = performance.now(); },
    // 最初の舞台に立つキャラの、画面上の足もとの位置と背の高さ（CSS ピクセル）。まだ読みこめていなければ null
    screenOf(i) { const c = charas[names[i]]; if (!c || fly > 0.6) return null; const r = renderer.domElement.getBoundingClientRect(), a = new THREE.Vector3().copy(c.root.position).project(camera), b = new THREE.Vector3().copy(c.root.position); b.y += CH * HERO.sc; b.project(camera); if (a.z > 1 || a.z < -1) return null; return { x: r.left + (a.x + 1) / 2 * r.width, y: r.top + (1 - a.y) / 2 * r.height, h: Math.abs(b.y - a.y) / 2 * r.height }; }, flyIn() { if (fly > 0) flyT0 = performance.now(); } };
  if (/[?&]dbg\b/.test(location.search)) window.__journey = { THREE, scene, camera, renderer, groups, place, api };   // 確認用
  return api;
}
