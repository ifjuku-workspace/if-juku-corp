// if塾株式会社 3Dの旅: スクロールと中身の出し入れ、幕開け、紙（ひらく）、各場面の部品
import { createJourney, STAGES } from './scene.js';

const root = document.documentElement, body = document.body;
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const clamp = (v) => Math.min(1, Math.max(0, v));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = $('.top');
const began = performance.now();
const qs = new URLSearchParams(location.search);
const wide = () => innerWidth >= 820;

/* ---------- 背景の 3D ---------- */
let glbP = 0;
const journey = createJourney($('#bg'), { onProgress: (p) => { glbP = p; } });
if (!journey) root.classList.add('nogl');
if (journey && !qs.has('fast') && !qs.has('bg') && !qs.has('t')) journey.hold = true;
if (qs.has('bg')) root.classList.add('bgonly');

/* ---------- スクロールと中身 ---------- */
const stopEls = $$('.stop');
// class="extra" の場面は3Dの場面を増やさない（1つ前の場面と同じ場所で出す）
{ const main = stopEls.filter((el) => !el.classList.contains('extra')).length; let n = -1; stopEls.forEach((el) => { if (!el.classList.contains('extra')) n += 1; el.dataset.t = (Math.max(0, n) / (main - 1)).toFixed(5); }); }
const nextEl = $('#next'), nextT = $('#nextT'), foot = $('#foot'), endEl = $('#end'), linePage = $('#linepage'), outro = $('#outro');
let anchors = [], stops = [], lastTitle = null;
function measure() {
  const vh = innerHeight, vw = innerWidth, hd = parseFloat(getComputedStyle(root).getPropertyValue('--hd')) || 0;
  const max = Math.max(1, root.scrollHeight - vh);
  anchors = [{ y: 0, t: 0 }]; stops = [];
  stopEls.forEach((el) => {
    const pin = el.firstElementChild, fit = pin.firstElementChild, box = fit.firstElementChild;
    fit.style.setProperty('--fit', Math.min(1, (vh - hd - 14) / Math.max(1, box.offsetHeight), (vw - 12) / Math.max(1, box.offsetWidth)).toFixed(4));
    const first = el.classList.contains('first'), last = el.classList.contains('last');
    const top = el.getBoundingClientRect().top + scrollY;
    const ys = first ? 0 : Math.min(max, top), ye = Math.min(max, Math.max(ys, top + el.offsetHeight - (last ? vh * 0.95 : 0)));
    const t = +el.dataset.t;
    anchors.push({ y: ys, t }, { y: ye, t });
    stops.push({ el, pin, ys, ye, first, t, shade: +(el.dataset.shade ?? 1), title: el.dataset.title || '', rev: $$('[data-rev]', el), pops: $$('[data-pop]', el).map((x, i) => [x.dataset.pop ? +x.dataset.pop - 0.5 : i, x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), types: $$('[data-type]', el), flips: $$('[data-flip]', el).map((f) => ({ el: f, pgs: $$('.pg', f), nodes: $$('[data-node]', el), dots: $$('[data-dots] i', el) })) });
  });
  anchors.push({ y: max, t: 1 });
  const ef = $('.fit', endEl), eb = ef.firstElementChild;
  ef.style.setProperty('--fit', Math.min(1, (vh - hd - 18) / Math.max(1, eb.offsetHeight), (vw - 12) / Math.max(1, eb.offsetWidth)).toFixed(4));
}
function tAt(y) {
  for (let i = 1; i < anchors.length; i++) if (y <= anchors[i].y) { const d = anchors[i].y - anchors[i - 1].y; return d <= 0 ? anchors[i].t : anchors[i - 1].t + ((y - anchors[i - 1].y) / d) * (anchors[i].t - anchors[i - 1].t); }
  return 1;
}
function setTitle(title) {
  if (title === lastTitle) return; lastTitle = title;
  const lines = title ? title.split('|') : []; let n = 0;
  nextT.innerHTML = lines.map((l) => '<span style="display:block;white-space:nowrap">' + [...l].map((ch) => `<i style="--i:${n++}">${ch}</i>`).join('') + '</span>').join('');
  nextT.style.setProperty('--n', n);
  // 半角は幅が半分なので 0.6 文字ぶんに数える（英字の題名を小さくしすぎない）
  nextT.style.setProperty('--m', Math.max(2.4, ...lines.map((l) => [...l].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 0.62 : 1), 0))));
}
let activeId = ''; const FLIP = 0.8;
function onScroll() {
  const y = scrollY, vh = innerHeight, F = vh * 0.12;
  header.style.setProperty('--progress', clamp(y / Math.max(1, root.scrollHeight - vh)));
  if (journey && !qs.has('t')) journey.setTarget(tAt(y));
  let shade = 0, vis = 0, title = '', p = 0, out = 0, prevEnd = 0, found = false, on = '';
  for (const s of stops) {
    const a = s.first ? 1 : clamp((y - (s.ys - F)) / F), b = clamp((s.ye + F - y) / F), v = Math.min(a, b), e = v * v * (3 - 2 * v);
    s.pin.style.opacity = e.toFixed(3); s.pin.style.visibility = v > 0.001 ? 'visible' : 'hidden';
    s.pin.style.setProperty('--in', e.toFixed(3)); s.pin.toggleAttribute('data-on', v > 0.6);
    if (v > 0.6) on = s.el.id;
    // 場面の中でスクロールすると、1つずつ出てくる。出きったら、せりふを1文字ずつ
    if (s.rev.length) { const q = clamp((y - s.ys) / Math.max(1, (s.ye - s.ys) * 0.82)), n = s.rev.length; s.rev.forEach((el, i) => el.classList.toggle('in', v > 0.2 && q >= i / n - 0.001)); }
    // めくる場面: スクロールの進みぐあいで、何枚めを見せるかが決まる
    // 最後の1枚は、読み終わるまで長めに止まる（FLIP = めくりに使う区間の割合）
    for (const f of s.flips) { const n = f.pgs.length, k = Math.min(n - 1, Math.floor(clamp((y - s.ys) / Math.max(1, (s.ye - s.ys) * FLIP)) * n)); if (f.k !== k) { f.k = k; f.el.dataset.k = k; s.pin.style.setProperty('--k', k); f.pgs.forEach((p, i) => { p.classList.toggle('past', i < k); p.classList.toggle('on', i === k); }); f.nodes.forEach((d, i) => { d.classList.toggle('on', i <= k); d.classList.toggle('cur', i === k); }); f.dots.forEach((d, i) => d.classList.toggle('on', i === k)); } }
    for (const el of s.types) { const rv = el.closest('[data-rev]'), pg = el.closest('.pg'), mine = (!rv || rv.classList.contains('in')) && (!pg || pg.classList.contains('on')); if (v > 0.6 && mine && !el._t) typeOut(el); else if ((v < 0.05 || !mine) && el._t) { clearTimeout(el._t); el._t = 0; el.classList.remove('done'); $$('i', el).forEach((c) => c.classList.remove('on')); } }
    // 「どんな会社？」: スクロールに合わせて、人物・3つの柱・3つの約束が1つずつポンと出る
    if (s.pops.length) { const R = Math.max(1, s.ye - s.ys), q = s.first ? clamp((y - s.ys - R * 0.4) / (R * 0.42)) : clamp((y - s.ys + F * 0.6) / (R * 0.62)), n = s.pops.length; s.pops.forEach((el, i) => el.classList.toggle('in', q >= (i + 0.4) / (n + 0.4))); }
    shade = Math.max(shade, e * s.shade); vis = Math.max(vis, v);
    if (!found && s.ys > y) {
      found = true; title = s.title;
      const gs = prevEnd + F, ge = s.ys - F, q = ge > gs ? (y - gs) / (ge - gs) : 1;
      p = clamp((q - 0.36) / 0.42); out = e;
    }
    prevEnd = s.ye;
  }
  root.style.setProperty('--shade', shade.toFixed(3));
  setTitle(title); nextEl.style.setProperty('--p', p.toFixed(3)); nextEl.style.setProperty('--out', out.toFixed(3));
  body.toggleAttribute('data-reading', vis > 0.25);
  const ftop = foot.getBoundingClientRect().top, etop = endEl.getBoundingClientRect().top;
  const f = clamp((vh - ftop) / (vh * 0.85)), g0 = clamp((vh * 0.62 - etop) / (vh * 0.5)), h0 = clamp((vh * 0.45 - etop) / (vh * 0.8));
  foot.style.setProperty('--f', f.toFixed(3)); foot.style.setProperty('--g', (g0 * g0 * (3 - 2 * g0)).toFixed(3)); foot.style.setProperty('--h', (h0 * h0 * (3 - 2 * h0)).toFixed(3));
  const k0 = clamp((-etop - vh * 1.3) / (vh * 0.75)); foot.style.setProperty('--k', (k0 * k0 * (3 - 2 * k0)).toFixed(3)); outro.toggleAttribute('inert', k0 < 0.85);
  linePage.toggleAttribute('inert', h0 < 0.85 || k0 > 0.3);
  body.toggleAttribute('data-foot', f > 0.04); body.toggleAttribute('data-nofab', !!on && $('#' + CSS.escape(on)).hasAttribute('data-nofab'));
  if (on !== activeId) { activeId = on; if (on) $$('[data-count]', document.getElementById(on)).forEach(countUp); $$('video[data-play]').forEach((v) => { const mine = v.closest('.stop').id === on; if (mine && !reducedMotion) v.play().catch(() => {}); else v.pause(); }); }
}
function countUp(el) {
  const to = +el.dataset.count, t0 = performance.now(); cancelAnimationFrame(el._c);
  const tick = (now) => { const q = clamp((now - t0) / 1300), e = 1 - Math.pow(1 - q, 3); el.textContent = Math.round(to * e); if (q < 1) el._c = requestAnimationFrame(tick); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) el.textContent = to; else el._c = requestAnimationFrame(tick);
}
function typeOut(el) {
  if (!el.firstChild) el.innerHTML = [...el.dataset.type].map((c) => `<i>${c}</i>`).join('');
  const cs = $$('i', el); let n = 0; el.classList.remove('done');
  if (reducedMotion) {
    cs.forEach(c => c.classList.add('on'));
    el.classList.add('done');
    el._t = -1;
    return;
  }
  const step = () => { if (n >= cs.length) { el.classList.add('done'); el._t = 1; return; } cs[n++].classList.add('on'); el._t = setTimeout(step, /[、。！？]/.test(cs[n - 1].textContent) ? 220 : 55); };
  el._t = setTimeout(step, +el.dataset.wait || 250);
}
let backY = null;
function go(id) {
  const s = stops.find((x) => x.el.id === id); if (!s) return;
  backY = id === 'contact' ? scrollY : null;
  closeSheet();
  scrollTo({ top: s.first ? 0 : s.ys + Math.min(60, (s.ye - s.ys) * 0.3), behavior: 'instant' });
  if (journey) journey.jump(s.t); onScroll();
}

