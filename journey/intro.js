// 幕開け: 5人が歩きながら、デジタル表現の歴史をたどる
// 単色の荒いドット → 8bit → 16bit → 32bit（初期の3D）→ 光の線が通ると、本物の3Dのページがあらわれる
// 画面に出すひとことは、時代が進むごとに 1 つずつ。つなげると会社の説明になる: 若者が育つ場所 → AIを使いこなして → 企業の課題を → 解決する会社
// 絵は立体のモデルから書き出した歩くコマ（img/walk.webp・横8コマ×5人）を、時代ごとの解像度と色数に落として使う
const FW = 192, FH = 256, NF = 8, WHO = 5;
const ERA_AT = [0, 2.0, 3.5, 5.0, 6.5], WIPE = 0.6, OUT = 1.9;   // 時代が切りかわる時刻（秒）・線が通る時間・歩き去る時間
const clamp = (v) => Math.min(1, Math.max(0, v));
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const GB = ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'].map(hex);
const FC = ['#000000', '#fcfcfc', '#bcbcbc', '#7c7c7c', '#fcd8a8', '#f0a878', '#f8d878', '#d8a038', '#ac7c00', '#503000', '#6888fc', '#0058f8', '#0000a8', '#58d854', '#00a800', '#005800', '#f83800', '#a81000', '#3c3c5c', '#e4c090', '#8c9cbc'].map(hex);
const near = (pal, r, g, b) => { let k = 0, bd = 1e9; for (let i = 0; i < pal.length; i++) { const p = pal[i], d = (p[0] - r) * (p[0] - r) * 0.9 + (p[1] - g) * (p[1] - g) * 1.2 + (p[2] - b) * (p[2] - b) * 0.8; if (d < bd) { bd = d; k = i; } } return pal[k]; };

// 時代ごとの決まり: px = 1ドットの大きさ（画面のピクセル）、q = 色の落とし方、line = ふちどりの色
// ひとことはドット文字の書体で出す（丸い書体だと軽く見える）。先に読み込んでおく
try { document.fonts.load("32px 'DotGothic16'", '若者が育つ場所AIを使いこなして企業の課題を解決する会社'); } catch (e) {}
const ERAS = [
  { id: 'mono', px: 8, label: '若者が育つ場所', fr: [2, 6], line: GB[0], q: (r, g, b) => { const l = r * 0.4 + g * 0.45 + b * 0.15; return GB[l > 168 ? 3 : l > 96 ? 2 : l > 44 ? 1 : 0]; } },
  { id: '8bit', px: 6, label: 'AIを使いこなして', fr: [0, 2, 4, 6], cols: 4, line: [0, 0, 0], q: (r, g, b) => { const m = (r + g + b) / 3, f = (v) => Math.max(0, Math.min(255, (m + (v - m) * 1.7) * 1.12 + 6)); return near(FC, f(r), f(g), f(b)); } },
  { id: '16bit', px: 3, label: '企業の課題を', fr: [0, 1, 2, 3, 4, 5, 6, 7], cols: 15, line: [34, 22, 40], q: (r, g, b) => [r & 0xf0 | 8, g & 0xf0 | 8, b & 0xf0 | 8] },
  { id: '32bit', px: 2, lp: 1, label: '解決する会社', fr: [0, 1, 2, 3, 4, 5, 6, 7], line: null, q: (r, g, b, x, y) => { const d = (BAYER[(x & 3) + (y & 3) * 4] - 7.5) * 1.1; const f = (v) => Math.max(0, Math.min(255, Math.round((v + d) / 8) * 8)); return [f(r), f(g), f(b)]; } },
];

