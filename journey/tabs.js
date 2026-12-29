// 会社 / インターン のタブ: 押すと金色が移り、幕が閉まってから相手のページへ。着いた側では幕が開く
(() => {
  const root = document.documentElement, KEY = 'ifjuku-sw', NAME = { corp: '会社', intern: 'インターン' };
  const page = /intern/.test(location.pathname) ? 'intern' : 'corp'; root.dataset.page = page;
  const clear = () => { root.classList.remove('sw-in', 'sw-out'); };
  // 着いた側: 直前にタブで来たなら、幕がかかった状態から開く（絵が出る前に付ける）
  let came = false; try { const t = +sessionStorage.getItem(KEY); came = t && Date.now() - t < 6000; sessionStorage.removeItem(KEY); } catch (e) { /* 使えない環境ではそのまま */ }
  if (came) { root.dataset.sw = page; root.dataset.swLabel = NAME[page]; root.classList.add('sw-in'); setTimeout(clear, 900); }
  window.__swCame = came;   // 会社のページは、タブで戻ってきたときは幕開けの演出を省く
  addEventListener('pageshow', (e) => { if (e.persisted) { clear(); document.querySelectorAll('.tabs2.sw').forEach((n) => { n.classList.remove('going'); n.querySelectorAll('a.to').forEach((a) => a.classList.remove('to')); }); } });
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('.tabs2.sw a'); if (!a) return;
    if (a.classList.contains('on')) { e.preventDefault(); return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); const to = page === 'corp' ? 'intern' : 'corp';
    a.parentNode.classList.add('going'); a.classList.add('to');
    root.dataset.sw = to; root.dataset.swLabel = NAME[to];
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch (err) { /* そのまま進む */ }
    setTimeout(() => { root.classList.add('sw-out'); }, 140);
    setTimeout(() => { location.href = a.href; }, 560);
  });
})();
