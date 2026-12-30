// 若者インターンのページ: 適性チェック（作りたいもの 1 つを掘り下げる → 二択3問 → 結果）
(() => {
  const $ = (s) => document.querySelector(s), quiz = $('#quiz'); if (!quiz) return;
  const TWO = [
    ['AIの答えが、動かなかった', 'エラーを貼ってまた聞く', 'いったんやめる'],
    ['作ってる途中で、別の案がわいた', 'そっちも作る', 'がまんする'],
    ['まだ途中。人に見せる？', '見せちゃう', '完成してから'],
  ];
  const RESULT = [
    ['まずは遊びにおいで', '作りたい物は、話してるうちに出てくる'],
    ['芽、出てる', '聞いて作る楽しさ、もう知ってるはず'],
    ['向いてる。かなり', 'そのまま突っ走って、仕事にしよう'],
  ];
  // 作りたいもの 1 つを「だれが・どんなときに・なにをする・使うとどうなる」に分けて聞く。
  // 言葉にするのが苦手でも、選ぶだけで 1 つの文になる。じぶんの言葉でも書ける
  const DIG = [
    ['だれが使う？', ['じぶん', '友だち', '家族', 'クラスや部活', 'お店の人'], '弟'],
    ['どんなとき？', ['ひまなとき', '迷ったとき', '毎朝', '忘れそうなとき', '集まるとき'], 'テスト前'],
    ['なにをしてくれる？', ['知らせる', '記録する', 'おしえる', 'クイズを出す', '相談にのる'], '宿題を出す'],
    ['使うと、どうなる？', ['楽になる', '忘れない', '安心', '盛り上がる', '早くなる'], '朝が楽'],
  ];
  const BLANK = ['だれ', 'どんなとき', 'なにをする', 'どうなる'];
  let pick = 0, no = 0, ideas = [], dig = 0, parts = ['', '', '', ''];
  const go = (n) => { quiz.dataset.step = n; };
  const ask = () => { const [q, a, b] = TWO[no]; $('#tNo').textContent = `${no + 1} / ${TWO.length}`; $('#tQ').textContent = q; $('#tA').textContent = a; $('#tB').textContent = b; };
  const slot = (i) => `<b class="${parts[i] ? 'on' : 'nb'}${i === dig ? ' cur' : ''}">${(parts[i] || BLANK[i]).replace(/[<>&]/g, '')}</b>`;
  const sentence = () => `${parts[0] || BLANK[0]}が、${parts[1] || BLANK[1]}に、${parts[2] || BLANK[2]}アプリ。使うと、${parts[3] || BLANK[3]}。`;
  const draw = () => {
    const [q, list, ex] = DIG[dig];
    $('#dSent').innerHTML = `${slot(0)}が、${slot(1)}に、${slot(2)}アプリ。<span class="nb">使うと、${slot(3)}。</span>`;
    $('#dQ').textContent = q; $('#dNo').textContent = `${dig + 1} / ${DIG.length}`;
    $('#dChips').innerHTML = list.map((v) => `<button type="button" class="chip${parts[dig] === v ? ' on' : ''}">${v}</button>`).join('');
    $('#dIn').value = list.includes(parts[dig]) ? '' : parts[dig]; $('#dIn').placeholder = innerWidth < 380 ? `例: ${ex}` : `自分で書く: ${ex}`; $('#dBack').disabled = dig === 0;
  };
  const endWrite = () => { ideas = parts.filter(Boolean); no = 0; pick = 0; ask(); go(2); };
  const step = (v) => { if (v) parts[dig] = v; if (dig < DIG.length - 1) { dig += 1; draw(); } else endWrite(); };
  const result = () => {
    const score = Math.round(ideas.length * 3 / DIG.length) + pick, lv = score >= 5 ? 2 : score >= 3 ? 1 : 0, stars = lv + 1;
    $('#rStars').innerHTML = [0, 1, 2].map((i) => `<i class="fa-solid fa-star${i < stars ? ' on' : ''}"></i>`).join('');
    $('#rTitle').textContent = RESULT[lv][0]; $('#rNote').textContent = RESULT[lv][1];
    // 3 つ以上言葉にできていたら、家の AI に実際に作ってもらえる（できたら専用のページで見る）
    const can = !!(parts[0] && parts[1] && parts[2]); $('#rMake').hidden = !can; $('#rLine').hidden = can; $('#rCopy').hidden = !ideas.length || can; go(3);
  };
  $('#qStart').addEventListener('click', () => { dig = 0; parts = ['', '', '', '']; draw(); go(1); });
  $('#dChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) step(b.textContent); });
  $('#dNext').addEventListener('click', () => step($('#dIn').value.trim()));
  $('#dBack').addEventListener('click', () => { if (dig > 0) { dig -= 1; draw(); } });
  $('#dIn').addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); step($('#dIn').value.trim()); });
  const answer = (a) => { pick += a ? 1 : 0; no += 1; if (no < TWO.length) ask(); else result(); };
  $('#tA').addEventListener('click', () => answer(true)); $('#tB').addEventListener('click', () => answer(false));
  // 掘り下げた 1 つを、LINEにそのまま貼れるようにコピーする
  $('#rCopy').addEventListener('click', async () => { const text = 'インターンの適性チェックをやりました。\nAIに作らせたいもの:\n' + sentence(); try { await navigator.clipboard.writeText(text); $('#rCopy span').textContent = 'コピーした'; } catch (e) { $('#rCopy span').textContent = 'コピーできなかった'; } });
  const MAKE_ERR = { mine: '今日はここまで。またあした', full: '今日は満員。またあした', rate: 'ちょっと待ってから、もう一回' };
  $('#rMake').addEventListener('click', async () => {
    const b = $('#rMake'), label = $('#rMake span'); b.disabled = true; label.textContent = '送ってる';
    try {
      const r = await fetch('/api/make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'create', parts }) });
      const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(MAKE_ERR[d.error] || 'うまく送れなかった');
      try { localStorage.setItem('make:' + d.id, d.key); } catch (e) { /* 覚えられなくても # で渡す */ }
      location.href = `/intern/${d.id}#k=${d.key}`;
    } catch (e) { $('#rNote').textContent = e.message; label.textContent = 'AIに作ってもらう'; b.disabled = false; }
  });
  // 4コマ: 縦にスワイプ。上下の矢印・下の印・キーボードでも送れる
  const main = $('#koma'), scs = [...main.querySelectorAll('.sc')], dots = [...document.querySelectorAll('.kdots button')], prev = $('#kPrev'), next = $('#kNext'); let cur = -1;
  scs.forEach((n, i) => { n.dataset.no = i + 1; });
  const to = (i) => { i = Math.max(0, Math.min(scs.length - 1, i)); main.scrollTo({ top: i * main.clientHeight }); };
  const mark = () => { const i = Math.round(main.scrollTop / main.clientHeight); if (i === cur) return; cur = i; scs.forEach((n, k) => n.classList.toggle('now', k === i)); dots.forEach((d, k) => { d.classList.toggle('on', k === i); if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); prev.disabled = i === 0; next.disabled = i === scs.length - 1; };
  main.addEventListener('scroll', mark, { passive: true }); addEventListener('resize', () => { main.scrollTo({ top: Math.max(0, cur) * main.clientHeight, behavior: 'instant' }); }); mark();
  prev.addEventListener('click', () => to(cur - 1)); next.addEventListener('click', () => to(cur + 1)); dots.forEach((d, i) => d.addEventListener('click', () => to(i)));
  addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); to(cur + 1); } else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); to(cur - 1); } });
  const h = scs.findIndex((n) => '#' + n.id === location.hash); if (h > 0) main.scrollTo({ top: h * main.clientHeight, behavior: 'instant' });
})();
