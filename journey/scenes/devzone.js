// はじまりの「コードの世界」: 門のまわりと、その先の道ばた（開発の色を強く出す）
// scene.js から kit（部品一式）を受け取って、場面のグループ g に立体を置く。g の中の座標は「道の進む向きが -z、右が +x、地面が y=0」。
// 置いてあるもの: 空中でコードが打たれていく画面 / 古民家が最新の施設に建て替わる見せ場（道が右へ曲がる外側・門の正面の奥。足場・クレーン・ドローンつき）/ サーバーの列と光るケーブル
export default function (g, kit) {
  const { THREE, mobile, reduce, T, M, Gl, Ad, put, box, rbox, cyl, ball, torus, anim, rnd, putSign, DARK, STEEL, WHITE, V3, tube, rod, beam, cv, glow, pillar } = kit;
  const sc = g.scale.x, S0 = g.userData.s, tv = new THREE.Vector3(), clamp = (v) => Math.min(1, Math.max(0, v));
  g.updateMatrixWorld(true);
  // 道を基準にした位置（ds = 門からの道のり、side = 右へのずれ。どちらも世界の長さ）を、g の中の座標へ
  const rp = (ds, side, y = 0) => { kit.onPath(S0 + ds, side, tv); tv.y = 0; g.worldToLocal(tv); return [tv.x, y, tv.z]; };
  const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const keep = (o) => anim(o, {});   // 自分で動かすかたまり（まとめ描きの対象から外す）
  const CY = 0x66f2ff, OR = 0xffa24a, MONO = 'ui-monospace, Menlo, Consolas, monospace';
  const glowTex = (() => { const s = glow(g, 0, -90, 0, 0.01); const t = s.material.map; g.remove(s); return t; })();

  // ================= 1. 空中でコードが打たれていく画面 =================
  const SRC = {
    reserve: ['// LINE mini app: booking', 'export async function reserve(', '  shop, slot) {', '  const me = await getProfile();', '  if (!slot.open) return retry();', '  const seat = await hold(slot);', '  await notify(me, "booked");', '  return { ok: true, seat };', '}'],
    build: ['for (const step of plan.steps) {', '  if (!step.doable) continue;', '  const code = await write(step);', '  const ok = await test(code);', '  if (ok) merge(code);', '}', 'await deploy("production");'],
    test: ['$ npm test', '[ok] booking.reserve', '[ok] payment.checkout', '[ok] line.notify', '[ok] 36 checks passed', '$ deploy --prod', '> build 12.4s', '> live: v1.4.2'],
    reno: ['const house = scan("kominka");', 'const plan = ai.design(house, {', '  solar: true, server: true,', '  screen: "4K", net: "10G",', '});', 'for (const part of plan.parts) {', '  await rebuild(part);', '}', 'house.status = "smart";'],
    app: ['export default function App() {', '  const [menu, set] = useState();', '  useEffect(() => {', '    load().then(set);', '  }, []);', '  return (', '    <Shop title="if">', '      {menu.map(Card)}', '    </Shop>', '  );', '}'],
    agent: ['> agent: read spec.md', '> agent: write api/reserve.ts', '> agent: run tests 36/36', '> review: human approved', '> ship: v1.4.2 live', '$ git push origin main', '[ok] deployed in 41s'],
  };
  // 家のそばの大きな画面は、建て替えの進み具合に合わせて打つ（[出はじめの秒, 打ち終わる秒, 行]）
  const SY = [[0.15, 1.45, 'const old = scan("kominka");'], [1.6, 2.85, 'const plan = ai.design(old);'], [3, 3.7, 'for (const p of plan.parts)'], [3.75, 4.5, '  await rebuild(p);'], [7.7, 7.72, '[ok] smart facility: live']];
  SRC.sync = SY.map((r) => r[2]);
  const COL = { txt: '#e8eeff', kw: '#ff8fc7', fn: '#7fe3ff', str: '#b4f08a', num: '#ffc46b', com: '#7f93bd', pun: '#a9b8e0', ok: '#6dff9c' };
  const KW = /^(export|default|async|function|const|let|if|return|await|for|of|continue|import|from|new|true|false)$/;
  const tok = (line) => {   // 1行を [文字, 色] の並びへ
    if (/^\s*\/\//.test(line)) return [[line, COL.com]];
    if (line.startsWith('[ok]')) return [['[ok]', COL.ok], [line.slice(4), COL.txt]];
    if (/^[$>]/.test(line)) return [[line[0], COL.kw], [line.slice(1), line[0] === '$' ? COL.txt : COL.fn]];
    const out = [], re = /(\/\/.*$)|("[^"]*")|(\b\d[\d.]*\w*)|([A-Za-z_$][\w$]*)|(\s+)|(.)/g; let m;
    while ((m = re.exec(line))) out.push([m[0], m[1] ? COL.com : m[2] ? COL.str : m[3] ? COL.num : m[4] ? (KW.test(m[4]) ? COL.kw : line[re.lastIndex] === '(' ? COL.fn : COL.txt) : COL.pun]);
    return out; };
  const panels = [];
  // 画面 1 枚: canvas に描いて板に貼る。o = { w, h（板の大きさ）, px（canvas の横）, cols（1行の文字数）, title, src: [台本の名前], c: ふちの色 }
  const codePanel = (parent, x, y, z, ry, rx, o) => {
    const W = o.px || (o.wall ? 768 : 512), H = Math.round(W * o.h / o.w), c = document.createElement('canvas'); c.width = W; c.height = H; const ctx = c.getContext('2d');
    const gut = Math.round(W * 0.1), fs = Math.floor((W - gut - 14) / (o.cols || 34) / 0.602), lh = Math.round(fs * 1.38), bar = Math.round(W * 0.07);
    const lines = []; o.src.forEach((k, i) => { if (i) lines.push(''); lines.push(...SRC[k]); });
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; tex.anisotropy = 2;
    const P = { ctx, W, H, gut, fs, lh, bar, lines, toks: lines.map(tok), max: Math.floor((H - bar - 12) / lh), i: 0, c: 0, wait: 0, tex, next: 0, seen: 0, col: o.c || '#66f2ff', title: o.title, blink: 0, sync: !!o.sync, wall: !!o.wall };
    const G = new THREE.Group(); G.position.set(x, y, z); G.rotation.set(rx, ry, 0, 'YXZ'); parent.add(G);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(o.w, o.h), new THREE.MeshBasicMaterial({ map: tex, transparent: !o.wall, depthWrite: !!o.wall, side: THREE.DoubleSide, toneMapped: false }));
    m.onBeforeRender = () => { P.seen = frameNo; }; m.renderOrder = 2; G.add(m);
    // 板の下の投影機と、細い光の筋
    if (o.beam !== false) { const hh = y - o.h / 2; G.add(at(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, hh, 6), Ad(o.c === '#ffa24a' ? OR : CY, 0.5)), 0, -o.h / 2 - hh / 2, 0)); }
    // 壁画: 画面ではなく、厚みのあるコンクリートの壁。ゆれない
    if (o.wall) { const slab = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, 0.7), new THREE.MeshBasicMaterial({ color: 0x6f716f, toneMapped: false })); slab.position.z = -0.37; G.add(slab); keep(G); }
    else if (!reduce) anim(G, { bob: 0.5 });
    panels.push(P); return P; };
  // 1 コマ進める（数文字打つ。端末の出力行は 1 行ずつ出す）
  const tick = (P) => {
    P.blink ^= 1;
    if (P.wait > 0) { if (--P.wait === 0 && P.i >= P.lines.length) { P.i = 0; P.c = 0; } return; }
    const ln = P.lines[P.i] || '';
    if (/^(\[ok\]|>)/.test(ln) && P.c === 0) P.c = ln.length; else P.c += 2 + Math.floor(rnd() * 3);
    if (P.c >= ln.length) { P.c = 0; P.i++; P.wait = /^(\[ok\]|>)/.test(ln) ? 3 : ln === '' ? 4 : 1; if (P.i >= P.lines.length) P.wait = 26; }
  };
  // ---- 壁画: 打ちっぱなしのコンクリートに、コードをスプレーで描いていく ----
  const GF = "'Sedgwick Ave Display'", SPRAY = { [COL.txt]: '#fbfbf4', [COL.kw]: '#ff7a12', [COL.fn]: '#19d3ff', [COL.str]: '#b8ff2e', [COL.num]: '#ffd21f', [COL.com]: '#ff4fa3', [COL.pun]: '#fbfbf4', [COL.ok]: '#b8ff2e' };
  try { document.fonts.load(`40px ${GF}`, 'export reserve'); } catch (e) {}
  const concrete = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const gr = x.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#a9aba7'); gr.addColorStop(0.5, '#9c9e9a'); gr.addColorStop(1, '#8e908d'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 26; i++) { const cx = rnd() * W, cy = rnd() * H, r = (0.08 + rnd() * 0.2) * W, d = rnd() < 0.6, g2 = x.createRadialGradient(cx, cy, 0, cx, cy, r); g2.addColorStop(0, d ? 'rgba(60,62,62,.16)' : 'rgba(235,235,228,.13)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g2; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    for (let i = 0; i < 5200; i++) { const d = rnd() < 0.55; x.fillStyle = d ? `rgba(40,42,44,${0.05 + rnd() * 0.13})` : `rgba(255,255,250,${0.04 + rnd() * 0.1})`; const r = rnd() < 0.06 ? 2 + rnd() * 2.5 : 1; x.fillRect(rnd() * W, rnd() * H, r, r); }
    for (let i = 0; i < 9; i++) { const sx = rnd() * W, sl = (0.15 + rnd() * 0.4) * H, g3 = x.createLinearGradient(0, 0, 0, sl); g3.addColorStop(0, 'rgba(50,52,54,.2)'); g3.addColorStop(1, 'rgba(50,52,54,0)'); x.fillStyle = g3; x.fillRect(sx, 0, 3 + rnd() * 9, sl); }   // 雨だれ
    const nx = 3, ny = 2; x.lineWidth = 2;
    for (let i = 1; i < nx; i++) { const lx = Math.round(W * i / nx); x.strokeStyle = 'rgba(40,42,44,.55)'; x.beginPath(); x.moveTo(lx, 0); x.lineTo(lx, H); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.2)'; x.beginPath(); x.moveTo(lx + 2, 0); x.lineTo(lx + 2, H); x.stroke(); }
    for (let i = 1; i < ny; i++) { const ly = Math.round(H * i / ny); x.strokeStyle = 'rgba(40,42,44,.5)'; x.beginPath(); x.moveTo(0, ly); x.lineTo(W, ly); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.moveTo(0, ly + 2); x.lineTo(W, ly + 2); x.stroke(); }
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const [u, v] of [[0.22, 0.25], [0.78, 0.25], [0.22, 0.75], [0.78, 0.75]]) { const hx = W * (i + u) / nx, hy = H * (j + v) / ny, r = W * 0.011; x.fillStyle = '#5a5c5b'; x.beginPath(); x.arc(hx, hy, r, 0, 7); x.fill(); x.strokeStyle = 'rgba(225,225,220,.5)'; x.lineWidth = 1.5; x.beginPath(); x.arc(hx, hy, r + 1.5, 0.6, 3.6); x.stroke(); }   // 型枠の穴
    const vg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.72); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,22,24,.34)'); x.fillStyle = vg; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#55575a'; x.lineWidth = 6; x.strokeRect(3, 3, W - 6, H - 6); return c; };
  const drawWall = (P) => { const x = P.ctx, { W, H } = P; if (!P.bg) P.bg = concrete(W, H);
    const ready = document.fonts.check(`40px ${GF}`), fam = ready ? `${GF}, sans-serif` : `'Reggae One', sans-serif`, pad = Math.round(W * 0.06);
    if (P.gf !== ready) { P.gf = ready; x.font = `100px ${fam}`; let mw = 1; for (const l of P.lines) mw = Math.max(mw, x.measureText(l).width); P.wfs = Math.min(H / 9.6, Math.floor((W - pad * 2) / mw * 100)); P.wlh = Math.round(P.wfs * 1.22); P.wmax = Math.floor((H - pad * 1.4) / P.wlh); }
    const fs = P.wfs, lh = P.wlh; x.globalAlpha = 1; x.shadowBlur = 0; x.drawImage(P.bg, 0, 0);
    x.font = `${fs}px ${fam}`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.lineJoin = 'round';
    const done = P.i >= P.lines.length, cur = done ? P.lines.length - 1 : P.i, first = Math.max(0, cur - P.wmax + 1); let px = pad, py = pad;
    for (let j = first; j <= cur; j++) { const yy = pad * 0.8 + (j - first + 0.5) * lh, live = j === cur && !done, n = live ? P.c : 1e9, rot = ((j * 37) % 5 - 2) * 0.006; let col = 0, xx = pad + ((j * 13) % 4) * 3;
      x.save(); x.translate(0, yy); x.rotate(rot);
      for (const [str, c0] of P.toks[j]) { if (col >= n) break; const part = col + str.length > n ? str.slice(0, n - col) : str, c = SPRAY[c0] || '#fbfbf4', wet = live && col + part.length >= n - 2;
        x.shadowColor = c; x.shadowBlur = wet ? fs * 0.7 : fs * 0.16; x.globalAlpha = 0.9; x.strokeStyle = 'rgba(18,20,24,.55)'; x.lineWidth = fs * 0.13; x.strokeText(part, xx + fs * 0.03, fs * 0.05); x.fillStyle = c; x.fillText(part, xx, 0); x.shadowBlur = 0; x.globalAlpha = 1;
        for (let k = 0; k < part.length; k++) if (part[k] !== ' ' && ((j * 31 + (col + k) * 17) % 19) === 4) { const dx = xx + x.measureText(part.slice(0, k)).width + fs * 0.2, dl = fs * (0.5 + ((j + col + k) % 4) * 0.22); x.fillStyle = c; x.globalAlpha = 0.85; x.beginPath(); x.roundRect(dx, fs * 0.22, fs * 0.07, dl, fs * 0.04); x.fill(); x.beginPath(); x.arc(dx + fs * 0.035, fs * 0.22 + dl, fs * 0.06, 0, 7); x.fill(); x.globalAlpha = 1; }   // たれ
        xx += x.measureText(part).width; col += str.length; }
      x.restore(); if (j === cur) { px = xx; py = yy; } }
    if (!done) {   // 吹きつけの霧と、スプレー缶
      const mist = x.createRadialGradient(px, py, 0, px, py, fs * 1.5); mist.addColorStop(0, 'rgba(255,255,255,.6)'); mist.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = mist; x.fillRect(px - fs * 1.5, py - fs * 1.5, fs * 3, fs * 3);
      x.save(); x.translate(px + fs * 0.95 + (P.blink ? 2 : 0), py + fs * 0.5 - (P.blink ? 2 : 0)); x.rotate(-0.5); const cw = fs * 0.62, ch = fs * 1.25;
      x.fillStyle = '#1b1d22'; x.beginPath(); x.roundRect(-cw / 2, -ch * 0.3, cw, ch, cw * 0.18); x.fill(); x.fillStyle = '#ff7a12'; x.fillRect(-cw / 2, ch * 0.05, cw, ch * 0.3);
      x.fillStyle = '#c9ccd2'; x.beginPath(); x.roundRect(-cw * 0.32, -ch * 0.44, cw * 0.64, ch * 0.16, 3); x.fill(); x.fillStyle = '#1b1d22'; x.fillRect(-cw * 0.14, -ch * 0.56, cw * 0.28, ch * 0.13); x.restore(); }
    P.tex.needsUpdate = true; };
  const draw = (P) => { if (P.wall) return drawWall(P); const x = P.ctx, { W, H, gut, fs, lh, bar } = P;
    x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(7,12,32,0.88)'; x.beginPath(); x.roundRect(3, 3, W - 6, H - 6, 16); x.fill();
    x.fillStyle = 'rgba(34,50,96,0.96)'; x.beginPath(); x.roundRect(3, 3, W - 6, bar, [16, 16, 0, 0]); x.fill();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, k) => { x.fillStyle = c; x.beginPath(); x.arc(bar * 0.6 + k * bar * 0.62, 3 + bar / 2, bar * 0.2, 0, 7); x.fill(); });
    x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = `600 ${Math.round(bar * 0.5)}px ${MONO}`; x.fillStyle = '#b9c8f2'; x.fillText(P.title, bar * 2.5, 4 + bar / 2);
    x.strokeStyle = P.col; x.lineWidth = 4; x.beginPath(); x.roundRect(3, 3, W - 6, H - 6, 16); x.stroke();
    x.font = `600 ${fs}px ${MONO}`; const cw = x.measureText('M').width, done = P.i >= P.lines.length, cur = done ? P.lines.length - 1 : P.i, first = Math.max(0, cur - P.max + 1);
    for (let j = first; j <= cur; j++) { const yy = bar + 10 + (j - first + 0.5) * lh, n = j < cur || done ? 1e9 : P.c; let col = 0;
      x.textAlign = 'right'; x.fillStyle = '#5a6ea3'; x.fillText(String(j + 1), gut - 8, yy); x.textAlign = 'left';
      for (const [s, c] of P.toks[j]) { if (col >= n) break; const part = col + s.length > n ? s.slice(0, n - col) : s; x.fillStyle = c; x.fillText(part, gut + col * cw, yy); col += s.length; }
      if (j === cur && (P.blink || P.wait === 0)) { x.fillStyle = P.col; x.fillRect(gut + Math.min(n, P.lines[j].length) * cw + 1, yy - fs * 0.58, cw * 0.62, fs * 1.12); } }
    if (P.prog >= 0) {   // 進み具合の棒（建て替えと同期する画面だけ）
      const bw = W - gut - 30, bh = Math.round(fs * 1.3), by = H - bh - 22, ok = P.prog >= 1;
      x.textAlign = 'left'; x.fillStyle = ok ? COL.ok : COL.txt; x.fillText(ok ? 'build 100% done' : `build ${Math.round(P.prog * 100)}%`, gut, by - fs * 0.8);
      x.fillStyle = 'rgba(30,48,100,0.95)'; x.beginPath(); x.roundRect(gut, by, bw, bh, 8); x.fill();
      x.fillStyle = ok ? COL.ok : P.col; x.beginPath(); x.roundRect(gut, by, Math.max(12, bw * P.prog), bh, 8); x.fill(); }
    P.tex.needsUpdate = true; };
  const syncTo = (P, u) => { if (u > 11.3) u = 0; let i = 0; for (let k = 0; k < SY.length; k++) if (u >= SY[k][0]) i = k;
    P.i = i; P.c = Math.round(SY[i][2].length * clamp((u - SY[i][0]) / (SY[i][1] - SY[i][0]))); P.blink ^= 1; P.wait = 1; P.prog = u < 3 || u > 11.1 ? -1 : clamp((u - 3) / 4.6); };
  let frameNo = 0;

  // 門のまわり: 縦長の画面ではロゴの上に大きな 1 枚、横長ではロゴの左右に 2 枚
  if (mobile) codePanel(g, 0, 23.6, 0.6, 0, 0.42, { w: 12.6, h: 8.4, cols: 33, title: 'reserve.ts', src: ['reserve', 'test'], c: '#66f2ff', beam: false, wall: true });
  else {
    codePanel(g, -17.2, 14.2, 0.5, 0.3, 0.1, { w: 8, h: 6, cols: 34, title: 'reserve.ts', src: ['reserve', 'test'], c: '#66f2ff', wall: true, beam: false });
    codePanel(g, 17.2, 14.6, -0.5, -0.3, 0.1, { w: 8, h: 6, cols: 34, title: 'terminal', src: ['test', 'agent'], c: '#ffa24a', wall: true, beam: false });
  }
  // 門をくぐった先の道ばた（低い目線で走るので、目の高さに立てる）
  // 縦長の画面では、左の奥に建て替えの見せ場が見えるので、2 枚とも右側へ置く
  { const a = mobile ? rp(34, 9.4 * sc) : rp(5, -11.6 * sc), b = rp(mobile ? 19.5 : 12, (mobile ? 8.5 : 9.8) * sc);
    codePanel(g, a[0], mobile ? 7.6 : 6.4, a[2], mobile ? -0.8 : 0.6, 0, { w: 6.2, h: 4.65, px: 448, cols: 33, title: 'App.tsx', src: ['app', 'build'], c: '#ffa24a' });
    codePanel(g, b[0], 7.3, b[2], -0.55, 0, { w: 6.2, h: 4.65, px: 448, cols: 33, title: 'build.ts', src: ['build', 'agent'], c: '#66f2ff' }); }

  // ================= 2. 古民家 → 最新の施設（下から上へ「建て替えの光」が走る） =================
  // 縦長の画面でも主役に見えるよう、大きく・背を高く。道の中心から 5 以上あくところまで道へ寄せる（角ごとに道との距離を測る）
  const HS = mobile ? 1.8 : 1.4, HRY = 0.55, HDS = mobile ? 52 : 50, WS = HS * sc, H = new THREE.Group(); H.rotation.y = HRY; H.scale.setScalar(HS); g.add(H);
  { const foot = [[8.5, -5.8], [8.5, -1.5], [8.5, 2.6], [8.5, 6.7], [5, 6.7], [1.9, 8.2], [-1.9, 8.2]], cs = Math.cos(HRY), sn = Math.sin(HRY), road = []; for (let d = HDS - 36; d <= HDS + 26; d++) road.push(rp(d, 0));
    for (let side = -10; side > -32; side -= 0.5) { const p = rp(HDS, side); H.position.set(p[0], 0, p[2]); let min = 1e9;
      for (const [x, z] of foot) { const wx = p[0] + (x * cs + z * sn) * HS, wz = p[2] + (-x * sn + z * cs) * HS; for (const r of road) min = Math.min(min, Math.hypot(wx - r[0], wz - r[2])); }
      if (min * sc >= 5.7) break; } }
  const B = 1.4, Y0 = B - 0.35, Y1 = 18.3;   // 土台の高さ、光の面が動く範囲
  const lamps = [], lamp = (m) => { lamps.push(m.isMeshStandardMaterial ? [m, 1, m.emissiveIntensity] : [m, 0, m.color.clone()]); return m; };   // 完成のときに「点灯」する材質
  let litNow = -1; const setLit = (k) => { if (k === litNow) return; litNow = k; const q = 0.2 + 0.8 * k; for (const [m, e, b] of lamps) { if (e) m.emissiveIntensity = b * q; else m.color.copy(b).multiplyScalar(q); } };
  const solT = cv(64, 64, (x) => { x.fillStyle = '#10286a'; x.fillRect(0, 0, 64, 64); x.strokeStyle = '#7fb4ff'; x.lineWidth = 2; for (let i = 0; i <= 64; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 64); x.moveTo(0, i); x.lineTo(64, i); x.stroke(); } }); solT.wrapS = solT.wrapT = THREE.RepeatWrapping; solT.repeat.set(3, 2);
  const pOld = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pNew = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);   // 光の面より上＝古民家、下＝新しい建物
  const cm = (P, c, o = {}) => { const { tex, ...r } = o; const map = tex ? T(...tex) : null; return new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, map, clippingPlanes: [P], clipShadows: true, ...r }); };
  const cb = (P, c, o = {}) => new THREE.MeshBasicMaterial({ color: c, clippingPlanes: [P], ...o });
  // 土台（基板の台。ここだけは建て替わらない）
  put(H, rbox(16.2, B, 12, 0.2), M(0xffffff, { tex: ['circuit', 4, 2], lit: 0.55, roughness: 0.5 }), 0, B / 2, 0.4);
  for (const s of [-1, 1]) { put(H, box(16.3, 0.14, 0.14), Gl(CY), 0, B + 0.02, 0.4 + s * 6); put(H, box(0.14, 0.14, 12), Gl(CY), s * 8.1, B + 0.02, 0.4); }
  put(H, box(3.2, 0.45, 1.2), M(0x8a93b0, { roughness: 0.5, metalness: 0.5 }), 0, 0.25, 7.2); put(H, box(3.2, 0.9, 0.7), M(0x8a93b0, { roughness: 0.5, metalness: 0.5 }), 0, 0.45, 6.9);

  // ---- 古民家（ぼろぼろ）----
  { const oPl = cm(pOld, 0xa39780, { tex: ['plaster', 3, 1], roughness: 1 }), oWd = cm(pOld, 0x5c4838, { tex: ['wood', 3, 1], roughness: 0.95 }), oWl = cm(pOld, 0x9a8262, { tex: ['wood', 1, 1], roughness: 0.95 });
    const oTh = cm(pOld, 0x9a8c6c, { tex: ['kayabuki', 3, 2], roughness: 1, side: THREE.DoubleSide }), oTd = cm(pOld, 0x5e5440, { tex: ['kayabuki', 2, 1], roughness: 1 }), oSh = cm(pOld, 0xcbbf9f, { tex: ['shoji', 1, 1], roughness: 0.9 });
    const oDk = cm(pOld, 0x120e0a, { roughness: 1 }), oMs = cm(pOld, 0x5d7a3c, { tex: ['leaves', 1, 1], roughness: 1 }), oTp = cm(pOld, 0x2f6ad8, { roughness: 0.7 });
    put(H, box(12, 3.3, 7.6), oPl, 0, B + 1.65, 0); put(H, box(12.12, 1.15, 7.72), oWd, 0, B + 0.58, 0); put(H, box(12.3, 0.36, 7.9), oWd, 0, B + 3.2, 0);
    // かたむいた柱
    [-6, -3.6, -1.2, 1.2, 3.6, 6].forEach((x, k) => { const l = (k % 2 ? 0.14 : -0.1); beam(H, oWd, [x, B, 3.86], [x + l, B + 3.3, 3.86], 0.34, 0.2); });
    for (const z of [-2, 1.2]) beam(H, oWd, [6.06, B, z], [6.06, B + 3.3, z + 0.12], 0.3, 0.2);
    // 玄関（まっ暗な口と、外れかけた戸）
    put(H, box(2.1, 2.7, 0.1), oDk, 0, B + 1.35, 3.82); put(H, box(1.15, 2.5, 0.09), oWd, -0.75, B + 1.28, 4.02, [0, 0.35, 0.07]);
    // 障子: やぶれた穴、ずり落ちた1枚、板を打ちつけた1枚
    [[-4.8, 0, 0], [-2.4, 0.03, -0.05], [4.8, -0.13, -0.28]].forEach(([x, rz, dy], k) => { put(H, box(2.04, 2.3, 0.07), oSh, x, B + 1.6 + dy, 3.88, [0, 0, rz]);
      for (let j = 0; j < 3; j++) put(H, box(0.34 + rnd() * 0.4, 0.3 + rnd() * 0.4, 0.03), oDk, x - 0.6 + j * 0.6 + rnd() * 0.2, B + 0.9 + ((j + k) % 3) * 0.6 + dy, 3.93, [0, 0, rnd() * 1.2]); });
    put(H, box(2.04, 2.3, 0.06), oDk, 2.4, B + 1.6, 3.87); [[0.5, 0.5], [-0.42, -0.1], [0.12, -0.7], [-0.6, 0.72]].forEach(([rz, dy]) => put(H, box(2.5, 0.34, 0.08), oWl, 2.4, B + 1.6 + dy, 3.96, [0, 0, rz]));
    // 道の側の壁: 割れた窓と、つぎはぎの板、つっかえ棒
    put(H, box(0.08, 1.5, 2.2), oDk, 6.03, B + 2, -0.4); [[0.4, 0.3], [-0.5, -0.2]].forEach(([r, dy]) => put(H, box(0.08, 0.3, 2.7), oWl, 6.09, B + 2 + dy, -0.4, [r, 0, 0]));
    [[2.4, 1.2, 0.2], [2.9, 2.3, -0.3], [-2.6, 1.4, 0.15]].forEach(([z, y, r]) => put(H, box(0.07, 0.9, 1.3), oWl, 6.08, B + y, z, [r, 0, 0]));
    beam(H, oWd, [7.7, B, 1.6], [6.2, B + 3, 1.3], 0.26); beam(H, oWd, [-7.6, B, -1.2], [-6.2, B + 2.9, -1], 0.26); beam(H, oWd, [-3.8, B, 6.3], [-3.5, B + 3.2, 4.3], 0.24);
    // 縁側（板が 1 枚落ちている）
    put(H, box(5.2, 0.22, 1.3), oWd, -3.8, B + 0.42, 4.65, [0, 0, 0.02]); put(H, box(4.6, 0.22, 1.3), oWd, 3.9, B + 0.3, 4.65, [0.1, 0, -0.06]); for (const x of [-6, -1.6, 1.6, 6]) put(H, box(0.26, 0.4, 0.26), oWd, x, B + 0.2, 5.1);
    // かやぶき屋根: 棟がたわみ、軒が波うつ
    const RB = 7.7, DB = 5.5, RT = 3.3, DT = 0.3, RH = 6.3, RY = B + 3.25, L = (a, b, k) => a + (b - a) * k;
    const roofY = (x, z, v) => v * RH - 0.85 * v * Math.exp(-x * x / 5) - 0.16 * Math.sin(x * 1.9 + z * 1.3) * (1 - v * 0.6) - (x > 2.4 ? 0.3 * v : 0);
    { const pos = [], uv = [], idx = [], NX = 14, NV = 5;
      const face = (fn) => { const b = pos.length / 3; for (let j = 0; j <= NV; j++) for (let i = 0; i <= NX; i++) { const u = i / NX, v = j / NV, q = fn(u, v); pos.push(q[0], roofY(q[0], q[1], v), q[1]); uv.push(u * 3, v * 1.6); }
        for (let j = 0; j < NV; j++) for (let i = 0; i < NX; i++) { const a = b + j * (NX + 1) + i, c = a + NX + 1; idx.push(a, a + 1, c, a + 1, c + 1, c); } };
      face((u, v) => [L(L(-RB, RB, u), L(-RT, RT, u), v), L(DB, DT, v)]); face((u, v) => [L(L(RB, -RB, u), L(RT, -RT, u), v), -L(DB, DT, v)]);
      face((u, v) => [L(RB, RT, v), L(L(DB, -DB, u), L(DT, -DT, u), v)]); face((u, v) => [-L(RB, RT, v), L(L(-DB, DB, u), L(-DT, DT, u), v)]);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
      put(H, geo, oTh, 0, RY, 0); }
    put(H, box(RB * 2 - 0.5, 0.5, DB * 2 - 0.5), oTd, 0, RY - 0.2, 0);
    put(H, tube([-3.7, -2.4, -1.2, 0, 1.2, 2.4, 3.7].map((x) => [x, RY + roofY(x, 0, 1) + 0.1, 0]), 0.52, 14, 8), oTd);
    for (const x of [-3, -1, 1.2, 3.1]) for (const s of [-1, 1]) beam(H, oWd, [x, RY + roofY(x, 0, 1) + 0.9, s * -0.5], [x + 0.1, RY + roofY(x, 0, 1) - 0.3, s * 0.9], 0.16);
    // 屋根のこけ・あいた穴・青いシート
    const on = (x, v) => [x, RY + roofY(x, L(DB, DT, v), v) + 0.06, L(DB, DT, v)], SL = Math.atan2(RH, DB - DT);
    [[-5, 0.25, 1.5], [-2.2, 0.62, 1.1], [1.4, 0.2, 1.7], [4.4, 0.5, 1.2], [-0.4, 0.8, 0.9]].forEach(([x, v, s]) => { const m = put(H, ball(1, 8), oMs, ...on(x, v), [SL, 0, 0]); m.scale.set(s * 1.2, 0.14, s * 0.7); });
    put(H, box(1.9, 0.08, 1.5), oDk, ...on(-3.6, 0.42), [SL, 0, 0.2]); put(H, box(2.5, 0.07, 2), oTp, ...on(2.9, 0.5), [SL, 0, -0.12]); for (const d of [-1, 1]) put(H, box(0.14, 0.14, 2.3), oWl, on(2.9, 0.5)[0] + d * 0.9, on(2.9, 0.5)[1] + 0.08, on(2.9, 0.5)[2], [SL, 0, -0.12]);
    // 枯れ木（道の側の角。ぼろ家の影絵をはっきりさせる）
    { const t = [6.9, B, 5.5]; beam(H, oWd, t, [7.3, B + 4.2, 5.2], 0.55, 0.5); beam(H, oWd, [7.3, B + 4.2, 5.2], [6.7, B + 7.6, 5.5], 0.36, 0.34);
      [[[7.2, 3.4, 5.2], [8.9, 5.6, 4.6]], [[7.3, 4.6, 5.2], [5.4, 6.6, 5.9]], [[6.9, 6.2, 5.4], [8.2, 8.6, 5.9]], [[6.7, 7.4, 5.5], [5.8, 9.6, 5]], [[8.9, 5.6, 4.6], [9.6, 7.2, 4.9]], [[5.4, 6.6, 5.9], [4.6, 8, 5.6]]].forEach(([a, b]) => beam(H, oWd, [a[0], B + a[1], a[2]], [b[0], B + b[1], b[2]], 0.2)); }
    // 足もとの雑草
    for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, m = put(H, new THREE.ConeGeometry(0.28, 0.9 + rnd() * 0.7, 5), oMs, Math.cos(a) * 7.2 + rnd() - 0.5, B + 0.4, Math.sin(a) * 4.9 + 0.4); m.rotation.z = (rnd() - 0.5) * 0.6; }
  }

  // ---- 新しい建物（白い壁・ガラス・太陽光パネル・サーバー・大きな画面・LED のふち）----
  const holo = new THREE.Group(); H.add(holo);   // 完成予想の線画（光の面より上にだけ出る）
  { const nWh = cm(pNew, 0xf3f6fb, { roughness: 0.38, metalness: 0.1 }), nDk = cm(pNew, 0x1b2236, { roughness: 0.35, metalness: 0.7 }), nOr = cm(pNew, 0xff8a3c, { roughness: 0.4, metalness: 0.3 });
    const nGl = lamp(cm(pNew, 0x8fd8ff, { roughness: 0.08, metalness: 0.4, emissive: 0x1f7fd0, emissiveIntensity: 0.9 }));
    const nSv = cm(pNew, 0xffffff, { tex: ['server', 2, 1], roughness: 0.5 }); nSv.emissive = new THREE.Color(0xffffff); nSv.emissiveMap = nSv.map; nSv.emissiveIntensity = 0.95; lamp(nSv);
    const nSo = new THREE.MeshStandardMaterial({ map: solT, roughness: 0.15, metalness: 0.6, emissive: 0x1a4ac0, emissiveIntensity: 0.5, clippingPlanes: [pNew], clipShadows: true }); lamp(nSo);
    const scrT = cv(256, 96, (x) => { x.fillStyle = '#061233'; x.fillRect(0, 0, 256, 96); x.strokeStyle = '#66f2ff'; x.lineWidth = 4; x.beginPath(); [[10, 70], [45, 52], [80, 60], [118, 30], [150, 38], [186, 14]].forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke();
      [[204, 40, '#ffa24a'], [220, 58, '#66f2ff'], [236, 74, '#6dff9c']].forEach(([a, h, c]) => { x.fillStyle = c; x.fillRect(a, 88 - h, 11, h); }); x.fillStyle = '#6dff9c'; x.font = `700 17px ${MONO}`; x.fillText('[ok] online', 10, 90); });
    const nSc = lamp(cb(pNew, 0xffffff, { map: scrT, toneMapped: false })), nL = lamp(cb(pNew, 0x7af4ff)), nLo = lamp(cb(pNew, 0xffb060));
    const hl = new THREE.LineBasicMaterial({ color: 0x9ff6ff, transparent: true, opacity: 0.9, clippingPlanes: [pOld] }), hf = new THREE.MeshBasicMaterial({ color: 0x39c8ff, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, clippingPlanes: [pOld] });
    const ghost = (w, h, d, x, y, z) => { const q = box(w, h, d), e = new THREE.LineSegments(new THREE.EdgesGeometry(q), hl); e.position.set(x, y, z); holo.add(e); const f = new THREE.Mesh(q, hf); f.position.set(x, y, z); holo.add(f); };
    holo.userData.m = [hl, hf];
    // 1 階: 白い箱・ガラスの正面・光る入口・サーバーの見える窓
    put(H, rbox(12.4, 4.2, 7.8, 0.25), nWh, 0, B + 2.1, 0); ghost(12.4, 4.2, 7.8, 0, B + 2.1, 0);
    put(H, box(7.6, 3, 0.14), nGl, -1.9, B + 1.95, 3.9); for (let k = 0; k < 5; k++) put(H, box(0.12, 3, 0.2), nDk, -5.7 + k * 1.9, B + 1.95, 3.93); put(H, box(7.7, 0.14, 0.2), nDk, -1.9, B + 2.6, 3.93);
    put(H, box(1.7, 2.5, 0.2), lamp(cb(pNew, 0xfff3d0)), -0.95, B + 1.3, 3.95); put(H, box(3, 0.16, 1.5), nOr, -0.95, B + 2.95, 4.6);
    put(H, box(3.3, 3, 0.14), nSv, 4.2, B + 1.95, 3.9); put(H, box(3.5, 0.14, 0.2), nL, 4.2, B + 3.52, 3.93);
    put(H, box(0.14, 2.2, 4.6), nGl, 6.2, B + 2.3, -0.2); put(H, box(0.16, 0.5, 5), nOr, 6.22, B + 0.5, -0.2);
    for (const s of [-1, 1]) { put(H, box(12.7, 0.3, 0.3), nL, 0, B + 4.22, s * 3.92); put(H, box(0.3, 0.3, 8), nL, s * 6.22, B + 4.22, 0); for (const t of [-1, 1]) put(H, box(0.24, 4.2, 0.24), nL, s * 6.2, B + 2.1, t * 3.9); }
    // 2 階: ガラスの箱と、正面の大きな画面、屋根の光るふち
    put(H, rbox(7.4, 2.7, 6.2, 0.2), nGl, -2.2, B + 5.6, 0.2); ghost(7.4, 2.7, 6.2, -2.2, B + 5.6, 0.2); put(H, box(8, 0.3, 6.8), nDk, -2.2, B + 7.1, 0.2); put(H, box(7.7, 0.3, 6.5), nDk, -2.2, B + 4.3, 0.2);
    put(H, box(5.8, 2, 0.12), nSc, -2.2, B + 5.65, 3.34); put(H, box(6.1, 2.3, 0.08), nDk, -2.2, B + 5.65, 3.3);
    for (const s of [-1, 1]) { put(H, box(8.2, 0.26, 0.26), nLo, -2.2, B + 7.28, 0.2 + s * 3.4); put(H, box(0.26, 0.26, 7), nLo, -2.2 + s * 4, B + 7.28, 0.2); }
    // 3 階: 白い塔とガラス、屋根の光るふち（縦長の画面で映えるよう、背を高くする）
    put(H, rbox(4.6, 3, 4.8, 0.2), nWh, -3.6, B + 8.75, 0.2); ghost(4.6, 3, 4.8, -3.6, B + 8.75, 0.2); put(H, box(3.7, 1.9, 0.12), nGl, -3.6, B + 8.8, 2.62); put(H, box(0.12, 1.9, 3.6), nGl, -1.28, B + 8.8, 0.2);
    for (const s of [-1, 1]) { put(H, box(4.9, 0.24, 0.24), nL, -3.6, B + 10.3, 0.2 + s * 2.42); put(H, box(0.24, 0.24, 5.08), nL, -3.6 + s * 2.33, B + 10.3, 0.2); for (const t of [-1, 1]) put(H, box(0.2, 3, 0.2), nL, -3.6 + s * 2.3, B + 8.75, 0.2 + t * 2.4); }
    // 屋根: 太陽光パネル（3 階の上に 2 枚、2 階の上に 1 枚、1 階の上に 2 枚）
    for (const x of [-4.7, -2.5]) { put(H, box(2, 0.1, 4.2), nSo, x, B + 10.78, 0.2, [0, 0, 0.22]); put(H, box(0.14, 0.4, 3.6), nDk, x - 0.45, B + 10.5, 0.2); } ghost(4.5, 0.6, 4.3, -3.6, B + 10.75, 0.2);
    put(H, box(2.2, 0.1, 4.6), nSo, 0.2, B + 7.75, 0.2, [0, 0, 0.22]); put(H, box(0.14, 0.5, 4), nDk, -0.3, B + 7.45, 0.2);
    for (const z of [1.7, -1.6]) { put(H, box(3.6, 0.1, 2.3), nSo, 4.1, B + 4.85, z, [0.4, 0, 0]); put(H, box(3.2, 0.5, 0.14), nDk, 4.1, B + 4.5, z - 0.5); }
    // アンテナと皿、ロボットアーム
    rod(H, nWh, [1.1, B + 7.2, -2.4], [1.1, B + 15.6, -2.4], 0.16, 0.07); ghost(0.3, 8.4, 0.3, 1.1, B + 11.4, -2.4); put(H, ball(0.3, 8), lamp(cb(pNew, 0xff5a5a)), 1.1, B + 15.75, -2.4); for (const y of [10.4, 12.2, 13.8]) put(H, box(1.9 - (y - 10) * 0.25, 0.12, 0.12), nWh, 1.1, B + y, -2.4);
    put(H, new THREE.SphereGeometry(1.1, 20, 8, 0, Math.PI * 2, 0, 1.05), nWh, 0.2, B + 8.5, -2.2, [-1.9, 0, 0.5]).material.side = THREE.FrontSide; rod(H, nDk, [0.6, B + 7.2, -2.3], [0.3, B + 8.2, -2.25], 0.1);
    { const ax = 7.5, az = 3.6; put(H, cyl(0.6, 0.75, 0.6, 14), nDk, ax, B + 0.3, az); put(H, ball(0.36, 10), nDk, ax, B + 0.9, az); rod(H, nOr, [ax, B + 0.9, az], [ax - 0.9, B + 3.1, az + 0.3], 0.22, 0.2); put(H, ball(0.3, 10), nDk, ax - 0.9, B + 3.1, az + 0.3); rod(H, nOr, [ax - 0.9, B + 3.1, az + 0.3], [ax - 2.2, B + 2.5, az + 1.2], 0.17, 0.15); put(H, ball(0.22, 8), nL, ax - 2.2, B + 2.5, az + 1.2); }
  }

  // ---- 光の面（建て替えの走査）: 格子の板・ふちの枠・火花 ----
  const scan = new THREE.Group(); H.add(scan);
  { const gridT = cv(128, 128, (x) => { x.fillStyle = 'rgba(40,160,255,0.25)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(190,250,255,0.95)'; x.lineWidth = 3; for (let i = 0; i <= 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 128); x.moveTo(0, i); x.lineTo(128, i); x.stroke(); } }); gridT.wrapS = gridT.wrapT = THREE.RepeatWrapping; gridT.repeat.set(8, 6);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(15.8, 11.4), new THREE.MeshBasicMaterial({ map: gridT, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); plate.rotation.x = -Math.PI / 2; scan.add(plate);
    const fr = new THREE.MeshBasicMaterial({ color: 0xd8fdff, toneMapped: false });
    for (const s of [-1, 1]) { scan.add(at(new THREE.Mesh(box(16.2, 0.36, 0.36), fr), 0, 0, s * 5.75)); scan.add(at(new THREE.Mesh(box(0.36, 0.36, 11.86), fr), s * 7.95, 0, 0)); }
    // 光の幕（走査の線から上へ消えていく帯。横から見ても分かる）
    const curT = cv(4, 64, (x) => { const gr = x.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 64); });
    const curM = new THREE.MeshBasicMaterial({ map: curT, color: 0x7fe9ff, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    for (const s of [-1, 1]) { scan.add(at(new THREE.Mesh(new THREE.PlaneGeometry(15.9, 2.6), curM), 0, 1.3, s * 5.75)); const m = at(new THREE.Mesh(new THREE.PlaneGeometry(11.5, 2.6), curM), s * 7.95, 1.3, 0); m.rotation.y = Math.PI / 2; scan.add(m); }
    const N = 44, sp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const t = rnd() * 4, k = t % 1 * 2 - 1, e = Math.floor(t); sp.set([e < 2 ? k * 7.95 : (e === 2 ? -7.95 : 7.95), (rnd() - 0.5) * 1.2, e < 2 ? (e ? 5.75 : -5.75) : k * 5.75], i * 3); }
    const pts = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(sp, 3)), new THREE.PointsMaterial({ map: glowTex, color: 0xcffaff, size: 1.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pts.frustumCulled = false; scan.add(pts); scan.userData.pts = pts;
    scan.position.z = 0.1; keep(scan); }
  // 四すみの光の柱（走査のあいだだけ）
  const posts = new THREE.Group(); H.add(posts); for (const sx of [-1, 1]) for (const sz of [-1, 1]) pillar(posts, sx * 7.95, B, 0.1 + sz * 5.75, 0.22, 19, 0x9ff6ff, 0.85, 0.06);
  // 下見の線（建て替えの前に、古民家を上下になぞる だいだいの枠）
  const survey = new THREE.Group(); H.add(survey); keep(survey);
  { for (const s of [-1, 1]) { put(survey, box(16.4, 0.22, 0.22), Gl(OR), 0, 0, 0.3 + s * 5.9); put(survey, box(0.22, 0.22, 12), Gl(OR), s * 8.1, 0, 0.3); }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 11.8), Ad(OR, 0.16)); m.rotation.x = -Math.PI / 2; m.position.z = 0.3; survey.add(m); }

  // ---- 足場（下から組み上がる。建て替えのあいだだけ）と、クレーン ----
  const pScaf = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), SH = 13.4;
  // 格子の絵（柱・床板・すじかい）。すきまは透明にして、板 1 枚で骨組みに見せる
  const lattice = (pole, deck, brace, lw, rx = 1, ry = 1) => { const t = cv(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.strokeStyle = brace; x.lineWidth = lw * 0.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(128, 128); x.moveTo(128, 0); x.lineTo(0, 128); x.stroke(); x.fillStyle = pole; x.fillRect(0, 0, lw, 128); x.fillRect(128 - lw, 0, lw, 128); x.fillStyle = deck; x.fillRect(0, 0, 128, lw); x.fillRect(0, 128 - lw, 128, lw); });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
  { const sm = new THREE.MeshBasicMaterial({ map: lattice('#dfe8f8', '#ffb45e', '#7f97c4', 8), alphaTest: 0.5, side: THREE.DoubleSide, clippingPlanes: [pScaf] });
    const wall = (w, x, z, ry) => { const q = new THREE.PlaneGeometry(w, SH), uv = q.attributes.uv, n = Math.round(w / 2.6); for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * n, uv.getY(i) * 5); const m = new THREE.Mesh(q, sm); m.position.set(x, B + SH / 2, z); m.rotation.y = ry; H.add(m); };
    wall(15.8, 0, 5.6, 0); wall(15.8, 0, -4.9, 0); wall(10.5, 7.9, 0.35, Math.PI / 2); wall(10.5, -7.9, 0.35, Math.PI / 2); }
  // クレーン: 建物のうしろに立ち、腕が回って屋根の部品（太陽光パネル）を塔の上へ下ろす
  const CX = 4.6, CZ = -6.5, JY = 21.4, JR = Math.hypot(-3.6 - CX, 0.2 - CZ), JA = -Math.atan2(0.2 - CZ, -3.6 - CX), JP = JA + 1.4, LH = 18.4, LL = B + 10.78;
  const jib = new THREE.Group(), hook = new THREE.Group(), load = new THREE.Group(); jib.position.set(CX, 0, CZ); H.add(jib); keep(jib); hook.position.set(JR, 0, 0); jib.add(hook); keep(hook); hook.add(load); load.rotation.y = -JA;
  { const yl = new THREE.MeshStandardMaterial({ color: 0xf6b81c, roughness: 0.55, emissive: 0x6a4600 }), lt = (rx, ry) => new THREE.MeshBasicMaterial({ map: lattice('#ffcf2e', '#ffcf2e', '#f0a214', 17, rx, ry), alphaTest: 0.5, side: THREE.DoubleSide });
    put(H, box(2.8, 0.9, 2.8), DARK, CX, 0.45, CZ); put(H, box(1.1, JY, 1.1), lt(1, 18), CX, JY / 2 + 0.7, CZ);
    put(jib, box(1.7, 1.2, 1.7), yl, 0, JY + 0.9, 0); put(jib, box(1.3, 1.3, 1.2), M(0x9fdcff, { roughness: 0.2, metalness: 0.3 }), 0.3, JY - 0.2, 1.3);
    put(jib, box(14.4, 1, 1), lt(13, 1), 7, JY + 1.3, 0); put(jib, box(5, 0.9, 0.9), lt(5, 1), -3.2, JY + 1.3, 0); put(jib, box(1.8, 1.7, 1.5), DARK, -4.9, JY + 0.7, 0);
    put(jib, box(0.55, 3.4, 0.55), yl, 0, JY + 3.2, 0); rod(jib, yl, [0, JY + 4.8, 0], [11, JY + 1.9, 0], 0.08); rod(jib, yl, [0, JY + 4.8, 0], [-5, JY + 1.9, 0], 0.08);
    put(jib, box(1, 0.5, 1.2), DARK, JR, JY + 0.6, 0); put(jib, ball(0.28, 8), Gl(0xff5a5a), 14, JY + 2, 0); put(jib, ball(0.28, 8), Gl(0xff5a5a), 0, JY + 5, 0);
    hook.userData.cable = put(hook, cyl(0.07, 0.07, 1, 6), new THREE.MeshBasicMaterial({ color: 0xdfe8f8 })); hook.userData.block = put(hook, box(0.6, 0.5, 0.6), yl);
    // つり荷: 太陽光パネルの屋根（ふちが光る）
    put(load, box(4.5, 0.16, 4.3), new THREE.MeshStandardMaterial({ map: solT, roughness: 0.2, metalness: 0.5, emissive: 0x2a5cd8, emissiveIntensity: 0.8 }), 0, 0, 0);
    for (const s of [-1, 1]) { put(load, box(4.7, 0.2, 0.2), Gl(CY), 0, 0, s * 2.2); put(load, box(0.2, 0.2, 4.6), Gl(CY), s * 2.3, 0, 0); for (const t of [-1, 1]) rod(load, STEEL, [0, 1.7, 0], [s * 2.1, 0.1, t * 2], 0.04); } }

  // ドローン 3 機: 画面のところから光る部材を運んで、建てている高さへ届ける
  const drones = [0, 1, 2].map(() => { const d = new THREE.Group(); H.add(d); keep(d); d.scale.setScalar(1.35);
    put(d, rbox(1.1, 0.32, 1.1, 0.1), WHITE); put(d, ball(0.22, 8), Gl(CY), 0, -0.2, 0.32); for (const a of [0.785, 2.356, 3.927, 5.498]) { const x = Math.cos(a) * 1, z = Math.sin(a) * 1; rod(d, STEEL, [0, 0.05, 0], [x, 0.12, z], 0.05); put(d, cyl(0.55, 0.55, 0.03, 12), Ad(CY, 0.45), x, 0.2, z); }
    d.userData.c = put(d, box(1.7, 0.1, 1.2), new THREE.MeshBasicMaterial({ color: 0xbff8ff, toneMapped: false }), 0, -0.8, 0); return d; });
  // 溶接の火花（ドローンが部材を付ける所）と、完成の瞬間のひらめき
  const sprM = (c) => new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const weldM = sprM(0xffd9a0), weld = drones.map(() => { const sp = new THREE.Sprite(weldM); sp.visible = false; H.add(sp); return sp; });
  const flash = new THREE.Sprite(sprM(0xdffcff)); flash.position.set(-1, B + 7, 3); flash.visible = false; H.add(flash);
  // 完成したときだけ出るもの: 窓あかりのにじみ・空へのびる光・合格の札
  const done = new THREE.Group(); H.add(done); keep(done);
  [[-1.9, B + 2, 4.6, 10, CY], [4.2, B + 2, 4.6, 9.6, 0x9ff6ff], [-2.2, B + 5.6, 4, 10, CY], [6.8, B + 2.3, 0, 9.6, CY], [-3.6, B + 8.8, 3.2, 9.6, CY], [-3.6, B + 12.4, 0.2, 13, 0x6aa8ff]].forEach(([x, y, z, s, c]) => glow(done, x, y, z, s, c, 0.7));
  pillar(done, -3.6, B + 10.6, 0.2, 1.5, 22, 0x9ff6ff, 0.5, 0.2); pillar(done, 4.2, B + 4.4, 0, 1.1, 14, 0xffc890, 0.32, 0.15);
  putSign(done, '[ok]', 3.6, B + 10.4, 2.4, { h: 4.4, color: '#8dffb4', glow: '#22e07a', font: `700 190px ${MONO}` });

  // 家のそばの大きな画面（建て替えと同期して打たれ、ここから文字が建物へ流れこむ）。縦長の画面では家の真上、横長では左どなり
  const PP = mobile ? [-2.4, 22.4, 3.6] : [-12.8, 13.6, 7];
  codePanel(H, PP[0], PP[1], PP[2], mobile ? -0.2 : 0.05, mobile ? 0.16 : 0, { w: mobile ? 11.6 : 10, h: mobile ? 8 : 6.9, cols: 29, title: 'renovate.ts', src: ['sync'], c: '#66f2ff', sync: 1, beam: false });

  // ================= 3. サーバーの列・光るケーブル =================
  const ledC = document.createElement('canvas'); ledC.width = 16; ledC.height = 64; const ledX = ledC.getContext('2d'), ledT = new THREE.CanvasTexture(ledC); ledT.colorSpace = THREE.SRGBColorSpace; ledT.magFilter = THREE.NearestFilter; ledT.minFilter = THREE.NearestFilter; ledT.generateMipmaps = false;
  const ledDraw = () => { ledX.fillStyle = '#060a18'; ledX.fillRect(0, 0, 16, 64); for (let r = 0; r < 16; r++) for (let c = 0; c < 3; c++) { const k = rnd(); if (k < 0.3) continue; ledX.fillStyle = k < 0.72 ? '#5dff9a' : k < 0.9 ? '#66f2ff' : '#ffa24a'; ledX.fillRect(2 + c * 5, 1 + r * 4, 3, 2); } ledT.needsUpdate = true; }; ledDraw();
  const ledM = new THREE.MeshBasicMaterial({ map: ledT, toneMapped: false }), srvM = M(0xffffff, { tex: ['server', 1, 2], lit: 0.85, roughness: 0.5 });
  const rack = (parent, x, z, ry, h, c = CY) => { const R = new THREE.Group(); R.position.set(x, 0, z); R.rotation.y = ry; parent.add(R);
    put(R, box(2.2, h, 1.7), DARK, 0, h / 2, 0); put(R, box(1.3, h - 0.6, 0.06), srvM, -0.3, h / 2, 0.86); put(R, new THREE.PlaneGeometry(0.42, h - 0.8), ledM, 0.74, h / 2, 0.9); put(R, box(2.3, 0.16, 1.8), Gl(c), 0, h + 0.08, 0); };
  [[-16, -1.5, 5.2], [-18.6, -2.3, 6.6], [-21.2, -3.1, 5.6]].forEach(([x, z, h]) => rack(g, x, z, 0.3, h, OR)); [[16, -2.5, 5.6], [18.6, -3.3, 6.8], [21.2, -4.1, 5]].forEach(([x, z, h]) => rack(g, x, z, -0.3, h, CY));
  [[-11.3, 5.4, 4.8], [-12, 2.7, 6.4], [-11.3, 0, 5.4]].forEach(([x, z, h]) => rack(H, x, z, 0.25, h, CY));
  // ケーブル: サーバーから道ぞいに家へ（水色）、右の列から先の浮島へ（だいだい）。光の粒が走る
  const cable = (pts, c, n, spd) => { const cu = new THREE.CatmullRomCurve3(pts.map(V3)); put(g, new THREE.TubeGeometry(cu, 90, 0.13, 6), Gl(c)); put(g, new THREE.TubeGeometry(cu, 90, 0.34, 6), Ad(c, 0.18)); if (!reduce) for (let k = 0; k < n; k++) anim(glow(g, 0, 0, 0, 2.4, 0xffffff, 0.95), { along: cu, sp: spd, ph: k / n / spd }); };
  { const hp = H.position, f = [hp.x + Math.sin(HRY) * 8.3 * HS, 0.22, hp.z + Math.cos(HRY) * 8.3 * HS];
    cable([[-16, 0.22, -0.2], [-10, 0.22, -7.5], rp(8, -5 * sc, 0.22), rp(18, -5 * sc, 0.22), rp(HDS - 20, -5.2 * sc, 0.22), f], 0x39c8ff, mobile ? 4 : 6, 0.07);
    cable([[16, 0.22, -1.2], [10, 0.22, -8], rp(9, 5 * sc, 0.22), rp(22, 5 * sc, 0.22), rp(36, 5 * sc, 0.22), rp(50, 5 * sc, 0.22), rp(60, 5.4 * sc, 0.22)], 0xff9a4a, mobile ? 3 : 5, 0.06); }

  // ================= 4. 流れる文字（画面 → 建てているもの） =================
  const glyphM = ['{', '}', '<>', '=>', '01', 'if', '()', ';'].map((s, k) => new THREE.SpriteMaterial({ map: cv(64, 64, (x) => { x.font = `700 ${s.length > 1 ? 34 : 46}px ${MONO}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = '#ffffff'; x.shadowBlur = 8; x.fillStyle = '#ffffff'; x.fillText(s, 32, 34); }), color: [0x8ff4ff, 0xffb86b, 0xffffff, 0x8dffb4][k % 4], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const streams = [];
  const stream = (parent, a, b, n, size, toScan) => { for (let k = 0; k < n; k++) { const sp = new THREE.Sprite(glyphM[(streams.length * 3 + k) % glyphM.length]); parent.add(sp);
    const q = { sp, a, b: [b[0] + (rnd() - 0.5) * 9, b[1] + (rnd() - 0.5) * 2, b[2] + (rnd() - 0.5) * 5], m: [(a[0] + b[0]) / 2 + (rnd() - 0.5) * 3, Math.max(a[1], b[1]) + 2 + rnd() * 3, (a[2] + b[2]) / 2 + (rnd() - 0.5) * 3], ph: k / n + rnd() * 0.05, v: 0.2 + rnd() * 0.08, size, toScan };
    streams.push(q); } };
  const place = (q, t, ys) => { const u = 1 - t, by = q.toScan ? ys : q.b[1]; q.sp.position.set(u * u * q.a[0] + 2 * u * t * q.m[0] + t * t * q.b[0], u * u * q.a[1] + 2 * u * t * q.m[1] + t * t * by, u * u * q.a[2] + 2 * u * t * q.m[2] + t * t * q.b[2]); q.sp.scale.setScalar(q.size * (0.25 + Math.sin(t * Math.PI) * 0.75)); };
  stream(H, [PP[0], PP[1] - 2, PP[2]], [-0.5, 6, 0.6], 10, 1.9, 1); stream(H, [-11.6, 6, 2.8], [0, 6, 0], mobile ? 4 : 6, 1.5, 1);
  { const hp = H.position, n0 = streams.length; stream(g, mobile ? [-5, 22, 0] : [-17.2, 14, 0.5], [hp.x - 3, 10 * HS, hp.z + 6], 8, 2.2, 0); for (let k = n0; k < streams.length; k++) { const q = streams[k]; q.m = [-11 - rnd() * 3, 19 + rnd() * 4, hp.z * 0.5]; q.v = 0.07 + rnd() * 0.02; } }
  stream(g, mobile ? [5, 22, 0] : [17.2, 14.6, -0.5], [18.6, 6.5, -3], 5, 1.5, 0);

  // ================= 動き =================
  // 12 秒でひとまわり: ぼろ家と下見 → 足場が上がりクレーンが回る → 光の面が上がって建て替わる（ドローン・火花・流れる文字）→ ぱっと点灯 → そのまま見せる → さっと戻る
  const setScan = (p) => { const yl = Y0 + (Y1 - Y0) * p; pOld.constant = -yl * WS; pNew.constant = yl * WS; scan.position.y = yl; return yl; };
  const PER = 12, T1 = 1.6, T2 = 3, T3 = 7.6, T5 = 11.1, ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
  const DT = [[5.7, 5, B + 4.6], [7.5, -1.2, B + 4.6], [-5.3, 5, B + 10.6]], DA = [PP[0] + 1, PP[1] - 4.6, PP[2] + 0.5], hm = holo.userData.m, rope = hook.userData.cable, block = hook.userData.block;   // ドローンの届け先（x, z, いちばん上）と出発点
  let yl = 0, building = false;
  const pose = (u, s) => {
    const k = (u - T2) / (T3 - T2), p = u < T2 ? 0 : u < T3 ? ease(k) * 0.3 + k * 0.7 : u < T5 ? 1 : 1 - ease((u - T5) / 0.7);
    building = u >= T1 && u < T3; yl = setScan(p);
    scan.visible = p > 0.001 && p < 0.999; posts.visible = scan.visible;
    const hk = u < T2 ? clamp((u - 0.5) / 0.8) * 0.75 : u < T3 ? 1 : u < T5 ? clamp(1 - (u - T3) / 0.4) : 0.4;
    holo.visible = hk > 0.01 && p < 0.999; hm[0].opacity = hk * 0.9; hm[1].opacity = hk * 0.1;
    survey.visible = u > 0.3 && u < T1; if (survey.visible) survey.position.y = B + 0.4 + (1 - Math.abs((u - 0.3) / (T1 - 0.3) * 2 - 1)) * 10.6;
    // 足場: 下から組み上がり、完成と同時にさっと下がる
    pScaf.constant = (B + SH * (u < T1 ? 0 : u < T2 ? ease((u - T1) / (T2 - T1 - 0.15)) : u < T3 ? 1 : 1 - ease((u - T3) / 0.55))) * WS;
    // 点灯: 2 回またたいてから点く
    const lu = u - T3 - 0.1; setLit(lu < 0 ? 0 : u < T5 ? (lu < 0.08 ? 1 : lu < 0.2 ? 0.15 : lu < 0.3 ? 0.9 : lu < 0.38 ? 0.3 : 1) : 1 - clamp((u - T5) / 0.2));
    const dk = lu < 0.05 ? 0 : u < T5 ? clamp((lu - 0.05) / 0.3) : 1 - clamp((u - T5) / 0.2);
    done.visible = dk > 0.01; if (done.visible) done.scale.setScalar(Math.max(0.001, dk * (1 + Math.sin(dk * Math.PI) * 0.2)));
    const fk = u > T3 && u < T3 + 0.7 ? Math.sin((u - T3) / 0.7 * Math.PI) : 0; flash.visible = fk > 0.01; if (flash.visible) { flash.scale.setScalar(8 + fk * 44); flash.material.opacity = fk * 0.85; }
    // クレーン: 荷をつって回り、最後に塔の上へ下ろす
    jib.rotation.y = u < T1 ? JP : u < T2 ? JP + (JA - JP) * ease((u - T1) / (T2 - T1)) : u < T5 ? JA : JA + (JP - JA) * ease((u - T5) / (PER - T5));
    const ly = u < T3 - 1.6 ? LH : u < T3 ? LH + (LL - LH) * ease((u - T3 + 1.6) / 1.5) : LL + (LH - LL) * ease((u - T3) / 0.9), top = JY + 0.5;
    load.visible = u < T3; if (load.visible) { load.position.y = ly; load.scale.setScalar(Math.max(0.001, ease(u / 0.5))); }
    block.position.y = ly + 1.75; rope.scale.y = top - ly - 1.75; rope.position.y = (top + ly + 1.75) / 2;
    // ドローン: 建てているあいだは部材を運ぶ。完成したら 1 機だけ屋根の上を回る
    const dv = u > T1 + 0.2 && u < T3;
    for (let n = 0; n < 3; n++) { const d = drones[n], w = weld[n]; w.visible = false;
      if (dv) { const c = (u * 0.5 + n / 3) % 1, out = c < 0.6, q = ease(out ? c / 0.6 : 1 - (c - 0.6) / 0.4), t = DT[n], ty = Math.min(Math.max(yl, B + 1.6), t[2]);
        d.visible = true; d.position.set(DA[0] + (t[0] - DA[0]) * q, DA[1] + (ty + 1.3 - DA[1]) * q + Math.sin(q * Math.PI) * 2, DA[2] + (t[1] - DA[2]) * q); d.rotation.y = n * 2 + u * 1.5; d.userData.c.visible = out;
        if (u >= T2 && q > 0.86) { w.visible = true; w.position.set(t[0], ty, t[1]); w.scale.setScalar(2.6 + Math.abs(Math.sin(s * 47 + n * 2)) * 4.6); } }
      else if (n === 0 && done.visible) { d.visible = true; d.userData.c.visible = false; d.position.set(-1 + Math.cos(s * 0.8) * 5.4, B + 14.4 + Math.sin(s * 1.7) * 0.4, 0.4 + Math.sin(s * 0.8) * 3.4); d.rotation.y = -s * 0.8; }
      else d.visible = false; }
  };
  const flow = (s) => { const ys = Math.max(B + 1, Math.min(yl, B + 11)); for (const q of streams) { if (q.toScan) { q.sp.visible = building; if (!building) continue; } place(q, (s * q.v + q.ph) % 1, ys); } };
  if (reduce) {   // 動きを減らす設定: 建て替えの途中で止めた絵（足場・クレーン・半分まで新しい建物）と、打ち終わったコード
    pose(5.4, 0); streams.forEach((q, i) => { q.ph = (i * 0.37) % 1; q.v = 0; }); flow(0);
    panels.forEach((P) => { if (P.sync) syncTo(P, 5.4); else P.i = P.lines.length; P.blink = 1; draw(P); }); return; }
  panels.forEach((P, k) => { if (P.sync) syncTo(P, 0); else for (let n = 20 + k * 37; n > 0; n--) tick(P); draw(P); });
  pose(0, 0);
  let ledNext = 0, turn = 0;
  kit.onFrame(g, (s) => { frameNo++;
    const u = s % PER; pose(u, s);
    if (scan.visible) { const m = scan.userData.pts.material; m.size = 1.2 + Math.sin(s * 31) * 0.5; scan.userData.pts.position.y = Math.sin(s * 23) * 0.15; }
    flow(s);
    // 画面の描きなおしは、見えているものを 1 フレームに 1 枚まで（1 枚あたり毎秒 9 回ほど）
    for (let n = 0; n < panels.length; n++) { const P = panels[(turn + n) % panels.length]; if (s < P.next || frameNo - P.seen > 2) continue; if (P.sync) syncTo(P, u); else tick(P); draw(P); P.next = s + 0.105; turn = (turn + n + 1) % panels.length; break; }
    if (s > ledNext) { ledNext = s + 0.22; ledDraw(); }
  });
}
