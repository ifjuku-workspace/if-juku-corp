/* 清掃シフト デモ。通信なし。人・宿・日程はすべて架空。 */
(function () {
  'use strict';

  var KEY = 'demoShiftV1';
  var ME = '田中';
  var HOURLY = 1200; // 架空の時給
  var WEEK = ['日', '月', '火', '水', '木', '金', '土'];

  // 日付はいつ開いても「来月」になるように組み立てる
  var now = new Date();
  var first = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  var YEAR = first.getFullYear();
  var MONTH = first.getMonth();

  var SHIFTS = [
    { id: 1, day: 3, start: '11:30', end: '14:30', rooms: 1, needed: 2, hours: 1.5, others: [] },
    { id: 2, day: 5, start: '11:30', end: '14:30', rooms: 3, needed: 3, hours: 3, others: ['佐藤'] },
    { id: 3, day: 8, start: '10:00', end: '13:00', rooms: 2, needed: 2, hours: 2, others: ['鈴木'] },
    { id: 4, day: 11, start: '11:30', end: '14:30', rooms: 1, needed: 1, hours: 1.5, others: ['伊藤'] },
    { id: 5, day: 14, start: '10:00', end: '13:00', rooms: 2, needed: 2, hours: 2, others: ['渡辺'] },
    { id: 6, day: 17, start: '11:30', end: '14:30', rooms: 3, needed: 3, hours: 3, others: ['佐藤', '鈴木', '伊藤'] },
    { id: 7, day: 20, start: '11:30', end: '14:30', rooms: 1, needed: 2, hours: 1.5, others: [] },
    { id: 8, day: 23, start: '10:00', end: '13:00', rooms: 2, needed: 2, hours: 2, others: ['渡辺', '佐藤'] }
  ];

  var DEFAULTS = { mine: [3], view: 'staff', tab: 'open', ownerTab: 'assign', noteClosed: false };
  var state = load();
  var sheet = null; // { id, action }
  var toastTimer = null;
  var app = document.getElementById('app');

  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { s = {}; }
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) { out[k] = s[k] === undefined ? DEFAULTS[k] : s[k]; });
    if (!Array.isArray(out.mine)) out.mine = DEFAULTS.mine.slice();
    return out;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* 保存できなくても動く */ }
  }

  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(name) { return '<i class="fa-solid fa-' + name + '" aria-hidden="true"></i>'; }

  function isMine(s) { return state.mine.indexOf(s.id) !== -1; }
  function members(s) { return isMine(s) ? s.others.concat([ME]) : s.others.slice(); }
  function remain(s) { return Math.max(s.needed - members(s).length, 0); }
  function byId(id) { return SHIFTS.filter(function (s) { return s.id === id; })[0]; }

  function dateJa(s) {
    var d = new Date(YEAR, MONTH, s.day);
    return (MONTH + 1) + '月' + s.day + '日(' + WEEK[d.getDay()] + ')';
  }
  function timeJa(t) {
    var p = t.split(':');
    return Number(p[0]) + '時' + (p[1] === '00' ? '' : p[1] + '分');
  }
  function rangeJa(s) { return timeJa(s.start) + '〜' + timeJa(s.end); }
  function yen(n) { return n.toLocaleString('ja-JP') + '円'; }
  function names(list) { return list.map(function (n) { return n + 'さん'; }).join('、'); }

  function facts(s) {
    return '<p class="facts">' +
      '<span>' + icon('house') + s.rooms + ' 部屋</span>' +
      '<span>' + icon('user-group') + s.needed + ' 名</span>' +
      '<span>' + icon('hourglass-half') + s.hours + ' 時間</span>' +
      '</p>';
  }

  // ---- スタッフ: 入る日 ----
  function viewOpen() {
    var list = SHIFTS.filter(function (s) { return !isMine(s) && remain(s) > 0; });
    var html = '<h2 class="lead">' + icon('hand') + '入れる日をえらんでください</h2>';
    if (!list.length) return html + empty('calendar-check', 'いま募集中の日はありません');
    return html + list.map(function (s) {
      return '<article class="card">' +
        '<div class="card-top"><h3 class="date">' + dateJa(s) + '</h3>' +
        '<span class="state wait">' + icon('user-plus') + 'あと ' + remain(s) + ' 人</span></div>' +
        '<p class="time">' + icon('clock') + rangeJa(s) + '</p>' +
        facts(s) +
        '<button class="btn btn-primary" type="button" data-action="ask-apply" data-id="' + s.id + '">' + icon('hand') + 'この日、入れます</button>' +
        '</article>';
    }).join('');
  }

  // ---- スタッフ: 自分の予定 ----
  function viewMine() {
    var list = SHIFTS.filter(isMine);
    var html = '<h2 class="lead">' + icon('calendar-check') + 'あなたの予定</h2>';
    if (!list.length) return html + empty('calendar', 'まだ予定はありません');
    return html + list.map(function (s) {
      return '<article class="card is-mine">' +
        '<div class="card-top"><h3 class="date">' + dateJa(s) + '</h3>' +
        '<span class="state ok">' + icon('circle-check') + '入ります</span></div>' +
        '<p class="time">' + icon('clock') + rangeJa(s) + '</p>' +
        facts(s) +
        (s.others.length ? '<p class="with">' + icon('user-group') + '<span>' + esc(names(s.others)) + 'と一緒</span></p>' : '') +
        '<button class="btn btn-danger" type="button" data-action="ask-cancel" data-id="' + s.id + '">' + icon('xmark') + 'この日を取り消す</button>' +
        '</article>';
    }).join('');
  }

  // ---- みんなの予定 / オーナーの割り当て ----
  function boardCards(owner) {
    return SHIFTS.map(function (s) {
      var m = members(s);
      var left = remain(s);
      var mine = !owner && isMine(s);
      return '<article class="card small' + (mine ? ' is-mine' : '') + '">' +
        '<div class="card-top"><h3 class="date">' + dateJa(s) + '</h3>' +
        (left === 0
          ? '<span class="state ok">' + icon('circle-check') + 'そろいました</span>'
          : '<span class="state wait">' + icon('user-plus') + 'あと ' + left + ' 人</span>') +
        '</div>' +
        '<p class="time">' + icon('clock') + rangeJa(s) + '・' + s.rooms + ' 部屋</p>' +
        '<p class="with' + (m.length ? '' : ' none') + '">' + icon('user-group') +
        '<span>' + (m.length ? esc(names(m)) : 'まだ決まっていません') + '</span></p>' +
        (mine ? '<p class="mine-mark">' + icon('star') + ' あなたが入る日</p>' : '') +
        '</article>';
    }).join('');
  }
  function viewBoard() {
    return '<h2 class="lead">' + icon('users') + 'みんなの予定</h2>' + boardCards(false);
  }
  function viewAssign() {
    return '<h2 class="lead">' + icon('clipboard-list') + (MONTH + 1) + '月の割り当て</h2>' + boardCards(true);
  }

  // ---- オーナー: 月の集計 ----
  function viewTotal() {
    var count = 0, heads = 0, hours = 0, short = 0;
    var per = {};
    SHIFTS.forEach(function (s) {
      var m = members(s);
      count += 1;
      heads += m.length;
      hours += m.length * s.hours;
      short += remain(s);
      m.forEach(function (n) {
        if (!per[n]) per[n] = { times: 0, hours: 0 };
        per[n].times += 1;
        per[n].hours += s.hours;
      });
    });
    var rows = Object.keys(per).sort(function (a, b) { return per[b].hours - per[a].hours; }).map(function (n) {
      return '<div class="person">' +
        '<span class="person-name">' + icon('user') + esc(n) + 'さん</span>' +
        '<span class="person-times">' + per[n].times + '回・' + per[n].hours + '時間</span>' +
        '<span class="person-pay">' + yen(per[n].hours * HOURLY) + '</span>' +
        '</div>';
    }).join('');
    return '<h2 class="lead">' + icon('chart-simple') + (MONTH + 1) + '月の集計</h2>' +
      '<div class="sum-grid">' +
      '<div class="sum wide"><p class="sum-label">' + icon('coins') + '支払いの合計</p><p class="sum-num">' + (hours * HOURLY).toLocaleString('ja-JP') + '<small>円</small></p></div>' +
      '<div class="sum"><p class="sum-label">' + icon('broom') + '清掃</p><p class="sum-num">' + count + '<small>回</small></p></div>' +
      '<div class="sum"><p class="sum-label">' + icon('hourglass-half') + '時間</p><p class="sum-num">' + hours + '<small>時間</small></p></div>' +
      '<div class="sum"><p class="sum-label">' + icon('user-group') + 'のべ人数</p><p class="sum-num">' + heads + '<small>人</small></p></div>' +
      '<div class="sum"><p class="sum-label">' + icon('user-plus') + '足りない</p><p class="sum-num">' + short + '<small>人</small></p></div>' +
      '</div>' +
      '<div class="people">' + rows + '</div>';
  }

  function empty(ic, text) {
    return '<div class="empty">' + icon(ic) + '<p>' + text + '</p></div>';
  }

  function tabBtn(group, key, ic, label, current, count) {
    return '<button class="tab" type="button" data-action="' + group + '" data-key="' + key + '" aria-pressed="' + (current === key) + '">' +
      icon(ic) + '<span>' + label + '</span>' +
      (count ? '<span class="tab-count">' + count + '</span>' : '') +
      '</button>';
  }

  function sheetHtml() {
    if (!sheet) return '';
    var s = byId(sheet.id);
    var apply = sheet.action === 'apply';
    return '<div class="overlay" data-action="close-sheet">' +
      '<div class="sheet" role="dialog" aria-modal="true">' +
      '<h2>' + dateJa(s) + (apply ? ' に入りますか？' : ' を取り消しますか？') + '</h2>' +
      '<p class="time">' + icon('clock') + rangeJa(s) + '</p>' +
      facts(s) +
      (apply
        ? '<button class="btn btn-primary" type="button" data-action="do-apply">' + icon('hand') + '入れます</button>'
        : '<button class="btn btn-danger-solid" type="button" data-action="do-cancel">' + icon('xmark') + '取り消します</button>') +
      '<button class="btn btn-plain" type="button" data-action="close-sheet">やめる</button>' +
      '</div></div>';
  }

  function render(keepScroll) {
    var old = app.querySelector('.main');
    var top = keepScroll && old ? old.scrollTop : 0;
    var owner = state.view === 'owner';
    var body;
    if (owner) body = state.ownerTab === 'total' ? viewTotal() : viewAssign();
    else body = state.tab === 'board' ? viewBoard() : state.tab === 'mine' ? viewMine() : viewOpen();

    app.innerHTML =
      '<header class="head">' +
      '<div><p class="head-sub">サンプルの宿 清掃シフト</p>' +
      '<h1 class="head-name">' + (owner ? 'オーナー' : ME + ' さん') + '</h1></div>' +
      '<div class="seg" role="group" aria-label="表示の切り替え">' +
      '<button type="button" data-action="view" data-key="staff" aria-pressed="' + !owner + '">' + icon('broom') + 'スタッフ</button>' +
      '<button type="button" data-action="view" data-key="owner" aria-pressed="' + owner + '">' + icon('user-tie') + 'オーナー</button>' +
      '</div></header>' +
      (state.noteClosed ? '' :
        '<div class="note"><p>' + icon('circle-info') + ' デモです。どこにも送信されません</p>' +
        '<button type="button" data-action="close-note" aria-label="とじる">' + icon('xmark') + '</button></div>') +
      (owner
        ? '<nav class="tabs n2" aria-label="メニュー">' +
          tabBtn('owner-tab', 'assign', 'clipboard-list', '割り当て', state.ownerTab) +
          tabBtn('owner-tab', 'total', 'chart-simple', '月の集計', state.ownerTab) + '</nav>'
        : '<nav class="tabs n3" aria-label="メニュー">' +
          tabBtn('tab', 'open', 'calendar-days', '入る日', state.tab) +
          tabBtn('tab', 'board', 'users', 'みんなの予定', state.tab) +
          tabBtn('tab', 'mine', 'calendar-check', '自分の予定', state.tab, state.mine.length) + '</nav>') +
      '<main class="main">' + body + '</main>' +
      sheetHtml();

    if (top) app.querySelector('.main').scrollTop = top;
  }

  function toast(text) {
    var old = document.querySelector('.toast');
    if (old) old.remove();
    clearTimeout(toastTimer);
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = icon('circle-check') + '<span>' + esc(text) + '</span>';
    document.querySelector('.phone').appendChild(el);
    toastTimer = setTimeout(function () { el.remove(); }, 2600);
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el) return;
    var action = el.getAttribute('data-action');
    var key = el.getAttribute('data-key');
    var id = Number(el.getAttribute('data-id'));
    var s;

    switch (action) {
      case 'view':
        state.view = key; save(); render(); break;
      case 'tab':
        state.tab = key; save(); render(); break;
      case 'owner-tab':
        state.ownerTab = key; save(); render(); break;
      case 'close-note':
        state.noteClosed = true; save(); render(true); break;
      case 'ask-apply':
        sheet = { id: id, action: 'apply' }; render(true); break;
      case 'ask-cancel':
        sheet = { id: id, action: 'cancel' }; render(true); break;
      case 'close-sheet':
        // シートの中を押したときは閉じない
        if (el.classList.contains('overlay') && e.target !== el) return;
        sheet = null; render(true); break;
      case 'do-apply':
        s = byId(sheet.id);
        if (!isMine(s)) state.mine.push(s.id);
        sheet = null; save(); render();
        toast(dateJa(s) + ' に入りました');
        break;
      case 'do-cancel':
        s = byId(sheet.id);
        state.mine = state.mine.filter(function (x) { return x !== s.id; });
        sheet = null; save(); render();
        toast(dateJa(s) + ' を取り消しました');
        break;
      case 'reset':
        try { localStorage.removeItem(KEY); } catch (err) { /* 何もしない */ }
        state = load(); sheet = null; render();
        toast('最初の状態にもどしました');
        break;
    }
  });

  render();
})();
