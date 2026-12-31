// if塾株式会社 3Dの旅: スクロールと中身の出し入れ、幕開け、紙（ひらく）、各場面の部品
import { createJourney, STAGES } from './scene.js';
import { createMural, MURAL_ART_P, MURAL_ART_L, MURAL_EMPTY_P, MURAL_EMPTY_L, MURAL_WHO, muralSpot, wallOnly } from './spray.js';

const root = document.documentElement, body = document.body;
const $ = (s, p = document) => p.querySelector(s), $$ = (s, p = document) => [...p.querySelectorAll(s)];
const clamp = (v) => Math.min(1, Math.max(0, v));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const header = $('.top');
const began = performance.now();
const qs = new URLSearchParams(location.search);
if (window.__swCame) qs.set('fast', '1');   // インターンのページからタブで戻ってきたときは、幕開けを省いてすぐ見せる
const wide = () => innerWidth >= 820;

/* ---------- 背景の 3D ---------- */
let glbP = 0;
const journey = createJourney($('#bg'), { onProgress: (p) => { glbP = p; } });
if (!journey) root.classList.add('nogl');
if (journey && !qs.has('fast') && !qs.has('bg') && !qs.has('t')) journey.hold = true;
if (journey && !qs.has('fast') && !qs.has('bg') && !qs.has('t')) journey.flyPrep();   // 幕開けのあと、遠くから舞台の前へ飛びこむ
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
    // カードの中身を要素に分ける。出方は種類ごとに変える（絵=ズーム、見出しと一文=1文字ずつ、並び=左右交互やポン、ボタン=はずむ）
    if (!el._st) { el._st = 1; const tag = (x, j, sib) => { if (x._stc) return; let c = 'st-rise'; const T = x.tagName, img = T === 'IMG' || T === 'FIGURE' || (x.children.length === 1 && x.children[0].tagName === 'IMG') || x.classList.contains('shot') || x.classList.contains('ash');
        const plain = !x.querySelector('img, a, button, table, ul, ol, [data-type], input') && !x.hasAttribute('data-type'), len = x.textContent.trim().length;
        if (img) c = j % 2 ? 'st-zoomr' : 'st-zoom'; else if (T === 'A' || T === 'BUTTON' || x.classList.contains('btns')) c = 'st-bounce'; else if ((T === 'H3' || T === 'P' || T === 'SMALL') && plain && len > 3 && len <= 34) c = 'st-type'; else if (T === 'TABLE' || T === 'TR') c = 'st-wipe'; else if (T === 'LI' && sib >= 5) c = 'st-pop'; else if (T === 'LI' || T === 'SECTION' || T === 'DIV') c = j % 2 ? 'st-right' : 'st-left';
        if (c === 'st-type') { let n = 0; const walk = (nd) => { for (const ch of [...nd.childNodes]) { if (ch.nodeType === 3) { if (!ch.textContent.trim()) continue; const fr = document.createElement('span'); fr.className = 'chs'; for (const t of ch.textContent) { if (/\s/.test(t)) { fr.append(t); continue; } const sp = document.createElement('span'); sp.className = 'ch'; sp.style.setProperty('--c', n++); sp.textContent = t; fr.append(sp); } ch.replaceWith(fr); } else if (ch.nodeType === 1 && !/(^| )fa-/.test(ch.className) && ch.tagName !== 'BR') walk(ch); } }; walk(x); }
        x._stc = 1; x.classList.add('st', c); };
      const gather = (root, d = 0) => { const out = []; [...root.children].forEach((c) => { if (c.matches('br, script, style, [data-nost], [data-pop], [data-rev], .hint, [data-flip], .pg') || c.querySelector('[data-pop], [data-rev], [data-flip]')) return;
          const kids = [...c.children].filter((k) => k.tagName !== 'BR');
          if (c.matches('ul, ol, nav') && kids.length >= 2 && kids.length <= 12) out.push(...kids); else if (c.matches('table') && c.rows.length >= 2 && c.rows.length <= 6) out.push(...c.rows); else if (d < 2 && c.matches('div, section, article') && kids.length >= 2 && kids.length <= 6 && !c.matches('.shot, .ash, .real3, .free3, .phones')) out.push(...gather(c, d + 1)); else out.push(c); });
        return out; };
      const mark = (list) => { list.forEach((x, j) => tag(x, j, x.parentElement ? x.parentElement.children.length : 1)); return list; };
      el._steps = $$('[data-flip]', el).map((f) => $$('.pg', f).map((pg) => pg.querySelector('[data-pop], [data-rev]') ? [] : mark(gather(pg))));
      const pn = $('.panel', el); el._solo = (!$$('[data-flip]', el).length && pn && !pn.querySelector('[data-pop], [data-rev]')) ? mark(gather(pn)) : []; el._solo.forEach((x, j) => x.style.setProperty('--sd', j * 75)); }
    stops.push({ el, pin, ys, ye, first, t, shade: +(el.dataset.shade ?? 1), title: el.dataset.title || '', rev: $$('[data-rev]', el), pops: $$('[data-pop]', el).map((x, i) => [x.dataset.pop ? +x.dataset.pop - 0.5 : i, x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), types: $$('[data-type]', el), flips: $$('[data-flip]', el).map((f) => ({ el: f, pgs: $$('.pg', f), nodes: $$('[data-node]', el), dots: $$('[data-dots] i', el) })) });
    { const pn = $('.panel', el); stops[stops.length - 1].cardEl = pn && !['hero', 'comic', 'finale'].includes(el.id) && !el.classList.contains('extra') ? pn : null; }
  });
  anchors.push({ y: max, t: 1 });
  const ef = $('.fit', endEl), eb = ef.firstElementChild;
  ef.style.setProperty('--fit', Math.min(1, (vh - hd - 18) / Math.max(1, eb.offsetHeight), (vw - 12) / Math.max(1, eb.offsetWidth)).toFixed(4));
}
function tAt(y) {
  for (let i = 1; i < anchors.length; i++) if (y <= anchors[i].y) { const d = anchors[i].y - anchors[i - 1].y; return d <= 0 ? anchors[i].t : anchors[i - 1].t + ((y - anchors[i - 1].y) / d) * (anchors[i].t - anchors[i - 1].t); }
  return 1;
}
// 案内役のひとこと（場面と場面のあいだに、題名の下へ出る）
const GUIDE = { services: 'まずは、たのめること', kata: '相談からの流れを見よう', auto: 'if塾の強みは、ここ', works: 'つくったものを見て', stats: '次はー、実績ー、実績ー', tools: '学べる場もあるよ', game: 'ゲームも作ってるんだ', field: '次はー、現場ー、現場ー', talent: 'ぼくらが育つしくみだよ', stories: 'メンバーの物語だよ', pricing: '次はー、料金ー、料金ー', company: '会社のことも見てね', contact: 'まもなく終点ー、相談ー', finale: 'ここまで、ありがとう' };
const nextG = $('#nextG');
function setTitle(title) {
  if (title === lastTitle) return; lastTitle = title;
  const lines = title ? title.split('|') : []; let n = 0;
  nextT.innerHTML = lines.map((l) => '<span style="display:block;white-space:nowrap">' + [...l].map((ch) => `<i style="--i:${n++}">${ch}</i>`).join('') + '</span>').join('');
  nextT.style.setProperty('--n', n);
  // 半角は幅が半分なので 0.6 文字ぶんに数える（英字の題名を小さくしすぎない）
  nextT.style.setProperty('--m', Math.max(2.4, ...lines.map((l) => [...l].reduce((a, c) => a + (c.charCodeAt(0) < 256 ? 0.62 : 1), 0))));
}
let activeId = ''; const FLIP = 0.8; let cardsReady = false;
function onScroll() {
  const y = scrollY, vh = innerHeight, F = vh * 0.12;
  header.style.setProperty('--progress', clamp(y / Math.max(1, root.scrollHeight - vh)));
  if (journey && !qs.has('t')) journey.setTarget(tAt(y));
  let shade = 0, vis = 0, title = '', p = 0, out = 0, prevEnd = 0, found = false, on = ''; let cardS = null, cardV = 0.3; let nextId = '';
  for (const s of stops) {
    const a = s.first ? 1 : clamp((y - (s.ys - F)) / F), b = clamp((s.ye + F - y) / F), v = Math.min(a, b), e = v * v * (3 - 2 * v);
    s.pin.style.opacity = e.toFixed(3); s.pin.style.visibility = v > 0.001 ? 'visible' : 'hidden';
    s.pin.style.setProperty('--in', e.toFixed(3)); s.pin.toggleAttribute('data-on', v > 0.6); if (s.cardEl && v > cardV && (s.el.id !== 'hero' || (s.cardEl.closest('.pg') || s.cardEl).classList.contains('on'))) { cardV = v; cardS = s; }
    if (v > 0.6) on = s.el.id;
    // 場面の中でスクロールすると、1つずつ出てくる。出きったら、せりふを1文字ずつ
    if (s.rev.length) { const q = clamp((y - s.ys) / Math.max(1, (s.ye - s.ys) * 0.82)), n = s.rev.length; s.rev.forEach((el, i) => el.classList.toggle('in', v > 0.2 && q >= i / n - 0.001)); }
    // めくる場面: スクロールの進みぐあいで、何枚めを見せるかが決まる
    // 最後の1枚は、読み終わるまで長めに止まる（FLIP = めくりに使う区間の割合）
    for (const f of s.flips) { const n = f.pgs.length, k = Math.min(n - 1, Math.floor(clamp((y - s.ys) / Math.max(1, (s.ye - s.ys) * FLIP)) * n)); if (f.k !== k) { f.k = k; f.el.dataset.k = k; s.pin.style.setProperty('--k', k); f.pgs.forEach((p, i) => { p.classList.toggle('past', i < k); p.classList.toggle('on', i === k); }); f.nodes.forEach((d, i) => { d.classList.toggle('on', i <= k); d.classList.toggle('cur', i === k); }); f.dots.forEach((d, i) => d.classList.toggle('on', i === k)); } }
    if (s.el._steps) s.flips.forEach((f, fi) => { const n = f.pgs.length, raw = Math.max(0, (y - s.ys) / Math.max(1, (s.ye - s.ys) * FLIP) * n), k = Math.min(n - 1, Math.floor(raw)); (s.el._steps[fi] || []).forEach((st, i) => { const m = st.length; if (!m) return; const sub = i < k ? 9 : i > k ? -1 : raw - k; st.forEach((x, j) => x.classList.toggle('in', v > 0.2 && sub >= Math.max(0, j - 1) / m * 0.74)); }); });
    if (s.el._solo && s.el._solo.length) { const onNow = v > 0.55; if (s.el._soloOn !== onNow && (onNow || v < 0.05)) { s.el._soloOn = onNow; s.el._solo.forEach((x) => x.classList.toggle('in', onNow)); } }   // 1枚だけのカードは、着いたら上から順に出る
    for (const el of s.types) { const rv = el.closest('[data-rev]'), pg = el.closest('.pg'), mine = (!rv || rv.classList.contains('in')) && (!pg || pg.classList.contains('on')); if (v > 0.6 && mine && !el._t) typeOut(el); else if ((v < 0.05 || !mine) && el._t) { clearTimeout(el._t); el._t = 0; el.classList.remove('done'); $$('i', el).forEach((c) => c.classList.remove('on')); } }
    // 「どんな会社？」: スクロールに合わせて、人物・3つの柱・3つの約束が1つずつポンと出る
    if (s.pops.length) { const R = Math.max(1, s.ye - s.ys), q = s.first ? clamp((y - s.ys - R * 0.4) / (R * 0.42)) : clamp((y - s.ys + F * 0.6) / (R * 0.62)), n = s.pops.length; s.pops.forEach((el, i) => el.classList.toggle('in', q >= (i + 0.4) / (n + 0.4))); }
    shade = Math.max(shade, e * s.shade); vis = Math.max(vis, v);
    if (!found && s.ys > y) {
      found = true; title = s.title; nextId = s.el.id;
      const gs = prevEnd + F, ge = s.ys - F, q = ge > gs ? (y - gs) / (ge - gs) : 0;   // すき間のない場面どうしでは、あいだの見出しを出さない
      p = clamp((q - 0.36) / 0.42); out = e;
    }
    prevEnd = s.ye;
  }
  root.style.setProperty('--shade', shade.toFixed(3));
  setTitle(title); if (nextG) { const gOn = p > 0.5 && !!GUIDE[nextId]; if (nextG._id !== nextId || nextG._on !== gOn) { nextG._id = nextId; nextG._on = gOn; nextG.hidden = !GUIDE[nextId]; if (gOn) nextG.lastElementChild.innerHTML = [...GUIDE[nextId]].map((ch, k) => `<i style="--i:${k}">${ch}</i>`).join(''); nextG.classList.toggle('on', gOn); } }   // 吹き出しは、題名が出たあとにぴょこっと出て、1文字ずつしゃべる nextEl.style.setProperty('--p', p.toFixed(3)); nextEl.style.setProperty('--out', out.toFixed(3));
  body.toggleAttribute('data-reading', vis > 0.25);
  const ftop = foot.getBoundingClientRect().top, etop = endEl.getBoundingClientRect().top;
  const f = clamp((vh - ftop) / (vh * 0.85)), g0 = clamp((vh * 0.62 - etop) / (vh * 0.5)), h0 = clamp((vh * 0.45 - etop) / (vh * 0.8));
  foot.style.setProperty('--f', f.toFixed(3)); foot.style.setProperty('--g', (g0 * g0 * (3 - 2 * g0)).toFixed(3)); foot.style.setProperty('--h', (h0 * h0 * (3 - 2 * h0)).toFixed(3));
  const k0 = clamp((-etop - vh * 1.3) / (vh * 0.5)); foot.style.setProperty('--k', (k0 * k0 * (3 - 2 * k0)).toFixed(3)); outro.toggleAttribute('inert', k0 < 0.7); outro.classList.toggle('play', k0 >= 0.7);
  linePage.toggleAttribute('inert', h0 < 0.85 || k0 > 0.3);
  body.toggleAttribute('data-foot', f > 0.04); body.toggleAttribute('data-nofab', !!on && $('#' + CSS.escape(on)).hasAttribute('data-nofab'));
  // カードの素: いま見えているカードの位置と色を3Dへ伝える（3Dの箱が飛んできて、その位置で枠になる）
  if (journey && journey.setCard) { const NS = Math.round(1 / journey.stageT(1));
    if (!cardsReady) { cardsReady = true; const list = []; stops.forEach((x) => { if (!x.cardEl) return; const cs = getComputedStyle(x.cardEl); const c = x.cardEl; c._ci = Math.round(x.t * NS); c._cf = cs.getPropertyValue('--pc').trim() || '#17386e'; c._ce = cs.getPropertyValue('--pb').trim() || '#8fd0ff'; c.classList.add('c3d'); list.push({ i: c._ci, edge: c._ce, fill: c._cf }); });
      journey.initCards(list); journey.onCard((i, k) => { const g = Math.min(1, Math.max(0, (k - 0.84) / 0.16)); for (const x of stops) if (x.cardEl) x.cardEl.style.setProperty('--ck', x.cardEl._ci === i ? g.toFixed(3) : 0); }); }
    if (cardS) { const r = cardS.cardEl.getBoundingClientRect(); const c = cardS.cardEl; journey.setCard(c._ci, { x: r.left + 5, y: r.top + 5, w: r.width - 10, h: r.height - 10 }, c._cf, c._ce); } else journey.setCard(-1); }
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
  const top = s.first ? 0 : s.ys + Math.min(60, (s.ye - s.ys) * 0.3);
  // 前の場面へ戻るときは、ビデオの巻き戻しのように、来た道を一気に逆走する
  if (top < scrollY - innerHeight * 0.8 && !reducedMotion && !rewinding) { rewind(top, s); return; }
  scrollTo({ top, behavior: 'instant' });
  if (journey) journey.jump(s.t); onScroll();
}
let rewinding = false, rewEl = null;
function rewind(top, s) {
  rewinding = true;
  if (!rewEl) { rewEl = document.createElement('div'); rewEl.className = 'rew'; rewEl.setAttribute('aria-hidden', 'true'); rewEl.innerHTML = '<b><i class="fa-solid fa-backward"></i>巻き戻し</b><span></span><em></em>'; document.body.append(rewEl); }
  const y0 = scrollY, t0 = performance.now(), dur = Math.min(2200, 900 + (y0 - top) / innerHeight * 45), tc = $('span', rewEl);
  root.classList.add('rewinding'); rewEl.classList.add('on');
  const step = (now) => { const q = Math.min(1, (now - t0) / dur), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2, y = y0 + (top - y0) * e;
    scrollTo({ top: y, behavior: 'instant' }); if (journey) journey.jump(tAt(y)); onScroll();
    const sec = Math.round(y / innerHeight * 6); tc.textContent = String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
    if (q < 1) { requestAnimationFrame(step); return; }
    if (journey) journey.jump(s.t); rewEl.classList.remove('on'); root.classList.remove('rewinding'); rewinding = false; onScroll(); };
  requestAnimationFrame(step);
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
  // 3D の中の屋台などをタップしたら、そのデモへ（パネルやボタンの上ではない所だけ）
  if (journey && journey.pick && !e.target.closest('a,button,.panel,.pg,.top,.sheet,[data-open],input,label')) { const h = journey.pick(e.clientX, e.clientY); if (h) { if (/^https?:/.test(h)) window.open(h, '_blank', 'noopener'); else location.href = h; return; } }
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

/* ---------- 幕開け: 黒い画面にコードが打たれ、5人がドット絵から3Dへ進化しながら歩いて、本物のページがあらわれる（intro.js）---------- */
{ // ぱっと見はふつうの英語のコード。よく読むと if(塾) の考え方になっている
  const bar = $('#bar');
  const lcv = document.createElement('canvas'); lcv.className = 'graf'; $('.loading__in').prepend(lcv); let mural = null, mp = 0; try { const d0 = Math.min(2, devicePixelRatio || 1); wallOnly(lcv, Math.round(innerWidth * d0), Math.round(innerHeight * d0)); } catch (e) {}
  const artImg = new Image(); artImg.src = innerHeight > innerWidth ? MURAL_ART_P : MURAL_ART_L;
  const toWall = () => { muralSpot.canvas = lcv; for (const t of muralSpot.walls) { t.dispose(); t.image = lcv; t.needsUpdate = true; } };   // 描いた壁を、そのまま 3D の壁に貼る
  const tall = innerHeight > innerWidth, emptyImg = new Image(); emptyImg.src = tall ? MURAL_EMPTY_P : MURAL_EMPTY_L; let emptyCv = null;
  // 5 人が飛び出したあとの壁（人の形に抜けた絵）を作っておき、飛び出す瞬間に 3D の壁へ貼り替える
  const buildEmpty = () => { if (emptyCv || !(emptyImg.complete && emptyImg.naturalWidth) || !lcv.width) return; try { emptyCv = createMural({ W: lcv.width, H: lcv.height, art: emptyImg, full: true }).canvas; const m2 = createMural({ canvas: emptyCv, W: lcv.width, H: lcv.height, art: emptyImg, full: true }); m2.finish(); } catch (e) { emptyCv = null; } };
  const POP_ORDER = ['ai', 'suguru', 'toshiya', 'getabako', 'gengoro'];
  const popOut = () => { buildEmpty(); const r = mural && mural.rect, pts = {}; if (r) for (const [n, [u, v]] of Object.entries(MURAL_WHO[tall ? 'p' : 'l'])) pts[n] = [r.x + u * r.w, r.y + v * r.h]; journey.popOut(pts);
    const up = () => { for (const t of muralSpot.walls) t.needsUpdate = true; }, W = lcv.width, H = lcv.height, x = lcv.getContext('2d');
    if (emptyCv && r) POP_ORDER.forEach((n, k) => setTimeout(() => { const q = pts[n]; if (!q) return; const rx = r.w * W * (tall ? 0.25 : 0.13), ry = r.h * H * (tall ? 0.2 : 0.3); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.beginPath(); x.ellipse(q[0] * W, q[1] * H, rx, ry, 0, 0, 7); x.clip(); x.drawImage(emptyCv, 0, 0); x.restore(); up(); }, 380 + k * 240));   /* 光ったところから、その子の絵が消える */
    setTimeout(() => { if (emptyCv) { muralSpot.canvas = emptyCv; for (const t of muralSpot.walls) { t.dispose(); t.image = emptyCv; t.needsUpdate = true; } } }, 380 + 5 * 240 + 250); };
  // はしごは先に何本か、高さと位置を変えて立てかけておく。たくみくんは登り降りし、床を走って、はしごを乗りかえる
  const lads = []; { const n = tall ? 4 : 6, tops = [0.07, 0.36, 0.1, 0.44, 0.16, 0.3]; for (let k = 0; k < n; k++) { const x = innerWidth * ((k + 0.5) / n + (k % 2 ? 0.02 : -0.02)), top = innerHeight * tops[k % tops.length], el = document.createElement('i'); el.className = 'grafL'; el.style.cssText = `left:${x.toFixed(0)}px;top:${top.toFixed(0)}px;height:${Math.ceil(innerHeight - top)}px;rotate:${(k % 2 ? 1.5 : -1.5)}deg`; $('.loading__in').append(el); lads.push({ x, top, el }); } }
  // 描いているのは、たくみくん。手のスプレーが、いま描いている所へ来るように動かす。描き終えたら壁を乗り越えていく
  const tk = document.createElement('img'); tk.className = 'grafT'; tk.alt = ''; tk.src = 'journey/img/taku_spray.webp?v=2'; $('.loading__in').append(tk); let tkx = null, tky = 0;
  // はしごは本物の木の質感で（木目の画像から、縦木・横木・影・くぎを描いて敷きつめる）
  { const wood = new Image(); wood.onload = () => { try { const c = document.createElement('canvas'), W = 120, P = 60; c.width = W; c.height = P; const x = c.getContext('2d'), rail = 20, tint = (x0, y0, w, h, a) => { x.fillStyle = `rgba(150,92,40,${a})`; x.fillRect(x0, y0, w, h); };
      x.save(); x.beginPath(); x.rect(rail - 2, 18, W - rail * 2 + 4, 17); x.clip(); x.translate(W / 2, 26); x.rotate(Math.PI / 2); x.drawImage(wood, -40, -W / 2, 80, W); x.restore(); tint(rail - 2, 18, W - rail * 2 + 4, 17, 0.28);   /* 横木 */
      let g = x.createLinearGradient(0, 18, 0, 35); g.addColorStop(0, 'rgba(255,236,190,.5)'); g.addColorStop(0.3, 'rgba(255,236,190,0)'); g.addColorStop(0.75, 'rgba(40,18,4,0)'); g.addColorStop(1, 'rgba(40,18,4,.6)'); x.fillStyle = g; x.fillRect(rail - 2, 18, W - rail * 2 + 4, 17);
      g = x.createLinearGradient(0, 35, 0, 44); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(rail, 35, W - rail * 2, 9);   /* 横木の影 */
      for (const x0 of [0, W - rail]) { x.drawImage(wood, x0 ? 60 : 0, 0, 60, 180, x0, 0, rail, P); tint(x0, 0, rail, P, 0.22); g = x.createLinearGradient(x0, 0, x0 + rail, 0); g.addColorStop(0, 'rgba(40,18,4,.55)'); g.addColorStop(0.25, 'rgba(255,236,190,.3)'); g.addColorStop(0.6, 'rgba(255,236,190,0)'); g.addColorStop(1, 'rgba(40,18,4,.6)'); x.fillStyle = g; x.fillRect(x0, 0, rail, P);
        x.fillStyle = '#3a3a3e'; x.beginPath(); x.arc(x0 + rail / 2, 26.5, 2.6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(x0 + rail / 2 - 0.8, 25.7, 0.9, 0, 7); x.fill(); }
      const u = c.toDataURL('image/png'); for (const L of lads) L.el.style.background = `url(${u}) top center / 100% auto repeat-y`; } catch (e) {} }; wood.src = new URL('./tex/wood.webp', import.meta.url).href; }
  let tkv = 0, cur = null, tkL = -1;
  const tkMove = () => { const d = lcv.width / innerWidth, t = mural.tip, sz = tk.offsetWidth || 120, gY = innerHeight - 4, ifx = t.x / d + sz * 0.35, ify = t.y / d + sz * 0.81;   // ifx, ify = 手がそこへ届く足の位置
    let tg; if (ify >= gY - sz * 0.12) tg = { l: -1, x: ifx, y: gY }; else { let best = -1, bd = 1e9; const keep = cur && cur.l >= 0 ? cur.l : tkL; lads.forEach((L, k) => { const dd = Math.abs(ifx - L.x) - (k === keep ? innerWidth / lads.length * 0.8 : 0); if (ify >= L.top + sz * 0.2 && dd < bd) { bd = dd; best = k; } });   /* いま居るはしごから届くうちは、乗りかえない */ if (best < 0) lads.forEach((L, k) => { if (best < 0 || L.top < lads[best].top) best = k; }); const L = lads[best]; tg = { l: best, x: L.x + Math.max(-sz * 0.42, Math.min(sz * 0.42, ifx - L.x)), y: Math.max(L.top + sz * 0.2, ify) }; tkL = best; }
    if (!cur) { cur = { l: tg.l, x: tg.x, y: tg.y }; tk.classList.add('on'); }
    const fr = Math.min(3, Math.max(0.5, (performance.now() - (tkMove.t || performance.now() - 16)) / 16.7)); tkMove.t = performance.now(); const vx = innerWidth * 0.17 * fr, vy = innerHeight * 0.12 * fr, to = (a, b, v) => (Math.abs(b - a) <= v ? b : a + Math.sign(b - a) * v), ox = cur.x;
    if (cur.l !== tg.l) { if (cur.l >= 0 && cur.y < gY) { cur.y = to(cur.y, gY, vy); cur.x = to(cur.x, lads[cur.l].x, vx * 0.3); } else { cur.l = -1; cur.y = gY; const gx = tg.l >= 0 ? lads[tg.l].x : tg.x; cur.x = to(cur.x, gx, vx); if (cur.x === gx) cur.l = tg.l; } }   // 降りる → 床を走る → 登る
    else { cur.x = to(cur.x, tg.x, cur.l < 0 ? vx : vx * 0.4); cur.y = to(cur.y, tg.y, vy); }
    tkv += ((cur.x - ox) - tkv) * 0.4; tkx = cur.x - sz * 0.5; tky = cur.y - sz * 0.97;
    const hop = Math.abs(Math.sin(performance.now() / 62)), sq = 1 - hop * 0.07;   // ピョコピョコはずみながら描く
    tk.style.transform = `translate(${tkx.toFixed(1)}px,${(tky - hop * sz * 0.09).toFixed(1)}px) rotate(${Math.max(-16, Math.min(16, tkv * 0.5)).toFixed(1)}deg) scale(${(2 - sq).toFixed(3)},${sq.toFixed(3)})`;
    return cur.l === tg.l && (cur.l >= 0 || Math.abs(cur.x - tg.x) < sz * 0.6) && Math.abs(cur.y - tg.y) < sz * 0.6; };
  const tkLeap = () => { tk.style.setProperty('--x', tkx + 'px'); tk.style.setProperty('--y', tky + 'px'); tk.classList.add('leap');
    // はしごは一度に消さず、1本ずつ順番ばらばらに、右へ左へ倒れて消える
    lads.map((L) => [Math.random(), L]).sort((a, b) => a[0] - b[0]).forEach(([, L], k) => { const dir = Math.random() < 0.5 ? -1 : 1; L.el.style.setProperty('--r', (dir * (10 + Math.random() * 12)).toFixed(1) + 'deg'); L.el.style.setProperty('--dx', (dir * (10 + Math.random() * 26)).toFixed(0) + 'px'); L.el.style.setProperty('--dy', (24 + Math.random() * 40).toFixed(0) + 'px'); setTimeout(() => L.el.classList.add('out'), k * 170 + Math.random() * 70); }); };
  const buildMural = () => { if (mural) return; const d = Math.min(2, devicePixelRatio || 1); mural = createMural({ canvas: lcv, W: Math.round(innerWidth * d), H: Math.round(innerHeight * d), art: artImg.complete && artImg.naturalWidth ? artImg : null, full: true }); };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, fast = qs.has('fast') || qs.has('bg') || qs.has('t');
  let done = false;
  // 幕開けのアニメの間はスクロールを止め、終わったら必ず一番上から始める
  const introLock = (() => { const stop = (e) => { if (e.cancelable) e.preventDefault(); }, keys = (e) => { if ([' ', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp'].includes(e.key)) e.preventDefault(); }, pin = () => { if (scrollY > 0) scrollTo(0, 0); }; let on = false; return { on() { if (on) return; on = true; try { history.scrollRestoration = 'manual'; } catch (e) {} scrollTo(0, 0); root.style.overflow = 'hidden'; addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false }); addEventListener('keydown', keys); addEventListener('scroll', pin); }, off() { if (!on) return; on = false; root.style.overflow = ''; scrollTo(0, 0); removeEventListener('wheel', stop); removeEventListener('touchmove', stop); removeEventListener('keydown', keys); removeEventListener('scroll', pin); } }; })();
  // 幕開けのアニメは読み込みの時間でもある。この間にページの画像を全部先に読んでおき、開いたあとに絵が遅れて出ないようにする
  let warmed = fast; const warm = () => { const us = [...new Set($$('img').map((i) => { i.loading = 'eager'; return i.getAttribute('src'); }).filter(Boolean))]; Promise.all(us.map((u) => new Promise((r) => { const im = new Image(); im.onload = im.onerror = r; im.src = u; }))).then(() => { warmed = true; window.__warmMs = Math.round(performance.now()); }); setTimeout(() => { warmed = true; }, 14000); };
  if (!fast) { warm(); introLock.on(); }
  // コンクリートの壁に、まずキャラの絵を、つづけてコードを、スプレーで描いていく（journey/spray.js）
  const paint = () => { bar.style.width = Math.min(100, mp * 78 + glbP * 22) + '%'; };
  const finish = () => {
    if (done) return; done = true; mp = 1; try { buildMural(); mural.finish(); } catch (e) {} bar.style.width = '100%'; if (!tk.classList.contains('leap')) { tk.style.display = 'none'; for (const L of lads) L.el.style.display = 'none'; } toWall();
    if (!(artImg.complete && artImg.naturalWidth)) artImg.onload = () => { try { mural = null; buildMural(); mural.finish(); toWall(); } catch (e) {} };   // 絵がまだなら、届いてから壁に描き上げる
    // 3Dの最初の描画（重い）を先に済ませておく。演出の途中で止まらないように
    if (journey) journey.hold = false;
    const live = journey && !fast && !reduce;
    const open = () => { body.classList.add('hello', 'opened', 'ready'); measure(); onScroll(); if (live) { journey.muralFly(); setTimeout(popOut, 420); setTimeout(() => journey.runAhead(), 3300);   /* 着地したら、向こうを向いて門を走り抜ける */ setTimeout(() => journey.guideJump(), 1700); setTimeout(() => body.classList.add('landed'), 2500); } else body.classList.add('landed'); };   // カメラが止まってから、言葉が空間に出る
    // 幕開けの壁は、3D の中の壁そのもの。カメラが壁を画面いっぱいに映した所で画面を入れ替え、そのまま引いてトップの構図へ移る（切り替えは見えない）
    const start = () => { if (!live) { open(); introLock.off(); return; }
      const go = () => { if (!warmed) return setTimeout(go, 120); open(); introLock.off(); }; go(); };
    if (live) { journey.muralHold(); journey.guideWait(); journey.popWait(); buildEmpty(); }
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { if (fast || reduce) return start(); setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(start)), 450); });
  };
  if (reduce || fast) finish();
  else { const DUR = 2700; let last = 0, okGo = true, stall = 0;
    const step = (now) => { if (done) return; if (!last) last = now; if (okGo) mp = Math.min(1, mp + Math.min(50, now - last) / DUR); last = now; const end = okGo && mural.goTo(mp); mural.paint(okGo); const rdy = tkMove(); if (rdy) stall = 0; else if (!stall) stall = now; okGo = rdy || now - stall > 130; paint(); /* たくみくんがその場所へ着くまで、描くのを待つ */ if (end || mp >= 1) { mural.paint(false); tkLeap(); setTimeout(finish, 650); return; } requestAnimationFrame(step); };
    const go = () => { if (done || mural) return; buildMural(); mural.paint(false); requestAnimationFrame(step); };
    if (artImg.complete) setTimeout(go, 200); else { artImg.onload = artImg.onerror = () => setTimeout(go, 60); setTimeout(go, 1800); }   // 絵が来るのを少しだけ待つ。来なければコードだけ描く
    $('#loading').addEventListener('pointerdown', finish, { once: true }); }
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
