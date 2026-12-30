// きずなハードル 400m: アプリができるまでの待ち時間に遊ぶ、Kitazuna のキャラのミニゲーム。
// アキタが 3 人の相手と 400m ハードルを走る。
//  ・タップ = ジャンプ。ハードルの真上を越えると「ナイス」で加速。早すぎ・遅すぎは引っかけて転ぶ
//  ・スワイプ = タックル。ハードルを壊して進む（少し遅くなる）。壊したハードルは拾って持つ
//  ・持てるのは 1 個。持ってジャンプし、空中でもう 1 回タイミングよく押すと、だれかに向けて投げる（輪が金色の間）。外すと失う
//  ・飛んできたハードルは、ジャンプかタックルでよけられる
//  ・1 位になるとレベルが上がり、相手が速くなる。最高タイムとレベルは端末に残る
// 絵: assets/game/kz.webp（キャラ 96px・3 コマ × 10 体）、hurdle / hurdle_broken / track / stands（質感用。無くても図形で動く）
(() => {
  const cv = document.getElementById('kz'); if (!cv) return;
  const ctx = cv.getContext('2d'), pic = (n) => { const i = new Image(); i.src = `/assets/game/${n}.webp`; return i; };
  const img = pic('kz'), iHur = pic('hurdle'), iBrk = pic('hurdle_broken'), iTrack = pic('track'), iStands = pic('stands');
  const ok = (i) => i.complete && i.naturalWidth > 0;
  const C = 96, FONT = "'Zen Maru Gothic','Hiragino Sans',sans-serif";
  const LEN = 400, HUR = Array.from({ length: 10 }, (_, i) => 45 + i * 35), JT = 0.52, TK = 0.42, VMAX = 12.5;
  let W = 0, H = 0, G = 0, S = 56, ppm = 28, gap = 20;
  const fit = () => {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return false;
    const d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    S = Math.max(38, Math.min(64, H * 0.17)); gap = S * 0.56; G = Math.round(H * 0.9); ppm = W / 17; return true;
  };
  const load = (key, def) => { try { const v = +localStorage.getItem(key); return v || def; } catch (e) { return def; } };
  const save = (key, v) => { try { localStorage.setItem(key, String(v)); } catch (e) { /* 保存できなくても遊べる */ } };
  let level = load('kzLevel', 1), best = load('kzBestTime', 0);
  let mode = 'idle', t = 0, clock = 0, count = 0, endAt = 0, shake = 0, rank = 0, newBest = false, runners = [], pops = [], shots = [], bits = [], bursts = [], stop = 0, me = null;
  const BIG = { 7: 1.45 };                                             // スギノオウ（杉の王）は大きく
  const snow = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));

  const runner = (id, lane, ai) => ({ id, lane, ai, x: 0, v: 0, air: 0, tackle: 0, fall: 0, next: 0, boost: 0, done: 0, hold: false, toss: false, down: {}, broke: {}, top: ai ? 10.3 + level * 0.4 + Math.random() * 0.6 : VMAX, skill: Math.min(0.97, 0.72 + level * 0.035) });
  const start = () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, 3);
    runners = ids.map((id, i) => runner(id, i, true)); me = runner(0, 3, false); runners.push(me);
    mode = 'count'; count = 2.4; clock = 0; rank = 0; newBest = false; pops = []; shots = []; bits = []; bursts = []; stop = 0;
  };
  const pop = (text, col) => pops.push({ text, t: 0, col: col || '#ffd86a' });
  const free = (r) => mode === 'run' && !r.air && !r.tackle && !r.fall && !r.done;
  const jump = (r) => { if (r.fly) return; r.air = 0.0001; r.toss = false; };
  const inWin = (r) => r.air / JT > 0.36 && r.air / JT < 0.7;          // 投げられる間（ジャンプの頂点あたり）
  const tackle = (r) => { if (r.fly) return; r.air = 0; r.toss = false; r.tackle = TK; };

  // 入力: 押した瞬間にジャンプ。そのまま指をすべらせたら（スワイプ）タックルに切り替える
  let down = null;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault(); down = { x: e.clientX, y: e.clientY, swiped: false, at: performance.now() };
    if (mode === 'idle' || mode === 'over') { if (performance.now() > endAt) start(); down = null; return; }
    if (free(me)) jump(me);
    else if (mode === 'run' && me.air > 0.16 && me.hold) toss(me, inWin(me));   // 空中でもう1回 = 投げる。間が合わないと外れる
  });
  cv.addEventListener('pointermove', (e) => {
    const dx = e.clientX - down?.x, dy = e.clientY - down?.y; if (!down || down.swiped || Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.2 || performance.now() - down.at > 320) return; down.swiped = true;
    if (mode !== 'run' || me.fall || me.done) return;
    if (me.air > 0 && me.air < 0.2) tackle(me); else if (free(me)) tackle(me);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => cv.addEventListener(n, () => { down = null; }));
  addEventListener('keydown', (e) => {
    if (!cv.offsetParent || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    const j = e.code === 'Space' || e.code === 'ArrowUp', k = e.code === 'ArrowRight' || e.code === 'KeyX'; if (!j && !k) return; e.preventDefault();
    if (mode === 'idle' || mode === 'over') { if (performance.now() > endAt) start(); return; }
    if (free(me)) { if (j) jump(me); else tackle(me); } else if (j && mode === 'run' && me.air > 0.16 && me.hold) toss(me, inWin(me));
  });

  const toss = (r, good) => {
    const others = runners.filter((o) => o !== r && !o.done), ahead = others.filter((o) => o.x > r.x).sort((a, b) => a.x - b.x), back = others.filter((o) => o.x <= r.x).sort((a, b) => b.x - a.x);
    const to = ahead[0] || back[0]; r.toss = false; if (!to) return; r.hold = false;
    if (!good) { shots.push({ fx: r.x, fl: r.lane, to: { x: r.x + 22, lane: r.lane, miss: true }, by: r, t: 0, dur: 0.4, miss: true }); if (r === me) pop('はずれ', '#cfd8ff'); return; }
    if (r === me) pop('えいっ');
    shots.push({ fx: r.x, fl: r.lane, to, by: r, t: 0, dur: 0.3 + Math.min(0.22, Math.abs(to.x - r.x) / 70) });   // まっすぐ・速く
  };
  const step = (r, dt) => {
    if (r.done) { r.v = Math.max(3, r.v - 6 * dt); r.x += r.v * dt; return; }
    // 画面の外（後ろ）へ置いていかれた相手は、空を飛んで画面の中へ戻ってくる
    if (r.fly) {
      const f = r.fly; f.t += dt; const u = Math.min(1, f.t / f.dur), to = (f.tgt || me).x - f.back; r.x = f.from + (to - f.from) * (1 - (1 - u) * (1 - u));
      if (u >= 1) { r.fly = null; r.flew = clock; r.v = Math.max(me.v, 8); r.boost = 3; /* 戻った直後は少し粘る */ r.air = 0; r.tackle = 0; r.plan = undefined; r.next = HUR.findIndex((h) => h > r.x + 1); if (r.next < 0) r.next = HUR.length; }
      return;
    }
    const before = r.x, top = r.top + r.boost;
    if (r.fall > 0) { r.fall = Math.max(0, r.fall - dt); r.v = r.ko ? r.v * Math.max(0, 1 - 4 * dt) : Math.max(2, r.v - 20 * dt); if (!r.fall) r.ko = false; }   // 0 で止める（負の数が残ると「転んだまま」扱いになり、走る絵もジャンプも止まる）
    else if (r.air > 0) { r.air += dt; if (r.ai && r.hold && r.air / JT > 0.5) toss(r, Math.random() < 0.45); r.v *= 1 - 0.22 * dt; if (r.air >= JT) r.air = 0; }
    else if (r.tackle > 0) { r.tackle = Math.max(0, r.tackle - dt); r.v += (r.v < top ? 5 : -3) * dt; }
    else r.v += (r.v < top ? 9 : -3) * dt;
    r.boost = Math.max(0, r.boost - 0.9 * dt); r.x += r.v * dt;
    const h = HUR[r.next];
    if (h !== undefined) {
      // 相手: ふつうは跳ぶ。ときどきタックルで壊す。ときどき踏み切りを誤る
      if (r.ai && !r.fall) {
        if (r.plan === undefined) { const q = Math.random(); r.plan = q < r.skill * 0.8 ? 'jump' : q < r.skill ? 'tackle' : 'miss'; }
        const d = h - r.x;
        if (d > 0 && !r.air && !r.tackle) { if (r.plan === 'jump' && d < r.v * JT * 0.5) jump(r); else if (r.plan === 'tackle' && d < r.v * TK * 0.5) tackle(r); }
      }
      if (before < h && r.x >= h) {
        const u = r.air > 0 ? r.air / JT : -1;
        if (r.tackle > 0) { r.broke[r.next] = 1; r.v *= 0.88; r.hold = true;   // 持てるのは 1 個だけ（持っている間に壊しても増えない）
          for (let i = 0; i < 6; i += 1) bits.push({ x: h, lane: r.lane, vx: 2 + Math.random() * 6, vy: -3 - Math.random() * 4, y: 0, t: 0 }); if (!r.ai) { shake = 0.15; pop('バキッ'); } }
        else if (u > 0.14 && u < 0.86) { if (!r.ai && u > 0.34 && u < 0.66) { r.boost = Math.min(3.6, r.boost + 1.6); pop('ナイス！'); } }
        else { r.fall = r.fallMax = 0.55; r.ko = false; r.air = 0; r.down[r.next] = 1; if (!r.ai) { shake = 0.25; pop('ガシャン', '#ff8f8f'); } }
        r.next += 1; r.plan = undefined;
      }
    }
    if (r.x >= LEN) { r.done = clock || 0.01; }
  };
  const update = (dt) => {
    clock += dt; shake = Math.max(0, shake - dt);
    for (const r of runners) step(r, dt);
    const edge = me.x - (W * 0.26) / ppm - 2;                        // 画面の左はしより 2m 後ろ
    if (!me.done) for (const r of runners) if (r.ai && !r.done && !r.fly && !(r.fall > 0) && r.x < edge && clock - (r.flew || -9) > 2) r.fly = { t: 0, dur: 0.95, from: r.x, back: 1.5 + Math.random() * 2.5 };
    // 自分が置いていかれて相手が全員画面の右へ消えたら、自分が大ジャンプで追いつく
    if (!me.done && !me.fly && !(me.fall > 0) && !(me.air > 0) && clock - (me.flew || -9) > 2) {
      const ahead = runners.filter((r) => r !== me && !r.done && !r.fly), near = ahead.reduce((a, r) => (!a || r.x < a.x ? r : a), null);
      if (near && near.x > me.x + (W * 0.74) / ppm + 2 && near.x < LEN - 8) { me.fly = { t: 0, dur: 0.9, from: me.x, back: 2.5, tgt: near }; pop('大ジャンプ！'); }
    }
    for (const s of shots) {
      s.t += dt; if (s.t < s.dur || s.miss) continue; const o = s.to;
      if (o.air > 0 || o.tackle > 0 || o.fly) { if (o === me) pop('よけた！'); }
      else if (!o.done && o.fall <= 0) {
        // 命中: 一瞬止めて、後ろへ吹っ飛ばす → ダウン → 起き上がる
        o.fall = o.fallMax = 1.15; o.ko = true; o.air = 0; o.tackle = 0; o.v = -6; stop = 0.09; shake = 0.35;
        bursts.push({ x: o.x, lane: o.lane, t: 0 }); for (let i = 0; i < 8; i += 1) bits.push({ x: o.x, lane: o.lane, vx: -6 + Math.random() * 12, vy: -4 - Math.random() * 5, y: 0, t: 0 });
        if (o === me) pop('いてっ', '#ff8f8f'); else if (s.by === me) pop('命中！');
      }
    }
    shots = shots.filter((s) => s.t < s.dur);
    for (const q of bursts) q.t += dt; bursts = bursts.filter((q) => q.t < 0.35);
    for (const b of bits) { b.t += dt; b.x += b.vx * dt; b.vy += 22 * dt; b.y += b.vy * dt; } bits = bits.filter((b) => b.t < 0.7);
    if (me.done && mode === 'run') {
      rank = runners.filter((r) => r.done && r.done < me.done).length + 1; mode = 'over'; endAt = performance.now() + 900;
      if (!best || me.done < best) { best = me.done; newBest = true; save('kzBestTime', best.toFixed(2)); }
      if (rank === 1) { level += 1; save('kzLevel', level); }
    }
  };

  const spr = (id, x, foot, size, frame, rot) => {
    if (!ok(img)) return;
    ctx.save(); ctx.translate(x, foot); if (rot) { ctx.translate(0, -size * 0.3); ctx.rotate(rot); ctx.translate(0, size * 0.3); } ctx.scale(-1, 1);   // 絵は左向きなので、進む向き（右）に返す
    ctx.drawImage(img, frame * C, id * C, C, C, -size / 2, -size, size, size); ctx.restore();
  };
  // ハードル 1 台（絵があれば絵、なければ図形）。x,y は足もと、h は高さ、rot は傾き
  const hurdle = (x, y, h, rot, broken) => {
    const im = broken ? iBrk : iHur; ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
    if (ok(im)) { const w = h * im.naturalWidth / im.naturalHeight; ctx.drawImage(im, -w / 2, -h, w, h); }
    else { ctx.fillStyle = '#0b1036'; ctx.fillRect(-2.5, -h, 5, h); ctx.fillRect(-9, -h - 3, 18, 11); ctx.fillStyle = '#fff'; ctx.fillRect(-7, -h - 1, 14, 7); ctx.fillStyle = '#e23b3b'; ctx.fillRect(-2, -h - 1, 4, 7); }
    ctx.restore();
  };
  const text = (s, x, y, size, col, align) => { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#0b1036'; ctx.strokeText(s, x, y); ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y); };
  const tile = (im, off, y, h) => { const w = h * im.naturalWidth / im.naturalHeight; let x = -(((off % w) + w) % w); for (; x < W + 8; x += w) ctx.drawImage(im, Math.floor(x), y, Math.ceil(w) + 1, h); };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const cam = (me ? me.x : 0) - (W * 0.26) / ppm, X = (m) => (m - cam) * ppm, laneY = (i) => G - (3 - i) * gap, top = laneY(0) - gap * 0.75, bot = G + gap * 0.35;
    const foot = (r) => laneY(r.lane) + gap * 0.25, hh = S * 0.72;
    // 転んでいる間の動き: u = 0→1。ko は 前半で宙を舞って回り、落ちて寝て、最後に起き上がる。つまずきは前に 1 回転
    const pose = (r) => {
      if (r.fly) { const u = Math.min(1, r.fly.t / r.fly.dur); return { up: Math.sin(u * Math.PI) * S * 1.7 + (1 - u) * S * 0.4, rot: r === me ? 0 : u * Math.PI * 4, fly: true }; }
      if (r.air > 0) return { up: Math.sin(r.air / JT * Math.PI) * S * 0.62, rot: 0 };
      if (!(r.fall > 0)) return { up: 0, rot: r.tackle > 0 ? 0.45 : 0 };
      const u = 1 - r.fall / (r.fallMax || 0.55);
      if (!r.ko) return { up: Math.sin(u * Math.PI) * S * 0.28, rot: u * Math.PI * 2 };
      const a = Math.min(1, u / 0.45), lie = -Math.PI / 2, b = u > 0.8 ? (u - 0.8) / 0.2 : 0;
      return { up: a < 1 ? Math.sin(a * Math.PI) * S * 0.95 : b > 0 ? Math.sin(b * Math.PI) * S * 0.12 : 0, rot: a < 1 ? -a * Math.PI * 2.5 : lie * (1 - b), down: a >= 1 && b === 0 };
    }, lift = (r) => pose(r).up;
    ctx.save(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
    // 空と、観客席（絵）。絵がまだ無いときは山の影
    const g = ctx.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#0f1748'); g.addColorStop(1, '#3d4fa0'); ctx.fillStyle = g; ctx.fillRect(-8, 0, W + 16, top);
    if (ok(iStands)) { const sh = top * 0.74; tile(iStands, cam * ppm * 0.35, top - sh, sh); }
    else { const far = ((cam * ppm * 0.15) % (W * 0.9) + W * 0.9) % (W * 0.9); ctx.fillStyle = '#27347c'; for (let i = -1; i < 3; i += 1) { const mx = i * W * 0.9 - far; ctx.beginPath(); ctx.moveTo(mx, top); ctx.lineTo(mx + W * 0.3, top - H * 0.3); ctx.lineTo(mx + W * 0.45, top - H * 0.18); ctx.lineTo(mx + W * 0.62, top - H * 0.36); ctx.lineTo(mx + W * 0.9, top); ctx.fill(); } }
    ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const f of snow) { const fx = ((f.x * W - cam * ppm * 0.3 * f.s) % W + W) % W, fy = (f.y * top + t * 30 * f.s) % top; ctx.fillRect(fx, fy, 2 * f.s + 1, 2 * f.s + 1); }
    // 走路: 地面の絵を敷き、奥を少し暗く。白線には影を付ける。手前は雪の積もった芝
    if (ok(iTrack)) tile(iTrack, cam * ppm, top, bot - top); else { ctx.fillStyle = '#b4573f'; ctx.fillRect(-8, top, W + 16, bot - top); }
    const sh = ctx.createLinearGradient(0, top, 0, bot); sh.addColorStop(0, 'rgba(20,10,30,.38)'); sh.addColorStop(0.5, 'rgba(20,10,30,.08)'); sh.addColorStop(1, 'rgba(255,220,180,.08)'); ctx.fillStyle = sh; ctx.fillRect(-8, top, W + 16, bot - top);
    for (let i = 0; i <= 4; i += 1) { const ly = top + i * gap; ctx.fillStyle = 'rgba(60,20,10,.35)'; ctx.fillRect(-8, ly + 2, W + 16, 2); ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(-8, ly, W + 16, 2.5); }
    ctx.fillStyle = '#e9f0ff'; ctx.fillRect(-8, bot, W + 16, H - bot); ctx.fillStyle = '#c4d2f2'; for (let x = -((cam * ppm) % 34); x < W; x += 34) ctx.fillRect(x, bot + 5 + ((Math.floor((x + cam * ppm) / 34) % 3) * 3), 12, 3);
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(-8, top - 5, W + 16, 5);
    const fx = X(LEN); if (fx < W + 20 && fx > -20) { const n = 12, ch = (bot - top) / n; for (let i = 0; i < n; i += 1) for (let j = 0; j < 2; j += 1) { ctx.fillStyle = (i + j) % 2 ? '#fff' : '#0b1036'; ctx.fillRect(fx + j * 6, top + i * ch, 6, ch); } }
    // レーンごとに、ハードル → 走者（奥から手前へ）
    for (const r of [...runners].sort((a, b) => a.lane - b.lane)) {
      const y = foot(r);
      for (let i = 0; i < HUR.length; i += 1) {
        const hx = X(HUR[i]); if (hx < -40 || hx > W + 40 || r.broke[i]) continue;
        ctx.fillStyle = 'rgba(20,10,30,.3)'; ctx.beginPath(); ctx.ellipse(hx + 3, y + 1, hh * 0.42, 3.5, 0, 0, 7); ctx.fill();
        hurdle(hx + (r.down[i] ? hh * 0.5 : 0), y, hh, r.down[i] ? 1.35 : 0, false);
      }
      for (const b of bits) if (b.lane === r.lane) { ctx.fillStyle = b.t * 20 % 2 < 1 ? '#fff' : '#e23b3b'; ctx.fillRect(X(b.x), y - hh * 0.7 + b.y * ppm * 0.4, 5, 3); }
      const ps = pose(r), up = ps.up, run = mode === 'run' && !r.fall, fr = r.air > 0 || r.fly ? 1 : run && r.v > 0.5 ? Math.floor(r.x * 0.9) % 3 : 0, size = (r === me ? S : S * 0.9) * (BIG[r.id] || 1), rx = X(r.x);
      ctx.fillStyle = 'rgba(20,10,30,.35)'; ctx.beginPath(); ctx.ellipse(rx, y + 1, size * (0.3 - up / S * 0.12), 4, 0, 0, 7); ctx.fill();
      if (r.tackle > 0) { ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(rx - size * 0.45 - i * 7, y - size * (0.25 + i * 0.2)); ctx.lineTo(rx - size * 0.9 - i * 7, y - size * (0.25 + i * 0.2)); ctx.stroke(); } }
      if (r === me) { ctx.fillStyle = '#ffd86a'; const ay = y - up - size - (r.hold ? hh * 0.55 : 0) - 4; ctx.beginPath(); ctx.moveTo(rx - 6, ay - 9); ctx.lineTo(rx + 6, ay - 9); ctx.lineTo(rx, ay); ctx.fill(); }
      spr(r.id, rx + (r.tackle > 0 ? size * 0.12 : 0), y - up - (ps.down ? size * 0.12 : 0), size, fr, ps.rot);
      if (ps.fly) { ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 2; for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.moveTo(rx - size * 0.5 - i * 8, y - up - size * (0.3 + i * 0.18)); ctx.lineTo(rx - size * 1.1 - i * 8, y - up - size * (0.2 + i * 0.18)); ctx.stroke(); } }
      if (ps.down) { ctx.fillStyle = '#ffd86a'; for (let i = 0; i < 3; i += 1) { const a = t * 6 + i * 2.1; ctx.fillRect(rx + Math.cos(a) * size * 0.3 - 2, y - size * 0.62 + Math.sin(a) * 4 - 2, 4, 4); } }   // ダウン中: 頭の上で星が回る
      if (r.hold) { hurdle(rx, y - up - size * 0.92, hh * 0.5, -0.25, true); if (r === me && r.air > 0) { const on = inWin(r); ctx.strokeStyle = on ? '#ffd86a' : 'rgba(255,255,255,.45)'; ctx.lineWidth = on ? 4 : 2; ctx.beginPath(); ctx.arc(rx, y - up - size * 0.92 - hh * 0.25, hh * (on ? 0.5 : 0.62), 0, 7); ctx.stroke(); } }
    }
    for (const q of bursts) { const bx = X(q.x), by = laneY(q.lane) + gap * 0.25 - S * 0.5, k = q.t / 0.35; ctx.strokeStyle = `rgba(255,236,150,${1 - k})`; ctx.lineWidth = 4; for (let i = 0; i < 8; i += 1) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(bx + Math.cos(a) * S * (0.2 + k * 0.4), by + Math.sin(a) * S * (0.2 + k * 0.4)); ctx.lineTo(bx + Math.cos(a) * S * (0.45 + k * 0.7), by + Math.sin(a) * S * (0.45 + k * 0.7)); ctx.stroke(); } ctx.globalAlpha = 1 - k; text('ドカッ', bx, by - S * 0.7 - k * 14, Math.round(S * 0.42), '#fff'); ctx.globalAlpha = 1; }
    // 飛んでいるハードル。自分に向かって来るときは、頭の上に「！」
    for (const s of shots) {
      // 山なりにせず、相手へ一直線。後ろに流れ線を引いて速さを出す
      const u = s.t / s.dur, x0 = X(s.fx), y0 = laneY(s.fl) + gap * 0.25 - S * 0.75, x1 = X(s.to.x), y1 = laneY(s.to.lane) + gap * 0.25 - S * 0.5;
      const sx = x0 + (x1 - x0) * u, sy = y0 + (y1 - y0) * u, len = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / len, uy = (y1 - y0) / len;
      for (let i = 0; i < 4; i += 1) { const o = (i - 1.5) * 5, l = S * (1.1 - i * 0.12); ctx.strokeStyle = `rgba(255,255,255,${0.75 - i * 0.12})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(sx - ux * S * 0.3 - uy * o, sy - uy * S * 0.3 + ux * o); ctx.lineTo(sx - ux * (S * 0.3 + l) - uy * o, sy - uy * (S * 0.3 + l) + ux * o); ctx.stroke(); }
      hurdle(sx, sy + hh * 0.3, hh * 0.6, s.t * 30, true);
      if (s.to === me && !s.miss) text('！', X(me.x), foot(me) - lift(me) - S - 16, Math.round(S * 0.5), '#ff8f8f');
    }
    ctx.restore();
    for (const p of pops) { p.t += 0.016; ctx.globalAlpha = Math.max(0, 1 - p.t / 0.9); text(p.text, W * 0.3, top - 6 - p.t * 30, Math.round(S * 0.4), p.col); ctx.globalAlpha = 1; } pops = pops.filter((p) => p.t < 0.9);
    // 上の表示: タイム・レベル・位置（4 人の点）
    if (mode !== 'idle') {
      text(clock.toFixed(1), 10, 26, 22, '#fff', 'left'); text(`レベル${level}`, W - 10, 24, 15, '#ffd86a', 'right');
      const bx = 12, bw = W - 24, by = 40; ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(bx, by, bw, 4);
      for (const r of runners) { ctx.fillStyle = r === me ? '#ffd86a' : '#fff'; ctx.beginPath(); ctx.arc(bx + bw * Math.min(1, r.x / LEN), by + 2, r === me ? 6 : 4, 0, 7); ctx.fill(); }
    }
    if (mode === 'idle') {
      for (let i = 0; i < 4; i += 1) spr(i, W * 0.2 + i * S * 0.85, G + gap * 0.25, S * 0.95, Math.floor(performance.now() / 300 + i) % 3, 0);
      ctx.fillStyle = 'rgba(11,16,54,.5)'; ctx.fillRect(0, 0, W, top - 6);
      const ty = Math.max(46, top * 0.3); text('きずなハードル 400m', W / 2, ty, Math.round(Math.min(26, W * 0.07)), '#ffd86a');
      text('タップ　ジャンプ', W / 2, ty + 32, 17); text('スワイプ　タックル', W / 2, ty + 58, 17);
      text(`レベル${level}`, 10, 22, 14, '#ffd86a', 'left'); if (best) text(`最高 ${best.toFixed(2)}秒`, W - 10, 22, 14, '#ffd86a', 'right');
    } else if (mode === 'count') {
      text(count > 0.8 ? 'よーい' : 'ドン！', W / 2, top * 0.6, 34, '#ffd86a');
    } else if (mode === 'over') {
      ctx.fillStyle = 'rgba(11,16,54,.6)'; ctx.fillRect(0, 0, W, H);
      text(`${rank}位`, W / 2, H * 0.3, 44, rank === 1 ? '#ffd86a' : '#fff'); text(`${me.done.toFixed(2)}秒${newBest ? '・新記録' : ''}`, W / 2, H * 0.3 + 34, 19);
      text(rank === 1 ? `つぎはレベル${level}` : 'タップでもう1回', W / 2, H * 0.3 + 72, 19, '#ffd86a');
    }
  };

  let last = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (!cv.offsetParent) { last = 0; return; }                       // 待ち画面が出ていない間は止める
    const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { if (!fit()) return; }
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 0; last = now; t += dt;
    if (mode === 'count') { count -= dt; if (count <= 0) mode = 'run'; }
    else if (mode === 'run') { if (stop > 0) stop -= dt; else update(dt); }
    else if (mode === 'over') for (const q of runners) step(q, dt);
    draw();
  };
  requestAnimationFrame(loop);
  // 点検用: 自分のすぐ前の相手から、自分に向けて 1 個投げさせる
  const testShot = (far) => { if (mode !== 'run') return; if (far) { for (const r of runners) if (r !== me) r.x += 20; return; } const by = runners.find((r) => r !== me); by.x = me.x + 7; shots.push({ fx: by.x, fl: by.lane, to: me, by, t: 0, dur: 0.5 }); };
  window.KZ = { test: testShot, playing: () => mode === 'run' || mode === 'count', peek: () => (me ? { air: me.air > 0, tackle: me.tackle > 0, hold: me.hold, shots: shots.length, x: Math.round(me.x), fly: runners.filter((r) => r.fly).length, gaps: runners.filter((r) => r !== me).map((r) => Math.round(r.x - me.x)) } : null) };
})();
