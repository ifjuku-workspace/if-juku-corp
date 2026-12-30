// 「AIと作ったアプリ」のページ（/intern/日付-番号）。
// 見られるのは作った本人（key を覚えている端末）と、完成の通知から開いた if塾だけ。ほかの人のページは開けない。
(() => {
  const $ = (s) => document.querySelector(s), win = $('#mk');
  const id = (location.pathname.match(/(\d{8}-\d{2,3})\/?$/) || [])[1] || new URLSearchParams(location.search).get('id') || '';
  // 作った直後は #k=… で key が渡ってくる。端末に覚えて、URL からは消す
  const hk = (location.hash.match(/k=([\w-]+)/) || [])[1];
  if (hk && id) { try { localStorage.setItem('make:' + id, hk); } catch (e) { /* 覚えられなくても、この回は使える */ } history.replaceState(null, '', location.pathname); }
  let key = hk || ''; try { key = key || localStorage.getItem('make:' + id) || ''; } catch (e) { /* なし */ }
  let data = null, tab = 'video', shown = '', grade = '', timer = 0, peek = false, held = false;
  const state = (s) => { win.dataset.state = s; document.body.classList.toggle('is-ready', s === 'ready'); fit(); };
  const fit = () => {};
  const msg = (t) => { $('#mMsg').textContent = t || ''; };
  const ERR = { rate: 'ちょっと待ってから、もう一回', state: 'いまは送れないみたい', max: '直しは3回まで', first: '先に1つ、直しをたのんでみよう', key: 'この端末からは送れない', missing: '書いてから押してね' };
  const post = async (body) => {
    const r = await fetch('/api/make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, key, ...body }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(ERR[j.error] || 'うまく送れなかった'); return j;
  };
  const show = () => {
    const v = data.versions.filter((x) => x.status === 'ready').pop();
    if (!v) return;
    const k = `${v.v}:${tab}`; if (k === shown) return; shown = k;
    const video = $('#mVideo'), app = $('#mApp'), full = $('#full');
    // 動画は枠の中で流す。「さわる」はアプリを画面いっぱいに開く
    full.hidden = tab !== 'app';
    if (video.dataset.src !== v.video_url) { video.dataset.src = v.video_url; video.src = v.video_url; video.poster = v.shot_url || ''; }
    if (tab === 'video') { video.play().catch(() => {}); app.removeAttribute('src'); }
    else { video.pause(); app.src = `/intern-app/${id}/${v.v}?k=${encodeURIComponent(key)}`; }
    $('#mSum').textContent = v.summary || '';
  };
  const draw = () => {
    $('#mId').textContent = data.id; $('#mSent').textContent = data.sentence;
    // いまどの段階か: 作る → 直す → 送る → 面談。1 回は直しをたのんでから送る
    const built = data.versions.filter((x) => x.status === 'ready').length, st0 = data.status;
    const at = st0 === 'finishing' || st0 === 'done' ? 3 : built >= 2 ? 2 : built === 1 ? 1 : 0;
    [...$('#road').children].forEach((li, i) => { li.classList.toggle('on', i < at); li.classList.toggle('now', i === at); });
    const s = data.status, mine = !!data.owner;
    if (s === 'queued' || s === 'building') {
      const fixing = data.versions.length > 1;
      $('#wTitle').textContent = fixing ? '家のAIが直してる' : '家のAIが作ってる';
      const step = s === 'queued' ? 0 : 1;
      [...$('#wSteps').children].forEach((li, i) => { li.classList.toggle('on', i < step); li.classList.toggle('now', i === step); });
      $('#wNote').textContent = !data.workerOn ? '家のAIがお休み中。起きたら作りはじめる' : s === 'queued' && data.ahead > 0 ? `前に${data.ahead}人。閉じても続く` : '3〜10分。閉じても続く';
      held = false; $('#wDone').hidden = true; $('#wBot').hidden = false;
      state('wait');
    } else if (s === 'ready' || peek) {
      // ゲームの最中にできあがったら、勝手に切り替えず「できた！見る」を出す
      if (s === 'ready' && !held && win.dataset.state === 'wait' && window.KZ && window.KZ.playing()) { $('#wDone').hidden = false; $('#wBot').hidden = true; $('#wTitle').textContent = 'アプリができた'; return; }
      $('#mine').hidden = !(mine && s === 'ready'); document.querySelector('.st.ready').classList.toggle('own-on', mine && s === 'ready');
      $('#fGo').disabled = data.fixLeft <= 0; $('#fText').disabled = data.fixLeft <= 0;
      $('#dOpen').hidden = built < 2; $('#fHint').hidden = built >= 2;
      if (data.fixLeft <= 0) $('#fText').placeholder = '直しは3回まで';
      if (win.dataset.state !== 'name') state('ready'); show();
    } else if (s === 'finishing' || s === 'done') {
      $('#dPdf').hidden = !data.pdf; if (data.pdf) $('#dPdf').href = data.pdf; $('#dPdfWait').hidden = !!data.pdf;
      $('#dLine').hidden = !mine; if (!mine) { $('#dTitle').textContent = '届いたアプリ'; $('#dNote').hidden = true; }
      state('done');
    } else if (s === 'failed') { $('#rGo').hidden = !mine; state('failed'); }
  };
  const load = async () => {
    clearTimeout(timer);
    try {
      const r = await fetch(`/api/make?id=${encodeURIComponent(id)}&k=${encodeURIComponent(key)}`);
      if (r.status === 404 || r.status === 400) { state('none'); return; }
      if (r.ok) { data = await r.json(); draw(); }
    } catch (e) { /* つながらないときは、次の回にもう一度 */ }
    const s = data && data.status;
    // 作っている間と、まとめ待ちの間だけ見に行く
    if (!data || s === 'queued' || s === 'building' || s === 'finishing') timer = setTimeout(load, s === 'finishing' ? 6000 : 8000);
  };
  if (!id || !key) { state('none'); return; }

  $('#tVideo').addEventListener('click', () => { tab = 'video'; show(); });
  $('#tApp').addEventListener('click', () => { tab = 'app'; show(); });
  $('#fClose').addEventListener('click', () => { tab = 'video'; show(); });
  $('#wDone').addEventListener('click', () => { held = true; draw(); });
  $('#wCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname + '#k=' + key); $('#wNote').textContent = 'リンクをコピーした'; } catch (e) { $('#wNote').textContent = 'コピーできなかった'; } });
  $('#fGo').addEventListener('click', async () => {
    const text = $('#fText').value.trim(); if (!text) { msg(ERR.missing); $('#fText').focus(); return; }
    $('#fGo').disabled = true; msg('');
    try { await post({ action: 'fix', text }); $('#fText').value = ''; shown = ''; await load(); } catch (e) { msg(e.message); $('#fGo').disabled = false; }
  });
  $('#fText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); $('#fGo').click(); } });
  $('#dOpen').addEventListener('click', () => { msg(''); state('name'); });
  $('#nBack').addEventListener('click', () => { state('ready'); });
  $('#nGrade').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; grade = b.textContent; [...$('#nGrade').children].forEach((c) => c.classList.toggle('on', c === b)); });
  $('#nGo').addEventListener('click', async () => {
    const nickname = $('#nName').value.trim(); if (!nickname) { msg(ERR.missing); $('#nName').focus(); return; }
    $('#nGo').disabled = true; msg('');
    try { await post({ action: 'done', nickname, grade }); state('load'); await load(); } catch (e) { msg(e.message); } $('#nGo').disabled = false;
  });
  $('#rGo').addEventListener('click', async () => { $('#rGo').disabled = true; try { await post({ action: 'retry' }); await load(); } catch (e) { msg(e.message); } $('#rGo').disabled = false; });
  // 完成のあとも、アプリと動画は見られる
  $('#dSee').addEventListener('click', () => { peek = true; shown = ''; draw(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && data && /queued|building|finishing/.test(data.status)) load(); });
  load();
})();
