// 料金: 「明朗会計の市」。道の両わきに、3つの料金の店（つくってほしい・一緒に進めたい・仲間と自分でつくる）と、大きな天秤、宝箱、蔵がならぶ夕暮れの市。
// 頭上には「料金の目安」の門と提灯のつな。金貨はきちんと積んであり、道の上には何も置かない。
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。
export default function (g, kit) {
  const { THREE, M, Gl, put, rbox, anim, rnd, sign, T, WOOD, GRAN, PLAST, TILE, GOLDE, cv, stripe } = kit;
  const mob = kit.mobile, PI = Math.PI, hex = (c) => '#' + c.toString(16).padStart(6, '0');

  // ---- 形（面の数をおさえた部品） ----
  const RB = rbox(1, 1, 1, 0.1).constructor;
  const rb = (w, h, d, r = 0.06) => new RB(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const C = (a, b, h, s = 12, open = false) => new THREE.CylinderGeometry(a, b, h, s, 1, open), S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h), To = (r, t, s = 20, ts = 6, arc = PI * 2) => new THREE.TorusGeometry(r, t, ts, s, arc);
  const L = (pts, seg = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  const G = (p, x = 0, y = 0, z = 0, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q; };
  // 角を落とした箱（44面。板・柱・枠に使う）
  const cbCache = new Map();
  const cb = (w, h, d, c = 0.04) => { const key = [w, h, d, c].map((n) => n.toFixed(3)).join(); if (cbCache.has(key)) return cbCache.get(key);
    c = Math.min(c, w / 2.2, h / 2.2, d / 2.2); const hw = w / 2, hh = h / 2, hd = d / 2, pos = [], uv = [];
    const P = (sx, sy, sz, k) => (k === 0 ? [sx * hw, sy * (hh - c), sz * (hd - c)] : k === 1 ? [sx * (hw - c), sy * hh, sz * (hd - c)] : [sx * (hw - c), sy * (hh - c), sz * hd]);
    const tri = (a, b, e) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const out = nx * (a[0] + b[0] + e[0]) + ny * (a[1] + b[1] + e[1]) + nz * (a[2] + b[2] + e[2]) >= 0, l = out ? [a, b, e] : [a, e, b], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
      for (const p of l) { pos.push(p[0], p[1], p[2]); if (ax >= ay && ax >= az) uv.push(p[2] / d + 0.5, p[1] / h + 0.5); else if (ay >= az) uv.push(p[0] / w + 0.5, p[2] / d + 0.5); else uv.push(p[0] / w + 0.5, p[1] / h + 0.5); } };
    const quad = (a, b, e, f) => { tri(a, b, e); tri(a, e, f); }, S2 = [-1, 1];
    for (const s of S2) { quad(P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)); quad(P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)); quad(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)); }
    for (const a of S2) for (const b of S2) { quad(P(a, b, -1, 0), P(a, b, 1, 0), P(a, b, 1, 1), P(a, b, -1, 1)); quad(P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2)); quad(P(-1, a, b, 1), P(1, a, b, 1), P(1, a, b, 2), P(-1, a, b, 2)); for (const e of S2) tri(P(a, b, e, 0), P(a, b, e, 1), P(a, b, e, 2)); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.computeVertexNormals(); cbCache.set(key, q); return q; };
  // 2点をむすぶ棒
  const UP = new THREE.Vector3(0, 1, 0);
  const rod = (p, mat, a, b, r = 0.04, r2 = r, seg = 6) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), m = put(p, C(r2, r, d.length(), seg), mat, A.x + d.x / 2, A.y + d.y / 2, A.z + d.z / 2); m.quaternion.setFromUnitVectors(UP, d.normalize()); return m; };
  // 平たい形の押し出し（点の列 → 厚みのある板）
  const ex = (pts, depth) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const q = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); q.translate(0, 0, -depth / 2); return q; };
  // いくつかの形を1つにまとめる（list = [形, 行列]）
  const join = (list) => { let nv = 0, ni = 0; for (const [q] of list) { nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), nm = new THREE.Matrix3(), v = new THREE.Vector3(); let pv = 0, pi = 0, anyCol = false;
    for (const [q, mx, c] of list) { const A = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, n = A.count; if (mx) nm.getNormalMatrix(mx); if (c) anyCol = true;
      for (let i = 0, w = pv * 3; i < n; i++, w += 3) { v.fromBufferAttribute(A, i); if (mx) v.applyMatrix4(mx); pos[w] = v.x; pos[w + 1] = v.y; pos[w + 2] = v.z; v.fromBufferAttribute(N, i); if (mx) v.applyMatrix3(nm).normalize(); nor[w] = v.x; nor[w + 1] = v.y; nor[w + 2] = v.z; if (U) { uv[(pv + i) * 2] = U.getX(i); uv[(pv + i) * 2 + 1] = U.getY(i); } if (c) { col[w] = c.r; col[w + 1] = c.g; col[w + 2] = c.b; } }
      if (q.index) { const ia = q.index.array; for (let i = 0; i < ia.length; i++) idx[pi++] = ia[i] + pv; } else for (let i = 0; i < n; i++) idx[pi++] = pv + i; pv += n; }
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (anyCol) bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setIndex(new THREE.BufferAttribute(idx, 1)); return bg; };
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));
  // 動かない部品をまとめる: 無地のものは色を頂点に焼きこんで2つ（つや消し・金属）に、絵つきのものは材質ごとに1つに。動くかたまり（movers）はその中でまとめる
  const movers = [], mover = (q) => { q.userData.keep = true; movers.push(q); anim(q, {}); return q; };   // anim(q, {}) = scene.js のまとめ処理に「動くもの」と知らせる
  const VM = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.68 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.75 })];
  const bake = (root) => { root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), plain = [[], []], by = new Map();
    const walk = (o) => { for (const c of [...o.children]) { if (c.userData.keep || c.isSprite || c.isInstancedMesh || c.isPoints) continue;
      if (c.isMesh && !c.children.length) { const m = c.material; if (Array.isArray(m) || m.transparent || !c.geometry.attributes.normal || !c.geometry.attributes.uv || c.userData.solo) continue;
        if (m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial && !m.map && m.side === THREE.FrontSide && !(m.emissiveIntensity && m.emissive.getHex())) plain[m.metalness >= 0.3 ? 1 : 0].push(c); else { if (!by.has(m)) by.set(m, []); by.get(m).push(c); } continue; }
      walk(c); } }; walk(root);
    const mk = (list, mat, vc) => { if (!list.length) return; const q = join(list.map((o) => [o.geometry, new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld), vc ? o.material.color : null])); for (const o of list) o.parent.remove(o); const m = new THREE.Mesh(q, mat); m.castShadow = m.receiveShadow = !!mat.isMeshStandardMaterial; m.frustumCulled = false; root.add(m); };
    plain.forEach((l, j) => mk(l, VM[j], true)); by.forEach((l, m) => mk(l, m, false)); };

  // ---- 材質 ----
  const wdD = WOOD(1, 1, 0x7a4a2a), wdM = WOOD(1, 1, 0xc88a4e), wdL = WOOD(1, 1, 0xffe6b8), wdR = WOOD(1, 1, 0xa84a36);
  const pl = (c, r = 0.6) => M(c, { roughness: r }), em = (c) => M(c, { roughness: 0.4 }), lit = (c, k = 0.9) => M(c, { roughness: 0.5, emissive: c, emissiveIntensity: k });
  const BRASS = M(0xd9a441, { roughness: 0.32, metalness: 0.85 }), IRON = M(0x4a5060, { roughness: 0.45, metalness: 0.7 }), SILVER = M(0xf4f8ff, { roughness: 0.25, metalness: 0.8, emissive: 0x6a7a9a, emissiveIntensity: 0.5 });
  const STONE = GRAN(2, 1, 0xb9b2a6), STONE2 = GRAN(1, 1, 0x8f8a86), CREAM = pl(0xf6ecd4, 0.8), INK = pl(0x2a1c14, 0.6), RED = pl(0xc8342c, 0.6), PAPER = M(0xfff0d0, { roughness: 0.7, emissive: 0xffa040, emissiveIntensity: 0.85 }), PAPER_R = M(0xff6a4a, { roughness: 0.7, emissive: 0xff3a1a, emissiveIntensity: 0.7 });
  const clothM = (c) => M(c, { tex: ['cloth', 1, 1], roughness: 0.95 });
  const gemM = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0.1, clearcoat: 1, emissive: c, emissiveIntensity: 0.45, flatShading: true });
  const GEMC = [0xff4a6a, 0x39d0ff, 0x6ad36a, 0xb08cff];

  // ---- 金貨: ふちの盛り上がり・面のくぼみ・星の浮き彫り・厚みのある形。積む用（lo）と、いちばん上や宙を舞う用（hi） ----
  const CR = 0.5, CT = 0.055;
  const coinLo = L([[0.0001, CT], [CR - 0.07, CT], [CR, CT - 0.035], [CR, -CT + 0.035], [CR - 0.07, -CT]], 16);
  const coinHi = (() => { const body = L([[0.0001, CT - 0.022], [CR * 0.76, CT - 0.022], [CR * 0.81, CT], [CR * 0.95, CT], [CR, CT - 0.03], [CR, -CT + 0.03], [CR * 0.95, -CT], [CR * 0.81, -CT], [CR * 0.76, -CT + 0.022], [0.0001, -CT + 0.022]], 22);
    const star = ex(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5 + PI / 2, q = i % 2 ? 0.14 : 0.33; return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.03);
    return join([[body, null], [star, mat4(0, CT - 0.012, 0, -PI / 2)], [star, mat4(0, -CT + 0.012, 0, PI / 2)]]); })();
  // 宝石: 上が平らなブリリアントカットと、六角の結晶
  const facet = (tris) => { const pos = []; for (const [a, b, c] of tris) { const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (nx * (a[0] + b[0] + c[0]) + ny * (a[1] + b[1] + c[1] - 0.2) + nz * (a[2] + b[2] + c[2]) >= 0) pos.push(...a, ...b, ...c); else pos.push(...a, ...c, ...b); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); q.computeVertexNormals(); return q; };
  const ring = (n, r, y, off = 0) => Array.from({ length: n }, (_, i) => { const a = (i + off) / n * PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const gemG = (() => { const n = 8, Tb = ring(n, 0.56, 0.36, 0.5), Gd = ring(n, 1, 0.04), top = [0, 0.36, 0], cu = [0, -0.9, 0], t = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push([top, Tb[i], Tb[j]], [Gd[j], Tb[i], Tb[j]], [Gd[i], Gd[j], Tb[i]], [Gd[i], Gd[j], cu]); } return facet(t); })();
  const crystalG = (() => { const n = 6, A = ring(n, 0.42, 0.75), B = ring(n, 0.5, -0.75), top = [0, 1.45, 0], bot = [0, -1.0, 0], t = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.push([top, A[i], A[j]], [A[i], A[j], B[i]], [A[j], B[j], B[i]], [B[i], B[j], bot]); } return facet(t); })();
  // 金貨・宝石は、置き場所だけ覚えておき、最後に種類ごとに1つにまとめて描く。host = いっしょに動く親（天秤の皿など）
  const inst = new Map(), reg = (key, geo, mat, host, p, m) => { const k = key + '|' + host.id; if (!inst.has(k)) inst.set(k, { geo, mat, host, l: [] }); inst.get(k).l.push([p, m]); };
  const METAL = { gold: GOLDE, silver: SILVER };
  const coinAt = (p, x, y, z, o = {}) => reg((o.hi ? 'hi' : 'lo') + (o.metal || 'gold'), o.hi ? coinHi : coinLo, METAL[o.metal || 'gold'], o.host || g, p, mat4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0, o.s || 1));
  // きちんと積んだ金貨の山（n枚。いちばん上だけ細かい形）
  const stack = (p, x, y, z, n, o = {}) => { const s = o.s || 1; for (let i = 0; i < n; i++) coinAt(p, x + (rnd() - 0.5) * 0.03 * s, y + (i + 0.5) * CT * 2 * s, z + (rnd() - 0.5) * 0.03 * s, { ...o, hi: i === n - 1, ry: rnd() * 6 }); return y + n * CT * 2 * s; };
  const gemAt = (p, x, y, z, k, s = 0.3, o = {}) => reg((o.crystal ? 'cr' : 'gem') + k, o.crystal ? crystalG : gemG, gemMs[k], o.host || g, p, mat4(x, y, z, o.rx || 0, o.ry === undefined ? rnd() * 6 : o.ry, o.rz || 0, s));
  const gemMs = GEMC.map(gemM);
  // 灯りのにじみ（最後に点の集まり1つで描く）
  const halos = [], halo = (p, x, y, z, c = 0xffb060, s = 1) => halos.push([p, x, y, z, c, s]);
  const pools = [], pool = (p, x, z, s, c = 0xffb060) => pools.push([p, x, z, s, c]);

  // ---- 道の形（この場面の中で道がどこを通るか）。d = 道のまん中からの横のずれ ----
  g.updateMatrixWorld(true);
  const tab = []; { const v = new THREE.Vector3(), o = { x: 0, z: 0 }; for (let u = -60; u <= 60; u++) { kit.onPath(g.userData.s + u, 0, o); v.set(o.x, 0, o.z); g.worldToLocal(v); tab.push([v.z, v.x]); } tab.sort((a, b) => a[0] - b[0]); }
  const roadX = (z) => { let i = 0; while (i < tab.length - 2 && tab[i + 1][0] < z) i++; const a = tab[i], b = tab[i + 1], k = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * k; };
  const roadR = (z) => Math.atan2(roadX(z - 1) - roadX(z + 1), 2);   // 道の向き（この角度だけ回すと、-z が道の進む向きになる）
  const at = (d, z, ry = 0, y = 0) => G(g, roadX(z) + d, y, z, roadR(z) + ry);
  const face = (s, yaw = 0.4) => -s * (PI / 2 - yaw);   // 道のほうを向き、少し手前（来る人のほう）へ振る。s = 道の右(+1)・左(-1)

  // ---- 小さな部品 ----
  // 提灯: つり糸・上下の黒い輪・ひだのある紙の胴・房。big は門につるす大きいもの
  const chochin = (p, x, y, z, s = 1, mat = PAPER, len = 0.5) => { const q = G(p, x, y, z); rod(q, INK, [0, 0, 0], [0, -len, 0], 0.012 * s); const c = G(q, 0, -len - 0.5 * s, 0); c.scale.setScalar(s);
    put(c, S(0.36, 14, 10), mat).scale.y = 1.18; for (const d of [-1, 1]) { put(c, C(0.17, 0.2, 0.09, 12), INK, 0, d * 0.42, 0); put(c, To(0.2, 0.02, 12, 4), BRASS, 0, d * 0.37, 0, [PI / 2, 0, 0]); } for (const yy of [-0.2, 0, 0.2]) put(c, To(0.365 * Math.sqrt(1 - (yy / 0.425) ** 2), 0.008, 14, 4), pl(0xd88a40), 0, yy, 0, [PI / 2, 0, 0]);
    rod(c, RED, [0, -0.46, 0], [0, -0.74, 0], 0.03, 0.012); put(c, S(0.04, 6, 4), BRASS, 0, -0.47, 0); halo(c, 0, 0, 0, mat === PAPER ? 0xffb060 : 0xff6a4a, 2.4 * s); return q; };
  // 値札: ひもでさげた五角の札（色の丸つき）
  const tagG = ex([[-0.16, -0.24], [0.16, -0.24], [0.16, 0.12], [0, 0.26], [-0.16, 0.12]], 0.03);
  const tag = (p, x, y, z, c, len = 0.3, rz = 0, s = 1) => { const q = G(p, x, y, z); q.rotation.z = rz; q.scale.setScalar(s); rod(q, pl(0xe8d8b0), [0, 0, 0], [0, -len, 0], 0.008, 0.008, 4); put(q, tagG, CREAM, 0, -len - 0.24, 0); put(q, C(0.07, 0.07, 0.035, 10), pl(c), 0, -len - 0.3, 0, [PI / 2, 0, 0]); put(q, To(0.03, 0.008, 8, 4), BRASS, 0, -len - 0.08, 0); for (const d of [-1, 1]) put(q, bx(0.2, 0.014, 0.034), INK, 0, -len - 0.4 - d * 0.03, 0); return q; };
  // たる: ふくらんだ板の胴と金の輪
  const barrel = (p, x, z, s = 1, lid = true) => { const q = G(p, x, 0, z); q.scale.setScalar(s); put(q, L([[0.0001, 0], [0.5, 0], [0.62, 0.45], [0.64, 0.75], [0.6, 1.1], [0.5, 1.45], [0.44, 1.45], [0.44, 1.36], [0.0001, 1.36]], 14), wdM); for (const y of [0.22, 0.75, 1.25]) put(q, To(y === 0.75 ? 0.655 : y < 0.5 ? 0.575 : 0.565, 0.03, 16, 4), BRASS, 0, y, 0, [PI / 2, 0, 0]); if (lid) put(q, C(0.43, 0.43, 0.04, 14), wdL, 0, 1.38, 0); return q; };
  // 木箱: わく・すきまのある板
  const crate = (p, x, y, z, s = 1, ry = 0) => { const q = G(p, x, y, z, ry); q.scale.setScalar(s); put(q, bx(0.9, 0.9, 0.9), wdL, 0, 0.5, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) { put(q, cb(0.14, 1.04, 0.14, 0.02), wdD, a * 0.47, 0.5, b * 0.47); put(q, cb(1.04, 0.12, 0.12, 0.02), wdD, 0, 0.5 + a * 0.46, b * 0.47); put(q, cb(0.12, 0.12, 1.04, 0.02), wdD, b * 0.47, 0.5 + a * 0.46, 0); } for (const b of [-1, 1]) { rod(q, wdM, [-0.4, 0.1, b * 0.47], [0.4, 0.9, b * 0.47], 0.035, 0.035, 4); rod(q, wdM, [b * 0.47, 0.1, 0.4], [b * 0.47, 0.9, -0.4], 0.035, 0.035, 4); } return q; };
  // 麻ぶくろ（口をしばってある）
  const sack = (p, x, z, s = 1, c = 0xc9a070) => { const q = G(p, x, 0, z, rnd() * 3); q.scale.setScalar(s); put(q, L([[0.0001, 0], [0.42, 0.04], [0.52, 0.34], [0.46, 0.7], [0.2, 0.95], [0.14, 1.0], [0.24, 1.14], [0.0001, 1.1]], 12), M(c, { tex: ['cloth', 1, 1], roughness: 1 })); put(q, To(0.15, 0.03, 10, 4), pl(0x8a5a34), 0, 0.99, 0, [PI / 2, 0, 0]); return q; };
  // のぼり（たての旗）: さお・横木・文字の布
  const nobori = (p, x, z, text, c, dir = 1, h = 8.2) => { const q = G(p, x, 0, z); put(q, C(0.34, 0.42, 0.4, 10), STONE2, 0, 0.2, 0); put(q, C(0.07, 0.09, h, 8), pl(0x3a2a20), 0, h / 2 + 0.3, 0); put(q, S(0.13, 10, 6), BRASS, 0, h + 0.38, 0); rod(q, pl(0x3a2a20), [0, h + 0.05, 0], [dir * 1.5, h + 0.05, 0], 0.035);
    const tx = cv(128, 512, (x2) => { x2.fillStyle = hex(c); x2.fillRect(0, 0, 128, 512); x2.fillStyle = '#fff6e0'; x2.fillRect(0, 0, 128, 26); x2.fillRect(0, 486, 128, 26); x2.font = '900 92px "Zen Maru Gothic", "Hiragino Maru Gothic ProN", sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; const n = text.length, st = Math.min(108, 440 / n); [...text].forEach((ch, i) => x2.fillText(ch, 64, 256 + (i - (n - 1) / 2) * st)); });
    const f = mover(G(q, 0, h - 2.3, 0)); put(f, new THREE.PlaneGeometry(1.35, 4.6, 1, 1), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.9, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.22 }), dir * 0.8, 0, 0); for (let i = 0; i < 5; i++) put(f, To(0.05, 0.012, 8, 4), CREAM, dir * 0.06, 2.0 - i, 0, [PI / 2, 0, 0]); anim(f, { wave: 1 }); return q; };
  // 石どうろう: 台・さお・明かりの入った火袋・かさ・宝珠
  const toro = (p, x, z, s = 1) => { const q = G(p, x, 0, z); q.scale.setScalar(s); put(q, C(0.8, 0.9, 0.3, 6), STONE, 0, 0.15, 0); put(q, C(0.5, 0.7, 0.3, 6), STONE2, 0, 0.45, 0); put(q, C(0.24, 0.3, 1.9, 10), STONE, 0, 1.55, 0); put(q, To(0.3, 0.05, 10, 4), STONE2, 0, 1.5, 0, [PI / 2, 0, 0]); put(q, C(0.66, 0.36, 0.3, 6), STONE2, 0, 2.65, 0); put(q, bx(0.62, 0.7, 0.62), lit(0xffb860), 0, 3.15, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(q, cb(0.16, 0.74, 0.16, 0.03), STONE, a * 0.36, 3.15, b * 0.36); for (const a of [-1, 1]) { put(q, bx(0.6, 0.06, 0.06), STONE2, 0, 3.15, a * 0.36); put(q, bx(0.06, 0.06, 0.6), STONE2, a * 0.36, 3.15, 0); }
    put(q, L([[0.0001, 0.62], [0.2, 0.5], [0.7, 0.14], [1.12, 0], [1.14, -0.08], [0.0001, -0.08]], 6), STONE, 0, 3.6, 0); put(q, L([[0.0001, 0], [0.16, 0.04], [0.2, 0.2], [0.1, 0.36], [0.0001, 0.5]], 8), STONE2, 0, 4.2, 0); halo(q, 0, 3.15, 0, 0xffb060, 3.4); pool(p, x, z, 5.5); return q; };
  // まねきねこ: 丸い体・耳・上げた手・赤い首輪と鈴・かかえた小判
  const neko = (p, x, y, z, ry = 0, s = 1) => { const q = G(p, x, y, z, ry), W2 = pl(0xfffaf0, 0.45), PK = pl(0xff9aa8, 0.5); q.scale.setScalar(s);
    put(q, S(0.3, 14, 10), W2, 0, 0.28, 0).scale.set(1, 0.95, 0.9); put(q, S(0.26, 14, 10), W2, 0, 0.7, 0.02).scale.set(1.08, 0.92, 0.95); for (const d of [-1, 1]) { put(q, new THREE.ConeGeometry(0.1, 0.17, 4), W2, d * 0.16, 0.95, 0.0, [0, PI / 4, d * -0.25]); put(q, new THREE.ConeGeometry(0.05, 0.09, 4), PK, d * 0.16, 0.94, 0.045, [0, PI / 4, d * -0.25]); put(q, S(0.03, 6, 4), INK, d * 0.1, 0.74, 0.255).scale.set(1.5, 0.5, 0.5); put(q, S(0.045, 6, 4), PK, d * 0.17, 0.66, 0.225).scale.set(1, 0.6, 0.4); put(q, S(0.1, 8, 6), W2, d * 0.17, 0.08, 0.2).scale.set(1, 0.6, 1.3); }
    put(q, S(0.025, 6, 4), PK, 0, 0.69, 0.27); put(q, To(0.2, 0.035, 14, 5), RED, 0, 0.52, 0.02, [PI / 2, 0, 0]); put(q, S(0.06, 8, 6), GOLDE, 0, 0.47, 0.2); rod(q, W2, [0.22, 0.5, 0.06], [0.3, 0.9, 0.12], 0.07, 0.075, 8); put(q, S(0.085, 8, 6), W2, 0.3, 0.93, 0.13); put(q, S(0.09, 8, 6), W2, -0.2, 0.36, 0.2);
    put(q, ex(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2; return [Math.cos(a) * 0.13, Math.sin(a) * 0.2]; }), 0.03), GOLDE, -0.06, 0.3, 0.29, [0, 0, 0.25]); put(q, To(0.08, 0.03, 10, 4, PI * 1.5), W2, 0, 0.16, -0.26, [PI / 2, 0, 0]); return q; };
  // 丸い絵の看板（白い記号を canvas に描く）
  const ICON = {
    make(x) { x.lineWidth = 26; x.beginPath(); x.moveTo(84, 176); x.lineTo(158, 102); x.stroke(); x.beginPath(); x.arc(176, 82, 40, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(176, 82); x.lineTo(232, 40); x.lineTo(216, 20); x.closePath(); x.fill(); x.beginPath(); x.arc(196, 62, 17, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; x.beginPath(); x.arc(76, 184, 20, 0, 7); x.fill(); },
    together(x) { for (const s of [-1, 1]) { x.beginPath(); x.arc(128 + s * 44, 92, 30, 0, 7); x.fill(); x.beginPath(); x.roundRect(128 + s * 44 - 40, 132, 80, 76, 30); x.fill(); } x.fillRect(100, 150, 56, 20); },
    crew(x) { [[128, 76, 28], [70, 112, 24], [186, 112, 24]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.beginPath(); x.roundRect(a - r * 1.35, b + r * 1.25, r * 2.7, r * 2.6, r); x.fill(); }); },
  };
  const iconM = (name, c) => new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(256, 256, (x) => { x.fillStyle = hex(c); x.fillRect(0, 0, 256, 256); x.fillStyle = x.strokeStyle = '#ffffff'; x.lineCap = 'round'; ICON[name](x); }) });
  const medal = (p, x, y, z, r, name, c) => { put(p, C(r, r, 0.1, 28), BRASS, x, y, z, [PI / 2, 0, 0]); put(p, new THREE.CircleGeometry(r * 0.86, 28), iconM(name, c), x, y, z + 0.056).userData.solo = 1; put(p, To(r * 0.93, r * 0.07, 28, 5), GOLDE, x, y, z + 0.04); };
  const txt = (p, text, x, y, z, h, color = '#3a2410') => { const s = sign(text, { h, color, glow: '' }); s.position.set(x, y, z); p.add(s); return s; };

  // ---- 宝箱: 板・帯金・びょう・ちょうつがい・錠・丸いふた。中は金貨の山と宝石 ----
  const chest = (P, o = {}) => { const W = 4.2, H = 2.2, D = 2.8, band = BRASS, k = 0.68, R = D / 2, n = 7;
    // 台の石
    put(P, cb(W + 1.6, 0.3, D + 1.6, 0.08), STONE, 0, 0.15, 0); put(P, cb(W + 1.0, 0.2, D + 1.0, 0.06), STONE2, 0, 0.4, 0);
    const B = G(P, 0, 0.5, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(B, S(0.24, 10, 6), band, a * (W / 2 - 0.3), 0.12, b * (D / 2 - 0.3)).scale.y = 0.7;   // 足
    const y0 = 0.24; put(B, bx(W - 0.2, H - 0.1, D - 0.2), pl(0x3a2216, 0.9), 0, y0 + H / 2, 0);
    for (let i = 0; i < 4; i++) { const y = y0 + (i + 0.5) * H / 4; for (const s of [-1, 1]) { put(B, cb(W, H / 4 - 0.03, 0.14, 0.035), i % 2 ? wdM : wdR, 0, y, s * (D / 2 - 0.07)); put(B, cb(0.14, H / 4 - 0.03, D - 0.24, 0.035), i % 2 ? wdR : wdM, s * (W / 2 - 0.07), y, 0); } }
    // たての帯金（前・後ろ）とびょう、角の金具
    for (const x of [-W * 0.34, 0, W * 0.34]) for (const s of [-1, 1]) { put(B, cb(0.34, H + 0.06, 0.06, 0.02), band, x, y0 + H / 2, s * (D / 2 + 0.02)); if (s > 0 || x) for (let j = 0; j < 4; j++) put(B, S(0.055, 6, 4), GOLDE, x, y0 + 0.3 + j * (H - 0.6) / 3, s * (D / 2 + 0.06)); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const yy of [y0 + 0.2, y0 + H - 0.2]) { put(B, cb(0.5, 0.36, 0.07, 0.02), band, a * (W / 2 - 0.22), yy, b * (D / 2 + 0.02)); put(B, cb(0.07, 0.36, 0.5, 0.02), band, a * (W / 2 + 0.02), yy, b * (D / 2 - 0.22)); put(B, S(0.05, 6, 4), GOLDE, a * (W / 2 - 0.3), yy, b * (D / 2 + 0.065)); put(B, S(0.05, 6, 4), GOLDE, a * (W / 2 + 0.065), yy, b * (D / 2 - 0.3)); }
    put(B, cb(W + 0.1, 0.14, D + 0.1, 0.03), band, 0, y0 + H, 0); put(B, bx(W - 0.3, 0.16, D - 0.3), pl(0x7a1a2a, 0.9), 0, y0 + H + 0.0, 0);   // ふちの金具と、内ばりの赤い布
    // 錠（前のまん中）: 板・かぎ穴・下がった掛け金
    put(B, cb(0.74, 0.86, 0.1, 0.05), GOLDE, 0, y0 + H - 0.62, D / 2 + 0.07); put(B, C(0.09, 0.09, 0.04, 12), INK, 0, y0 + H - 0.56, D / 2 + 0.125, [PI / 2, 0, 0]); put(B, bx(0.07, 0.2, 0.03), INK, 0, y0 + H - 0.7, D / 2 + 0.125); for (const a of [-1, 1]) for (const b of [-1, 1]) put(B, S(0.04, 6, 4), band, a * 0.28, y0 + H - 0.62 + b * 0.33, D / 2 + 0.12);
    // 横の持ち手
    for (const s of [-1, 1]) { put(B, cb(0.06, 0.34, 0.8, 0.02), band, s * (W / 2 + 0.03), y0 + H * 0.55, 0); for (const d of [-1, 1]) put(B, S(0.07, 6, 4), GOLDE, s * (W / 2 + 0.07), y0 + H * 0.6, d * 0.26); put(B, To(0.26, 0.04, 14, 5, PI), band, s * (W / 2 + 0.1), y0 + H * 0.6, 0, [0, PI / 2, PI + s * 0.5]); }
    // ふた（うしろのちょうつがいで開く）: 弓なりにならべた板・3本の帯金・両はしの板・内ばり
    const lid = G(B, 0, y0 + H + 0.08, -D / 2); lid.rotation.x = o.open || -1.12;
    const seg = (a) => [R * k * Math.sin(a), R - R * Math.cos(a), Math.atan2(-k * Math.cos(a), Math.sin(a))], wseg = (r2) => PI * Math.sqrt((r2 * r2 + (r2 * k) ** 2) / 2) / n + 0.03;
    for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * PI, [y, z, rx] = seg(a); put(lid, cb(W - 0.04, 0.13, wseg(R), 0.035), i % 2 ? wdR : wdM, 0, y, z, [rx, 0, 0]); put(lid, bx(W - 0.3, 0.03, wseg(R) * 0.9), pl(0x8a1f30, 0.9), 0, y * 0.93, R + (z - R) * 0.93, [rx, 0, 0]);
      for (const x of [-W * 0.34, 0, W * 0.34]) { put(lid, cb(0.34, 0.05, wseg(R) * 1.04, 0.015), band, x, y * 1.065, R + (z - R) * 1.065, [rx, 0, 0]); put(lid, S(0.055, 6, 4), GOLDE, x, y * 1.1, R + (z - R) * 1.1); } }
    { const pts = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [R * Math.cos(a), R * k * Math.sin(a)]; }), q = ex(pts, 0.13), q2 = ex(pts.map(([a, b]) => [a * 1.05, b * 1.07]), 0.05); for (const s of [-1, 1]) { put(lid, q, wdR, s * (W / 2 - 0.085), 0, R, [0, PI / 2, 0]); put(lid, q2, band, s * (W / 2 + 0.0), -0.0, R, [0, PI / 2, 0]).scale.set(1, 1, 0.3); } }
    put(lid, cb(W + 0.1, 0.14, 0.14, 0.03), band, 0, 0, 2 * R); put(lid, cb(0.5, 0.5, 0.08, 0.03), GOLDE, 0, -0.2, 2 * R + 0.07); put(lid, To(0.12, 0.03, 10, 4), band, 0, -0.42, 2 * R + 0.08);
    for (const x of [-W * 0.3, W * 0.3]) { put(B, C(0.09, 0.09, 0.6, 8), band, x, y0 + H + 0.08, -D / 2 - 0.05, [0, 0, PI / 2]); put(B, cb(0.5, 0.4, 0.05, 0.02), band, x, y0 + H - 0.2, -D / 2 - 0.03); }
    // 中身: 金貨をきちんと積んだ山（奥ほど高い）・立てかけた金貨・宝石の皿・首かざり
    const ty = y0 + H + 0.08, cs = 0.6;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x = (c - 2.5) * 0.64 + (r % 2 ? 0.0 : 0.0), z = (r - 1.5) * 0.62; if (r === 3 && c > 1 && c < 4) continue; stack(B, x, ty, z, 2 + (3 - r) + ((c * 7 + r * 3) % 3), { s: cs, metal: (c + r * 2) % 7 === 3 ? 'silver' : 'gold' }); }
    for (let i = 0; i < 5; i++) coinAt(B, -1.5 + i * 0.75, ty + 1.42 + (i % 2) * 0.1, -1.0, { hi: 1, s: 0.86, rx: PI / 2 - 0.3, ry: (i - 2) * 0.12 });
    put(B, L([[0.0001, 0], [0.3, 0.02], [0.52, 0.16], [0.56, 0.2], [0.5, 0.2], [0.28, 0.07], [0.0001, 0.06]], 14), SILVER, 0, ty, 0.93); [[0, 0, 0, 0.2], [0.24, 0.0, 0.06, 0.15], [-0.22, 0, 0.1, 0.16], [0.06, 0.02, -0.22, 0.14], [-0.08, 0.2, 0.02, 0.13]].forEach(([x, y, z, s], i) => gemAt(B, x, ty + 0.26 + y, 0.93 + z, (i + (o.k || 0)) % 4, s, { rx: (rnd() - 0.5) * 0.8 }));
    { const pe = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pe.push([W / 2 - 1.1 + t * 1.0, ty + 0.5 - Math.sin(t * PI) * 0.0 - t * t * 1.3 + (t > 0.5 ? 0 : 0.1), D / 2 - 0.3 + Math.sin(t * PI * 0.5) * 0.42]); } pe.forEach(([x, y, z]) => put(B, S(0.06, 6, 4), pl(0xfff4ec, 0.2), x, y, z)); }
    gemAt(B, -W / 2 + 0.55, ty + 0.9, 0.3, (2 + (o.k || 0)) % 4, 0.3, { crystal: 1, rz: 0.3 }); gemAt(B, -W / 2 + 0.95, ty + 0.75, 0.55, (3 + (o.k || 0)) % 4, 0.22, { crystal: 1, rz: -0.35 });
    halo(B, 0, ty + 1.2, 0, 0xffd24a, 7); pool(P, 0, D / 2 + 1.4, 7, 0xffc060); return B; };

  // ---- 店: 板ばりの台・4本柱・しま模様の日よけ（ふちは波形）・料金の看板・提灯と値札・品物 ----
  const stall = (P, o) => { const W = 6.4, D = 3.0, CH = 1.95, PH = 5.6, F = D / 2, c = o.c, cm = clothM(c), aw = stripe(hex(c), '#fff3dc', 7, 1);
    put(P, cb(W + 1.6, 0.24, D + 2.2, 0.07), STONE, 0, 0.12, 0.2); const B = G(P, 0, 0.24, 0);
    // 台: 前と横のたて板・上下のわく・天板
    for (let i = 0; i < 10; i++) put(B, cb(W / 10 - 0.03, CH - 0.34, 0.12, 0.03), i % 2 ? wdM : wdL, -W / 2 + (i + 0.5) * W / 10, (CH - 0.34) / 2 + 0.1, F - 0.2);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) put(B, cb(0.12, CH - 0.34, 0.4, 0.03), i % 2 ? wdL : wdM, s * (W / 2 - 0.06), (CH - 0.34) / 2 + 0.1, F - 0.48 - i * 0.43);
    put(B, cb(W + 0.14, 0.2, 0.24, 0.04), wdD, 0, 0.1, F - 0.17); put(B, cb(W + 0.14, 0.14, 0.2, 0.04), wdD, 0, CH - 0.22, F - 0.15); put(B, cb(W + 0.7, 0.16, 1.9, 0.05), wdL, 0, CH - 0.07, F - 0.75); put(B, cb(W + 0.74, 0.07, 0.1, 0.02), wdD, 0, CH - 0.07, F + 0.21);
    // 台の前にかけた色の布（店の名前）と、丸い絵の札
    put(B, bx(W * 0.62, 1.0, 0.05), cm, 0, CH - 0.82, F - 0.11); for (let i = 0; i < 7; i++) put(B, C(0.14, 0.14, 0.05, 3), cm, -W * 0.31 + 0.3 + i * (W * 0.62 - 0.6) / 6, CH - 1.38, F - 0.11, [PI / 2, PI, 0]); put(B, bx(W * 0.62 + 0.1, 0.07, 0.07), BRASS, 0, CH - 0.33, F - 0.1);
    txt(B, o.name, 0.5, CH - 0.84, F - 0.07, 0.62, '#fff6e0'); medal(B, -W * 0.31 + 0.62, CH - 0.84, F - 0.08, 0.4, o.icon, c);
    // 柱・土台の石・はり・すじかい
    for (const s of [-1, 1]) for (const f of [-1, 1]) { const x = s * (W / 2 + 0.16), z = f * (F - 0.1) + (f > 0 ? 0.3 : 0); put(B, cb(0.26, PH, 0.26, 0.04), wdD, x, PH / 2, z); put(B, cb(0.44, 0.22, 0.44, 0.04), STONE2, x, 0.06, z); put(B, cb(0.34, 0.1, 0.34, 0.02), BRASS, x, PH - 0.4, z); if (f > 0) rod(B, wdD, [x - s * 0.1, PH - 1.3, z], [x - s * 1.2, PH - 0.12, z], 0.06, 0.06, 4); }
    for (const z of [F + 0.2, -F + 0.1]) put(B, cb(W + 1.0, 0.24, 0.2, 0.04), wdD, 0, PH - 0.02, z); for (const s of [-1, 1]) put(B, cb(0.2, 0.22, D + 0.5, 0.04), wdD, s * (W / 2 + 0.16), PH - 0.02, 0.15);
    // 日よけ: 前と後ろの2枚・たる木・むね木・波形のふち
    const RY = PH + 1.5, RZ = -0.25, EZ = F + 1.35, EY = PH + 0.3, BZ = -F - 0.55, BY = PH + 0.45, sl = (y1, z1, y2, z2, m, w, t) => put(B, bx(w, t, Math.hypot(y2 - y1, z2 - z1)), m, 0, (y1 + y2) / 2, (z1 + z2) / 2, [Math.atan2(y1 - y2, z2 - z1), 0, 0]);
    sl(RY, RZ, EY, EZ, aw, W + 1.4, 0.07).userData.solo = 0; sl(RY, RZ, BY, BZ, aw, W + 1.4, 0.07);
    for (let i = 0; i < 6; i++) { const x = -W / 2 - 0.3 + i * (W + 0.6) / 5, q = bx(0.1, 0.12, 1); for (const [y2, z2] of [[EY, EZ], [BY, BZ]]) { const m = put(B, q, wdM, x, (RY + y2) / 2 - 0.1, (RZ + z2) / 2, [Math.atan2(RY - y2, z2 - RZ), 0, 0]); m.scale.z = Math.hypot(RY - y2, z2 - RZ) - 0.1; } }
    put(B, C(0.11, 0.11, W + 1.9, 8), wdD, 0, RY + 0.06, RZ, [0, 0, PI / 2]); for (const s of [-1, 1]) { put(B, S(0.17, 10, 6), GOLDE, s * (W / 2 + 0.98), RY + 0.06, RZ); rod(B, wdD, [s * (W / 2 + 0.16), PH, RZ], [s * (W / 2 + 0.16), RY, RZ], 0.07, 0.07, 4); }
    { const n = 9, w = (W + 1.4) / n, sh = new THREE.Shape(); sh.moveTo(-w / 2, 0.02); sh.lineTo(-w / 2, -0.3); sh.absarc(0, -0.3, w / 2, PI, PI * 2, false); sh.lineTo(w / 2, 0.02); const q = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 8 }); for (let i = 0; i < n; i++) put(B, q, i % 2 ? pl(0xfff3dc, 0.9) : pl(c, 0.9), -W / 2 - 0.7 + (i + 0.5) * w, EY - 0.02, EZ + 0.0, [0.12, 0, 0]); put(B, C(0.035, 0.035, W + 1.5, 6), BRASS, 0, EY + 0.02, EZ + 0.03, [0, 0, PI / 2]); }
    // 料金の看板（むねの上）: わく・びょう・小さな屋根・料金の文字・丸い絵の札
    { const N = G(B, 0, RY + 0.12, RZ + 0.25), bw = 4.9, bh = 1.5; for (const s of [-1, 1]) put(N, cb(0.2, 0.7, 0.2, 0.03), wdD, s * (bw / 2 - 0.5), 0.3, 0); put(N, cb(bw, bh, 0.16, 0.05), wdL, 0, 0.6 + bh / 2, 0); for (const s of [-1, 1]) { put(N, cb(bw + 0.3, 0.2, 0.26, 0.04), wdD, 0, 0.6 + bh / 2 + s * (bh / 2 + 0.02), 0); put(N, cb(0.2, bh + 0.2, 0.26, 0.04), wdD, s * (bw / 2 + 0.05), 0.6 + bh / 2, 0); for (const t of [-1, 1]) put(N, S(0.07, 8, 5), GOLDE, s * (bw / 2 + 0.05), 0.6 + bh / 2 + t * (bh / 2 + 0.02), 0.14); }
      for (const s of [-1, 1]) put(N, bx(bw + 0.9, 0.08, 0.5), TILE(4, 1, 0x8a94a8), 0, 0.6 + bh + 0.3, s * 0.2, [s * 0.5, 0, 0]); put(N, C(0.07, 0.07, bw + 1.0, 6), IRON, 0, 0.6 + bh + 0.42, 0, [0, 0, PI / 2]);
      medal(N, -bw / 2 + 0.72, 0.6 + bh / 2, 0.09, 0.52, o.icon, c); const s = txt(N, o.price, 0.56, 0.6 + bh / 2 - 0.02, 0.1, 1.42); const mw = bw - 1.6; if (s.geometry.parameters.width > mw) s.scale.setScalar(mw / s.geometry.parameters.width); halo(N, 0, 0.6 + bh / 2, 0.6, 0xffd9a0, 5); }
    // 前のはりにさげた提灯と値札
    for (const s of [-1, 1]) chochin(B, s * (W / 2 - 0.55), PH - 0.14, F + 0.2, 1, s > 0 ? PAPER : PAPER_R, 0.3); [-1.5, -0.5, 0.5, 1.5].forEach((x, i) => tag(B, x, PH - 0.14, F + 0.2, GEMC[(i + o.k) % 4], 0.3 + (i % 2) * 0.22, (i - 1.5) * 0.05, 1.5));
    // 奥の棚: 背板・2段の棚板・つぼと小箱
    { const z = -F + 0.2; put(B, cb(W - 0.2, 3.3, 0.12, 0.03), wdM, 0, CH + 1.4, z - 0.1); for (const y of [CH + 0.75, CH + 1.85]) { put(B, cb(W - 0.3, 0.1, 0.62, 0.03), wdL, 0, y, z + 0.24); for (const s of [-1, 1]) rod(B, wdD, [s * (W / 2 - 0.5), y - 0.05, z + 0.5], [s * (W / 2 - 0.5), y - 0.45, z], 0.035, 0.035, 4); }
      const pot = L([[0.0001, 0], [0.16, 0], [0.24, 0.2], [0.2, 0.4], [0.12, 0.46], [0.15, 0.52], [0.0001, 0.5]], 10); for (let i = 0; i < 9; i++) { const x = -W / 2 + 0.6 + i * (W - 1.2) / 8, y = CH + (i % 2 ? 1.9 : 0.8), kk = (i + o.k) % 3; if (kk === 0) { put(B, pot, pl([0x4a7a9a, 0xb8623c, 0x5a8a5a][(i >> 1) % 3], 0.4), x, y, z + 0.25); put(B, C(0.13, 0.13, 0.04, 8), pl(0xe8d8b0), x, y + 0.52, z + 0.25); } else if (kk === 1) { put(B, cb(0.44, 0.34, 0.4, 0.03), pl([c, 0xfff3dc, 0x8a5a34][i % 3], 0.7), x, y + 0.17, z + 0.25); put(B, bx(0.46, 0.08, 0.42), BRASS, x, y + 0.2, z + 0.25); } else for (let j = 0; j < 3; j++) put(B, C(0.09, 0.09, 0.5, 8), pl([0xfff3dc, 0xe8c890, 0xf4ead2][j]), x + (j - 1) * 0.17, y + 0.09 + (j === 1 ? 0.15 : 0), z + 0.25, [PI / 2, 0, 0]); } }
    neko(B, W / 2 - 0.2, CH + 0.01, F - 0.3, -0.25, 1.15);
    return B; };

  // ---- 品物（台の上）。T = 天板の高さの組（手前が +z） ----
  // 金貨の段々: n枚ずつ高くなる山を横にならべ、それぞれに小さな値札を立てる
  const ladder = (T2, x0, z, list, dx = 0.62) => list.forEach((n, i) => { const x = x0 + i * dx; put(T2, C(0.24, 0.26, 0.04, 12), wdD, x, 0.02, z); const y = stack(T2, x, 0.04, z, n, { s: 0.42 }); put(T2, bx(0.012, 0.22, 0.012), INK, x, 0.11, z + 0.34); put(T2, cb(0.26, 0.17, 0.02, 0.01), CREAM, x, 0.26, z + 0.34, [-0.25, 0, 0]); put(T2, bx(0.18, 0.03, 0.01), pl(GEMC[i % 4]), x, 0.27, z + 0.352, [-0.25, 0, 0]); return y; });
  const phone = (T2, x, z, c, ry = 0) => { const q = G(T2, x, 0, z, ry); put(q, cb(0.5, 0.08, 0.34, 0.02), wdD, 0, 0.04, -0.06); const p = G(q, 0, 0.08, -0.06); p.rotation.x = -0.28; put(p, rb(0.42, 0.82, 0.06, 0.03), INK, 0, 0.42, 0); put(p, bx(0.36, 0.7, 0.01), em(c, 0.7), 0, 0.43, 0.034); put(p, bx(0.3, 0.1, 0.012), em(0xffffff, 0.6), 0, 0.68, 0.037); for (let i = 0; i < 4; i++) put(p, bx(0.13, 0.13, 0.012), em(0xffffff, 0.5), (i % 2 ? 0.08 : -0.08), 0.48 - (i >> 1) * 0.18, 0.037); return q; };
  const GOODS = {
    make(T2) {   // つくってほしい: ならんだ見本（ページ・スマホ2台）と、高くなっていく金貨の山、工具箱・かなづち・スパナ
      { const q = G(T2, -2.3, 0, -0.1, 0.25); put(q, cb(0.7, 0.08, 0.4, 0.02), wdD, 0, 0.04, 0); const p = G(q, 0, 0.08, 0); p.rotation.x = -0.3; put(p, cb(0.84, 0.62, 0.05, 0.02), CREAM, 0, 0.33, 0); put(p, bx(0.74, 0.16, 0.012), em(0xff8a3c, 0.5), 0, 0.5, 0.03); put(p, bx(0.34, 0.2, 0.012), em(0x7fe3ff, 0.5), -0.2, 0.26, 0.03); for (let i = 0; i < 3; i++) put(p, bx(0.32, 0.035, 0.012), pl(0x8a8f9c), 0.2, 0.33 - i * 0.07, 0.03); put(p, bx(0.2, 0.07, 0.012), em(0x06c755, 0.6), 0.14, 0.1, 0.03); }
      phone(T2, -1.4, -0.1, 0x06c755, 0.1); phone(T2, -0.7, -0.1, 0x39a0ff, -0.05); ladder(T2, -2.25, 0.5, [2, 3, 4, 6], 0.62);
      { const q = G(T2, 1.7, 0, -0.1, -0.2); put(q, rb(1.1, 0.46, 0.56, 0.06), RED, 0, 0.23, 0); put(q, cb(1.14, 0.1, 0.6, 0.03), pl(0x8a1f1a), 0, 0.5, 0); put(q, To(0.2, 0.035, 12, 5, PI), IRON, 0, 0.55, 0); put(q, cb(0.2, 0.14, 0.04, 0.01), BRASS, 0, 0.36, 0.29); }
      { const q = G(T2, 0.55, 0.05, 0.42, 0.5); put(q, C(0.045, 0.045, 0.8, 8), wdL, 0, 0, 0, [0, 0, PI / 2]); put(q, cb(0.2, 0.2, 0.42, 0.03), IRON, 0.42, 0.02, 0); }
      { const q = G(T2, 1.5, 0.03, 0.55, -0.3), sh = new THREE.Shape(); sh.moveTo(-0.5, -0.05); sh.lineTo(0.3, -0.05); sh.absarc(0.44, 0, 0.16, -2.6, 2.6, false); sh.lineTo(-0.5, 0.05); const h = new THREE.Path(); h.absarc(0.5, 0, 0.08, 0, PI * 2, true); sh.holes.push(h); put(q, new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 6 }), IRON, 0, 0, 0, [-PI / 2, 0, 0]); }
      for (let i = 0; i < 3; i++) gemAt(T2, 0.2 + i * 0.25, 0.14, -0.35, i, 0.1); },
    together(T2) {   // 一緒に進めたい: そろばん・ひらいた帳面と筆・月の暦・湯のみ2つ・小さな天秤
      { const q = G(T2, -1.5, 0.02, 0.45, 0.12), bead = L([[0.0001, -0.045], [0.06, 0], [0.0001, 0.045]], 8); put(q, cb(1.9, 0.07, 0.07, 0.015), wdD, 0, 0.06, -0.36); put(q, cb(1.9, 0.07, 0.07, 0.015), wdD, 0, 0.06, 0.36); put(q, cb(1.9, 0.05, 0.05, 0.01), wdD, 0, 0.07, -0.16); for (const s of [-1, 1]) put(q, cb(0.07, 0.07, 0.79, 0.015), wdD, s * 0.95, 0.06, 0);
        const l = []; for (let i = 0; i < 11; i++) { const x = -0.8 + i * 0.16; put(q, C(0.012, 0.012, 0.7, 4), pl(0xd8b070), x, 0.07, 0, [PI / 2, 0, 0]); l.push([x, 0.07, -0.26 + ((i * 3) % 2) * 0.05, PI / 2, 0, 0]); for (let j = 0; j < 4; j++) l.push([x, 0.07, -0.06 + j * 0.092 + (j >= (i * 5) % 5 ? 0.08 : 0), PI / 2, 0, 0]); } const im = kit.scatter(q, bead, pl(0x8a4a24, 0.35), l); im.receiveShadow = true; }
      { const q = G(T2, 0.3, 0.02, 0.4, -0.15); put(q, cb(1.1, 0.05, 0.74, 0.02), pl(0x2f4a8a), 0, 0.025, 0); for (const s of [-1, 1]) { put(q, cb(0.5, 0.05, 0.66, 0.02), CREAM, s * 0.26, 0.07, 0, [0, 0, s * -0.06]); for (let i = 0; i < 5; i++) put(q, bx(0.36, 0.006, 0.02), pl(0x8a8f9c), s * 0.26, 0.1, -0.22 + i * 0.1, [0, 0, s * -0.06]); } put(q, bx(0.06, 0.006, 0.03), RED, 0.36, 0.105, 0.18); rod(q, wdD, [0.75, 0.04, 0.3], [0.95, 0.04, -0.25], 0.022, 0.014, 6); put(q, L([[0.0001, 0], [0.11, 0], [0.13, 0.12], [0.07, 0.16], [0.0001, 0.15]], 10), INK, 0.95, 0, 0.5); }
      { const q = G(T2, 2.15, 0, -0.15, -0.3); put(q, cb(0.7, 0.06, 0.4, 0.02), wdD, 0, 0.03, 0); const p = G(q, 0, 0.06, 0.02); p.rotation.x = -0.24; put(p, cb(0.86, 0.9, 0.05, 0.02), CREAM, 0, 0.46, 0); put(p, cb(0.86, 0.2, 0.06, 0.02), RED, 0, 0.82, 0); for (const s of [-1, 1]) put(p, To(0.05, 0.014, 8, 4), IRON, s * 0.24, 0.93, 0, [0, PI / 2, 0]); for (let i = 0; i < 20; i++) put(p, bx(0.11, 0.11, 0.012), pl(0xc8d4ea), -0.3 + (i % 5) * 0.15, 0.6 - (i / 5 | 0) * 0.15, 0.03); put(p, bx(0.11, 0.11, 0.016), em(0x2f6fd8, 0.6), 0, 0.45, 0.032); }
      { const cup = L([[0.0001, 0], [0.1, 0], [0.14, 0.24], [0.12, 0.24], [0.09, 0.04], [0.0001, 0.04]], 10); for (const s of [-1, 1]) { put(T2, cup, pl(0x4a7a9a, 0.35), 1.25 + s * 0.2, 0, 0.55 + s * 0.08); put(T2, C(0.115, 0.115, 0.01, 10), pl(0x8ab84a, 0.3), 1.25 + s * 0.2, 0.2, 0.55 + s * 0.08); } }
      { const q = G(T2, -0.55, 0, -0.3, 0.2); put(q, L([[0.0001, 0], [0.3, 0], [0.26, 0.06], [0.06, 0.1], [0.04, 0.8], [0.08, 0.84], [0.0001, 0.86]], 10), BRASS); rod(q, BRASS, [-0.5, 0.8, 0], [0.5, 0.8, 0], 0.025, 0.025, 6); for (const s of [-1, 1]) { for (const d of [-1, 1]) rod(q, BRASS, [s * 0.5, 0.8, 0], [s * 0.5 + d * 0.16, 0.38, 0], 0.006, 0.006, 3); put(q, L([[0.0001, 0], [0.2, 0.03], [0.24, 0.08], [0.22, 0.08], [0.0001, 0.02]], 10), BRASS, s * 0.5, 0.32, 0); } stack(q, -0.5, 0.35, 0, 3, { s: 0.3 }); gemAt(q, 0.5, 0.46, 0, 1, 0.12); }
      ladder(T2, -2.6, -0.3, [5, 3], 0.56); },
    crew(T2) {   // 仲間と自分でつくる: 段にならべた色とりどりの開発キットの箱・リボンの贈りもの・旗・金貨
      { const q = G(T2, -1.1, 0, -0.2); for (let r = 0; r < 3; r++) put(q, cb(3.4, 0.2, 0.44, 0.03), wdM, 0, 0.1 + r * 0.2, -r * 0.4 + 0.2).scale.y = 1; const cols = [0xff8a3c, 0x39a0ff, 0x6ad36a, 0xffd24a, 0xb08cff, 0xff6a8a]; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) { const b = G(q, -1.47 + i * 0.42, 0.37 + r * 0.2, 0.2 - r * 0.4, ((i * 7 + r) % 5 - 2) * 0.06), c = cols[(i + r * 2) % 6]; put(b, cb(0.34, 0.34, 0.34, 0.03), pl(c, 0.55)); put(b, bx(0.36, 0.07, 0.36), CREAM, 0, 0.06, 0); put(b, bx(0.12, 0.12, 0.02), CREAM, 0, -0.04, 0.172); } }
      { const q = G(T2, 1.75, 0, 0.1, -0.25); put(q, rb(0.9, 0.7, 0.9, 0.05), pl(0xfff3dc, 0.6), 0, 0.35, 0); put(q, bx(0.92, 0.72, 0.18), RED, 0, 0.35, 0); put(q, bx(0.18, 0.72, 0.92), RED, 0, 0.35, 0); for (const s of [-1, 1]) put(q, To(0.17, 0.05, 10, 5), RED, s * 0.17, 0.78, 0, [0, 0, s * 0.5]); put(q, S(0.08, 8, 6), RED, 0, 0.74, 0); }
      { const q = G(T2, 2.7, 0, -0.35); put(q, C(0.14, 0.17, 0.08, 10), wdD, 0, 0.04, 0); rod(q, wdD, [0, 0, 0], [0, 1.3, 0], 0.025, 0.025, 6); put(q, ex([[0, 0], [0.62, 0.18], [0, 0.36]], 0.02), em(0x6ad36a, 0.4), 0.02, 0.9, 0); }
      ladder(T2, 0.75, 0.55, [3, 2], 0.56); for (let i = 0; i < 3; i++) gemAt(T2, 1.9 + i * 0.22, 0.14, 0.75, (i + 1) % 4, 0.1); },
  };

  // ---- 大きな天秤: 石の台・しんちゅうの柱・うで・くさり・皿。左の皿は金貨、右の皿はできあがったアプリ。つり合って、ゆっくりゆれる ----
  const scale = (P) => { const H = 8.6, R = 3.3;
    [[2.9, 0.4, 0], [2.3, 0.4, 0.4], [1.75, 0.36, 0.8]].forEach(([r, h, y], i) => { put(P, C(r, r + 0.12, h, 8), i % 2 ? STONE2 : STONE, 0, y + h / 2, 0, [0, PI / 8, 0]); put(P, To(r * 0.98, 0.05, 8, 4), GOLDE, 0, y + h, 0, [PI / 2, 0, PI / 8]); });
    put(P, L([[0.0001, 0], [1.2, 0], [1.25, 0.12], [1.0, 0.3], [0.5, 0.5], [0.34, 0.9], [0.5, 1.2], [0.52, 1.4], [0.3, 1.62], [0.22, 2.4], [0.2, 5.2], [0.36, 5.5], [0.4, 5.75], [0.24, 6.0], [0.2, H - 1.56], [0.34, H - 1.3], [0.0001, H - 1.2]], 16), BRASS, 0, 1.16, 0);
    for (const y of [2.1, 2.72, 3.6, 6.7]) put(P, To(y < 3 ? 0.5 : 0.25, 0.06, 16, 5), GOLDE, 0, y, 0, [PI / 2, 0, 0]);
    // 目もりの板と針
    { const q = G(P, 0, H - 1.6, 0.3); put(q, ex(Array.from({ length: 13 }, (_, i) => { const a = PI * 0.2 + i / 12 * PI * 0.6; return [Math.cos(a) * 1.5, Math.sin(a) * 1.5 - 0.5]; }).concat(Array.from({ length: 13 }, (_, i) => { const a = PI * 0.8 - i / 12 * PI * 0.6; return [Math.cos(a) * 0.9, Math.sin(a) * 0.9 - 0.5]; })), 0.06), CREAM); for (let i = 0; i < 9; i++) { const a = PI * 0.25 + i / 8 * PI * 0.5; put(q, bx(0.03, i % 4 ? 0.16 : 0.3, 0.02), i === 4 ? RED : INK, Math.cos(a) * 1.28, Math.sin(a) * 1.28 - 0.5, 0.04, [0, 0, a - PI / 2]); } }
    const Bm = mover(G(P, 0, H, 0));   // うで（まん中を支点にかたむく）
    put(Bm, cb(R * 2 + 0.3, 0.2, 0.2, 0.05), BRASS); put(Bm, cb(R * 1.2, 0.34, 0.24, 0.06), BRASS, 0, 0.02, 0); put(Bm, C(0.3, 0.3, 0.5, 14), GOLDE, 0, 0, 0, [PI / 2, 0, 0]); for (const s of [-1, 1]) { put(Bm, S(0.2, 10, 8), GOLDE, s * (R + 0.2), 0, 0); put(Bm, To(0.16, 0.035, 10, 5), GOLDE, s * R, -0.2, 0); put(Bm, To(0.34, 0.06, 12, 5, PI), BRASS, s * (R * 0.55), 0.16, 0); }
    rod(Bm, RED, [0, -0.1, 0.27], [0, -1.55, 0.27], 0.04, 0.012, 6); put(Bm, C(0.1, 0.1, 0.08, 10), RED, 0, 0, 0.27, [PI / 2, 0, 0]);
    put(P, L([[0.0001, 0], [0.34, 0.05], [0.4, 0.2], [0.2, 0.42], [0.16, 0.6], [0.0001, 0.62]], 12), GOLDE, 0, H + 0.1, 0); gemAt(P, 0, H + 1.12, 0, 0, 0.36, { ry: 0.3 }); halo(P, 0, H + 1.1, 0, 0xff8aa0, 4);
    // 皿（うでの両はしから、3本のくさりでさがる）
    const pans = [-1, 1].map((s) => { const q = mover(G(P, s * R, H - 0.2, 0)), dy = 3.3, pr = 1.5; for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3 + PI / 6, px = Math.cos(a) * pr * 0.92, pz = Math.sin(a) * pr * 0.92; rod(q, BRASS, [0, -0.12, 0], [px, -dy + 0.14, pz], 0.022, 0.022, 4); for (let j = 1; j < 6; j++) put(q, To(0.06, 0.016, 6, 4), GOLDE, px * j / 6, -0.12 - (dy - 0.26) * j / 6, pz * j / 6, [0, a, j % 2 ? PI / 2 : 0]); put(q, S(0.07, 6, 4), GOLDE, px, -dy + 0.14, pz); }
      put(q, L([[0.0001, 0], [0.5, 0.02], [1.2, 0.16], [pr, 0.36], [pr + 0.06, 0.4], [pr, 0.44], [1.16, 0.26], [0.5, 0.12], [0.0001, 0.1]], 20), BRASS, 0, -dy - 0.3, 0); put(q, To(pr + 0.02, 0.045, 24, 5), GOLDE, 0, -dy + 0.1, 0, [PI / 2, 0, 0]); put(q, S(0.14, 8, 6), GOLDE, 0, -dy - 0.34, 0);
      const T2 = G(q, 0, -dy - 0.2, 0);
      if (s < 0) { [[0, 0, 10], [0.8, 0.1, 7], [-0.8, 0.1, 8], [0.4, -0.72, 5], [-0.4, -0.72, 6], [0.4, 0.76, 6], [-0.42, 0.78, 4]].forEach(([x, z, n]) => stack(T2, x, 0.02 + Math.hypot(x, z) * 0.12, z, n, { s: 0.76, host: q })); }
      else { put(T2, cb(0.9, 0.1, 0.6, 0.03), wdD, 0, 0.07, 0); const p = G(T2, 0, 0.12, 0); p.rotation.x = -0.12; put(p, rb(1.0, 1.9, 0.14, 0.07), INK, 0, 0.95, 0); put(p, bx(0.86, 1.66, 0.02), em(0x2f6fd8, 0.55), 0, 0.97, 0.075); put(p, bx(0.7, 0.22, 0.02), em(0xffffff, 0.7), 0, 1.6, 0.082); for (let i = 0; i < 6; i++) put(p, rb(0.26, 0.26, 0.03, 0.05), em([0xff8a3c, 0x06c755, 0xffd24a, 0xff6a8a, 0x7fe3ff, 0xb08cff][i], 0.7), (i % 2 ? 0.2 : -0.2), 1.22 - (i >> 1) * 0.36, 0.082); gemAt(T2, 0.74, 0.3, 0.3, 2, 0.18, { host: q }); gemAt(T2, -0.74, 0.3, 0.34, 3, 0.16, { host: q }); halo(T2, 0, 1.1, 0.4, 0x7fb8ff, 3.4); }
      return q; });
    const pose = (a) => { Bm.rotation.z = a; pans.forEach((q, i) => { const s = i ? 1 : -1; q.position.set(s * R * Math.cos(a), H - 0.2 + s * R * Math.sin(a), 0); }); }; pose(0.02); kit.onFrame(g, (s) => pose(Math.sin(s * 0.8) * 0.035));
    pool(P, 0, 2.4, 9, 0xffc060); };

  // ---- 門: 石の土台の2本柱・かわら屋根のかさ木・「料金の目安」の額・大きな提灯・色の小旗 ----
  const gate = (P, hw) => { const H = 13;
    for (const s of [-1, 1]) { const x = s * hw; put(P, cb(1.5, 0.5, 1.5, 0.08), STONE, x, 0.25, 0); put(P, cb(1.15, 0.5, 1.15, 0.08), STONE2, x, 0.75, 0); put(P, C(0.34, 0.4, H, 12), wdR, x, 1 + H / 2, 0); for (const y of [1.25, 3.2, H - 1.0]) put(P, To(y < 2 ? 0.42 : 0.38, 0.07, 14, 5), GOLDE, x, y, 0, [PI / 2, 0, 0]); put(P, C(0.44, 0.44, 0.5, 12), IRON, x, 1.3, 0);
      rod(P, wdD, [x, H - 2.6, 0], [x + s * 1.5, H - 2.6, 0], 0.07, 0.07, 6); rod(P, wdD, [x, H - 3.6, 0], [x + s * 1.3, H - 2.66, 0], 0.05, 0.05, 4); const l = mover(chochin(P, x + s * 1.3, H - 2.66, 0, 1.9, PAPER, 0.5)); anim(l, { tilt: 0.07 }); }
    put(P, cb(hw * 2 + 3.4, 0.5, 0.56, 0.08), wdR, 0, H + 0.4, 0); put(P, cb(hw * 2 + 1.6, 0.36, 0.44, 0.06), wdR, 0, H - 0.9, 0); for (const s of [-1, 1]) { put(P, cb(0.36, 0.95, 0.4, 0.04), wdD, s * hw * 0.55, H - 0.25, 0); put(P, cb(0.7, 0.3, 0.7, 0.05), GOLDE, s * (hw * 2 + 3.4) / 2, H + 0.4, 0); }
    for (const s of [-1, 1]) { put(P, bx(hw * 2 + 4.4, 0.14, 1.5), TILE(8, 1, 0x8a94a8), 0, H + 1.1, s * 0.62, [s * 0.5, 0, 0]); for (let i = 0; i < 17; i++) { const x = (i - 8) * (hw * 2 + 4.1) / 16; put(P, C(0.11, 0.11, 0.12, 8), i % 2 ? GOLDE : IRON, x, H + 0.76, s * 1.3, [PI / 2, 0, 0]); put(P, bx(0.12, 0.14, 0.9), wdD, x, H + 0.9, s * 0.72, [s * 0.5, 0, 0]); } } put(P, C(0.16, 0.16, hw * 2 + 4.6, 8), IRON, 0, H + 1.5, 0, [0, 0, PI / 2]); for (const s of [-1, 1]) { put(P, cb(0.3, 0.6, 0.5, 0.05), IRON, s * (hw + 2.3), H + 1.62, 0); put(P, C(0.2, 0.2, 0.08, 12), GOLDE, s * (hw + 2.46), H + 1.62, 0, [0, 0, PI / 2]); }
    // 額（柱の間、はりの下にさげる）
    { const N = G(P, 0, H - 2.25, 0.12), bw = Math.min(7.4, hw * 2 - 2.6), bh = 1.9; for (const s of [-1, 1]) { rod(N, BRASS, [s * bw * 0.36, bh / 2, 0], [s * bw * 0.36, bh / 2 + 0.5, 0], 0.035, 0.035, 5); put(N, cb(bw + 0.36, 0.24, 0.3, 0.05), wdD, 0, s * (bh / 2 + 0.04), 0); put(N, cb(0.24, bh + 0.3, 0.3, 0.05), wdD, s * (bw / 2 + 0.06), 0, 0); for (const t of [-1, 1]) put(N, S(0.09, 8, 5), GOLDE, s * (bw / 2 + 0.06), t * (bh / 2 + 0.04), 0.16); }
      put(N, cb(bw, bh, 0.2, 0.04), CREAM); const s = txt(N, '料金の目安', 0, -0.03, 0.12, 1.8, '#5a1f1a'); const mw = bw - 0.5; if (s.geometry.parameters.width > mw) s.scale.setScalar(mw / s.geometry.parameters.width); coinAt(N, -bw / 2 - 0.06, bh / 2 + 0.62, 0.1, { hi: 1, s: 1.1, rx: PI / 2 }); coinAt(N, bw / 2 + 0.06, bh / 2 + 0.62, 0.1, { hi: 1, s: 1.1, rx: PI / 2 }); halo(N, 0, 0, 0.8, 0xffe2b0, 8); }
    // 小旗（額の下のつな）
    { const n = 9, tri = ex([[-0.3, 0], [0.3, 0], [0, -0.66]], 0.02); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = (t - 0.5) * (hw * 2 - 1.2); put(P, tri, pl([0xff8a3c, 0x39a0ff, 0x6ad36a, 0xffd24a][i % 4], 0.8), x, H - 3.5 + (t - 0.5) ** 2 * 1.4, 0.02, [0, 0, (t - 0.5) * 0.4]); } const pts = Array.from({ length: 11 }, (_, i) => { const t = i / 10; return new THREE.Vector3((t - 0.5) * (hw * 2 - 0.6), H - 3.5 + (t - 0.5) ** 2 * 1.4, 0); }); put(P, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.02, 4), pl(0xe8d8b0)); } };

  // ---- 蔵: 石の土台・なまこ壁・白いしっくい・かわら屋根・観音開きの厚い戸・格子窓。戸の中に金の延べ棒と金貨 ----
  const namako = new THREE.MeshStandardMaterial({ roughness: 0.8, map: cv(128, 128, (x) => { x.fillStyle = '#39404e'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#f2efe6'; x.lineWidth = 9; x.lineCap = 'round'; for (let i = -128; i <= 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 128, 128); x.stroke(); x.beginPath(); x.moveTo(i + 128, 0); x.lineTo(i, 128); x.stroke(); } }) }); namako.map.wrapS = namako.map.wrapT = THREE.RepeatWrapping; namako.map.repeat.set(5, 1.5);
  const kura = (P, sc = 1) => { P.scale.setScalar(sc); const W = 7.6, D = 6.6, H = 6.2, F = D / 2, tile = TILE(5, 2, 0x7a8498), pla = PLAST(2, 1);
    put(P, cb(W + 0.9, 0.9, D + 0.9, 0.1), M(0xd8d0c4, { tex: ['ishigaki', 4, 1], roughness: 0.95 }), 0, 0.45, 0); put(P, bx(W, 2.3, D), namako, 0, 0.9 + 1.15, 0); put(P, cb(W + 0.16, 0.2, D + 0.16, 0.04), CREAM, 0, 3.26, 0); put(P, bx(W - 0.1, H - 3.2, D - 0.1), pla, 0, 3.3 + (H - 3.2) / 2, 0);
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(P, cb(0.5, H - 0.6, 0.5, 0.06), pla, a * (W / 2 - 0.2), 0.9 + (H - 0.6) / 2, b * (F - 0.2));
    // 屋根（つま入り: 前に三角の壁）
    const rh = 2.6, sl = Math.hypot(W / 2 + 0.9, rh), ang = Math.atan2(rh, W / 2 + 0.9); for (const s of [-1, 1]) { put(P, bx(sl + 0.3, 0.3, D + 1.9), tile, s * (W / 4 + 0.45), H + 0.5 + rh / 2, 0, [0, 0, -s * ang]); put(P, cb(sl + 0.3, 0.16, 0.24, 0.04), CREAM, s * (W / 4 + 0.45), H + 0.34 + rh / 2, F + 0.86, [0, 0, -s * ang]); }
    for (const f of [-1, 1]) put(P, ex([[-W / 2, 0], [W / 2, 0], [0, rh * W / (W + 1.8)]], 0.3), pla, 0, H + 0.4, f * (F - 0.2)); put(P, C(0.26, 0.26, D + 2.3, 8), IRON, 0, H + 0.62 + rh, 0, [PI / 2, 0, 0]); for (const f of [-1, 1]) { put(P, cb(0.9, 0.9, 0.3, 0.08), IRON, 0, H + 0.8 + rh, f * (F + 1.0)); put(P, C(0.26, 0.26, 0.1, 14), GOLDE, 0, H + 0.86 + rh, f * (F + 1.17), [PI / 2, 0, 0]); }
    put(P, cb(W + 0.5, 0.36, 0.4, 0.05), wdD, 0, H + 0.36, F + 0.1);
    // つまの紋（金貨）と格子窓
    coinAt(P, 0, H + 1.45, F + 0.02, { hi: 1, s: 1.5, rx: PI / 2 }); { const y = 5.0; put(P, cb(1.7, 1.5, 0.3, 0.06), pla, 0, y, F + 0.04); put(P, bx(1.2, 1.0, 0.1), lit(0xffb860), 0, y, F + 0.16); for (let i = 0; i < 4; i++) put(P, bx(0.07, 1.0, 0.07), IRON, -0.42 + i * 0.28, y, F + 0.22); for (const s of [-1, 1]) put(P, cb(0.62, 1.3, 0.18, 0.05), pla, s * 1.2, y, F + 0.3, [0, s * -0.9, 0]); halo(P, 0, y, F + 0.5, 0xffb060, 3.5); }
    // 戸口（中は明るい）と観音開きの戸、戸の中の金
    put(P, cb(3.5, 3.9, 0.3, 0.06), pla, 0, 0.9 + 1.95, F + 0.06); put(P, bx(2.6, 3.3, 0.12), lit(0xffb860), 0, 0.9 + 1.65, F + 0.2); put(P, cb(3.1, 0.3, 0.9, 0.05), STONE2, 0, 0.75, F + 0.5); put(P, cb(3.8, 0.3, 1.4, 0.05), STONE, 0, 0.45, F + 0.9);
    for (const s of [-1, 1]) { const d = G(P, s * 1.34, 0.9, F + 0.24, s * 1.95); put(d, cb(1.34, 3.4, 0.4, 0.07), pla, s * -0.67, 1.7, 0); put(d, cb(1.0, 3.0, 0.5, 0.07), pla, s * -0.67, 1.7, 0); put(d, cb(0.7, 2.6, 0.6, 0.07), CREAM, s * -0.67, 1.7, 0); for (const y of [0.6, 2.8]) { put(d, cb(0.8, 0.16, 0.66, 0.03), IRON, s * -0.4, y, 0); put(d, C(0.09, 0.09, 0.4, 8), IRON, 0, y, 0); } put(d, To(0.14, 0.03, 10, 4), BRASS, s * -1.1, 1.7, 0.32); }
    { const bar = join([[ex([[-0.34, 0], [0.34, 0], [0.26, 0.2], [-0.26, 0.2]], 0.36), null]]), l = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - r; i++) l.push([-0.86 + (i + r * 0.5) * 0.74 - 0.25, 0.92 + r * 0.21, F + 0.42, 0, 0, 0]); const im = kit.scatter(P, bar, GOLDE, l); im.receiveShadow = true; stack(P, 0.95, 0.9, F + 0.48, 6, { s: 0.5 }); stack(P, 0.62, 0.9, F + 0.68, 3, { s: 0.5 }); }
    chochin(P, -2.3, 4.5, F + 0.7, 1.3, PAPER, 0.4); rod(P, wdD, [-2.3, 4.5, F], [-2.3, 4.5, F + 0.75], 0.05, 0.05, 4); halo(P, 0, 2.6, F + 1, 0xffb060, 6); pool(P, 0, F + 2.6, 9, 0xffb060); };

  // ================= ならべる =================
  // 奥には次の場面へつづく光の門・しげみ・柵があるので、手前の 30 ほどの長さに収める（スマホは場面が 0.78 倍なので、全体を少し奥へ送る）
  const ZO = mob ? -3 : 0, DS = mob ? 8.4 : 10.2, CL = [-(mob ? 8.4 : 9.2), 7 + ZO], CR2 = [mob ? 8.4 : 9.2, 4.5 + ZO], SCL = [-(mob ? 8.8 : 9.8), -10.5 + ZO];
  // 石だたみ（道の両わきの広場。道には乗らない）
  { const pos = [], uv = [], idx = []; let n = 0; for (const s of [-1, 1]) { const base = n; let k = 0; for (let z = 20 + ZO; z >= -17.5 + ZO * 2.6; z -= 1.5, k++) { const w = 11 + Math.sin(z * 0.37 + s) * 1.2 - Math.max(0, z - 12 - ZO) * 1.3 - Math.max(0, -11.5 + ZO * 2.6 - z) * 1.8, x0 = roadX(z) + s * 3.52, x1 = roadX(z) + s * (3.52 + Math.max(0.5, w)); pos.push(x0, 0.1, z, x1, 0.1, z); uv.push(x0 / 4.5, z / 4.5, x1 / 4.5, z / 4.5); if (k) { const a = base + (k - 1) * 2; if (s > 0) idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); else idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } n += 2; } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: 0xb39c96, map: T('road', 1, 1), roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); m.receiveShadow = true; m.userData.solo = 1; g.add(m); }

  // 門（道をまたぐ。額は頭上高く）
  gate(at(0, mob ? 9.5 : 12), mob ? 5.5 : 6.4);
  for (const s of [-1, 1]) toro(g, roadX(mob ? 9 : 11.5) + s * (mob ? 9.4 : 10.6), mob ? 10 : 12.6, 1.25);
  // 3つの店
  const SHOPS = [{ s: -1, z: -1, c: 0xf07a2a, price: '10万円〜', name: 'つくってほしい', icon: 'make', k: 0 }, { s: 1, z: -3.5, c: 0x2f7fd8, price: '5.5万円/月〜', name: '一緒に進めたい', icon: 'together', k: 1 }, { s: 1, z: -12, c: 0x3f9a58, price: '16,500円/月', name: '仲間と自分でつくる', icon: 'crew', k: 2 }];
  SHOPS.forEach((o) => { const P = at(o.s * (DS + (o.k === 2 ? 0.6 : 0)), o.z + ZO, face(o.s, mob ? 0.3 : 0.42)), B = stall(P, o); GOODS[o.icon](G(B, 0, 1.96, 0.75)); pool(P, 0, 3.4, 10, 0xffb868);
    // 店のわき: たる・木箱・麻ぶくろ・金貨の山
    const e = o.s * -1; barrel(P, e * 4.5, 1.2, 1.1); stack(P, e * 4.5, 1.1 * 1.42 + 0.02, 1.2, 4, { s: 0.6 }); crate(P, e * 4.6, 0, -0.4, 1.2, 0.3); crate(P, e * 4.55, 1.2 * 1.02, -0.4, 0.8, -0.2); sack(P, -e * 4.4, 1.5, 1.1); sack(P, -e * 4.9, 0.6, 0.9); crate(P, -e * 4.5, 0, -0.7, 1.0, -0.4); gemAt(P, -e * 4.5, 1.32, -0.7, o.k, 0.3, { crystal: 1 }); gemAt(P, -e * 4.2, 1.2, -0.5, (o.k + 2) % 4, 0.2, { crystal: 1, rz: 0.5 }); });
  // 宝箱（手前の左右）
  { const P = at(CL[0], CL[1], face(-1, 0.55)); P.scale.setScalar(1.15); chest(P, { k: 0 }); const Q = at(CR2[0], CR2[1], face(1, 0.5)); chest(Q, { k: 2, open: -1.0 }); }
  // 大きな天秤（左の奥）
  scale(at(SCL[0], SCL[1], face(-1, 0.75)));
  // 蔵（左右の奥）
  kura(at(-(mob ? 17.5 : 19.5), -5.5 + ZO, face(-1, 0.7)), 1.2); kura(at(mob ? 18 : 20, -8.5 + ZO, face(1, 0.75)), 1.1);
  // のぼり
  [[1, 8.6, 5.9, '明朗会計', 0xc8342c], [-1, 10, 5.9, '固定額', 0x3f9a58], [1, -8.5, 6.3, '30日無料', 0xd88a1a], [-1, -15, 6.2, '税込の目安', 0x2f7fd8]].forEach(([s, z, d, t, c]) => nobori(at(s * d, z + ZO, 0), 0, 0, t, c, s));
  // 提灯のつな: 道をはさんだ高い柱の間を、ジグザグにわたす（道の上は高く）
  { const PZ = [[-1, 3.2], [1, 0.7], [-1, -6.2], [1, -7.8], [-1, -14.2], [1, -15.8]], hw = 4.45, top = 14.4, tops = PZ.map(([s, z0]) => { const z = z0 + ZO; const x = roadX(z) + s * hw; put(g, cb(0.9, 0.5, 0.9, 0.06), STONE2, x, 0.25, z); put(g, C(0.13, 0.19, top, 8), wdD, x, top / 2 + 0.3, z); put(g, To(0.2, 0.04, 10, 4), GOLDE, x, 1.2, z, [PI / 2, 0, 0]); put(g, L([[0.0001, 0], [0.2, 0.04], [0.26, 0.2], [0.12, 0.4], [0.0001, 0.62]], 10), GOLDE, x, top + 0.3, z); return [x, top + 0.2, z]; });
    const body = [[], []], caps = [], sp = S(0.3, 10, 8), cap = join([[C(0.15, 0.17, 0.08, 8), mat4(0, 0.36, 0)], [C(0.17, 0.15, 0.08, 8), mat4(0, -0.36, 0)], [C(0.01, 0.01, 0.34, 4), mat4(0, 0.56, 0)]]); let k = 0;
    for (let i = 0; i < tops.length - 1; i++) { const a = tops[i], b = tops[i + 1], n = 7, pts = []; for (let j = 0; j <= 12; j++) { const t = j / 12; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] - Math.sin(t * PI) * 1.9, a[2] + (b[2] - a[2]) * t)); } put(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.03, 4), INK);
      for (let j = 1; j <= n; j++, k++) { const t = j / (n + 1), x = a[0] + (b[0] - a[0]) * t, y = a[1] - Math.sin(t * PI) * 1.9 - 0.74, z = a[2] + (b[2] - a[2]) * t; body[k % 2].push([x, y, z, 0, 0, 0]); caps.push([x, y, z, 0, 0, 0]); halo(g, x, y, z, k % 2 ? 0xff6a4a : 0xffb060, 2.3); } }
    sp.scale(1, 1.2, 1); body.forEach((l, j) => { const m = kit.scatter(g, sp, j ? PAPER_R : PAPER, l); m.castShadow = false; }); kit.scatter(g, cap, INK, caps).castShadow = false; }

  // ---- 宙を舞う金貨: 宝箱と天秤の上で、ゆっくり回りながら上下する（1つにまとめて毎フレーム動かす） ----
  { const src = [[CL[0], CL[1], 6.6], [CR2[0], CR2[1], 6.0], [SCL[0], SCL[1], 12.6]], n = mob ? 13 : 16, list = [], d = new THREE.Object3D(); d.rotation.order = 'YXZ';
    for (let i = 0; i < n; i++) { const [dd, z, y] = src[i % 3], a = i * 2.4; list.push([roadX(z) + dd + Math.cos(a) * 1.2, y + (i / 3 | 0) * 0.85 + (i % 2) * 0.3, z + Math.sin(a) * 1.3, 0.8 + (i % 3) * 0.5, i * 1.7, 0.95 + (i % 3) * 0.2]); }
    const im = new THREE.InstancedMesh(coinHi, GOLDE, n), im2 = new THREE.InstancedMesh(coinHi, SILVER, 3); for (const m of [im, im2]) { m.frustumCulled = false; m.castShadow = true; g.add(m); }
    const mv = (s) => { let a = 0, b = 0; list.forEach(([x, y, z, sp, ph, sc], i) => { d.position.set(x, y + Math.sin(s * 0.9 + ph) * 0.35, z); d.rotation.set(PI / 2, s * sp + ph, 0); d.scale.setScalar(sc); d.updateMatrix(); if (i % 5 === 4 && b < 3) im2.setMatrixAt(b++, d.matrix); else im.setMatrixAt(a++, d.matrix); }); im.count = a; im2.count = b; im.instanceMatrix.needsUpdate = im2.instanceMatrix.needsUpdate = true; }; mv(0); kit.onFrame(g, mv);
    list.forEach(([x, y, z], i) => { if (i % 2 === 0) halo(g, x, y, z, 0xffe9a0, 1.6); }); }

  // ================= 仕上げ: まとめて描く =================
  g.updateWorldMatrix(true, true);
  // 金貨・宝石（種類ごとに1つ）
  inst.forEach(({ geo, mat, host, l }) => { host.updateWorldMatrix(true, false); const inv = new THREE.Matrix4().copy(host.matrixWorld).invert(), m = new THREE.InstancedMesh(geo, mat, l.length), mx = new THREE.Matrix4(); l.forEach(([p, lm], i) => { p.updateWorldMatrix(true, false); mx.multiplyMatrices(inv, p.matrixWorld).multiply(lm); m.setMatrixAt(i, mx); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; host.add(m); });
  // 灯りのにじみ（点の集まり）と、地面に落ちる明かり
  { const dot = cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), v = new THREE.Vector3(), cc = new THREE.Color(), bySize = new Map(); for (const h of halos) { const k = h[5] < 2 ? 1.6 : h[5] < 3 ? 2.4 : h[5] < 5 ? 4 : 7; if (!bySize.has(k)) bySize.set(k, []); bySize.get(k).push(h); }
    bySize.forEach((l, size) => { const pos = new Float32Array(l.length * 3), col = new Float32Array(l.length * 3); l.forEach(([p, x, y, z, c], i) => { p.updateWorldMatrix(true, false); v.set(x, y, z).applyMatrix4(p.matrixWorld).applyMatrix4(inv); pos.set([v.x, v.y, v.z], i * 3); cc.set(c); col.set([cc.r, cc.g, cc.b], i * 3); }); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3)); const pt = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, size: size * (mob ? 0.78 : 1), vertexColors: true, transparent: true, opacity: size > 5 ? 0.3 : size > 3 ? 0.4 : 0.6, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); pt.frustumCulled = false; g.add(pt); });
    const pg = new THREE.PlaneGeometry(1, 1); pg.rotateX(-PI / 2); const pm = new THREE.MeshBasicMaterial({ map: dot, color: 0xffb060, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), im = new THREE.InstancedMesh(pg, pm, pools.length), d = new THREE.Object3D(); pools.forEach(([p, x, z, s], i) => { p.updateWorldMatrix(true, false); v.set(x, 0, z).applyMatrix4(p.matrixWorld).applyMatrix4(inv); d.position.set(v.x, 0.16, v.z); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.frustumCulled = false; g.add(im); }
  // 動くかたまりは中で、のこりは全体で1つずつにまとめる
  for (const q of movers) bake(q); bake(g);
}
