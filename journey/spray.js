// コンクリートの壁に、スプレーで描いていく部品（幕開けの画面と、トップの後ろの壁画で同じものを使う）
// 文字は 1 本線の書体（Hershey Simplex・自由に使える書体）の線を、書き順どおりにスプレーでなぞる
const GLYPH = {"0":[20,"9 1 6 2 4 5 3 10 3 13 4 18 6 21 9 22 11 22 14 21 16 18 17 13 17 10 16 5 14 2 11 1 9 1"],"1":[20,"6 5 8 4 11 1 11 22"],"2":[20,"4 6 4 5 5 3 6 2 8 1 12 1 14 2 15 3 16 5 16 7 15 9 13 12 3 22 17 22"],"3":[20,"5 1 16 1 10 9 13 9 15 10 16 11 17 14 17 16 16 19 14 21 11 22 8 22 5 21 4 20 3 18"],"4":[20,"13 1 3 15 18 15|13 1 13 22"],"5":[20,"15 1 5 1 4 10 5 9 8 8 11 8 14 9 16 11 17 14 17 16 16 19 14 21 11 22 8 22 5 21 4 20 3 18"],"6":[20,"16 4 15 2 12 1 10 1 7 2 5 5 4 10 4 15 5 19 7 21 10 22 11 22 14 21 16 19 17 16 17 15 16 12 14 10 11 9 10 9 7 10 5 12 4 15"],"7":[20,"17 1 7 22|3 1 17 1"],"8":[20,"8 1 5 2 4 4 4 6 5 8 7 9 11 10 14 11 16 13 17 15 17 18 16 20 15 21 12 22 8 22 5 21 4 20 3 18 3 15 4 13 6 11 9 10 13 9 15 8 16 6 16 4 15 2 12 1 8 1"],"9":[20,"16 8 15 11 13 13 10 14 9 14 6 13 4 11 3 8 3 7 4 4 6 2 9 1 10 1 13 2 15 4 16 8 16 13 15 18 13 21 10 22 8 22 5 21 4 19"],"!":[10,"5 1 5 15|5 20 4 21 5 22 6 21 5 20"],"\"":[16,"4 1 4 8|12 1 12 8"],"#":[22,"11 -3 4 29|17 -3 10 29|4 10 18 10|3 16 17 16"],"$":[20,"8 -3 8 26|12 -3 12 26|17 4 15 2 12 1 8 1 5 2 3 4 3 6 4 8 5 9 7 10 13 12 15 13 16 14 17 16 17 19 15 21 12 22 8 22 5 21 3 19"],"%":[24,"21 1 3 22|8 1 10 3 10 5 9 7 7 8 5 8 3 6 3 4 4 2 6 1 8 1 10 2 13 3 16 3 19 2 21 1|17 15 15 16 14 18 14 20 16 22 18 22 20 21 21 19 21 17 19 15 17 15"],"&":[26,"23 10 23 9 22 8 21 8 20 9 19 11 17 16 15 19 13 21 11 22 7 22 5 21 4 20 3 18 3 16 4 14 5 13 12 9 13 8 14 6 14 4 13 2 11 1 9 2 8 4 8 6 9 9 11 12 16 19 18 21 20 22 22 22 23 21 23 20"],"'":[10,"5 3 4 2 5 1 6 2 6 4 5 6 4 7"],"(":[14,"11 -3 9 -1 7 2 5 6 4 11 4 15 5 20 7 24 9 27 11 29"],")":[14,"3 -3 5 -1 7 2 9 6 10 11 10 15 9 20 7 24 5 27 3 29"],"*":[16,"8 7 8 19|3 10 13 16|13 10 3 16"],"+":[26,"13 4 13 22|4 13 22 13"],",":[8,"5 18 4 19 3 18 4 17 5 18 5 20 3 22"],"-":[26,"4 13 22 13"],".":[8,"4 17 3 18 4 19 5 18 4 17"],"/":[22,"20 -3 2 29"],":":[8,"4 10 3 11 4 12 5 11 4 10|4 17 3 18 4 19 5 18 4 17"],";":[8,"4 10 3 11 4 12 5 11 4 10|5 18 4 19 3 18 4 17 5 18 5 20 3 22"],"<":[24,"20 4 4 13 20 22"],"=":[26,"4 10 22 10|4 16 22 16"],">":[24,"4 4 20 13 4 22"],"?":[18,"3 6 3 5 4 3 5 2 7 1 11 1 13 2 14 3 15 5 15 7 14 9 13 10 9 12 9 15|9 20 8 21 9 22 10 21 9 20"],"@":[28,"18 9 17 7 15 6 12 6 10 7 9 8 8 11 8 14 9 16 11 17 14 17 16 16 17 14|12 6 10 8 9 11 9 14 10 16 11 17|18 6 17 14 17 16 19 17 21 17 23 15 24 12 24 10 23 7 22 5 20 3 18 2 15 1 12 1 9 2 7 3 5 5 4 7 3 10 3 13 4 16 5 18 7 20 9 21 12 22 15 22 18 21 20 20 21 19|19 6 18 14 18 16 19 17"],"A":[18,"9 1 1 22|9 1 17 22|4 15 14 15"],"B":[20,"4 1 4 22|4 1 13 1 16 2 17 3 18 5 18 7 17 9 16 10 13 11|4 11 13 11 16 12 17 13 18 15 18 18 17 20 16 21 13 22 4 22"],"C":[22,"18 6 17 4 15 2 13 1 9 1 7 2 5 4 4 6 3 9 3 14 4 17 5 19 7 21 9 22 13 22 15 21 17 19 18 17"],"D":[20,"4 1 4 22|4 1 11 1 14 2 16 4 17 6 18 9 18 14 17 17 16 19 14 21 11 22 4 22"],"E":[18,"4 1 4 22|4 1 17 1|4 11 12 11|4 22 17 22"],"F":[16,"4 1 4 22|4 1 17 1|4 11 12 11"],"G":[22,"18 6 17 4 15 2 13 1 9 1 7 2 5 4 4 6 3 9 3 14 4 17 5 19 7 21 9 22 13 22 15 21 17 19 18 17 18 14|13 14 18 14"],"H":[22,"4 1 4 22|18 1 18 22|4 11 18 11"],"I":[8,"4 1 4 22"],"J":[16,"12 1 12 17 11 20 10 21 8 22 6 22 4 21 3 20 2 17 2 15"],"K":[20,"4 1 4 22|18 1 4 15|9 10 18 22"],"L":[14,"4 1 4 22|4 22 16 22"],"M":[24,"4 1 4 22|4 1 12 22|20 1 12 22|20 1 20 22"],"N":[22,"4 1 4 22|4 1 18 22|18 1 18 22"],"O":[22,"9 1 7 2 5 4 4 6 3 9 3 14 4 17 5 19 7 21 9 22 13 22 15 21 17 19 18 17 19 14 19 9 18 6 17 4 15 2 13 1 9 1"],"P":[20,"4 1 4 22|4 1 13 1 16 2 17 3 18 5 18 8 17 10 16 11 13 12 4 12"],"Q":[22,"9 1 7 2 5 4 4 6 3 9 3 14 4 17 5 19 7 21 9 22 13 22 15 21 17 19 18 17 19 14 19 9 18 6 17 4 15 2 13 1 9 1|12 18 18 24"],"R":[20,"4 1 4 22|4 1 13 1 16 2 17 3 18 5 18 7 17 9 16 10 13 11 4 11|11 11 18 22"],"S":[20,"17 4 15 2 12 1 8 1 5 2 3 4 3 6 4 8 5 9 7 10 13 12 15 13 16 14 17 16 17 19 15 21 12 22 8 22 5 21 3 19"],"T":[16,"8 1 8 22|1 1 15 1"],"U":[22,"4 1 4 16 5 19 7 21 10 22 12 22 15 21 17 19 18 16 18 1"],"V":[18,"1 1 9 22|17 1 9 22"],"W":[24,"2 1 7 22|12 1 7 22|12 1 17 22|22 1 17 22"],"X":[20,"3 1 17 22|17 1 3 22"],"Y":[18,"1 1 9 11 9 22|17 1 9 11"],"Z":[20,"17 1 3 22|3 1 17 1|3 22 17 22"],"[":[14,"4 -3 4 29|5 -3 5 29|4 -3 11 -3|4 29 11 29"],"\\":[14,"0 1 14 25"],"]":[14,"9 -3 9 29|10 -3 10 29|3 -3 10 -3|3 29 10 29"],"^":[16,"8 -1 0 13|8 -1 16 13"],"_":[18,"0 29 18 29"],"`":[8,"5 6 3 8 3 10 4 11 5 10 4 9 3 10"],"a":[20,"15 8 15 22|15 11 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"b":[18,"4 1 4 22|4 11 6 9 8 8 11 8 13 9 15 11 16 14 16 16 15 19 13 21 11 22 8 22 6 21 4 19"],"c":[18,"15 11 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"d":[20,"15 1 15 22|15 11 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"e":[18,"3 14 15 14 15 12 14 10 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"f":[14,"10 1 8 1 6 2 5 5 5 22|2 8 9 8"],"g":[20,"15 8 15 24 14 27 13 28 11 29 8 29 6 28|15 11 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"h":[20,"4 1 4 22|4 12 7 9 9 8 12 8 14 9 15 12 15 22"],"i":[8,"3 1 4 2 5 1 4 0 3 1|4 8 4 22"],"j":[10,"5 1 6 2 7 1 6 0 5 1|6 8 6 25 5 28 3 29 1 29"],"k":[16,"4 1 4 22|14 8 4 18|8 14 15 22"],"l":[8,"4 1 4 22"],"m":[30,"4 8 4 22|4 12 7 9 9 8 12 8 14 9 15 12 15 22|15 12 18 9 20 8 23 8 25 9 26 12 26 22"],"n":[20,"4 8 4 22|4 12 7 9 9 8 12 8 14 9 15 12 15 22"],"o":[20,"8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19 16 16 16 14 15 11 13 9 11 8 8 8"],"p":[18,"4 8 4 29|4 11 6 9 8 8 11 8 13 9 15 11 16 14 16 16 15 19 13 21 11 22 8 22 6 21 4 19"],"q":[20,"15 8 15 29|15 11 13 9 11 8 8 8 6 9 4 11 3 14 3 16 4 19 6 21 8 22 11 22 13 21 15 19"],"r":[12,"4 8 4 22|4 14 5 11 7 9 9 8 12 8"],"s":[18,"14 11 13 9 10 8 7 8 4 9 3 11 4 13 6 14 11 15 13 16 14 18 14 19 13 21 10 22 7 22 4 21 3 19"],"t":[14,"5 1 5 18 6 21 8 22 10 22|2 8 9 8"],"u":[20,"4 8 4 18 5 21 7 22 10 22 12 21 15 18|15 8 15 22"],"v":[16,"2 8 8 22|14 8 8 22"],"w":[22,"3 8 7 22|11 8 7 22|11 8 15 22|19 8 15 22"],"x":[18,"3 8 14 22|14 8 3 22"],"y":[16,"2 8 8 22|14 8 8 22 6 26 4 28 2 29 1 29"],"z":[18,"14 8 3 22|3 8 14 8|3 22 14 22"],"{":[14,"9 -3 7 -2 6 -1 5 1 5 3 6 5 7 6 8 8 8 10 6 12|7 -2 6 0 6 2 7 4 8 5 9 7 9 9 8 11 4 13 8 15 9 17 9 19 8 21 7 22 6 24 6 26 7 28|6 14 8 16 8 18 7 20 6 21 5 23 5 25 6 27 7 28 9 29"],"|":[8,"4 -3 4 29"],"}":[14,"5 -3 7 -2 8 -1 9 1 9 3 8 5 7 6 6 8 6 10 8 12|7 -2 8 0 8 2 7 4 6 5 5 7 5 9 6 11 10 13 6 15 5 17 5 19 6 21 7 22 8 24 8 26 7 28|8 14 6 16 6 18 7 20 8 21 9 23 9 25 8 27 7 28 5 29"],"~":[24,"3 16 3 14 4 11 6 10 8 10 10 11 14 14 16 15 18 15 20 14 21 12|3 14 4 12 6 11 8 11 10 12 14 15 16 16 18 16 20 15 21 12 21 10"],"":[16,"0 1 0 22 1 22 1 1 2 1 2 22 3 22 3 1 4 1 4 22 5 22 5 1 6 1 6 22 7 22 7 1 8 1 8 22 9 22 9 1 10 1 10 22 11 22 11 1 12 1 12 22 13 22 13 1 14 1 14 22 15 22 15 1 16 1 16 22"]};
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

// 打ちっぱなしのコンクリート。wall = 壁そのもの、grain = 塗った上から重ねて「壁のざらつきが透ける」ようにする層
function concrete(W, H, seed = 7) {
  const rnd = rng(seed), wall = cv(W, H), x = wall.getContext('2d'), u = Math.max(W, H) / 800;
  const gr = x.createLinearGradient(0, 0, W * 0.4, H); gr.addColorStop(0, '#a3a5a1'); gr.addColorStop(0.5, '#959793'); gr.addColorStop(1, '#888a87'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 34; i++) { const cx = rnd() * W, cy = rnd() * H, r = (0.07 + rnd() * 0.2) * Math.max(W, H), d = rnd() < 0.6, g2 = x.createRadialGradient(cx, cy, 0, cx, cy, r); g2.addColorStop(0, d ? 'rgba(70,72,72,.13)' : 'rgba(240,240,232,.12)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
  for (let i = 0; i < 12; i++) { const sx = rnd() * W, sl = (0.12 + rnd() * 0.35) * H, g3 = x.createLinearGradient(0, 0, 0, sl); g3.addColorStop(0, 'rgba(60,62,64,.17)'); g3.addColorStop(1, 'rgba(60,62,64,0)'); x.fillStyle = g3; x.fillRect(sx, 0, (3 + rnd() * 10) * u, sl); }   // 雨だれ
  const grain = cv(W, H), q = grain.getContext('2d'); q.fillStyle = '#fff'; q.fillRect(0, 0, W, H);
  const n = Math.round(W * H / 26);
  for (let i = 0; i < n; i++) { const k = rnd(), s = k < 0.04 ? (1.5 + rnd() * 2.5) * u : Math.max(1, u); q.fillStyle = `rgba(${k < 0.5 ? '30,32,34' : '120,122,120'},${0.1 + rnd() * 0.3})`; q.fillRect(rnd() * W, rnd() * H, s, s); }
  for (let i = 0; i < 40; i++) { const cx = rnd() * W, cy = rnd() * H, r = (0.02 + rnd() * 0.07) * Math.max(W, H), g2 = q.createRadialGradient(cx, cy, 0, cx, cy, r); g2.addColorStop(0, 'rgba(90,92,92,.22)'); g2.addColorStop(1, 'rgba(90,92,92,0)'); q.fillStyle = g2; q.fillRect(cx - r, cy - r, r * 2, r * 2); }
  // 型枠の継ぎ目と、まるい穴（壁にも、塗った上にも出る）
  const nx = W > H ? 3 : 2, ny = W > H ? 2 : 3;
  for (const c of [x, q]) { c.lineWidth = Math.max(1.5, 2 * u);
    for (let i = 1; i < nx; i++) { const lx = Math.round(W * i / nx); c.strokeStyle = 'rgba(45,47,49,.6)'; c.beginPath(); c.moveTo(lx, 0); c.lineTo(lx, H); c.stroke(); }
    for (let i = 1; i < ny; i++) { const ly = Math.round(H * i / ny); c.strokeStyle = 'rgba(45,47,49,.55)'; c.beginPath(); c.moveTo(0, ly); c.lineTo(W, ly); c.stroke(); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const [a, b] of [[0.2, 0.5], [0.8, 0.5]]) { const hx = W * (i + a) / nx, hy = H * (j + b) / ny, r = Math.max(W, H) * 0.0065; c.fillStyle = 'rgba(84,86,86,.75)'; c.beginPath(); c.arc(hx, hy, r, 0, 7); c.fill(); c.strokeStyle = 'rgba(40,42,44,.5)'; c.lineWidth = Math.max(1, 1.5 * u); c.beginPath(); c.arc(hx, hy, r * 1.25, 3.6, 6.6); c.stroke(); } }
  x.strokeStyle = 'rgba(255,255,255,.2)'; x.lineWidth = Math.max(1, u); for (let i = 1; i < nx; i++) { const lx = Math.round(W * i / nx) + 2 * u; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, H); x.stroke(); }
  const vg = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.hypot(W, H) * 0.62); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,22,24,.3)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
  return { wall, grain };
}

// 吹きつけ 1 回ぶんの絵（まんなかが濃く、まわりは霧。つぶつぶで欠ける）
function dab(col, r, rnd, core = 0.6) { const s = Math.ceil(r * 2) + 2, c = cv(s, s), x = c.getContext('2d'), g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r);
  g.addColorStop(0, col); g.addColorStop(core, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.8; x.fillStyle = g; x.fillRect(0, 0, s, s);
  x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 0.45; const n = Math.round(s * s / 12); for (let i = 0; i < n; i++) x.fillRect(rnd() * s, rnd() * s, 1, 1); return c; }

/* o = { W, H（描く大きさ・ピクセル）, tokens: [[文字, 色], …], art: 絵（背景が透明の Image。無ければ文字だけ）, seed }
   描く順: 色の霧を壁いっぱいに → キャラを 1 人ずつ（まず大きく色を置き、つぎに細かく描きこむ）→ 塗り残しを直す → コード → すきまに落書き
   手で描くので、太さ・速さ・傾き・大きさは 1 本ごとにばらつかせる。壁いっぱいに描く
   返すもの: canvas と、goTo(p)（0〜1 まで描き進める）, finish()（一気に描き上げる）, paint(mist)（画面へ出す）, tip（いま吹いている場所） */
const NEON = ['#ff7a12', '#19d3ff', '#b8ff2e', '#ff3fa0', '#ffd21f', '#a56bff'];
const DOODLE = {   // -1〜1 の中に描いた落書き
  star: [[0, -1, 0.59, 0.81, -0.95, -0.31, 0.95, -0.31, -0.59, 0.81, 0, -1]],
  arrow: [[-1, 0.5, -0.4, -0.1, 0.2, -0.3, 0.9, -0.2], [0.45, -0.75, 0.95, -0.2, 0.4, 0.3]],
  zig: [[-1, -0.3, -0.5, 0.4, 0, -0.4, 0.5, 0.4, 1, -0.3]],
  ring: [[0.9, 0, 0.6, 0.65, 0, 0.9, -0.65, 0.6, -0.9, 0, -0.6, -0.65, 0, -0.9, 0.65, -0.6, 0.95, 0.1]],
  cross: [[-0.8, -0.8, 0.8, 0.8], [0.8, -0.8, -0.8, 0.8]],
  crown: [[-1, 0.6, -1, -0.5, -0.5, 0.1, 0, -0.8, 0.5, 0.1, 1, -0.5, 1, 0.6, -1, 0.6]],
  bolt: [[0.3, -1, -0.5, 0.1, 0.15, 0.1, -0.3, 1]],
  swirl: [[0, 0, 0.3, -0.2, 0.3, 0.3, -0.3, 0.5, -0.7, 0, -0.4, -0.7, 0.4, -0.9, 0.95, -0.3, 0.9, 0.5]],
};
const TAGS = ['{}', '</>', 'if', '=>', '01', '?!', '()', '++'];
export function createMural(o) {
  const W = o.W, H = o.H, rnd = rng(o.seed || 11), R = (a, b) => a + (b - a) * rnd(), pick = (a) => a[Math.floor(rnd() * a.length)], port = H > W, c = o.canvas || cv(W, H); c.width = W; c.height = H; const ctx = c.getContext('2d');
  const { wall, grain } = concrete(W, H, 7), ink = cv(W, H), ix = ink.getContext('2d'), haze = cv(W, H), hx = haze.getContext('2d'), m = Math.min(W, H);
  // 置き場所（壁いっぱいに使う）: 縦長は「上に絵・下にコード」、横長は「左に絵・右にコード」
  const pad = m * 0.05, art = o.art && o.art.naturalWidth ? o.art : null, ar = art ? art.naturalWidth / art.naturalHeight : 1.5;
  let A = null, B;
  if (o.full && art) { const top = H * (o.top || 0), bh = H * (o.bottom || 1) - top, k = Math.min(W / art.naturalWidth, bh / art.naturalHeight), aw = art.naturalWidth * k, ah = art.naturalHeight * k; A = { x: (W - aw) / 2, y: top + (bh - ah) / 2, w: aw, h: ah }; B = null; }
  else if (port) { const aw = Math.min(W * 0.99, H * 0.4 * ar), ah = aw / ar, ay = H * (o.top || 0.05); if (art) A = { x: (W - aw) / 2, y: ay, w: aw, h: ah }; const by = art ? ay + ah + H * 0.012 : H * 0.08; B = { x: pad * 0.8, y: by, w: W - pad * 1.6, h: H * (o.bottom || 0.95) - by }; }
  else { const ah = art ? Math.min(H * 0.7, W * 0.56 / ar) : 0, aw = ah * ar; if (art) A = { x: pad * 0.4, y: pad * 0.5, w: aw, h: ah }; const bx = art ? A.x + aw + pad * 0.5 : pad; B = { x: bx, y: pad * 0.9, w: W - bx - pad * 0.7, h: H * (o.bottom || 1) - pad * 1.8 }; }
  const segs = [];   // seg = { p: [x,y,…], len, col, r, kind: 'cloud' | 'u' | 'd' | 'ink', f: 1 ピクセル進むのにかかる手間, ph } / 休み = { pause: 手間 }
  const push = (p, col, rr, kind, f) => { let len = 0; for (let i = 2; i < p.length; i += 2) len += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); segs.push({ p, len: Math.max(len, 0.01), col, r: rr, kind, f: f * R(0.75, 1.35), ph: rnd() * 6.28 }); };
  const rest = (v) => segs.push({ pause: v });
  // 1. 色の霧: 壁いっぱいに、大きく
  for (let i = 0, n = 12 + Math.floor(rnd() * 5); i < n; i++) { const p = []; let x = R(0, W), y = R(0, H); for (let k = 0, q = 3 + Math.floor(rnd() * 3); k < q; k++) { p.push(x, y); x = Math.min(W, Math.max(0, x + R(-0.45, 0.45) * W)); y = Math.min(H, Math.max(0, y + R(-0.3, 0.3) * H)); } push(p, NEON[i % NEON.length], Math.round(m * R(0.08, 0.17) / 6) * 6, 'cloud', 0.1); }
  // 2. キャラの絵: 1 人ずつ。順番も、筆の向きも、ばらばら
  if (A) { const c0 = Math.min(A.w, A.h) * 0.36, nx = o.full ? Math.max(2, Math.round(A.w / c0)) : 5, ny = o.full ? Math.max(2, Math.round(A.h / c0)) : 1, cwid = A.w / nx, chh = A.h / ny, detail = [], cells = [];
    for (let gy = 0; gy < ny; gy++) for (let gx = 0; gx < nx; gx++) cells.push([gx, gy]); cells.sort(() => rnd() - 0.5);
    for (const [ci, cj] of cells) { const x0 = A.x + ci * cwid, yT = A.y + cj * chh, lo = x0 - cwid * 0.12, hi = x0 + cwid * 1.12;
      for (let u = 0; u < 2; u++) { const p = [], n = 4 + Math.floor(rnd() * 3), up = rnd() < 0.4; for (let k = 0; k <= n; k++) { const t = up ? 1 - k / n : k / n; p.push((k % 2 ? hi : lo) + R(-0.1, 0.1) * cwid, yT + (t + R(-0.06, 0.06)) * chh); } push(p, '#fff', Math.round(cwid * R(0.42, 0.6)), 'u', 0.3); }
      rest(m * R(0.02, 0.15));
      { const rr = Math.round(cwid * R(0.2, 0.3)), p = [], rows = Math.max(3, Math.round(chh / (rr * 1.15)) + Math.floor(rnd() * 2)), up = rnd() < 0.3; for (let k = 0; k < rows; k++) { const t = up ? 1 - (k + 0.5) / rows : (k + 0.5) / rows, y = yT + t * chh, l = lo + R(-0.05, 0.3) * cwid, r2 = hi - R(-0.05, 0.3) * cwid; if (k % 2) p.push(r2, y + R(-0.02, 0.02) * chh, l, y + R(-0.03, 0.03) * chh); else p.push(l, y + R(-0.02, 0.02) * chh, r2, y + R(-0.03, 0.03) * chh); }
        push(p, '#fff', rr, 'd', 0.32); detail.push([p, rr]); }
      rest(m * R(0.05, 0.3)); }
    // 塗り残しを見つけて、あとから直す
    const cell = cwid / 8, gw = Math.ceil(A.w / cell), gh = Math.ceil(A.h / cell), cov = new Uint8Array(gw * gh);
    for (const [p, rr] of detail) for (let i = 2; i < p.length; i += 2) { const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]), n = Math.ceil(l / (cell * 0.5)); for (let k = 0; k <= n; k++) { const x = p[i - 2] + (p[i] - p[i - 2]) * k / n - A.x, y = p[i - 1] + (p[i + 1] - p[i - 1]) * k / n - A.y, q = rr * 0.72; for (let gy = Math.max(0, Math.floor((y - q) / cell)); gy <= Math.min(gh - 1, Math.floor((y + q) / cell)); gy++) for (let gx = Math.max(0, Math.floor((x - q) / cell)); gx <= Math.min(gw - 1, Math.floor((x + q) / cell)); gx++) if (Math.hypot((gx + 0.5) * cell - x, (gy + 0.5) * cell - y) < q) cov[gy * gw + gx] = 1; } }
    const miss = []; for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) if (!cov[gy * gw + gx]) miss.push([gx, gy]);
    const blocks = new Map(); for (const [gx, gy] of miss) { const k = Math.floor(gx / 5) + ',' + Math.floor(gy / 5); if (!blocks.has(k)) blocks.set(k, []); blocks.get(k).push(gx, gy); }
    for (const v of [...blocks.values()].sort(() => rnd() - 0.5)) { const p = []; for (let i = 0; i < v.length; i += 2) p.push(A.x + (v[i] + 0.5) * cell, A.y + (v[i + 1] + 0.5) * cell); if (p.length === 2) p.push(p[0] + cell, p[1] + cell * 0.4); push(p, '#fff', Math.round(cwid * 0.25), 'd', 0.5); if (rnd() < 0.3) rest(m * R(0.05, 0.2)); }
    rest(m * 0.5); }
  // 3. コード: 書き順どおり。字の大きさ・傾き・すきま・太さは少しずつ不ぞろい
  const lines = [[]]; for (const [str, col] of (B && o.tokens) || []) for (const ch of str) { if (ch === '\n') lines.push([]); else lines[lines.length - 1].push([ch, col]); }
  const CX = 0.84, SP = 10, LH = 38, adv = (ch) => (ch === ' ' ? SP : ((GLYPH[ch] || GLYPH['?'])[0] + 1) * CX), lw = (l) => l.reduce((a, [ch]) => a + adv(ch), 0);
  const BB = B || { x: 0, y: 0, w: m, h: m }, sc = Math.min(BB.w / Math.max(1, ...lines.map(lw)) * 0.95, BB.h / (lines.length * LH)), lhp = Math.min(BB.h / lines.length, sc * 70), r = Math.max(1.9, sc * 3.2), drips = [];
  const q4 = (v) => Math.max(1.5, Math.round(v * 4) / 4), y0 = BB.y + (BB.h - lhp * lines.length) / 2;
  const glyphAt = (ch, x, base, k, rot, col, rr, f) => { const g = GLYPH[ch] || GLYPH['?'], strokes = g[1].split('|'), cxm = x + g[0] * CX * k / 2, cym = base - 11 * k, cs = Math.cos(rot), sn = Math.sin(rot);
    strokes.forEach((st, si) => { const v = st.split(' ').map(Number), p = []; for (let i = 0; i < v.length; i += 2) { const px = x + (v[i] * CX + (22 - v[i + 1]) * 0.16) * k - cxm, py = base + (v[i + 1] - 22) * k - cym; p.push(cxm + px * cs - py * sn + R(-0.5, 0.5) * k, cym + px * sn + py * cs + R(-0.5, 0.5) * k); } if (p.length === 2) p.push(p[0] + 0.6, p[1]);
      push(p, col, q4(rr * R(0.78, 1.3)), 'ink', f); if (si === strokes.length - 1 && rnd() < 0.1) drips.push({ at: segs.length - 1, x: p[p.length - 2], y: p[p.length - 1], col, len: k * R(8, 34), w: q4(rr * 0.55), d: 0 }); }); };
  if (B) lines.forEach((l, li) => { const slack = Math.max(0, B.w - lw(l) * sc * 1.04); let x = B.x + rnd() * Math.min(slack, B.w * 0.1); const base = y0 + (li + 0.5) * lhp + sc * 11 + R(-0.12, 0.12) * lhp, tilt = R(-0.03, 0.03), x00 = x; let word = true; if (l.length) rest(m * R(0.1, 0.4));
    for (const [ch, col] of l) { if (ch === ' ') { x += SP * sc * R(0.7, 1.4); word = true; continue; } if (word) { rest(m * R(0, 0.12)); word = false; }
      const k = sc * R(0.86, 1.14); glyphAt(ch, x, base + R(-1.6, 1.6) * sc + (x - x00) * tilt, k, R(-0.09, 0.09) + tilt, col, r, 1); x += adv(ch) * sc * R(0.94, 1.04); } });
  // 4. 落書き: あいているところを埋める（星・矢印・ぐるぐる・短いタグ）
  { const g = m * 0.17, gw = Math.ceil(W / g), gh = Math.ceil(H / g), free = [], hit = (b, x, y) => b && x > b.x - g * 0.35 && x < b.x + b.w + g * 0.35 && y > b.y - g * 0.3 && y < b.y + b.h + g * 0.3;
    for (let gy = 0; gy < gh; gy++) for (let gx = 0; gx < gw; gx++) { const x = (gx + 0.5) * W / gw, y = (gy + 0.5) * H / gh; if (!hit(A, x, y) && !hit(B, x, y) && y < H * (o.bottom || 1)) free.push([x, y]); }
    free.sort(() => rnd() - 0.5); rest(m * 0.3);
    for (const [fx, fy] of free.slice(0, 22)) { const col = pick(NEON), size = g * R(0.3, 0.46), cx = fx + R(-0.12, 0.12) * g, cy = fy + R(-0.12, 0.12) * g, rot = R(-0.5, 0.5), rr = q4(m * R(0.006, 0.012));
      if (rnd() < 0.42) { const t = pick(TAGS), k = size * 2 / (t.length * 20); let x = cx - t.length * 10 * CX * k; for (const ch of t) { glyphAt(ch, x, cy + 11 * k, k, rot * 0.4, col, rr, 0.7); x += adv(ch) * k; } }
      else for (const st of DOODLE[pick(Object.keys(DOODLE))]) { const p = [], cs = Math.cos(rot), sn = Math.sin(rot); for (let i = 0; i < st.length; i += 2) { const px = st[i] * size * R(0.92, 1.08), py = st[i + 1] * size * R(0.92, 1.08); p.push(cx + px * cs - py * sn, cy + px * sn + py * cs); } push(p, col, rr, 'ink', 0.7); if (rnd() < 0.25) drips.push({ at: segs.length - 1, x: p[p.length - 2], y: p[p.length - 1], col, len: size * R(0.3, 0.9), w: q4(rr * 0.55), d: 0 }); }
      rest(m * R(0.02, 0.2)); } }
  const cost = (s) => (s.pause != null ? s.pause : s.len * s.f), total = segs.reduce((a, s) => a + cost(s), 0);
  // ---- 描く ----
  const dabs = new Map(), dabOf = (col, rr, core) => { const k = col + '|' + rr.toFixed(2) + (core || ''); let d = dabs.get(k); if (!d) dabs.set(k, d = dab(col, rr, rnd, core)); return d; };
  const mk = () => (A ? cv(A.w, A.h) : null), m1 = mk(), m2 = mk(), L1 = mk(), L2 = mk(), under = mk(); let dirty1 = true, dirty2 = true;
  if (A) { const t = cv(A.w / 6, A.h / 6), tx = t.getContext('2d'); tx.imageSmoothingQuality = 'high'; tx.drawImage(art, 0, 0, t.width, t.height); const t2 = cv(A.w / 16, A.h / 16), t2x = t2.getContext('2d'); t2x.imageSmoothingQuality = 'high'; t2x.drawImage(t, 0, 0, t2.width, t2.height); tx.clearRect(0, 0, t.width, t.height); tx.drawImage(t2, 0, 0, t.width, t.height); const ux = under.getContext('2d'); ux.imageSmoothingEnabled = true; ux.imageSmoothingQuality = 'high'; ux.drawImage(t, 0, 0, under.width, under.height); }   // 下塗り: 細かいところのない、色のかたまり
  let si = 0, sd = 0, done = 0; const tip = { x: W / 2, y: H / 2, on: false, r: r };
  const stamp = (s, x, y) => { const j = s.r * 0.3, jx = (rnd() - 0.5) * j, jy = (rnd() - 0.5) * j;
    if (s.kind === 'cloud') { const d = dabOf(s.col, s.r, 0.15); hx.globalAlpha = 0.09; hx.drawImage(d, x - d.width / 2 + jx, y - d.height / 2 + jy); return; }
    if (s.kind === 'u' || s.kind === 'd') { const d = dabOf('#fff', s.r, s.kind === 'u' ? 0.3 : 0.5), mc = (s.kind === 'u' ? m1 : m2).getContext('2d'); mc.globalAlpha = s.kind === 'u' ? 0.5 : 0.8; mc.drawImage(d, x - A.x - d.width / 2 + jx, y - A.y - d.height / 2 + jy); if (s.kind === 'u') dirty1 = true; else dirty2 = true; return; }
    const d = dabOf(s.col, s.r); ix.globalAlpha = 0.72 + 0.26 * Math.sin(s.ph + (x + y) * 0.05); ix.drawImage(d, x - d.width / 2 + jx, y - d.height / 2 + jy);
    if (rnd() < 0.5) { const h = dabOf(s.col, Math.round(s.r * 4.2), 0.02); ix.globalAlpha = 0.07; ix.drawImage(h, x - h.width / 2, y - h.height / 2); }   // まわりにふわっと広がる霧
    if (rnd() < 0.22) { const a = rnd() * 6.28, q = s.r * (2 + rnd() * 6); ix.globalAlpha = 0.5; ix.fillStyle = s.col; ix.fillRect(x + Math.cos(a) * q, y + Math.sin(a) * q, Math.max(1, s.r * 0.3), Math.max(1, s.r * 0.3)); } };
  const goTo = (pp) => { const target = Math.min(1, pp) * total; tip.on = false;
    while (si < segs.length && done < target) { const s = segs[si];
      if (s.pause != null) { const room = Math.min(s.pause - sd, target - done); sd += room; done += room; if (sd >= s.pause - 1e-6) { si++; sd = 0; } continue; }
      const step = Math.max(0.6, s.r * (s.kind === 'ink' ? 0.3 : 0.22)), room = Math.min(s.len * s.f - sd, target - done), from = sd / s.f, span = room / s.f;
      for (let t = 0; t < span; t += step) { let d = from + t, i = 2; for (; i < s.p.length - 2; i += 2) { const l = Math.hypot(s.p[i] - s.p[i - 2], s.p[i + 1] - s.p[i - 1]); if (d <= l) break; d -= l; }
        const l = Math.hypot(s.p[i] - s.p[i - 2], s.p[i + 1] - s.p[i - 1]) || 1, f = Math.min(1, d / l); tip.x = s.p[i - 2] + (s.p[i] - s.p[i - 2]) * f; tip.y = s.p[i - 1] + (s.p[i + 1] - s.p[i - 1]) * f; stamp(s, tip.x, tip.y); }
      sd += room; done += room; tip.on = true; tip.r = s.r; if (sd >= s.len * s.f - 1e-6) { si++; sd = 0; } }
    for (const dr of drips) if (dr.at < si && dr.d < dr.len) { const to = Math.min(dr.len, dr.d + (pp >= 1 ? dr.len : Math.max(0.4, (dr.len - dr.d) * 0.05))), d = dabOf(dr.col, dr.w, 0.7); ix.globalAlpha = 0.8; for (let y = dr.d; y < to; y += 0.5) ix.drawImage(d, dr.x - d.width / 2, dr.y + y - d.height / 2); dr.d = to; }   // たれ
    return done >= total - 1e-3; };
  const comp = (L, src, mask) => { const x = L.getContext('2d'); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, L.width, L.height); x.drawImage(src, 0, 0, L.width, L.height); x.globalCompositeOperation = 'destination-in'; x.drawImage(mask, 0, 0); };
  const paint = (mist) => { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(wall, 0, 0); ctx.globalAlpha = 0.6; ctx.drawImage(haze, 0, 0);
    if (A) { if (dirty1) { dirty1 = false; comp(L1, under, m1); } if (dirty2) { dirty2 = false; comp(L2, art, m2); } ctx.globalAlpha = 0.9; ctx.drawImage(L1, A.x, A.y); ctx.globalAlpha = 0.95; ctx.drawImage(L2, A.x, A.y); }
    ctx.globalAlpha = 0.96; ctx.drawImage(ink, 0, 0);
    ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = 0.62; ctx.drawImage(grain, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;   // 壁のざらつき・継ぎ目・穴が、塗った上にも透ける
    if (mist && tip.on && done < total) { const mr = Math.max(m * 0.045, tip.r * 2.2), g = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, mr); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.fillRect(tip.x - mr, tip.y - mr, mr * 2, mr * 2); } };
  return { canvas: c, goTo, paint, tip, rect: A ? { x: A.x / W, y: A.y / H, w: A.w / W, h: A.h / H } : null, finish() { goTo(1); goTo(1); paint(false); } };
}

