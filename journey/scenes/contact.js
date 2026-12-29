// お問い合わせ: 「気軽に話しに来られる、あたたかい場所」。夜の道の右に、明かりのついた小さな相談窓口（戸が開いていて、窓の中で3人が机をかこんでいる）。
// 左に赤い丸ポスト、道の先に LINE のやりとりを映した大きなスマホ。スマホと窓口から手紙がポストへ飛びこみ、紙飛行機が点線の尾を引いて空を回る。道の上には電球と小旗の綱
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。道（x=0 のまわり）と、そのすぐわきは5人が立つので空けておく
export default function (g, kit) {
  const { THREE, M, Gl, Sm, put, box, rbox, anim, rnd, sign, WOOD, TILE, GRAN, PLAST, INK, WHITE, STEEL, scatter, ext, rod, cv, glow, tree, stripe, heartG } = kit;
  for (let i = 0; i < 98; i++) rnd();   // 前の作りが使っていた乱数の回数に合わせる（ここより後の場面の並びを変えないため）
  let sd = 20261229; const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  const mob = kit.mobile, PI = Math.PI, RB = rbox(1, 1, 1, 0.1).constructor;
  // ---- 面の数をおさえた形 ----
  const rb = (w, h, d, r = 0.06, s = 1) => new RB(w, h, d, s, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const C = (a, b, h, s = 12, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), S = (r, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h), To = (r, t, s = 20, ts = 6, arc = PI * 2) => new THREE.TorusGeometry(r, t, ts, s, arc);
  const L = (pts, seg = 20) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  const G = (p, x = 0, y = 0, z = 0, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q; };
  const pl = (c, r = 0.55) => M(c, { roughness: r }), mt = (c) => M(c, { roughness: 0.35, metalness: 0.6 });
  const FONT = (px) => `900 ${px}px "Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif`;
  const picM = (t, o) => new THREE.MeshBasicMaterial({ map: t, toneMapped: false, ...o });
  const v = new THREE.Vector3(), toG = (p, x, y, z) => { p.updateWorldMatrix(true, false); v.set(x, y, z).applyMatrix4(p.matrixWorld); g.worldToLocal(v); return [v.x, v.y, v.z]; };
  g.updateMatrixWorld(true);

  // ---- まとめ役: 動かない部品を、色を頂点に焼きこんで少ない立体にまとめる（絵のある材質は、材質ごとに1つ）。warm = 室内（あたたかい色がのり、屋根の影を受けない） ----
  const moving = new Set(), mv = (o) => { moving.add(o); return o; };
  const VM = { vs: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), vm: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.7 }), vb: new THREE.MeshBasicMaterial({ vertexColors: true }), vw: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, emissive: 0xffa850, emissiveIntensity: 0.1 }) };
  const fuse = (list, inv, vc) => { let nv = 0, ni = 0; for (const o of list) { const q = o.geometry; nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ext2 = new Float32Array(nv * (vc ? 3 : 2)), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), mx = new THREE.Matrix4(), nm = new THREE.Matrix3(), w = new THREE.Vector3(); let pv = 0, pi = 0;
    for (const o of list) { const q = o.geometry, A = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, c = o.material.color, n = A.count; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
      for (let i = 0; i < n; i++) { const k = (pv + i) * 3; w.fromBufferAttribute(A, i).applyMatrix4(mx); pos[k] = w.x; pos[k + 1] = w.y; pos[k + 2] = w.z; w.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[k] = w.x; nor[k + 1] = w.y; nor[k + 2] = w.z;
        if (vc) { ext2[k] = c.r; ext2[k + 1] = c.g; ext2[k + 2] = c.b; } else { ext2[(pv + i) * 2] = U.getX(i); ext2[(pv + i) * 2 + 1] = U.getY(i); } }
      if (q.index) { const ia = q.index.array; for (let i = 0; i < ia.length; i++) idx[pi++] = ia[i] + pv; } else for (let i = 0; i < n; i++) idx[pi++] = pv + i; pv += n; o.parent.remove(o); }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute(vc ? 'color' : 'uv', new THREE.BufferAttribute(ext2, vc ? 3 : 2)); bg.setIndex(new THREE.BufferAttribute(idx, 1)); return bg; };
  const bake = (root, warm = false) => { root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map();
    const walk = (o) => { for (const c of [...o.children]) { if (moving.has(c)) { bake(c, warm); continue; } if (c.userData.warm && !warm) { bake(c, true); continue; }
      const m = c.material; if (c.isMesh && !c.isInstancedMesh && !c.children.length && m && !Array.isArray(m) && !m.transparent && c.geometry.attributes.normal) { let key = null;
        if (m.side !== THREE.FrontSide && !m.map) key = null; else if (m.map || m.emissiveMap) { if ((m.isMeshStandardMaterial || m.isMeshBasicMaterial) && c.geometry.attributes.uv) key = m; }
        else if (m.isMeshStandardMaterial && !(m.emissiveIntensity && m.emissive.getHex())) key = warm ? 'vw' : m.metalness >= 0.3 ? 'vm' : 'vs';
        else if (m.isMeshBasicMaterial && m.toneMapped && m.fog) key = 'vb';
        if (key) { if (!by.has(key)) by.set(key, []); by.get(key).push(c); continue; } }
      walk(c); } }; walk(root);
    by.forEach((list, key) => { const str = typeof key === 'string'; if (!str && list.length < 2) return; const m = new THREE.Mesh(fuse(list, inv, str), str ? VM[key] : key); m.castShadow = key !== 'vb' && key !== 'vw'; m.receiveShadow = key !== 'vb' && key !== 'vw'; root.add(m); }); };
  // 色つきの小さな部品を1つの形にする（何個も並べて飛ばす手紙など）。parts = [[形, 色, x, y, z, 回転]]
  const fused = (parts) => { const t = new THREE.Group(); parts.forEach(([geo, c, x = 0, y = 0, z = 0, r]) => { const m = new THREE.Mesh(geo, pl(c)); m.position.set(x, y, z); if (r) m.rotation.set(r[0], r[1], r[2]); t.add(m); }); t.updateMatrixWorld(true); return fuse([...t.children], new THREE.Matrix4(), true); };

  // ---- 道の位置（道が曲がっていても、道から決まった距離に置けるように） ----
  const tab = []; { const o = { x: 0, z: 0 }; for (let u = -40; u <= 90; u += 2) { kit.onPath(g.userData.s + u, 0, o); v.set(o.x, 0, o.z); g.worldToLocal(v); tab.push([v.z, v.x]); } }
  const roadX = (z) => tab.reduce((b, t) => (Math.abs(t[0] - z) < Math.abs(b[0] - z) ? t : b))[1];

  // ---- 絵（canvas に描く） ----
  const rr = (x, a, b, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const txt = (x, s, a, b, px, c, al = 'center') => { x.font = FONT(px); x.textAlign = al; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(s, a, b); };
  const tChat = cv(512, 1088, (x) => { x.fillStyle = '#12151f'; x.fillRect(0, 0, 512, 1088); x.save(); x.beginPath(); x.roundRect(0, 0, 512, 1088, 60); x.clip(); x.fillStyle = '#9dbce0'; x.fillRect(0, 0, 512, 1088);
    x.fillStyle = '#06c755'; x.fillRect(0, 0, 512, 168); rr(x, 176, 16, 160, 34, 17, '#12151f'); txt(x, '無料相談', 256, 108, 70, '#ffffff');
    const say = (s, y, mine) => { x.font = FONT(47); const w = x.measureText(s).width + 64, a = mine ? 488 - w : 118; rr(x, a, y, w, 104, 44, mine ? '#8de055' : '#ffffff'); x.beginPath(); if (mine) { x.moveTo(488, y + 20); x.lineTo(506, y + 10); x.lineTo(480, y + 52); } else { x.moveTo(118, y + 20); x.lineTo(100, y + 10); x.lineTo(126, y + 52); } x.fill(); txt(x, s, a + w / 2, y + 55, 47, '#1c2434');
      if (!mine) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(56, y + 44, 40, 0, 7); x.fill(); x.fillStyle = '#ffb24a'; x.beginPath(); x.arc(56, y + 36, 16, 0, 7); x.fill(); x.beginPath(); x.arc(56, y + 82, 30, PI, 0); x.fill(); } };
    say('相談できますか', 214, false); say('はい、無料です', 376, true); say('お願いします', 538, false); say('ぜひどうぞ', 700, true);
    rr(x, 118, 846, 170, 88, 44, '#ffffff'); for (let i = 0; i < 3; i++) { x.fillStyle = '#8a93a8'; x.beginPath(); x.arc(162 + i * 41, 890, 13, 0, 7); x.fill(); }
    x.fillStyle = '#f4f6fa'; x.fillRect(0, 966, 512, 122); rr(x, 26, 990, 360, 66, 33, '#dfe4ee'); x.fillStyle = '#06c755'; x.beginPath(); x.arc(442, 1023, 36, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(426, 1004); x.lineTo(464, 1023); x.lineTo(426, 1042); x.fill(); x.restore(); });
  const tPlate = cv(256, 176, (x) => { x.fillStyle = '#fbf8ee'; x.fillRect(0, 0, 256, 176); x.fillStyle = '#d8281f'; x.fillRect(0, 0, 256, 50); txt(x, '〒', 36, 27, 40, '#ffffff'); txt(x, '郵便', 150, 27, 34, '#ffffff'); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#eef0f4' : '#ffffff'; x.fillRect(10, 60 + i * 27, 236, 25); x.fillStyle = '#d8281f'; x.fillRect(18, 68 + i * 27, 26, 9); x.fillStyle = '#6a7284'; x.fillRect(58, 68 + i * 27, 70 + (i * 37) % 50, 9); x.fillRect(190, 68 + i * 27, 44, 9); } });
  const tMat = cv(256, 144, (x) => { x.fillStyle = '#9a5630'; x.fillRect(0, 0, 256, 144); x.strokeStyle = '#f6deb0'; x.lineWidth = 7; x.strokeRect(14, 14, 228, 116); txt(x, 'ようこそ', 128, 76, 50, '#f6deb0'); });
  const tBoard = cv(256, 384, (x) => { x.fillStyle = '#27473a'; x.fillRect(0, 0, 256, 384); txt(x, '無料', 128, 86, 100, '#ffe9a0'); txt(x, '相談', 128, 196, 100, '#ffffff'); x.strokeStyle = '#ff9ab0'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(36, 262); x.quadraticCurveTo(82, 242, 128, 262); x.quadraticCurveTo(174, 282, 220, 262); x.stroke();
    x.strokeStyle = '#ffffff'; x.lineWidth = 7; x.beginPath(); x.roundRect(40, 296, 96, 56, 22); x.stroke(); for (let i = 0; i < 3; i++) { x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(66 + i * 22, 324, 6, 0, 7); x.fill(); } x.beginPath(); x.moveTo(158, 324); x.lineTo(218, 324); x.moveTo(198, 304); x.lineTo(218, 324); x.lineTo(198, 344); x.stroke(); });
  const tRound = cv(256, 256, (x) => { x.fillStyle = '#ff8a3c'; x.fillRect(0, 0, 256, 256); rr(x, 56, 70, 144, 96, 40, '#ffffff'); x.beginPath(); x.moveTo(92, 160); x.lineTo(84, 198); x.lineTo(128, 162); x.fill(); for (let i = 0; i < 3; i++) { x.fillStyle = '#ff8a3c'; x.beginPath(); x.arc(94 + i * 34, 118, 12, 0, 7); x.fill(); } });
  const radial = (list) => cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); list.forEach(([t, c]) => gr.addColorStop(t, c)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const lightT = radial([[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,.45)'], [1, 'rgba(255,255,255,0)']]);

  // ---- 材質 ----
  const wd = WOOD(1, 1, 0x8a5a34), wl = WOOD(2, 1, 0xd8a868), plast = PLAST(2, 1), paveM = GRAN(5, 4, 0xd8cfc0), stoneM = GRAN(2, 1, 0xb8b4ac), leafM = M(0x3f8c4a, { tex: ['leaves', 1, 1], roughness: 1 });
  const RED = M(0xd8281f, { roughness: 0.32, metalness: 0.15 }), RED2 = M(0x9c1c16, { roughness: 0.4 }), IRON = M(0x30364f, { roughness: 0.4, metalness: 0.7 }), CREAM = pl(0xf2e6d0, 0.8), TEAL = pl(0x2a7480, 0.45), WARM = Gl(0xffe2a0), BRASS = M(0xd8a848, { roughness: 0.3, metalness: 0.8 });
  const spills = [], bulbs = [], flags = [], hedge = [];   // 地面の明かり・電球・小旗・生け垣（最後にまとめて置く）

  // ---- 部品 ----
  // 街灯: 台・柱・くるりと曲がった腕・六角の灯り。ty = 灯りの高さ
  const lamp = (p, x, z, h = 5, ry = 0) => { const q = G(p, x, 0, z, ry); put(q, C(0.34, 0.44, 0.3, 10), IRON, 0, 0.15, 0); put(q, C(0.2, 0.3, 0.6, 10), IRON, 0, 0.6, 0); put(q, C(0.08, 0.11, h - 0.9, 8), IRON, 0, 0.9 + (h - 0.9) / 2, 0); for (const y of [1.0, h * 0.55, h - 0.1]) put(q, To(0.13, 0.04, 10, 5), BRASS, 0, y, 0, [PI / 2, 0, 0]);
    put(q, To(0.45, 0.035, 12, 5, PI), IRON, 0.45, h, 0); put(q, To(0.16, 0.025, 10, 5, PI * 1.5), IRON, 0.3, h + 0.02, 0, [0, 0, PI * 0.7]); put(q, S(0.1, 8, 6), BRASS, 0, h + 0.05, 0);
    const y = h - 0.42; put(q, C(0.04, 0.3, 0.2, 6), IRON, 0.9, y + 0.36, 0); put(q, C(0.27, 0.19, 0.46, 6), WARM, 0.9, y, 0); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6; rod(q, IRON, [0.9 + Math.cos(a) * 0.275, y + 0.24, Math.sin(a) * 0.275], [0.9 + Math.cos(a) * 0.195, y - 0.24, Math.sin(a) * 0.195], 0.018, 0.018, 4); } put(q, C(0.2, 0.06, 0.1, 6), IRON, 0.9, y - 0.28, 0); put(q, S(0.05, 6, 4), BRASS, 0.9, y - 0.36, 0);
    glow(q, 0.9, y, 0, 2.6, 0xffc070, 0.6); spills.push([...toG(q, 0.9, 0.2, 0), 0, 0, 0, 7.5]); return q; };
  // 長いす: すのこの座と背・鉄の脚とひじかけ
  const bench = (p, x, y, z, ry) => { const q = G(p, x, y, z, ry); for (let i = 0; i < 4; i++) put(q, rb(2.8, 0.08, 0.2, 0.03), wl, 0, 0.92, -0.33 + i * 0.24); for (let i = 0; i < 3; i++) put(q, rb(2.8, 0.2, 0.08, 0.03), wl, 0, 1.25 + i * 0.3, -0.52 - i * 0.05);
    for (const s of [-1, 1]) { put(q, rb(0.1, 0.9, 0.1, 0.03), IRON, s * 1.25, 0.45, 0.36); rod(q, IRON, [s * 1.25, 0, -0.46], [s * 1.25, 2.02, -0.66], 0.055, 0.055, 6); put(q, rb(0.1, 0.08, 0.9, 0.03), IRON, s * 1.25, 0.84, -0.05); put(q, rb(0.12, 0.08, 0.86, 0.03), wd, s * 1.25, 1.34, -0.1); put(q, To(0.2, 0.035, 10, 5, PI), IRON, s * 1.25, 1.14, 0.3, [0, PI / 2, 0]); } return q; };
  // 花の鉢: 素焼きの鉢・丸い葉・花
  const pot = (p, x, y, z, s = 1, c = 0xff7aa8, tall = 0) => { const q = G(p, x, y, z); q.scale.setScalar(s); put(q, L([[0.01, 0], [0.34, 0], [0.5, 0.7], [0.56, 0.72], [0.56, 0.84], [0.44, 0.84], [0.42, 0.7], [0.01, 0.7]], 12), pl(0xb8623c, 0.8));
    if (tall) { put(q, C(0.05, 0.07, tall, 6), wd, 0, 0.7 + tall / 2, 0); put(q, S(0.62, 10, 8), leafM, 0, 0.9 + tall, 0); put(q, S(0.4, 8, 6), leafM, 0, 1.55 + tall, 0); } else put(q, S(0.5, 10, 7), leafM, 0, 0.95, 0).scale.y = 0.75;
    for (let k = 0; k < 7; k++) { const a = k * 0.9, r = tall ? 0.6 : 0.38; put(q, S(0.11, 6, 4), pl(k % 3 ? c : 0xffe27a), Math.cos(a) * r, (tall ? 0.9 + tall : 1.12) + ((k * 7) % 5) * 0.06 - (tall ? 0.1 : 0), Math.sin(a) * r); } return q; };
  // 人（こまの形）: 体・頭・髪
  const person = (p, x, y, z, ry, shirt, hair, s = 1) => { const q = G(p, x, y, z, ry); q.scale.setScalar(s); put(q, L([[0.01, 0], [0.5, 0], [0.46, 0.5], [0.3, 1.3], [0.01, 1.42]], 12), pl(shirt, 0.7)); put(q, S(0.4, 14, 10), pl(0xf6cfa6, 0.6), 0, 1.76, 0); put(q, new THREE.SphereGeometry(0.43, 14, 8, 0, PI * 2, 0, 1.45), pl(hair), 0, 1.8, -0.05, [-0.3, 0, 0]); for (const d of [-1, 1]) put(q, S(0.05, 6, 4), INK, d * 0.14, 1.78, 0.37); return q; };
  // ふきだしの形（角の丸い四角に、しっぽ）
  const bubbleG = (w, h, r, tx, td, depth = 0.24) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); if (td) { s.lineTo(tx - 0.28, -b); s.lineTo(tx + td * 0.42, -b - 0.62); s.lineTo(tx + 0.28, -b); } s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, PI / 2, PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, PI, PI * 1.5);
    const q = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 5 }); q.translate(0, 0, -depth / 2); return q; };
  // 綱（たるんだ線）に電球と小旗をならべる。a・b は g の中の位置
  const garland = (a, b, sag, n, pennant = true) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
    const cu = new THREE.CatmullRomCurve3(pts), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]); put(g, new THREE.TubeGeometry(cu, 20, 0.03, 4, false), INK);
    for (let i = 0; i < n; i++) { const p = cu.getPointAt((i + 0.5) / n); bulbs.push([p.x, p.y - 0.2, p.z]); if (pennant && i) { const q = cu.getPointAt(i / n); flags.push([q.x, q.y - 0.04, q.z, yaw, flags.length]); } } };

  // ============ 1. 赤い丸ポスト（左） ============
  const PBs = 1.15, PB = G(g, -9.8, 0, -6, 0.27); PB.scale.setScalar(PBs);
  { // 石の台・すその帯・胴・かさ・てっぺんのつまみ
    put(PB, L([[0.01, 0], [2.6, 0], [2.6, 0.3], [2.42, 0.42], [2.42, 0.72], [2.2, 0.84], [0.01, 0.84]], 28), stoneM);
    put(PB, L([[1.8, 0.84], [1.8, 1.06], [1.66, 1.2], [1.6, 1.58], [1.52, 1.66]], 28), pl(0x3a2226, 0.5));
    put(PB, L([[1.5, 1.6], [1.5, 2.1], [1.58, 2.17], [1.58, 2.36], [1.5, 2.43], [1.5, 5.7], [1.58, 5.77], [1.58, 5.96], [1.5, 6.03], [1.5, 6.16], [1.96, 6.3], [2.0, 6.4], [2.0, 6.52], [1.9, 6.64], [1.62, 6.96], [1.05, 7.26], [0.42, 7.42], [0.01, 7.45]], 32), RED);
    put(PB, L([[0.01, 7.42], [0.32, 7.44], [0.22, 7.58], [0.38, 7.74], [0.34, 7.92], [0.16, 8.02], [0.01, 8.04]], 14), RED); put(PB, To(1.97, 0.05, 32, 5), RED2, 0, 6.3, 0, [PI / 2, 0, 0]);
    // びょう（帯の上にぐるり）
    for (const y of [2.265, 5.865]) for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + 0.17; put(PB, S(0.06, 6, 4), RED2, Math.cos(a) * 1.59, y, Math.sin(a) * 1.59); }
    for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; put(PB, S(0.05, 6, 4), RED2, Math.cos(a) * 1.99, 6.46, Math.sin(a) * 1.99); }
    // 差し入れ口: 黒い口・ひさし・ほお・金のふち・ゆれるふた
    put(PB, rb(2.1, 0.86, 0.5, 0.08), RED, 0, 5.02, 1.3); put(PB, box(1.72, 0.3, 0.2), M(0x140808, { roughness: 0.4 }), 0, 5.0, 1.47); put(PB, rb(2.4, 0.13, 0.78, 0.05), RED, 0, 5.47, 1.5, [0.22, 0, 0]); for (const s of [-1, 1]) put(PB, rb(0.13, 0.72, 0.6, 0.04), RED, s * 1.1, 5.12, 1.42);
    for (const y of [4.82, 5.18]) put(PB, box(1.8, 0.05, 0.05), BRASS, 0, y, 1.57); for (const s of [-1, 1]) put(PB, box(0.05, 0.4, 0.05), BRASS, s * 0.9, 5.0, 1.57);
    // 取集の時刻の札・〒のしるし
    put(PB, rb(1.3, 0.92, 0.22, 0.04), WHITE, 0, 4.02, 1.42); put(PB, new THREE.PlaneGeometry(1.2, 0.82), picM(tPlate), 0, 4.02, 1.535); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(PB, S(0.035, 6, 4), BRASS, sx * 0.58, 4.02 + sy * 0.39, 1.54);
    // 取り出し口のとびら: 枠・へこみ・かぎ穴・取っ手・ちょうつがい
    put(PB, rb(1.46, 1.62, 0.3, 0.06), RED, 0, 2.76, 1.37); put(PB, rb(1.2, 1.36, 0.06, 0.04), M(0xb8201a, { roughness: 0.35 }), 0, 2.76, 1.53); put(PB, rb(0.9, 0.5, 0.05, 0.03), RED, 0, 3.08, 1.57); put(PB, rb(0.9, 0.5, 0.05, 0.03), RED, 0, 2.44, 1.57);
    put(PB, C(0.11, 0.11, 0.05, 12), BRASS, 0.42, 2.76, 1.585, [PI / 2, 0, 0]); put(PB, box(0.03, 0.09, 0.02), INK, 0.42, 2.75, 1.615); put(PB, To(0.1, 0.022, 10, 5), BRASS, 0.42, 2.56, 1.6, [0.25, 0, 0]); for (const y of [2.2, 3.32]) put(PB, C(0.05, 0.05, 0.26, 8), BRASS, -0.74, y, 1.52);
    // 足もと: ふみ石の輪・花の鉢
    for (let i = 0; i < 13; i++) { const a = -0.4 + i / 12 * (PI + 0.8); put(PB, C(0.42 + (i % 3) * 0.06, 0.46 + (i % 3) * 0.06, 0.1, 9), stoneM, Math.cos(a) * 3.35, 0.05, Math.sin(a) * 3.35, [0, i, 0]); }
    pot(PB, -2.9, 0, 1.9, 1.05, 0xff7aa8); pot(PB, 3.0, 0, 1.3, 0.9, 0xffffff); pot(PB, 3.4, 0, -0.4, 1.2, 0xffb24a, 0.9);
    glow(PB, 0, 5.0, 2.0, 3.2, 0xffd9a0, 0.5); spills.push([...toG(PB, 0, 0.2, 1.5), 0, 0, 0, 13]); }
  const flap = mv(G(PB, 0, 5.16, 1.6)); put(flap, rb(1.7, 0.3, 0.035, 0.015), BRASS, 0, -0.15, 0); put(flap, box(0.5, 0.05, 0.02), RED2, 0, -0.2, 0.025);
  if (mob) lamp(g, -6.8, -2.2, 5.4, 2.2); else lamp(g, -13.8, -8.5, 5.4, 0); bench(g, mob ? -15 : -14.8, 0, mob ? -3 : 1.6, 1.0);
  // 道しるべ（LINE・メール・相談）
  { const q = G(g, mob ? -8.6 : -12.3, 0, mob ? 3 : -0.5, 0.12); put(q, C(0.3, 0.38, 0.3, 10), stoneM, 0, 0.15, 0); put(q, C(0.1, 0.13, 4.6, 8), wd, 0, 2.5, 0); put(q, S(0.17, 8, 6), BRASS, 0, 4.86, 0);
    const R = ext([[-0.95, -0.3], [0.72, -0.3], [1.1, 0], [0.72, 0.3], [-0.95, 0.3]], 0.1), Lf = ext([[0.95, -0.3], [-0.72, -0.3], [-1.1, 0], [-0.72, 0.3], [0.95, 0.3]], 0.1);
    [['LINE', R, 0x06c755, 0.75, 4.2, -0.3], ['メール', Lf, 0x3a7bd8, -0.75, 3.45, 0.25], ['相談', R, 0xff8a3c, 0.75, 2.7, -0.12]].forEach(([s, geo, c, x, y, ry]) => { const b = G(q, 0, y, 0.12, ry); put(b, geo, pl(c, 0.5), x, 0, 0); const t = sign(s, { h: 0.5, color: '#ffffff', glow: '', font: FONT(190) }); t.position.set(x - Math.sign(x) * 0.1, 0, 0.07); b.add(t); }); }
  // 郵便の赤い自転車: 車輪とスポーク・フレーム・サドル・荷台の箱・手紙の入った前かご
  { const K = G(g, mob ? -12.6 : -15.2, 0, mob ? -9.8 : -2.2, mob ? 0.5 : 0.75), tire = pl(0x24242c, 0.8), fr = RED;
    for (const x of [-0.78, 0.78]) { put(K, To(0.56, 0.05, 20, 5), tire, x, 0.61, 0); put(K, To(0.5, 0.02, 20, 4), STEEL, x, 0.61, 0); put(K, C(0.06, 0.06, 0.16, 8), STEEL, x, 0.61, 0, [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) put(K, box(0.98, 0.015, 0.015), STEEL, x, 0.61, 0, [0, 0, i * PI / 4]); put(K, To(0.64, 0.03, 12, 4, PI * 0.6), fr, x, 0.61, 0, [0, 0, x < 0 ? PI * 0.35 : PI * 0.05]); }
    rod(K, fr, [-0.78, 0.61, 0], [-0.25, 0.62, 0], 0.035, 0.035, 6); rod(K, fr, [-0.25, 0.62, 0], [-0.42, 1.32, 0], 0.04, 0.04, 6); rod(K, fr, [-0.78, 0.61, 0], [-0.42, 1.25, 0], 0.03, 0.03, 6); rod(K, fr, [-0.25, 0.62, 0], [0.5, 1.28, 0], 0.045, 0.045, 6); rod(K, fr, [-0.4, 1.25, 0], [0.5, 1.28, 0], 0.04, 0.04, 6); rod(K, STEEL, [0.78, 0.61, 0], [0.45, 1.5, 0], 0.035, 0.035, 6);
    put(K, C(0.03, 0.03, 0.9, 6), STEEL, 0.43, 1.56, 0, [PI / 2, 0, 0]); for (const s of [-1, 1]) put(K, C(0.045, 0.045, 0.2, 6), tire, 0.43, 1.56, s * 0.42, [PI / 2, 0, 0]); put(K, rb(0.46, 0.1, 0.26, 0.04), pl(0x6a4424, 0.7), -0.46, 1.4, 0); put(K, C(0.09, 0.09, 0.05, 10), STEEL, -0.25, 0.62, 0.08, [PI / 2, 0, 0]); rod(K, STEEL, [-0.25, 0.62, 0.1], [-0.25, 0.42, 0.22], 0.02, 0.02, 4); rod(K, STEEL, [-0.5, 0.5, -0.1], [-0.72, 0.02, -0.3], 0.02, 0.02, 4);
    put(K, box(0.7, 0.04, 0.5), STEEL, -0.95, 1.2, 0); for (const s of [-1, 1]) rod(K, STEEL, [-0.78, 0.61, s * 0.08], [-1.15, 1.2, s * 0.2], 0.018, 0.018, 4); put(K, rb(0.66, 0.5, 0.56, 0.05), RED, -0.97, 1.47, 0); put(K, rb(0.7, 0.08, 0.6, 0.03), RED2, -0.97, 1.75, 0); for (const s of [-1, 1]) put(K, box(0.3, 0.2, 0.01), WHITE, -0.97, 1.5, s * 0.285);
    put(K, C(0.3, 0.24, 0.36, 10, true), M(0xb88a4a, { roughness: 0.9, side: THREE.DoubleSide }), 0.95, 1.4, 0); put(K, C(0.24, 0.24, 0.02, 10), pl(0xa87a3a, 0.9), 0.95, 1.23, 0); put(K, To(0.3, 0.025, 10, 4), pl(0x8a5a2a, 0.9), 0.95, 1.58, 0, [PI / 2, 0, 0]); [[-0.06, 0.3], [0.08, -0.2], [0.0, 0.05]].forEach(([dx, rz], i) => put(K, box(0.34, 0.26, 0.02), pl(i === 1 ? 0xffe9c0 : 0xfff6e2), 0.95 + dx, 1.56 + i * 0.03, (i - 1) * 0.07, [0, 0.2, rz])); }
  // うしろの生け垣と木
  for (let i = 0; i < 9; i++) { const a = 0.3 + i * 0.21; hedge.push([-9.8 - Math.cos(a) * 6.2, 0.7, -6 - Math.sin(a) * 6.2, 0, i, 0, 1 + (i % 3) * 0.15]); }
  tree(g, -18.5, -9, 1.25); tree(g, -15.5, -17.5, 1.05); tree(g, -21, 3, 1.1);

  // ============ 2. 相談窓口の小さな事務所（右） ============
  const OP = mob ? [11.3, -19, -0.42, 0.85] : [13.6, -9, -0.4, 1], OF = G(g, OP[0], 0, OP[1], OP[2]); OF.scale.setScalar(OP[3]);
  const Y0 = 0.16;   // 敷石の上の高さ
  { const W = G(OF, 0, Y0, 0);
    put(OF, rb(13.4, 0.16, 11.8, 0.05), paveM, 0.3, 0.08, -2.3);
    // 壁（前は、戸口と窓をあけて組む）・れんがの腰壁
    const wall = (x0, x1, y0, y1) => put(W, box(x1 - x0, y1 - y0, 0.3), plast, (x0 + x1) / 2, (y0 + y1) / 2, -0.15), brickW = M(0xffffff, { tex: ['brick', 3, 1], roughness: 0.9 }), brickN = M(0xffffff, { tex: ['brick', 1, 1], roughness: 0.9 });
    wall(-5.5, -4.3, 0, 5.6); wall(-4.3, -2.1, 3.9, 5.6); wall(-2.1, -0.9, 0, 5.6); wall(-0.9, 4.6, 0, 1.3); wall(-0.9, 4.6, 4.3, 5.6); wall(4.6, 5.5, 0, 5.6);
    for (const s of [-1, 1]) put(W, box(0.3, 5.6, 6.7), plast, s * 5.35, 2.8, -3.65); put(W, box(11, 5.6, 0.3), plast, 0, 2.8, -6.85);
    put(W, box(5.5, 1.26, 0.1), brickW, 1.85, 0.63, 0.04); [[-4.9, 1.2], [-1.5, 1.2], [5.05, 0.9]].forEach(([x, w]) => put(W, box(w, 1.26, 0.1), brickN, x, 0.63, 0.04));
    for (const s of [-1, 1]) put(W, rb(0.36, 5.7, 0.36, 0.04), wd, s * 5.5, 2.85, 0.02);
    // 屋根（かわら）・むね・妻の壁と丸窓・えんとつ
    const tile = TILE(5, 2, 0x4a5a86); put(W, box(12.6, 0.2, 4.95), tile, 0, 6.87, -1.38, [0.537, 0, 0]); put(W, box(12.6, 0.2, 4.95), tile, 0, 6.87, -5.62, [-0.537, 0, 0]); put(W, C(0.2, 0.2, 12.7, 8), IRON, 0, 8.16, -3.5, [0, 0, PI / 2]);
    for (const s of [-1, 1]) { put(W, ext([[-3.5, 0], [3.5, 0], [0, 2.1]], 0.3), CREAM, s * 5.35, 5.6, -3.5, [0, PI / 2, 0]); put(W, C(0.62, 0.62, 0.08, 16), WARM, s * 5.52, 6.35, -3.5, [0, 0, PI / 2]); put(W, To(0.62, 0.08, 16, 5), wd, s * 5.54, 6.35, -3.5, [0, PI / 2, 0]); for (let i = 0; i < 2; i++) put(W, box(0.06, i ? 1.2 : 0.06, i ? 0.06 : 1.2), wd, s * 5.57, 6.35, -3.5); }
    put(W, box(12.6, 0.26, 0.14), wd, 0, 5.52, 0.74); put(W, rb(1.0, 2.0, 1.0, 0.04), brickN, 3.6, 7.9, -5.0); put(W, rb(1.2, 0.2, 1.2, 0.04), stoneM, 3.6, 8.96, -5.0); put(W, C(0.3, 0.34, 0.3, 8), IRON, 3.6, 9.2, -5.0);
    for (let i = 0; i < 3; i++) { const s = put(W, S(0.36 + i * 0.16, 8, 6), Sm(0xfff0e0, 0.34 - i * 0.09), 3.6 + i * 0.3, 9.9 + i * 0.75, -5.0 + i * 0.1); anim(s, { bob: 0.5 }); }
    // 戸口: 木の枠・石段・開いた戸（ガラスと取っ手）
    for (const x of [-4.4, -2.0]) put(W, rb(0.22, 4.0, 0.42, 0.04), wd, x, 2.0, -0.08); put(W, rb(2.7, 0.22, 0.42, 0.04), wd, -3.2, 4.0, -0.08); put(W, rb(3.2, 0.2, 1.2, 0.05), stoneM, -3.2, 0.1, 0.62);
    { const D = G(W, -4.3, 0.24, 0.14, -1.0); put(D, rb(2.1, 3.72, 0.12, 0.04), TEAL, 1.05, 1.86, 0); for (const f of [-1, 1]) { put(D, rb(1.5, 1.5, 0.03, 0.03), pl(0xcfe8f0, 0.15), 1.05, 2.72, f * 0.065); put(D, rb(1.5, 1.0, 0.03, 0.03), pl(0x235f6a, 0.5), 1.05, 1.1, f * 0.065); put(D, rb(2.0, 0.34, 0.03, 0.02), BRASS, 1.05, 0.24, f * 0.065); put(D, C(0.035, 0.035, 0.7, 6), BRASS, 1.86, 1.95, f * 0.14); for (const y of [1.65, 2.25]) put(D, C(0.03, 0.03, 0.14, 6), BRASS, 1.86, y, f * 0.09, [PI / 2, 0, 0]); } for (const b of [-1, 1]) put(D, box(0.04, 1.5, 0.14), TEAL, 1.05 + b * 0.02, 2.72, 0); put(D, box(1.5, 0.04, 0.14), TEAL, 1.05, 2.72, 0); }
    // 窓: 木の枠・さん・ガラス・台・花箱
    put(W, rb(5.9, 0.2, 0.4, 0.04), wd, 1.85, 4.36, -0.06); put(W, rb(6.1, 0.16, 0.66, 0.04), wd, 1.85, 1.27, 0.12); for (const x of [-0.95, 4.65]) put(W, rb(0.2, 3.1, 0.4, 0.04), wd, x, 2.8, -0.06); put(W, box(0.1, 3.0, 0.14), wd, 1.85, 2.8, -0.08); put(W, box(5.5, 0.1, 0.14), wd, 1.85, 3.5, -0.08);
    put(W, new THREE.PlaneGeometry(5.5, 3.0), new THREE.MeshStandardMaterial({ color: 0xcfe6ff, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.4, depthWrite: false }), 1.85, 2.8, -0.1);
    put(W, rb(5.3, 0.46, 0.5, 0.05), wd, 1.85, 0.94, 0.42); for (let i = 0; i < 10; i++) put(W, S(0.3, 8, 6), leafM, -0.55 + i * 0.53, 1.24, 0.42 + (i % 2) * 0.08).scale.y = 0.7; for (let i = 0; i < 16; i++) put(W, S(0.1, 6, 4), pl([0xff7aa8, 0xffe27a, 0xffffff, 0xff9a4a][i % 4]), -0.6 + i * 0.33, 1.4 + (i % 3) * 0.07, 0.5 + (i % 2) * 0.14);
    // ひさし（しま模様の布・波形のすそ・ささえ）
    const aw = stripe('#ff8a3c', '#fff6e6', 8, 1); put(W, box(11.6, 0.08, 2.3), aw, 0, 4.95, 1.1, [0.38, 0, 0]); put(W, box(11.6, 0.36, 0.05), aw, 0, 4.37, 2.17);
    for (let k = 0; k < 16; k++) put(W, C(0.3, 0.3, 0.045, 12), pl(k % 2 ? 0xff8a3c : 0xfff6e6, 0.8), -5.8 + 0.725 * (k + 0.5), 4.2, 2.17, [PI / 2, 0, 0]); for (const s of [-1, 1]) rod(W, STEEL, [s * 5.6, 3.7, 0.05], [s * 5.6, 4.52, 2.1], 0.035, 0.035, 5);
    // 屋根の上の看板「無料相談」: 板・金のふち・電球の列
    { const B = G(W, 0, 6.72, 0.98); put(B, rb(7.2, 1.8, 0.26, 0.08), pl(0x1f2a52, 0.5)); for (const y of [-0.86, 0.86]) put(B, box(7.2, 0.09, 0.3), BRASS, 0, y, 0); for (const x of [-3.58, 3.58]) put(B, box(0.09, 1.8, 0.3), BRASS, x, 0, 0); for (const x of [-2.6, 2.6]) rod(B, IRON, [x, -0.9, -0.1], [x, -0.5, -1.3], 0.05, 0.05, 5);
      const t = sign('無料相談', { h: 1.5, color: '#fff3d0', glow: '#ff9a3c', font: FONT(200) }); t.position.set(0, 0.0, 0.15); B.add(t);
      const l = []; for (let i = 0; i < 15; i++) for (const y of [-0.72, 0.72]) l.push([-3.36 + i * 0.48, y, 0.15]); scatter(B, S(0.075, 6, 4), picM(null, { color: 0xffe9a0 }), l).castShadow = false; glow(B, 0, 0, 0.6, 7, 0xffb060, 0.3); }
    // かどの丸い看板（ふきだしのしるし・ゆれる）・戸のわきの灯り
    { rod(W, IRON, [-5.6, 5.0, 0.3], [-7.3, 5.0, 0.3], 0.05, 0.05, 6); put(W, To(0.3, 0.03, 10, 5, PI / 2), IRON, -5.7, 4.7, 0.3); put(W, S(0.08, 6, 4), BRASS, -7.34, 5.0, 0.3); const s = G(W, -6.55, 4.96, 0.3); for (const x of [-0.4, 0.4]) rod(s, IRON, [x, 0, 0], [x, -0.32, 0], 0.02, 0.02, 4); put(s, C(0.8, 0.8, 0.1, 24), wd, 0, -1.1, 0, [PI / 2, 0, 0]); for (const f of [-1, 1]) put(s, new THREE.CircleGeometry(0.72, 24), picM(tRound), 0, -1.1, f * 0.056, [0, f < 0 ? PI : 0, 0]); anim(s, { nodz: 1 }); }
    for (const x of [-4.92, -1.5]) { put(W, rb(0.16, 0.3, 0.2, 0.03), IRON, x, 3.42, 0.1); put(W, C(0.04, 0.2, 0.14, 6), IRON, x, 3.36, 0.3); put(W, C(0.17, 0.12, 0.34, 6), WARM, x, 3.12, 0.3); put(W, C(0.12, 0.03, 0.08, 6), IRON, x, 2.92, 0.3); glow(W, x, 3.12, 0.45, 2.2, 0xffc070, 0.55); }
    // 玄関マット・かさ立て・鉢・立て看板・長いす
    put(W, box(2.3, 0.05, 1.3), new THREE.MeshStandardMaterial({ map: tMat, roughness: 0.95 }), -3.2, 0.03, 2.05);
    { const u = G(W, -1.45, 0, 0.75); put(u, L([[0.01, 0], [0.28, 0], [0.32, 0.8], [0.28, 0.8], [0.25, 0.06], [0.01, 0.06]], 10), IRON); [[0x3a7bd8, -0.08, 0.2], [0xffb24a, 0.1, -0.25]].forEach(([c, x, rz]) => { const k = G(u, x, 0.1, 0); k.rotation.z = rz; put(k, C(0.05, 0.13, 1.1, 8), pl(c), 0, 0.6, 0); put(k, C(0.02, 0.02, 0.3, 5), wd, 0, 1.3, 0); put(k, To(0.08, 0.022, 8, 5, PI), wd, 0.08, 1.45, 0); }); }
    pot(W, -5.25, 0, 1.0, 1.15, 0xff7aa8, 1.1); pot(W, 5.3, 0, 0.9, 1.1, 0xffe27a, 0.9); pot(W, 0.2, 0, 2.5, 0.8, 0xffffff);
    { const A = G(W, -6.0, 0, 3.0, 0.5); for (const f of [-1, 1]) { const b = G(A, 0, 0, f * 0.42); b.rotation.x = f * -0.21; put(b, rb(1.5, 2.15, 0.08, 0.03), wd, 0, 1.08, 0); if (f > 0) put(b, new THREE.PlaneGeometry(1.26, 1.89), picM(tBoard), 0, 1.12, 0.045); for (const s of [-1, 1]) put(b, box(0.1, 0.34, 0.08), wd, s * 0.6, -0.1, 0); } put(A, box(1.2, 0.05, 0.9), wd, 0, 0.5, 0); }
    bench(W, 5.0, 0, 2.5, -0.55);
    // 明かりのもれ: 戸口と窓から前へのびる
    spills.push([...toG(W, -3.0, 0.06, 4.6), 0, 0, 0, 8 * OP[3]], [...toG(W, 1.85, 0.06, 3.6), 0, 0, 0, 11 * OP[3]]); glow(W, -3.2, 2.2, 0.4, 5.5, 0xffc880, 0.35); glow(W, 1.85, 2.9, 0.3, 7.5, 0xffc880, 0.28);
    // ---- 室内（窓と戸口から見える）: 明るい壁・床・丸い机をかこむ3人・つり下げた灯り・本棚・受付 ----
    put(W, box(10.4, 0.1, 6.5), WOOD(4, 2, 0xe2b070), 0, 0.07, -3.4);
    const I = G(W, 0, 0.12, 0); I.userData.warm = true;
    put(W, new THREE.PlaneGeometry(10.4, 5.4), Gl(0xf4bc74), 0, 2.8, -6.68); put(W, new THREE.PlaneGeometry(6.6, 5.4), Gl(0xe2a462), -5.19, 2.8, -3.4, [0, PI / 2, 0]); put(W, new THREE.PlaneGeometry(6.6, 5.4), Gl(0xe2a462), 5.19, 2.8, -3.4, [0, -PI / 2, 0]); put(W, new THREE.PlaneGeometry(10.4, 6.6), Gl(0xffdca0), 0, 5.52, -3.4, [PI / 2, 0, 0]); put(W, box(10.4, 1.1, 0.06), Gl(0xc98a4a), 0, 0.67, -6.64);
    put(I, C(2.3, 2.3, 0.03, 24), pl(0xd86a4a, 0.9), 1.75, 0.02, -2.7).scale.z = 0.72; put(I, C(1.8, 1.8, 0.035, 24), pl(0xf2d9a8, 0.9), 1.75, 0.025, -2.7).scale.z = 0.72;
    put(I, C(1.2, 1.2, 0.1, 20), pl(0xe8c08a), 1.75, 1.45, -2.7); put(I, L([[0.01, 0], [0.6, 0], [0.55, 0.08], [0.12, 0.2], [0.1, 1.3], [0.3, 1.4]], 10), pl(0x8a5a34), 1.75, 0, -2.7);
    put(I, rb(0.62, 0.04, 0.44, 0.015), pl(0x8a93a8), 1.95, 1.52, -2.75, [0, -0.5, 0]); put(I, rb(0.62, 0.42, 0.04, 0.015), pl(0x8a93a8), 2.16, 1.72, -2.88, [-0.2, -0.5 + PI, 0]); put(I, box(0.5, 0.02, 0.36), pl(0xffffff), 1.3, 1.51, -2.4, [0, 0.3, 0]);
    for (const [x, z, c] of [[1.2, -3.0, 0xff8a3c], [2.3, -2.3, 0x4a8ad8]]) { put(I, C(0.09, 0.07, 0.17, 8), pl(c), x, 1.59, z); put(I, C(0.07, 0.07, 0.01, 8), pl(0x5a3418), x, 1.68, z); }
    const chair = (x, z, ry, c) => { const q = G(I, x, 0, z, ry); put(q, rb(0.9, 0.12, 0.9, 0.04), pl(c, 0.9), 0, 0.9, 0); put(q, rb(0.9, 1.1, 0.12, 0.05), pl(c, 0.9), 0, 1.55, -0.42); for (const a of [-1, 1]) for (const b of [-1, 1]) put(q, C(0.045, 0.04, 0.86, 6), pl(0x6a4424), a * 0.37, 0.43, b * 0.37); };
    chair(-0.05, -2.7, PI / 2, 0x4a8ad8); chair(3.5, -2.0, -PI / 2 - 0.3, 0xff8a3c); chair(3.4, -3.6, -PI / 2 + 0.35, 0xff8a3c);
    person(I, -0.05, 0.95, -2.7, PI / 2, 0x6aa8e8, 0x3a2a22, 1.05); person(I, 3.5, 0.95, -2.0, -PI / 2 - 0.3, 0xff8a3c, 0x1c1a1e, 1.08); person(I, 3.4, 0.95, -3.6, -PI / 2 + 0.35, 0x3fa66a, 0x5a3a22, 1.0);
    rod(I, pl(0x2a2a30), [1.75, 5.38, -2.7], [1.75, 4.5, -2.7], 0.02, 0.02, 4); put(W, C(0.14, 0.62, 0.44, 14, true), M(0xff9a4a, { roughness: 0.5, side: THREE.DoubleSide }), 1.75, 4.42, -2.7); put(W, S(0.17, 8, 6), Gl(0xfff3c0), 1.75, 4.3, -2.7); glow(W, 1.75, 4.2, -2.6, 3.4, 0xffd9a0, 0.5);
    { const b = G(I, 3.5, 0, -6.34); put(b, rb(2.7, 3.7, 0.5, 0.04), pl(0x7a4a26), 0, 1.85, 0); for (let r = 0; r < 4; r++) { put(b, box(2.5, 0.72, 0.1), pl(0x4a2c18), 0, 0.5 + r * 0.86, 0.22); let x = -1.18; for (let i = 0; x < 1.0; i++) { const w = 0.12 + rn() * 0.12, h = 0.46 + rn() * 0.2; put(b, box(w, h, 0.3), pl([0xd8341f, 0x2f6fb8, 0xffd24a, 0x3f8f4a, 0xf2e6d0, 0xff8a3c, 0x8a5ab8][Math.floor(rn() * 7)], 0.7), x + w / 2, 0.16 + r * 0.86 + h / 2, 0.32); x += w + 0.015; } } }
    { const c = G(I, -3.3, 0, -4.4); put(c, rb(2.7, 1.25, 0.95, 0.06), pl(0x9a6a3c), 0, 0.63, 0); put(c, rb(2.9, 0.1, 1.1, 0.04), pl(0xe8c08a), 0, 1.3, 0); put(c, new THREE.SphereGeometry(0.16, 10, 5, 0, PI * 2, 0, PI / 2), pl(0xd8a848), 0.8, 1.35, 0.2); put(c, S(0.04, 6, 4), pl(0xd8a848), 0.8, 1.53, 0.2);
      put(c, rb(0.9, 0.6, 0.06, 0.03), pl(0x30364f), -0.5, 1.9, -0.1, [0, 0.3, 0]); put(c, box(0.8, 0.5, 0.02), Gl(0xbfe8ff), -0.49, 1.9, -0.065, [0, 0.3, 0]); put(c, C(0.05, 0.14, 0.26, 8), pl(0x30364f), -0.5, 1.48, -0.12); person(I, -3.2, 0, -5.4, 0.15, 0xffffff, 0x2a2422, 1.25); }
    pot(I, -0.3, 0, -6.0, 1.1, 0xff7aa8, 1.2); pot(I, 0.9, 0, -6.2, 0.7, 0xffe27a);
    { const k = G(W, -1.0, 4.42, -6.62); put(k, C(0.5, 0.5, 0.06, 20), Gl(0xffffff), 0, 0, 0, [PI / 2, 0, 0]); put(k, To(0.5, 0.05, 20, 5), Gl(0x7a4a26)); put(k, box(0.05, 0.3, 0.02), Gl(0x2a2422), 0, 0.13, 0.05); put(k, box(0.26, 0.05, 0.02), Gl(0x2a2422), 0.11, 0, 0.05); }
    [[-3.3, 3.6, 0x7fb0e8], [-2.1, 3.9, 0xffb2c8], [1.2, 4.0, 0x9ae0b0]].forEach(([x, y, c]) => { put(W, box(0.9, 0.7, 0.05), Gl(0x7a4a26), x, y, -6.63); put(W, box(0.74, 0.54, 0.02), Gl(c), x, y, -6.6); put(W, box(0.4, 0.06, 0.01), Gl(0xffffff), x, y - 0.1, -6.585); });
    // 机の上のふきだし（話がはずんでいる）
    { const b = G(W, 1.2, 3.72, -2.6); put(b, bubbleG(1.3, 0.72, 0.3, -0.25, -1, 0.1), Gl(0xffffff)); for (let i = -1; i <= 1; i++) put(b, S(0.085, 8, 6), Gl(0xff8a3c), i * 0.3, 0, 0.1); anim(b, { bob: 0.22 }); }
  }
  // 窓口の前の広場: 街灯2本と電球の綱、道へつづくふみ石
  { const s = OP[3], pL = lamp(OF, -6.5, 3.0, 6.3, PI * 0.25), pR = lamp(OF, 6.5, 3.0, 6.3, PI * 0.75), aL = toG(pL, 0, 6.3, 0), aR = toG(pR, 0, 6.3, 0), eL = toG(OF, -6.2, 5.75, 0.8), eR = toG(OF, 6.2, 5.75, 0.8);
    garland(aL, aR, 1.1 * s, 13); garland(eL, aL, 0.5 * s, 5, false); garland(aR, eR, 0.5 * s, 5, false);
    const a = toG(OF, -3.2, 0, 3.4), z1 = a[2] + 2.5, b = [roadX(z1) + 5.4, 0, z1], l = []; for (let i = 0; i < 7; i++) { const t = i / 6; l.push([a[0] + (b[0] - a[0]) * t + Math.sin(t * PI) * 0.8, 0.05, a[2] + (b[2] - a[2]) * t, 0, i * 1.3, 0, 0.9 + (i % 2) * 0.2]); } scatter(g, C(0.55, 0.6, 0.1, 9), stoneM, l); }
  tree(g, OP[0] + 12, OP[1] - 7, 1.3); tree(g, OP[0] + 15, OP[1] + 6, 1.05); tree(g, OP[0] + 4, OP[1] - 14, 1.15);
  for (let i = 0; i < 8; i++) hedge.push([...toG(OF, 7.6, 0.7, 2.5 - i * 1.4), 0, i, 0, 1 + (i % 2) * 0.2]);

  // ============ 3. 道の先の大きなスマホ（LINE のやりとり） ============
  const PZ = -52, PHs = 1.65, PH = G(g, roadX(PZ) + (mob ? 11.5 : 31), 0, PZ, mob ? -0.04 : -0.05); PH.scale.setScalar(PHs);
  { put(PH, rb(9.2, 0.7, 3.6, 0.1), stoneM, 0, 0.35, 0); put(PH, rb(7.8, 0.4, 2.8, 0.08), paveM, 0, 0.9, 0);
    const B = G(PH, 0, 7.7, 0); B.rotation.x = -0.07; put(B, rb(6.4, 13, 0.7, 0.62, 3), mt(0x3a4262)); put(B, rb(6.0, 12.6, 0.74, 0.5, 2), INK); put(B, new THREE.PlaneGeometry(5.7, 12.1), picM(tChat), 0, 0, 0.375);
    put(B, rb(0.12, 1.5, 0.3, 0.04), STEEL, 3.22, 2.6, 0); for (const y of [3.4, 2.0]) put(B, rb(0.12, 0.9, 0.3, 0.04), STEEL, -3.22, y, 0); for (const s of [-1, 1]) rod(B, IRON, [s * 2.2, 2.5, -0.35], [s * 2.2, -6.4, -1.5], 0.12, 0.12, 6);
    glow(PH, 0, 8, 1.2, 20, 0x9fd8ff, 0.2); spills.push([...toG(PH, 0, 0.2, 4), 0, 0, 0, 20]);
    // 画面から飛び出すふきだし
    [[-5.3, 11.6, 1.0, 3.4, 1.9, 1, 0xffffff, 0], [5.4, 8.3, 1.3, 3.2, 1.8, -1, 0x06c755, 1], [-5.0, 5.2, 1.5, 2.3, 1.7, 1, 0xffffff, 2]].forEach(([x, y, z, w, h, td, c, k]) => { const b = G(PH, x, y, z, td * 0.25); put(b, bubbleG(w, h, 0.6, td * w * 0.22, td), pl(c, 0.4));
      if (k === 0) for (let i = -1; i <= 1; i++) put(b, S(0.2, 10, 7), pl(0x8a93a8), i * 0.7, 0, 0.16); if (k === 1) { put(b, rb(0.5, 0.2, 0.1, 0.04), WHITE, -0.42, -0.14, 0.16, [0, 0, -0.8]); put(b, rb(1.1, 0.2, 0.1, 0.04), WHITE, 0.2, 0.06, 0.16, [0, 0, 0.9]); } if (k === 2) put(b, heartG(0.5, 0.14), pl(0xff5a7a, 0.4), 0, 0, 0.16);
      anim(b, { bob: 0.5 }); }); }
  if (!mob) tree(g, PH.position.x + 12, PZ - 4, 1.4);

  // ============ 4. 道をまたぐ電球と小旗の綱（高いので、カメラはその下を通る） ============
  { const gate = (x, z) => { const q = G(g, x, 0, z); put(q, C(0.4, 0.52, 0.4, 10), stoneM, 0, 0.2, 0); put(q, C(0.24, 0.34, 0.7, 10), IRON, 0, 0.75, 0); put(q, C(0.09, 0.15, 14, 8), IRON, 0, 8.1, 0); for (const y of [1.2, 5, 10, 14.9]) put(q, To(0.16, 0.045, 10, 5), BRASS, 0, y, 0, [PI / 2, 0, 0]); put(q, S(0.22, 10, 7), BRASS, 0, 15.3, 0); return [x, 15, z]; };
    const zg = -13, a = gate(roadX(zg) - 7.4, zg), b = gate(roadX(zg) + 7.4, zg); garland(a, b, 1.7, 19); }

  // ---- ここまでの動かない部品をまとめる ----
  kit.live.forEach((l) => moving.add(l.o)); bake(g);

  // ============ 5. ならべて置くもの: 生け垣・地面の明かり・電球・小旗 ============
  scatter(g, S(0.8, 9, 7), leafM, hedge);
  { const m = scatter(g, new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: lightT, color: 0xffb060, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), spills); m.castShadow = false; m.renderOrder = 1; }
  const BC = [0xffd98a, 0xff9a4a, 0xff8fb0, 0x9aeed0, 0xfff6e0].map((c) => new THREE.Color(c)), FC = [0xff8a3c, 0x06c755, 0xffd24a, 0x3a9be8, 0xff7aa8].map((c) => new THREE.Color(c));
  const bulbM = scatter(g, S(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), bulbs); bulbM.castShadow = false; bulbs.forEach((b, i) => bulbM.setColorAt(i, BC[i % BC.length]));
  { const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.3, 0, 0, 0.3, 0, 0, 0, -0.72, 0]), 3)); fg.computeVertexNormals(); const m = scatter(g, fg, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), flags.map(([x, y, z, yaw]) => [x, y, z, 0, yaw, 0])); m.castShadow = false; flags.forEach((f, i) => m.setColorAt(i, FC[i % FC.length])); }

  // ============ 6. 飛ぶ手紙（スマホと窓口のえんとつから、弧をえがいてポストの口へ）・紙飛行機（点線の尾）・ほたるの光 ============
  const slot = toG(PB, 0, 5.0, 2.0), srcA = toG(PH, 0, 14.6, 0), srcB = toG(OF, 3.6, 9.7, -5.0), d = new THREE.Object3D(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3();
  // 手紙の形: 本体・ふたの三角・折り目・赤い封ろう（うら）／切手・消印・あて名の線（おもて）
  const envG = fused([[rb(1.5, 1.0, 0.07, 0.02), 0xfff6e2], [ext([[-0.74, 0.49], [0.74, 0.49], [0, -0.1]], 0.02), 0xeed8ac, 0, 0, 0.045], [box(0.88, 0.014, 0.012), 0xcdb88c, -0.37, -0.27, 0.04, [0, 0, 0.55]], [box(0.88, 0.014, 0.012), 0xcdb88c, 0.37, -0.27, 0.04, [0, 0, -0.55]],
    [C(0.13, 0.13, 0.04, 10), 0xd8341f, 0, -0.08, 0.06, [PI / 2, 0, 0]], [C(0.07, 0.07, 0.05, 8), 0xff7a5a, 0, -0.08, 0.065, [PI / 2, 0, 0]], [box(0.26, 0.32, 0.02), 0xff8a3c, 0.5, 0.26, -0.045], [box(0.17, 0.22, 0.022), 0xfff6e2, 0.5, 0.26, -0.046], [To(0.14, 0.014, 12, 4), 0x8a93a8, 0.3, 0.2, -0.045],
    ...[0, 1, 2].map((i) => [box(0.62 - i * 0.1, 0.035, 0.012), 0x9aa3b8, -0.12 - i * 0.05, -0.02 - i * 0.14, -0.04])]);
  const NE = 9, envM = new THREE.InstancedMesh(envG, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xfff0d8, emissiveIntensity: 0.18 }), NE); envM.frustumCulled = false; g.add(envM);
  const envPath = (i, q, out) => { const a = i % 2 ? srcB : srcA, H = i % 2 ? 6.5 : 5, side = Math.sin(q * PI) * ((i % 3) - 1) * 2.2; out.set(a[0] + (slot[0] - a[0]) * q + side, a[1] + (slot[1] - a[1]) * q + Math.sin(q * PI) * H, a[2] + (slot[2] - a[2]) * q); };
  // 紙飛行機の形（先が +z）: つばさ（内と外の折り目）・立てた翼端・下の胴
  const planeG = (() => { const N = [0, 0, 1.6], WL = [-1.2, 0.26, -1.4], WR = [1.2, 0.26, -1.4], ML = [-0.62, 0.12, -1.4], MR = [0.62, 0.12, -1.4], CL = [-0.15, 0, -1.4], CR = [0.15, 0, -1.4], K = [0, -0.46, -1.4], PL = [-0.66, 0.143, -0.05], PR = [0.66, 0.143, -0.05], UL = [-1.3, 0.62, -1.4], UR = [1.3, 0.62, -1.4];
    const tris = [[N, ML, WL, 0xffffff], [N, CL, ML, 0xe3eaf8], [N, WR, MR, 0xf6f9ff], [N, MR, CR, 0xd6e0f2], [N, K, CL, 0xb9c6e2], [N, CR, K, 0xa9b8d8], [PL, WL, UL, 0xffe6c4], [PR, UR, WR, 0xffdcb0]], pos = [], col = [], c = new THREE.Color();
    tris.forEach(([a, b, e, h]) => { pos.push(...a, ...b, ...e); c.set(h); for (let i = 0; i < 3; i++) col.push(c.r, c.g, c.b); }); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.computeVertexNormals(); return q; })();
  const NP = mob ? 5 : 7, ND = 9, planeM = new THREE.InstancedMesh(planeG, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), NP), dashM = new THREE.InstancedMesh(box(0.09, 0.09, 0.55), new THREE.MeshBasicMaterial({ color: 0xdcecff, transparent: true, opacity: 0.75, depthWrite: false }), NP * ND); planeM.frustumCulled = dashM.frustumCulled = false; g.add(planeM, dashM);
  // 飛行機の道: 窓口の屋根の上から、ゆるい輪をえがいて空へ
  const loops = Array.from({ length: NP }, (_, i) => ({ cx: (mob ? 1 : 4) + (i % 3 - 1) * (mob ? 4 : 9), cy: 15 + i * 1.6, cz: -14 - (i % 2) * 9, rx: (mob ? 9 : 15) + (i % 2) * 4, rz: 7 + (i % 3) * 3, ph: i * 1.7, sp: (0.16 + (i % 3) * 0.03) * (i % 2 ? -1 : 1), s: 1 + (i % 3) * 0.2 }));
  const loopAt = (o, a, out) => out.set(o.cx + Math.cos(a) * o.rx, o.cy + Math.sin(a * 2 + o.ph) * 2.2, o.cz + Math.sin(a) * o.rz);
  // ほたるの光
  const NF = mob ? 26 : 40, fpos = new Float32Array(NF * 3), fb = [], fgeo = new THREE.BufferGeometry(); for (let i = 0; i < NF; i++) { const sdx = rn() < 0.5 ? -1 : 1; fb.push([sdx * (6 + rn() * 14), 1 + rn() * 6, 8 - rn() * 34, rn() * 6]); } fgeo.setAttribute('position', new THREE.BufferAttribute(fpos, 3));
  { const pt = new THREE.Points(fgeo, new THREE.PointsMaterial({ map: lightT, color: 0xffe9a0, size: 0.7, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); pt.frustumCulled = false; g.add(pt); }
  const tick = (s) => { let open = 0;
    for (let i = 0; i < NE; i++) { const q = (s * 0.055 + i / NE) % 1; envPath(i, q, p0); envPath(i, Math.min(1, q + 0.01), p1); d.position.copy(p0); d.lookAt(p1); d.rotateZ(Math.sin(s * 1.3 + i * 2) * 0.5 + i); d.rotateX(Math.sin(s * 0.9 + i) * 0.35 * (1 - q));
      const k = Math.min(1, q / 0.08) * (q > 0.9 ? Math.max(0.02, (1 - q) / 0.1) : 1); d.scale.setScalar((1.0 + 0.6 * Math.sin(q * PI)) * (0.25 + 0.75 * k)); d.updateMatrix(); envM.setMatrixAt(i, d.matrix); if (q > 0.84) open = Math.max(open, Math.sin((q - 0.84) / 0.16 * PI)); }
    envM.instanceMatrix.needsUpdate = true; flap.rotation.x = open * 1.1;
    for (let i = 0; i < NP; i++) { const o = loops[i], a = s * o.sp + o.ph; loopAt(o, a, p0); loopAt(o, a + 0.02 * Math.sign(o.sp), p1); d.position.copy(p0); d.lookAt(p1); d.rotateZ(-Math.sign(o.sp) * 0.45); d.scale.setScalar(o.s); d.updateMatrix(); planeM.setMatrixAt(i, d.matrix);
      for (let j = 0; j < ND; j++) { const b = a - Math.sign(o.sp) * (0.085 + j * 0.06); loopAt(o, b, p0); loopAt(o, b + 0.02 * Math.sign(o.sp), p1); d.position.copy(p0); d.position.y -= 0.1; d.lookAt(p1); d.scale.setScalar(o.s * (1 - j / ND) * 1.1 + 0.05); d.updateMatrix(); dashM.setMatrixAt(i * ND + j, d.matrix); } }
    planeM.instanceMatrix.needsUpdate = dashM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NF; i++) { const f = fb[i]; fpos[i * 3] = f[0] + Math.sin(s * 0.5 + f[3]) * 0.9; fpos[i * 3 + 1] = f[1] + Math.sin(s * 0.8 + f[3] * 2) * 0.7; fpos[i * 3 + 2] = f[2] + Math.cos(s * 0.4 + f[3]) * 0.9; } fgeo.attributes.position.needsUpdate = true; };
  tick(7.3); kit.onFrame(g, tick);   // 動きを減らす設定では、この位置で止まったまま
}