// 歩くコマを、その時代の解像度と色に作り直す
function makeSprites(sheet, era, sh) {
  const sw = Math.round(sh * FW / FH), c = document.createElement('canvas'); c.width = sw * NF; c.height = sh * WHO;
  const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(sheet, 0, 0, c.width, c.height);
  const im = x.getImageData(0, 0, c.width, c.height), d = im.data, W = c.width, H = c.height, on = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) on[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx, k = i * 4;
    if (on[i]) { const p = era.q(d[k], d[k + 1], d[k + 2], xx, y); d[k] = p[0]; d[k + 1] = p[1]; d[k + 2] = p[2]; d[k + 3] = 255; }
    else if (era.line && ((xx % sw > 0 && on[i - 1]) || (xx % sw < sw - 1 && on[i + 1]) || (y % sh > 0 && on[i - W]) || (y % sh < sh - 1 && on[i + W]))) { d[k] = era.line[0]; d[k + 1] = era.line[1]; d[k + 2] = era.line[2]; d[k + 3] = 255; }
    else d[k + 3] = 0; }
  // 当時のハードは 1 キャラに使える色が少ない（8bit は 3 色、16bit は 15 色）。キャラごとに、よく使う色だけ残して寄せる
  if (era.cols) for (let who = 0; who < WHO; who++) { const y0 = who * sh, y1 = y0 + sh, cnt = new Map();
    for (let y = y0; y < y1; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (!on[i]) continue; const k = i * 4, key = (d[k] << 16) | (d[k + 1] << 8) | d[k + 2]; cnt.set(key, (cnt.get(key) || 0) + 1); }
    const pal = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, era.cols).map(([key]) => [key >> 16, (key >> 8) & 255, key & 255]); if (!pal.length) continue;
    for (let y = y0; y < y1; y++) for (let xx = 0; xx < W; xx++) { const i = y * W + xx; if (!on[i]) continue; const k = i * 4, q = near(pal, d[k], d[k + 1], d[k + 2]); d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; } }
  x.putImageData(im, 0, 0); return { c, sw, sh };
}

