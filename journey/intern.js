// 若者インターンのページ: 適性チェック（30秒で3つ → 二択3問 → 結果）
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
  let left = 30, timer = 0, pick = 0, no = 0, ideas = [];
  const go = (n) => { quiz.dataset.step = n; };
  const ask = () => { const [q, a, b] = TWO[no]; $('#tNo').textContent = `${no + 1} / ${TWO.length}`; $('#tQ').textContent = q; $('#tA').textContent = a; $('#tB').textContent = b; };
  const endWrite = () => { clearInterval(timer); ideas = ['#q1', '#q2', '#q3'].map((s) => $(s).value.trim()).filter(Boolean); no = 0; pick = 0; ask(); go(2); };
  const result = () => {
    const score = ideas.length + pick, lv = score >= 5 ? 2 : score >= 3 ? 1 : 0, stars = lv + 1;
    $('#rStars').innerHTML = [0, 1, 2].map((i) => `<i class="fa-solid fa-star${i < stars ? ' on' : ''}"></i>`).join('');
    $('#rTitle').textContent = RESULT[lv][0]; $('#rNote').textContent = RESULT[lv][1];
    $('#rCopy').hidden = !ideas.length; go(3);
  };
  $('#qStart').addEventListener('click', () => {
    left = 30; ['#q1', '#q2', '#q3'].forEach((s) => { $(s).value = ''; }); $('#qSec').textContent = left; $('#qBar').style.transform = 'scaleX(1)'; go(1); $('#q1').focus({ preventScroll: true });
    clearInterval(timer); timer = setInterval(() => { left -= 1; $('#qSec').textContent = Math.max(0, left); $('#qBar').style.transform = `scaleX(${Math.max(0, left) / 30})`; if (left <= 0) endWrite(); }, 1000);
  });
  $('#qDone').addEventListener('click', endWrite);
  ['#q1', '#q2', '#q3'].forEach((s, i) => $(s).addEventListener('keydown', (e) => { if (e.key !== 'Enter' || e.isComposing) return; e.preventDefault(); if (i < 2) $(['#q2', '#q3'][i]).focus({ preventScroll: true }); else endWrite(); }));
  const answer = (a) => { pick += a ? 1 : 0; no += 1; if (no < TWO.length) ask(); else result(); };
  $('#tA').addEventListener('click', () => answer(true)); $('#tB').addEventListener('click', () => answer(false));
  // 書いた3つを、LINEにそのまま貼れるようにコピーする
  $('#rCopy').addEventListener('click', async () => { const text = 'インターンの適性チェックをやりました。\nAIに作らせたいもの:\n' + ideas.map((v, i) => `${i + 1}. ${v}`).join('\n'); try { await navigator.clipboard.writeText(text); $('#rCopy span').textContent = 'コピーした'; } catch (e) { $('#rCopy span').textContent = 'コピーできなかった'; } });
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
