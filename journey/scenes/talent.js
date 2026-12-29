// 若手が育つしくみ: 道の左右に、だんだん高くなる4つの舞台（1 練習 = AIで練習する教室 / 2 担当 = お店のアプリの一部をまかされる / 3 広がる = まかされる範囲が広がり、年下に教える / 4 報酬 = 検収されて報酬と表彰）。
// 舞台と舞台は、宙にうかぶ光の踏み石でつながり、同じ主人公（オレンジのパーカー・つんつん頭）が段ごとに少しずつ大きくなって登場する。舞台のわきの木も、芽 → 若木 → 木 → 実のなる木と育つ
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。
export default function (g, kit) {
  const { THREE, M, Gl, Ad, put, box, anim, rnd, sign, pic, WOOD, TILE, GRAN, PLAST, INK, WHITE, STEEL, GOLDE, scatter, V3, ext, starG, rod, cv, glow, pillar, stripe } = kit;
  // ---- この場面だけの部品（面の数をおさえた形） ----
  const PI = Math.PI, mob = kit.mobile, live = kit.live, RB = kit.rbox(1, 1, 1, 0.1).constructor;
  const rb = (w, h, d, r = 0.06) => new RB(w, h, d, 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
  const C = (a, b, h, s = 12) => new THREE.CylinderGeometry(a, b, h, s), S = (r, w = 12, h = 8) => new THREE.SphereGeometry(r, w, h), To = (r, t, s = 24, ts = 6, arc = PI * 2) => new THREE.TorusGeometry(r, t, ts, s, arc);
  const La = (pts, seg = 16) => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg);
  const G = (p, x = 0, y = 0, z = 0, ry = 0) => { const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; p.add(q); return q; };
  const hex = (c) => '#' + c.toString(16).padStart(6, '0');
  const cl = (c) => M(c, { tex: ['cloth', 1, 1], roughness: 0.9 }), pl = (c, r = 0.5) => M(c, { roughness: r }), em = (c, k = 0.4) => M(c, { roughness: 0.4, emissive: c, emissiveIntensity: k }), mt = (c) => M(c, { roughness: 0.3, metalness: 0.7 });
  const wd = WOOD(1, 1, 0x8a5a34), wl = WOOD(2, 2, 0xd8a868), wm = WOOD(2, 1, 0xa8743f), plast = PLAST(2, 1), paper = pl(0xfbfbf4, 0.9), card = pl(0xc9a070, 1), leaf = M(0x4a9a52, { tex: ['leaves', 1, 1], roughness: 1 });
  const GREY = M(0x8a93a8, { roughness: 0.5, metalness: 0.4 }), DK = pl(0x23262f, 0.4), RED = pl(0xd8341f), RW = M(0xf4f6fa, { roughness: 0.35, metalness: 0.1 }), GOLDP = M(0xf2b930, { roughness: 0.28, metalness: 0.75 }), POT = pl(0xb8623c, 0.8), WARM = Gl(0xffe2a0);
  const shade = (c) => M(c, { roughness: 0.4, metalness: 0.4, side: THREE.DoubleSide });
  const NOTE = [0xffe27a, 0xff9ab8, 0x9ae0ff, 0xb8f09a, 0xffc48a], BOOK = [0xd8341f, 0x2f6fb8, 0xffc840, 0x3f8f4a, 0x8a5ad8, 0xff8a3c];
  const acts = [], blinks = [];   // 毎フレーム動かすもの（人のはずみ・画面の点めつ）

  // 画面の絵（canvas に描く）
  const scr = (fn, w = 128, h = 80) => new THREE.MeshBasicMaterial({ map: cv(w, h, fn), toneMapped: false });
  const rr = (x, a, b, w, h, r = 6) => { x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); };
  const S_CODE = scr((x) => { x.fillStyle = '#14203c'; x.fillRect(0, 0, 128, 80); const cs = ['#7fe3ff', '#ffd24a', '#ff9ab8', '#9aeaa0', '#ffffff']; for (let i = 0; i < 8; i++) { x.fillStyle = cs[i % 5]; x.fillRect(8 + (i % 3) * 8, 7 + i * 8.6, 28 + (i * 37) % 62, 4); } });
  const S_APP = scr((x) => { x.fillStyle = '#f6f8ff'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#ff8a3c'; x.fillRect(0, 0, 128, 16); x.fillStyle = '#7fe3ff'; rr(x, 8, 22, 52, 30); x.fillStyle = '#ffd24a'; rr(x, 68, 22, 52, 30); x.fillStyle = '#d8deee'; rr(x, 8, 58, 70, 8, 3); x.fillStyle = '#06c755'; rr(x, 86, 56, 34, 14, 5); });
  const S_CHAT = scr((x) => { x.fillStyle = '#eef3ff'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#ffffff'; rr(x, 8, 8, 66, 16); rr(x, 8, 46, 50, 16); x.fillStyle = '#39a0e0'; rr(x, 52, 27, 68, 16); x.fillStyle = '#06c755'; rr(x, 70, 62, 50, 12); });
  const S_GAME = scr((x) => { x.fillStyle = '#7cc6f2'; x.fillRect(0, 0, 128, 80); x.fillStyle = '#5fa35a'; x.fillRect(0, 58, 128, 22); x.fillStyle = '#ff8a3c'; rr(x, 22, 36, 18, 22, 4); x.fillStyle = '#ffd24a'; for (const a of [60, 82, 104]) { x.beginPath(); x.arc(a, 30 - (a % 3) * 4, 6, 0, 7); x.fill(); } x.fillStyle = '#ffffff'; rr(x, 84, 6, 38, 10, 4); });
  const S_STEP = scr((x) => { x.fillStyle = '#fbfcff'; x.fillRect(0, 0, 128, 80); [0x39d0ff, 0xff9a4a, 0x6ad36a, 0xffc840].forEach((c, i) => { x.fillStyle = hex(c); x.fillRect(12 + i * 27, 62 - i * 14, 23, 12 + i * 14); }); x.strokeStyle = '#d8341f'; x.lineWidth = 4; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(16, 44); x.lineTo(104, 8); x.moveTo(90, 6); x.lineTo(106, 7); x.lineTo(100, 22); x.stroke(); });
  const SCR = [S_CODE, S_APP, S_CHAT, S_GAME];

  // 人の形: 体と頭をそれぞれ1つの立体にまとめる。o.sit = すわる / L・R = 腕の向き [前へ(マイナスで前), 横へ] / bob = はずむ / type = キーを打つ / clap = 手をたたく
  const fig = (p, x, z, o = {}) => { const a = new THREE.Group(), s = o.s || 1.2; a.position.set(x, o.y || 0, z); a.scale.setScalar(s); a.rotation.y = o.ry || 0;
    const skin = pl(o.skin || 0xf6cfa6, 0.6), shirt = pl(o.shirt ?? 0xff8a3c, 0.7), pants = pl(o.pants ?? 0x2f4a8a, 0.8), hair = pl(o.hair ?? 0x241c1a, 0.55), ink = pl(0x241a16), shoe = pl(o.shoe ?? 0xf4f4f0);
    for (const d of [-1, 1]) {
      if (o.sit) { put(a, C(0.12, 0.11, 0.46, 8), pants, d * 0.17, 0.62, 0.2, [PI / 2, 0, 0]); put(a, C(0.1, 0.09, 0.5, 8), pants, d * 0.17, 0.36, 0.42); put(a, S(0.14, 8, 6), shoe, d * 0.17, 0.08, 0.48).scale.set(1, 0.6, 1.5); }
      else { put(a, C(0.13, 0.11, 0.62, 8), pants, d * 0.17, 0.33, 0); put(a, S(0.16, 8, 6), shoe, d * 0.17, 0.07, 0.06).scale.set(1, 0.6, 1.5); } }
    put(a, C(0.2, 0.36, 0.72, 14), shirt, 0, 0.96, 0); put(a, S(0.2, 12, 8), shirt, 0, 1.3, 0).scale.set(1, 0.5, 1);
    if (o.hood) { put(a, To(0.2, 0.075, 14, 6), shirt, 0, 1.35, -0.04, [PI / 2 + 0.3, 0, 0]); put(a, rb(0.34, 0.17, 0.05, 0.04), pl(o.hood, 0.7), 0, 0.8, 0.31, [-0.22, 0, 0]); for (const d of [-1, 1]) put(a, C(0.012, 0.012, 0.2, 5), WHITE, d * 0.06, 1.18, 0.25, [-0.2, 0, 0]); }
    if (o.apron) { put(a, new THREE.CylinderGeometry(0.215, 0.385, 0.74, 14, 1, true, -1.25, 2.5), pl(o.apron, 0.9), 0, 0.95, 0.01); put(a, box(0.26, 0.26, 0.03), pl(o.apron, 0.9), 0, 1.3, 0.2, [-0.25, 0, 0]); put(a, box(0.2, 0.14, 0.02), WHITE, 0, 0.86, 0.335, [-0.22, 0, 0]); }
    if (o.jacket) { for (const d of [-1, 1]) put(a, rb(0.12, 0.5, 0.03, 0.015), pl(o.jacket, 0.6), d * 0.11, 1.04, 0.275, [-0.2, 0, d * 0.3]); put(a, box(0.1, 0.4, 0.02), WHITE, 0, 1.08, 0.26, [-0.2, 0, 0]); }
    if (o.medal) { put(a, C(0.11, 0.11, 0.04, 14), GOLDP, 0, 0.98, 0.3, [PI / 2 - 0.2, 0, 0]); for (const d of [-1, 1]) rod(a, RED, [d * 0.12, 1.3, 0.2], [0, 1.04, 0.29], 0.022); }
    const arm = (d, r) => { const q = new THREE.Group(); q.position.set(d * 0.24, 1.24, 0); put(q, C(0.075, 0.065, 0.5, 8), shirt, 0, -0.25, 0); put(q, S(0.09, 8, 6), skin, 0, -0.53, 0); q.rotation.set(r ? r[0] : 0, 0, r ? r[1] : d * 0.35); a.add(q); return q; };
    const arms = [arm(-1, o.L), arm(1, o.R)];
    const hd = new THREE.Group(); hd.position.set(0, 1.86, 0); put(hd, S(0.5, 20, 14), skin).scale.set(1, 1.06, 0.96);
    for (const d of [-1, 1]) { put(hd, S(0.055, 8, 6), ink, d * 0.17, 0.03, 0.445).scale.set(1, 1.5, 0.5); put(hd, box(0.15, 0.03, 0.03), ink, d * 0.17, 0.2, 0.445, [0, 0, d * -0.12]); put(hd, S(0.07, 8, 6), pl(0xffa8a0, 0.8), d * 0.3, -0.1, 0.37).scale.set(1, 0.6, 0.4); }
    for (const d of [-1, 1]) { put(hd, S(0.1, 8, 6), skin, d * 0.5, -0.03, 0).scale.set(0.5, 1, 0.8); put(hd, S(0.02, 5, 4), WHITE, d * 0.17 + 0.02, 0.065, 0.474); } put(a, C(0.1, 0.13, 0.14, 8), skin, 0, 1.42, 0);
    put(hd, S(0.045, 6, 5), pl(0xe8b088, 0.6), 0, -0.07, 0.48); put(hd, To(0.12, 0.018, 12, 5, PI), ink, 0, -0.17, 0.44, [0, 0, PI]);
    if (o.glasses) { for (const d of [-1, 1]) put(hd, To(0.105, 0.016, 14, 5), ink, d * 0.17, 0.03, 0.47); put(hd, box(0.12, 0.02, 0.02), ink, 0, 0.04, 0.49); }
    const st = o.style || 'short', capM = st === 'cap' ? pl(o.hat || 0x2f6fb8, 0.8) : hair;
    put(hd, new THREE.SphereGeometry(0.535, 18, 10, 0, PI * 2, 0, 1.22), capM, 0, 0.03, -0.02, [-0.42, 0, 0]);
    put(hd, new THREE.SphereGeometry(0.545, 16, 10, PI - 0.5, PI + 1, 0.5, st === 'bob' ? 1.75 : st === 'pony' ? 1.5 : 1.3), hair, 0, 0.02, -0.02).scale.y = st === 'bob' ? 1.12 : 1;
    if (st === 'spiky') for (let k = 0; k < 7; k++) { const t = k / 6 * PI; put(hd, new THREE.ConeGeometry(0.13, 0.36, 6), hair, Math.cos(t) * 0.36, 0.44 + Math.sin(t) * 0.14, 0.1 - (k % 2) * 0.24, [0.2, 0, Math.cos(t) * -0.8]); }
    if (st === 'pony') { put(hd, S(0.11, 8, 6), RED, 0, 0.28, -0.5); put(hd, S(0.22, 10, 8), hair, 0, 0.04, -0.66).scale.set(0.8, 1.6, 0.8); }
    if (st === 'buns') for (const d of [-1, 1]) put(hd, S(0.2, 10, 8), hair, d * 0.36, 0.44, -0.1);
    if (st === 'cap') put(hd, rb(0.6, 0.05, 0.42, 0.02), capM, 0, 0.2, 0.52, [0.18, 0, 0]);
    if (o.hy) hd.rotation.y = o.hy; if (o.hx) hd.rotation.x = o.hx;
    a.add(hd); anim(hd, { nodz: 1 }); anim(a, {}); p.add(a);
    const y0 = a.position.y, ph = rnd() * 6;
    if (o.bob) acts.push((t) => { a.position.y = y0 + Math.abs(Math.sin(t * o.bob + ph)) * 0.14 * s; });
    if (o.type) acts.push((t) => { arms[0].rotation.x = o.L[0] + Math.sin(t * 11 + ph) * 0.09; arms[1].rotation.x = o.R[0] + Math.sin(t * 11 + ph + 2) * 0.09; });
    if (o.clap) acts.push((t) => { const w = Math.sin(t * 9 + ph) * 0.16; arms[0].rotation.z = o.L[1] + w; arms[1].rotation.z = o.R[1] - w; });
    if (o.cheer) acts.push((t) => { const w = Math.sin(t * 5 + ph) * 0.18; arms[0].rotation.z = o.L[1] + w; arms[1].rotation.z = o.R[1] - w; });
    return { a, arms, hd }; };
  // 主人公（段ごとに少し大きくなる）・先輩・お店の人・年下の子
  const HERO = { shirt: 0xff8a3c, hood: 0xf2741f, pants: 0x2f4a8a, hair: 0x1c1a1e, style: 'spiky' }, SENIOR = { shirt: 0x2c2e3a, pants: 0x3a3c44, hair: 0x17161a, style: 'short', glasses: 1, jacket: 0x1c1e28 }, OWNER = { shirt: 0xb8bcc8, pants: 0x3a4058, hair: 0x4a3a30, style: 'short', apron: 0x2f6a5a };
  const KIDS = [{ shirt: 0x39a0e0, pants: 0x30343f, hair: 0x2a2018, style: 'bob' }, { shirt: 0xffd24a, pants: 0x4a6a9a, hair: 0x5a3a22, style: 'pony' }, { shirt: 0x6ad36a, pants: 0x2a3050, hair: 0x17161a, style: 'cap', hat: 0xd8341f }, { shirt: 0xff7aa8, pants: 0x4a4a52, hair: 0x3a2a1c, style: 'buns' }];
  // AIのロボット: 白くて丸い体・黒い顔の窓に笑った目・アンテナ・浮いている
  const robot = (p, x, y, z, ry, s = 1, c = 0x39d0ff) => { const r = G(p, x, y, z, ry); r.scale.setScalar(s);
    put(r, La([[0.01, 0.05], [0.26, 0.08], [0.5, 0.36], [0.54, 0.78], [0.42, 1.14], [0.01, 1.22]], 14), RW); put(r, To(0.53, 0.045, 20, 6), em(c, 0.9), 0, 0.62, 0, [PI / 2, 0, 0]); put(r, rb(0.36, 0.26, 0.08, 0.06), em(c, 0.9), 0, 0.88, 0.5, [-0.12, 0, 0]); put(r, C(0.16, 0.2, 0.16, 10), STEEL, 0, 1.27, 0);
    put(r, rb(1.2, 0.86, 0.92, 0.3), RW, 0, 1.78, 0); put(r, rb(0.96, 0.54, 0.3, 0.14), DK, 0, 1.78, 0.34);
    for (const d of [-1, 1]) { put(r, To(0.1, 0.03, 10, 5, PI), Gl(0x7fe3ff), d * 0.22, 1.77, 0.5); put(r, C(0.15, 0.15, 0.14, 12), em(c, 0.9), d * 0.63, 1.78, 0, [0, 0, PI / 2]); put(r, S(0.12, 8, 6), STEEL, d * 0.5, 1.02, 0.05); rod(r, RW, [d * 0.5, 1.02, 0.05], [d * 0.7, 0.72, 0.3], 0.07); put(r, S(0.13, 8, 6), em(c, 0.9), d * 0.72, 0.68, 0.34); }
    put(r, To(0.09, 0.022, 10, 5, PI), Gl(0x7fe3ff), 0, 1.68, 0.5, [0, 0, PI]); rod(r, STEEL, [0, 2.2, 0], [0, 2.5, 0], 0.025); put(r, S(0.09, 8, 6), Gl(c), 0, 2.56, 0);
    put(r, new THREE.ConeGeometry(0.24, 0.5, 10, 1, true), Ad(c, 0.5), 0, -0.2, 0, [PI, 0, 0]); glow(r, 0, -0.25, 0, 1.8, c, 0.6); anim(r, { bob: 0.3 }); return r; };
  // 机・いす・ノートPC（すわる人は +z がわ。画面も +z を向く）
  const desk = (p, x, z, ry, w, d, h, top = wl) => { const t = G(p, x, 0, z, ry); put(t, rb(w, 0.09, d, 0.04), top, 0, h - 0.045, 0); put(t, rb(w - 0.24, 0.14, 0.05, 0.02), GREY, 0, h - 0.18, -d / 2 + 0.12); for (const a of [-1, 1]) { put(t, rb(0.08, h - 0.1, d - 0.16, 0.03), GREY, a * (w / 2 - 0.1), (h - 0.1) / 2, 0); put(t, rb(0.14, 0.06, d, 0.02), GREY, a * (w / 2 - 0.1), 0.03, 0); } return t; };
  const chair = (p, x, z, ry, c, sh) => { const t = G(p, x, 0, z, ry), m = pl(c, 0.6); put(t, rb(0.62, 0.08, 0.6, 0.04), m, 0, sh - 0.04, 0); put(t, rb(0.62, 0.5, 0.07, 0.04), m, 0, sh + 0.42, 0.3, [0.1, 0, 0]); put(t, C(0.04, 0.04, sh - 0.1, 6), STEEL, 0, (sh - 0.1) / 2 + 0.03, 0); for (let i = 0; i < 4; i++) put(t, box(0.07, 0.05, 0.36), STEEL, Math.sin(i * PI / 2) * 0.17, 0.04, Math.cos(i * PI / 2) * 0.17, [0, i * PI / 2, 0]); return t; };
  const laptop = (p, x, y, z, ry, sm, blink) => { const t = G(p, x, y, z, ry), L = G(t, 0, 0.03, -0.3); L.rotation.x = -0.22; put(t, rb(0.86, 0.05, 0.6, 0.02), GREY, 0, 0.03, 0); put(t, box(0.7, 0.01, 0.3), DK, 0, 0.058, -0.06); put(L, rb(0.86, 0.58, 0.04, 0.02), GREY, 0, 0.3, 0); put(L, new THREE.PlaneGeometry(0.78, 0.5), sm, 0, 0.3, 0.024); put(L, C(0.07, 0.07, 0.01, 10), WARM, 0, 0.3, -0.026, [PI / 2, 0, 0]);
    if (blink) blinks.push(put(L, new THREE.PlaneGeometry(0.1, 0.05), Gl(0xffffff), -0.2 + rnd() * 0.4, 0.14 + rnd() * 0.2, 0.03)); return t; };
  // 鉢うえ・つりさげ灯・電気スタンド・本のならび・段ボール
  const potG = La([[0.01, 0], [0.2, 0], [0.3, 0.42], [0.26, 0.42], [0.2, 0.36], [0.01, 0.36]], 10);
  const plant = (p, x, y, z, s = 1, fl) => { const t = G(p, x, y, z); t.scale.setScalar(s); put(t, potG, POT); [[0, 0.72, 0, 0.3], [-0.2, 0.6, 0.08, 0.2], [0.2, 0.62, -0.06, 0.22], [0.02, 0.98, 0.02, 0.2]].forEach(([a, b, c, r]) => put(t, S(r, 8, 6), leaf, a, b, c)); if (fl) for (let i = 0; i < 5; i++) put(t, S(0.07, 6, 5), pl(fl, 0.6), Math.cos(i * 1.3) * 0.26, 0.82 + (i % 2) * 0.16, Math.sin(i * 1.3) * 0.26); return t; };
  const pendant = (p, x, y, z, drop, c = 0x2a3050) => { rod(p, INK, [x, y, z], [x, y - drop, z], 0.015); put(p, new THREE.ConeGeometry(0.34, 0.3, 12, 1, true), shade(c), x, y - drop - 0.1, z); put(p, S(0.12, 8, 6), Gl(0xfff3c0), x, y - drop - 0.2, z); glow(p, x, y - drop - 0.25, z, 2.2, 0xffe9a0, 0.6); };
  const stand = (p, x, y, z, c = 0xffb21a) => { put(p, C(0.16, 0.18, 0.04, 12), INK, x, y + 0.02, z); rod(p, INK, [x, y, z], [x, y + 0.6, z], 0.022); rod(p, INK, [x, y + 0.6, z], [x - 0.3, y + 0.9, z + 0.14], 0.022); put(p, new THREE.ConeGeometry(0.2, 0.24, 10, 1, true), shade(c), x - 0.34, y + 0.86, z + 0.16, [0.3, 0, 0.5]); glow(p, x - 0.36, y + 0.74, z + 0.18, 1.5, 0xffe9a0, 0.6); };
  const books = (p, x, y, z, n, k = 0) => { let bx = x; for (let i = 0; i < n; i++) { const w = 0.1 + ((i * 7 + k) % 3) * 0.03, h = 0.44 + ((i * 5 + k) % 4) * 0.05, lean = i === n - 1 && k % 2; put(p, box(w, h, 0.34), pl(BOOK[(i + k) % 6], 0.8), bx + w / 2 + (lean ? 0.05 : 0), y + h / 2, z, [0, 0, lean ? -0.22 : 0]); bx += w + 0.01; } };
  const parcel = (p, x, y, z, s, ry = 0) => { put(p, rb(s, s * 0.75, s, 0.04), card, x, y + s * 0.375, z, [0, ry, 0]); put(p, box(s * 0.2, s * 0.76, s + 0.02), pl(0xe8d8b0, 0.5), x, y + s * 0.375, z, [0, ry, 0]); };
  // 丸じるし（チェック）: ふわっと浮く
  const check = (p, x, y, z, r = 0.34, c = 0x06c755) => { const b = G(p, x, y, z); put(b, C(r, r, 0.08, 20), em(c, 0.7), 0, 0, 0, [PI / 2, 0, 0]); put(b, To(r, 0.04, 20, 5), WHITE); put(b, box(r * 0.42, r * 0.17, 0.04), WHITE, -r * 0.28, -r * 0.14, 0.05, [0, 0, -0.8]); put(b, box(r * 0.9, r * 0.17, 0.04), WHITE, r * 0.12, 0.02, 0.05, [0, 0, 0.9]); glow(b, 0, 0, 0.1, r * 5, c, 0.5); anim(b, { bob: 0.3 }); return b; };
  // 育つ木: 0 芽 / 1 若木 / 2 木 / 3 実のなる木
  const grow = (p, x, z, k) => { const t = G(p, x, 0, z); t.scale.setScalar(1.25); put(t, potG, POT).scale.setScalar(1 + k * 0.28); const y = 0.36 * (1 + k * 0.28), H = [0.3, 1.0, 1.9, 2.8][k], tr = pl(0x7a5230, 0.9);
    put(t, C(0.03 + k * 0.03, 0.05 + k * 0.04, H, 8), k ? tr : pl(0x6ab04a, 0.8), 0, y + H / 2, 0);
    if (!k) for (const d of [-1, 1]) put(t, S(0.16, 8, 6), leaf, d * 0.14, y + H + 0.02, 0).scale.set(1, 0.4, 0.6);
    else { const n = [0, 3, 5, 7][k], R0 = [0, 0.34, 0.6, 0.85][k]; for (let i = 0; i < n; i++) { const a = i * 2.4, q = i ? R0 * 0.75 : 0; put(t, S(R0 * (i ? 0.72 : 1), 10, 8), leaf, Math.cos(a) * q, y + H + (i ? -0.1 + (i % 3) * R0 * 0.3 : R0 * 0.45), Math.sin(a) * q); } }
    if (k === 3) { for (let i = 0; i < 7; i++) { const a = i * 0.9; put(t, S(0.12, 8, 6), em(0xffc840, 0.9), Math.cos(a) * 0.82, y + H + 0.05 + (i % 3) * 0.3, Math.sin(a) * 0.82); } glow(t, 0, y + H + 0.3, 0, 4.5, 0xffd870, 0.35); } return t; };
  // 名前の札（2本の柱の上の板）
  const banner = (p, k, x, y, z, post) => { const c = PL[k].c, b = G(p, x, y, z), s = mob ? 1.2 : 1; if (post) for (const d of [-1, 1]) put(p, C(0.07, 0.09, post, 8), wd, x + d * 1.5 * s, y - post / 2 - 0.3, z); b.scale.setScalar(s);
    put(b, rb(3.5, 1.3, 0.12, 0.14), WHITE, 0, 0, 0); put(b, rb(3.3, 1.1, 0.16, 0.12), em(c, 0.55), 0, 0, 0.02); const t = sign((k + 1) + ' ' + PL[k].name, { h: 0.95, color: '#1a2140', glow: '' }); t.position.set(0, 0, 0.11); b.add(t); glow(p, x, y, z + 0.4, 5 * s, c, 0.22); return b; };

  // ---- 4つの舞台の場所: [道のどちら側, カメラからの距離, 大きさ, 床の高さ, 色, 半径, 名前]。スマホ（縦長）は横がせまいので、奥へ送り、奥ほど大きく・高くする ----
  const CZ = mob ? 25.6 : 28, PL = [[-1, 21, 1, 0.5, 0x39d0ff, 5.2, '練習'], [1, 26.5, 1.05, 2.2, 0xff9a4a, 5, '担当'], [-1, 33, 1.15, 4.2, 0x6ad36a, 5, '広がる'], [1, 39.5, 1.3, 6.6, 0xffc840, 5.2, '報酬']].map(([side, d, sc, H, c, r, name]) => ({ side, d, sc, H, c, r, name }));
  if (mob) [[31, 0.86, 0.5], [37, 1.1, 3.4], [45, 1.42, 7.4], [55, 1.78, 12]].forEach(([d, sc, H], k) => Object.assign(PL[k], { d, sc, H }));
  { g.updateMatrixWorld(true); const v = new THREE.Vector3(), o = { x: 0, z: 0 }, tab = []; for (let u = -45; u <= 80; u++) { kit.onPath(g.userData.s + u, 0, o); v.set(o.x, 0, o.z); g.worldToLocal(v); tab.push([v.z, v.x]); }
    const roadX = (z) => tab.reduce((b, t) => (Math.abs(t[0] - z) < Math.abs(b[0] - z) ? t : b))[1], cx = roadX(CZ);
    for (const p of PL) { p.z = CZ - p.d; p.rx = roadX(p.z); p.x = p.rx + p.side * ((mob ? 4 : 5) + p.r * 1.06 * p.sc); p.ry = Math.atan2(cx - p.x, p.d) * 0.85; p.h = p.H / p.sc; } }
  g.userData.stops = PL;   // 確認用（舞台の場所）
  const bush = []; let cur = null;
  // 動かない無地の部品を、色を頂点に焼きこんで1つの立体にまとめる（描く回数をふやさない）。動くかたまりは、その中でまとめる
  const bake = (root, vm, moving) => { root.updateWorldMatrix(true, true); const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = [[], []];
    const walk = (o) => { for (const c of [...o.children]) { if (moving.has(c)) { bake(c, vm, moving); continue; } const m = c.material; if (m && c.isMesh && !c.isInstancedMesh && !c.children.length && m.isMeshStandardMaterial && !m.map && !m.transparent && !m.emissiveMap && m.side === THREE.FrontSide && (!m.emissiveIntensity || !m.emissive.getHex()) && c.geometry.attributes.normal) { by[m.metalness >= 0.3 ? 1 : 0].push(c); continue; } walk(c); } }; walk(root);
    by.forEach((list, j) => { if (!list.length) return; let nv = 0, ni = 0; for (const o of list) { const q = o.geometry; nv += q.attributes.position.count; ni += q.index ? q.index.count : q.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), mx = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(); let pv = 0, pi = 0;
      for (const o of list) { const q = o.geometry, A = q.attributes.position, N = q.attributes.normal, c = o.material.color, n = A.count; mx.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mx);
        for (let i = 0, w = pv * 3; i < n; i++, w += 3) { v.fromBufferAttribute(A, i).applyMatrix4(mx); pos[w] = v.x; pos[w + 1] = v.y; pos[w + 2] = v.z; v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[w] = v.x; nor[w + 1] = v.y; nor[w + 2] = v.z; col[w] = c.r; col[w + 1] = c.g; col[w + 2] = c.b; }
        if (q.index) { const ia = q.index.array; for (let i = 0; i < ia.length; i++) idx[pi++] = ia[i] + pv; } else for (let i = 0; i < n; i++) idx[pi++] = pv + i; pv += n; o.parent.remove(o); }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('color', new THREE.BufferAttribute(col, 3)); bg.setIndex(new THREE.BufferAttribute(idx, 1));
      const m = new THREE.Mesh(bg, vm[j]); m.castShadow = m.receiveShadow = true; root.add(m); }); };
  const VM = [new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.7 })];
  // 舞台の土台（石垣の塔・床・光るふち・足もと灯）。返すのは床の上の舞台（カメラのほうを向く）。組み終わったら fin()
  const at = (k, floor) => { const p = PL[k], { r, h, c } = p, R = G(g, p.x, 0, p.z); R.scale.setScalar(p.sc);
    put(R, La([[0.01, 0], [r * 1.1, 0], [r * 1.1, 0.14], [r * 1.03, 0.22], [r, Math.max(0.26, h - 0.34)], [r * 1.05, h - 0.18], [r * 1.05, h], [0.01, h]], 36), M(0xe8e0d4, { tex: ['ishigaki', 8, 1 + Math.round(h / 2)], roughness: 0.95 }));
    put(R, C(r, r, 0.12, 40), floor, 0, h + 0.02, 0); put(R, To(r * 1.03, 0.06, 56, 6), Gl(c), 0, h + 0.05, 0, [PI / 2, 0, 0]);
    // 高い土台には、石の帯・壁の灯り・ふちから垂れるつた
    if (h > 1.6) { for (const f of h > 4.5 ? [0.3, 0.66] : [0.52]) put(R, To(r * 1.012, 0.09, 48, 6), GRAN(8, 1, 0xb8bcc4), 0, h * f, 0, [PI / 2, 0, 0]);
      for (const d of [-0.55, 0.1, 0.75]) { const a = p.ry + d * -p.side, lx = Math.sin(a) * r * 1.03, lz = Math.cos(a) * r * 1.03, ly = h * 0.6; put(R, box(0.3, 0.42, 0.3), WARM, lx, ly, lz, [0, a, 0]); put(R, box(0.42, 0.08, 0.42), DK, lx, ly + 0.25, lz, [0, a, 0]); put(R, box(0.42, 0.06, 0.42), DK, lx, ly - 0.24, lz, [0, a, 0]); glow(R, lx, ly, lz, 2.4, 0xffc070, 0.55); }
      for (let i = 0; i < 9; i++) { const a = p.ry + (rnd() - 0.5) * 3, q = r * 1.06; for (let j = 0; j < 2 + (i % 3) + (h > 4.5 ? 2 : 0); j++) bush.push([p.x + Math.sin(a) * q * p.sc, (h - 0.25 - j * 0.42) * p.sc, p.z + Math.cos(a) * q * p.sc, 0, a + j, 0, (0.44 - j * 0.05) * p.sc]); } }
    if (h > 1.6) { const a = p.ry - p.side * 0.25, dh = Math.min(2.2, h - 0.55), on = (y, da, f) => { const q = G(R, Math.sin(a + da) * r * 0.99, y, Math.cos(a + da) * r * 0.99, a + da); f(q); };
      on(0, 0, (q) => { put(q, rb(1.5, dh * 2 + 0.3, 0.24, 0.7), GRAN(1, 1, 0xb8bcc4), 0, 0, 0); put(q, rb(1.2, dh * 2, 0.3, 0.58), wm, 0, 0, 0.02); put(q, S(0.06, 6, 5), GOLDP, 0.38, dh * 0.48, 0.2); put(q, rb(0.4, 0.34, 0.06, 0.1), em(0xffe2a8, 0.7), 0, dh * 0.72, 0.16); put(q, rb(1.9, 0.14, 0.7, 0.04), GRAN(1, 1, 0xb8bcc4), 0, 0.07, 0.4); put(q, box(0.26, 0.36, 0.26), WARM, 0.95, dh * 0.8, 0.2); put(q, box(0.36, 0.07, 0.36), DK, 0.95, dh * 0.8 + 0.22, 0.2); glow(q, 0.95, dh * 0.8, 0.3, 2, 0xffc070, 0.55); });
      for (let i = 0; h > 3.4 && i < Math.floor((h - 2.2) / 1.5); i++) on(3.1 + i * 1.5, (i % 2 ? -0.5 : 0.42), (q) => { put(q, rb(0.9, 1.1, 0.2, 0.42), GRAN(1, 1, 0xb8bcc4)); put(q, rb(0.68, 0.88, 0.24, 0.32), em(0xffdc98, 0.75), 0, 0, 0.01); put(q, box(0.05, 0.88, 0.26), wd, 0, 0, 0.01); put(q, box(0.68, 0.05, 0.26), wd, 0, -0.05, 0.01); put(q, rb(1.0, 0.08, 0.3, 0.03), GRAN(1, 1, 0xb8bcc4), 0, -0.58, 0.1); glow(q, 0, 0, 0.3, 2.6, 0xffc070, 0.4); }); }
    for (let i = 0; i < 9; i++) { const a = p.ry + (i - 4) * 0.36, lx = Math.sin(a) * r * 0.95, lz = Math.cos(a) * r * 0.95; put(R, S(0.13, 8, 6), WARM, lx, h + 0.17, lz); if (i % 2 === 0) glow(R, lx, h + 0.3, lz, 1.7, 0xffc070, 0.55); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + k; bush.push([p.x + Math.sin(a) * r * 1.2 * p.sc, 0.3 * p.sc, p.z + Math.cos(a) * r * 1.2 * p.sc, 0, a, 0, (0.7 + rnd() * 0.7) * p.sc]); }
    glow(R, 0, h + 2.8, 0, 10, 0xffc890, 0.16);
    cur = { k, R, p }; return (cur.D = G(R, 0, h + 0.08, 0, p.ry)); };
  const fin = () => bake(cur.R, VM, new Set(live.map((l) => l.o)));

  // ---- 1 練習: AIで練習する教室。ホワイトボードの前で先輩が教え、子どもたちが机のノートPCでアプリを作る。主人公は「できた」と立ち上がる ----
  { const D = at(0, WOOD(5, 5, 0xe6c9a0)), F = G(D, 0, 0, -3.3);
    // 奥の壁・柱・ひさし・はり（つり灯をさげる）
    put(F, rb(7.6, 3.7, 0.25), plast, 0, 1.85, 0); put(F, rb(7.64, 0.5, 0.3), wm, 0, 0.25, 0.02); for (const s of [-1, 1]) { put(F, rb(0.3, 4.0, 0.4), wd, s * 3.8, 2.0, 0); put(F, rb(0.22, 3.9, 0.22), wd, s * 3.8, 1.95, 3.5); rod(F, wd, [s * 3.8, 3.82, 0], [s * 3.8, 3.82, 3.6], 0.08); }
    put(F, rb(8.2, 0.26, 0.5), wd, 0, 3.85, 0); put(F, rb(8.0, 0.2, 0.2), wd, 0, 3.82, 3.5); for (const x of [-2.5, 0, 2.5]) rod(F, wd, [x, 3.84, 0], [x, 3.84, 3.6], 0.06);
    put(F, rb(8.7, 0.14, 1.9, 0.04), TILE(6, 2, 0x5a6478), 0, 4.3, 0.5, [0.3, 0, 0]); put(F, C(0.14, 0.14, 8.8, 8), pl(0x3a4254), 0, 4.62, -0.32, [0, 0, PI / 2]);
    for (const x of [-2.5, 0, 2.5]) pendant(F, x, 3.8, 2.2, 0.55, [0x2a3050, 0xd8341f, 0x2f6fb8][Math.round(x / 2.5) + 1]);
    // ホワイトボード: アプリの下がき → AI → できた、の絵
    { const wbT = cv(512, 288, (x) => { x.fillStyle = '#fbfcff'; x.fillRect(0, 0, 512, 288); x.lineCap = 'round'; x.lineJoin = 'round';
        x.strokeStyle = '#1f2a52'; x.lineWidth = 5; x.strokeRect(36, 26, 120, 236); x.fillStyle = '#ff8a3c'; x.fillRect(48, 42, 96, 30); x.fillStyle = '#7fe3ff'; x.fillRect(48, 82, 44, 60); x.fillStyle = '#ffd24a'; x.fillRect(100, 82, 44, 60); x.fillStyle = '#d8deee'; x.fillRect(48, 152, 96, 26); x.fillRect(48, 186, 96, 26); x.fillStyle = '#06c755'; x.fillRect(64, 222, 64, 26);
        for (const a of [176, 362]) { x.strokeStyle = '#d8341f'; x.lineWidth = 6; x.beginPath(); x.moveTo(a, 144); x.lineTo(a + 54, 144); x.moveTo(a + 40, 128); x.lineTo(a + 56, 144); x.lineTo(a + 40, 160); x.stroke(); }
        x.strokeStyle = '#2f6fb8'; x.lineWidth = 5; x.beginPath(); x.arc(298, 144, 46, 0, 7); x.stroke(); x.fillStyle = '#2f6fb8'; x.font = '900 44px ui-monospace, Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('AI', 298, 146);
        [[430, 54, '#6ad36a'], [430, 120, '#e0904a'], [430, 186, '#cfdcf0']].forEach(([bx, by, c]) => { x.fillStyle = c; x.strokeStyle = '#1f2a52'; x.lineWidth = 4; x.fillRect(bx, by, 52, 52); x.strokeRect(bx, by, 52, 52); x.beginPath(); x.moveTo(bx + 12, by + 28); x.lineTo(bx + 23, by + 39); x.lineTo(bx + 41, by + 15); x.stroke(); }); });
      const bx = -0.9; put(F, rb(4.1, 2.4, 0.1, 0.05), mt(0xc8ccd8), bx, 2.3, 0.16); put(F, new THREE.PlaneGeometry(3.8, 2.14), new THREE.MeshBasicMaterial({ map: wbT, toneMapped: false }), bx, 2.3, 0.22); put(F, rb(4.1, 0.08, 0.24, 0.03), mt(0xc8ccd8), bx, 1.08, 0.26);
      [[-1.2, 0xd8341f], [-0.9, 0x2f6fb8], [-0.6, 0x1c1c20]].forEach(([x, c]) => put(F, C(0.035, 0.035, 0.26, 6), pl(c), bx + x, 1.15, 0.28, [0, 0, PI / 2])); put(F, rb(0.3, 0.1, 0.14, 0.03), pl(0x3a4270, 0.8), bx + 0.9, 1.17, 0.28);
      NOTE.forEach((c, i) => put(F, box(0.3, 0.3, 0.02), em(c, 0.15), bx - 1.75 + (i % 2) * 0.1, 3.3 - i * 0.02, 0.2).position.set(1.45 + (i % 3) * 0.36, 1.05 + Math.floor(i / 3) * 0.38, 0.15)); }
    { const fl = [0xff6b6b, 0x39d0ff, 0xffd24a, 0x6ad36a, 0xb08cff], tri = ext([[-0.16, 0], [0.16, 0], [0, -0.36]], 0.02); for (let i = 0; i < 16; i++) put(F, tri, pl(fl[i % 5], 0.8), -3.4 + i * 0.453, 3.7, 3.5); }
    put(F, box(0.62, 0.84, 0.03), paper, 3.35, 2.6, 0.14).rotation.z = 0.04; put(F, box(0.46, 0.3, 0.03), pl(0x39a0e0, 0.8), 3.35, 2.78, 0.15); for (let i = 0; i < 3; i++) put(F, box(0.4 - i * 0.08, 0.04, 0.03), pl(0x5a6478), 3.33, 2.5 - i * 0.1, 0.15);
    // 窓・時計
    put(F, rb(1.6, 1.6, 0.12, 0.05), wd, 2.5, 2.5, 0.14); put(F, box(1.36, 1.36, 0.06), Gl(0xa8dcff), 2.5, 2.5, 0.17); put(F, box(0.07, 1.36, 0.1), wd, 2.5, 2.5, 0.18); put(F, box(1.36, 0.07, 0.1), wd, 2.5, 2.5, 0.18); put(F, rb(1.8, 0.08, 0.3, 0.03), wd, 2.5, 1.68, 0.24); plant(F, 2.9, 1.72, 0.26, 0.5, 0xff7aa8);
    { const c = G(F, -3.25, 3.3, 0.16); put(c, C(0.3, 0.3, 0.06, 20), WHITE, 0, 0, 0, [PI / 2, 0, 0]); put(c, To(0.3, 0.04, 20, 5), wd); put(c, box(0.03, 0.2, 0.02), INK, 0, 0.09, 0.04); put(c, box(0.14, 0.03, 0.02), INK, 0.06, 0, 0.04); }
    // 本棚（右のかべぎわ）
    { const K = G(D, 4.05, 0, -1.5, -PI / 2 + 0.3); put(K, rb(2.3, 2.5, 0.08, 0.03), wd, 0, 1.25, -0.24); for (const s of [-1, 1]) put(K, rb(0.08, 2.5, 0.52, 0.03), wd, s * 1.15, 1.25, 0); for (let i = 0; i < 4; i++) put(K, rb(2.3, 0.07, 0.52, 0.02), wm, 0, 0.06 + i * 0.8, 0);
      for (let i = 0; i < 3; i++) { books(K, -1.05, 0.1 + i * 0.8, 0.02, 7 + (i % 2) * 2, i * 3); } put(K, S(0.2, 12, 8), pl(0x39a0e0), 0.75, 0.3, 0.05); put(K, rb(0.5, 0.36, 0.3, 0.04), em(0xffd24a, 0.2), 0.7, 1.08, 0.02); plant(K, -0.7, 2.5, 0, 0.7); put(K, C(0.12, 0.15, 0.06, 10), wd, -0.05, 2.53, 0); rod(K, GOLDP, [-0.05, 2.55, 0], [-0.05, 2.62, 0], 0.02); put(K, S(0.2, 12, 10), pl(0x39a0e0, 0.4), -0.05, 2.8, 0); for (let i = 0; i < 4; i++) put(K, S(0.09, 6, 5), pl(0x6ad36a, 0.6), -0.05 + Math.cos(i * 1.7) * 0.15, 2.8 + Math.sin(i * 2.3) * 0.1, Math.sin(i * 1.7) * 0.15).scale.set(1, 0.7, 1); put(K, rb(0.4, 0.5, 0.1, 0.03), wl, 0.5, 2.75, 0, [-0.15, 0, 0]); put(K, starG(0.13, 0.03), GOLDP, 0.5, 2.78, 0.08, [-0.15, 0, 0]); }
    // 教える先輩（ボードを指す）と、光るカードを差し出すAIのロボット
    { const t = fig(D, 1.75, -2.35, { ...SENIOR, s: 1.3, ry: -0.2, L: [0, -1.75], R: [-0.5, 0.3], bob: 1.6 }); put(t.arms[0], C(0.018, 0.018, 0.9, 6), wl, 0, -0.98, 0); }
    { const r = robot(D, -3.6, 0.9, -1.4, 0.7, 0.85); const c = G(r, 0.74, 0.86, 0.5); put(c, rb(0.5, 0.66, 0.05, 0.05), em(0xffe27a, 0.8)); put(c, starG(0.14, 0.03), WHITE, 0, 0.06, 0.04); glow(c, 0, 0, 0.1, 1.8, 0xffe27a, 0.6); }
    // じゅうたんと、ななめに向かい合う4つの机
    put(D, C(3.3, 3.3, 0.03, 36), cl(0x3f5fa8), 0, 0.02, 1.5); put(D, To(3.3, 0.05, 36, 5), cl(0xf0e6d0), 0, 0.03, 1.5, [PI / 2, 0, 0]);
    [[-1.75, 0.35, -0.85, 0.95, 0, 0.6], [-2.35, 2.5, -0.85, 1.05, 1, 0], [1.75, 0.55, 0.85, 1.0, 2, -0.6], [2.35, 2.7, 0.85, 1.08, 3, 0]].forEach(([x, z, ry, s, k, hy]) => { const T = desk(D, x, z, ry, 1.7, 0.9, 0.95 * s), top = 0.95 * s, me = k === 3;
      laptop(T, 0, top, 0.02, 0, SCR[k], true); glow(T, 0, top + 0.4, 0.1, 1.5, 0x9ae0ff, 0.4); put(T, S(0.06, 8, 6), WHITE, 0.62, top + 0.03, 0.2).scale.set(1, 0.6, 1.4); put(T, box(0.36, 0.02, 0.5), pl(NOTE[k], 0.9), -0.6, top + 0.01, 0.08, [0, 0.2, 0]); rod(T, pl(0xd8341f), [-0.5, top + 0.035, -0.1], [-0.7, top + 0.035, 0.2], 0.014); put(T, C(0.06, 0.05, 0.18, 8), pl([0x39a0e0, 0xff8a3c][k % 2]), 0.66, top + 0.09, -0.24);
      chair(T, 0, me ? 1.5 : 0.82, me ? 0.5 : 0, [0x39a0e0, 0xff8a3c, 0x6ad36a, 0xffd24a][k], 0.5 * s);
      if (!me) fig(T, 0, 0.82, { ...KIDS[k], s, ry: PI, sit: 1, L: [-1.05, -0.12], R: [-1.05, 0.12], type: 1, hy, bob: k === 1 ? 0 : 0 });
      put(T, rb(0.34, 0.44, 0.2, 0.08), pl([0xd8341f, 0x3f8f4a, 0x2f6fb8, 0xff8a3c][k], 0.8), -1.05, 0.22, 0.5, [0, 0.4, 0]); });
    // 主人公: できた、と両手をあげる。画面の上に丸じるしと星
    fig(D, 3.35, 3.45, { ...HERO, s: 1.08, ry: -0.45, L: [0, -2.3], R: [0, 2.3], bob: 3.2, cheer: 1 }); check(D, 2.2, 2.75, 2.5, 0.36); [[1.7, 3.1, 2.3], [2.8, 3.4, 2.4], [2.3, 3.7, 2.7]].forEach(([x, y, z]) => put(D, starG(0.13, 0.04), Gl(0xfff3b0), x, y, z));
    // 小道具: くずかご・丸めた紙・床の鉢うえ・練習カードの山
    put(D, La([[0.01, 0], [0.22, 0], [0.3, 0.5], [0.27, 0.5], [0.2, 0.05], [0.01, 0.05]], 10), GREY, -0.2, 0, -1.7); [[-0.2, 0.45, -1.7], [0.3, 0.08, -1.5], [-0.6, 0.08, -1.2]].forEach(([x, y, z]) => put(D, new THREE.IcosahedronGeometry(0.1, 0), paper, x, y, z));
    plant(D, -4.3, 0, 0.6, 1.3); plant(D, 4.2, 0, 1.2, 1.0, 0xffd24a); grow(D, -3.9, 2.7, 0);
    { const t = G(D, -3.2, 0, -2.5, 0.5); put(t, rb(1.0, 0.7, 0.6, 0.05), wm, 0, 0.35, 0); [0x6ad36a, 0xffd24a, 0xff9ab8, 0x9ae0ff].forEach((c, i) => put(t, rb(0.4, 0.04, 0.54, 0.02), em(c, 0.3), -0.2 + (i % 2) * 0.36, 0.73 + i * 0.045, 0, [0, (i - 1.5) * 0.14, 0])); }
    banner(D, 0, 0, 5.75, -3.2, 0); for (const s of [-1, 1]) rod(D, wd, [s * 1.5 * (mob ? 1.2 : 1), 4.5, -3.5], [s * 1.5 * (mob ? 1.2 : 1), 5.6, -3.26], 0.07); fin(); }

  // ---- 2 担当: お店（カフェ）のアプリの一部をまかされる。大きなスマホの画面に、主人公が作った部品がはまる。お店の人がよろこび、先輩が見守る ----
  { const D = at(1, GRAN(4, 4, 0xe6dccc)), F = G(D, 0, 0, -3.15);
    // カフェの正面: 壁・れんがの腰壁・扉・明かりのついた窓・しまのひさし・丸い看板
    put(F, rb(7.2, 3.6, 0.25), M(0xf4e8d2, { tex: ['plaster', 2, 1], roughness: 0.85 }), 0, 1.8, 0); put(F, rb(7.26, 0.8, 0.32), M(0xffffff, { tex: ['brick', 4, 1], roughness: 0.9 }), 0, 0.4, 0.02); for (const s of [-1, 1]) put(F, rb(0.3, 3.9, 0.4), wd, s * 3.6, 1.95, 0); put(F, rb(7.8, 0.3, 0.5), wd, 0, 3.75, 0);
    put(F, rb(1.7, 2.7, 0.14, 0.05), wd, -2.2, 1.35, 0.14); put(F, rb(1.4, 2.5, 0.1, 0.04), pl(0x2f7a6a, 0.6), -2.2, 1.3, 0.2); put(F, rb(0.9, 1.0, 0.04, 0.04), em(0xffe2a8, 0.6), -2.2, 1.85, 0.25); put(F, S(0.07, 8, 6), GOLDP, -1.68, 1.25, 0.3); put(F, rb(0.5, 0.24, 0.03, 0.03), WHITE, -2.2, 1.0, 0.26);
    put(F, rb(3.2, 1.8, 0.14, 0.05), wd, 1.3, 2.1, 0.14); put(F, box(2.9, 1.5, 0.06), em(0xffe2a8, 0.65), 1.3, 2.1, 0.19); for (const x of [-0.5, 0.5]) put(F, box(0.06, 1.5, 0.1), wd, 1.3 + x, 2.1, 0.2); put(F, rb(2.9, 0.06, 0.3, 0.02), wm, 1.3, 1.75, 0.3);
    [[0.3, 0xffffff], [0.7, 0x9ae0ff], [1.3, 0xff9ab8], [1.9, 0xffffff], [2.3, 0xffd24a]].forEach(([x, c]) => { put(F, C(0.09, 0.07, 0.16, 8), pl(c), x, 1.86, 0.32); put(F, To(0.05, 0.015, 8, 4, PI), pl(c), x + 0.1, 1.86, 0.32, [0, 0, -PI / 2]); });
    put(F, rb(3.2, 0.34, 0.44, 0.05), wm, 1.3, 1.04, 0.36); for (let i = 0; i < 8; i++) put(F, S(0.2, 8, 6), leaf, 0.0 + i * 0.37, 1.26, 0.36); [0xff7aa8, 0xffd24a, 0xffffff].forEach((c, j) => { for (let i = 0; i < 5; i++) put(F, S(0.08, 6, 5), pl(c, 0.6), 0.05 + ((i * 3 + j) % 8) * 0.36 + j * 0.05, 1.42 + (i % 2) * 0.06, 0.4 + (j - 1) * 0.1); });
    put(F, box(7.5, 0.06, 1.6), stripe('#ff8a3c', '#ffffff', 9, 1), 0, 3.38, 0.9, [0.36, 0, 0]); put(F, box(7.5, 0.3, 0.05), stripe('#ff8a3c', '#ffffff', 9, 1), 0, 2.96, 1.66); for (const s of [-1, 1]) rod(F, STEEL, [s * 3.6, 2.6, 0.2], [s * 3.6, 3.08, 1.6], 0.03);
    { const ic = new THREE.MeshBasicMaterial({ toneMapped: false, map: cv(128, 128, (x) => { x.fillStyle = '#2f7a6a'; x.fillRect(0, 0, 128, 128); x.fillStyle = x.strokeStyle = '#ffffff'; x.beginPath(); x.moveTo(34, 50); x.lineTo(86, 50); x.lineTo(80, 96); x.lineTo(40, 96); x.closePath(); x.fill(); x.lineWidth = 8; x.beginPath(); x.arc(90, 68, 13, -1.4, 1.4); x.stroke(); x.lineWidth = 5; x.lineCap = 'round'; for (const a of [48, 60, 72]) { x.beginPath(); x.moveTo(a, 40); x.quadraticCurveTo(a + 6, 32, a, 24); x.stroke(); } }) });
      const s = G(F, -3.6, 3.0, 1.0); rod(s, INK, [0, 0.75, -0.7], [0, 0.75, 0.3], 0.03); rod(s, INK, [0, 0.75, 0], [0, 0.5, 0], 0.015); put(s, C(0.5, 0.5, 0.08, 24), wd, 0, 0, 0, [0, 0, PI / 2]); for (const d of [-1, 1]) put(s, new THREE.CircleGeometry(0.44, 24), ic, d * 0.045, 0, 0, [0, d * PI / 2, 0]); anim(s, { sway: 0.12 }); }
    { const m = G(D, 3.3, 0, -2.1, -0.5); for (const d of [-1, 1]) put(m, rb(0.8, 1.2, 0.05, 0.03), DK, 0, 0.58, d * 0.2, [d * -0.3, 0, 0]); for (let i = 0; i < 4; i++) put(m, box(0.5 - (i % 2) * 0.14, 0.05, 0.02), pl([0xffffff, 0xffd24a][i % 2]), -0.02, 0.9 - i * 0.18, 0.3 - (0.9 - i * 0.18 - 0.58) * 0.31, [-0.3, 0, 0]); }
    // 大きなスマホ（お店のアプリ）。あいた枠に、主人公の作った部品がはまる
    { const px = -0.5, py = 2.85, pz = -1.25, T = cv(256, 512, (x) => { x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 256, 512); x.fillStyle = '#2f7a6a'; x.fillRect(0, 0, 256, 72); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(40, 38, 17, 0, 7); x.fill(); rr(x, 72, 28, 120, 18, 8); x.fillStyle = '#ffd9a0'; rr(x, 16, 88, 224, 112, 14); x.fillStyle = '#b8623c'; x.beginPath(); x.moveTo(92, 120); x.lineTo(160, 120); x.lineTo(152, 178); x.lineTo(100, 178); x.closePath(); x.fill(); x.fillStyle = '#e8eef8'; rr(x, 16, 212, 106, 92, 12); rr(x, 134, 212, 106, 92, 12); x.fillStyle = '#ff9ab8'; rr(x, 28, 224, 82, 44, 8); x.fillStyle = '#9ae0ff'; rr(x, 146, 224, 82, 44, 8); x.fillStyle = '#9aa3c0'; rr(x, 28, 278, 60, 10, 4); rr(x, 146, 278, 60, 10, 4);
        x.setLineDash([12, 9]); x.strokeStyle = '#ff8a3c'; x.lineWidth = 6; x.strokeRect(20, 322, 216, 92); x.setLineDash([]); x.fillStyle = '#06c755'; rr(x, 40, 436, 176, 50, 24); });
      put(D, rb(1.9, 0.2, 1.2, 0.06), DK, px, 0.1, pz); put(D, rb(0.5, 0.5, 0.4, 0.05), GREY, px, 0.4, pz - 0.1); rod(D, STEEL, [px, 0.5, pz - 0.2], [px, 2.0, pz - 0.2], 0.07); put(D, rb(2.3, 4.4, 0.24, 0.2), DK, px, py, pz); put(D, rb(2.38, 4.48, 0.16, 0.22), mt(0xaab2c8), px, py, pz - 0.02); put(D, new THREE.PlaneGeometry(2.05, 4.1), new THREE.MeshBasicMaterial({ map: T, toneMapped: false }), px, py, pz + 0.125); put(D, rb(0.5, 0.1, 0.03, 0.04), INK, px, py + 1.94, pz + 0.13); glow(D, px, py, pz + 0.6, 6, 0xfff0d0, 0.2);
      const b = put(D, rb(1.7, 0.72, 0.1, 0.06), em(0xff8a3c, 0.6), px, py - 0.82, pz + 0.2); anim(b, { go: 0.14, a: [2.6, 1.75, 1.3], b: [px, py - 0.82, pz + 0.2], arc: 1.3, fade: 1 }); check(D, px + 1.5, py + 2.1, pz + 0.2, 0.3); }
    // 主人公の机: ノートPC・電気スタンド・コップ・ふせん。先輩がうしろから見守る
    { const B = desk(D, 2.4, 1.3, 0.9, 2.3, 1.05, 1.1); laptop(B, -0.1, 1.1, 0.05, 0, S_CODE, true); glow(B, -0.1, 1.5, 0.1, 1.6, 0x9ae0ff, 0.4); stand(B, 0.9, 1.1, -0.3); put(B, C(0.08, 0.06, 0.2, 8), WHITE, -0.85, 1.2, -0.2); put(B, To(0.05, 0.015, 8, 4, PI), WHITE, -0.95, 1.2, -0.2, [0, 0, PI / 2]); NOTE.slice(0, 3).forEach((c, i) => put(B, box(0.2, 0.012, 0.2), em(c, 0.2), -0.8 + i * 0.1, 1.106 + i * 0.012, 0.25, [0, i * 0.3, 0])); put(B, S(0.06, 8, 6), WHITE, 0.55, 1.13, 0.22).scale.set(1, 0.6, 1.4);
      chair(B, -0.1, 0.9, 0, 0xff8a3c, 0.58); fig(B, -0.1, 0.9, { ...HERO, s: 1.16, ry: PI, sit: 1, L: [-1.05, -0.12], R: [-1.05, 0.12], type: 1, hy: 0.75 }); }
    fig(D, 3.9, -0.9, { ...SENIOR, s: 1.3, ry: -0.5, L: [-0.3, -0.3], R: [-2.0, -0.35], hx: 0.1, bob: 1.4 });
    // お店の人（前かけ）: スマホを指さしてよろこぶ。ふきだしにハート
    { fig(D, -2.9, 0.5, { ...OWNER, s: 1.3, ry: 0.75, glasses: 1, L: [0, -0.4], R: [0, 1.6], bob: 2.2 }); const b = G(D, -3.1, 4.25, 0.6, 0.3); put(b, rb(1.3, 0.95, 0.2, 0.4), WHITE); put(b, new THREE.ConeGeometry(0.18, 0.45, 4), WHITE, 0.3, -0.6, 0, [0, 0, PI + 0.4]); put(b, kit.heartG(0.3, 0.08), em(0xff5a7a, 0.6), 0, 0.02, 0.1); anim(b, { bob: 0.35 }); }
    // たのまれた仕事の板: 6枚のうち1枚が「担当」
    { const K = G(D, -3.6, 0, -1.75, 0.6); for (const d of [-1, 1]) { rod(K, wd, [d * 0.8, 0, 0.3], [d * 0.6, 2.9, -0.05], 0.05); } rod(K, wd, [0, 0, -0.7], [0, 2.6, -0.1], 0.05); put(K, rb(2.0, 1.5, 0.08, 0.04), pl(0xc9a070, 1), 0, 2.05, 0.06, [-0.1, 0, 0]); put(K, rb(2.1, 1.6, 0.05, 0.04), wd, 0, 2.05, 0.02, [-0.1, 0, 0]);
      for (let i = 0; i < 6; i++) { const x = -0.6 + (i % 3) * 0.6, y = 2.38 - Math.floor(i / 3) * 0.66, me = i === 4; put(K, box(0.48, 0.52, 0.03), me ? em(0xff8a3c, 0.7) : paper, x, y, 0.11 - (y - 2.05) * 0.1, [-0.1, 0, ((i * 7) % 5 - 2) * 0.03]); put(K, S(0.035, 6, 5), pl(BOOK[i]), x, y + 0.2, 0.14 - (y - 2.05) * 0.1); if (!me) for (let j = 0; j < 2; j++) put(K, box(0.3 - j * 0.1, 0.035, 0.01), pl(0x9aa3c0), x - j * 0.05, y - j * 0.1, 0.13 - (y - 2.05) * 0.1, [-0.1, 0, 0]); }
      const t = sign('担当', { h: 0.34, color: '#ffffff', glow: '' }); t.position.set(0, 1.7, 0.18); t.rotation.x = -0.1; K.add(t); glow(K, 0, 1.72, 0.3, 1.6, 0xff8a3c, 0.5); }
    { const tx = -0.6, tz = 2.9; put(D, La([[0.01, 0], [0.4, 0], [0.36, 0.06], [0.07, 0.14], [0.06, 0.9], [0.2, 0.96]], 10), WHITE, tx, 0, tz); put(D, C(0.62, 0.62, 0.07, 24), wl, tx, 1.0, tz); const cup = La([[0.01, 0], [0.07, 0], [0.1, 0.16], [0.085, 0.16], [0.06, 0.03], [0.01, 0.03]], 8);
      for (const d of [-1, 1]) { put(D, C(0.15, 0.15, 0.02, 12), WHITE, tx + d * 0.26, 1.045, tz + 0.05); put(D, cup, WHITE, tx + d * 0.26, 1.055, tz + 0.05); put(D, C(0.075, 0.075, 0.01, 8), pl(0x6a3c1c), tx + d * 0.26, 1.2, tz + 0.05); put(D, C(0.26, 0.3, 0.5, 12), wm, tx + d * 1.05, 0.25, tz + 0.15); put(D, C(0.28, 0.26, 0.08, 12), cl(d < 0 ? 0x2f7a6a : 0xff8a3c), tx + d * 1.05, 0.54, tz + 0.15); }
      put(D, C(0.13, 0.13, 0.1, 12), pl(0xfff0c8), tx, 1.09, tz - 0.25); put(D, S(0.05, 6, 5), RED, tx, 1.17, tz - 0.25);
      const c = G(D, 0.75, 0, 3.1, -0.5), or = pl(0xf0a050); put(c, S(0.26, 10, 8), or, 0, 0.2, 0).scale.set(1.3, 0.8, 1); put(c, S(0.18, 10, 8), or, -0.34, 0.36, 0.08); for (const d of [-1, 1]) { put(c, new THREE.ConeGeometry(0.06, 0.13, 4), or, -0.34 + d * 0.1, 0.53, 0.08); put(c, S(0.02, 5, 4), INK, -0.38 + d * 0.07, 0.38, 0.24); } put(c, To(0.2, 0.04, 10, 5, 2.6), or, 0.32, 0.14, 0.1, [PI / 2, 0, 0.6]);
      const lx = -4.3, lz = 0.9; put(D, C(0.16, 0.2, 0.3, 10), DK, lx, 0.15, lz); rod(D, DK, [lx, 0.3, lz], [lx, 3.3, lz], 0.05, 0.035); put(D, box(0.34, 0.44, 0.34), WARM, lx, 3.5, lz); put(D, new THREE.ConeGeometry(0.36, 0.26, 4), DK, lx, 3.85, lz, [0, PI / 4, 0]); put(D, box(0.44, 0.06, 0.44), DK, lx, 3.26, lz); glow(D, lx, 3.5, lz, 3.2, 0xffc070, 0.55); }
    parcel(D, 0.9, 0, -2.5, 0.8, 0.3); parcel(D, 1.0, 0.6, -2.5, 0.55, -0.2); plant(D, -4.1, 0, 2.3, 1.1, 0xff7aa8); plant(D, 4.3, 0, 1.6, 0.9, 0xffffff); grow(D, -2.5, 3.6, 1);
    banner(D, 1, 0, 6.0, -3.1, 0); for (const s of [-1, 1]) rod(D, wd, [s * 1.5 * (mob ? 1.2 : 1), 3.9, -3.15], [s * 1.5 * (mob ? 1.2 : 1), 5.9, -3.15], 0.07); fin(); }

  // ---- 3 広がる: まかされるアプリが3つに増え、主人公が年下の子に教える。足もとから広がる輪、奥の3台のスマホへのびる光の線 ----
  { const D = at(2, GRAN(5, 5, 0xc8d6c4));
    // つる棚（4本の柱とはり）と、わたした電球
    for (const [x, z] of [[-3.9, -2.7], [3.9, -2.7], [-4.2, 1.6], [4.2, 1.6]]) { put(D, rb(0.24, 4.4, 0.24, 0.05), WHITE, x, 2.2, z); put(D, rb(0.44, 0.2, 0.44, 0.04), WHITE, x, 0.1, z); } rod(D, WHITE, [-4.2, 4.4, -2.7], [4.2, 4.4, -2.7], 0.09); for (const s of [-1, 1]) rod(D, WHITE, [s * 3.9, 4.4, -2.9], [s * 4.2, 4.4, 1.9], 0.09);
    { const l = []; for (const [a, b] of [[[-3.9, 4.3, -2.7], [3.9, 4.3, -2.7]], [[-3.9, 4.3, -2.7], [-4.2, 4.3, 1.6]], [[3.9, 4.3, -2.7], [4.2, 4.3, 1.6]]]) for (let i = 1; i < 10; i++) { const t = i / 10, y = a[1] - Math.sin(t * PI) * 0.5; l.push([a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]); if (i % 3 === 0) glow(D, a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t, 1.4, 0xffd890, 0.5); } scatter(D, S(0.09, 6, 5), WARM, l); }
    for (let i = 0; i < 12; i++) put(D, S(0.3 + (i % 3) * 0.06, 8, 6), leaf, -3.8 + i * 0.7, 4.52 + (i % 2) * 0.1, -2.72 + (i % 3) * 0.08);
    // 奥の3台のスマホ（本物のアプリの画面）と、主人公からのびる光の線
    ['case_salon.webp', 'case_inn.webp', 'case_gym.webp'].forEach((im, i) => { const x = (i - 1) * 2.55, z = -2.75 + Math.abs(i - 1) * 0.5, T = G(D, x, 0, z, (1 - i) * 0.32), c = [0xff9ab8, 0x9ae0ff, 0xffd24a][i];
      put(T, C(0.5, 0.58, 0.16, 16), GREY, 0, 0.08, 0); rod(T, STEEL, [0, 0.1, -0.05], [0, 1.5, -0.05], 0.06); put(T, rb(1.86, 2.5, 0.16, 0.14), DK, 0, 2.6, 0); pic(T, im, 1.62, 2.1, 0, 2.62, 0.085, null, { side: THREE.FrontSide }); put(T, rb(1.94, 2.58, 0.1, 0.16), em(c, 0.5), 0, 2.6, -0.04); glow(T, 0, 2.6, 0.5, 4, c, 0.22);
      put(D, kit.tube([[0, 1.9, -0.6], [x * 0.5, 2.3 + Math.abs(i - 1) * 0.3, -1.4], [x * 0.92, 2.5, z + 0.25]], 0.035, 10, 5), em(c, 0.9)); check(T, 0.85, 3.95, 0.1, 0.24); });
    // 足もとから広がる輪
    { const r = G(D, 0, 0.05, 0.4); for (let i = 0; i < 3; i++) put(r, To(1.3 + i * 1.05, 0.045 - i * 0.008, 48, 5), Gl([0xd8ffd0, 0x9af0a0, 0x6ad36a][i]), 0, 0, 0, [PI / 2, 0, 0]); anim(r, { pulse: 1 }); }
    // 主人公（まん中）と、絵で説明する板
    fig(D, 0, -0.7, { ...HERO, s: 1.26, L: [-0.5, -1.2], R: [-0.5, 1.2], bob: 2.0, cheer: 1 });
    { const B = G(D, -3.3, 0, -0.6, 0.75); for (const d of [-1, 1]) rod(B, wd, [d * 0.75, 0, 0.35], [d * 0.6, 2.9, 0], 0.05); rod(B, wd, [0, 0, -0.7], [0, 2.6, -0.05], 0.05); put(B, rb(2.0, 1.4, 0.08, 0.04), WHITE, 0, 2.1, 0.07, [-0.1, 0, 0]); put(B, new THREE.PlaneGeometry(1.84, 1.24), S_STEP, 0, 2.1, 0.115, [-0.1, 0, 0]); put(B, rb(2.0, 0.07, 0.2, 0.02), wd, 0, 1.36, 0.2); }
    // 低い丸テーブルをかこんで教わる年下の子（ひとりは手をあげる）
    put(D, La([[0.01, 0], [0.5, 0], [0.44, 0.07], [0.1, 0.16], [0.09, 0.7], [0.3, 0.78]], 12), wd, 0, 0, 1.75); put(D, C(1.15, 1.15, 0.08, 28), wl, 0, 0.82, 1.75); put(D, To(1.15, 0.04, 28, 5), wd, 0, 0.82, 1.75, [PI / 2, 0, 0]);
    [[-1.95, 1.75, PI / 2, 0, 0.55, 0x39a0e0], [1.95, 1.75, -PI / 2, 1, -0.55, 0xff8a3c]].forEach(([x, z, ry, k, hy, c], i) => { put(D, C(0.34, 0.38, 0.46, 14), wm, x, 0.23, z); put(D, C(0.36, 0.34, 0.1, 14), cl(c), x, 0.5, z);
      fig(D, x, z, { ...KIDS[k], s: 0.98, y: 0.02, ry, sit: 1, hy, L: i === 1 ? [0, -2.5] : [-1.0, -0.15], R: [-1.0, 0.15], bob: i === 1 ? 2.6 : 0, type: i === 1 ? 0 : 1 });
      laptop(D, x * 0.38, 0.86, 1.75 + (z - 1.75) * 0.38, ry + PI, SCR[(i + 1) % 4], true); });
    put(D, C(0.07, 0.06, 0.18, 8), pl(0xff8a3c), 0.1, 0.95, 1.5); put(D, box(0.34, 0.02, 0.44), pl(NOTE[2], 0.9), -0.25, 0.87, 1.55, [0, 0.5, 0]);
    // ひらめきの電球
    { const b = G(D, 2.3, 3.5, 1.9); put(b, S(0.26, 12, 8), em(0xffe27a, 0.9)); put(b, C(0.12, 0.1, 0.16, 8), GREY, 0, -0.3, 0); for (let i = 0; i < 6; i++) put(b, box(0.03, 0.16, 0.03), Gl(0xfff3b0), Math.sin(i * PI / 3) * 0.46, Math.cos(i * PI / 3) * 0.46 + 0.02, 0, [0, 0, -i * PI / 3]); glow(b, 0, 0, 0.1, 2.2, 0xffe27a, 0.6); anim(b, { bob: 0.3 }); }
    robot(D, 3.5, 1.1, -0.9, -0.6, 0.9, 0x6ad36a);
    { const t = G(D, 4.25, 0, 0.85, -0.9); for (let i = 0; i < 3; i++) rod(t, wd, [Math.sin(i * 2.1) * 0.5, 0, Math.cos(i * 2.1) * 0.5], [0, 1.5, 0], 0.035); put(t, S(0.09, 8, 6), DK, 0, 1.52, 0); const u = G(t, 0, 1.6, 0); u.rotation.x = -0.75; put(u, C(0.11, 0.14, 1.3, 12), WHITE, 0, 0, 0.2, [PI / 2, 0, 0]); put(u, C(0.15, 0.15, 0.1, 12), GOLDP, 0, 0, 0.86, [PI / 2, 0, 0]); put(u, C(0.07, 0.07, 0.3, 8), DK, 0, 0, -0.55, [PI / 2, 0, 0]); put(u, C(0.04, 0.04, 0.36, 6), GOLDP, 0.1, 0.12, 0.1, [PI / 2, 0, 0]); }
    // 小さい鉢から大きい鉢へ・ながいす・本
    [0.6, 0.85, 1.15].forEach((s, i) => plant(D, -2.5 + i * 0.75, 0, 3.6 + i * 0.2, s, [0, 0xffd24a, 0xff7aa8][i]));
    { const B = G(D, -3.4, 0, 2.3, 0.95); for (let i = 0; i < 3; i++) put(B, rb(2.0, 0.07, 0.2, 0.03), wl, 0, 0.62, -0.22 + i * 0.22); for (let i = 0; i < 2; i++) put(B, rb(2.0, 0.2, 0.07, 0.03), wl, 0, 0.95 + i * 0.3, -0.4 - i * 0.04); for (const s of [-1, 1]) { put(B, rb(0.1, 1.45, 0.1, 0.03), wd, s * 0.9, 0.72, -0.4); put(B, rb(0.1, 0.6, 0.1, 0.03), wd, s * 0.9, 0.3, 0.2); put(B, rb(0.1, 0.08, 0.7, 0.03), wd, s * 0.9, 0.9, -0.1); } books(B, -0.6, 0.66, 0, 4, 2); put(B, rb(0.5, 0.3, 0.36, 0.12), cl(0xff8a3c), 0.4, 0.8, -0.05); }
    grow(D, 3.7, 2.5, 2); banner(D, 2, 0, 5.75, -2.9, 1.1); fin(); }

  // ---- 4 報酬: 検収されて報酬。表彰台の上の主人公・トロフィー・金貨の山・紙ふぶき・拍手するお店の人と先輩 ----
  { const D = at(3, GRAN(5, 5, 0xe8e0d4)), pz = -0.7, cur4 = cur;
    // うしろの幕・星のかざり・鉄骨のはりとライト・三角の旗
    for (const s of [-1, 1]) { for (const d of [-0.2, 0.2]) rod(D, STEEL, [s * 4.2 + d, 0, -2.7], [s * 4.2 + d, 5.6, -2.7], 0.05); for (let i = 0; i < 7; i++) rod(D, STEEL, [s * 4.2 - 0.2, 0.2 + i * 0.8, -2.7], [s * 4.2 + 0.2, 0.2 + (i + (i % 2 ? -1 : 1)) * 0.8 + (i % 2 ? 0.8 : 0), -2.7], 0.03); put(D, rb(0.8, 0.16, 0.6, 0.04), DK, s * 4.2, 0.08, -2.7); }
    for (const y of [5.2, 5.6]) rod(D, STEEL, [-4.4, y, -2.7], [4.4, y, -2.7], 0.05); for (let i = 0; i < 11; i++) rod(D, STEEL, [-4.4 + i * 0.8, 5.2, -2.7], [-4.0 + i * 0.8, 5.6, -2.7], 0.028);
    put(D, box(7.6, 3.9, 0.08), cl(0x8a2040), 0, 2.9, -2.95); for (let i = 0; i < 10; i++) put(D, C(0.2, 0.2, 3.9, 8), cl(0x9a2848), -3.6 + i * 0.8, 2.9, -2.92); put(D, rb(7.9, 0.34, 0.2, 0.05), GOLDP, 0, 4.9, -2.9); put(D, starG(0.7, 0.14), GOLDE, 0, 3.9, -2.72); for (const s of [-1, 1]) put(D, starG(0.34, 0.08), GOLDE, s * 1.7, 3.6, -2.74);
    [-2.6, 0, 2.6].forEach((x, i) => { const c = [0x7fe3ff, 0xfff3b0, 0xffb24a][i], sp = G(D, x, 5.1, -2.5); sp.rotation.x = 0.5; sp.rotation.z = x * 0.14; put(sp, C(0.22, 0.3, 0.5, 10), DK); put(sp, C(0.25, 0.25, 0.04, 10), Gl(c), 0, -0.27, 0); put(sp, new THREE.ConeGeometry(1.5, 5.4, 14, 1, true), Ad(c, 0.09), 0, -2.95, 0); });
    { const fl = [0xff6b6b, 0x39d0ff, 0xffd24a, 0x6ad36a, 0xb08cff], tri = ext([[-0.2, 0], [0.2, 0], [0, -0.44]], 0.02); for (let i = 0; i < 15; i++) { const t = (i + 0.5) / 15, x = -4.2 + t * 8.4, y = 5.1 - Math.sin(t * PI) * 0.75; put(D, tri, pl(fl[i % 5], 0.8), x, y, -2.2, [0, 0, Math.cos(t * PI) * 0.25]); } put(D, kit.tube([[-4.2, 5.1, -2.2], [-2.1, 4.52, -2.2], [0, 4.35, -2.2], [2.1, 4.52, -2.2], [4.2, 5.1, -2.2]], 0.018, 12, 4), WHITE); for (const s of [-1, 1]) rod(D, STEEL, [s * 4.2, 5.2, -2.7], [s * 4.2, 5.1, -2.2], 0.03); }
    for (const s of [-1, 1]) [[0, 6.5, 0xff6b6b], [-0.42, 6.15, 0x39d0ff], [0.4, 6.05, 0xffd24a], [0.05, 5.75, 0x6ad36a]].forEach(([dx, y, c]) => { put(D, S(0.34, 12, 10), em(c, 0.35), s * 4.2 + dx, y, -2.6).scale.y = 1.2; rod(D, WHITE, [s * 4.2 + dx, y - 0.4, -2.6], [s * 4.2, 5.2, -2.7], 0.008); });
    for (const s of [-1, 1]) { for (const z of [0.9, 2.3, 3.7]) { put(D, C(0.16, 0.2, 0.06, 12), GOLDP, s * 1.3, 0.03, z); put(D, C(0.035, 0.035, 0.95, 8), GOLDP, s * 1.3, 0.5, z); put(D, S(0.075, 8, 6), GOLDP, s * 1.3, 1.0, z); } for (const z of [0.9, 2.3]) put(D, kit.tube([[s * 1.3, 0.92, z], [s * 1.3, 0.7, z + 0.7], [s * 1.3, 0.92, z + 1.4]], 0.035, 6, 6), cl(0xb8283c)); }
    // 赤いじゅうたんと3段の表彰台
    put(D, box(1.7, 0.03, 4.6), cl(0xb8283c), 0, 0.02, 2.0); for (const s of [-1, 1]) put(D, box(0.08, 0.035, 4.6), GOLDP, s * 0.85, 0.022, 2.0);
    put(D, C(2.3, 2.4, 0.4, 36), GRAN(4, 1, 0xf2ece0), 0, 0.2, pz); put(D, C(1.65, 1.75, 0.4, 32), GRAN(3, 1, 0xf2ece0), 0, 0.6, pz); put(D, C(1.05, 1.15, 0.4, 28), GOLDP, 0, 1.0, pz); put(D, C(0.95, 0.95, 0.04, 28), cl(0xb8283c), 0, 1.21, pz); for (const [r, y] of [[2.32, 0.4], [1.67, 0.8]]) put(D, To(r, 0.04, 40, 5), GOLDP, 0, y, pz, [PI / 2, 0, 0]);
    // 主人公: いちばん上で、小さなトロフィーをかかげる
    { const hero = fig(D, 0, pz, { ...HERO, s: 1.36, y: 1.22, L: [0, -2.3], R: [0, 2.5], medal: 1, bob: 2.8 }), t = G(hero.arms[1], 0, -0.62, 0); t.rotation.z = -2.5; put(t, La([[0.01, 0], [0.1, 0], [0.1, 0.03], [0.03, 0.07], [0.03, 0.14], [0.14, 0.24], [0.17, 0.4], [0.15, 0.4], [0.01, 0.26]], 12), GOLDP, 0, 0.02, 0); for (const d of [-1, 1]) put(t, To(0.07, 0.016, 10, 4, PI), GOLDP, d * 0.17, 0.33, 0, [0, 0, d * -PI / 2]); glow(t, 0, 0.4, 0, 1.4, 0xffe27a, 0.6); }
    pillar(D, 0, 1.2, pz, 1.1, 20, 0xffe27a, 0.2, 2.6);
    // 大きなトロフィー（右）
    { const T = G(D, 3.0, 0, -1.2, -0.3); put(T, rb(1.3, 0.3, 1.3, 0.05), DK, 0, 0.15, 0); put(T, rb(1.0, 0.7, 1.0, 0.06), M(0x7a1a2e, { roughness: 0.4 }), 0, 0.65, 0); put(T, rb(0.7, 0.3, 0.03, 0.03), GOLDP, 0, 0.66, 0.51);
      put(T, La([[0.01, 0], [0.42, 0], [0.42, 0.08], [0.12, 0.2], [0.09, 0.5], [0.16, 0.62], [0.42, 0.9], [0.62, 1.5], [0.66, 1.9], [0.6, 1.9], [0.5, 1.4], [0.01, 1.05]], 24), GOLDE, 0, 1.0, 0); for (const d of [-1, 1]) put(T, To(0.3, 0.05, 16, 6, PI * 1.1), GOLDE, d * 0.72, 2.4, 0, [0, 0, d > 0 ? -PI * 0.55 : PI * 0.45]); const s = put(T, starG(0.34, 0.1), GOLDE, 0, 3.3, 0); anim(s, { spinY: 1.2 }); glow(T, 0, 2.5, 0.4, 4.5, 0xffd870, 0.4); }
    // うかぶ大きな金貨と星のバッジ（左上）
    { const c = G(D, -2.9, 4.6, -1.0); put(c, C(0.95, 0.95, 0.18, 32), GOLDE, 0, 0, 0, [PI / 2, 0, 0]); for (const d of [-1, 1]) { put(c, To(0.8, 0.05, 28, 5), GOLDP, 0, 0, d * 0.09); put(c, starG(0.42, 0.05), GOLDP, 0, 0, d * 0.1); } anim(c, { spinY: 1.4, bob: 0.4 }); glow(D, -2.9, 4.6, -1.0, 5, 0xffd870, 0.4); }
    // 金貨の山: 左から右へ、だんだん高く
    { const l = [], cg = C(0.3, 0.3, 0.085, 16); [2, 3, 5, 7, 10].forEach((n, i) => { const x = -4.1 + i * 0.62, z = 2.0 - i * 0.26; for (let j = 0; j < n; j++) l.push([x + (rnd() - 0.5) * 0.05, 0.05 + j * 0.095, z + (rnd() - 0.5) * 0.05, 0, rnd() * 3, 0]); }); [[-3.4, 0.05, 2.9, 0.2], [-2.6, 0.05, 2.8, -0.1], [-3.0, 0.32, 2.5, 1.2]].forEach(([x, y, z, r]) => l.push([x, y, z, r, 0, r * 0.3])); scatter(D, cg, GOLDE, l); glow(D, -2.9, 0.9, 1.6, 4, 0xffd870, 0.3); }
    // 検収の書類（丸いはんこ）をのせた台と、拍手するお店の人・先輩
    { const T = G(D, -3.25, 0, -1.0, 0.6); put(T, C(0.5, 0.56, 0.1, 16), wd, 0, 0.05, 0); put(T, C(0.08, 0.1, 1.0, 8), wd, 0, 0.6, 0); put(T, rb(1.0, 0.07, 0.75, 0.03), wl, 0, 1.14, 0, [0.3, 0, 0]); put(T, box(0.6, 0.02, 0.52), paper, 0, 1.2, 0.01, [0.3, 0, 0]); for (let i = 0; i < 3; i++) put(T, box(0.36, 0.022, 0.03), pl(0x9aa3c0), -0.06, 1.25 + (i - 1) * -0.036, -0.12 + i * 0.12, [0.3, 0, 0]); put(T, To(0.09, 0.022, 14, 4), RED, 0.16, 1.17, 0.17, [PI / 2 + 0.3, 0, 0]); }
    fig(D, -2.2, 1.0, { ...OWNER, s: 1.3, ry: 0.55, glasses: 1, L: [-1.15, 0.28], R: [-1.15, -0.28], clap: 1, bob: 2.4 }); fig(D, 2.4, 1.3, { ...SENIOR, s: 1.3, ry: -0.6, L: [-1.15, 0.28], R: [-1.15, -0.28], clap: 1, bob: 2.0 });
    fig(D, 1.5, 3.4, { ...KIDS[1], s: 0.98, ry: PI - 0.3, L: [0, -2.4], R: [0, 2.4], cheer: 1, bob: 3.4 }); fig(D, -2.0, 3.4, { ...KIDS[2], s: 0.95, ry: PI + 0.35, L: [0, -2.4], R: [0, 2.4], cheer: 1, bob: 3.0 });
    // おくりものの箱
    [[3.5, 2.5, 0.8, 0xd8341f, 0.3], [4.1, 1.8, 0.55, 0x2f6fb8, -0.2], [2.7, 3.2, 0.42, 0x6ad36a, 0.7]].forEach(([x, z, s, c, r]) => { put(D, rb(s, s * 0.8, s, 0.05), pl(c, 0.6), x, s * 0.4, z, [0, r, 0]); put(D, box(s * 0.16, s * 0.82, s * 1.02), GOLDP, x, s * 0.4, z, [0, r, 0]); put(D, box(s * 1.02, s * 0.82, s * 0.16), GOLDP, x, s * 0.4, z, [0, r, 0]); for (const d of [-1, 1]) put(D, To(s * 0.14, s * 0.04, 10, 4), GOLDP, x + d * s * 0.13, s * 0.88, z, [0, r, d * 0.5]); });
    grow(D, 4.5, 0.3, 3); [[-1.7, 5.9, -0.6], [1.6, 6.3, -0.9], [0.4, 7.0, -0.4], [-0.6, 7.8, -0.8]].forEach(([x, y, z]) => put(D, starG(0.22, 0.05), Gl(0xfff3b0), x, y, z));
    { const s = G(D, 0, 9.4, pz); put(s, starG(1.0, 0.3), GOLDE); anim(s, { spinY: 0.9, bob: 0.6 }); glow(D, 0, 9.4, pz, 9, 0xffe27a, 0.5); }
    banner(D, 3, 0, 6.5, -2.7, 0); for (const s of [-1, 1]) rod(D, STEEL, [s * 1.5 * (mob ? 1.2 : 1), 5.6, -2.7], [s * 1.5 * (mob ? 1.2 : 1), 6.2, -2.7], 0.05); fin();
    // 紙ふぶき（まとめて1つ。毎フレームふらせる）
    { const n = mob ? 48 : 80, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.17, 0.1), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), n), d = new THREE.Object3D(), cc = new THREE.Color(), cs = [0xff6b6b, 0x39d0ff, 0xffd24a, 0x6ad36a, 0xff9ab8, 0xffffff], sd = Array.from({ length: n }, () => [(rnd() - 0.5) * 7.4, rnd() * 6.6, -2.4 + rnd() * 5, rnd() * 6, 0.35 + rnd() * 0.4]);
      for (let i = 0; i < n; i++) im.setColorAt(i, cc.set(cs[i % 6])); im.frustumCulled = false; cur4.D.add(im);
      const mv = (t) => { for (let i = 0; i < n; i++) { const [x, y, z, ph, sp] = sd[i], q = (y + t * sp) % 6.6; d.position.set(x + Math.sin(t * 1.3 + ph) * 0.3, 7.0 - q, z); d.rotation.set(t * 2.2 + ph, t * 1.7 + ph * 2, ph); d.updateMatrix(); im.setMatrixAt(i, d.matrix); } im.instanceMatrix.needsUpdate = true; }; mv(0); kit.onFrame(g, mv); } }

  // ---- 舞台をつなぐ、宙にうかぶ光の踏み石（1 → 2 → 3 → 4 とのぼる）と、その上を流れる光の粒 ----
  { const slabs = [], all = [], top = (p, a, f = 0.98) => [p.x + Math.sin(a) * p.r * p.sc * f, p.H + 0.12 * p.sc, p.z + Math.cos(a) * p.r * p.sc * f];
    for (let k = 0; k < 3; k++) { const a = PL[k], b = PL[k + 1], A = top(a, -a.side * 2.2), B = top(b, -b.side * 1.15, 1.06), mid = [a.rx + a.side * 4.6, a.H + (b.H - a.H) * 0.62, (A[2] * 0.4 + B[2] * 0.6)], cv3 = new THREE.CatmullRomCurve3([A, [(A[0] + mid[0]) / 2 + a.side * 0.6, a.H + (b.H - a.H) * 0.28, (A[2] + mid[2]) / 2], mid, B].map(V3), false, 'catmullrom', 0.5), n = Math.max(8, Math.round(cv3.getLength() / (0.95 * (a.sc + b.sc) / 2)));
      for (let i = 1; i < n; i++) { const t = i / n, q = cv3.getPointAt(t), tg = cv3.getTangentAt(t); slabs.push([q.x, q.y - 0.1, q.z, 0, Math.atan2(tg.x, tg.z), 0, (a.sc + (b.sc - a.sc) * t) * 1.05]); if (i % 3 === 1) glow(g, q.x, q.y - 0.35, q.z, 2.2, b.c, 0.4); all.push(q); }
      put(g, new THREE.TubeGeometry(cv3, 40, 0.07, 5, false), Ad(b.c, 0.3), 0, -0.34, 0); if (!k) all.unshift(V3(A)); all.push(V3(B)); }
    const sm = scatter(g, rb(1.5, 0.16, 0.62, 0.07), M(0xfff4dc, { roughness: 0.4, emissive: 0xffc070, emissiveIntensity: 0.5 }), slabs); sm.receiveShadow = true; scatter(g, box(1.3, 0.03, 0.5), Gl(0xfff3c0), slabs.map(([x, y, z, a, b, c, s]) => [x, y - 0.09 * s, z, a, b, c, s]));
    const cv3 = new THREE.CatmullRomCurve3(all.map((q) => q.clone().setY(q.y + 0.9)), false, 'catmullrom', 0.5), n = 8, pos = new Float32Array(n * 3), pg = new THREE.BufferGeometry(), v = new THREE.Vector3(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const dot = cv(64, 64, (x) => { const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); });
    const pt = new THREE.Points(pg, new THREE.PointsMaterial({ map: dot, color: 0xfff3c0, size: 2.2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true })); pt.frustumCulled = false; g.add(pt);
    const mv = (t) => { for (let i = 0; i < n; i++) { cv3.getPointAt((t * 0.035 + i / n) % 1, v); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z; } pg.attributes.position.needsUpdate = true; }; mv(0); kit.onFrame(g, mv);
    // 1つ目の舞台へ上がる石段（地面から）
    { const p = PL[0], a = -p.side * 1.25 + p.ry; for (let i = 0; i < 2; i++) put(g, rb(2.6, 0.2, 0.9 - i * 0.2, 0.05), GRAN(2, 1, 0xd8d2c8), p.x + Math.sin(a) * (p.r * 1.12 + 0.5 - i * 0.45) * p.sc, 0.1 + i * 0.2, p.z + Math.cos(a) * (p.r * 1.12 + 0.5 - i * 0.45) * p.sc, [0, a, 0]).scale.setScalar(p.sc); } }

  // ---- 仕事の記録: できた事が丸じるしの箱になり、鎖でつながって空へ積み上がる（3つ目の舞台の上から） ----
  { const p = PL[2], cols = [0x39d0ff, 0xff9a4a, 0x6ad36a, 0x6ad36a, 0xffc840, 0xffc840], fm = {}, link = M(0xe6ecff, { roughness: 0.25, metalness: 0.85, emissive: 0x4a5a8a, emissiveIntensity: 0.5 }), k = p.sc * (mob ? 1 : 0.9), pts = cols.map((c, i) => [p.x + p.side * (1.5 + (i % 2) * 2.6) * k, p.H + (8.6 + i * 3.5) * k, p.z - (2.5 + i * 1.3) * k]), lk = [];
    for (const c of new Set(cols)) { const t = cv(128, 128, (x) => { x.fillStyle = '#0c1640'; x.fillRect(0, 0, 128, 128); x.strokeStyle = hex(c); x.lineWidth = 8; x.strokeRect(10, 10, 108, 108); x.lineWidth = 14; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(38, 66); x.lineTo(56, 86); x.lineTo(92, 42); x.stroke(); }); fm[c] = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.85, roughness: 0.35, metalness: 0.3 }); }
    pts.forEach(([x, y, z], i) => { const b = G(g, x, y, z, 0.5 + i * 0.7); b.rotation.x = 0.2; b.scale.setScalar(k); put(b, rb(2.2, 2.2, 2.2, 0.2), fm[cols[i]]); b.add(new THREE.LineSegments(new THREE.EdgesGeometry(box(2.5, 2.5, 2.5)), new THREE.LineBasicMaterial({ color: cols[i] }))); anim(b, { bob: 0.5 }); glow(g, x, y, z, 7 * k, cols[i], 0.3);
      if (i) { const a = V3(pts[i - 1]), d = V3([x, y, z]).sub(a), len = d.length(), n = Math.max(2, Math.round((len - 2.6 * k) / (0.7 * k))), q0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.clone().normalize()), e = new THREE.Euler(); for (let j = 0; j < n; j++) { const t = (1.3 * k + (len - 2.6 * k) * (j + 0.5) / n) / len, q = q0.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), j % 2 ? PI / 2 : 0)); e.setFromQuaternion(q); lk.push([a.x + d.x * t, a.y + d.y * t, a.z + d.z * t, e.x, e.y, e.z, k]); } } });
    scatter(g, new THREE.TorusGeometry(0.42, 0.1, 6, 12), link, lk); const top = pts[pts.length - 1]; { const s = G(g, top[0], top[1] + 3 * k, top[2]); s.scale.setScalar(k); put(s, starG(1.1, 0.32), GOLDE); anim(s, { spinY: 1, bob: 0.6 }); glow(g, top[0], top[1] + 3 * k, top[2], 10 * k, 0xffe27a, 0.5); } }
  // ---- 手前の道ばた: 4色の矢じるしの道しるべと、だんだん育つ芽の列 ----
  { const sd = mob ? -1 : 1, z = CZ - (mob ? 15.5 : 14.5), o = G(g, PL[0].rx + sd * (mob ? 4.9 : 7), 0, z, -sd * 0.25);   // スマホは左、パソコンは右（1つ目の舞台をかくさない） put(o, C(0.07, 0.09, 2.7, 8), wd, 0, 1.35, 0); put(o, S(0.12, 8, 6), GOLDP, 0, 2.76, 0); put(o, C(0.3, 0.36, 0.2, 10), GRAN(1, 1, 0xb8bcc4), 0, 0.1, 0);
    PL.forEach((p, i) => put(o, ext([[-0.55, -0.16], [0.42, -0.16], [0.64, 0], [0.42, 0.16], [-0.55, 0.16]], 0.07), em(p.c, 0.5), -sd * 0.12, 2.45 - i * 0.4, 0.09, [0, sd > 0 ? PI : 0, 0.42 - i * 0.1]));
    for (let i = 0; i < 4; i++) { const t = G(o, sd * (0.8 + (i % 2) * 0.4), 0, -0.5 - i * 0.8); t.scale.setScalar(0.7 + i * 0.22); put(t, potG, POT); put(t, C(0.03, 0.04, 0.3 + i * 0.22, 6), pl(0x6ab04a, 0.8), 0, 0.5 + i * 0.11, 0); for (const d of [-1, 1]) put(t, S(0.16 + i * 0.03, 8, 6), leaf, d * 0.14, 0.68 + i * 0.22, 0).scale.set(1, 0.45, 0.6); }
    bake(o, VM, new Set(live.map((l) => l.o))); }

  // 植えこみ・空のきらめき
  scatter(g, S(0.7, 7, 5), leaf, bush); [0xff7aa8, 0xffd24a, 0xffffff].forEach((c, j) => scatter(g, S(0.13, 6, 5), pl(c, 0.6), PL.flatMap((p, k) => Array.from({ length: 9 }, (_, i) => { const a = (i * 3 + j) * 0.7 + k, q = p.r * p.sc * (1.3 + ((i + j) % 3) * 0.12); return [p.x + Math.sin(a) * q, 0.16, p.z + Math.cos(a) * q, 0, 0, 0, p.sc]; }))));
  for (let i = 0; i < 12; i++) glow(g, (rnd() - 0.5) * 40, 8 + rnd() * 20, -2 - rnd() * 30, 1, [0xfff3b0, 0x7fe3ff, 0xff9ab8][i % 3], 0.8);
  // 人のはずみ・画面の点めつ
  kit.onFrame(g, (t) => { for (const f of acts) f(t); blinks.forEach((m, i) => { m.visible = Math.floor(t * 1.6 + i * 0.37) % 2 === 0; }); });
}