// 幕開けのコード（ぱっと見はふつうの英語のコード。よく読むと if(塾) の考え方になっている）と、スプレーの色
export const MURAL_TEXT = 'import { you } from "if(juku)";\n\nlet wish = you.dream("what if");\nfor (const step of wish.steps) {\n  if (!step.doable) continue;\n  try { step.start(); }\n  catch (e) { step.retry(); }\n}\nreturn you.life.open();';
export const muralTokens = () => { const out = []; MURAL_TEXT.replace(/("[^"]*")|\b(import|from|let|const|for|of|if|continue|try|catch|while|return)\b|([A-Za-z_]\w*)(?=\()|([\s\S])/g, (m, str, kw, fn) => { out.push([m, str ? '#b8ff2e' : kw ? '#ff7a12' : fn ? '#19d3ff' : '#fdfdf6']); return m; }); return out; };
// 一体の壁画（Hello, ＋ if塾のロゴ ＋ 5人 ＋ コード）。縦長の画面用と、横長の画面・3D の壁用
export const MURAL_ART_P = new URL('./img/mural_p.webp?v=3', import.meta.url).href, MURAL_ART_L = new URL('./img/mural_l.webp?v=3', import.meta.url).href;
// 5人が壁から飛び出したあとの壁画（人の形に抜けている）と、絵の中の 5 人の位置（絵の左上を 0,0・右下を 1,1 として）
export const MURAL_EMPTY_P = new URL('./img/mural_p_empty.webp', import.meta.url).href, MURAL_EMPTY_L = new URL('./img/mural_l_empty.webp', import.meta.url).href;
export const MURAL_WHO = { p: { getabako: [0.17, 0.22], suguru: [0.5, 0.2], ai: [0.8, 0.22], toshiya: [0.2, 0.85], gengoro: [0.8, 0.82] }, l: { getabako: [0.13, 0.35], suguru: [0.32, 0.33], ai: [0.5, 0.3], toshiya: [0.68, 0.33], gengoro: [0.87, 0.32] } };
// 壁画の壁の上（たくみくんが乗り越えてくる場所）。3D の側で入れる: { o: 壁のかたまり, l: その中での位置 }
// 絵を描く前の、打ちっぱなしの壁だけを先に出す（開いた瞬間から同じ壁が見えるように）
export function wallOnly(c, W, H) { c.width = W; c.height = H; c.getContext('2d').drawImage(concrete(W, H, 7).wall, 0, 0); return c; }
export const muralSpot = { o: null, l: null, w: 1, h: 1, walls: [] };   // h = 壁の高さ, walls = 壁に貼る絵（幕開けで描いた canvas をそのまま貼る）
