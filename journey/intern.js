// 若者インターンのページ: 問題（作りたいもの 1 つを言葉にする → 家の AI に作ってもらう）。
// 作る → 直す → 送る までできた人が面談に進む。ここでは言葉にして依頼する所まで
(() => {
  const $ = (s) => document.querySelector(s), quiz = $('#quiz'); if (!quiz) return;
  // 作りたいもの 1 つを「だれが・どんなときに・なにをする・使うとどうなる」に分けて聞く。
  // 言葉にするのが苦手でも、選ぶだけで 1 つの文になる。じぶんの言葉でも書ける
  const DIG = [
    ['だれが使う？', ['じぶん', '友だち', '家族', 'クラスや部活', 'お店の人'], '弟'],
    ['どんなとき？', ['ひまなとき', '迷ったとき', '毎朝', '忘れそうなとき', '集まるとき'], 'テスト前'],
    ['なにをしてくれる？', ['知らせる', '記録する', 'おしえる', 'クイズを出す', '相談にのる'], '宿題を出す'],
    ['使うと、どうなる？', ['楽になる', '忘れない', '安心', '盛り上がる', '早くなる'], '朝が楽'],
  ];
  const BLANK = ['だれ', 'どんなとき', 'なにをする', 'どうなる'];
  let dig = 0, parts = ['', '', '', ''];
  const go = (n) => { quiz.dataset.step = n; };
  const slot = (i) => `<b class="${parts[i] ? 'on' : 'nb'}${i === dig ? ' cur' : ''}">${(parts[i] || BLANK[i]).replace(/[<>&]/g, '')}</b>`;
  const sentence = () => `${parts[0]}が、${parts[1]}に、${parts[2]}アプリ。使うと、${parts[3]}。`;
  const draw = () => {
    const [q, list, ex] = DIG[dig];
    $('#dSent').innerHTML = `${slot(0)}が、${slot(1)}に、${slot(2)}アプリ。<span class="nb">使うと、${slot(3)}。</span>`;
    $('#dQ').textContent = q; $('#dNo').textContent = `${dig + 1} / ${DIG.length}`;
    $('#dChips').innerHTML = list.map((v) => `<button type="button" class="chip${parts[dig] === v ? ' on' : ''}">${v}</button>`).join('');
    $('#dIn').value = list.includes(parts[dig]) ? '' : parts[dig]; $('#dIn').placeholder = innerWidth < 380 ? `例: ${ex}` : `自分で書く: ${ex}`; $('#dBack').disabled = dig === 0;
  };
  // 4 つとも答えてから先へ進む（空のままでは進めない）
  const step = (v) => {
    if (v) parts[dig] = v;
    if (!parts[dig]) { $('#dIn').focus({ preventScroll: true }); return; }
    if (dig < DIG.length - 1) { dig += 1; draw(); } else { $('#rSent').textContent = sentence(); $('#rNote').textContent = '3〜10分でできる'; go(3); }
  };
  // 問題の小窓: どの階からでも、その場でひらく（左下の「挑戦」と、3階の「やってみる」）。とじても、答えた所までは残る
  const sheet = $('#qsheet'), shut = () => { sheet.hidden = true; };
  document.querySelectorAll('[data-quiz]').forEach((b) => b.addEventListener('click', () => { if (quiz.dataset.step !== '3') { draw(); go(1); } sheet.hidden = false; }));
  $('#qClose').addEventListener('click', shut); sheet.addEventListener('click', (e) => { if (e.target === sheet) shut(); }); addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  $('#dChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) step(b.textContent); });
  $('#dNext').addEventListener('click', () => step($('#dIn').value.trim()));
  $('#dBack').addEventListener('click', () => { if (dig > 0) { dig -= 1; draw(); } });
  $('#dIn').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); step($('#dIn').value.trim()); });
  $('#rBack').addEventListener('click', () => { dig = DIG.length - 1; draw(); go(1); });
  const MAKE_ERR = { mine: '今日はここまで。またあした', full: '今日は満員。またあした', rate: 'ちょっと待ってから、もう一回' };
  $('#rMake').addEventListener('click', async () => {
    const b = $('#rMake'), label = $('#rMake span'); b.disabled = true; label.textContent = 'アプリを作ってる';
    try {
      const r = await fetch('/api/make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create', parts }) });
      const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(MAKE_ERR[d.error] || 'うまく送れなかった');
      try { localStorage.setItem('make:' + d.id, d.key); } catch (e) { /* 覚えられなくても # で渡す */ }
      location.href = `/intern/${d.id}#k=${d.key}`;
    } catch (e) { $('#rNote').textContent = e.message; label.textContent = 'AIに作ってもらう'; b.disabled = false; }
  });
  // 4つの階: 地下から始まり、上へ登っていく（並びは CSS で下から上へ積んである。上へ進むほど scrollTop は負に増える）
  const main = $('#koma'), scs = [...main.querySelectorAll('.sc')], dots = [...document.querySelectorAll('.kdots button')], prev = $('#kPrev'), next = $('#kNext'); let cur = -1;
  // 文字の登場: 見出し・帯・ひとことは 1 文字ずつに分け、その階が画面に入ったときに順に跳ねて入る（動きは CSS の .sc.now .ch）
  const split = (el) => { let n = 0; const walk = (node) => { [...node.childNodes].forEach((c) => {
    if (c.nodeType === 3) { const f = document.createDocumentFragment(); [...c.textContent].forEach((ch) => { if (/\s/.test(ch)) { f.append(ch); return; } const sp = document.createElement('span'); sp.className = 'ch'; sp.style.setProperty('--i', n); n += 1; sp.textContent = ch; f.append(sp); }); c.replaceWith(f); }
    else if (c.nodeType === 1 && c.tagName !== 'I' && c.tagName !== 'BR') walk(c); }); }; el.setAttribute('aria-label', el.textContent.trim());
    /* 横並び（flex）の帯や札は、字がばらけないよう、先頭のアイコン以外を 1 つの入れ物にまとめてから分ける */
    if (/flex/.test(getComputedStyle(el).display)) { const tx = document.createElement('span'); tx.className = 'tx'; [...el.childNodes].filter((c) => !(c.nodeType === 1 && c.tagName === 'I')).forEach((c) => tx.append(c)); el.append(tx); }
    walk(el); };
  document.querySelectorAll('.sc h1, .sc h2, .sc .eyebrow, .sc .reco, .sc .fact, .sc .sys h3, .card0 .big').forEach(split);
  const LV = ['練習', '担当', '広がる', '報酬'];   // 階 = レベル（地下 Lv1 → 3階 Lv4）
  scs.forEach((n, i) => { n.dataset.no = ['B1', '1F', '2F', '3F'][i] || i + 1; }); for (let i = 1; i <= 4; i += 1) new Image().src = `journey/img/grow_${i}.webp`;
  const lift = $('#lift'), liftNo = $('#liftNo'); let idle = 0;
  const to = (i) => { i = Math.max(0, Math.min(scs.length - 1, i)); main.scrollTo({ top: -i * main.clientHeight }); };
  const mark = () => { const i = Math.round(Math.abs(main.scrollTop) / main.clientHeight);
    if (lift) { lift.classList.add('moving'); document.body.classList.add('lifting'); clearTimeout(idle); idle = setTimeout(() => { lift.classList.remove('moving'); document.body.classList.remove('lifting'); }, 220); }   /* 動いている間はエレベーターが光る */
    if (i === cur) return; if (cur >= 0) document.body.classList.add('moved');
    if (cur >= 0 && i > cur) { const r = $('#lvup'); $('#lvImg').src = `journey/img/grow_${i + 1}.webp`; $('#lvNo').textContent = `Lv${i + 1}`; $('#lvName').textContent = LV[i]; r.classList.remove('show'); void r.offsetWidth; r.classList.add('show'); }   /* 上の階へ着いたらレベルアップの帯 */ cur = i; document.body.classList.toggle('attop', i === scs.length - 1); document.body.dataset.floor = i; { const c = $('#upcue'); if (c) { const d = i === 0 ? 'up' : i === scs.length - 1 ? 'down' : 'both'; if (c.dataset.dir !== d) { c.dataset.dir = d; const ic = { up: 'fa-angles-up', down: 'fa-angles-down', both: 'fa-arrows-up-down' }[d]; c.innerHTML = `<i class="fa-solid ${ic}"></i><b>${{ up: '上へスワイプ', down: '下へスワイプ', both: '上下にスワイプ' }[d]}</b><i class="fa-solid ${ic}"></i>`; } } }   /* いちばん下の階は上へ、いちばん上の階は下へ、あいだの階は上下に */ if (liftNo) liftNo.textContent = ['B1', '1F', '2F', '3F'][i]; { const f = $('#find'); if (f) { $('#findDir').className = `fa-solid fa-caret-${i < cur ? 'down' : 'up'}`; $('#findNo').textContent = ['B1', '1', '2', '3'][i]; f.querySelectorAll('u').forEach((u, k) => u.classList.toggle('on', k === i)); f.classList.remove('tick'); void f.offsetWidth; f.classList.add('tick'); } } scs.forEach((n, k) => n.classList.toggle('now', k === i)); dots.forEach((d, k) => { d.classList.toggle('on', k === i); if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); prev.disabled = i === 0; next.disabled = i === scs.length - 1; };
  /* 画面のふちを一周する真鍮の鎖と歯車（スチームパンク）。上の階へは左回り、下の階へは右回りで、動いた分だけ回る */
  { const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg'); sv.setAttribute('class', 'wire'); sv.setAttribute('aria-hidden', 'true'); document.body.appendChild(sv);
    sv.innerHTML = '<defs><linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset=".35" stop-color="#d29a3c"/><stop offset=".6" stop-color="#8a5a1c"/><stop offset=".8" stop-color="#e2b25a"/><stop offset="1" stop-color="#6e4312"/></linearGradient><linearGradient id="copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc09a"/><stop offset=".5" stop-color="#c8623a"/><stop offset="1" stop-color="#6e2c14"/></linearGradient>' + '<pattern id="brassT" width="56" height="56" patternUnits="userSpaceOnUse"><image href="journey/tex/gold.webp" width="56" height="56" preserveAspectRatio="none"/><rect width="56" height="56" fill="#4a2a06" opacity=".38"/></pattern>' + '<pattern id="copperT" width="40" height="40" patternUnits="userSpaceOnUse"><image href="journey/tex/metal.webp" width="40" height="40" preserveAspectRatio="none"/><rect width="40" height="40" fill="#ff8a4a" opacity=".62"/></pattern>' + '<linearGradient id="strand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#23262c"/><stop offset=".3" stop-color="#9aa2ad"/><stop offset=".52" stop-color="#f4f7fa"/><stop offset=".78" stop-color="#7c838e"/><stop offset="1" stop-color="#1c1e23"/></linearGradient><pattern id="rope" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(-52)"><rect width="4.4" height="4.4" fill="url(#strand)"/></pattern></defs>'   /* 真鍮と銅は写真の柄、ワイヤーはより合わせた鋼線（ななめの縞で、ねじれて見える） */;
    const mk = (t, c) => { const e = document.createElementNS(NS, t); e.setAttribute('class', c); sv.appendChild(e); return e; };
    const gear = (R, n) => { const r = R * 0.76, a = Math.PI / n; let d = ''; for (let k = 0; k < n; k++) { const t = k * 2 * a, P = (q, rr) => `${(Math.cos(q) * rr).toFixed(1)} ${(Math.sin(q) * rr).toFixed(1)}`; d += `${k ? 'L' : 'M'}${P(t - a * .5, r)}L${P(t - a * .28, R)}L${P(t + a * .28, R)}L${P(t + a * .5, r)}`; } return d + 'Z'; };
    const rects = ['w-pipe', 'w-rail', 'w-rivet', 'w-chain', 'w-tag'].map((c) => mk('rect', c)), chain = rects[3], tag = rects[4];
    const wheels = [0, 1, 2, 3].map(() => { const g = mk('g', 'w-wheel'); g.innerHTML = `<path class="cog" d="${gear(17, 10)}"/><circle class="ring" r="9"/><path class="spoke" d="M-9 0H9M0-9V9"/><circle class="hub" r="3.6"/>`; return g; });
    const minis = [0, 1, 2, 3].map(() => { const g = mk('g', 'w-wheel mini'); g.innerHTML = `<path class="cog" d="${gear(10, 8)}"/><circle class="hub" r="2.6"/>`; return g; });
    const puffs = [0, 1, 2, 3].map(() => mk('circle', 'w-puff'));
    let pos = [], mp = [];
    const lay = () => { const hd = document.querySelector('header'), t = Math.round((hd ? hd.getBoundingClientRect().bottom : 0) + 14), w = innerWidth, h = innerHeight, m = 11; sv.setAttribute('viewBox', `0 0 ${w} ${h}`);
      for (const r of rects) { r.setAttribute('x', m); r.setAttribute('y', t); r.setAttribute('width', w - m * 2); r.setAttribute('height', h - t - m); r.setAttribute('rx', 14); }
      pos = [[m + 4, t + 4], [w - m - 4, t + 4], [w - m - 4, h - m - 4], [m + 4, h - m - 4]]; mp = [[m + 4, t + 29], [w - m - 29, t + 4], [w - m - 4, h - m - 29], [m + 29, h - m - 4]];
      puffs.forEach((c, k) => { c.setAttribute('cx', pos[k][0]); c.setAttribute('cy', pos[k][1]); c.setAttribute('r', 7); c.style.animationDelay = `${k * 0.09}s`; }); turn(); };
    const rope = sv.querySelector('#rope'); const turn = () => { const d = Math.abs(main.scrollTop) * 2.4; rope.setAttribute('patternTransform', `translate(${(-d % 440).toFixed(1)} ${(d % 440).toFixed(1)}) rotate(-52)`); tag.style.strokeDashoffset = d;
      wheels.forEach((g, k) => { if (pos[k]) g.setAttribute('transform', `translate(${pos[k][0]} ${pos[k][1]}) rotate(${-d * 3.4})`); }); minis.forEach((g, k) => { if (mp[k]) g.setAttribute('transform', `translate(${mp[k][0]} ${mp[k][1]}) rotate(${d * 5.8 + 22})`); }); };
    main.addEventListener('scroll', turn, { passive: true }); addEventListener('resize', lay); lay(); }
  main.addEventListener('scroll', mark, { passive: true }); addEventListener('resize', () => { main.scrollTo({ top: -Math.max(0, cur) * main.clientHeight, behavior: 'instant' }); }); mark(); if (lift) lift.classList.remove('moving'); document.body.classList.remove('lifting');
  prev.addEventListener('click', () => to(cur - 1)); next.addEventListener('click', () => to(cur + 1)); dots.forEach((d, i) => d.addEventListener('click', () => to(i))); $('#lvup').addEventListener('animationend', (e) => { if (e.target.id === 'lvup') e.target.classList.remove('show'); });
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !$('#qsheet').hidden) return; if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); to(cur + 1); } else if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); to(cur - 1); } });
  /* 指を上へ動かすと上の階へ（表示の「上へスワイプ」と同じ向き）。積んだ並びのままだと指は下へ動かすことになり、表示と逆になるので、動きは自分で受ける */
  main.classList.add('step'); let ty = null, tx = 0, wlock = 0; const busy = () => !$('#qsheet').hidden;
  main.addEventListener('touchstart', (e) => { ty = e.touches.length === 1 ? e.touches[0].clientY : null; tx = e.touches[0].clientX; }, { passive: true });
  main.addEventListener('touchend', (e) => { if (ty === null || busy()) return; const t = e.changedTouches[0], dy = ty - t.clientY, dx = tx - t.clientX; ty = null; if (Math.abs(dy) < 36 || Math.abs(dy) < Math.abs(dx) * 1.2) return; to(cur + (dy > 0 ? 1 : -1)); }, { passive: true });
  main.addEventListener('wheel', (e) => { e.preventDefault(); if (busy() || Math.abs(e.deltaY) < 8 || Date.now() < wlock) return; wlock = Date.now() + 750; to(cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: false });
  const h = scs.findIndex((n) => '#' + n.id === location.hash); if (h > 0) main.scrollTo({ top: -h * main.clientHeight, behavior: 'instant' });
})();