/* ---------- 「ひらく」で出る紙 ---------- */
const sheets = $('#sheets'); let lastFocus = null;
// まんが: 横スワイプでめくる（右から左へ読む）。ボタンと、絵の左右タップでも進む
{ const cmx = $('#cmx'); if (cmx) { const pgs = $$('figure', cmx), nEl = $('#cmxN b'), prev = $('[data-cm="-1"]'), next = $('[data-cm="1"]');
  const idx = () => Math.max(0, Math.min(pgs.length - 1, Math.round(Math.abs(cmx.scrollLeft) / Math.max(1, cmx.clientWidth))));
  const show = () => { const c = idx(); nEl.textContent = c + 1; prev.disabled = c === 0; next.disabled = c === pgs.length - 1; };
  const to = (i, smooth = true) => { i = Math.max(0, Math.min(pgs.length - 1, i)); cmx.scrollTo({ left: -i * cmx.clientWidth, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' }); if (!smooth) show(); };
  cmx.addEventListener('scroll', show, { passive: true }); show();
  document.addEventListener('click', (e) => { const b = e.target.closest('[data-cm]'); if (b) { to(idx() + +b.dataset.cm); return; }
    if (e.target.closest('[data-open="s-comic"]')) { setTimeout(() => to(0, false), 0); return; }
    const f = e.target.closest('#cmx figure'); if (f) { const r = cmx.getBoundingClientRect(); to(idx() + (e.clientX < r.left + r.width / 2 ? 1 : -1)); } });
  addEventListener('keydown', (e) => { if (!$('#s-comic').classList.contains('on')) return; if (e.key === 'ArrowLeft') to(idx() + 1); if (e.key === 'ArrowRight') to(idx() - 1); });
} }
function openSheet(id) {
  const sh = document.getElementById(id); if (!sh) return;
  if (!sheets.classList.contains('on')) lastFocus = document.activeElement;
  $$('.sheet.on', sheets).forEach((x) => x.classList.remove('on'));
  sh.classList.add('on'); sheets.classList.add('on'); sh.scrollTop = 0; root.style.overflow = 'hidden';
  const v = $('video[data-src-sp]', sh); if (v) { if (!v.src) v.src = wide() ? v.dataset.srcPc : v.dataset.srcSp; v.play().catch(() => {}); }
  $('.x', sh)?.focus({ preventScroll: true });
}
function closeSheet() {
  if (!sheets.classList.contains('on')) return;
  $$('.sheet.on video', sheets).forEach((v) => v.pause());
  $$('.sheet.on', sheets).forEach((x) => x.classList.remove('on')); sheets.classList.remove('on'); root.style.overflow = '';
  lastFocus?.focus?.({ preventScroll: true });
}
document.addEventListener('click', (e) => {
  const o = e.target.closest('[data-open]'); if (o) { e.preventDefault(); openSheet(o.dataset.open); return; }
  const nx = e.target.closest('[data-next]'); if (nx) { const ts = $$('.tab', nx.closest('[data-tabs]')), k = ts.findIndex((t) => t.getAttribute('aria-selected') === 'true'); ts[(k + 1) % ts.length].click(); return; }
  // 相談の場面の「とじる」: 来る前の場所へもどる（スクロールで来たときは、1つ前の場面へ）
  if (e.target.closest('[data-back]')) { e.preventDefault(); const i = stops.findIndex((x) => x.el.id === 'contact'), pv = stops[i - 1]; const y = backY ?? (pv ? pv.ys + (pv.ye - pv.ys) * 0.5 : 0); backY = null; scrollTo({ top: y, behavior: 'instant' }); if (journey) journey.jump(tAt(y)); onScroll(); return; }
  const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
  const fl = e.target.closest('[data-flip]'); if (fl && !e.target.closest('a, button')) { const s = stops.find((x) => x.el.contains(fl)); if (s) scrollBy({ top: (s.ye - s.ys) * FLIP / $$('.pg', fl).length + 2, behavior: reducedMotion ? 'instant' : 'smooth' }); return; }
  if (e.target.closest('[data-close]') || e.target === sheets) closeSheet();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });

/* ---------- コースの切り替え ---------- */
$$('[data-tabs]').forEach((box) => $$('.tab', box).forEach((tab) => tab.addEventListener('click', () => {
  $$('.tab', box).forEach((t) => t.setAttribute('aria-selected', t === tab)); $$('.pane', box).forEach((p) => p.classList.toggle('on', p.dataset.pane === tab.dataset.tab));
  measure(); onScroll();
})));

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- 会社案内（10枚を1枚ずつ）---------- */
{ const img = $('#deckImg'), no = $('#deckNo'); let i = 0;
  const show = () => { i = (i + 10) % 10; const n = String(i + 1).padStart(2, '0'); img.src = `journey/img/slide_${n}.webp`; img.alt = `会社案内 ${i + 1}枚目`; no.textContent = `${i + 1} / 10`; };
  $('#deckPrev').onclick = () => { i--; show(); }; $('#deckNext').onclick = () => { i++; show(); }; }

/* ---------- お問い合わせ（今のページと同じく、メールソフトを開く）---------- */
$('#contactForm').addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target, name = f.elements.name, bodyEl = f.elements.body, note = $('#formNote');
  if (!name.value.trim() || !bodyEl.value.trim()) { note.textContent = 'お名前とご相談内容をご記入ください。'; (name.value.trim() ? bodyEl : name).focus(); return; }
  const type = f.elements.type.value, subject = `【ご相談】${type}（${name.value.trim()}）`, text = `お名前・会社名: ${name.value.trim()}\nご相談の種類: ${type}\n\n${bodyEl.value.trim()}`;
  location.href = `mailto:info@if-juku.net?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
});

/* ---------- めくる場面のしるし・図のます目 ---------- */
$$('[data-flip]').forEach((f) => { const pgs = $$('.pg', f), d = $('[data-dots]', f.closest('.stop')); pgs.forEach((p, i) => { p.style.zIndex = pgs.length - i; p.classList.toggle('on', i === 0); }); f.dataset.k = 0; $$('[data-node]', f.closest('.stop')).forEach((d, i) => { d.classList.toggle('on', i === 0); d.classList.toggle('cur', i === 0); }); if (d) d.innerHTML = pgs.map((_, i) => `<i${i ? '' : ' class="on"'}></i>`).join(''); });
$$('[data-cells]').forEach((c) => { const ic = c.dataset.icon; c.innerHTML = Array.from({ length: +c.dataset.cells }, (_, i) => `<i ${ic ? `class="fa-solid ${ic}" ` : ''}style="--i:${i}"></i>`).join(''); });

/* ---------- はじめる ---------- */
measure(); onScroll();
if (qs.has('t') && journey) journey.jump(+qs.get('t'));
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { journey?.resize(); measure(); onScroll(); });
new ResizeObserver(() => { measure(); onScroll(); }).observe($('main'));
$$('.pin img').forEach((im) => { if (!im.complete) im.addEventListener('load', () => { measure(); onScroll(); }, { once: true }); });

/* ---------- 幕開け: 黒い画面にコードが打たれ、Hello, if(塾) が出て、左右にひらく ---------- */
{ // ぱっと見はふつうの英語のコード。よく読むと if(塾) の考え方になっている
  const TEXT = 'import { you } from "if(juku)";\n\nlet wish = you.dream("what if");\nfor (const step of wish.steps) {\n  if (!step.doable) continue;\n  try { step.start(); }\n  catch (e) { step.retry(); }\n  while (step.works) {\n    you.reward += step.keepOn();\n  }\n}\nreturn you.life.open();';
  const SRC = []; TEXT.replace(/("[^"]*")|\b(import|from|let|const|for|of|if|continue|try|catch|while|return)\b|([A-Za-z_]\w*)(?=\()|([\s\S])/g, (m, str, kw, fn) => { const c = str ? 's' : kw ? 'k' : fn ? 'f' : ''; const l = SRC[SRC.length - 1]; if (l && l[0] === c && !c) l[1] += m; else SRC.push([c, m]); return m; });
  { const cf = $('#cfs'), cols = ['#ffb52e', '#ffe27a', '#ff8a3c', '#7fe3ff', '#ffffff']; let h = ''; for (let i = 0; i < 66; i++) { const a = (i / 66) * Math.PI * 2 + (i % 3) * 0.2, d = 26 + (i * 37 % 44); h += `<i style="--x:${(Math.cos(a) * d).toFixed(1)}vmin;--y:${(Math.sin(a) * d * 0.9 - 6).toFixed(1)}vmin;--r:${i * 67 % 360}deg;--w:${i % 3 ? 2.6 : 1.4}vmin;--h:${i % 3 ? 1.3 : 4}vmin;--c:${cols[i % 5]};--d:${((i % 3) * 0.6 + (i % 5) * 0.03).toFixed(2)}s"></i>`; } cf.innerHTML = h; }
  { // 「Hello, if(塾)」を1文字ずつ判子のように出す
    let k = 0; const wrap = (t) => [...t].map((ch) => `<span style="--i:${k++}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join(''); const hb = $('#stg > b'); hb.innerHTML = [...hb.childNodes].map((nd) => nd.nodeType === 3 ? wrap(nd.textContent) : `<i>${wrap(nd.textContent)}</i>`).join(''); }
  const code = $('#code'), bar = $('#bar'), total = SRC.reduce((a, s) => a + [...s[1]].length, 0);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fast = qs.has('fast') || qs.has('bg') || qs.has('t');
  let n = 0, done = false;
  // 世界につながる: コードがうにゃうにゃと歪んで吸いこまれ、空間のうずがひらいて、みんなが飛び出す
  let warpOn = false;
  const warp = () => {
    const cv = $('#vortex'), g = cv.getContext('2d'), wT = $('#wobT'), wD = $('#wobD'), box = $('#crew'); if (!g) { body.classList.add('opened'); return; }
    const dpr = Math.min(1.5, devicePixelRatio || 1); let W = 0, H = 0; const size = () => { W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr); }; size(); addEventListener('resize', size);
    const t0 = performance.now(), OPEN = 1.55; let opened = false; warpOn = true;
    const draw = (now) => { if (!warpOn) return; const t = (now - t0) / 1000, w = Math.min(1, t / OPEN), o = Math.max(0, Math.min(1, (t - OPEN) / 0.5));
      const r = box.getBoundingClientRect(), cx = (r.left + r.width / 2) * dpr, cy = (r.top + r.height * 0.5) * dpr, R = Math.hypot(W, H) * 0.62;
      // 文字のゆがみ（だんだん強く）
      if (t < OPEN + 0.1) { wD.setAttribute('scale', (w * w * 130).toFixed(1)); wT.setAttribute('baseFrequency', `${(0.006 + w * 0.02).toFixed(4)} ${(0.012 + w * 0.03 + Math.sin(t * 9) * 0.004).toFixed(4)}`); }
      g.globalCompositeOperation = 'source-over'; g.fillStyle = o > 0 ? `rgba(${Math.round(10 + o * 20)},${Math.round(13 + o * 40)},${Math.round(44 + o * 90)},0.5)` : `rgba(0,0,6,${0.34 - w * 0.12})`; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      // うねる輪: 奥から手前へ流れ、波うち、ねじれる
      const N = 22, amp = (0.05 + w * 0.3) * (1 - o * 0.75), tw = t * (1.2 + w * 3);
      for (let i = 0; i < N; i++) { const f = ((i / N + t * (0.16 + w * 0.5)) % 1), rad = Math.pow(f, 1.7) * R + 4 * dpr, k = 3 + (i % 4); g.beginPath();
        for (let a = 0; a <= 64; a++) { const th = a / 64 * Math.PI * 2, rr = rad * (1 + amp * Math.sin(th * k + tw + i * 0.9) + amp * 0.5 * Math.sin(th * (k + 3) - tw * 1.7 + i)), x = cx + Math.cos(th + f * 2.5 * w + tw * 0.15) * rr, y = cy + Math.sin(th + f * 2.5 * w + tw * 0.15) * rr * 0.92; a ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.closePath(); g.lineWidth = (1 + f * 7) * dpr; g.strokeStyle = `hsla(${(190 + i * 11 + t * 150) % 360},95%,${58 + o * 14}%,${(0.16 + f * 0.6) * (0.35 + w * 0.65)})`; g.stroke(); }
      // うずの腕
      for (let s = 0; s < 4; s++) { g.beginPath(); for (let q = 0; q <= 60; q++) { const f = q / 60, th = s * Math.PI / 2 + f * (2.5 + w * 5) + t * (1 + w * 4), rr = f * R * (0.25 + w * 0.75); const x = cx + Math.cos(th) * rr, y = cy + Math.sin(th) * rr * 0.92; q ? g.lineTo(x, y) : g.moveTo(x, y); } g.lineWidth = (2 + w * 5) * dpr; g.strokeStyle = `hsla(${(40 + s * 70 + t * 90) % 360},100%,70%,${0.1 + w * 0.3 - o * 0.2})`; g.stroke(); }
      // 中心の光（ひらくと、まぶしい入口になる）
      const cr = (0.03 + w * w * 0.1 + o * 0.42) * R, gr = g.createRadialGradient(cx, cy, 0, cx, cy, cr); gr.addColorStop(0, `rgba(255,255,255,${0.5 + w * 0.5})`); gr.addColorStop(0.35, `rgba(255,226,122,${0.5 + o * 0.3})`); gr.addColorStop(0.7, `rgba(127,227,255,${0.25 + o * 0.2})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, cr, 0, 7); g.fill();
      if (o > 0) { const n = 18; for (let k = 0; k < n; k++) { const th = k / n * Math.PI * 2 + t * 0.5; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R * 1.2, th, th + 0.09); g.closePath(); g.fillStyle = `hsla(${k % 2 ? 44 : 195},100%,72%,${0.11 * o})`; g.fill(); } }
      if (!opened && t >= OPEN) { opened = true; body.classList.add('opened'); }
      requestAnimationFrame(draw); };
    requestAnimationFrame(draw);
  };
  // 幕開けのアニメの間はスクロールを止め、終わったら必ず一番上から始める
  const introLock = (() => { const stop = (e) => { if (e.cancelable) e.preventDefault(); }, keys = (e) => { if ([' ', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp'].includes(e.key)) e.preventDefault(); }, pin = () => { if (scrollY > 0) scrollTo(0, 0); }; let on = false; return { on() { if (on) return; on = true; try { history.scrollRestoration = 'manual'; } catch (e) {} scrollTo(0, 0); root.style.overflow = 'hidden'; addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false }); addEventListener('keydown', keys); addEventListener('scroll', pin); }, off() { if (!on) return; on = false; root.style.overflow = ''; scrollTo(0, 0); removeEventListener('wheel', stop); removeEventListener('touchmove', stop); removeEventListener('keydown', keys); removeEventListener('scroll', pin); } }; })();
  if (!fast) introLock.on();
  const paint = () => { let left = n, h = ''; for (const [c, s] of SRC) { if (left <= 0) break; const part = [...s].slice(0, left).join(''); left -= [...s].length; h += c ? `<span class="${c}">${esc(part)}</span>` : esc(part); } code.innerHTML = h + '<span class="c"></span>'; bar.style.width = Math.min(100, (n / total) * 78 + glbP * 22) + '%'; };
  const finish = () => {
    if (done) return; done = true; n = total; paint(); bar.style.width = '100%';
    // 3Dの最初の描画（重い）を先に済ませてから、モニターとアイの演出を始める。演出の途中で止まらないように
    if (journey) journey.hold = false;
    const open = () => { const r = $('#crew').getBoundingClientRect(); $('#stg').style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height * 0.5}px`; body.classList.add('ready'); setTimeout(() => { warpOn = false; }, 1700); measure(); onScroll(); setTimeout(() => { introLock.off(); measure(); onScroll(); }, reduce ? 0 : 1500); };
    const hello = () => { body.classList.add('hello'); if (!fast && !reduce) warp(); else body.classList.add('opened'); setTimeout(open, fast ? 60 : reduce ? 0 : 3600); };
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (fast || reduce) return hello(); setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(hello)), 300); });
  };
  if (reduce || fast) finish();
  else { const step = () => { if (done) return; n += 1; paint(); if (n >= total) return finish(); const ch = [...SRC.map((s) => s[1]).join('')][n - 1]; setTimeout(step, ch === '\n' ? 90 : ch === ' ' ? 6 : 15); }; setTimeout(step, 350); $('#loading').addEventListener('pointerdown', finish, { once: true }); }
}