// ---- 時代ごとの背景（w×h はその時代のドット数、gy = 地面の高さ、sc = 進んだ距離）----
const fill = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), Math.round(w), Math.round(h)); };
const hillsOf = (x, w, gy, sc, amp, len, col, step = 1) => { x.fillStyle = col; for (let i = 0; i < w; i += step) { const u = i + sc, hgt = Math.round((Math.sin(u / len) * 0.5 + Math.sin(u / (len * 0.37) + 1.7) * 0.3 + 0.8) * amp); x.fillRect(i, gy - hgt, step, hgt); } };
const BG = {
  mono(x, w, h, gy, sc) {
    fill(x, '#9bbc0f', 0, 0, w, h); hillsOf(x, w, gy, sc * 0.3, h * 0.07, 9, '#8bac0f');
    for (let i = 0; i < 4; i++) { const cx = ((i * 37 - sc * 0.15) % (w + 24) + w + 24) % (w + 24) - 12, cy = Math.round(h * (0.08 + (i % 3) * 0.035)); fill(x, '#8bac0f', cx, cy, 10, 3); fill(x, '#8bac0f', cx + 2, cy - 2, 6, 2); }
    fill(x, '#306230', 0, gy, w, h - gy); fill(x, '#0f380f', 0, gy, w, 1);
    for (let r = 0; gy + 2 + r * 6 < h; r++) { fill(x, '#0f380f', 0, gy + 7 + r * 6, w, 1); for (let i = -8; i < w + 8; i += 8) fill(x, '#0f380f', i - (Math.floor(sc) % 8) + (r % 2) * 4, gy + 2 + r * 6, 1, 5); }
  },
  '8bit'(x, w, h, gy, sc) {
    fill(x, '#5c94fc', 0, 0, w, h);
    for (let i = 0; i < 4; i++) { const cx = ((i * 53 - sc * 0.2) % (w + 40) + w + 40) % (w + 40) - 20, cy = Math.round(h * (0.07 + (i % 3) * 0.04)); fill(x, '#fcfcfc', cx, cy, 16, 5); fill(x, '#fcfcfc', cx + 3, cy - 3, 9, 3); fill(x, '#a4e4fc', cx + 2, cy + 4, 12, 1); }
    hillsOf(x, w, gy, sc * 0.4, h * 0.075, 14, '#00a800', 2); hillsOf(x, w, gy, sc * 0.4 + 5, h * 0.03, 6, '#58d854', 2);
    // 足もとは、どの時代も同じ「石だたみの道」（3Dのページの道と同じもの）。描き方だけが時代で変わる
    fill(x, '#e4c090', 0, gy, w, h - gy); const o = Math.floor(sc) % 12;
    for (let r = 0; gy + r * 12 < h; r++) { fill(x, '#fcd8a8', 0, gy + r * 12, w, 1); fill(x, '#503000', 0, gy + r * 12 + 11, w, 1); for (let i = -12; i < w + 12; i += 12) fill(x, '#503000', i - o + (r % 2) * 6, gy + r * 12, 1, 12); }
  },
  '16bit'(x, w, h, gy, sc) {
    const top = [44, 60, 150], bot = [248, 176, 144], n = 14; for (let i = 0; i < n; i++) { const k = i / (n - 1); fill(x, `rgb(${top.map((v, j) => Math.round(v + (bot[j] - v) * k)).join()})`, 0, Math.floor(gy * i / n), w, Math.ceil(gy / n) + 1); }
    fill(x, '#fff0c8', w * 0.7, gy * 0.3, 10, 10); fill(x, '#fff0c8', w * 0.7 - 1, gy * 0.3 + 2, 12, 6); fill(x, '#fff0c8', w * 0.7 + 2, gy * 0.3 - 1, 6, 12);
    hillsOf(x, w, gy, sc * 0.15, h * 0.13, 30, '#6a5aa0'); hillsOf(x, w, gy, sc * 0.15 + 3, h * 0.105, 30, '#8a78b8'); hillsOf(x, w, gy, sc * 0.4, h * 0.06, 17, '#2f7a52'); hillsOf(x, w, gy, sc * 0.4 + 2, h * 0.045, 17, '#48a060');
    fill(x, '#dcc49a', 0, gy, w, h - gy); fill(x, '#f4e6c2', 0, gy, w, 1); const o = Math.floor(sc) % 20;
    for (let r = 0; gy + r * 10 < h; r++) { const y = gy + r * 10; fill(x, '#f0dcb4', 0, y + 1, w, 1); fill(x, '#c8ae82', 0, y + 7, w, 2); fill(x, '#8a7250', 0, y + 9, w, 1);
      for (let i = -20; i < w + 20; i += 20) { const tx = i - o + (r % 2) * 10; fill(x, '#8a7250', tx, y, 1, 10); fill(x, '#f0dcb4', tx + 1, y + 1, 1, 7); fill(x, '#cbb48a', tx + 6 + ((i / 20 + r) & 1) * 5, y + 4, 2, 1); } }
  },
  '32bit'(x, w, h, gy, sc, im) {
    // 初期の3D: 霧の空・面の少ない山・奥へのびる格子の床（色の段をあみ点でごまかす）
    const d = im.data, hz = Math.round(gy - h * 0.05);
    for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const k = (y * w + i) * 4, t = (BAYER[(i & 3) + (y & 3) * 4] - 7.5) / 16; let r, g, b;
      if (y < hz) { const q = Math.round((y / hz + t * 0.12) * 12) / 12; r = 14 + q * 70; g = 16 + q * 46; b = 60 + q * 96; }
      else { const z = 26 / (y - hz + 1.2), v = z * 1.4, row = Math.floor(v), u = (i - w / 2) * z * 0.055 + sc * 0.045 + (row & 1) * 0.5, fu = u - Math.floor(u), fv = v - row, f = clamp(z / 14 + t * 0.1);   // 奥へのびる石だたみ（1段ごとに半分ずらして並べる）
        const line = fu < 0.05 || fv < 0.09, tone = ((Math.floor(u) * 7 + row * 3) & 3) * 6, a = line ? [128, 108, 80] : [214 - tone, 194 - tone, 158 - tone]; r = a[0] + (84 - a[0]) * f; g = a[1] + (62 - a[1]) * f; b = a[2] + (156 - a[2]) * f; }
      d[k] = Math.round(r / 8) * 8; d[k + 1] = Math.round(g / 8) * 8; d[k + 2] = Math.round(b / 8) * 8; d[k + 3] = 255; }
    x.putImageData(im, 0, 0);
    const tri = (a, b, c, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.fill(); };
    for (let i = 0; i < 5; i++) { const bx = ((i * 71 - sc * 0.12) % (w + 80) + w + 80) % (w + 80) - 40, ph = h * (0.09 + (i % 3) * 0.035), bw = 26 + (i % 2) * 14; tri([bx - bw, hz], [bx, hz - ph], [bx + 4, hz], '#3c3478'); tri([bx + 4, hz], [bx, hz - ph], [bx + bw, hz], '#28245c'); }
  },
};

