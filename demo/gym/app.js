/* 無人体育館の予約アプリ（デモ）: 通信なし。予約はこの端末の中だけに置く。施設名・料金はすべて架空。支払いは行われない */
(function () {
  'use strict';

  var SITES = [
    { id: 'a', name: '体育館A', icon: 'fa-basketball', sub: 'バスケ・バレー', rate: 1500 },
    { id: 'b', name: '体育館B', icon: 'fa-volleyball', sub: 'フットサル・バドミントン', rate: 1200 },
    { id: 't', name: 'トレーニングルーム', icon: 'fa-dumbbell', sub: 'マシン・フリーウエイト', rate: 500 }
  ];
  var HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  var WK = ['日', '月', '火', '水', '木', '金', '土'];
  var MAX_WEEK = 3;
  var KEY = 'demo-gym-v1';

  var view = document.getElementById('view');
  var tabs = document.getElementById('tabs');
  var modal = document.getElementById('modal');

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var st = {
    screen: 'site',
    site: null,
    week: 0,
    date: null,
    hours: [],
    current: null, // カギ画面で見ている予約
    fresh: false,  // 予約した直後か
    lock: 'closed',
    bookings: load()
  };
  var timers = [];

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st.bookings)); } catch (e) { /* 保存できなくても動く */ }
  }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function yen(n) { return '¥' + n.toLocaleString('ja-JP'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dlabel(k) { var d = parse(k); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WK[d.getDay()] + '）'; }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function hash(s) {
    var h = 11;
    for (var i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) % 100003;
    return h;
  }
  function siteOf(id) { return SITES.filter(function (s) { return s.id === id; })[0]; }
  // [10,11,13] → 10:00〜12:00・13:00〜14:00
  function ranges(hs) {
    var a = hs.slice().sort(function (x, y) { return x - y; }), out = [], s = null, p = null;
    a.forEach(function (h) {
      if (s === null) { s = h; } else if (h !== p + 1) { out.push(s + ':00〜' + (p + 1) + ':00'); s = h; }
      p = h;
    });
    if (s !== null) out.push(s + ':00〜' + (p + 1) + ':00');
    return out.join('・');
  }
  // 予約済みかどうか。作りものの埋まり具合＋自分の予約
  function taken(siteId, k, h) {
    if (hash(siteId + k + h) % 4 === 0) return true;
    return st.bookings.some(function (b) { return b.site === siteId && b.date === k && b.hours.indexOf(h) >= 0; });
  }

  /* ---------- 画面 ---------- */
  function renderTabs() {
    var cur = st.screen === 'mine' ? 'mine' : st.screen === 'guide' ? 'guide' : 'new';
    function tab(id, act, icon, label) {
      return '<button class="tab' + (cur === id ? ' on' : '') + '" data-act="' + act + '"><i class="' + icon + '" aria-hidden="true"></i>' + label + '</button>';
    }
    tabs.innerHTML = tab('new', 'go-site', 'fa-regular fa-calendar-plus', '予約する') +
      tab('mine', 'go-mine', 'fa-solid fa-key', 'マイ予約') +
      tab('guide', 'go-guide', 'fa-solid fa-book-open', '使い方');
  }

  function steps(n) {
    var list = [['fa-location-dot', '場所'], ['fa-clock', '日時'], ['fa-credit-card', '支払い'], ['fa-key', 'カギ']];
    return '<div class="steps">' + list.map(function (s, i) {
      return '<div class="step' + (i === n ? ' on' : i < n ? ' past' : '') + '"><i class="fa-solid ' + (i < n ? 'fa-check' : s[0]) + '" aria-hidden="true"></i>' + s[1] + '</div>';
    }).join('') + '</div>';
  }
  function backBtn(act) {
    return '<button class="btn white sm" data-act="' + act + '"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i>もどる</button>';
  }

  function vSite() {
    return steps(0) + '<h1 class="h1">場所を選ぶ</h1>' +
      '<p class="note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i>デモです。入力は送信されません</p>' +
      '<div class="stack">' + SITES.map(function (s) {
        return '<button class="site" data-act="pick-site" data-id="' + s.id + '">' +
          '<span class="site-main">' +
          '<span class="site-ic"><i class="fa-solid ' + s.icon + '" aria-hidden="true"></i></span>' +
          '<span><span class="site-name">' + s.name + '</span><br><span class="site-sub">' + s.sub + '</span></span>' +
          '<span class="site-price">' + yen(s.rate) + '<small>1時間</small></span>' +
          '</span>' +
          '<span class="site-foot">えらぶ<i class="fa-solid fa-chevron-right" aria-hidden="true"></i></span>' +
          '</button>';
      }).join('') + '</div>';
  }

  function pickedLine() {
    return '<div class="picked"><i class="fa-solid ' + st.site.icon + '" aria-hidden="true"></i>' + st.site.name +
      '<small>' + yen(st.site.rate) + ' / 1時間</small></div>';
  }

  function vTime() {
    var start = addDays(today, st.week * 7), chips = '';
    for (var i = 0; i < 7; i++) {
      var d = addDays(start, i), k = dkey(d);
      chips += '<button class="dchip' + (k === st.date ? ' on' : '') + (d.getDay() === 0 ? ' sun' : d.getDay() === 6 ? ' sat' : '') +
        '" data-act="pick-day" data-k="' + k + '"><small>' + WK[d.getDay()] + '</small><b>' + d.getDate() + '</b></button>';
    }
    var sel = parse(st.date);
    var slots = HOURS.map(function (h) {
      if (taken(st.site.id, st.date, h)) return '<button class="slot off" disabled>' + h + ':00<small>予約済</small></button>';
      var on = st.hours.indexOf(h) >= 0;
      return '<button class="slot' + (on ? ' on' : '') + '" data-act="toggle-hour" data-h="' + h + '" aria-pressed="' + on + '">' + h + ':00<small>' + (on ? '選択中' : '空き') + '</small></button>';
    }).join('');
    var total = st.hours.length * st.site.rate;
    return steps(1) + '<div class="head"><h1 class="h1">日時を選ぶ</h1>' + backBtn('go-site') + '</div>' + pickedLine() +
      '<div class="weeknav">' +
      '<button class="btn white sm" data-act="prev-week"' + (st.week <= 0 ? ' disabled' : '') + ' aria-label="前の週"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>' +
      '<b>' + sel.getFullYear() + '年' + (sel.getMonth() + 1) + '月</b>' +
      '<button class="btn white sm" data-act="next-week"' + (st.week >= MAX_WEEK ? ' disabled' : '') + ' aria-label="次の週"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="dchips">' + chips + '</div>' +
      '<div class="slots">' + slots + '</div>' +
      '<div class="bar"><div class="bar-sum"><small>' + (st.hours.length ? ranges(st.hours) : '時間をタップ') + '</small><b>' + yen(total) + '</b></div>' +
      '<button class="btn sun" data-act="go-pay"' + (st.hours.length ? '' : ' disabled') + '>支払いへ<i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button></div>';
  }

  function vPay() {
    var total = st.hours.length * st.site.rate;
    return steps(2) + '<div class="head"><h1 class="h1">お支払い</h1>' + backBtn('go-time') + '</div>' +
      '<div class="card rows">' +
      '<div class="row"><i class="fa-solid ' + st.site.icon + '" aria-hidden="true"></i><b>' + st.site.name + '</b><span></span></div>' +
      '<div class="row"><i class="fa-regular fa-calendar" aria-hidden="true"></i><span>' + dlabel(st.date) + '<br>' + ranges(st.hours) + '</span><span></span></div>' +
      '<div class="row"><i class="fa-solid fa-yen-sign" aria-hidden="true"></i><span>利用料（' + st.hours.length + '時間）</span><span class="amt">' + yen(total) + '</span></div>' +
      '</div>' +
      '<div class="label"><i class="fa-regular fa-credit-card" aria-hidden="true"></i>カード番号<span class="demo-tag">デモ用・入力不要</span></div>' +
      '<input class="field" type="text" value="4242 4242 4242 4242" readonly aria-label="カード番号（デモ用）">' +
      '<div class="two">' +
      '<div><div class="label">有効期限</div><input class="field" type="text" value="12 / 34" readonly aria-label="有効期限（デモ用）"></div>' +
      '<div><div class="label">セキュリティコード</div><input class="field" type="text" value="123" readonly aria-label="セキュリティコード（デモ用）"></div>' +
      '</div>' +
      '<button class="btn sun wide mt" data-act="pay"><i class="fa-solid fa-lock" aria-hidden="true"></i>' + yen(total) + ' を支払う</button>';
  }

  function vKey() {
    var b = st.current, s = siteOf(b.site), open = st.lock === 'open', busy = st.lock === 'busy';
    return (st.fresh ? steps(3) + '<div class="okline"><i class="fa-solid fa-circle-check" aria-hidden="true"></i>予約が完了しました</div>'
      : '<div class="head"><h1 class="h1">デジタルキー</h1>' + backBtn('go-mine') + '</div>') +
      '<div class="card key">' +
      '<div class="key-site"><i class="fa-solid ' + s.icon + '" aria-hidden="true"></i> ' + s.name + '</div>' +
      '<div class="key-time">' + dlabel(b.date) + ' ' + ranges(b.hours) + '</div>' +
      '<div class="lock' + (open ? ' open' : busy ? ' busy' : '') + '"><i class="fa-solid ' + (open ? 'fa-lock-open' : 'fa-lock') + '" aria-hidden="true"></i></div>' +
      '<div class="lock-state' + (open ? ' open' : '') + '" aria-live="polite">' + (open ? '解錠しました' : busy ? '解錠中…' : '施錠中') + '</div>' +
      '<button class="btn unlock wide' + (open ? ' open' : '') + '" data-act="unlock"' + (busy || open ? ' disabled' : '') + '>' +
      (open ? '<i class="fa-solid fa-door-open" aria-hidden="true"></i>お入りください' : '<i class="fa-solid fa-unlock-keyhole" aria-hidden="true"></i>解錠する') + '</button>' +
      '<p class="key-note">デモではいつでも解錠できます</p>' +
      '</div>' +
      (st.fresh ? '<div class="btns2"><button class="btn white" data-act="go-mine"><i class="fa-solid fa-key" aria-hidden="true"></i>マイ予約</button>' +
        '<button class="btn white" data-act="go-site"><i class="fa-solid fa-house" aria-hidden="true"></i>ホーム</button></div>' : '');
  }

  function vMine() {
    if (!st.bookings.length) {
      return '<h1 class="h1">マイ予約</h1>' +
        '<div class="empty"><i class="fa-regular fa-calendar-xmark" aria-hidden="true"></i>予約はまだありません</div>' +
        '<button class="btn wide" data-act="go-site"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i>予約する</button>';
    }
    var list = st.bookings.slice().sort(function (a, b) { return (a.date + pad(a.hours[0])).localeCompare(b.date + pad(b.hours[0])); });
    return '<h1 class="h1">マイ予約</h1><div class="stack mt">' + list.map(function (b) {
      var s = siteOf(b.site);
      return '<div class="card">' +
        '<div class="bk-top"><div class="bk-ic"><i class="fa-solid ' + s.icon + '" aria-hidden="true"></i></div>' +
        '<div><div class="bk-name">' + s.name + '</div><div class="bk-sub">' + dlabel(b.date) + ' ' + ranges(b.hours) + '</div></div></div>' +
        '<div class="bk-btns">' +
        '<button class="btn sm" data-act="open-key" data-id="' + b.id + '"><i class="fa-solid fa-key" aria-hidden="true"></i>カギをひらく</button>' +
        '<button class="btn danger sm" data-act="ask-cancel" data-id="' + b.id + '"><i class="fa-solid fa-xmark" aria-hidden="true"></i>取消</button>' +
        '</div></div>';
    }).join('') + '</div>';
  }

  function vGuide() {
    var list = [
      ['fa-calendar-plus', '予約する', '場所と時間を選ぶ'],
      ['fa-credit-card', '支払う', 'スマホでその場で'],
      ['fa-unlock-keyhole', 'カギを開ける', 'ボタンひとつで入館'],
      ['fa-door-closed', '片づけて出る', '自動で施錠']
    ];
    return '<h1 class="h1">使い方</h1><div class="guide mt">' + list.map(function (g, i) {
      return '<div class="g"><div class="g-ic"><span>' + (i + 1) + '</span><i class="fa-solid ' + g[0] + '" aria-hidden="true"></i></div>' +
        '<div><b>' + g[1] + '</b><small>' + g[2] + '</small></div></div>';
    }).join('') + '</div>' +
      '<button class="btn wide mt" data-act="go-site"><i class="fa-regular fa-calendar-plus" aria-hidden="true"></i>予約する</button>';
  }

  var VIEWS = { site: vSite, time: vTime, pay: vPay, key: vKey, mine: vMine, guide: vGuide };

  function render(keepScroll) {
    renderTabs();
    view.innerHTML = VIEWS[st.screen]();
    if (!keepScroll) window.scrollTo(0, 0);
  }
  function go(s) {
    clearTimers();
    closeModal();
    st.lock = 'closed';
    st.screen = s;
    render();
  }

  function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
  function askCancel(id) {
    var b = st.bookings.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    modal.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' +
      '<h2>予約を取り消しますか？</h2><p>' + siteOf(b.site).name + '<br>' + dlabel(b.date) + ' ' + ranges(b.hours) + '</p>' +
      '<div class="modal-btns">' +
      '<button class="btn white" data-act="close-modal">やめる</button>' +
      '<button class="btn danger" data-act="do-cancel" data-id="' + id + '">取り消す</button>' +
      '</div></div>';
    modal.hidden = false;
  }

  function pay() {
    modal.innerHTML = '<div class="modal-box" role="status"><i class="fa-solid fa-spinner paying" aria-hidden="true"></i><h2>お支払い中…</h2></div>';
    modal.hidden = false;
    timers.push(setTimeout(function () {
      var b = { id: 'g' + Date.now(), site: st.site.id, date: st.date, hours: st.hours.slice(), price: st.hours.length * st.site.rate };
      st.bookings.push(b);
      save();
      st.current = b;
      st.fresh = true;
      st.hours = [];
      go('key');
    }, 1100));
  }

  function unlock() {
    if (st.lock !== 'closed') return;
    st.lock = 'busy';
    render(true);
    timers.push(setTimeout(function () {
      st.lock = 'open';
      render(true);
      timers.push(setTimeout(function () { st.lock = 'closed'; render(true); }, 6000));
    }, 1400));
  }

  /* ---------- 操作 ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) {
      if (e.target === modal && modal.querySelector('[data-act="close-modal"]')) closeModal();
      return;
    }
    var d = el.dataset;
    switch (d.act) {
      case 'go-site': st.fresh = false; go('site'); break;
      case 'go-mine': st.fresh = false; go('mine'); break;
      case 'go-guide': st.fresh = false; go('guide'); break;
      case 'go-time': go('time'); break;
      case 'pick-site':
        st.site = siteOf(d.id); st.week = 0; st.date = dkey(today); st.hours = [];
        go('time'); break;
      case 'prev-week':
      case 'next-week':
        st.week += d.act === 'next-week' ? 1 : -1;
        st.date = dkey(addDays(today, st.week * 7)); st.hours = [];
        render(true); break;
      case 'pick-day': st.date = d.k; st.hours = []; render(true); break;
      case 'toggle-hour':
        var h = +d.h, i = st.hours.indexOf(h);
        if (i >= 0) st.hours.splice(i, 1); else st.hours.push(h);
        render(true); break;
      case 'go-pay': if (st.hours.length) go('pay'); break;
      case 'pay': pay(); break;
      case 'unlock': unlock(); break;
      case 'open-key':
        st.current = st.bookings.filter(function (x) { return x.id === d.id; })[0];
        st.fresh = false;
        if (st.current) go('key');
        break;
      case 'ask-cancel': askCancel(d.id); break;
      case 'close-modal': closeModal(); break;
      case 'do-cancel':
        st.bookings = st.bookings.filter(function (x) { return x.id !== d.id; });
        save(); closeModal(); render(true); break;
    }
  });

  render();
})();