/* ---------- 終幕（追記）: スクロールで扉がひらき、みんなが歩いて入り、光が広がって結びへつながる。流れの場面では、今の段を背景へ伝える ---------- */
{ const veil = document.createElement('div'); veil.className = 'veil'; veil.setAttribute('aria-hidden', 'true'); body.appendChild(veil);
  const fin = $('#finale'), kata = $('#kata'), kPin = kata && $('.pin', kata);
  const tick = () => {
    const vh = innerHeight, sf = stops.find((x) => x.el === fin);
    let p = sf ? clamp((scrollY - sf.ys - vh * 0.15) / Math.max(1, sf.ye - sf.ys - vh * 0.15)) : 0;
    if (qs.has('door')) p = clamp(+qs.get('door'));
    journey?.setDoor?.(p);
    const w = clamp((p - 0.62) / 0.36); veil.style.opacity = (w * w * (3 - 2 * w)).toFixed(3);
    if (kata) { const sk = stops.find((x) => x.el === kata), n = $$('.pg', kata).length; let k = -1;
      if (sk && scrollY > sk.ys - vh * 0.6 && scrollY < sk.ye + vh * 0.4) { const v = kPin.style.getPropertyValue('--k'); k = v !== '' && n ? (n === 7 ? +v : Math.min(6, Math.floor((+v) * 7 / n))) : Math.min(6, Math.floor(clamp((scrollY - sk.ys) / Math.max(1, (sk.ye - sk.ys) * FLIP)) * 7)); }
      if (qs.has('step')) k = +qs.get('step'); journey?.setStep?.(k); }
  };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); new ResizeObserver(tick).observe($('main')); tick(); }
