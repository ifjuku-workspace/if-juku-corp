// きずなラン: アプリができるまでの待ち時間に遊ぶ、Kitazuna のキャラのミニゲーム。
// アキタが雪道を走る。タップでジャンプ（空中でもう 1 回）。仲間にふれると後ろに連なる。
// ぶつかると仲間が 1 人はなれる。仲間がいないときにぶつかると終わり。絵は assets/game/kz.webp（96px・3 コマ × 10 体）。
(() => {
  const cv = document.getElementById('kz'); if (!cv) return;
  const ctx = cv.getContext('2d'), img = new Image(); img.src = '/assets/game/kz.webp';
  const C = 96, ALL = 10, FONT = "'Zen Maru Gothic','Hiragino Sans',sans-serif";
  let W = 0, H = 0, G = 0, S = 56, k = 1;
  const fit = () => {
    const r = cv.getBoundingClientRect(); if (!r.width || !r.height) return false;
    const d = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0);
    G = Math.round(H * 0.8); S = Math.max(44, Math.min(76, H * 0.21)); k = S / 56; return true;
  };
  let best = 0; try { best = +localStorage.getItem('kzBest') || 0; } catch (e) { /* 保存できなくても遊べる */ }
  let mode = 'idle', t = 0, dist = 0, score = 0, y = 0, vy = 0, jumps = 0, inv = 0, shake = 0, endAt = 0;
  let team = [], obs = [], picks = [], coins = [], trail = [], pops = [], nextObs = 0, nextPick = 0, nextCoin = 0;
  const snow = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() }));
  const px = () => W * 0.24, speed = () => (230 + Math.min(260, dist / 60)) * k;
  const rnd = (a, b) => a + Math.random() * (b - a);

  const start = () => {
    mode = 'run'; t = 0; dist = 0; score = 0; y = 0; vy = 0; jumps = 0; inv = 0;
    team = []; obs = []; picks = []; coins = []; trail = []; pops = []; nextObs = 1.4; nextPick = 2.2; nextCoin = 0.8;
  };
  const jump = () => {
    if (mode !== 'run') { if (performance.now() > endAt) start(); return; }
    if (jumps < 2) { vy = -Math.sqrt(2 * 2500 * k * S * (jumps ? 1.25 : 1.7)); jumps += 1; }
  };
  cv.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
  addEventListener('keydown', (e) => { if ((e.code === 'Space' || e.code === 'ArrowUp') && cv.offsetParent && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); jump(); } });

  const pop = (text, x, yy, col) => pops.push({ text, x, y: yy, t: 0, col: col || '#ffd86a' });
  const hit = () => {
    if (inv > 0) return; shake = 0.25;
    if (team.length) { team.pop(); inv = 1.3; pop('−1', px(), G - S * 1.4, '#ff8f8f'); return; }
    mode = 'over'; endAt = performance.now() + 700;
    if (score > best) { best = Math.floor(score); try { localStorage.setItem('kzBest', String(best)); } catch (e) { /* 無視 */ } }
  };

  const update = (dt) => {
    t += dt; const v = speed(); dist += v * dt / k; score += dt * 10 * (1 + team.length); inv = Math.max(0, inv - dt); shake = Math.max(0, shake - dt);
    vy += 2500 * k * dt; y += vy * dt; if (y >= 0) { y = 0; vy = 0; jumps = 0; }
    trail.push({ t, y }); while (trail.length && trail[0].t < t - 2.5) trail.shift();
    // 障害物: 雪だるま（低い）・つらら（高い）・ふぶきの玉（宙に浮く。くぐる）
    nextObs -= dt;
    if (nextObs <= 0) {
      const r = Math.random(), far = dist > 1500;
      const o = r < 0.5 ? { kind: 'snow', w: S * 0.62, h: S * 0.56, lift: 0 } : r < 0.82 || !far ? { kind: 'ice', w: S * 0.42, h: S * 0.95, lift: 0 } : { kind: 'ball', w: S * 0.6, h: S * 0.6, lift: S * 1.15 };
      obs.push({ ...o, x: W + 40 }); nextObs = rnd(0.95, 1.9) * Math.max(0.72, 1 - dist / 30000);
    }
    // 仲間: まだ連れていない 1 人が道の先で待っている。全員そろったら金のきりたんぽ（得点）
    nextPick -= dt;
    if (nextPick <= 0) {
      const left = []; for (let i = 1; i < ALL; i += 1) if (!team.includes(i) && !picks.some((p) => p.id === i)) left.push(i);
      picks.push({ id: left.length ? left[Math.floor(Math.random() * left.length)] : 0, x: W + 60, lift: Math.random() < 0.45 ? S * 1.2 : 0 }); nextPick = rnd(5, 8);
    }
    nextCoin -= dt;
    if (nextCoin <= 0) { const n = 3 + Math.floor(Math.random() * 3), lift = Math.random() < 0.5 ? S * 1.3 : S * 0.35; for (let i = 0; i < n; i += 1) coins.push({ x: W + 30 + i * S * 0.6, lift: lift + Math.sin(i / (n - 1) * Math.PI) * S * 0.5 }); nextCoin = rnd(1.6, 3.2); }
    const bx = px() - S * 0.2, bw = S * 0.4, top = G + y - S * 0.82, bot = G + y;
    for (const o of obs) { o.x -= v * dt; if (o.x < bx + bw && o.x + o.w > bx && G - o.lift - o.h < bot - 4 && G - o.lift > top + 4) { hit(); o.x = -999; } }
    for (const p of picks) {
      p.x -= v * dt;
      if (Math.abs(p.x - px()) < S * 0.55 && Math.abs((G - p.lift - S * 0.45) - (G + y - S * 0.45)) < S * 0.75) {
        if (p.id) { team.push(p.id); pop(team.length === ALL - 1 ? '全員集合！' : 'なかま！', px(), G - S * 1.6); score += team.length === ALL - 1 ? 500 : 50; } else { score += 200; pop('+200', px(), G - S * 1.6); }
        p.x = -999;
      }
    }
    for (const c of coins) { c.x -= v * dt; if (Math.abs(c.x - px()) < S * 0.4 && Math.abs((G - c.lift) - (G + y - S * 0.45)) < S * 0.55) { score += 10; c.x = -999; } }
    obs = obs.filter((o) => o.x > -200); picks = picks.filter((p) => p.x > -200); coins = coins.filter((c) => c.x > -200);
    for (const p of pops) p.t += dt; pops = pops.filter((p) => p.t < 0.9);
  };

  const spr = (id, x, foot, size, flip, frame) => {
    if (!img.complete || !img.naturalWidth) return;
    ctx.save(); ctx.translate(x, foot); if (flip) ctx.scale(-1, 1);
    ctx.drawImage(img, frame * C, id * C, C, C, -size / 2, -size, size, size); ctx.restore();
  };
  const text = (s, x, yy, size, col, align) => { ctx.font = `900 ${size}px ${FONT}`; ctx.textAlign = align || 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = '#0b1036'; ctx.strokeText(s, x, yy); ctx.fillStyle = col || '#fff'; ctx.fillText(s, x, yy); };
  const yAt = (ago) => { const want = t - ago; for (let i = trail.length - 1; i >= 0; i -= 1) if (trail[i].t <= want) return trail[i].y; return 0; };

  const draw = () => {
    ctx.clearRect(0, 0, W, H);
    const sx = shake > 0 ? (Math.random() - 0.5) * 6 : 0; ctx.save(); ctx.translate(sx, 0);
    // 空・山・雪
    const g = ctx.createLinearGradient(0, 0, 0, G); g.addColorStop(0, '#16205c'); g.addColorStop(1, '#4a5fb0'); ctx.fillStyle = g; ctx.fillRect(-8, 0, W + 16, G);
    const far = (dist * k * 0.12) % (W * 0.9); ctx.fillStyle = '#27347c';
    for (let i = -1; i < 3; i += 1) { const mx = i * W * 0.9 - far; ctx.beginPath(); ctx.moveTo(mx, G); ctx.lineTo(mx + W * 0.3, G - H * 0.36); ctx.lineTo(mx + W * 0.45, G - H * 0.22); ctx.lineTo(mx + W * 0.62, G - H * 0.44); ctx.lineTo(mx + W * 0.9, G); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,.75)'; for (const f of snow) { const fx = ((f.x * W - dist * k * 0.3 * f.s) % W + W) % W, fy = (f.y * G + t * 34 * f.s) % G; ctx.fillRect(fx, fy, 2 * f.s + 1, 2 * f.s + 1); }
    ctx.fillStyle = '#eef4ff'; ctx.fillRect(-8, G, W + 16, H - G); ctx.fillStyle = '#c9d8f5'; const tick = (dist * k) % 46; for (let x = -tick; x < W; x += 46) ctx.fillRect(x, G + 8, 18, 4);
    // 金の玉・仲間・障害物
    for (const c of coins) { ctx.fillStyle = '#ffd86a'; ctx.beginPath(); ctx.arc(c.x, G - c.lift, S * 0.11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff6c9'; ctx.fillRect(c.x - 2, G - c.lift - 3, 3, 3); }
    for (const p of picks) {
      const fy = G - p.lift - Math.sin(t * 5 + p.x) * 3;
      ctx.strokeStyle = 'rgba(255,216,106,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(p.x, fy - S * 0.42, S * 0.5 + Math.sin(t * 6) * 2, 0, 7); ctx.stroke();
      if (p.id) spr(p.id, p.x, fy, S * 0.84, false, 0); else { ctx.fillStyle = '#ffd86a'; ctx.fillRect(p.x - S * 0.09, fy - S * 0.7, S * 0.18, S * 0.56); ctx.fillStyle = '#8a5a1a'; ctx.fillRect(p.x - S * 0.03, fy - S * 0.14, S * 0.06, S * 0.14); }
    }
    for (const o of obs) {
      const ox = o.x, oy = G - o.lift;
      if (o.kind === 'snow') { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#7f96d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ox + o.w / 2, oy - o.h * 0.42, o.w * 0.5, Math.PI, 0); ctx.lineTo(ox + o.w, oy); ctx.lineTo(ox, oy); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#0b1036'; ctx.fillRect(ox + o.w * 0.3, oy - o.h * 0.6, 4, 4); ctx.fillRect(ox + o.w * 0.6, oy - o.h * 0.6, 4, 4); }
      else if (o.kind === 'ice') { ctx.fillStyle = '#9fe0ff'; ctx.strokeStyle = '#3f7fd0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + o.w * 0.3, oy - o.h * 0.7); ctx.lineTo(ox + o.w * 0.5, oy - o.h); ctx.lineTo(ox + o.w * 0.72, oy - o.h * 0.6); ctx.lineTo(ox + o.w, oy); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      else { ctx.fillStyle = '#dfe9ff'; ctx.strokeStyle = '#7f96d8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ox + o.w / 2, oy - o.h / 2, o.w / 2, 0, 7); ctx.fill(); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.moveTo(ox + o.w + 6, oy - o.h * 0.7); ctx.lineTo(ox + o.w + 26, oy - o.h * 0.7); ctx.moveTo(ox + o.w + 6, oy - o.h * 0.3); ctx.lineTo(ox + o.w + 20, oy - o.h * 0.3); ctx.stroke(); }
    }
    // 仲間の列（後ろほど小さく。先頭の動きを少し遅れてなぞる）→ アキタ
    const run = mode === 'run', fr = run ? Math.floor(t * 9) % 3 : 0;
    for (let i = team.length - 1; i >= 0; i -= 1) { const gap = S * 0.42 * (i + 1); spr(team[i], px() - gap, G + yAt(0.07 * (i + 1)), S * 0.8, false, run ? (fr + i) % 3 : 0); }
    if (!(inv > 0 && Math.floor(t * 14) % 2)) spr(0, px(), G + y, S, true, y < 0 ? 1 : fr);
    for (const p of pops) { ctx.globalAlpha = 1 - p.t / 0.9; text(p.text, p.x, p.y - p.t * 40, Math.round(S * 0.36), p.col); ctx.globalAlpha = 1; }
    ctx.restore();
    // 得点と仲間の数
    text(String(Math.floor(score)), 10, 26, 22, '#fff', 'left'); text(`最高 ${Math.max(best, Math.floor(score))}`, W - 10, 24, 15, '#ffd86a', 'right');
    if (run) for (let i = 0; i < ALL - 1; i += 1) { ctx.fillStyle = i < team.length ? '#ffd86a' : 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(14 + i * 13, 40, 4.5, 0, 7); ctx.fill(); }
    if (mode === 'idle') {
      for (let i = 1; i < 5; i += 1) spr(i, px() + S * 0.75 * i + S * 0.6, G, S * 0.8, false, Math.floor(performance.now() / 300 + i) % 3);
      text('きずなラン', W / 2, H * 0.3, Math.round(Math.min(34, W * 0.085)), '#ffd86a'); text('タップでジャンプ', W / 2, H * 0.3 + 34, 18);
    } else if (mode === 'over') {
      ctx.fillStyle = 'rgba(11,16,54,.55)'; ctx.fillRect(0, 0, W, H);
      text(`${Math.floor(score)}`, W / 2, H * 0.36, 40, '#ffd86a'); text(`なかま ${team.length} 人`, W / 2, H * 0.36 + 30, 17); text('タップでもう1回', W / 2, H * 0.36 + 66, 19);
    }
  };

  let last = 0;
  const loop = (now) => {
    requestAnimationFrame(loop);
    if (!cv.offsetParent) { last = 0; return; }                       // 待ち画面が出ていない間は止める
    const r = cv.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) { if (!fit()) return; }
    const dt = last ? Math.min(0.033, (now - last) / 1000) : 0; last = now;
    if (mode === 'run') update(dt);
    draw();
  };
  requestAnimationFrame(loop);
  window.KZ = { playing: () => mode === 'run' };
})();
