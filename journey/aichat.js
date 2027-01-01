// アイとの会話を、ページを移らずこの画面の中で開く。
// 会話の中身は assets/js/avatar.js（アイのページと同じもの）を、はじめて開いたときに読み込む。
const box = document.getElementById('aichat');
if (box) {
  const body = document.body, root = document.documentElement;
  let loaded = false, lastFocus = null;
  const vv = window.visualViewport;
  // 文字入力の板が出ても、窓ぜんぶが見える位置と高さに合わせる
  const fit = () => {
    if (!vv || box.hidden) return;
    const kb = Math.max(0, innerHeight - vv.height - vv.offsetTop);
    root.style.setProperty('--vvh', vv.height + 'px'); root.style.setProperty('--kb', kb + 'px');
    box.classList.toggle('kb', kb > 80);
    const log = document.getElementById('chatLog'); if (kb > 80 && log) log.scrollTop = log.scrollHeight;
  };
  const open = (q) => {
    if (box.hidden) { lastFocus = document.activeElement; box.hidden = false; body.classList.add('ai-open'); fit(); }
    if (!loaded) { loaded = true; import('../assets/js/avatar.js').catch(() => { location.href = 'ai.html'; }); }
    box.querySelector('[data-ai-close]').focus({ preventScroll: true });
  };
  const close = () => {
    if (box.hidden) return;
    box.hidden = true; body.classList.remove('ai-open'); root.style.removeProperty('--kb');
    try { speechSynthesis.cancel(); } catch {}
    lastFocus?.focus?.({ preventScroll: true });
  };
  // 押した先（リンク）へ移らず、窓を開く。メニューの紙が開いていれば先に閉じる
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ai]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    document.querySelector('#sheets.on [data-close]')?.click();
    open();
  }, true);
  box.addEventListener('click', (e) => { if (e.target.closest('[data-ai-close]')) close(); e.stopPropagation(); });   // 窓の中の操作を、うしろの3Dへ伝えない
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !box.hidden) close(); });
  if (vv) { vv.addEventListener('resize', fit); vv.addEventListener('scroll', fit); }
  // 吹き出しは、カードを読んでいる間は引っこめる（中身に重なるため）。いちばん上の画面では出したままにする
  const top = () => body.toggleAttribute('data-top', scrollY < innerHeight * 0.5);
  addEventListener('scroll', top, { passive: true }); top();
  // はじめの「上へスワイプ」の指は、一度動かしたら消す
  const moved = () => { if (scrollY > 40) { body.classList.add('moved'); removeEventListener('scroll', moved); } };
  addEventListener('scroll', moved, { passive: true });
}
