/* 美容室の予約アプリ（デモ）: 通信なし。予約はこの端末の中だけに置く。店名・料金・担当はすべて架空 */
(function () {
  'use strict';

  var MENUS = [
    { id: 'cut', name: 'カット', icon: 'fa-scissors', price: 4400, stu: 3300, min: 60 },
    { id: 'color', name: 'カット＋カラー', icon: 'fa-palette', price: 9900, stu: 8800, min: 120 },
    { id: 'perm', name: 'カット＋パーマ', icon: 'fa-wand-magic-sparkles', price: 11000, stu: 9900, min: 150 },
    { id: 'treat', name: 'トリートメント', icon: 'fa-droplet', price: 3300, stu: 0, min: 30 }
  ];
  var STAFF = ['おまかせ', 'スタッフA', 'スタッフB'];
  var TIMES = ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  var WK = ['日', '月', '火', '水', '木', '金', '土'];
  var CLOSED_DOW = 2; // 定休日（火）
  var KEY = 'demo-salon-v1';

  var view = document.getElementById('view');
  var tabs = document.getElementById('tabs');
  var modal = document.getElementById('modal');

  var today = new Date();
  today.setHours(0, 0, 0, 0);

  var st = {
    screen: 'menu',
    menu: null,
    ym: { y: today.getFullYear(), m: today.getMonth() },
    date: null,
    time: null,
    student: false,
    staff: 0,
    name: 'サンプル 太郎',
    last: null,
    bookings: load()
  };

  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(st.bookings)); } catch (e) { /* 保存できなくても動く */ }
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function yen(n) { return '¥' + n.toLocaleString('ja-JP'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function dlabel(k) { var d = parse(k); return (d.getMonth() + 1) + '月' + d.getDate() + '日（' + WK[d.getDay()] + '）'; }
  function hash(s) {
    var h = 7;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100003;
    return h;
  }
  function menuOf(id) { return MENUS.filter(function (m) { return m.id === id; })[0]; }

  // 空席（0〜2席）。日付と時間から決まる作りものの数字
  function seats(k, t) {
    var base = hash(k + t) % 3;
    var mine = st.bookings.filter(function (b) { return b.date === k && b.time === t; }).length;
    return Math.max(0, base - mine);
  }
  function dayState(d) {
    if (d <= today || d.getDay() === CLOSED_DOW) return 'off';
    var k = dkey(d), sum = 0;
    TIMES.forEach(function (t) { sum += seats(k, t); });
    if (sum === 0) return 'full';
    return sum <= 5 ? 'few' : 'ok';
  }

  /* ---------- 画面 ---------- */
  function renderTabs() {
    var mine = st.screen === 'mine';
    tabs.innerHTML =
      '<button class="tab' + (mine ? '' : ' on') + '" data-act="go-menu"><i class="fa-solid fa-list" aria-hidden="true"></i>メニュー</button>' +
      '<button class="tab' + (mine ? ' on' : '') + '" data-act="go-mine"><i class="fa-regular fa-calendar-check" aria-hidden="true"></i>予約の確認' +
      (st.bookings.length ? '<span class="badge">' + st.bookings.length + '</span>' : '') + '</button>';
  }

  function backBtn(act) {
    return '<button class="btn gray sm" data-act="' + act + '"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i>もどる</button>';
  }

  function vMenu() {
    return '<h1 class="h1">メニューを選ぶ</h1>' +
      '<p class="note"><i class="fa-solid fa-circle-info" aria-hidden="true"></i>デモです。入力は送信されません（税込）</p>' +
      '<div class="stack">' + MENUS.map(function (m) {
        return '<div class="card menu">' +
          '<div class="menu-ic"><i class="fa-solid ' + m.icon + '" aria-hidden="true"></i></div>' +
          '<div><div class="menu-name">' + m.name + '</div>' +
          '<div class="price-row"><span class="price">' + yen(m.price) + '</span><span class="min">' + m.min + '分</span></div>' +
          (m.stu ? '<div class="stu"><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i>学割 ' + yen(m.stu) + '</div>' : '') +
          '</div>' +
          '<button class="btn" data-act="pick-menu" data-id="' + m.id + '">予約</button>' +
          '</div>';
      }).join('') + '</div>';
  }

  function pickedLine() {
    var m = st.menu;
    return '<div class="picked"><b>' + m.name + '</b><span class="price">' + yen(m.price) + '</span><span class="min">' + m.min + '分</span></div>';
  }

  function vDate() {
    var y = st.ym.y, m = st.ym.m;
    var first = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate();
    var cells = '';
    for (var i = 0; i < first.getDay(); i++) cells += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var dt = new Date(y, m, d), s = dayState(dt);
      var ic = s === 'ok' ? 'fa-regular fa-circle' : s === 'few' ? 'fa-solid fa-play fa-rotate-270' : s === 'full' ? 'fa-solid fa-xmark' : 'fa-solid fa-minus';
      var can = s === 'ok' || s === 'few';
      cells += '<button class="day ' + (can ? s : 'off ' + s) + '"' + (can ? ' data-act="pick-day" data-k="' + dkey(dt) + '"' : ' disabled') +
        ' aria-label="' + d + '日">' + d + '<i class="' + ic + '" aria-hidden="true"></i></button>';
    }
    var minYm = today.getFullYear() * 12 + today.getMonth(), cur = y * 12 + m;
    return '<div class="head"><h1 class="h1">日にちを選ぶ</h1>' + backBtn('go-menu') + '</div>' + pickedLine() +
      '<div class="card">' +
      '<div class="cal-head">' +
      '<button class="btn gray sm" data-act="prev-month"' + (cur <= minYm ? ' disabled' : '') + ' aria-label="前の月"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i>前月</button>' +
      '<span class="cal-month">' + y + '年' + (m + 1) + '月</span>' +
      '<button class="btn gray sm" data-act="next-month"' + (cur >= minYm + 2 ? ' disabled' : '') + ' aria-label="次の月">翌月<i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="wk">' + WK.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="days">' + cells + '</div>' +
      '<div class="legend">' +
      '<span><i class="fa-regular fa-circle c-ok" aria-hidden="true"></i>空席あり</span>' +
      '<span><i class="fa-solid fa-play fa-rotate-270 c-few" aria-hidden="true"></i>残りわずか</span>' +
      '<span><i class="fa-solid fa-xmark c-ng" aria-hidden="true"></i>満席</span>' +
      '<span><i class="fa-solid fa-minus" aria-hidden="true"></i>休み</span>' +
      '</div></div>';
  }

  function vTime() {
    return '<div class="head"><h1 class="h1">時間を選ぶ</h1>' + backBtn('go-date') + '</div>' + pickedLine() +
      '<div class="dayline"><i class="fa-regular fa-calendar" aria-hidden="true"></i>' + dlabel(st.date) + '</div>' +
      '<div class="slots">' + TIMES.map(function (t) {
        var n = seats(st.date, t);
        return n ? '<button class="slot" data-act="pick-time" data-t="' + t + '">' + t + '<small>残り' + n + '席</small></button>'
          : '<button class="slot off" disabled>' + t + '<small>満席</small></button>';
      }).join('') + '</div>';
  }

  function price() { return st.student && st.menu.stu ? st.menu.stu : st.menu.price; }

  function vConfirm() {
    var m = st.menu;
    return '<div class="head"><h1 class="h1">予約の内容</h1>' + backBtn('go-time') + '</div>' +
      '<div class="card rows">' +
      '<div class="row"><i class="fa-solid ' + m.icon + '" aria-hidden="true"></i><b>' + m.name + '（' + m.min + '分）</b></div>' +
      '<div class="row"><i class="fa-regular fa-calendar" aria-hidden="true"></i><b>' + dlabel(st.date) + ' ' + st.time + '</b></div>' +
      '</div>' +
      (m.stu ? '<span class="label">料金</span><div class="chips">' +
        '<button class="chip' + (st.student ? '' : ' on') + '" data-act="set-stu" data-v="0"><i class="fa-solid fa-user" aria-hidden="true"></i>一般</button>' +
        '<button class="chip' + (st.student ? ' on' : '') + '" data-act="set-stu" data-v="1"><i class="fa-solid fa-graduation-cap" aria-hidden="true"></i>学割</button>' +
        '</div>' : '') +
      '<span class="label">担当</span><div class="chips three">' + STAFF.map(function (s, i) {
        return '<button class="chip' + (st.staff === i ? ' on' : '') + '" data-act="set-staff" data-v="' + i + '">' + s + '</button>';
      }).join('') + '</div>' +
      '<label class="label" for="name">お名前</label>' +
      '<input class="field" id="name" type="text" maxlength="20" autocomplete="off" value="' + esc(st.name) + '">' +
      '<div class="total"><span>お支払い（当日）</span><span class="price">' + yen(price()) + '</span></div>' +
      '<button class="btn wide" data-act="book"><i class="fa-solid fa-check" aria-hidden="true"></i>予約する</button>';
  }

  function bookingRows(b) {
    var m = menuOf(b.menu);
    return '<div class="row"><i class="fa-regular fa-calendar" aria-hidden="true"></i><b>' + dlabel(b.date) + ' ' + b.time + '</b></div>' +
      '<div class="row"><i class="fa-solid ' + m.icon + '" aria-hidden="true"></i><span>' + m.name + (b.student ? '（学割）' : '') + '</span></div>' +
      '<div class="row"><i class="fa-solid fa-user" aria-hidden="true"></i><span>担当 ' + STAFF[b.staff] + '</span></div>' +
      '<div class="row"><i class="fa-solid fa-yen-sign" aria-hidden="true"></i><span>' + yen(b.price) + '</span></div>';
  }

  function vDone() {
    return '<div class="done">' +
      '<div class="done-ic"><i class="fa-solid fa-check" aria-hidden="true"></i></div>' +
      '<h1 class="h1">予約できました</h1>' +
      '<div class="card rows">' + bookingRows(st.last) + '</div>' +
      '<div class="stack">' +
      '<button class="btn wide" data-act="go-mine"><i class="fa-regular fa-calendar-check" aria-hidden="true"></i>予約を見る</button>' +
      '<button class="btn white wide" data-act="go-menu">メニューへ</button>' +
      '</div></div>';
  }

  function vMine() {
    if (!st.bookings.length) {
      return '<h1 class="h1">予約の確認</h1>' +
        '<div class="empty"><i class="fa-regular fa-calendar-xmark" aria-hidden="true"></i>予約はまだありません</div>' +
        '<button class="btn wide" data-act="go-menu"><i class="fa-solid fa-list" aria-hidden="true"></i>メニューを見る</button>';
    }
    var list = st.bookings.slice().sort(function (a, b) { return (a.date + a.time).localeCompare(b.date + b.time); });
    return '<h1 class="h1">予約の確認</h1><div class="stack mt">' + list.map(function (b) {
      var m = menuOf(b.menu);
      return '<div class="card bk"><div>' +
        '<div class="bk-date">' + dlabel(b.date) + ' ' + b.time + '</div>' +
        '<div class="bk-sub">' + m.name + (b.student ? '（学割）' : '') + '・' + yen(b.price) + '</div>' +
        '<div class="bk-sub">担当 ' + STAFF[b.staff] + '</div></div>' +
        '<button class="btn danger sm" data-act="ask-cancel" data-id="' + b.id + '"><i class="fa-solid fa-xmark" aria-hidden="true"></i>取消</button>' +
        '</div>';
    }).join('') + '</div>';
  }

  var VIEWS = { menu: vMenu, date: vDate, time: vTime, confirm: vConfirm, done: vDone, mine: vMine };

  function render(keepScroll) {
    renderTabs();
    view.innerHTML = VIEWS[st.screen]();
    if (!keepScroll) window.scrollTo(0, 0);
  }
  function go(s) { st.screen = s; render(); }

  function closeModal() { modal.hidden = true; modal.innerHTML = ''; }
  function askCancel(id) {
    var b = st.bookings.filter(function (x) { return x.id === id; })[0];
    if (!b) return;
    modal.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true">' +
      '<h2>予約を取り消しますか？</h2><p>' + dlabel(b.date) + ' ' + b.time + '</p>' +
      '<div class="modal-btns">' +
      '<button class="btn gray" data-act="close-modal">やめる</button>' +
      '<button class="btn danger" data-act="do-cancel" data-id="' + id + '">取り消す</button>' +
      '</div></div>';
    modal.hidden = false;
  }

  /* ---------- 操作 ---------- */
  document.addEventListener('click', function (e) {
    if (e.target === modal) { closeModal(); return; }
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var d = el.dataset;
    switch (d.act) {
      case 'go-menu': go('menu'); break;
      case 'go-mine': go('mine'); break;
      case 'go-date': go('date'); break;
      case 'go-time': go('time'); break;
      case 'pick-menu':
        st.menu = menuOf(d.id); st.student = false; st.staff = 0;
        st.ym = { y: today.getFullYear(), m: today.getMonth() };
        go('date'); break;
      case 'prev-month':
      case 'next-month':
        var dt = new Date(st.ym.y, st.ym.m + (d.act === 'next-month' ? 1 : -1), 1);
        st.ym = { y: dt.getFullYear(), m: dt.getMonth() };
        render(true); break;
      case 'pick-day': st.date = d.k; go('time'); break;
      case 'pick-time': st.time = d.t; go('confirm'); break;
      case 'set-stu': st.student = d.v === '1'; render(true); break;
      case 'set-staff': st.staff = +d.v; render(true); break;
      case 'book':
        if (!seats(st.date, st.time)) { go('time'); break; }
        st.last = {
          id: 'b' + Date.now(), menu: st.menu.id, date: st.date, time: st.time,
          student: st.student && !!st.menu.stu, staff: st.staff, price: price(), name: st.name
        };
        st.bookings.push(st.last);
        save();
        go('done'); break;
      case 'ask-cancel': askCancel(d.id); break;
      case 'close-modal': closeModal(); break;
      case 'do-cancel':
        st.bookings = st.bookings.filter(function (x) { return x.id !== d.id; });
        save(); closeModal(); render(true); break;
    }
  });

  view.addEventListener('input', function (e) {
    if (e.target.id === 'name') st.name = e.target.value;
  });

  render();
})();