export function playIntro({ onReveal, onDone, stage, hold } = {}) {
  const landed = {};   // 3D の舞台へ着地した人
  const cv = document.createElement('canvas'); cv.className = 'evo'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const g = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, U = 1, built = null, done = false, revealed = false, raf = 0, t0 = 0;
  const sheet = new Image(); sheet.src = new URL('./img/walk.webp', import.meta.url).href;
  const sheetLP = new Image(); sheetLP.src = new URL('./img/walk_lp.webp', import.meta.url).href;   // 初期の3Dの時代は、面の少ないカクカクの立体の絵
  const ready = () => sheet.complete && sheet.naturalWidth && sheetLP.complete && sheetLP.naturalWidth;
  const finish = () => { if (done) return; done = true; cancelAnimationFrame(raf); if (!revealed) { revealed = true; onReveal && onReveal(); } if (stage) for (let i = 0; i < WHO; i++) stage.showHero(i); cv.remove(); removeEventListener('resize', size); onDone && onDone(); };
  // 画面の大きさから、時代ごとの画面（小さな canvas）とキャラの絵を作る
  function build() {
    U = Math.max(1, Math.round(Math.min(W / 412, H / 820))); const hc = Math.min(H * (W > H ? 0.27 : 0.19), W * 0.36);
    built = ERAS.map((e) => { const px = e.px * U, w = Math.ceil(W / px), h = Math.ceil(H / px), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: e.id === '32bit' }); x.imageSmoothingEnabled = false;
      return { e, px, w, h, c, x, gy: Math.round(h * 0.6), sp: makeSprites(e.lp ? sheetLP : sheet, e, Math.max(14, Math.round(hc / px))), im: e.id === '32bit' ? x.createImageData(w, h) : null }; });
    built.hc = hc;
  }
  function size() { vig = null; dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); if (ready()) build(); }
  // 5人の位置（画面のピクセル）: はじめに左から歩いて入り、最後は右へ歩き去る
  const ORDER = [4, 2, 0, 1, 3];   // 左から 志位言語郎・トシヤ・アイ・スグル・ちび高崎
  function spots(t, out) { const gap = Math.min(W * 0.19, built.hc * 0.7), inn = 1 - Math.pow(1 - clamp(t / 1.1), 3), off = -(1 - inn) * W * 0.95 + out * out * W * 1.25; return ORDER.map((who, i) => ({ who, x: W / 2 + (i - 2) * gap + off, ph: t * 9 + i * 3 })); }
  function drawEra(b, t, sp) {
    const { x, w, h, gy, e } = b, sc = t * 90 * dpr / b.px;
    BG[e.id](x, w, h, gy, sc, b.im);
    // 題字と、時代のしるし
    const fs = Math.max(9, Math.round(h * 0.062)), tc = e.id === 'mono' ? '#0f380f' : '#ffffff', sh = e.id === 'mono' ? null : e.id === '8bit' ? '#000000' : '#1a1a4a';
    x.font = `bold ${fs}px ui-monospace, Menlo, Consolas, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (!b.tl) {   // 題字は 1 回だけ作る。半透明のふちを 0 か 1 にそろえて、くっきりしたドット文字にする
      b.tl = document.createElement('canvas'); b.tl.width = w; b.tl.height = h; const tx = b.tl.getContext('2d'), tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h; const mx = tmp.getContext('2d', { willReadFrequently: true });
      const stamp = (str, cx, cy, col) => { mx.clearRect(0, 0, w, h); mx.font = `bold ${fs}px ui-monospace, Menlo, Consolas, monospace`; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillStyle = col; mx.fillText(str, cx, cy); const im = mx.getImageData(0, 0, w, h), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 96 ? 255 : 0; mx.putImageData(im, 0, 0); tx.drawImage(tmp, 0, 0); };
      ['Hello,', 'if(塾)'].forEach((str, i) => { const yy = Math.round(h * 0.2 + i * fs * 1.25); if (sh) stamp(str, Math.round(w / 2) + 1, yy + 1, sh); stamp(str, Math.round(w / 2), yy, i && e.id !== 'mono' ? '#ffb24a' : tc); }); }
    x.drawImage(b.tl, 0, 0);
    const ls = Math.max(7, Math.round(h * 0.036)); const ly = Math.round(h * 0.86), k = ERAS.indexOf(e);
    for (let i = 0; i < 5; i++) { const s = Math.max(2, Math.round(ls * 0.5)), bx = Math.round(w / 2 + (i - 2) * s * 2 - s / 2), by = Math.round(ly + ls); x.fillStyle = i <= k ? tc : (e.id === 'mono' ? '#8bac0f' : 'rgba(255,255,255,.35)'); x.fillRect(bx, by, s, s); }
    // キャラ（足もとは地面の線に合わせる）
    for (const p of sp) { const fr = e.fr[Math.floor(p.ph * e.fr.length / 8) % e.fr.length], jit = e.id === '32bit' ? ((Math.floor(t * 11) * 7 + p.who * 3) % 5 === 0 ? 1 : 0) : 0, dx = Math.round(p.x / b.px - b.sp.sw / 2) + jit, dy = gy - Math.round(b.sp.sh * 0.955) + (e.id === 'mono' || e.id === '8bit' ? (fr % 4 === 2 ? -1 : 0) : 0); if (e.id !== 'mono') { x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(dx + Math.round(b.sp.sw * 0.3), gy, Math.round(b.sp.sw * 0.4), Math.max(1, Math.round(b.sp.sh * 0.03))); } x.drawImage(b.sp.c, fr * b.sp.sw, p.who * b.sp.sh, b.sp.sw, b.sp.sh, dx, dy, b.sp.sw, b.sp.sh); }
  }
  let vig = null;
  function blit(b, x0, x1) { if (x1 <= x0) return; g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0, H); g.clip(); g.imageSmoothingEnabled = false;
    let src = b.c;
    if (b.e.id === 'mono') {   // 昔の液晶は反応が遅く、動くものが尾を引く。前のコマを半分残して重ねる
      if (!b.gh) { b.gh = document.createElement('canvas'); b.gh.width = b.w; b.gh.height = b.h; b.gx = b.gh.getContext('2d'); b.gx.drawImage(b.c, 0, 0); }
      b.gx.globalAlpha = 0.42; b.gx.drawImage(b.c, 0, 0); src = b.gh; }
    g.drawImage(src, 0, 0, b.w, b.h, 0, 0, b.w * b.px, b.h * b.px);
    if (b.e.id === '8bit' || b.e.id === '16bit') { if (!vig) { vig = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.hypot(W, H) * 0.56); vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.5)'); } g.fillStyle = vig; g.fillRect(0, 0, W, H); }
    if (b.e.id === 'mono') { g.fillStyle = 'rgba(15,56,15,.16)'; for (let i = 0; i < W; i += b.px) g.fillRect(i, 0, Math.max(1, b.px * 0.14), H); for (let i = 0; i < H; i += b.px) g.fillRect(0, i, W, Math.max(1, b.px * 0.14)); }
    else if (b.e.id !== '32bit') { g.fillStyle = 'rgba(0,0,0,.13)'; for (let i = 0; i < H; i += b.px) g.fillRect(0, i + b.px * 0.62, W, b.px * 0.38); }
    const fz = Math.round(Math.min(W * 0.1, H * 0.06)), mono = b.e.id === 'mono'; g.font = `${fz}px 'DotGothic16',ui-monospace,Menlo,monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; const ty = Math.round(H * 0.86 - fz * 0.25);
    g.lineJoin = 'round'; g.lineWidth = Math.max(4, fz * 0.3); g.strokeStyle = mono ? '#0f380f' : b.e.id === '8bit' ? '#000000' : '#15154a'; g.strokeText(b.e.label, W / 2, ty);
    g.fillStyle = mono ? '#c4dc3c' : '#ffffff'; g.fillText(b.e.label, W / 2, ty);
    g.restore(); }
  function frame(now) {
    if (done) return; raf = requestAnimationFrame(frame); if (!built) return; if (!t0) t0 = now;
    // 画像の読み込みがまだなら、最後の時代のまま歩かせて待つ（時計を少し戻すだけなので、歩きは止まらない）
    if (hold && hold() && (now - t0) / 1000 > ERA_AT[4] - 0.25) t0 += 1100;
    const t = typeof window.__introT === 'number' ? window.__introT : (now - t0) / 1000;   // __introT は確認用（時刻を止めて撮る）
    const END = ERA_AT[4] + WIPE + OUT; if (t >= END) return finish();
    let k = 0; for (let i = 1; i < 5; i++) if (t >= ERA_AT[i]) k = i;
    const w = k > 0 ? clamp((t - ERA_AT[k]) / WIPE) : 1, lx = Math.round(W * (1 - (w * w * (3 - 2 * w))));   // 光の線（右から左へ）。線より右が新しい時代
    const out = clamp((t - ERA_AT[4] - WIPE * 0.7) / OUT), sp = spots(t, stage ? 0 : out);
    g.clearRect(0, 0, W, H);
    const cur = k < 4 ? built[k] : null, old = k > 0 && w < 1 ? built[k - 1] : null;
    if (old) { drawEra(old, t, sp); blit(old, 0, lx); }
    if (cur) { drawEra(cur, t, sp); blit(cur, old ? lx : 0, W); }
    else {   // 最後: 線の右は本物の3Dのページ（下にあるページが透けて見える）。5人はなめらかな絵になって歩き去る
      if (!revealed) { revealed = true; onReveal && onReveal(); }
      g.save(); g.beginPath(); g.rect(lx, 0, W - lx, H); g.clip(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      const hh = built.hc, ww = hh * FW / FH, gy = built[3].gy * built[3].px; g.globalAlpha = 1 - clamp((out - 0.75) / 0.25);
      if (stage) { g.globalAlpha = 1;
        // 3D になったら、その場から 1 人ずつ跳んで、奥の舞台に立つ自分の場所へ着地する（着地した瞬間に 3D の本人が現れる）
        sp.forEach((p, i) => { if (landed[p.who]) return; const u = clamp((out - 0.22 - i * 0.07) / 0.5), e = u * u * (3 - 2 * u), to = u > 0 ? stage.screenOf(p.who) : null;
          if (u >= 1 || (u > 0 && !to && out > 0.9)) { landed[p.who] = 1; stage.showHero(p.who); return; }
          const tx = to ? to.x * dpr : p.x, ty = to ? to.y * dpr : gy, th = to ? Math.max(8, to.h * dpr * 1.1) : hh, x = p.x + (tx - p.x) * e, yb = gy + (ty - gy) * e - Math.sin(e * Math.PI) * hh * 0.7, h2 = hh + (th - hh) * e, w2 = h2 * FW / FH;
          if (u <= 0) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(p.x, gy, ww * 0.22, ww * 0.06, 0, 0, 7); g.fill(); }
          g.drawImage(sheet, (u > 0 ? 2 : Math.floor(p.ph) % NF) * FW, p.who * FH, FW, FH, x - w2 / 2, yb - h2 * 0.955, w2, h2); }); }
      else for (const p of sp) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(p.x, gy, ww * 0.22, ww * 0.06, 0, 0, 7); g.fill(); g.drawImage(sheet, (Math.floor(p.ph) % NF) * FW, p.who * FH, FW, FH, p.x - ww / 2, gy - hh * 0.955, ww, hh); }
      g.restore(); cv.style.pointerEvents = 'none';
    }
    if (old) { const band = built.hc * 0.42, flick = Math.floor(t * 20) % 2, b = flick ? old : cur;   // キャラの絵だけを、古い姿・新しい姿で入れかえる
      if (b) { g.imageSmoothingEnabled = false; for (const p of sp) if (Math.abs(p.x - lx) < band) { const e = b.e, fr = e.fr[Math.floor(p.ph * e.fr.length / 8) % e.fr.length], sx = Math.round(p.x / b.px - b.sp.sw / 2), sy = b.gy - Math.round(b.sp.sh * 0.955); g.drawImage(b.sp.c, fr * b.sp.sw, p.who * b.sp.sh, b.sp.sw, b.sp.sh, sx * b.px, sy * b.px, b.sp.sw * b.px, b.sp.sh * b.px); } } }
    if (k > 0 && w < 1) { const gr = g.createLinearGradient(lx - 60 * dpr, 0, lx + 60 * dpr, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(127,227,255,0)'); g.fillStyle = gr; g.fillRect(lx - 60 * dpr, 0, 120 * dpr, H); g.fillStyle = '#fff'; g.fillRect(lx - 2 * dpr, 0, 4 * dpr, H); }
    if (t < 0.35) { g.fillStyle = `rgba(155,188,15,${1 - t / 0.35})`; g.fillRect(0, 0, W, H); }
  }
  size(); addEventListener('resize', size);
  const go = () => { if (ready() && !built) build(); }; sheet.onload = go; sheetLP.onload = go; sheet.onerror = sheetLP.onerror = finish; go();
  // 画面を押すと、すぐ本物のページへ進む
  cv.addEventListener('pointerdown', () => { if (t0 && (performance.now() - t0) / 1000 < ERA_AT[4]) t0 = performance.now() - ERA_AT[4] * 1000; });
  raf = requestAnimationFrame(frame);
  return { finish };
}
