/* 歯科材料の注文 デモ。通信なし。店・商品・価格・注文はすべて架空。 */
(function () {
  'use strict';

  var KEY = 'demoOrderV1';
  var DAY = 24 * 60 * 60 * 1000;

  var CATS = ['すべて', 'マウスウォッシュ', 'グローブ', '印象材', '衛生用品'];
  var PRODUCTS = [
    { id: 'm1', cat: 'マウスウォッシュ', name: 'マウスウォッシュ 400mL', spec: '24本入り・ノンアルコール', price: 12800, unit: 'ケース', icon: 'pump-soap', tone: 't1' },
    { id: 'm2', cat: 'マウスウォッシュ', name: 'マウスウォッシュ 10L 詰替', spec: '業務用の大容量', price: 9600, unit: '箱', icon: 'box', tone: 't1' },
    { id: 'm3', cat: 'マウスウォッシュ', name: '洗口液 ミント 500mL', spec: '12本入り', price: 7200, unit: 'ケース', icon: 'bottle-droplet', tone: 't1' },
    { id: 'g1', cat: 'グローブ', name: 'ニトリルグローブ S', spec: '100枚入り・粉なし', price: 880, unit: '箱', icon: 'hand', tone: 't2' },
    { id: 'g2', cat: 'グローブ', name: 'ニトリルグローブ M', spec: '100枚入り・粉なし', price: 880, unit: '箱', icon: 'hand', tone: 't2' },
    { id: 'g3', cat: 'グローブ', name: 'ラテックスグローブ M', spec: '100枚入り', price: 760, unit: '箱', icon: 'mitten', tone: 't2' },
    { id: 'i1', cat: '印象材', name: 'アルジネート印象材 1kg', spec: 'ふつう硬化タイプ', price: 2400, unit: '袋', icon: 'jar', tone: 't3' },
    { id: 'i2', cat: '印象材', name: 'シリコーン印象材 50mL', spec: '2本セット', price: 5800, unit: '箱', icon: 'syringe', tone: 't3' },
    { id: 'i3', cat: '印象材', name: '印象用トレー 上下', spec: '10組入り', price: 1500, unit: '袋', icon: 'teeth', tone: 't3' },
    { id: 'h1', cat: '衛生用品', name: 'サージカルマスク', spec: '50枚入り', price: 480, unit: '箱', icon: 'mask-face', tone: 't4' },
    { id: 'h2', cat: '衛生用品', name: '紙エプロン', spec: '500枚入り', price: 3200, unit: 'ケース', icon: 'box-tissue', tone: 't4' },
    { id: 'h3', cat: '衛生用品', name: '除菌スプレー 500mL', spec: '器具・チェア用', price: 1100, unit: '本', icon: 'spray-can-sparkles', tone: 't4' }
  ];

  var state = load();
  var screen = 'shop'; // shop | cart | done | history
  var cat = CATS[0];
  var query = '';
  var lastOrder = null;
  var toastTimer = null;
  var app = document.getElementById('app');

  function seed() {
    var now = Date.now();
    return {
      cart: {},
      seq: 1003,
      noteClosed: false,
      orders: [
        { id: 'D-1002', at: now - 9 * DAY, items: [{ id: 'm1', qty: 1 }, { id: 'g2', qty: 5 }, { id: 'h1', qty: 4 }] },
        { id: 'D-1001', at: now - 37 * DAY, items: [{ id: 'i1', qty: 3 }, { id: 'h2', qty: 1 }] }
      ]
    };
  }
  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { s = null; }
    if (!s || typeof s !== 'object' || !Array.isArray(s.orders) || !s.cart) return seed();
    return s;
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
  function yen(n) { return n.toLocaleString('ja-JP'); }
  function product(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }
  function dateJa(ms) {
    var d = new Date(ms);
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function cartLines() {
    return PRODUCTS.filter(function (p) { return state.cart[p.id] > 0; })
      .map(function (p) { return { p: p, qty: state.cart[p.id] }; });
  }
  function cartCount() { return cartLines().reduce(function (n, l) { return n + l.qty; }, 0); }
  function cartTotal() { return cartLines().reduce(function (n, l) { return n + l.qty * l.p.price; }, 0); }
  function orderTotal(o) {
    return o.items.reduce(function (n, it) { var p = product(it.id); return n + (p ? p.price * it.qty : 0); }, 0);
  }

  function thumb(p, small) {
    return '<div class="thumb ' + p.tone + (small ? ' small' : '') + '">' + icon(p.icon) + '</div>';
  }
  function stepper(p, qty) {
    return '<div class="stepper">' +
      '<button class="step minus" type="button" data-action="dec" data-id="' + p.id + '" aria-label="' + esc(p.name) + 'を減らす"' + (qty ? '' : ' disabled') + '>' + icon('minus') + '</button>' +
      '<span class="qty" data-qty="' + p.id + '">' + qty + '</span>' +
      '<button class="step plus" type="button" data-action="inc" data-id="' + p.id + '" aria-label="' + esc(p.name) + 'を増やす">' + icon('plus') + '</button>' +
      '</div>';
  }

  // ---- 部品 ----
  function head(title, ic) {
    return '<header class="head">' + icon(ic) + '<h1>' + title + '</h1></header>';
  }
  function note() {
    if (state.noteClosed || screen !== 'shop') return '';
    return '<div class="note"><p>' + icon('circle-info') + ' デモです。どこにも送信されません</p>' +
      '<button type="button" data-action="close-note" aria-label="とじる">' + icon('xmark') + '</button></div>';
  }
  function tabs() {
    return '<nav class="tabs" aria-label="メニュー">' +
      '<button class="tab" type="button" data-action="go" data-key="shop" aria-pressed="' + (screen === 'shop') + '">' + icon('basket-shopping') + '注文する</button>' +
      '<button class="tab" type="button" data-action="go" data-key="history" aria-pressed="' + (screen === 'history') + '">' + icon('clock-rotate-left') + '注文履歴</button>' +
      '</nav>';
  }

  // ---- 商品一覧 ----
  function listHtml() {
    var q = query.trim().toLowerCase();
    var list = PRODUCTS.filter(function (p) {
      if (cat !== CATS[0] && p.cat !== cat) return false;
      if (!q) return true;
      return (p.name + ' ' + p.spec + ' ' + p.cat).toLowerCase().indexOf(q) !== -1;
    });
    if (!list.length) return '<div class="empty">' + icon('magnifying-glass') + '<p>見つかりませんでした</p></div>';
    return list.map(function (p) {
      var qty = state.cart[p.id] || 0;
      return '<article class="item' + (qty ? ' in-cart' : '') + '">' +
        '<div class="item-info">' + thumb(p) +
        '<div class="item-text"><h3 class="item-name">' + esc(p.name) + '</h3>' +
        '<p class="item-spec">' + esc(p.spec) + '</p></div></div>' +
        '<div class="item-ctl"><p class="price">' + yen(p.price) + '<small>円<span class="per">/ ' + esc(p.unit) + '</span></small></p>' +
        stepper(p, qty) + '</div>' +
        '</article>';
    }).join('');
  }
  function barHtml() {
    var n = cartCount();
    return '<div class="bar-sum"><p class="bar-label">カート合計' + (n ? '（' + n + '点）' : '') + '</p>' +
      '<p class="bar-total">' + yen(cartTotal()) + '円</p></div>' +
      '<button class="btn btn-primary" type="button" data-action="go" data-key="cart"' + (n ? '' : ' disabled') + '>' +
      icon('cart-shopping') + 'カートへ' + icon('arrow-right') + '</button>';
  }
  function catsHtml() {
    return CATS.map(function (c) {
      return '<button class="cat" type="button" data-action="cat" data-key="' + esc(c) + '" aria-pressed="' + (c === cat) + '">' + esc(c) + '</button>';
    }).join('');
  }
  function shopHtml() {
    return head('サンプル歯科材料', 'tooth') + note() + tabs() +
      '<div class="tools">' +
      '<label class="search">' + icon('magnifying-glass') +
      '<input id="q" type="search" inputmode="search" autocomplete="off" placeholder="商品をさがす" aria-label="商品をさがす" value="' + esc(query) + '"></label>' +
      '<div class="cats" id="cats">' + catsHtml() + '</div>' +
      '</div>' +
      '<main class="main" id="list">' + listHtml() + '</main>' +
      '<footer class="bar" id="bar">' + barHtml() + '</footer>';
  }

  // ---- カート確認 ----
  function cartBodyHtml() {
    var lines = cartLines();
    if (!lines.length) {
      return '<div class="empty">' + icon('cart-shopping') + '<p>カートは空です</p>' +
        '<button class="btn btn-primary wide" type="button" data-action="go" data-key="shop">' + icon('basket-shopping') + '商品をえらぶ</button></div>';
    }
    return '<h2 class="lead">' + icon('cart-shopping') + '注文する商品</h2>' +
      '<div class="box">' + lines.map(function (l) {
        return '<div class="row">' + thumb(l.p, true) +
          '<div class="row-text"><p class="row-name">' + esc(l.p.name) + '</p>' +
          '<div class="row-line"><p class="row-sub">' + yen(l.p.price * l.qty) + '円</p>' +
          stepper(l.p, l.qty) + '</div></div></div>';
      }).join('') + '</div>' +
      '<h2 class="lead">' + icon('truck') + '送り先</h2>' +
      '<div class="box ship">' +
      '<p>' + icon('hospital') + 'サンプル歯科クリニック</p>' +
      '<p>' + icon('user') + '田中さん</p>' +
      '<p>' + icon('file-invoice') + '月末まとめて請求</p>' +
      '</div>';
  }
  function cartBarHtml() {
    var n = cartCount();
    return '<div class="bar-sum"><p class="bar-label">合計' + (n ? '（' + n + '点）' : '') + '</p>' +
      '<p class="bar-total">' + yen(cartTotal()) + '円</p></div>' +
      '<button class="btn btn-primary" type="button" data-action="submit"' + (n ? '' : ' disabled') + '>' + icon('paper-plane') + 'この内容で注文する</button>';
  }
  function cartHtml() {
    return head('カート確認', 'cart-shopping') +
      '<div class="back-row"><button class="back-btn" type="button" data-action="go" data-key="shop">' + icon('chevron-left') + '商品にもどる</button></div>' +
      '<main class="main" id="list">' + cartBodyHtml() + '</main>' +
      '<footer class="bar" id="bar">' + cartBarHtml() + '</footer>';
  }

  // ---- 注文完了 ----
  function doneHtml() {
    var o = lastOrder || state.orders[0];
    return head('注文完了', 'circle-check') +
      '<main class="main"><div class="done">' +
      '<div class="done-mark">' + icon('check') + '</div>' +
      '<h2>注文を受け付けました</h2>' +
      '<p class="done-info">注文番号 <strong>' + esc(o.id) + '</strong><br>' + dateJa(o.at) + '・' + yen(orderTotal(o)) + '円</p>' +
      '<button class="btn btn-primary wide" type="button" data-action="go" data-key="history">' + icon('clock-rotate-left') + '注文履歴を見る</button>' +
      '<button class="btn btn-plain wide" type="button" data-action="go" data-key="shop">' + icon('basket-shopping') + 'つづけて注文する</button>' +
      '</div></main>';
  }

  // ---- 注文履歴 ----
  function historyHtml() {
    var body = state.orders.length ? state.orders.map(function (o) {
      return '<article class="box">' +
        '<div class="order-head"><span class="order-date">' + dateJa(o.at) + '</span><span class="order-id">' + esc(o.id) + '</span></div>' +
        '<div class="order-items">' + o.items.map(function (it) {
          var p = product(it.id);
          return p ? '<p><span>' + esc(p.name) + '</span><span>× ' + it.qty + '</span></p>' : '';
        }).join('') + '</div>' +
        '<div class="order-foot"><span class="order-total">' + yen(orderTotal(o)) + '円</span>' +
        '<button class="btn btn-primary" type="button" data-action="reorder" data-id="' + esc(o.id) + '">' + icon('rotate-right') + 'もう一度注文</button></div>' +
        '</article>';
    }).join('') : '<div class="empty">' + icon('clock-rotate-left') + '<p>注文履歴はまだありません</p></div>';
    return head('サンプル歯科材料', 'tooth') + tabs() + '<main class="main">' + body + '</main>';
  }

  function render() {
    app.innerHTML = screen === 'cart' ? cartHtml() : screen === 'done' ? doneHtml() : screen === 'history' ? historyHtml() : shopHtml();
  }
  // 数量を変えたときは一覧と合計だけ描き直す（スクロール位置と検索欄を保つ）
  function refresh() {
    var list = document.getElementById('list');
    var bar = document.getElementById('bar');
    if (screen === 'shop') {
      if (list) list.innerHTML = listHtml();
      if (bar) bar.innerHTML = barHtml();
    } else if (screen === 'cart') {
      if (list) list.innerHTML = cartBodyHtml();
      if (bar) bar.innerHTML = cartBarHtml();
    }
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
    toastTimer = setTimeout(function () { el.remove(); }, 2400);
  }

  function setQty(id, qty) {
    if (qty > 0) state.cart[id] = Math.min(qty, 99);
    else delete state.cart[id];
    save();
    refresh();
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-action]');
    if (!el || el.disabled) return;
    var action = el.getAttribute('data-action');
    var key = el.getAttribute('data-key');
    var id = el.getAttribute('data-id');

    switch (action) {
      case 'go':
        screen = key; render(); break;
      case 'cat':
        cat = key;
        document.getElementById('cats').innerHTML = catsHtml();
        document.getElementById('list').innerHTML = listHtml();
        document.getElementById('list').scrollTop = 0;
        break;
      case 'inc':
        setQty(id, (state.cart[id] || 0) + 1); break;
      case 'dec':
        setQty(id, (state.cart[id] || 0) - 1); break;
      case 'close-note':
        state.noteClosed = true; save();
        el.closest('.note').remove();
        break;
      case 'submit':
        if (!cartCount()) return;
        lastOrder = {
          id: 'D-' + state.seq,
          at: Date.now(),
          items: cartLines().map(function (l) { return { id: l.p.id, qty: l.qty }; })
        };
        state.seq += 1;
        state.orders.unshift(lastOrder);
        state.cart = {};
        save();
        screen = 'done'; render();
        break;
      case 'reorder':
        var o = state.orders.filter(function (x) { return x.id === id; })[0];
        if (!o) return;
        state.cart = {};
        o.items.forEach(function (it) { if (product(it.id)) state.cart[it.id] = it.qty; });
        save();
        screen = 'cart'; render();
        toast('カートに入れました');
        break;
      case 'reset':
        try { localStorage.removeItem(KEY); } catch (err) { /* 何もしない */ }
        state = seed(); screen = 'shop'; cat = CATS[0]; query = ''; lastOrder = null;
        render();
        toast('最初の状態にもどしました');
        break;
    }
  });

  document.addEventListener('input', function (e) {
    if (e.target.id !== 'q') return;
    query = e.target.value;
    var list = document.getElementById('list');
    list.innerHTML = listHtml();
    list.scrollTop = 0;
  });

  render();
})();
