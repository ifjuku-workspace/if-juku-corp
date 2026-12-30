// 「AIと作ったアプリ」のページ（/intern/日付-番号）。
// 見るのはだれでも。直しの依頼と完成は、作った本人の端末（key を持っている端末）だけ。
(() => {
  const $ = (s) => document.querySelector(s), win = $('#mk');
  const id = (location.pathname.match(/(\d{8}-\d{2,3})\/?$/) || [])[1] || new URLSearchParams(location.search).get('id') || '';
  // 作った直後は #k=… で key が渡ってくる。端末に覚えて、URL からは消す
  const hk = (location.hash.match(/k=([\w-]+)/) || [])[1];
  if (hk && id) { try { localStorage.setItem('make:' + id, hk); } catch (e) { /* 覚えられなくても、この回は使える */ } history.replaceState(null, '', location.pathname); }
  let key = hk || ''; try { key = key || localStorage.getItem('make:' + id) || ''; } catch (e) { /* なし */ }
  let data = null, tab = 'video', shown = '', grade = '', timer = 0, peek = false;
  const state = (s) => { win.dataset.state = s; document.body.classList.toggle('is-ready', s === 'ready'); fit(); };
  const fit = () => { const st = document.querySelector('.stage'); if (st && st.clientWidth) $('#mApp').style.setProperty('--z', st.clientWidth / 390); };
  addEventListener('resize', () => fit());
  const msg = (t) => { $('#mMsg').textContent = t || ''; };
  const ERR = { rate: 'ちょっと待ってから、もう一回', state: 'いまは送れないみたい', max: '直しは3回まで', key: 'この端末からは送れない', missing: '書いてから押してね' };
  const post = async (body) => {
    const r = await fetch('/api/make', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, key, ...body }) });
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(ERR[j.error] || 'うまく送れなかった'); return j;
  };
  const show = () => {
    const v = data.versions.filter((x) => x.status === 'ready').pop();
    if (!v) return;
    const k = `${v.v}:${tab}`; if (k === shown) return; shown = k;
    const video = $('#mVideo'), app = $('#mApp');
    $('#tVideo').classList.toggle('on', tab === 'video'); $('#tApp').classList.toggle('on', tab === 'app');
    video.hidden = tab !== 'video'; app.hidden = tab !== 'app';
    if (tab === 'video') { if (video.dataset.src !== v.video_url) { video.dataset.src = v.video_url; video.src = v.video_url; video.poster = v.shot_url || ''; } video.play().catch(() => {}); app.removeAttribute('src'); }
    else { video.pause(); app.src = `/intern-app/${id}/${v.v}`; fit(); }
    $('#mSum').textContent = v.summary || '';
  };
  const draw = () => {
    $('#mId').textContent = data.id; $('#mSent').textContent = data.sentence;
    const s = data.status, mine = !!key;
    if (s === 'queued' || s === 'building') {
      const fixing = data.versions.length > 1;
      $('#wTitle').textContent = fixing ? '家のAIが直してる' : '家のAIが作ってる';
      const step = s === 'queued' ? 0 : 1;
      [...$('#wSteps').children].forEach((li, i) => { li.classList.toggle('on', i < step); li.classList.toggle('now', i === step); });
      $('#wNote').textContent = !data.workerOn ? '家のAIがお休み中。起きたら作りはじめる' : s === 'queued' && data.ahead > 0 ? `前に${data.ahead}人。閉じても、続きはここで見られる` : '3〜10分。閉じても、続きはここで見られる';
      state('wait');
    } else if (s === 'ready' || peek) {
      $('#mine').hidden = !(mine && s === 'ready'); $('#other').hidden = mine; document.querySelector('.st.ready').classList.toggle('own-on', mine && s === 'ready');
      $('#fGo').disabled = data.fixLeft <= 0; $('#fText').disabled = data.fixLeft <= 0;
      if (data.fixLeft <= 0) $('#fText').placeholder = '直しは3回まで';
      if (win.dataset.state !== 'name') state('ready'); show();
    } else if (s === 'finishing' || s === 'done') {
      $('#dPdf').hidden = !data.pdf; if (data.pdf) $('#dPdf').href = data.pdf; $('#dPdfWait').hidden = !!data.pdf;
      $('#dLine').hidden = !mine; $('#dNote').textContent = mine ? 'if塾に届いたよ。つぎは話そう' : 'AIと作って、完成したアプリ';
      state('done');
    } else if (s === 'failed') { $('#rGo').hidden = !mine; state('failed'); }
  };
  const load = async () => {
    clearTimeout(timer);
    try {
      const r = await fetch(`/api/make?id=${encodeURIComponent(id)}`);
      if (r.status === 404 || r.status === 400) { state('none'); return; }
      if (r.ok) { data = await r.json(); draw(); }
    } catch (e) { /* つながらないときは、次の回にもう一度 */ }
    const s = data && data.status;
    // 作っている間と、まとめ待ちの間だけ見に行く
    if (!data || s === 'queued' || s === 'building' || s === 'finishing') timer = setTimeout(load, s === 'finishing' ? 6000 : 8000);
  };
  if (!id) { state('none'); return; }

  $('#tVideo').addEventListener('click', () => { tab = 'video'; show(); });
  $('#tApp').addEventListener('click', () => { tab = 'app'; show(); });
  $('#wCopy').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname); $('#wCopy span').textContent = 'リンクをコピーした'; } catch (e) { $('#wCopy span').textContent = 'コピーできなかった'; } });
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
