// 会社 / インターン の切り替え: タブを押すか、横にスワイプすると、インクが飛び散って画面をぬりつぶし、相手のページへ。
// 着いた側では、ぬられたインクがはじけて消える。まん中の文字はスプレーで書いた落書き風
(() => {
  const root = document.documentElement, KEY = 'ifjuku-sw', NAME = { corp: '会社', intern: 'インターン' };
  const INK = { corp: ['#2447ff', '#11206e', '#7fe3ff', '#fff'], intern: ['#ffd21f', '#e8590c', '#fff27a', '#1a1206'] };   // ぬる色・影の色・光の色・文字の色
  const FONT = '"Dela Gothic One", "Zen Maru Gothic", sans-serif';
  const page = /intern/.test(location.pathname) ? 'intern' : 'corp'; root.dataset.page = page;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 落書き風の太い文字（使う字だけを読みこむ）
  { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Dela+Gothic+One&text=' + encodeURIComponent('会社インターン募集中！こんな人にオススメLv1234練習担当広がる報酬') + '&display=swap'; document.head.appendChild(l); }
  const fontReady = () => (document.fonts && document.fonts.load ? document.fonts.load(`400 40px ${FONT}`, '会社インターン').catch(() => {}) : Promise.resolve());
  fontReady();

  // ---- インクを描く ----
  let cv = null, g = null, W = 0, H = 0, dpr = 1;
  const mount = () => { if (cv) return; cv = document.createElement('canvas'); cv.className = 'ink'; cv.setAttribute('aria-hidden', 'true'); dpr = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); g = cv.getContext('2d'); document.body.appendChild(cv); };
  const unmount = () => { if (cv) cv.remove(); cv = g = null; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  // しぶき 1 つ: まん中のかたまり + まわりのとげ + 飛んだしずく（形は作った時に決め、大きさだけ時間で変える）
  const splat = (x, y, r, at) => {
    const n = 9 + Math.floor(Math.random() * 6), arms = [], dots = [];
    for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2 + rnd(-0.2, 0.2); arms.push({ a, len: rnd(1.15, 2.1), w: rnd(0.16, 0.34) }); }
    for (let i = 0; i < 12; i += 1) { const a = rnd(0, Math.PI * 2); dots.push({ a, d: rnd(1.5, 3.1), r: rnd(0.07, 0.24) }); }
    return { x, y, r, at, arms, dots, wob: rnd(0, 7) };
  };
  const drawSplat = (s, k, col) => {   // k = 0→1（広がり具合）
    if (k <= 0) return; const e = 1 - (1 - k) ** 3, r = s.r * e; g.fillStyle = col; g.beginPath();
    for (let i = 0; i <= 40; i += 1) { const a = (i / 40) * Math.PI * 2, rr = r * (1 + Math.sin(a * 5 + s.wob) * 0.08 + Math.sin(a * 9 + s.wob * 2) * 0.05); g.lineTo(s.x + Math.cos(a) * rr, s.y + Math.sin(a) * rr); }
    g.fill();
    for (const m of s.arms) { const L = r * m.len * Math.min(1, k * 1.5), w = r * m.w, ca = Math.cos(m.a), sa = Math.sin(m.a); g.beginPath(); g.moveTo(s.x - sa * w, s.y + ca * w); g.quadraticCurveTo(s.x + ca * L * 0.6 - sa * w * 0.35, s.y + sa * L * 0.6 + ca * w * 0.35, s.x + ca * L, s.y + sa * L); g.quadraticCurveTo(s.x + ca * L * 0.6 + sa * w * 0.35, s.y + sa * L * 0.6 - ca * w * 0.35, s.x + sa * w, s.y - ca * w); g.fill(); g.beginPath(); g.arc(s.x + ca * L, s.y + sa * L, w * 0.42, 0, 7); g.fill(); }
    for (const d of s.dots) { const dd = r * d.d * Math.min(1, k * 1.3); g.beginPath(); g.arc(s.x + Math.cos(d.a) * dd, s.y + Math.sin(d.a) * dd, s.r * d.r * e, 0, 7); g.fill(); }
  };
  // 画面いっぱいになるように、しぶきをばらまく（最初の 1 つは押した所・スワイプした所から）
  const plan = (ox, oy) => { const R = Math.max(W, H), list = [splat(ox, oy, R * 0.34, 0)]; for (let i = 0; i < 13; i += 1) list.push(splat(rnd(0, W), rnd(0, H), R * rnd(0.16, 0.3), 0.05 + i * 0.022)); list.push(splat(W / 2, H / 2, R * 0.75, 0.2)); return list; };
  // 落書き風の文字: ななめ・太いふち・ずらした影・たれたインク
  const word = (text, to, k) => {
    if (k <= 0) return; const c = INK[to], fs = Math.min(W * (text.length > 3 ? 0.17 : 0.3), H * 0.2), e = k < 1 ? 1 + (1 - k) ** 2 * 0.9 : 1;
    g.save(); g.translate(W / 2, H / 2); g.rotate(-0.1); g.scale(e, e); g.globalAlpha = Math.min(1, k * 2.2);
    g.font = `400 ${fs}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.transform(1, 0, -0.16, 1, 0, 0);
    const main = to === 'corp' ? '#fff' : '#1a1206', edge = to === 'corp' ? '#0a1140' : '#fff', pop = to === 'corp' ? '#ffd21f' : '#ff3d7f';
    g.lineWidth = fs * 0.3; g.strokeStyle = pop; g.strokeText(text, fs * 0.07, fs * 0.09);                // ずらした色の影
    g.lineWidth = fs * 0.22; g.strokeStyle = edge; g.strokeText(text, 0, 0);
    // たれたインク（ふちの色で、文字の下から数本）
    g.fillStyle = edge; const tw = g.measureText(text).width; for (let i = 0; i < 5; i += 1) { const dx = -tw / 2 + tw * (0.12 + i * 0.19), len = fs * (0.3 + ((i * 37) % 5) * 0.09) * Math.min(1, k * 1.4), w = fs * 0.07; g.fillRect(dx - w / 2, fs * 0.42, w, len); g.beginPath(); g.arc(dx, fs * 0.42 + len, w * 0.75, 0, 7); g.fill(); }
    g.fillStyle = main; g.fillText(text, 0, 0);
    g.globalAlpha *= 0.55; g.fillStyle = c[2]; g.fillRect(-tw / 2, -fs * 0.34, tw * 0.5, fs * 0.05);   // スプレーの光
    g.restore();
  };

  // 出ていく側: インクが飛び散って画面をぬりつぶす
  const cover = (to, ox, oy, done) => {
    mount(); const list = plan(ox * dpr, oy * dpr), c = INK[to], D = reduce ? 0.01 : 0.62, t0 = performance.now(); let fin = false;
    const frame = (now) => {
      const t = (now - t0) / 1000 / D; g.clearRect(0, 0, W, H);
      for (const s of list) drawSplat({ ...s, x: s.x + s.r * 0.05, y: s.y + s.r * 0.07 }, (t - s.at) / 0.55, c[1]);   // 影の色を少しずらして下に
      for (const s of list) drawSplat(s, (t - s.at) / 0.55, c[0]);
      if (t > 0.95) { g.fillStyle = c[0]; g.fillRect(0, 0, W, H); }
      word(NAME[to], to, (t - 0.35) / 0.4);
      if (t >= 1.15) { if (!fin) { fin = true; done(); } return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };
  // 着いた側: ぬられた画面に穴があいて広がり、インクがはじけて消える
  const reveal = (to) => {
    mount(); const c = INK[to], holes = plan(W / 2, H * 0.45), D = reduce ? 0.01 : 0.7; let t0 = 0;
    g.fillStyle = c[0]; g.fillRect(0, 0, W, H); word(NAME[to], to, 1); root.classList.remove('sw-in');
    const frame = (now) => {
      if (!t0) t0 = now + 260; const t = Math.max(0, (now - t0) / 1000 / D);
      g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.fillStyle = c[0]; g.fillRect(0, 0, W, H); word(NAME[to], to, 1);
      g.globalCompositeOperation = 'destination-out'; for (const s of holes) drawSplat(s, (t - s.at) / 0.6, '#000'); g.globalCompositeOperation = 'source-over';
      if (t >= 1.05) { unmount(); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  // 着いた側: 直前に切り替えで来たなら、ぬられた状態から始める（絵が出る前に、まず色だけかぶせておく）
  let came = false; try { const t = +sessionStorage.getItem(KEY); came = t && Date.now() - t < 6000; sessionStorage.removeItem(KEY); } catch (e) { /* 使えない環境ではそのまま */ }
  if (came) { root.dataset.sw = page; root.dataset.swLabel = NAME[page]; root.classList.add('sw-in'); const go = () => fontReady().then(() => reveal(page)); if (document.body) go(); else addEventListener('DOMContentLoaded', go); setTimeout(() => root.classList.remove('sw-in'), 2500); }
  window.__swCame = came;   // 会社のページは、切り替えで戻ってきたときは幕開けの演出を省く
  addEventListener('pageshow', (e) => { if (e.persisted) { busy = false; unmount(); root.classList.remove('sw-in'); document.querySelectorAll('.tabs2.sw').forEach((n) => { n.classList.remove('going'); n.querySelectorAll('a.to').forEach((a) => a.classList.remove('to')); }); } });

  // 切り替える
  let busy = false;
  const go = (ox, oy) => {
    if (busy) return; const to = page === 'corp' ? 'intern' : 'corp', nav = document.querySelector('.tabs2.sw'), a = nav && nav.querySelector('a:not(.on)'); if (!a) return; busy = true;
    nav.classList.add('going'); a.classList.add('to');
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (err) { /* そのまま進む */ }
    fontReady().then(() => cover(to, ox, oy, () => { location.href = a.href; }));
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.tabs2.sw a'); if (!a) return;
    if (a.classList.contains('on')) { e.preventDefault(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); go(e.clientX || innerWidth / 2, e.clientY || 40);
  });
  // 横スワイプ: 会社では左へ払うとインターン、インターンでは右へ払うと会社（タブの並びと同じ向き）
  let st = null;
  const skip = (el) => { for (let n = el; n && n !== document.body; n = n.parentNode) { if (n.nodeType !== 1) continue; if (/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(n.tagName) && n.id !== 'bg') return true; if (n.hasAttribute('data-noswipe') || n.isContentEditable) return true; const cs = getComputedStyle(n); if (/(auto|scroll)/.test(cs.overflowX) && n.scrollWidth > n.clientWidth + 4) return true; } return false; };
  addEventListener('touchstart', (e) => { st = e.touches.length === 1 && document.querySelector('.tabs2.sw') && !skip(e.target) ? { x: e.touches[0].clientX, y: e.touches[0].clientY, at: performance.now() } : null; }, { passive: true });
  addEventListener('touchend', (e) => {
    if (!st) return; const p = e.changedTouches[0], dx = p.clientX - st.x, dy = p.clientY - st.y, dt = performance.now() - st.at; st = null;
    if (dt > 600 || Math.abs(dx) < 80 || Math.abs(dx) < Math.abs(dy) * 2) return;
    if ((page === 'corp' && dx < 0) || (page === 'intern' && dx > 0)) go(p.clientX, p.clientY);
  }, { passive: true });
  addEventListener('touchcancel', () => { st = null; }, { passive: true });
  window.__swGo = go;   // 確認用
})();
