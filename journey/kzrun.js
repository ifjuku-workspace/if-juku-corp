// きずなハードル 400m: アプリができるまでの待ち時間に遊ぶ、Kitazuna のキャラのミニゲーム。
// アキタが 3 人の相手と 400m ハードルを走る。操作はタップ（ジャンプ）だけ。
//  ・ハードルの真上を越えると「ナイス」で加速。早すぎ・遅すぎは引っかけて転ぶ
//  ・空中は加速しないので、むだに跳ぶと遅くなる
//  ・1 位になるとレベルが上がり、相手が速くなる。最高タイムとレベルは端末に残る
// 絵は assets/game/kz.webp（96px・3 コマ × 10 体）。
(() => {
  const cv = document.getElementById('kz'); if (!cv) return;
  const ctx = cv.getContext('2d'), img = new Image(); img.src = '/assets/game/kz.webp';
  const C = 96, FONT = "'Zen Maru Gothic','Hiragino Sans',sans-serif";
  const LEN = 400, HUR = Array.from({ length: 10 }, (_, i) => 45 + i * 35), JT = 0.52, VMAX = 12.5;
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
  let mode = 'idle', t = 0, clock = 0, count = 0, endAt = 0, shake = 0, rank = 0, newBest = false, runners = [], pops = [], me = null;
  const snow = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));

  const runner = (id, lane, ai) => ({ id, lane, ai, x: 0, v: 0, air: 0, fall: 0, next: 0, boost: 0, done: 0, down: {}, top: ai ? 10.3 + level * 0.4 + Math.random() * 0.6 : VMAX, skill: Math.min(0.97, 0.72 + level * 0.035) });
  const start = () => {
    const ids = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, 3);
    runners = ids.map((id, i) => runner(id, i, true)); me = runner(0, 3, false); runners.push(me);
    mode = 'count'; count = 2.4; clock = 0; rank = 0; newBest = false; pops = [];
  };
  const tap = () => {
    if (mode === 'idle' || mode === 'over') { if (performance.now() > endAt) start(); return; }
    if (mode === 'run' && !me.air && !me.fall && !me.done) me.air = 0.0001;
  };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
  addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'ArrowUp') && cv.offsetParent && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); tap(); } });
  const pop = (text, col) => pops.push({ text, t: 0, col: col || '#ffd86a' });

  const step = (r, dt) => {
    if (r.done) { r.v = Math.max(3, r.v - 6 * dt); r.x += r.v * dt; return; }
    const before = r.x;
    if (r.fall > 0) { r.fall -= dt; r.v = Math.max(2, r.v - 20 * dt); }
    else if (r.air > 0) { r.air += dt; r.v *= 1 - 0.22 * dt; if (r.air >= JT) r.air = 0; }
    else { const top = r.top + r.boost; r.v += (r.v < top ? 9 : -3) * dt; }
    r.boost = Math.max(0, r.boost - 0.9 * dt); r.x += r.v * dt;
    const h = HUR[r.next];
    if (h !== undefined) {
      // 相手: ちょうどよい所で跳ぶ。ときどき踏み切りを誤る
      if (r.ai && !r.air && !r.fall && h - r.x < r.v * JT * 0.5 && h - r.x > 0) { if (r.want === undefined) r.want = Math.random() < r.skill; if (r.want) r.air = 0.0001; }
      if (before < h && r.x >= h) {
        const u = r.air > 0 ? r.air / JT : -1;
        if (u > 0.14 && u < 0.86) { if (!r.ai && u > 0.34 && u < 0.66) { r.boost = Math.min(3.6, r.boost + 1.6); pop('ナイス！'); } }
        else { r.fall = 0.55; r.air = 0; r.down[r.next] = 1; if (!r.ai) { shake = 0.25; pop('ガシャン', '#ff8f8f'); } }
        r.next += 1; r.want = undefined;
      }
    }
    if (r.x >= LEN) { r.done = clock || 0.01; }
  };
  const update = (dt) => {
    clock += dt; shake = Math.max(0, shake - dt);
    for (const r of runners) step(r, dt);
    if (me.done && mode === 'run') {
      rank = runners.filter((r) => r.done && r.done < me.done).length + 1; mode = 'over'; endAt = performance.now() + 900;
      if (!best || me.done < best) { best = me.done; newBest = true; save('kzBestTime', best.toFixed(2)); }
      if (rank === 1) { level += 1; save('kzLevel', level); }
    }
  };

  const spr = (id, x, foot, size, frame, rot) => {
    if (!img.complete || !img.naturalWidth) return;
    ctx.save(); ctx.translate(x, foot); if (rot) { ctx.translate(0, -size * 0.3); ctx.rotate(rot); ctx.translate(0, size * 0.3); } ctx.scale(-1, 1);   // 絵は左向きなので、進む向き（右）に返す
    ctx.drawImage(img, frame * C, id * C, C, C, -size / 2, -size, size, size); ctx.restore();
  };
  const text = (s, x, y, size, col, align) => { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#0b1036'; ctx.strokeText(s, x, y); ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, y); };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const cam = (me ? me.x : 0) - (W * 0.26) / ppm, X = (m) => (m - cam) * ppm, laneY = (i) => G - (3 - i) * gap, top = laneY(0) - gap * 0.75;
    ctx.save(); if (shake > 0) ctx.translate((Math.random() - 0.5) * 6, 0);
    // 空・山・雪・観客席
    const g = ctx.createLinearGradient(0, 0, 0, top); g.addColorStop(0, '#16205c'); g.addColorStop(1, '#4a5fb0'); ctx.fillStyle = g; ctx.fillRect(-8, 0, W + 16, top);
    const far = ((cam * ppm * 0.15) % (W * 0.9) + W * 0.9) % (W * 0.9); ctx.fillStyle = '#27347c';
    for (let i = -1; i < 3; i += 1) { const mx = i * W * 0.9 - far; ctx.beginPath(); ctx.moveTo(mx, top); ctx.lineTo(mx + W * 0.3, top - H * 0.3); ctx.lineTo(mx + W * 0.45, top - H * 0.18); ctx.lineTo(mx + W * 0.62, top - H * 0.36); ctx.lineTo(mx + W * 0.9, top); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const f of snow) { const fx = ((f.x * W - cam * ppm * 0.3 * f.s) % W + W) % W, fy = (f.y * top + t * 30 * f.s) % top; ctx.fillRect(fx, fy, 2 * f.s + 1, 2 * f.s + 1); }
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(-8, top - 7, W + 16, 7);
    // 走路（4 レーン）と、10m ごとの印・ゴール
    ctx.fillStyle = '#b4573f'; ctx.fillRect(-8, top, W + 16, H - top);
    ctx.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i <= 4; i += 1) ctx.fillRect(-8, top + i * gap + (i === 4 ? gap * 0.1 : 0), W + 16, 2);
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let m = Math.floor(cam / 10) * 10; m < cam + 15; m += 10) if (m > 0) ctx.fillRect(X(m), top, 2, 6);
    const fx = X(LEN); if (fx < W + 20) { for (let i = 0; i < 10; i += 1) { ctx.fillStyle = i % 2 ? '#fff' : '#0b1036'; ctx.fillRect(fx, top + i * (G + gap * 0.35 - top) / 10, 8, (G + gap * 0.35 - top) / 10); } }
    // レーンごとに、ハードル → 走者（奥から手前へ）
    const hh = S * 0.42;
    for (const r of [...runners].sort((a, b) => a.lane - b.lane)) {
      const y = laneY(r.lane) + gap * 0.25;
      for (let i = 0; i < HUR.length; i += 1) { const hx = X(HUR[i]); if (hx < -30 || hx > W + 30) continue; ctx.strokeStyle = '#0b1036'; ctx.lineWidth = 5; ctx.beginPath(); if (r.down[i]) { ctx.moveTo(hx, y); ctx.lineTo(hx + hh, y - 5); } else { ctx.moveTo(hx, y); ctx.lineTo(hx, y - hh); } ctx.stroke(); if (!r.down[i]) { ctx.fillStyle = '#0b1036'; ctx.fillRect(hx - 9, y - hh - 6, 18, 11); ctx.fillStyle = '#fff'; ctx.fillRect(hx - 7, y - hh - 4, 14, 7); ctx.fillStyle = '#e23b3b'; ctx.fillRect(hx - 2, y - hh - 4, 4, 7); } }
      const up = r.air > 0 ? Math.sin(r.air / JT * Math.PI) * S * 0.62 : 0, run = mode === 'run' && !r.fall, fr = r.air > 0 ? 1 : run && r.v > 0.5 ? Math.floor(r.x * 0.9) % 3 : 0;
      const size = r === me ? S : S * 0.9;
      if (r === me) { ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.moveTo(X(r.x) - 6, y - up - size - 12); ctx.lineTo(X(r.x) + 6, y - up - size - 12); ctx.lineTo(X(r.x), y - up - size - 3); ctx.fill(); }
      spr(r.id, X(r.x), y - up, size, fr, r.fall > 0 ? 0.9 : 0);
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
      text('きずなハードル', W / 2, H * 0.2, Math.round(Math.min(30, W * 0.08)), '#ffd86a'); text('400m', W / 2, H * 0.2 + 30, 22); text('タップでジャンプ', W / 2, H * 0.2 + 62, 17);
      text(`レベル${level}`, 10, 24, 15, '#ffd86a', 'left'); if (best) text(`最高 ${best.toFixed(2)}秒`, W - 10, 24, 15, '#ffd86a', 'right');
    } else if (mode === 'count') {
      text(count > 0.8 ? 'よーい' : 'ドン！', W / 2, H * 0.34, 34, '#ffd86a');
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
    else if (mode === 'run') update(dt);
    else if (mode === 'over') for (const q of runners) step(q, dt);
    draw();
  };
  requestAnimationFrame(loop);
  window.KZ = { playing: () => mode === 'run' || mode === 'count' };
})();
