// 相談から、時間が生まれるまで: 手前から奥へ7つの場所が左右交互にならび、細い光の線でつながる（1 相談 2 つくる 3 業務の棚卸し 4 つなげる業務を選ぶ 5 つなぎ方を設計 6 全部つなげる 7 余白の時間）。
// どの場所も小さな舞台になっていて、店主（めがね・紺の前かけ）と、うちの担当（つんつん頭）と、AIのロボットがその段を演じている。今の段は光の柱で示す
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。
export default function (g, kit) {
  const { THREE, M, Gl, Ad, Sm, put, box, rbox, cyl, cone, anim, rnd, sign, WOOD, TILE, GRAN, PLAST, INK, WHITE, GLASS, COPPER, DARK, STEEL, GOLDE, scatter, mii, V3, lathe, tube, ext, starG, heartG, rod, cv, glow, pillar, prop, phoneObj, flowers, pawn, stripe } = kit;
  // ---- この場面だけの部品（面の数をおさえた形） ----
  const PI = Math.PI, RB = rbox(1, 1, 1, 0.1).constructor;
  const rb = (w, h, d, r = 0.06) => new RB(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));   // 角を落とした箱（軽い）
  const C = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s), S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h), To = (r, t, s = 24, ts = 6, arc = PI * 2) => new THREE.TorusGeometry(r, t, ts, s, arc);
  const G = (p, x = 0, y = 0, z = 0, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q; };
  const cl = (c) => M(c, { tex: ['cloth', 1, 1], roughness: 0.9 }), pl = (c) => M(c, { roughness: 0.45 }), em = (c, k = 0.35) => M(c, { roughness: 0.4, emissive: c, emissiveIntensity: k });
  const wd = WOOD(1, 1, 0x8a5a34), wl = WOOD(2, 2, 0xd8a868), wm = WOOD(2, 1, 0x9a6a3c), plast = PLAST(2, 1), paper = M(0xffffff, { tex: ['paper', 1, 1], roughness: 0.9 }), card = M(0xc9a070, { tex: ['paper', 1, 1], roughness: 1 }), leaf = M(0x3f8c4a, { tex: ['leaves', 1, 1], roughness: 1 }), RW = M(0xf4f6fa, { roughness: 0.35, metalness: 0.1 }), APRON = cl(0x2f4a8a), GREY = M(0x8a93a8, { roughness: 0.5, metalness: 0.4 }), RED = pl(0xd8341f);
  const NOTE = [0xffe27a, 0xff9ab8, 0x9ae0ff, 0xb8f09a, 0xffc48a], C4 = [0xff6b6b, 0x7fe3ff, 0xffb24a, 0x6ad36a];
  // 歯車（歯のついた輪を押し出す）
  const gearG = (r, n, d) => { const s = new THREE.Shape(), ri = r * 0.8, w = PI / n; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; [[ri, -0.5], [r, -0.28], [r, 0.28], [ri, 0.5]].forEach(([q, f], j) => { const x = Math.cos(a + f * w) * q, y = Math.sin(a + f * w) * q; if (i + j) s.lineTo(x, y); else s.moveTo(x, y); }); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * 0.46, 0, PI * 2, true); s.holes.push(h); const q = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * 0.12, bevelThickness: d * 0.12, bevelSegments: 1, curveSegments: 20 }); q.translate(0, 0, -d / 2); return q; };
  const cog = (p, x, y, z, r, mt, sp, n = 12) => { const w = G(p, x, y, z); put(w, gearG(r, n, r * 0.3), mt); put(w, C(r * 0.2, r * 0.2, r * 0.44, 16), mt, 0, 0, 0, [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) put(w, box(r * 1.0, r * 0.13, r * 0.2), mt, 0, 0, 0, [0, 0, i * PI / 3]); anim(w, { spinZ: sp }); return w; };
  // 人: 店主（めがね・紺の前かけ）と担当（つんつん頭・黒い服・オレンジの名札）。L・R = 腕の向き [前へ, 横へ]
  // 人の形（scene.js の mii と同じ見た目で、面の数を1/4に。体・頭をそれぞれ1つの立体にまとめる）
  const fig = (p, x, z, o) => { const a = new THREE.Group(); a.position.set(x, 0, z); a.scale.setScalar(o.s); a.rotation.y = o.ry || 0;
    const skin = M(0xf6cfa6, { roughness: 0.6 }), shirt = M(o.shirt, { roughness: 0.7 }), pants = M(o.pants, { roughness: 0.8 }), hair = M(o.hair, { roughness: 0.55 }), ink = M(0x241a16, { roughness: 0.5 });
    for (const s of [-1, 1]) { put(a, C(0.13, 0.11, 0.62, 10), pants, s * 0.17, 0.33, 0); put(a, S(0.16, 10, 6), WHITE, s * 0.17, 0.07, 0.06).scale.set(1, 0.6, 1.5); }
    put(a, C(0.2, 0.36, 0.72, 16), shirt, 0, 0.96, 0); put(a, S(0.2, 12, 8), shirt, 0, 1.3, 0).scale.set(1, 0.5, 1);
    const arm = (s, up) => { const r = new THREE.Group(); r.position.set(s * 0.24, 1.24, 0); put(r, C(0.075, 0.065, 0.5, 8), shirt, 0, -0.25, 0); put(r, S(0.09, 8, 6), skin, 0, -0.53, 0); r.rotation.z = s * (up ? 2.5 : 0.35); a.add(r); return r; };
    const arms = [arm(-1, false), arm(1, o.wave)]; if (o.wave) anim(arms[1], { swing: 0.3, base: 2.5 });
    const hd = new THREE.Group(); hd.position.set(0, 1.86, 0); put(hd, S(0.5, 24, 16), skin).scale.set(1, 1.06, 0.96);
    for (const s of [-1, 1]) { put(hd, S(0.055, 8, 6), ink, s * 0.17, 0.03, 0.445).scale.set(1, 1.5, 0.5); put(hd, box(0.15, 0.03, 0.03), ink, s * 0.17, 0.2, 0.445, [0, 0, s * -0.12]); put(hd, S(0.07, 8, 6), M(0xffa8a0, { roughness: 0.8 }), s * 0.3, -0.1, 0.37).scale.set(1, 0.6, 0.4); }
    put(hd, S(0.045, 6, 5), M(0xe8b088, { roughness: 0.6 }), 0, -0.07, 0.48); put(hd, To(0.12, 0.018, 12, 5, PI), ink, 0, -0.17, 0.44, [0, 0, PI]);
    put(hd, new THREE.SphereGeometry(0.535, 20, 10, 0, PI * 2, 0, 1.22), hair, 0, 0.03, -0.02, [-0.42, 0, 0]); put(hd, new THREE.SphereGeometry(0.545, 16, 10, PI - 0.5, PI + 1, 0.5, 1.3), hair, 0, 0.02, -0.02);
    if (o.style === 'spiky') for (let k = 0; k < 7; k++) { const t = k / 6 * PI; put(hd, new THREE.ConeGeometry(0.13, 0.36, 6), hair, Math.cos(t) * 0.36, 0.44 + Math.sin(t) * 0.14, 0.1 - (k % 2) * 0.24, [0.2, 0, Math.cos(t) * -0.8]); }
    a.add(hd); anim(hd, { nodz: 1 }); anim(a, {}); p.add(a); return { a, arms, hd }; };
  // 人: 店主（めがね・紺の前かけ）と担当（つんつん頭・黒い服・オレンジの名札）。L・R = 腕の向き [前へ, 横へ]
  const who = (p, x, z, ry, kind, o = {}) => { const s = o.s || 1.3, base = kind === 'owner' ? { style: 'short', hair: 0x2a2422, shirt: 0x9a9fac, pants: 0x3a4058 } : { style: 'spiky', hair: 0x1c1a1e, shirt: 0x2c2e3a, pants: 0x2c2e3a };
    const { a, arms, hd } = fig(p, x, z, { ...base, ry, s, wave: o.wave }); a.position.y = o.y || 0;
    if (o.L) arms[0].rotation.set(o.L[0], 0, o.L[1]); if (o.R && !o.wave) arms[1].rotation.set(o.R[0], 0, o.R[1]);
    if (kind === 'owner') { put(a, new THREE.CylinderGeometry(0.215, 0.385, 0.74, 14, 1, true, -1.25, 2.5), APRON, 0, 0.95, 0.01); put(a, box(0.26, 0.26, 0.03), APRON, 0, 1.3, 0.2, [-0.25, 0, 0]); put(a, box(0.2, 0.14, 0.02), pl(0x4a6ab0), 0, 0.86, 0.335, [-0.22, 0, 0]); }
    else put(a, box(0.15, 0.19, 0.03), pl(0xff8a3c), 0.02, 1.02, 0.31, [-0.2, 0, 0]);
    if (kind === 'owner') { for (const d of [-1, 1]) put(hd, To(0.105, 0.016, 16, 5), INK, d * 0.17, 0.03, 0.47); put(hd, box(0.12, 0.02, 0.02), INK, 0, 0.04, 0.49); }
    if (o.hd) hd.rotation.x = o.hd; cur.actors.push({ a, hd, y: a.position.y, hx: hd.rotation.x }); cur.blobs.push([a, 1.25 * s]); return { a, arms, hd }; };
  // AIのロボット: 白くて丸い体・黒い顔の窓に笑った目・アンテナ・浮いている
  const robot = (p, x, y, z, ry, s = 1, o = {}) => { const r = G(p, x, y, z, ry), c = o.c || 0x39d0ff; r.scale.setScalar(s);
    put(r, lathe([[0.01, 0.05], [0.26, 0.08], [0.5, 0.36], [0.54, 0.78], [0.42, 1.14], [0.01, 1.22]], 12), RW); put(r, To(0.53, 0.045, 24, 6), em(c, 0.9), 0, 0.62, 0, [PI / 2, 0, 0]); put(r, rb(0.36, 0.26, 0.08, 0.06), em(c, 0.9), 0, 0.88, 0.5, [-0.12, 0, 0]); put(r, C(0.16, 0.2, 0.16, 12), STEEL, 0, 1.27, 0);
    put(r, rbox(1.2, 0.86, 0.92, 0.32), RW, 0, 1.78, 0); put(r, rbox(0.96, 0.54, 0.3, 0.14), GLASS, 0, 1.78, 0.34);
    for (const d of [-1, 1]) { put(r, To(0.1, 0.03, 12, 6, PI), Gl(0x7fe3ff), d * 0.22, 1.77, 0.5); put(r, C(0.15, 0.15, 0.14, 14), em(c, 0.9), d * 0.63, 1.78, 0, [0, 0, PI / 2]); }
    put(r, To(0.09, 0.022, 10, 6, PI), Gl(0x7fe3ff), 0, 1.68, 0.5, [0, 0, PI]); rod(r, STEEL, [0, 2.2, 0], [0, 2.5, 0], 0.025); put(r, S(0.09, 10, 8), Gl(c), 0, 2.56, 0);
    const arm = (d, h) => { const sh = [d * 0.5, 1.02, 0.05]; put(r, S(0.12, 10, 8), STEEL, ...sh); put(r, tube([sh, [(sh[0] + h[0]) / 2 + d * 0.12, (sh[1] + h[1]) / 2 - 0.08, (sh[2] + h[2]) / 2], h], 0.075, 8, 8), RW); put(r, S(0.14, 10, 8), em(c, 0.9), ...h); };
    arm(-1, o.L || [-0.74, 0.6, 0.2]); arm(1, o.R || [0.74, 0.6, 0.2]);
    put(r, new THREE.ConeGeometry(0.24, 0.5, 12, 1, true), Ad(c, 0.5), 0, -0.2, 0, [PI, 0, 0]); glow(r, 0, -0.25, 0, 1.8, c, 0.6);
    anim(r, { bob: 0.3 }); cur.blobs.push([r, 1.5 * s]); return r; };
  // 紙の山（1つの型を並べる）。list = [x, y(底), z, 枚数]
  const sheets = (p, list, w = 0.7, d = 0.95) => { const l = []; list.forEach(([x, y, z, n]) => { for (let j = 0; j < n; j++) l.push([x + (rnd() - 0.5) * 0.08, y + 0.03 + j * 0.06, z + (rnd() - 0.5) * 0.08, 0, (rnd() - 0.5) * 0.5, 0]); }); return scatter(p, box(w, 0.05, d), paper, l); };
  // 机（天板と4本の脚、下に横木）
  const desk = (p, x, z, ry, w, d, h = 1.15) => { const t = G(p, x, 0, z, ry); put(t, rb(w, 0.12, d, 0.05), wl, 0, h, 0); put(t, rb(w - 0.3, 0.16, d - 0.3, 0.04), wd, 0, h - 0.12, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) put(t, rb(0.14, h - 0.1, 0.14, 0.04), wd, a * (w / 2 - 0.2), (h - 0.1) / 2, b * (d / 2 - 0.2)); for (const a of [-1, 1]) put(t, box(0.08, 0.08, d - 0.5), wd, a * (w / 2 - 0.2), 0.3, 0); return t; };
  // ノートPC（rep の前に置く。画面は -z 向き = 奥の人に見せる）
  const laptop = (p, x, y, z, ry = 0) => { const t = G(p, x, y, z, ry); put(t, rb(0.9, 0.05, 0.62, 0.02), GREY, 0, 0.03, 0); put(t, rb(0.9, 0.6, 0.05, 0.02), GREY, 0, 0.33, 0.33, [0.25, 0, 0]); put(t, box(0.8, 0.5, 0.01), Gl(0xbfe8ff), 0, 0.33, 0.3, [0.25, 0, 0]); put(t, C(0.09, 0.09, 0.01, 12), Gl(0xff8a3c), 0, 0.34, 0.365, [PI / 2 + 0.25, 0, 0]); return t; };

  // ---- 7つの場所: [x, z, 半径, 床の高さ, 色, 舞台の向き, 大きさ] ----
  const mob = kit.mobile, still = kit.reduce, live = kit.live, SD = mob ? -1 : 1;   // SD: 1つ目が道の右（パソコン）か左（スマホ。右に立つ案内役と重ならないように）か
  const P = [[9.5, 10.5, 4.4, 0.5, 0x7fe3ff, -0.95, 1], [-10.1, 4.5, 5, 1.2, 0xff9a4a, 0.85, 1], [10.1, -1.5, 5, 2, 0xffd24a, -0.7, 1], [-10.1, -7.5, 5, 2.9, 0xb08cff, 0.6, 1], [10.1, -13.5, 5, 3.8, 0x39d0ff, -0.5, 1], [-10.6, -20, 5.4, 4.8, 0x6ad36a, 0.45, 1], [10.8, -27.5, 5.6, 5.9, 0xff7aa8, -0.4, 1]];
  // スマホ（縦長）は画面の横がせまく、手前の2つが外へ出てしまう。全体を奥へ送り、奥ほど大きく・高くして、左右交互の「のぼり階段」にならべる。
  // x は道のまん中から測る（道が曲がっていても、土台のふちが道から 5 はなれる）。[カメラからの距離, 大きさ, 床の高さ]
  const MOB = [[32, 0.84, 0.5], [37, 0.93, 1.9], [42, 1.12, 3.9], [47, 1.3, 6.5], [52, 1.5, 9.7], [57, 1.56, 13.6], [62, 1.67, 18.2]];
  if (mob) { g.updateMatrixWorld(true); const v = new THREE.Vector3(), o = { x: 0, z: 0 }, tab = []; for (let u = -30; u <= 70; u++) { kit.onPath(g.userData.s + u, 0, o); v.set(o.x, 0, o.z); g.worldToLocal(v); tab.push([v.z, v.x]); }
    const roadX = (z) => tab.reduce((b, t) => (Math.abs(t[0] - z) < Math.abs(b[0] - z) ? t : b))[1], CZ = 25.6;
    MOB.forEach(([d, sc, h], k) => { const q = P[k], z = CZ - d, x = roadX(z) + (k % 2 ? -SD : SD) * (5 + 1.08 * q[2] * sc); q[0] = x; q[1] = z; q[3] = h; q[5] = Math.atan2(-x, d) * 1.3; q[6] = sc; }); }
  const stops = [], bush = [], gsh = []; let cur = null;
  // 影のしみ（床に寝かせた、ふちのぼけた黒い丸）と、舞台を照らす明かりのしみ
  const radial = (list) => cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); list.forEach(([t, c]) => gr.addColorStop(t, c)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
  const blobG = new THREE.PlaneGeometry(1, 1); blobG.rotateX(-PI / 2);
  const blobM = new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(0,0,0,.6)'], [0.55, 'rgba(0,0,0,.32)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const lightT = radial([[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]);
  // 動かない無地の部品を、色を頂点に焼きこんで1つの立体にまとめる（描く回数をふやさず、場所ごとに明るさを変えられる）。動くかたまりは、その中でまとめる
  const bake = (root, vm, moving) => { root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = [[], []];
    const walk = (o) => { for (const c of [...o.children]) { if (moving.has(c)) { bake(c, vm, moving); continue; } const m = c.material; if (m && c.isMesh && !c.isInstancedMesh && !c.children.length && m.isMeshStandardMaterial && !m.map && !m.transparent && !m.emissiveMap && m.side === THREE.FrontSide && (!m.emissiveIntensity || !m.emissive.getHex()) && c.geometry.attributes.normal) { by[m.metalness >= 0.3 ? 1 : 0].push(c); continue; } walk(c); } }; walk(root);
    by.forEach((list, j) => { if (!list.length) return; let nv = 0, ni = 0; for (const o of list) { const q = o.geometry; nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), mx = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(); let pv = 0, pi = 0;
      for (const o of list) { const q = o.geometry, A = q.attributes.position, N = q.attributes.normal, c = o.material.color, n = A.count; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
        for (let i = 0, w = pv * 3; i < n; i++, w += 3) { v.fromBufferAttribute(A, i).applyMatrix4(mx); pos[w] = v.x; pos[w + 1] = v.y; pos[w + 2] = v.z; v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[w] = v.x; nor[w + 1] = v.y; nor[w + 2] = v.z; col[w] = c.r; col[w + 1] = c.g; col[w + 2] = c.b; }
        if (q.index) { const ia = q.index.array; for (let i = 0; i < ia.length; i++) idx[pi++] = ia[i] + pv; } else for (let i = 0; i < n; i++) idx[pi++] = pv + i; pv += n; o.parent.remove(o); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(bg, vm[j]); m.castShadow = m.receiveShadow = true; root.add(m); }); };
  // 場所の土台。返すのは舞台（床の上・向きつき）。組み終わったら fin() を呼ぶ
  const at = (k, floor) => { const [x, z, r, H, c, ry, sc] = P[k], sd = k % 2 ? SD : -SD, h = H / sc, tall = h > 6, R = G(g, x, 0, z);
    R.scale.setScalar(sc); anim(R, {}); R.userData.stop = { k, r, h };
    // 石垣の土台・床・光るふち・地面に落ちる影
    put(R, lathe([[0.01, 0], [r * 1.08, 0], [r * 1.08, 0.12], [r * 1.02, 0.2], [r, Math.max(0.24, h - 0.34)], [r * 1.05, h - 0.18], [r * 1.05, h], [0.01, h]], 28), M(0xe8e0d4, { tex: ['ishigaki', 8, 1 + Math.round(h / 2)], roughness: 0.95 }));
    put(R, cyl(r, r, 0.12, 28), floor, 0, h + 0.02, 0); put(R, To(r * 1.03, 0.06, 56, 6), Gl(c), 0, h + 0.05, 0, [PI / 2, 0, 0]); gsh.push([x, 0.05, z, 0, 0, 0, r * sc * 3.3]);
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + k, px = Math.cos(a) * r * 1.16; if (px * sd > r * 0.45) continue; bush.push([x + px * sc, 0.3 * sc, z + Math.sin(a) * r * 1.16 * sc, 0, a, 0, (0.7 + rnd() * 0.7) * sc]); }
    // 高い土台には、石の帯・道がわの壁の灯り・ふちから垂れるつたを足す
    if (h > 1.8) { const ly = h * (tall ? 0.66 : 0.52); for (const f of tall ? [0.3, 0.66] : [0.52]) put(R, To(r * 1.012, 0.09, 56, 6), GRAN(8, 1, 0xb8bcc4), 0, h * f, 0, [PI / 2, 0, 0]);
      for (const d of [-0.5, 0.5]) { const a = (sd > 0 ? 0 : PI) + d + (mob ? sd * 0.9 : 0), lx = Math.cos(a) * r * 1.03, lz = Math.sin(a) * r * 1.03; put(R, box(0.3, 0.42, 0.3), Gl(0xffd98a), lx, ly + 0.5, lz, [0, -a, 0]); put(R, box(0.4, 0.08, 0.4), DARK, lx, ly + 0.75, lz, [0, -a, 0]); glow(R, lx, ly + 0.5, lz, 2.2, 0xffc070, 0.55); }
      for (let i = 0; i < 7; i++) { const a = (sd > 0 ? 0 : PI) + (rnd() - 0.5) * 2.6 + (mob ? sd * 0.7 : 0), q = r * 1.06; for (let j = 0; j < 2 + (i % 3) + (tall ? 3 : 0); j++) bush.push([x + Math.cos(a) * q * sc, (h - 0.25 - j * 0.42) * sc, z + Math.sin(a) * q * sc, 0, a + j, 0, (0.42 - j * 0.05) * sc]); } }
    // どの場所にも同じあたたかい明かり: 手前のふちの足もと灯と、舞台の上のやわらかい光
    for (let i = 0; i < 5; i++) { const a = PI / 2 - sd * (-0.55 + i * 0.44), lx = Math.cos(a) * r * 0.95, lz = Math.sin(a) * r * 0.95; put(R, S(0.13, 8, 6), Gl(0xffd98a), lx, h + 0.17, lz); if (i % 2 === 0) glow(R, lx, h + 0.3, lz, 1.7, 0xffc070, 0.55); }
    glow(R, 0, h + 2.8, -r * 0.2, 9, 0xffc890, 0.16);
    // 番号の札（道がわの手前の角に立つ丸い看板）
    const b = G(R, sd * r * 0.93, h + 0.08, r * 0.12, mob ? ry * 0.7 : sd * 0.3), bs = mob ? 1.35 : 1; b.scale.setScalar(bs); anim(b, {});
    { put(b, C(0.24, 0.3, 0.2, 12), M(0xb8bcc4, { roughness: 0.7 }), 0, 0.1, 0); rod(b, M(0x8a5a34, { roughness: 0.8 }), [0, 0.2, 0], [0, 1.1, 0], 0.06); put(b, C(0.6, 0.6, 0.14, 28), em(c, 0.45), 0, 1.65, 0, [PI / 2, 0, 0]); put(b, To(0.6, 0.06, 28, 6), WHITE, 0, 1.65, 0.05); const s = sign(String(k + 1), { h: 0.98, color: '#ffffff', glow: '', font: '900 200px ui-monospace, Menlo, monospace' }); s.position.set(0, 1.65, 0.09); b.add(s); }
    // 今の段のしるし（スクロールに合わせて、ふわっと点く）: 光の柱・二重の輪・床にひろがる明かり・舞台をつつむ光
    const hl = G(R, 0, h, 0), hm = [], lit = (m, op) => { hm.push([m, op]); m.opacity = 0; return m; }; hl.visible = false;
    lit(pillar(hl, 0, 0.1, 0, r * 0.95, 13, c, 0.2, r * 1.1).material, mob ? 0.28 : 0.2 + k * 0.03);   // パソコンは手前ほど柱が大きく映るので、奥ほど濃く
    put(hl, To(r * 1.1, 0.13, 48, 6), lit(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }), 1), 0, 0.22, 0, [PI / 2, 0, 0]); put(hl, To(r * 1.22, 0.05, 48, 6), lit(new THREE.MeshBasicMaterial({ color: c, transparent: true }), 1), 0, 0.22, 0, [PI / 2, 0, 0]);
    put(hl, blobG, lit(new THREE.MeshBasicMaterial({ map: lightT, color: 0xffe2b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), 0.18), 0, 0.14, 0).scale.setScalar(r * 2.5);
    { const sp = new THREE.Sprite(lit(new THREE.SpriteMaterial({ map: lightT, color: 0xffe6c0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), mob ? 0.17 : 0.13)); sp.position.set(0, 3, 0); sp.scale.setScalar(r * 3.4); hl.add(sp); }
    anim(hl, { pulse: 1 });
    cur = { k, R, sc, hl, hm, badge: b, bs, actors: [], blobs: [[b, 1.0]], dm: [], lv: [], e: 0, f: 1 }; stops.push(cur);
    return (cur.D = G(R, 0, h + 0.08, 0, ry)); };
  // 場所の仕上げ: 足もとの影・部品のまとめ・この場所だけの材質（明るさを変えるため）・動きの控え
  const fin = () => { const s = cur, { R, D } = s, moving = new Set(live.map((l) => l.o)), v = new THREE.Vector3(); R.updateWorldMatrix(true, true);
    const sh = scatter(D, blobG, blobM, s.blobs.map(([o, d]) => { o.getWorldPosition(v); D.worldToLocal(v); return [v.x, 0.02, v.z, 0, 0, 0, d]; })); sh.castShadow = false;
    const vm = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.7 })]; bake(R, vm, moving);
    const keep = new Set([blobM, ...vm, ...s.hm.map((q) => q[0])]), map = new Map(); vm.forEach((q) => s.dm.push({ m: q, c: q.color.clone() }));
    R.traverse((o) => { const q = o.material; if (!q || Array.isArray(q) || !q.color || o.isSprite || keep.has(q)) return; let d = map.get(q); if (!d) { const n = q.clone(); d = { m: n, c: n.color.clone(), e: n.emissiveIntensity }; map.set(q, d); s.dm.push(d); } o.material = d.m; });
    for (const l of live) { if (l.o === R || l.o === s.hl) continue; let p = l.o; while (p && p !== R) p = p.parent; if (p) s.lv.push([l, l.bob || 0, l.spinZ || 0, l.spinY || 0, l.sway || 0, l.swing || 0]); } };
  // 今の段（0〜6）: その場所だけ明るく・1割大きく・人や機械の動きが大きくなり、ほかは少し暗くなる。動きを減らす設定では、ぱっと切りかえて動かさない
  let lastT = 0;
  kit.setStepCtl((k, now) => { const dt = Math.min(0.1, Math.max(0, (now - lastT) / 1000)), q = still ? 1 : 1 - Math.exp(-dt * 6), t = now / 1000, any = k >= 0 && k < stops.length; lastT = now;
    for (const s of stops) { const on = s.k === k ? 1 : 0, ft = any ? (on ? 1.05 : 0.44) : 1; let e = s.e + (on - s.e) * q, f = s.f + (ft - s.f) * q; if (Math.abs(on - e) < 0.004) e = on; if (Math.abs(ft - f) < 0.004) f = ft;
      if (e !== s.e) { s.e = e; const w = e * e * (3 - 2 * e); s.R.scale.setScalar(s.sc * (1 + 0.1 * w)); s.hl.visible = e > 0.01; for (const [m, op] of s.hm) m.opacity = op * w; s.badge.scale.setScalar(s.bs * (1 + 0.3 * w));
        for (const [l, bob, sz, sy, sw, sg] of s.lv) { if (bob) l.bob = bob * (1 + 1.3 * w); if (sz) l.spinZ = sz * (1 + 1.6 * w); if (sy) l.spinY = sy * (1 + 1.6 * w); if (sw) l.sway = sw * (1 + 0.8 * w); if (sg) l.swing = sg * (1 + 0.7 * w); }
        if (!w) for (const a of s.actors) { a.a.position.y = a.y; a.hd.rotation.x = a.hx; } }
      if (f !== s.f) { s.f = f; for (const d of s.dm) { d.m.color.copy(d.c).multiplyScalar(f); if (d.e) d.m.emissiveIntensity = d.e * f; } }
      if (s.e > 0 && !still) { const w = s.e * s.e * (3 - 2 * s.e); s.actors.forEach((a, i) => { a.a.position.y = a.y + Math.abs(Math.sin(t * 4.4 + i * 1.3)) * 0.16 * w; a.hd.rotation.x = a.hx + Math.sin(t * 3.1 + i * 2) * 0.12 * w; }); } } });

  // ---- 1 じっくり話を聞く: 花屋の店先。鳴りやまない電話と紙の山をかかえた店主の話を、担当が向かいで聞く ----
  { const D = at(0, GRAN(4, 4, 0xe8e0d0)), F = G(D, 0, 0, -2.5);
    put(F, rb(6.6, 3.5, 0.3), plast, 0, 1.75, 0); put(F, rb(6.7, 0.9, 0.38), wd, 0, 0.45, 0); for (const s of [-1, 1]) { put(F, rb(0.3, 3.7, 0.44), wd, s * 3.3, 1.85, 0); rod(F, wd, [s * 3.3, 2.5, 0.2], [s * 3.3, 3.58, 1.5], 0.07); } put(F, rb(7, 0.3, 0.5), wd, 0, 3.55, 0);
    // 入口とのれん
    put(F, box(1.7, 2.6, 0.1), M(0x2a2018, { roughness: 0.9 }), -1.5, 1.3, 0.16); for (const s of [-1, 1]) put(F, rb(0.16, 2.7, 0.2), wd, -1.5 + s * 0.93, 1.35, 0.2); put(F, rb(2.1, 0.16, 0.22), wd, -1.5, 2.72, 0.2); rod(F, wd, [-2.5, 2.52, 0.36], [-0.5, 2.52, 0.36], 0.04);
    for (let i = 0; i < 4; i++) { put(F, box(0.44, 0.95, 0.03), APRON, -2.19 + i * 0.46, 2.03, 0.36, [0.04 * (i % 2 ? 1 : -1), 0, 0]); put(F, C(0.11, 0.11, 0.02, 12), WHITE, -2.19 + i * 0.46, 1.95, 0.385, [PI / 2, 0, 0]); }
    // 花の看板
    put(F, rb(1.5, 0.62, 0.1, 0.05), wl, -1.5, 3.2, 0.3); scatter(F, S(0.1, 8, 6), pl(0xff7aa8), Array.from({ length: 5 }, (_, i) => [-1.5 + Math.cos(i * 1.257 + 0.3) * 0.15, 3.2 + Math.sin(i * 1.257 + 0.3) * 0.15, 0.37])); put(F, S(0.08, 8, 6), GOLDE, -1.5, 3.2, 0.4);
    // 障子の窓と花台
    put(F, rb(2.5, 1.7, 0.14, 0.05), wd, 1.55, 2.1, 0.14); put(F, box(2.2, 1.4, 0.06), M(0xfff4dc, { tex: ['shoji', 2, 1], lit: 0.55 }), 1.55, 2.1, 0.2); put(F, rb(2.3, 0.3, 0.4, 0.05), wm, 1.55, 1.1, 0.4); scatter(F, S(0.2, 8, 6), leaf, Array.from({ length: 7 }, (_, i) => [0.6 + i * 0.32, 1.3, 0.4])); [0xff7aa8, 0xffd24a, 0xffffff].forEach((c, j) => scatter(F, S(0.09, 6, 5), pl(c), Array.from({ length: 5 }, (_, i) => [0.62 + ((i * 3 + j) % 7) * 0.31 + j * 0.05, 1.46 + (i % 2) * 0.06, 0.42 + (j - 1) * 0.1])));
    // 瓦のひさしと、つりさげた提灯
    put(F, rb(7.6, 0.16, 2.3, 0.05), TILE(6, 2, 0x5a6478), 0, 3.95, 0.75, [0.38, 0, 0]); put(F, C(0.17, 0.17, 7.7, 10), M(0x3a4254, { roughness: 0.5 }), 0, 4.42, -0.33, [0, 0, PI / 2]); put(F, rb(7.5, 0.1, 0.14, 0.03), wd, 0, 3.5, 1.82);
    { const L = G(F, 0.15, 2.72, 1.55); rod(L, INK, [0, 0.72, 0], [0, 0.4, 0], 0.02); put(L, S(0.36, 16, 10), M(0xfff0d0, { roughness: 0.7, emissive: 0xffa040, emissiveIntensity: 0.75 })).scale.y = 1.15; for (const s of [-1, 1]) put(L, C(0.2, 0.2, 0.08, 12), INK, 0, s * 0.41, 0); glow(L, 0, 0, 0, 2.4, 0xffb060, 0.5); }
    // 帳場: 赤い電話が鳴り、紙の山とふせんがたまっている
    { const K = G(D, 2.5, 0, -0.9, -0.3); put(K, rb(2.5, 1.15, 0.9, 0.08), wm, 0, 0.58, 0); put(K, rb(2.7, 0.1, 1.05, 0.04), wl, 0, 1.2, 0); put(K, rb(2.3, 0.7, 0.04, 0.02), wd, 0, 0.6, 0.46);
      put(K, rb(0.62, 0.22, 0.46, 0.08), RED, -0.75, 1.36, 0.05); put(K, C(0.15, 0.15, 0.03, 14), WHITE, -0.75, 1.48, 0.1, [0.3, 0, 0]); rod(K, RED, [-1.05, 1.6, 0.0], [-0.45, 1.6, 0.0], 0.05); for (const s of [-1, 1]) put(K, S(0.11, 10, 8), RED, -0.75 + s * 0.3, 1.58, 0); for (const s of [-1, 1]) rod(K, RED, [-0.75 + s * 0.2, 1.46, 0], [-0.75 + s * 0.2, 1.6, 0], 0.03);
      const R = G(K, -0.75, 1.95, 0); for (const s of [-1, 1]) for (let j = 0; j < 2; j++) put(R, To(0.42 + j * 0.2, 0.03, 10, 5, 1), Gl(0xffe27a), 0, 0, 0, [0, 0, s > 0 ? -0.5 : PI - 0.5]); anim(R, { pulse: 1 });
      sheets(K, [[0.2, 1.25, 0, 9], [0.95, 1.25, 0.05, 5], [1.9, 0, 0.5, 12]], 0.55, 0.75); NOTE.forEach((c, i) => put(K, box(0.3, 0.3, 0.02), em(c, 0.15), -0.9 + i * 0.42, 0.62 + (i % 2) * 0.1, 0.49, [0, 0, (i % 3 - 1) * 0.1])); }
    // 丸テーブルと腰かけ、急須と湯のみ、メモ
    { const tx = -0.7, tz = 1.0; put(D, lathe([[0.01, 0], [0.55, 0], [0.5, 0.08], [0.12, 0.2], [0.1, 1.1], [0.3, 1.2]], 12), wd, tx, 0, tz); put(D, C(1.05, 1.05, 0.1, 32), wl, tx, 1.25, tz); put(D, To(1.05, 0.05, 32, 6), wd, tx, 1.25, tz, [PI / 2, 0, 0]);
      for (const s of [-1, 1]) { put(D, C(0.5, 0.56, 0.62, 20), wm, tx + s * 1.75, 0.31, tz - 0.1); put(D, C(0.52, 0.5, 0.14, 20), cl(s < 0 ? 0x2f6fb8 : 0xff8a3c), tx + s * 1.75, 0.68, tz - 0.1); }
      const cup = lathe([[0.01, 0], [0.11, 0], [0.15, 0.26], [0.13, 0.26], [0.1, 0.04], [0.01, 0.04]], 8); for (const s of [-1, 1]) { put(D, cup, pl(0x4a7a9a), tx + s * 0.55, 1.3, tz + 0.25); put(D, C(0.12, 0.12, 0.02, 10), pl(0x8ab84a), tx + s * 0.55, 1.5, tz + 0.25); }
      const pot = M(0x7a4a2a, { roughness: 0.4 }); put(D, S(0.24, 14, 10), pot, tx, 1.5, tz - 0.4).scale.y = 0.8; put(D, C(0.09, 0.11, 0.06, 10), pot, tx, 1.7, tz - 0.4); put(D, S(0.045, 6, 5), GOLDE, tx, 1.76, tz - 0.4); rod(D, pot, [tx + 0.18, 1.5, tz - 0.4], [tx + 0.42, 1.64, tz - 0.4], 0.04, 0.03); put(D, To(0.14, 0.025, 10, 5, PI), pot, tx - 0.22, 1.52, tz - 0.4, [0, 0, PI / 2]);
      put(D, box(0.5, 0.03, 0.62), M(0xffe27a, { tex: ['paper', 1, 1], roughness: 0.9 }), tx + 0.3, 1.32, tz + 0.55, [0, -0.3, 0]); rod(D, pl(0xffb21a), [tx + 0.6, 1.36, tz + 0.4], [tx + 0.85, 1.34, tz + 0.75], 0.025);
      const ow = who(D, tx - 1.75, tz - 0.1, PI / 2 - 0.55, 'owner', { y: 0.1, L: [0, -2.15], R: [-0.9, 0.3], hd: 0.12 }), rp = who(D, tx + 1.75, tz - 0.1, -PI / 2 + 0.55, 'rep', { y: 0.1, L: [-1.0, -0.3], R: [-1.1, 0.2] });
      put(rp.a, box(0.3, 0.38, 0.03), paper, 0, 0.98, 0.42, [-0.9, 0, 0]);
      // ふきだし: 店主はこんがらがった悩み、担当は「聞いています」の3つの点
      [[tx - 1.9, 4.5, tz - 0.3, 0], [tx + 1.9, 4.35, tz, 1]].forEach(([x, y, z, k]) => { const b = G(D, x, y, z, 0.3); put(b, rbox(1.6, 1.1, 0.22, 0.45), WHITE); put(b, cone(0.2, 0.5, 4), WHITE, k ? -0.35 : 0.35, -0.68, 0, [0, 0, PI + (k ? -0.4 : 0.4)]); if (k) for (let j = -1; j <= 1; j++) put(b, S(0.12, 10, 8), pl(0xff8a3c), j * 0.4, 0, 0.13); else put(b, new THREE.TorusKnotGeometry(0.24, 0.045, 48, 6, 3, 4), pl(0x5a6478), 0, 0, 0.14).scale.set(1.6, 1, 0.5); anim(b, { bob: 0.35 }); }); }
    flowers(D, -3.6, 0, 0.6, 1, 0xff7aa8); flowers(D, 3.4, 0, 1.4, 0.9, 0xffd24a); flowers(D, -3.0, 0, -1.3, 1.2, 0xffffff); fin(); }

  // ---- 2 数日で動く試作をつくる: 工房。台に立てた大きなスマホへ、ロボットと腕型の機械が部品をはめ、担当がノートPCで指示する ----
  { const D = at(1, GRAN(4, 4, 0xe6dccc)), F = G(D, 0, 0, -3.0);
    put(F, rb(7.4, 3.6, 0.25), M(0xe6dcc6, { tex: ['plaster', 2, 1], roughness: 0.85 }), 0, 1.8, 0); for (const s of [-1, 1]) put(F, rb(0.3, 3.9, 0.4), wd, s * 3.7, 1.95, 0); put(F, rb(7.9, 0.3, 0.5), wd, 0, 3.75, 0); put(F, rb(7.4, 0.5, 0.32), wd, 0, 0.25, 0);
    // 棚の部品箱・つるした工具・日めくり（3日でできる）
    put(F, rb(3, 0.1, 0.6, 0.03), wl, -1.9, 2.7, 0.35); for (const s of [-1, 0, 1]) rod(F, wd, [-1.9 + s * 1.3, 2.66, 0.14], [-1.9 + s * 1.3, 2.3, 0.14], 0.04); [0xff8a3c, 0x7fe3ff, 0xffd24a, 0x06c755, 0xb08cff].forEach((c, i) => put(F, rb(0.46, 0.34 + (i % 2) * 0.12, 0.42, 0.05), em(c, 0.2), -3.05 + i * 0.58, 2.92 + (i % 2) * 0.06, 0.35));
    for (let i = 0; i < 4; i++) { const x = -3.0 + i * 0.6; rod(F, STEEL, [x, 2.1, 0.16], [x, 1.25 + (i % 2) * 0.2, 0.16], 0.04); if (i % 2) put(F, To(0.11, 0.035, 10, 5, 4.4), STEEL, x, 2.18, 0.16, [0, 0, 2.5]); else put(F, rb(0.12, 0.34, 0.1, 0.03), pl([0xd8341f, 0xffb21a][i / 2]), x, 1.4, 0.16); }
    put(F, rb(1.9, 1.3, 0.08, 0.04), WHITE, 2.2, 2.25, 0.16); put(F, rb(1.9, 0.3, 0.1, 0.04), RED, 2.2, 2.76, 0.16); scatter(F, box(0.26, 0.26, 0.02), M(0xdfe4f0, { roughness: 0.6 }), Array.from({ length: 10 }, (_, i) => [1.52 + (i % 5) * 0.34, 2.36 - Math.floor(i / 5) * 0.36, 0.2])); for (let i = 0; i < 3; i++) put(F, box(0.26, 0.26, 0.03), Gl(0x06c755), 1.52 + i * 0.34, 2.36, 0.205); put(F, starG(0.14, 0.03), Gl(0xffd24a), 2.54, 2.36, 0.22);
    // 組み立て台と大きなスマホ（画面は半分まで出来ている）
    const px = -0.5, py = 2.62, pz = -0.9, ps = 0.48; put(D, rb(3.4, 0.3, 1.9, 0.1), DARK, px, 0.15, pz); put(D, rb(2.6, 0.22, 0.9, 0.06), GREY, px, 0.4, pz); for (const s of [-1, 1]) { put(D, rb(0.16, 2.3, 0.3, 0.04), STEEL, px + s * 1.2, 1.5, pz - 0.2); put(D, rb(0.5, 0.2, 0.5, 0.05), pl(0xffb21a), px + s * 1.1, 1.6, pz - 0.05); put(D, rb(0.5, 0.2, 0.5, 0.05), pl(0xffb21a), px + s * 1.1, 3.4, pz - 0.05); }
    phoneObj(D, px, py, pz, ps, { r: [-0.06, 0, 0], ui: [[0, 3.05, 3.2, 0.7, 0xff8a3c], [-0.85, 1.55, 1.5, 1.7, 0x7fe3ff], [0, -2.75, 2.2, 0.8, 0x06c755]] });
    // はまっていく画面の部品
    [[0.85, 1.55, 1.5, 1.7, 0xffd24a, 0], [0, -0.1, 3.2, 1, 0xb08cff, 1], [0, -1.3, 3.2, 1, 0xff9ab8, 2]].forEach(([ux, uy, w, h, c, k]) => { const b = put(D, rb(w * ps, h * ps, 0.1, 0.05), em(c, 0.5), 0, 0, 0); anim(b, { go: 0.16, a: [k < 1 ? 1.7 : -2.6, k < 1 ? 3.1 : 2.6, k < 1 ? -0.3 : 0.9], b: [px + ux * ps, py + uy * ps, pz + 0.22], arc: 0.9, fade: 1.2, ph: k * 2.1 }); });
    // 腕型の機械（黄色い部品をつかんでいる）
    { const A = G(D, 2.0, 0, -1.5), W = G(A), or = pl(0xff8a3c); put(A, C(0.55, 0.65, 0.3, 20), DARK, 0, 0.15, 0); put(W, C(0.34, 0.42, 0.5, 16), GREY, 0, 0.55, 0); put(W, C(0.26, 0.26, 0.5, 14), DARK, 0, 0.95, 0, [PI / 2, 0, 0]);
      const j1 = [-0.25, 2.75, 0.1], j2 = [-1.2, 3.55, 0.5]; rod(W, or, [0, 0.95, 0], j1, 0.17, 0.14); put(W, C(0.22, 0.22, 0.44, 14), DARK, ...j1, [PI / 2, 0, 0]); rod(W, or, j1, j2, 0.13, 0.1); put(W, S(0.16, 10, 8), DARK, ...j2); rod(W, STEEL, j2, [-1.25, 3.2, 0.55], 0.05); for (const s of [-1, 1]) rod(W, STEEL, [-1.25, 3.22, 0.55], [-1.25 + s * 0.3, 3.0, 0.55], 0.035); put(W, rb(0.5, 0.5, 0.1, 0.05), em(0xffd24a, 0.5), -1.25, 2.86, 0.55); put(W, To(0.2, 0.03, 12, 5), Gl(0x7df0a0), 0, 0.82, 0, [PI / 2, 0, 0]); anim(W, { sway: 0.12 }); }
    robot(D, -3.0, 0.85, 0.7, 0.75, 1.15, { R: [0.5, 1.5, 0.55], L: [-0.6, 0.9, 0.45] });
    // 作業机と担当
    { const B = desk(D, 2.5, 1.5, -0.35, 2.4, 1.1); laptop(B, -0.1, 1.21, 0.05); put(B, C(0.11, 0.09, 0.22, 10), pl(0xff8a3c), 0.85, 1.32, -0.2); put(B, To(0.07, 0.02, 8, 5, PI), pl(0xff8a3c), 0.96, 1.32, -0.2, [0, 0, -PI / 2]); put(B, rb(0.5, 0.1, 0.34, 0.03), GREY, -0.85, 1.26, 0.25); scatter(B, C(0.04, 0.04, 0.06, 6), GOLDE, [[-0.95, 1.33, 0.3], [-0.8, 1.33, 0.2], [-0.72, 1.33, 0.32]]); rod(B, pl(0xd8341f), [0.5, 1.24, 0.35], [0.95, 1.24, 0.2], 0.03);
      put(B, rb(0.9, 0.5, 0.5, 0.06), RED, 0.3, 0.55, 0); put(B, rb(0.94, 0.1, 0.54, 0.03), DARK, 0.3, 0.82, 0); put(B, To(0.14, 0.025, 8, 5, PI), STEEL, 0.3, 0.86, 0); put(B, rb(2, 0.08, 0.8, 0.03), wl, 0, 0.3, 0);
      who(B, -0.1, -0.85, 0, 'rep', { R: [-1.15, 0.15], L: [-1.15, -0.15] }); }
    // 部品を積んだ台車
    { const T = G(D, -1.3, 0, 2.5, 0.3); put(T, rb(1.6, 0.14, 1, 0.04), GREY, 0, 0.36, 0); scatter(T, C(0.14, 0.14, 0.1, 10), INK, [[-0.6, 0.15, 0.38, PI / 2], [0.6, 0.15, 0.38, PI / 2], [-0.6, 0.15, -0.38, PI / 2], [0.6, 0.15, -0.38, PI / 2]]); rod(T, STEEL, [-0.75, 0.4, -0.4], [-0.95, 1.5, -0.4], 0.035); rod(T, STEEL, [-0.75, 0.4, 0.4], [-0.95, 1.5, 0.4], 0.035); rod(T, STEEL, [-0.95, 1.5, -0.4], [-0.95, 1.5, 0.4], 0.04);
      [[-0.2, 0.55, 0, 1.0, 0.24, 0x7fe3ff], [0.1, 0.8, 0.05, 0.8, 0.24, 0xff8a3c], [-0.1, 1.05, -0.05, 0.6, 0.24, 0xffd24a], [0.45, 0.55, 0.3, 0.3, 0.24, 0x06c755]].forEach(([x, y, z, w, h, c]) => put(T, rb(w, h, 0.7, 0.06), em(c, 0.25), x, y, z)); }
    // 天井からの明かりときらめき
    rod(D, INK, [-0.5, 5.6, -2.9], [-0.5, 5.6, -0.9], 0.04); rod(D, INK, [-0.5, 3.9, -2.95], [-0.5, 5.6, -2.9], 0.05); put(D, new THREE.ConeGeometry(0.5, 0.4, 16, 1, true), M(0x3a4254, { roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide }), -0.5, 5.4, -0.9); put(D, S(0.14, 8, 6), Gl(0xfff3c0), -0.5, 5.28, -0.9); glow(D, -0.5, 5.2, -0.9, 3, 0xffe9a0, 0.5);
    [[1.2, 4.9, -0.4], [-2.0, 4.4, -0.2], [0.9, 1.2, 0.2]].forEach(([x, y, z]) => put(D, starG(0.2, 0.05), Gl(0xfff3b0), x, y, z)); fin(); }

  // ---- 3 業務をぜんぶ棚卸し: ふせんで埋まった壁。店主がふせんを貼り、担当が一覧に書きとめる。書類の山と段ボール ----
  { const D = at(2, WOOD(5, 5, 0xffffff)), F = G(D, 0, 0, -3.0);
    put(F, rb(8, 4.3, 0.25), plast, 0, 2.15, 0); for (const s of [-1, 1]) put(F, rb(0.3, 4.6, 0.4), wd, s * 4, 2.3, 0); put(F, rb(8.5, 0.3, 0.5), wd, 0, 4.45, 0); put(F, rb(8, 0.4, 0.32), wd, 0, 0.2, 0); put(F, rb(8.7, 0.12, 0.9, 0.04), TILE(6, 1, 0x5a6478), 0, 4.68, 0.1, [0.2, 0, 0]);
    put(F, rb(7.3, 3.3, 0.06, 0.03), M(0xf7f3ea, { roughness: 0.9 }), 0, 2.45, 0.15); const notes = NOTE.map(() => []); for (let r = 0; r < 5; r++) for (let c = 0; c < 12; c++) { if ((r * 3 + c * 5) % 13 === 0) continue; notes[(r * 2 + c * 3) % 5].push([-3.25 + c * 0.59, 3.7 - r * 0.6, 0.2, 0, 0, ((r + c * 7) % 5 - 2) * 0.05]); } notes.forEach((l, k) => scatter(F, box(0.46, 0.46, 0.03), em(NOTE[k], 0.14), l));
    { const c = G(F, 3.35, 4.0, 0.2); put(c, C(0.3, 0.3, 0.06, 20), WHITE, 0, 0, 0, [PI / 2, 0, 0]); put(c, To(0.3, 0.04, 20, 5), wd); put(c, box(0.03, 0.2, 0.02), INK, 0, 0.09, 0.04); put(c, box(0.14, 0.03, 0.02), INK, 0.06, 0, 0.04); }
    // 踏み台の上でふせんを貼る店主
    put(D, rb(1.1, 0.5, 0.8, 0.05), wm, -1.3, 0.25, -2.0); put(D, rb(1.2, 0.08, 0.9, 0.03), wl, -1.3, 0.54, -2.0);
    { const ow = who(D, -1.3, -2.0, 2.0, 'owner', { y: 0.58, R: [0, 2.0], L: [-0.4, -0.3] }); put(ow.arms[1], box(0.3, 0.3, 0.02), em(0xffe27a, 0.3), 0, -0.66, 0.06); }
    // 一覧に書きとめる担当と、床までのびた長い一覧
    { const rp = who(D, 0.9, -0.9, 0.25, 'rep', { L: [-1.1, -0.25], R: [-1.25, 0.3] }); put(rp.a, rb(0.44, 0.58, 0.04, 0.02), wm, -0.08, 1.02, 0.46, [-0.75, 0, 0]); put(rp.a, box(0.36, 0.48, 0.02), paper, -0.08, 1.04, 0.485, [-0.75, 0, 0]); }
    // 机: 書類の山・ノートPC・電気スタンド
    { const B = desk(D, 2.7, 1.3, -0.4, 2.6, 1.3); sheets(B, [[-0.8, 1.21, 0.1, 10], [-0.05, 1.21, -0.2, 6], [0.9, 1.21, 0.3, 14], [1.7, 0, 0.9, 16], [-1.9, 0, 0.5, 9]]); laptop(B, 0.1, 1.21, 0.3, PI);
      rod(B, INK, [1.05, 1.21, -0.4], [1.05, 1.9, -0.4], 0.03); rod(B, INK, [1.05, 1.9, -0.4], [0.7, 2.25, -0.2], 0.03); put(B, new THREE.ConeGeometry(0.24, 0.3, 12, 1, true), M(0x2f6fb8, { roughness: 0.4, side: THREE.DoubleSide }), 0.62, 2.2, -0.16, [0.4, 0, 0.6]); put(B, C(0.2, 0.2, 0.05, 12), INK, 1.05, 1.24, -0.4); glow(B, 0.55, 2.05, -0.12, 1.6, 0xffe9a0, 0.6);
      const lt = cv(64, 256, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 256); for (let i = 0; i < 16; i++) { x.fillStyle = i % 4 === 1 ? '#06c755' : '#c8d0e0'; x.fillRect(6, 6 + i * 16, 9, 9); x.fillStyle = '#5a6478'; x.fillRect(20, 9 + i * 16, 24 + (i * 7) % 16, 3); } }), lm = new THREE.MeshStandardMaterial({ map: lt, roughness: 0.9 });
      put(B, box(0.5, 0.02, 0.9), lm, -0.9, 1.84, 0.55, [0.25, 0, 0]); put(B, box(0.5, 1.5, 0.02), lm, -0.9, 0.98, 1.0, [0.12, 0, 0]); put(B, box(0.5, 0.02, 1.2), lm, -0.9, 0.24, 1.66, [0, 0.1, 0]); }
    // 引き出しと立てたファイル、段ボール
    { const K = G(D, -3.4, 0, 0.2, 0.55); put(K, rb(1.5, 1.5, 0.9, 0.06), GREY, 0, 0.75, 0); for (let i = 0; i < 3; i++) { put(K, rb(1.3, 0.4, 0.04, 0.02), M(0xaab2c8, { roughness: 0.4, metalness: 0.5 }), 0, 0.3 + i * 0.46, 0.46); put(K, box(0.4, 0.05, 0.05), STEEL, 0, 0.36 + i * 0.46, 0.5); } [0x2f6fb8, 0xd8341f, 0x3f8f4a, 0xffb21a, 0x2f6fb8, 0x8a5a34].forEach((c, i) => put(K, rb(0.2, 0.7, 0.6, 0.03), pl(c), -0.55 + i * 0.22, 1.85, 0, [0, 0, i > 4 ? -0.25 : 0])); scatter(K, box(0.1, 0.24, 0.02), WHITE, Array.from({ length: 5 }, (_, i) => [-0.55 + i * 0.22, 1.9, 0.31])); }
    [[-2.3, 0, 2.5, 1.2, 0.2], [-2.2, 0.9, 2.45, 1.0, -0.2], [-0.8, 0, 3.0, 0.9, 0.5]].forEach(([x, y, z, s, r]) => { put(D, rb(s, s * 0.75, s, 0.04), card, x, y + s * 0.375, z, [0, r, 0]); put(D, box(s * 0.2, s * 0.76, s + 0.02), M(0xe8d8b0, { roughness: 0.5 }), x, y + s * 0.375, z, [0, r, 0]); put(D, box(s * 0.4, s * 0.24, 0.02), WHITE, x + Math.sin(r) * s * 0.51, y + s * 0.45, z + Math.cos(r) * s * 0.51, [0, r, 0]); });
    // 虫めがね
    { const m = G(D, -3.0, 3.2, -1.9, 0.3); m.rotation.z = 0.5; put(m, To(0.6, 0.09, 24, 8), GOLDE); put(m, C(0.58, 0.58, 0.04, 24), M(0xcfe8ff, { roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35 }), 0, 0, 0, [PI / 2, 0, 0]); rod(m, wd, [0, -0.66, 0], [0, -1.5, 0], 0.1, 0.08); anim(m, { bob: 0.5 }); } fin(); }

  // ---- 4 つなげる業務を選ぶ: 流れてくる仕事の箱から、店主が指さしたものをロボットが上の棚へ。選ばれた3つだけが光る ----
  { const D = at(3, GRAN(5, 5, 0xb4bac8)), F = G(D, 0, 0, -2.9), pick = [0x6ad36a, 0xffb24a, 0x39d0ff], gb = M(0xb4aea4, { tex: ['paper', 1, 1], roughness: 1 });
    for (const x of [-3.5, -1.17, 1.17, 3.5]) for (const z of [-0.45, 0.45]) put(F, rb(0.14, 4.7, 0.14, 0.03), GREY, x, 2.35, z); for (const y of [1.0, 2.35]) put(F, rb(7.3, 0.12, 1.2, 0.04), wm, 0, y, 0); put(F, rb(7.5, 0.16, 1.3, 0.05), GOLDE, 0, 3.7, 0); put(F, rb(7.3, 0.12, 1.2, 0.04), GREY, 0, 4.7, 0); for (const s of [-1, 1]) rod(F, GREY, [s * 3.5, 0.3, -0.45], [s * 3.5, 4.5, 0.45], 0.03);
    { const l = [], t = []; for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { if ((i + r * 2) % 5 === 4) continue; const x = -2.9 + i * 1.16 + (rnd() - 0.5) * 0.2, y = 1.06 + r * 1.35 + 0.36, ry = (rnd() - 0.5) * 0.4; l.push([x, y, 0, 0, ry, 0]); t.push([x, y, 0, 0, ry, 0]); } scatter(F, rb(0.82, 0.72, 0.82, 0.04), gb, l); scatter(F, box(0.16, 0.73, 0.84), M(0x8e8a84, { roughness: 0.6 }), t); }
    // 選ばれた3つ（光って浮く・丸いしるし付き）
    { const U = G(F, 0, 3.78, 0); pick.forEach((c, i) => { const x = -2.33 + i * 2.33; put(U, rb(0.95, 0.85, 0.95, 0.08), em(c, 0.45), x, 0.6, 0); put(U, box(0.97, 0.16, 0.97), WHITE, x, 0.7, 0); put(U, C(0.27, 0.27, 0.05, 16), WHITE, x, 0.6, 0.5, [PI / 2, 0, 0]); put(U, To(0.29, 0.045, 16, 5), GOLDE, x, 0.6, 0.5); put(U, box(0.1, 0.05, 0.03), Gl(0x06c755), x - 0.08, 0.55, 0.535, [0, 0, -0.8]); put(U, box(0.24, 0.05, 0.03), Gl(0x06c755), x + 0.05, 0.6, 0.535, [0, 0, 0.9]); put(F, C(0.6, 0.66, 0.12, 20), GOLDE, x, 3.84, 0); glow(F, x, 4.4, 0.5, 2.8, c, 0.55); }); anim(U, { bob: 0.25 }); }
    [[-1.2, 5.6], [0.1, 6.0], [1.4, 5.5]].forEach(([x, y]) => put(F, starG(0.2, 0.05), Gl(0xfff3b0), x, y, 0.3));
    // ベルトコンベア: 脚・しま模様のふち・両はしの覆い・読み取りの門
    { const V = G(D, -0.2, 0, 1.3), L = 6.6; put(V, rb(L, 0.3, 1.3, 0.06), GREY, 0, 0.95, 0); put(V, rb(L - 0.1, 0.06, 1.0, 0.02), M(0x2a2f3c, { roughness: 0.9 }), 0, 1.12, 0); for (const s of [-1, 1]) put(V, box(L, 0.12, 0.06), stripe('#ffcf3a', '#22252e', 16, 1, true), 0, 1.02, s * 0.66); for (const x of [-2.8, 0, 2.8]) for (const s of [-1, 1]) { put(V, rb(0.14, 0.85, 0.14, 0.03), DARK, x, 0.42, s * 0.5); put(V, rb(0.3, 0.08, 0.3, 0.02), DARK, x, 0.04, s * 0.5); } for (const x of [-2.8, 0, 2.8]) put(V, box(0.06, 0.06, 1), DARK, x, 0.3, 0);
      for (const s of [-1, 1]) { put(V, rb(1.0, 1.1, 1.4, 0.1), M(0x5a6478, { roughness: 0.4, metalness: 0.5 }), s * (L / 2 - 0.3), 1.6, 0); put(V, box(0.04, 0.7, 1.0), M(0x16161c, { roughness: 0.9 }), s * (L / 2 - 0.81), 1.5, 0); put(V, S(0.08, 8, 6), Gl(s < 0 ? 0x7df0a0 : 0xffb24a), s * (L / 2 - 0.6), 2.22, 0.5); }
      for (const s of [-1, 1]) put(V, rb(0.14, 1.5, 0.14, 0.03), STEEL, -0.9, 1.75, s * 0.72); put(V, rb(0.3, 0.2, 1.7, 0.05), pl(0xb08cff), -0.9, 2.55, 0); put(V, box(0.06, 0.04, 1.2), Gl(0xd8c4ff), -0.9, 2.44, 0); put(V, new THREE.PlaneGeometry(1.2, 1.2), Ad(0xb08cff, 0.22), -0.9, 1.8, 0, [0, PI / 2, 0]);
      // 流れる箱（毎フレーム動かす）
      const n = 5, span = L - 1.4, im = scatter(V, rb(0.7, 0.56, 0.7, 0.04), gb, Array.from({ length: n }, () => [0, 0, 0])), im2 = scatter(V, box(0.14, 0.57, 0.72), M(0x8e8a84, { roughness: 0.6 }), Array.from({ length: n }, () => [0, 0, 0])), d = new THREE.Object3D();
      const mv = (s) => { for (let i = 0; i < n; i++) { d.position.set(((s * 0.45 + i * span / n) % span) - span / 2, 1.43, 0); d.rotation.y = (i % 3 - 1) * 0.15; d.updateMatrix(); im.setMatrixAt(i, d.matrix); im2.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; im2.instanceMatrix.needsUpdate = true; }; mv(0); kit.onFrame(g, mv); }
    // あとまわしの箱が落ちる木箱
    { const B = G(D, 3.9, 0, 1.6, 0.2); put(B, rb(1.2, 0.1, 1.2, 0.03), wm, 0, 0.05, 0); for (let i = 0; i < 4; i++) put(B, rb(1.2, 0.8, 0.1, 0.03), wm, Math.sin(i * PI / 2) * 0.55, 0.45, Math.cos(i * PI / 2) * 0.55, [0, i * PI / 2, 0]); put(B, rb(0.6, 0.5, 0.6, 0.04), gb, -0.1, 0.5, 0.05, [0.3, 0.4, 0.1]); put(B, rb(0.5, 0.4, 0.5, 0.04), gb, 0.2, 0.9, -0.1, [0.2, 1, 0.5]); }
    // 指さす店主・板を持つ担当・箱を運ぶロボット
    who(D, 0.9, -0.3, 0.1, 'owner', { R: [-1.0, 0.1], L: [0, -0.35], hd: 0.1 });
    { const rp = who(D, 2.6, -0.5, -0.25, 'rep', { L: [-1.1, -0.2], R: [-1.1, 0.25] }); put(rp.a, rb(0.5, 0.36, 0.04, 0.03), INK, 0, 1.0, 0.45, [-0.8, 0, 0]); put(rp.a, box(0.44, 0.3, 0.02), Gl(0xbfe8ff), 0, 1.012, 0.468, [-0.8, 0, 0]); }
    { const r = robot(D, -2.7, 2.2, -0.9, 0.5, 1.05, { L: [-0.5, 2.25, 0.25], R: [0.5, 2.25, 0.25], c: 0xb08cff }); put(r, rb(0.9, 0.8, 0.9, 0.08), em(0x39d0ff, 0.45), 0, 2.95, 0.25); put(r, box(0.92, 0.15, 0.92), WHITE, 0, 3.05, 0.25); glow(r, 0, 3, 0.3, 2.4, 0x39d0ff, 0.5); } fin(); }

  // ---- 5 どうつなぐかを考える: 設計の部屋。大きな青い設計図の前で担当が線を引き、ロボットがつなぎ方の模型を浮かべる ----
  { const D = at(4, M(0x6f7fa8, { tex: ['cloth', 8, 8], roughness: 1 })), F = G(D, 0, 0, -2.9);
    const bp = (w, h, big) => cv(w, h, (x) => { x.fillStyle = '#1f4fa8'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; for (let i = 0; i < w; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); } for (let i = 0; i < h; i += 16) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
      const n = [[w * 0.16, h * 0.24], [w * 0.16, h * 0.76], [w * 0.5, h * 0.5], [w * 0.84, h * 0.24], [w * 0.84, h * 0.76]], cs = ['#ff8a8a', '#9ae8ff', '#ffffff', '#ffd08a', '#9aeaa0']; x.strokeStyle = '#ffffff'; x.lineWidth = big ? 4 : 3; x.lineJoin = 'round'; [0, 1, 3, 4].forEach((a) => { x.beginPath(); x.moveTo(...n[a]); x.lineTo(w * 0.5, n[a][1]); x.lineTo(...n[2]); x.stroke(); });
      n.forEach(([px, py], i) => { x.fillStyle = '#1f4fa8'; x.strokeStyle = cs[i]; x.beginPath(); if (i === 2) x.arc(px, py, h * 0.13, 0, 7); else x.roundRect(px - w * 0.085, py - h * 0.1, w * 0.17, h * 0.2, 8); x.fill(); x.stroke(); if (i === 2) { x.beginPath(); x.arc(px, py, h * 0.06, 0, 7); x.stroke(); } });
      if (big) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.setLineDash([8, 6]); x.strokeRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88); x.setLineDash([]); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(w * 0.42 + i * 14, h * 0.9, 9, 3); } } });
    // 奥の大きな設計図（木の枠・脚）
    for (const s of [-1, 1]) { rod(F, wd, [s * 3.0, 0, 0.5], [s * 3.0, 4.7, -0.2], 0.1); rod(F, wd, [s * 3.0, 0, -1.0], [s * 3.0, 3.2, -0.1], 0.08); } put(F, rb(6.6, 3.9, 0.2, 0.06), wm, 0, 2.75, 0.1, [-0.14, 0, 0]); put(F, new THREE.PlaneGeometry(6.1, 3.4), new THREE.MeshBasicMaterial({ map: bp(512, 288, true), toneMapped: false }), 0, 2.77, 0.22, [-0.14, 0, 0]); put(F, rb(6.8, 0.16, 0.4, 0.04), wd, 0, 0.82, 0.5); scatter(F, C(0.05, 0.05, 0.5, 8), WHITE, [[-2.2, 0.95, 0.55, 0, 0, PI / 2], [-1.5, 0.95, 0.6, 0, 0.3, PI / 2], [2.0, 0.95, 0.55, 0, -0.2, PI / 2]]); for (const s of [-1, 1]) put(F, S(0.08, 8, 6), RED, s * 2.9, 4.3, 0.02);
    // 製図台（手前へ傾いた天板・図面・定規・三角定規・コンパス）
    { const B = G(D, -1.5, 0, 0.9, 0.25), Tp = G(B, 0, 1.5, 0); Tp.rotation.x = 0.42; for (const s of [-1, 1]) { rod(B, wd, [s * 1.2, 0, 0.7], [s * 1.2, 1.15, 0.5], 0.08); rod(B, wd, [s * 1.2, 0, -0.7], [s * 1.2, 1.75, -0.55], 0.08); rod(B, wd, [s * 1.2, 0.35, 0.66], [s * 1.2, 0.35, -0.66], 0.05); } rod(B, wd, [-1.2, 0.35, 0], [1.2, 0.35, 0], 0.05);
      put(Tp, rb(3.1, 0.12, 2.0, 0.05), wl); put(Tp, box(2.6, 0.02, 1.6), new THREE.MeshStandardMaterial({ map: bp(256, 160, false), roughness: 0.8 }), -0.1, 0.07, -0.05); put(Tp, rb(3.2, 0.16, 0.14, 0.04), wd, 0, 0.08, 1.02); put(Tp, box(2.9, 0.03, 0.14), pl(0xffe27a), 0, 0.1, 0.55); put(Tp, box(0.12, 0.05, 0.3), pl(0xffb21a), -1.4, 0.1, 0.55); put(Tp, ext([[0, 0], [0.8, 0], [0, 0.5]], 0.03), pl(0x2fa8a0), 0.6, 0.1, 0.2, [-PI / 2, 0, 0.3]);
      { const c = G(Tp, -0.9, 0.08, -0.35); for (const d of [-1, 1]) rod(c, STEEL, [0, 0.7, 0], [d * 0.24, 0, 0], 0.03, 0.012); put(c, S(0.06, 8, 6), GOLDE, 0, 0.72, 0); } rod(Tp, pl(0xffb21a), [1.0, 0.1, -0.5], [1.3, 0.1, -0.1], 0.03);
      // 電気スタンド
      rod(B, INK, [1.45, 1.1, -0.6], [1.45, 2.3, -0.6], 0.03); rod(B, INK, [1.45, 2.3, -0.6], [0.9, 2.8, -0.3], 0.03); put(B, new THREE.ConeGeometry(0.28, 0.34, 12, 1, true), M(0xffb21a, { roughness: 0.4, side: THREE.DoubleSide }), 0.82, 2.74, -0.26, [0.4, 0, 0.6]); glow(B, 0.75, 2.6, -0.2, 1.8, 0xffe9a0, 0.6);
      who(B, 0, -1.25, 0, 'rep', { R: [-1.0, 0.1], L: [-0.7, -0.3], hd: 0.14 }); }
    // 模型を映すロボットと、浮かぶ「つなぎ方」の模型
    robot(D, 2.5, 0.9, 1.0, -0.5, 1.15, { L: [-0.55, 1.6, 0.4], R: [0.55, 1.6, 0.4] });
    { const N = G(D, 1.5, 5.1, 0.2); anim(N, { spinY: 0.5, bob: 0.4 }); put(N, S(0.42, 16, 12), GOLDE); put(N, To(0.62, 0.035, 24, 5), Gl(0xfff3b0), 0, 0, 0, [PI / 2, 0, 0]); [[-1.5, 0.6, 0.6], [1.5, 0.6, -0.6], [-1.2, -0.7, -1], [1.2, -0.7, 1]].forEach(([x, y, z], k) => { put(N, rb(0.62, 0.62, 0.62, 0.1), em(C4[k], 0.4), x, y, z); rod(N, Gl(0xffffff), [0, 0, 0], [x, y, z], 0.025); });
      { const a = V3([2.5, 3.6, 1.0]), b = V3([1.5, 5.1, 0.2]), d = a.clone().sub(b), m = put(D, new THREE.ConeGeometry(1.5, d.length(), 20, 1, true), Ad(0x7fe3ff, 0.13), (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); } glow(D, 1.5, 5.1, 0.2, 5.5, 0x7fe3ff, 0.35); }
    // 図面の筒を立てたたる・丸めた紙くずとくずかご・腰かけ
    { const B = G(D, 3.5, 0, -1.2); put(B, lathe([[0.01, 0], [0.45, 0], [0.56, 0.5], [0.5, 1.0], [0.42, 1.0], [0.42, 0.9], [0.01, 0.9]], 10), wm); for (const y of [0.25, 0.8]) put(B, To(0.53, 0.03, 20, 5), COPPER, 0, y, 0, [PI / 2, 0, 0]); [[0, 0, 0xffffff], [0.2, 0.3, 0x9ac4ff], [-0.2, -0.25, 0xffffff], [0.1, -0.15, 0x2f6fb8], [-0.15, 0.2, 0xe8f0ff]].forEach(([x, r, c], i) => put(B, C(0.09, 0.09, 1.7 + (i % 2) * 0.3, 10), pl(c), x, 1.5, (i % 3 - 1) * 0.16, [r * 0.5, 0, r])); }
    put(D, lathe([[0.01, 0], [0.3, 0], [0.4, 0.7], [0.36, 0.7], [0.27, 0.06], [0.01, 0.06]], 10), GREY, 0.6, 0, 2.6); scatter(D, new THREE.IcosahedronGeometry(0.15, 0), paper, [[0.6, 0.6, 2.6], [0.65, 0.75, 2.55], [1.2, 0.12, 2.9], [0.1, 0.12, 3.1], [-0.3, 0.12, 2.5], [1.6, 0.12, 2.3], [-3.2, 0.12, 2.2]].map(([x, y, z]) => [x, y, z, rnd() * 3, rnd() * 3, 0]));
    put(D, C(0.4, 0.4, 0.12, 16), cl(0x2f6fb8), -3.3, 0.9, -0.4); put(D, C(0.08, 0.3, 0.86, 10), GREY, -3.3, 0.43, -0.4); fin(); }

  // ---- 6 AIでできる所を全部つなぐ: 機械室。予約・レジ・在庫・連絡の4つの台が、光る線でまん中の歯車につながる ----
  { const D = at(5, M(0xdfe4ee, { tex: ['metal', 4, 4], roughness: 0.5, metalness: 0.5 })), F = G(D, 0, 0, -3.5), H = G(D, 0, 0, -1.7), hubY = 3.95, brick = M(0xffffff, { tex: ['brick', 3, 1], roughness: 0.9 });
    // 奥のれんがの壁: 配管・計器・ランプの盤
    put(F, rb(7.6, 3.2, 0.3), brick, 0, 1.6, 0); put(F, rb(7.8, 0.2, 0.44, 0.05), GRAN(3, 1, 0xb8bcc4), 0, 3.3, 0); for (const y of [2.75, 2.45]) put(F, C(0.08, 0.08, 7.4, 8), COPPER, 0, y, 0.24, [0, 0, PI / 2]); for (const s of [-1, 1]) { put(F, C(0.08, 0.08, 2.4, 8), COPPER, s * 3.5, 1.3, 0.24); put(F, S(0.12, 8, 6), COPPER, s * 3.5, 2.5, 0.24); }
    put(F, rb(1.7, 1.2, 0.12, 0.05), DARK, -2.3, 1.4, 0.2); [0x7df0a0, 0xffb24a, 0x7fe3ff].forEach((c, k) => scatter(F, S(0.07, 6, 5), Gl(c), Array.from({ length: 5 }, (_, i) => [-2.95 + ((i * 3 + k * 2) % 5) * 0.32, 1.75 - ((i + k) % 3) * 0.32, 0.27])));
    for (let i = 0; i < 2; i++) { put(F, C(0.36, 0.36, 0.08, 20), WHITE, 1.9 + i * 0.9, 1.5, 0.2, [PI / 2, 0, 0]); put(F, To(0.36, 0.05, 20, 5), COPPER, 1.9 + i * 0.9, 1.5, 0.22); put(F, box(0.03, 0.28, 0.02), RED, 1.9 + i * 0.9 + (i ? 0.08 : -0.06), 1.56, 0.25, [0, 0, i ? -0.7 : 0.5]); } put(F, To(0.26, 0.04, 16, 5), RED, 2.35, 0.7, 0.3); for (let i = 0; i < 2; i++) put(F, box(0.5, 0.04, 0.04), RED, 2.35, 0.7, 0.3, [0, 0, i * PI / 2]);
    // まん中の柱と歯車
    put(H, lathe([[0.01, 0], [1.45, 0], [1.45, 0.25], [1.05, 0.45], [0.85, 2.2], [1.1, 2.4], [1.1, 2.6], [0.01, 2.6]], 16), DARK); for (let i = 0; i < 8; i++) put(H, S(0.07, 6, 5), GOLDE, Math.cos(i * PI / 4) * 1.25, 0.34, Math.sin(i * PI / 4) * 1.25); put(H, To(0.98, 0.05, 28, 6), Gl(0x6ad36a), 0, 1.3, 0, [PI / 2, 0, 0]);
    put(H, rbox(2.9, 2.7, 0.9, 0.3), M(0x4a5a80, { roughness: 0.35, metalness: 0.6 }), 0, hubY, -0.1); put(H, C(0.62, 0.62, 0.12, 24), Gl(0xfff3c0), 0, hubY, 0.42, [PI / 2, 0, 0]); glow(H, 0, hubY, 1, 5, 0xffd24a, 0.45);
    cog(H, 0, hubY, 0.55, 1.2, M(0xd9a441, { roughness: 0.3, metalness: 0.85 }), 0.6, 14); cog(H, 1.62, hubY + 1.08, 0.55, 0.62, M(0x9fb0c8, { roughness: 0.3, metalness: 0.85 }), -1.2, 8); cog(H, -1.55, hubY + 1.0, 0.55, 0.52, COPPER, -1.4, 7);
    rod(H, STEEL, [0, hubY + 1.35, -0.1], [0, hubY + 2.0, -0.1], 0.06); put(H, S(0.2, 12, 8), Gl(0x7df0a0), 0, hubY + 2.1, -0.1); glow(H, 0, hubY + 2.1, -0.1, 2.4, 0x7df0a0, 0.7);
    // 4つの台（予約のカレンダー・レジ・在庫の箱・手紙）と、歯車へのびる光る線
    const cvs = []; [[-3.6, 0.5, 0.6], [-1.6, 2.5, 0.25], [1.6, 2.5, -0.25], [3.6, 0.5, -0.6]].forEach(([x, z, ry], k) => { const b = G(D, x, 0, z, ry), c = C4[k]; put(b, rb(1.4, 1.0, 1.2, 0.1), plast, 0, 0.5, 0); put(b, rb(1.5, 0.14, 1.3, 0.05), em(c, 0.35), 0, 1.07, 0); put(b, rb(1.46, 0.14, 1.26, 0.04), GREY, 0, 0.07, 0); put(b, rb(0.8, 0.4, 0.04, 0.02), DARK, 0, 0.55, 0.61); put(b, S(0.07, 6, 5), Gl(c), -0.25, 0.55, 0.64); put(b, box(0.3, 0.05, 0.02), Gl(0xe8f0ff), 0.12, 0.55, 0.64);
      if (k === 0) { const q = G(b, 0, 1.14, -0.1); q.rotation.x = -0.25; put(q, rb(1.1, 1.2, 0.12, 0.05), WHITE, 0, 0.65, 0); put(q, rb(1.1, 0.32, 0.14, 0.05), RED, 0, 1.1, 0); for (const s of [-1, 1]) put(q, To(0.08, 0.025, 8, 5), STEEL, s * 0.3, 1.28, 0, [0, PI / 2, 0]); scatter(q, box(0.19, 0.19, 0.03), M(0xc8d4ea, { roughness: 0.6 }), Array.from({ length: 12 }, (_, i) => [-0.36 + (i % 4) * 0.24, 0.8 - Math.floor(i / 4) * 0.24, 0.07])); put(q, box(0.19, 0.19, 0.04), Gl(0x06c755), -0.12, 0.56, 0.075); put(q, box(0.19, 0.19, 0.04), Gl(0xff8a3c), 0.36, 0.8, 0.075); rod(q, wd, [0, 0.9, -0.06], [0, 0.02, -0.6], 0.035); }
      if (k === 1) { put(b, rb(1.0, 0.46, 0.85, 0.06), INK, 0, 1.37, 0); put(b, rb(0.9, 0.08, 0.5, 0.03), M(0x3a4270, { roughness: 0.4 }), 0, 1.68, 0.14, [0.35, 0, 0]); scatter(b, box(0.14, 0.05, 0.1), WHITE, Array.from({ length: 12 }, (_, i) => [-0.3 + (i % 4) * 0.2, 1.75 - Math.floor(i / 4) * 0.055, 0.02 + Math.floor(i / 4) * 0.15, 0.35, 0, 0])); put(b, rb(0.74, 0.32, 0.12, 0.04), INK, 0, 1.92, -0.3, [-0.2, 0, 0]); put(b, box(0.6, 0.18, 0.02), Gl(0x7df0a0), 0, 1.92, -0.23, [-0.2, 0, 0]); put(b, rb(0.9, 0.2, 0.6, 0.04), M(0x3a4270, { roughness: 0.4 }), 0, 1.24, 0.5); scatter(b, C(0.11, 0.11, 0.04, 10), GOLDE, [[-0.28, 1.36, 0.6], [0, 1.36, 0.66], [0.26, 1.36, 0.58], [-0.1, 1.4, 0.6]]); put(b, box(0.28, 0.5, 0.012), paper, 0.28, 2.1, -0.12, [0.2, 0, 0]); }
      if (k === 2) [[-0.15, 1.44, 0, 0.75, 0.1], [0.5, 1.36, 0.1, 0.5, 0.6], [-0.05, 2.05, 0.03, 0.56, 0.5]].forEach(([bx, by, bz, s, r]) => { put(b, rb(s, s * 0.8, s, 0.04), card, bx, by, bz, [0, r, 0]); put(b, box(s * 0.2, s * 0.81, s + 0.02), M(0xe8d8b0, { roughness: 0.5 }), bx, by, bz, [0, r, 0]); });
      if (k === 3) { put(b, rb(0.9, 0.7, 0.6, 0.12), RED, 0, 1.5, 0); put(b, box(0.6, 0.06, 0.04), INK, 0, 1.62, 0.31); put(b, box(0.4, 0.26, 0.03), WHITE, 0, 1.36, 0.31); [[0.1, 1.98, 0.1, -0.5, 0.2], [0.3, 1.9, -0.15, -0.9, -0.3]].forEach(([ex, ey, ez, rx, ry2]) => { const e = G(b, ex, ey, ez, ry2); e.rotation.x = rx; put(e, rb(0.9, 0.6, 0.05, 0.02), paper); put(e, ext([[-0.45, 0.3], [0.45, 0.3], [0, -0.04]], 0.02), M(0xf0e2c0, { roughness: 0.8 }), 0, 0, 0.035); put(e, C(0.09, 0.09, 0.03, 10), RED, 0, 0, 0.05, [PI / 2, 0, 0]); }); }
      const top = [x - Math.sin(ry) * 0.5, 1.1, z - Math.cos(ry) * 0.5], pts = [top, [x * 0.86, 2.3, z * 0.7 - 0.4], [x * 0.45, 3.3, -0.9], [x < 0 ? -1.0 : 1.0, hubY - 0.6 + (Math.abs(x) > 2 ? 0.5 : 0), -1.5]]; put(D, tube(pts, 0.06, 14, 6), em(c, 0.9)); put(D, C(0.12, 0.12, 0.16, 10), STEEL, ...top); cvs.push(new THREE.CatmullRomCurve3(pts.map(V3))); });
    // 線の上を走る光の粒（まとめて1つ）
    { const n = 8, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), cc = new THREE.Color(), pg = new THREE.BufferGeometry(), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { cc.set(C4[i % 4]).lerp(new THREE.Color(0xffffff), 0.4); col.set([cc.r, cc.g, cc.b], i * 3); } pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const pt = new THREE.Points(pg, dotM(1.5, true)); pt.frustumCulled = false; D.add(pt); const mv = (s) => { for (let i = 0; i < n; i++) { cvs[i % 4].getPointAt((s * 0.45 + i * 0.37) % 1, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } pg.attributes.position.needsUpdate = true; }; mv(0); kit.onFrame(g, mv); }
    // 両手をあげておどろく店主と、仕上げをするロボット
    who(D, 0.1, 0.6, 0, 'owner', { wave: 1, L: [0, -2.2] }); robot(D, 2.7, 2.4, -1.5, -0.6, 1.0, { L: [-0.6, 1.5, 0.45], R: [0.74, 0.7, 0.2], c: 0x6ad36a });
    [[-2.6, 5.2, -0.6], [2.4, 5.6, -0.4], [0.2, 4.4, 1.8]].forEach(([x, y, z]) => put(D, starG(0.2, 0.05), Gl(0xfff3b0), x, y, z)); fin(); }

  // ---- 7 余白の時間が生まれる: 庭のテラス。店主がのびをして、羽のはえた時計が飛んでいく。コーヒー・長いす・ねこ・花 ----
  { const D = at(6, M(0xffffff, { tex: ['grass', 5, 5], roughness: 1 })), white = M(0xf6f2e8, { roughness: 0.7 });
    put(D, cyl(2.7, 2.7, 0.14, 28), wl, -0.3, 0.05, 0.5); put(D, To(2.7, 0.07, 40, 6), wd, -0.3, 0.1, 0.5, [PI / 2, 0, 0]);
    // つる棚（柱・はり・つるした花かご）と長いす、ねこ
    { const Pg = G(D, 0, 0, -2.4); for (const s of [-1, 1]) for (const z of [-0.8, 0.8]) { put(Pg, rb(0.22, 3.7, 0.22, 0.05), white, s * 2.7, 1.85, z); put(Pg, rb(0.4, 0.2, 0.4, 0.04), white, s * 2.7, 0.1, z); } for (const z of [-0.8, 0.8]) put(Pg, rb(6.4, 0.2, 0.16, 0.04), white, 0, 3.75, z); for (let i = 0; i < 8; i++) put(Pg, rb(0.12, 0.14, 2.5, 0.03), white, -2.8 + i * 0.8, 3.92, 0);
      scatter(Pg, S(0.3, 8, 6), leaf, Array.from({ length: 14 }, (_, i) => [-2.9 + i * 0.45 + rnd() * 0.2, 3.95 + rnd() * 0.25, (i % 2 ? 0.85 : -0.5) + rnd() * 0.3, 0, rnd() * 3, 0, 0.7 + rnd() * 0.6])); [0xff7aa8, 0xb08cff].forEach((c, k) => scatter(Pg, S(0.11, 6, 5), pl(c), Array.from({ length: 9 }, (_, i) => [-2.8 + ((i * 5 + k * 3) % 13) * 0.45, 4.12 + rnd() * 0.2, (i % 2 ? 0.95 : -0.4) + rnd() * 0.2])));
      for (const s of [-1, 1]) { rod(Pg, INK, [s * 1.6, 3.7, 0.8], [s * 1.6, 2.95, 0.8], 0.015); put(Pg, lathe([[0.01, 0], [0.2, 0.02], [0.32, 0.3], [0.28, 0.3]], 8), wm, s * 1.6, 2.6, 0.8); put(Pg, S(0.3, 8, 6), leaf, s * 1.6, 2.98, 0.8); scatter(Pg, S(0.1, 6, 5), pl(s < 0 ? 0xffd24a : 0xff5a5a), Array.from({ length: 5 }, (_, i) => [s * 1.6 + Math.cos(i * 1.3) * 0.22, 3.12 + (i % 2) * 0.08, 0.8 + Math.sin(i * 1.3) * 0.22])); }
      for (let i = 0; i < 4; i++) put(Pg, rb(3.2, 0.07, 0.2, 0.03), wl, 0, 0.9, -0.3 + i * 0.24); for (let i = 0; i < 3; i++) put(Pg, rb(3.2, 0.2, 0.07, 0.03), wl, 0, 1.2 + i * 0.3, -0.48 - i * 0.04); for (const s of [-1, 1]) { put(Pg, rb(0.12, 1.9, 0.12, 0.03), wd, s * 1.5, 0.95, -0.5); put(Pg, rb(0.12, 0.9, 0.12, 0.03), wd, s * 1.5, 0.45, 0.4); put(Pg, rb(0.12, 0.1, 1.0, 0.03), wd, s * 1.5, 1.25, -0.05); }
      { const c = G(Pg, 0.75, 0.98, 0.05, -0.3), or = pl(0xf0a050); put(c, S(0.3, 12, 8), or, 0, 0.2, 0).scale.set(1.5, 0.75, 1); put(c, S(0.2, 12, 8), or, -0.42, 0.26, 0.12); for (const s of [-1, 1]) put(c, new THREE.ConeGeometry(0.07, 0.14, 4), or, -0.42 + s * 0.11, 0.45, 0.12); put(c, To(0.22, 0.045, 12, 6, 2.6), or, 0.38, 0.12, 0.14, [PI / 2, 0, 0.6]); for (const s of [-1, 1]) put(c, box(0.07, 0.015, 0.02), INK, -0.44 + s * 0.08, 0.28, 0.31); } }
    // のびをする店主
    who(D, -0.7, 0.7, 0.2, 'owner', { L: [0, -2.2], R: [0, 2.2], hd: -0.18, s: 1.35 });
    // 小さな机のコーヒーと本、湯気
    { const B = G(D, 1.0, 0, 1.2); put(B, lathe([[0.01, 0], [0.4, 0], [0.36, 0.06], [0.07, 0.14], [0.06, 1.0], [0.2, 1.06]], 10), white); put(B, C(0.6, 0.6, 0.08, 24), wl, 0, 1.1, 0); put(B, C(0.2, 0.2, 0.03, 14), WHITE, -0.1, 1.16, 0.1); put(B, lathe([[0.01, 0], [0.09, 0], [0.13, 0.2], [0.11, 0.2], [0.08, 0.03], [0.01, 0.03]], 8), WHITE, -0.1, 1.17, 0.1); put(B, C(0.1, 0.1, 0.02, 10), pl(0x5a3418), -0.1, 1.34, 0.1); put(B, To(0.06, 0.018, 8, 5, PI), WHITE, 0.03, 1.27, 0.1, [0, 0, -PI / 2]); put(B, rb(0.4, 0.07, 0.3, 0.02), pl(0x2f6fb8), 0.22, 1.18, -0.2, [0, 0.4, 0]); put(B, box(0.36, 0.05, 0.27), paper, 0.23, 1.18, -0.19, [0, 0.4, 0]);
      const st = G(B, -0.1, 1.6, 0.1); for (let i = 0; i < 3; i++) put(st, S(0.1 + i * 0.03, 8, 6), Sm(0xffffff, 0.4 - i * 0.1), (i % 2 ? 0.07 : -0.05), i * 0.24, 0); anim(st, { bob: 0.3 }); }
    // 寝いす（しま模様の布）
    { const B = G(D, 2.9, 0, -0.1, -0.7), cloth = stripe('#ff7aa8', '#ffffff', 5, 1); for (const s of [-1, 1]) { rod(B, wd, [s * 0.5, 0.1, 1.0], [s * 0.5, 1.7, -0.9], 0.05); rod(B, wd, [s * 0.5, 0.1, -0.7], [s * 0.5, 0.75, 0.6], 0.05); } rod(B, wd, [-0.5, 1.7, -0.9], [0.5, 1.7, -0.9], 0.04); rod(B, wd, [-0.5, 0.1, 1.0], [0.5, 0.1, 1.0], 0.04); put(B, box(0.9, 0.04, 1.5), cloth, 0, 1.12, -0.42, [0.72, 0, 0]); put(B, box(0.9, 0.04, 0.9), cloth, 0, 0.5, 0.52, [-0.2, 0, 0]); }
    // 役目を終えた目ざまし時計（花のなかで横になっている）とじょうろ
    { const c = G(D, -3.5, 0.7, 1.6, 0.7), teal = M(0x2fa8a0, { roughness: 0.3, metalness: 0.5 }); c.rotation.z = 0.5; put(c, C(0.8, 0.8, 0.4, 24), teal, 0, 0, -0.2, [PI / 2, 0, 0]); put(c, C(0.7, 0.7, 0.04, 24), WHITE, 0, 0, 0.01, [PI / 2, 0, 0]); put(c, To(0.72, 0.06, 24, 6), GOLDE, 0, 0, 0.02); put(c, box(0.05, 0.4, 0.02), INK, 0, 0.18, 0.04); put(c, box(0.04, 0.28, 0.02), RED, 0.1, 0.08, 0.045, [0, 0, -0.9]); for (const s of [-1, 1]) { put(c, new THREE.SphereGeometry(0.3, 12, 6, 0, PI * 2, 0, PI / 2), GOLDE, s * 0.48, 0.72, -0.2, [0, 0, s * -0.5]); rod(c, teal, [s * 0.4, -0.65, -0.2], [s * 0.62, -0.95, -0.2], 0.06); } }
    { const w = G(D, 3.6, 0, 1.9, 0.6), bl = M(0x4a8ad8, { roughness: 0.3, metalness: 0.5 }); put(w, C(0.3, 0.34, 0.6, 14), bl, 0, 0.3, 0); rod(w, bl, [0.25, 0.25, 0], [0.75, 0.7, 0], 0.05, 0.035); put(w, C(0.1, 0.05, 0.08, 10), bl, 0.78, 0.72, 0, [0, 0, -0.85]); put(w, To(0.24, 0.03, 12, 5, PI), bl, -0.2, 0.42, 0, [0, 0, PI / 2]); }
    // 白いさくと花
    { const l = [], r = 5.25; for (let i = 0; i < 26; i++) { const a = PI * 1.08 + i / 25 * PI * 0.84; l.push([Math.cos(a) * r, 0.45, Math.sin(a) * r, 0, -a, 0]); } scatter(D, box(0.08, 0.9, 0.22), white, l); for (const y of [0.3, 0.65]) put(D, To(r, 0.035, 40, 5, PI * 0.84), white, 0, y, 0, [PI / 2, 0, PI * 1.08]); }
    [[-4.2, -0.6, 1.1, 0xff7aa8], [4.3, 0.4, 1, 0xffd24a], [-2.6, 2.9, 0.9, 0xff5a5a], [2.2, 3.3, 0.9, 0xb08cff], [-3.9, -2.4, 1.2, 0xffffff], [4.0, -2.2, 1.1, 0xff9ab8]].forEach(([x, z, s, c]) => flowers(D, x, 0, z, s, c));
    [0xff7aa8, 0xffd24a, 0xffffff].forEach((c) => scatter(D, S(0.1, 6, 5), pl(c), Array.from({ length: 12 }, () => { const a = rnd() * 6.28, q = 3.2 + rnd() * 1.6; return [Math.cos(a) * q, 0.14, Math.sin(a) * q * 0.9 + 0.3]; })));
    // 羽のはえた時計が外へ飛んでいく
    const O = G(cur.R, 0, D.position.y, 0), fx = mob ? 0.6 : 1, wing = (s) => ext([[0, 0], [s * 0.5, 0.5], [s * 1.5, 0.75], [s * 1.25, 0.3], [s * 1.35, 0], [s * 0.95, -0.1], [s * 1, -0.3], [s * 0.5, -0.3]], 0.06), wg = [wing(-1), wing(1)];
    for (let k = 0; k < 3; k++) { const f = new THREE.Group(), r = 0.56; put(f, C(0.62, 0.62, 0.3, 20), pl([0xff8a3c, 0x39a0e0, 0x6ad36a][k]), 0, 0, -0.15, [PI / 2, 0, 0]); put(f, C(r, r, 0.06, 20), WHITE, 0, 0, 0.02, [PI / 2, 0, 0]); put(f, To(r, 0.05, 20, 5), GOLDE, 0, 0, 0.03); put(f, box(0.05, 0.4, 0.02), INK, 0, 0.16, 0.06); put(f, box(0.05, 0.28, 0.02), RED, 0.1, 0.08, 0.065, [0, 0, -0.9]); put(f, box(0.06, 0.1, 0.02), INK, 0, 0.44, 0.06); put(f, box(0.06, 0.1, 0.02), INK, 0, -0.44, 0.06); put(f, box(0.1, 0.06, 0.02), INK, 0.44, 0, 0.06); put(f, box(0.1, 0.06, 0.02), INK, -0.44, 0, 0.06);
      for (const s of [-1, 1]) anim(put(f, wg[s < 0 ? 0 : 1], WHITE, s * 0.55, 0.1, -0.15), { flapS: s, ph: k }); O.add(f); anim(f, { go: 0.1, a: [0.5, 4.2, 0.5], b: [(11 + k * 2) * fx, 14 - k * 1.5, -6 + k * 3], arc: 3.5, fade: 1.5, ph: k * 3.3 }); }
    [[-2.2, 5.2, 0], [1.8, 6.0, -1], [0.2, 6.8, 0.6]].forEach(([x, y, z]) => put(D, starG(0.2, 0.05), Gl(0xfff3b0), x, y, z)); glow(D, 0, 3, 0, 9, 0xffd0e0, 0.25); fin(); }

  // 余白の時間でやりたかった事を: テラスのとなりの、花のある小さなお店とお客さん
  { const o = G(g, 19.8, 0, -18.6, -0.5); prop(o, 'Stall.glb', 0.2, 0, -0.6, 0.25, 5.2); [[-2.9, 1.4, 0xff7aa8], [-1.8, 2.2, 0xffd24a], [2.6, 1.6, 0xff5a5a], [3.3, 0.2, 0xb08cff], [-3.5, 0.1, 0xffffff]].forEach(([x, z, c], k) => flowers(o, x, 0, z, 1 + (k % 2) * 0.25, c));
    const m = mii(o, 0.9, 2.6, { ry: -0.2, style: 'pony', hair: 0x5a3a22, shirt: 0xffffff, pants: 0x2f4a8a, wave: 1, s: 1.15 }); m.position.y = 0; put(m, C(0.24, 0.34, 0.6, 12), cl(0x3f8f4a), 0, 0.92, 0.06); pawn(o, -1.2, 0, 3, 0xff8a3c, 0.75); pawn(o, -2, 0, 2.5, 0x39a0e0, 0.55);
    const hs = G(o, 0, 6.4, 0.3); for (let k = 0; k < 4; k++) put(hs, heartG(0.34, 0.1), Gl([0xff7aa8, 0xffb2c8][k % 2]), -1.8 + k * 1.2, (k % 3) * 0.8, 0.3 - (k % 2) * 0.6); anim(hs, { bob: 0.7 }); prop(g, 'Sakura.glb', 20.5, 0, -30.5, 0.6, 12.5); glow(o, 0, 3, 1, 9, 0xffd0e0, 0.3); }
  scatter(g, S(0.7, 7, 5), leaf, bush); { const m = scatter(g, blobG, blobM, gsh); m.castShadow = false; }   // 植えこみと、土台が地面に落とす影

  // ---- 7つをむすぶ細い光の線: 場所ごとの灯りの柱から次の柱へ弧をえがき、光の粒が1から7へ流れる ----
  { const pts = [], tops = P.map(([x, z, r0, h, c, , sc], k) => { const sd = k % 2 ? SD : -SD, r = r0 * sc, mx = x + sd * r * 0.62, mz = z - r * 0.82, top = [mx, h + 8.4 * sc, mz];
      put(g, C(0.16, 0.2, 0.3, 10), DARK, mx, h + 0.2, mz); rod(g, DARK, [mx, h + 0.3, mz], [mx, top[1] - 0.7, mz], 0.045, 0.03); put(g, To(0.1, 0.03, 10, 5), GOLDE, mx, top[1] - 3.2, mz, [PI / 2, 0, 0]); put(g, C(0.2, 0.06, 0.2, 10), GOLDE, mx, top[1] - 0.6, mz); put(g, new THREE.OctahedronGeometry(0.42), Gl(c), ...top).scale.y = 1.35; put(g, C(0.04, 0.2, 0.2, 10), GOLDE, mx, top[1] + 0.65, mz); glow(g, ...top, 3.2, c, 0.75); return top; });
    tops.forEach((t, k) => { if (k) { const q = tops[k - 1]; pts.push([(q[0] + t[0]) / 2, Math.max(q[1], t[1]) + 4.6, (q[2] + t[2]) / 2]); } pts.push(t); });
    const cv3 = new THREE.CatmullRomCurve3(pts.map(V3), false, 'catmullrom', 0.5); put(g, new THREE.TubeGeometry(cv3, 140, 0.045, 5, false), Gl(0xfff3c0)); put(g, new THREE.TubeGeometry(cv3, 140, 0.2, 5, false), Ad(0xffe9a0, 0.14));
    // 線にそって並ぶ小さな明かり
    { const l = []; for (let i = 1; i < 48; i++) { const p = cv3.getPointAt(i / 48); l.push([p.x, p.y, p.z, 0, i, 0]); } scatter(g, new THREE.OctahedronGeometry(0.11), Gl(0xffffff), l); }
    const n = 9, pos = new Float32Array(n * 3), pg = new THREE.BufferGeometry(), v = new THREE.Vector3(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pt = new THREE.Points(pg, dotM(2.6, false)); pt.frustumCulled = false; g.add(pt);
    const mv = (s) => { for (let i = 0; i < n; i++) { cv3.getPointAt((s * 0.045 + i / n) % 1, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } pg.attributes.position.needsUpdate = true; }; mv(0); kit.onFrame(g, mv); }
  for (let i = 0; i < 10; i++) glow(g, (rnd() - 0.5) * 36, 6 + rnd() * 16, -4 - rnd() * 28, 1, 0xfff3b0, 0.8);

  // 光の粒の材質（丸くぼけた点）
  function dotM(size, vc) { const t = cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); }); return new THREE.PointsMaterial({ map: t, color: vc ? 0xffffff : 0xfff3c0, size, vertexColors: !!vc, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }); }
}
