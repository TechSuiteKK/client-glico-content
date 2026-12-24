/* レビュー用コメント機能：文章を選択 → コメント → 対応済みチェック */
(function () {
  'use strict';
  if (window.__cmLoaded) return;
  window.__cmLoaded = true;

  var API = '/api/comments';
  var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(PAGE)) PAGE = 'index.html';
  var isTouch = matchMedia('(pointer:coarse)').matches;

  var state = { revs: {}, hist: [], comments: [], scope: 'page', filter: 'open', open: false, sel: null, error: '' };

  /* ---------- 小道具 ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === 'class') e.className = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) e.setAttribute(k, attrs[k]);
    }
    (kids || []).forEach(function (c) {
      if (c == null) return;
      e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return e;
  }
  function fmt(t) {
    var d = new Date(t);
    return d.getMonth() + 1 + '/' + d.getDate() + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  }
  function getName(force) {
    var n = '';
    try { n = localStorage.getItem('cm-name') || ''; } catch (e) {}
    if (!n && force) {
      n = (prompt('お名前（コメントに表示されます）') || '').trim().slice(0, 40);
      if (n) try { localStorage.setItem('cm-name', n); } catch (e) {}
    }
    return n;
  }
  function api(body) {
    state.freshUntil = Date.now() + 60000;
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'error'); return j; }); });
  }

  /* ---------- UI（Shadow DOM で既存CSSと分離） ---------- */
  var host = el('div', { id: 'cm-root' });
  host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483000';
  var root = host.attachShadow({ mode: 'open' });
  root.innerHTML = '<style>' +
    ':host{all:initial}*{box-sizing:border-box;font-family:"Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif;letter-spacing:0}' +
    '.fab{position:fixed;left:14px;bottom:14px;background:#1f2937;color:#fff;border:0;border-radius:999px;padding:10px 16px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.3)}' +
    '.fab b{background:#f59e0b;color:#111;border-radius:999px;padding:0 7px;margin-left:6px;font-size:12px}' +
    '.fab b.ok{background:#34d399}.go{display:block;border:1px solid #2563eb;background:#fff;color:#2563eb;border-radius:6px;padding:5px 10px;font-size:12px;font-weight:700;cursor:pointer;margin:0 0 8px}' +
    '.dfb{margin-top:6px;border:1px solid #d1d5db;border-radius:6px;overflow:hidden;background:#fff}.ba{display:flex;gap:8px;padding:6px 8px;font-size:12px;line-height:1.6}.ba+.ba{border-top:1px solid #e5e7eb}.ba>b{flex:none;width:44px;color:#555;font-size:11px;line-height:1.75}.ba p{margin:0 0 3px;word-break:break-word}.ba.b .df{background:#fee2e2;text-decoration:line-through}.ba.a .df{background:#bbf7d0}' +
    '.add{position:fixed;background:#2563eb;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.35);display:none}' +
    '.panel{position:fixed;top:0;right:0;bottom:0;width:380px;max-width:100vw;background:#fff;box-shadow:-4px 0 24px rgba(0,0,0,.2);display:none;flex-direction:column;color:#111;font-size:13px}' +
    '.panel.on{display:flex}' +
    '.hd{padding:12px 14px;border-bottom:1px solid #e5e7eb;display:flex;align-items:center;gap:8px}.hd h2{margin:0;font-size:15px;flex:1}' +
    '.x{border:0;background:none;font-size:20px;cursor:pointer;color:#555}' +
    '.tabs{display:flex;gap:6px;padding:8px 14px;border-bottom:1px solid #e5e7eb;flex-wrap:wrap}' +
    '.tabs button{border:1px solid #d1d5db;background:#fff;border-radius:999px;padding:3px 12px;font-size:12px;cursor:pointer}' +
    '.tabs button.on{background:#1f2937;color:#fff;border-color:#1f2937}.tabs .sp{flex:1}' +
    '.list{flex:1;overflow:auto;padding:10px 14px}.empty{white-space:pre-wrap;color:#888;text-align:center;padding:30px 0}' +
    '.c{border:1px solid #e5e7eb;border-radius:8px;padding:10px;margin-bottom:10px;background:#fff}.c.done{background:#f3f4f6}' +
    '.c.flash{outline:2px solid #2563eb}' +
    '.q{border-left:3px solid #f59e0b;background:#fffbeb;padding:4px 8px;font-size:12px;color:#555;margin:0 0 6px;cursor:pointer;white-space:pre-wrap;word-break:break-all}' +
    '.done .q{border-color:#9ca3af;background:#f9fafb}' +
    '.t{white-space:pre-wrap;word-break:break-word;line-height:1.6}.m{color:#888;font-size:11px;margin-top:4px}' +
    '.row{display:flex;align-items:center;gap:10px;margin-top:8px;flex-wrap:wrap}' +
    '.chk{display:flex;align-items:center;gap:6px;cursor:pointer;font-weight:700;color:#047857}.chk input{width:18px;height:18px;cursor:pointer}' +
    'a.lnk{text-decoration:none}.lnk{background:none;border:0;color:#2563eb;font-size:12px;cursor:pointer;padding:0}.lnk.del{color:#b91c1c;margin-left:auto}' +
    '.pg{font-size:11px;color:#2563eb;margin-bottom:4px;display:inline-block;cursor:pointer}' +
    '.rv{display:inline-block;background:#e0e7ff;color:#3730a3;border-radius:4px;padding:0 6px;margin-right:4px;font-size:11px}.rv.ok{background:#d1fae5;color:#065f46}.nt{background:#ecfdf5;border-left:3px solid #34d399;padding:5px 8px;margin-top:6px;white-space:pre-wrap;word-break:break-word}.rep{border-top:1px dashed #e5e7eb;margin-top:8px;padding-top:6px}.rep p{margin:0 0 6px;white-space:pre-wrap;word-break:break-word}' +
    'textarea,input[type=text]{width:100%;border:1px solid #d1d5db;border-radius:6px;padding:7px;font-size:14px;margin:0}textarea{min-height:70px;resize:vertical}' +
    '.btn{background:#2563eb;color:#fff;border:0;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;cursor:pointer}.btn.g{background:#e5e7eb;color:#111}' +
    '.comp{border-bottom:1px solid #e5e7eb;padding:12px 14px;background:#eff6ff}.comp label{font-size:11px;color:#555;display:block;margin:6px 0 2px}' +
    '.err{color:#b91c1c;font-size:12px;margin-top:6px}' +
    '@media(max-width:600px){.panel{top:auto;height:78vh;width:100%;border-radius:14px 14px 0 0}.add{left:50%!important;top:auto!important;bottom:70px;transform:translateX(-50%)}}' +
    '</style>';

  var fab = el('button', { class: 'fab', onclick: function () { togglePanel(); } });
  var addBtn = el('button', { class: 'add' }, ['💬 選択した文章にコメント']);
  var panel = el('div', { class: 'panel' });
  root.appendChild(fab); root.appendChild(addBtn); root.appendChild(panel);

  /* ---------- 本文テキストの索引 ---------- */
  function textNodes() {
    var out = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p || p.closest('#cm-root,script,style,noscript,textarea')) return NodeFilter.FILTER_REJECT;
        return n.nodeValue.length ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var n; while ((n = w.nextNode())) out.push(n);
    return out;
  }
  function buildIndex() {
    var nodes = textNodes(), pos = [], full = '';
    nodes.forEach(function (n) { pos.push(full.length); full += n.nodeValue; });
    return { nodes: nodes, pos: pos, full: full };
  }
  function locate(idx, off) { // offset -> [nodeIndex, offsetInNode]
    var lo = 0, hi = idx.pos.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (idx.pos[mid] <= off) lo = mid; else hi = mid - 1; }
    return [lo, off - idx.pos[lo]];
  }

  /* ---------- 選択範囲 → 引用 ---------- */
  function readSelection() {
    var s = getSelection();
    if (!s || s.isCollapsed || !s.rangeCount) return null;
    var r = s.getRangeAt(0);
    if (!document.body.contains(r.commonAncestorContainer)) return null;
    var anc = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode;
    if (anc.closest && anc.closest('#cm-root')) return null;
    var idx = buildIndex(), start = -1, end = -1;
    for (var i = 0; i < idx.nodes.length; i++) {
      var n = idx.nodes[i];
      if (!r.intersectsNode(n)) continue;
      var a = n === r.startContainer ? r.startOffset : 0;
      var b = n === r.endContainer ? r.endOffset : n.nodeValue.length;
      if (b <= a) continue;
      if (start < 0) start = idx.pos[i] + a;
      end = idx.pos[i] + b;
    }
    if (start < 0 || end <= start) return null;
    var quote = idx.full.slice(start, end);
    if (!quote.trim()) return null;
    if (quote.length > 600) quote = quote.slice(0, 600);
    return {
      quote: quote,
      prefix: idx.full.slice(Math.max(0, start - 30), start),
      suffix: idx.full.slice(end, end + 30),
      rect: r.getBoundingClientRect()
    };
  }

  /* ---------- 修正前後の追跡（読み込み済みの修正履歴だけで判定。通信は増やさない） ---------- */
  function sq(t) { return String(t || '').replace(/\s+/g, ''); }
  function sim(a, b) { // 2文字ずつの一致率
    a = sq(a); b = sq(b); if (a === b) return 1; if (a.length < 2 || b.length < 2) return 0;
    var m = {}, n = 0, i, k;
    for (i = 0; i < a.length - 1; i++) { k = 'k' + a.substr(i, 2); m[k] = (m[k] || 0) + 1; }
    for (i = 0; i < b.length - 1; i++) { k = 'k' + b.substr(i, 2); if (m[k] > 0) { m[k]--; n++; } }
    return 2 * n / (a.length + b.length - 2);
  }
  // 引用（複数行のこともある）が、変更前の行のどれに当たるか
  function hitLines(h, parts, ctx) {
    return h.before.filter(function (l) {
      var x = sq(l);
      return parts.some(function (q) {
        if (ctx) return x.indexOf(ctx) >= 0; // 同じ語が何か所もあるので、前後の文字も合う行だけ
        if (x === q) return true;
        return q.length >= 6 && (x.indexOf(q) >= 0 || (x.length >= 6 && q.indexOf(x) >= 0));
      });
    });
  }
  function best(before, after) {
    var out = [];
    before.forEach(function (b) {
      var t = null, ts = 0.25;
      after.forEach(function (a) { var v = sim(a, b); if (v > ts) { ts = v; t = a; } });
      if (t && out.indexOf(t) < 0) out.push(t);
    });
    if (!out.length && before.length === 1 && after.length === 1) out = after.slice();
    return out;
  }
  function trace(c) { return traceBy(c, true) || traceBy(c, false); }
  function traceBy(c, strict) {
    var parts = c.quote.split('\n').map(sq).filter(function (x) { return x.length > 1; }); if (!parts.length) return null;
    var one = c.quote.trim().indexOf('\n') < 0;
    if (strict && !one) return null;
    var ctx = strict ? sq((c.prefix || '').split('\n').pop()).slice(-6) + sq(c.quote) + sq((c.suffix || '').split('\n')[0]).slice(0, 6) : '';
    var limit = c.resolved ? c.resolvedAt || Infinity : Infinity, t = null;
    state.hist.forEach(function (r) {
      if (r.at <= c.createdAt) return;
      if (t && t.gone) return;
      for (var i = 0; i < r.hunks.length; i++) {
        var h = r.hunks[i], b = hitLines(h, t ? t.now.map(sq) : parts, t ? '' : ctx);
        if (!b.length) continue;
        var a = best(b, h.after);
        if (!t) t = { before: b, after: a, now: a, near: h.near, rev: r.id, other: !a.length && h.after.length > 0 };
        else { if (r.at <= limit) { t.after = a; t.rev = r.id; t.other = !a.length && h.after.length > 0; } t.now = a; t.near = h.near; }
        t.gone = !a.length; break;
      }
    });
    return t;
  }
  function squeeze(full) { var t = '', map = []; for (var i = 0; i < full.length; i++) if (!/\s/.test(full[i])) { t += full[i]; map.push(i); } return { t: t, map: map }; }
  function findMoved(idx, t) {
    if (!t.now.length && sq(t.near).length < 6) return null; // 「まとめ」など短い見出しだけでは、別の場所に当たりやすい // 修正後の文章（消えた場合は直前の文章）の位置
    var full = idx.full, z = squeeze(full), near = sq(t.near), line = t.now.length ? sq(t.now[0]) : '', k = line || near;
    if (k.length < 2) return null;
    var at = -1, i = -1, bs = Infinity;
    while ((i = z.t.indexOf(k, i + 1)) >= 0) {
      var n = line && near ? z.t.lastIndexOf(near, i) : i, d = n < 0 ? 1e9 : i - n;
      if (inNav(idx, z.map[i])) d += 1e10; // 目次などは、本文に無いときだけ
      if (d < bs) { bs = d; at = i; }
    }
    // 短い語は別の場所の同じ語に当たりやすいので、直前の文章の近くにあるときだけ採用
    if (line && k.length < 10 && bs > 300) return near ? findMoved(idx, { now: [], near: t.near }) : null;
    if (at < 0) return line && near ? findMoved(idx, { now: [], near: t.near }) : null;
    var s = z.map[at], e = z.map[at + k.length - 1] + 1;
    return { off: s, len: e - s, near: !line };
  }
  function diffText(a, b, cls) { // 共通の前後を除いた、変わった部分だけに色を付ける
    var i = 0, j = 0; b = b || '';
    while (i < a.length && i < b.length && a[i] === b[i]) i++;
    while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return [a.slice(0, i), el('span', { class: cls }, [a.slice(i, a.length - j)]), a.slice(a.length - j)];
  }
  function diffBox(c) {
    var t = c._trace; if (!t) return null;
    var row = function (name, lines, vs, cls) {
      return el('div', { class: 'ba ' + cls }, [el('b', {}, [name]), el('div', {}, lines.map(function (l, i) { return el('p', {}, vs && vs[i] && sim(l, vs[i]) > 0.25 ? diffText(l, vs[i], 'df') : [l]); }))]);
    };
    var pair = t.before.length === t.after.length, kids = [row('修正前', t.before, pair && t.after, 'b')];
    if (t.after.length) kids.push(row('修正後', t.after, pair && t.before, 'a'));
    else kids.push(row('修正後', [t.other ? '（この部分は大きく書き換え、または削除しました。「対応内容」をご覧ください）' : '（この文章は削除しました）'], null, 'a'));
    // 対応のあとにさらに変わっている場合だけ、いまの本文を添える
    var cur = sq(c._cur), was = sq(t.after.join(''));
    if (cur && was && was.indexOf(cur) < 0 && cur.indexOf(was) < 0 && sim(cur, was) > 0.3) kids.push(row('現在', [c._cur], null, 'a'));
    else if (!cur && was && t.now.join() !== t.after.join()) kids.push(row('現在', ['（その後、この部分は変更または削除しました）'], null, 'a'));
    return el('div', { class: 'dfb' }, kids);
  }

  /* ---------- ハイライト ---------- */
  function clearMarks() {
    var ms = document.querySelectorAll('mark.cm-hl'), parents = [];
    Array.prototype.forEach.call(ms, function (m) {
      var p = m.parentNode; if (!p) return;
      while (m.firstChild) p.insertBefore(m.firstChild, m);
      p.removeChild(m); parents.push(p);
    });
    parents.forEach(function (p) { try { p.normalize(); } catch (e) {} });
  }
  // 個別の移動先：大きな書き換えなどで自動判定できないコメントだけ、移動先の見出し（h）とその中の文章（t）を指定する
  var TARGETS = {
    // column-02.html
    mxwv172quem5s5: { h: '食事の鉄分を補える飲み物', t: 'どの種類も、鉄の含有量や糖類の量は商品によって異なります。' },
    // column-03.html
    mxwv9ifp4vwfyz: { h: '野菜・果物・豆乳などの飲み物', t: '野菜や果物を搾ってこしたジュースは' },
    mxwwg5wiwl38zq: { h: '飲むタイミングを決めておく', t: 'その摂取量を守りましょう' },
    mxwwjohbwviot4: { h: 'Q. 食物繊維に摂取量の上限はありますか？', t: '' },
    mxwwln1w1ue39g: { h: '野菜・果物・豆乳などの飲み物', t: '飲み物だけで目標量を満たすのではなく' },
    // column-04.html
    mxr91fljs18who: { h: '亜鉛は1日にどれくらい必要？不足しやすい人の特徴と食事での摂り方', t: '亜鉛は、味覚を正常に保つのに必要な栄養素。' },
    mxr926nhs3bwu1: { h: '亜鉛の働き', t: '' },
    mxr92v1nsam0ee: { h: '亜鉛の働き', t: '' },
    mxr94ttmj81b6m: { h: '亜鉛の働き', t: '' },
    mxr9al8q3xjuhr: { h: 'サプリメントと飲料、それぞれの特徴', t: 'サプリメントは持ち運びやすく、量を調整しやすいのが特徴です。' },
    mxwz5dx1ekvxfr: { h: '亜鉛を多く含む食品', t: '可食部100gあたりに含まれる亜鉛の量は' },
    mxwz6gqi3wamew: { h: '穀類や豆類もバランスよくとる', t: '' },
    mxwz7vc8dvpkn7: { h: '加工食品やアルコールが多い', t: '食品添加物の中には' },
    mxwzahy4hra0n2: { h: '妊娠中・授乳中、運動量が多い人', t: '食事の量や内容が変わることもあります' },
    mxwzddi0wiy597: { h: '体に利用されやすい食品を選ぶ', t: '' },
    mxwzdlq626wwrk: { h: '亜鉛を多く含む食品と食事での摂り方', t: '亜鉛を多く含む食品を知り' },
    mxwzgg2p59t1r8: { h: '穀類や豆類もバランスよくとる', t: '' },
    mxwzhoh9aftzhk: { h: '補うときは合計量を確認する', t: '1日の合計量が耐容上限量以下になっているか' },
    mxwzlactilqzrn: { h: 'サプリメントと飲料、それぞれの特徴', t: 'サプリメントも飲料も、商品ごとに亜鉛の含有量が異なるため' },
    mxwzxmegtphh75: { h: '食事で足りない分を補う方法', t: 'サプリメントや亜鉛を含む飲料など、栄養素を含む食品で補う方法' },
    // column-06.html
    mxx07lkgho1l8r: { h: 'カフェインを含むものがある', t: 'カフェインを含むほかの飲み物' },
    mxx0czfedyvkd4: { h: '毎日飲むときの飲み方', t: 'ほかの飲み物・食品・サプリメントとの重なり' },
    mxx0if7589pycd: { h: 'ほかのサプリメントとの重複', t: '飲みたい栄養ドリンクと同じ栄養素' },
    mxx0izk7of0x34: { h: 'ほかのサプリメントとの重複', t: '自分が妊娠中・授乳中の場合は、その時期に飲める商品か' },
    mxztol0vsuz171: { h: '栄養ドリンクを毎日飲むときに気をつけたいこと', t: '毎日飲むと、これらの成分を続けてとることになります。' },
    mxztutkgydpo2s: { h: '原材料名と栄養成分表示を見る', t: '原材料名やパッケージの表示を参考にしましょう' },
    // column-09.html
    mxx0mvjrqrw6kf: { h: 'つわりの時期に飲み物を選ぶときの考え方', t: 'つわりの感じ方には個人差が大きく' },
    mxx0u4g1b9ufyl: { h: '空腹を避けてタイミングをずらす', t: 'つわりでは' },
    mxx0yu77ov1nl9: { h: '妊娠中の鉄・葉酸の推奨量', t: '' },
    // column-10.html
    mxr9o1kujhf7gh: { h: '妊娠を計画している女性は、食品以外から400μg', t: '' },
    mxr9ocbrezotc4: { h: '妊活中の葉酸の摂取量の目安', t: '葉酸はビタミンB群の一種で' },
    mxr9ot8lf74bq4: { h: '妊娠を考え始めたら摂取量の目安を知っておく', t: '' },
    mxx17fkmw0kstl: { h: '妊娠を考え始めたら摂取量の目安を知っておく', t: '' },
    mxx18cib86cviq: { h: '妊活中の葉酸の摂取量の目安', t: '葉酸の摂取量の目安には' },
    mxx1dwwwiu8wum: { h: '調理と保存のポイント', t: '' },
    mxx1ezcpb6zhaz: { h: '食品以外から葉酸をとる方法', t: '' },
    mxx1fo8pagxuhz: { h: '食品以外から葉酸をとる方法', t: '400μg' },
    mxx1hb2rlgjryq: { h: '食品以外から葉酸をとる方法', t: 'サプリメントや、葉酸を加えた飲料・食品などからとる方法' },
    mxx1m8z6sqhavj: { h: 'Q. 葉酸のとりすぎが心配です。気をつけることはありますか？', t: '' },
    // column-11.html
    mxylqvvzfxz53o: { h: '海外機関が示している1日の目安', t: '1日300mgを超えて摂取している妊婦は' },
    // column-iron-checklist.html
    mxqxwbrjivzw19: { h: '鉄分不足につながる生活習慣をチェック', t: '鉄が不足しやすいかどうかは、毎日の食事や生活習慣と深く関わっています。' },
    mxqykc67l9vmg6: { h: '肉・魚と、大豆製品・野菜の両方から鉄を摂る', t: '主に含まれる鉄' },
    mxqypyt8ei3z8z: { h: '肉・魚と、大豆製品・野菜の両方から鉄を摂る', t: '出典' },
    mxqyv9jjbmq7fo: { h: '食事中のお茶やコーヒーは控えめにする', t: '非ヘム鉄' },
    mxqz2yti9awbvn: { h: '食事で足りない分は、続けやすい方法で補う', t: 'ほかの栄養素も一緒に摂れるものもある' },
    mxqza04l8xhdqk: { h: '鉄や亜鉛を含む食品を複数使うときは、合計量を意識する', t: '' },
    mxqzecc16ztxmj: { h: 'まとめ', t: '肉・魚と大豆製品・野菜の両方から鉄を摂り' },
    mxr8klk4e479f2: { h: '生活習慣のチェックリスト', t: '' },
    mxr8potytfv77a: { h: '食事で足りない分は、続けやすい方法で補う', t: '持ち運びやすく、量を調整しやすい。少ない量で鉄を摂れる' },
    mxqy6twbetvgs0: { h: 'チェック結果の見方', t: 'あてはまった項目' },
    mxr8mfpju8efst: { h: 'チェック結果の見方', t: 'あてはまった項目' }
  };
  function inNav(idx, off) { // 目次・サイドバー・ヘッダーなど、本文ではない場所
    var p = idx.nodes[locate(idx, off)[0]].parentNode;
    return !!p.closest('aside,header,footer,nav,title,a[href^="#sec"],a[href="#faq"],a[href="#summary"]');
  }
  function pinned(idx, c) {
    var g = TARGETS[c.id]; if (!g) return null;
    var hs = Array.prototype.filter.call(document.querySelectorAll('h1,h2,h3'), function (h) { return sq(h.textContent) === sq(g.h); });
    if (!hs.length) return null;
    for (var i = 0; i < idx.nodes.length; i++) {
      var n = idx.nodes[i];
      if (!hs[0].contains(n) && !(hs[0].compareDocumentPosition(n) & 4)) continue;
      if (!g.t) { if (n.nodeValue.trim()) return { off: idx.pos[i], len: n.nodeValue.length }; continue; }
      var at = idx.full.indexOf(g.t, idx.pos[i]);
      return at < 0 ? null : { off: at, len: g.t.length };
    }
    return null;
  }
  function findOffset(idx, c) {
    var full = idx.full, q = c.quote, hits = [], i = -1;
    while ((i = full.indexOf(q, i + 1)) !== -1) hits.push(i);
    if (!hits.length) return -1;
    var P = sq(c.prefix), S = sq(c.suffix), best = -1, bs = -1;
    hits.forEach(function (h) { // 前後の文章が何文字続けて一致するかで選ぶ（空白・改行の違いは無視）
      var pre = sq(full.slice(Math.max(0, h - 120), h)), suf = sq(full.slice(h + q.length, h + q.length + 120)), a = 0, b = 0;
      while (a < P.length && a < pre.length && P[P.length - 1 - a] === pre[pre.length - 1 - a]) a++;
      while (b < S.length && b < suf.length && S[b] === suf[b]) b++;
      var v = a + b - (inNav(idx, h) && a + b < 12 ? 3 : 0);
      if (v > bs) { bs = v; best = h; }
    });
    // 短い語はどこにでもあるので、前後の文章も合うときだけ「見つかった」とする
    var need = sq(q).length < 4 ? 4 : sq(q).length < 10 ? 3 : 0;
    return bs >= Math.min(need, P.length + S.length) ? best : -1;
  }
  function applyMarks() {
    clearMarks();
    var list = state.comments.filter(function (c) { return c.page === PAGE; });
    list.forEach(function (c) {
      var idx = buildIndex(), pin = pinned(idx, c), off = pin ? -1 : findOffset(idx, c), len = c.quote.length;
      c._found = off >= 0; c._moved = null; c._cur = ''; c._trace = trace(c);
      if (c._found && c._trace && !c.resolved) c._trace = null;
      if (off < 0) {
        c._moved = pin || (c._trace && c._trace.now.length ? findMoved(idx, c._trace) : null);
        // 見つからなければ、引用のすぐ前・すぐ後にあった文章の位置を「付近」とする
        [(c.prefix || '').split('\n').map(sq).filter(function (x) { return x.length >= 6; }).pop(), (c.suffix || '').split('\n').map(sq).filter(function (x) { return x.length >= 6; })[0]].forEach(function (k) {
          if (!c._moved && k) c._moved = findMoved(idx, { now: [], near: k });
        });
        if (!c._moved && c._trace) c._moved = findMoved(idx, c._trace);
        if (!c._moved) return;
        off = c._moved.off; len = c._moved.len;
      }
      var s = locate(idx, off), e = locate(idx, off + len - 1);
      var blk = idx.nodes[s[0]].parentNode.closest('p,li,td,th,dd,dt,h1,h2,h3,h4,h5,h6,summary');
      c._cur = !(c._moved && c._moved.near) && blk ? blk.textContent.replace(/\s+/g, ' ').trim() : '';
      var segs = [];
      for (var i = s[0]; i <= e[0]; i++) {
        var a = i === s[0] ? s[1] : 0, b = i === e[0] ? e[1] + 1 : idx.nodes[i].nodeValue.length;
        if (b > a) segs.push([idx.nodes[i], a, b]);
      }
      for (var k = segs.length - 1; k >= 0; k--) {
        var n = segs[k][0], a2 = segs[k][1], b2 = segs[k][2];
        if (b2 < n.nodeValue.length) n.splitText(b2);
        var mid = a2 > 0 ? n.splitText(a2) : n;
        var m = document.createElement('mark');
        m.className = 'cm-hl' + (c.resolved ? ' cm-done' : '') + (c._moved && c._moved.near ? ' cm-near' : ''); m.setAttribute('data-cid', c.id);
        mid.parentNode.insertBefore(m, mid); m.appendChild(mid);
      }
    });
  }
  var css = document.createElement('style');
  css.textContent = 'mark.cm-hl{background:#fde68a;color:inherit;cursor:pointer;border-bottom:2px solid #f59e0b;padding:0}mark.cm-hl.cm-done{background:transparent;border-bottom:2px dotted #34d399}mark.cm-hl.cm-near{background:transparent;border-bottom:0}mark.cm-hl.cm-flash{background:#93c5fd}';
  document.head.appendChild(css);

  document.addEventListener('click', function (e) {
    var m = e.target.closest && e.target.closest('mark.cm-hl');
    if (!m) return;
    var cc = state.comments.filter(function (x) { return x.id === m.getAttribute('data-cid'); })[0];
    state.open = true; state.scope = 'page'; state.filter = cc && cc.resolved ? 'done' : 'open';
    render(); focusComment(m.getAttribute('data-cid'), false);
  });

  /* ---------- 選択 → コメントボタン ---------- */
  var selTimer;
  document.addEventListener('selectionchange', function () {
    clearTimeout(selTimer);
    selTimer = setTimeout(function () {
      var s = readSelection();
      if (!s) { addBtn.style.display = 'none'; return; }
      state.pending = s;
      addBtn.style.display = 'block';
      if (!isTouch && innerWidth > 600) {
        addBtn.style.left = Math.max(8, Math.min(innerWidth - 210, s.rect.left + s.rect.width / 2 - 100)) + 'px';
        var top = s.rect.bottom + 8; if (top > innerHeight - 50) top = Math.max(8, s.rect.top - 46);
        addBtn.style.top = top + 'px';
      }
    }, 150);
  });
  addBtn.addEventListener('pointerdown', function (e) { e.preventDefault(); });
  addBtn.addEventListener('click', function () {
    if (!state.pending) return;
    state.sel = state.pending; state.open = true; state.error = '';
    addBtn.style.display = 'none';
    try { getSelection().removeAllRanges(); } catch (e) {}
    render();
    var ta = panel.querySelector('textarea'); if (ta) ta.focus();
  });

  /* ---------- パネル ---------- */
  function togglePanel() {
    state.open = !state.open;
    if (state.open && !state.opened) { // 最初に開いたとき、未対応がなければ対応済みを表示
      state.opened = true;
      var pl = state.comments.filter(function (c) { return c.page === PAGE; });
      if (pl.length && pl.every(function (c) { return c.resolved; })) state.filter = 'done';
    }
    render(); if (state.open && Date.now() - (state.lastLoad || 0) > 20000) load(); }
  function focusComment(id, scrollPanelOnly) {
    var c = state.comments.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    if (c.page !== PAGE) { location.href = c.page + '#cm=' + id; return; }
    var m = document.querySelector('mark.cm-hl[data-cid="' + id + '"]');
    if (m && !scrollPanelOnly) {
      if (innerWidth <= 600 && state.open) { state.open = false; render(); } // スマホでは本文が隠れないよう一覧を閉じる
      var d = m.closest('details'); if (d) d.open = true;
      m.scrollIntoView({ block: 'center', behavior: 'smooth' });
      var all = document.querySelectorAll('mark.cm-hl[data-cid="' + id + '"]');
      Array.prototype.forEach.call(all, function (x) { x.classList.add('cm-flash'); });
      setTimeout(function () { Array.prototype.forEach.call(all, function (x) { x.classList.remove('cm-flash'); }); }, 1800);
    }
    var card = panel.querySelector('[data-id="' + id + '"]');
    if (card) { card.scrollIntoView({ block: 'nearest' }); card.classList.add('flash'); setTimeout(function () { card.classList.remove('flash'); }, 1800); }
  }

  function composer() {
    var q = state.sel.quote;
    var name = el('input', { type: 'text', placeholder: 'お名前', value: getName(false), maxlength: 40 });
    var ta = el('textarea', { placeholder: 'コメントを入力（修正してほしい点・確認したい点など）', maxlength: 2000 });
    var err = el('div', { class: 'err' }, [state.error]);
    var wrap = el('div', { class: 'comp' }, [
      el('div', { class: 'q' }, [q.length > 120 ? q.slice(0, 120) + '…' : q]),
      el('label', {}, ['お名前']), name,
      el('label', {}, ['コメント']), ta, err,
      el('div', { class: 'row' }, [
        el('button', { class: 'btn', onclick: function () {
          var n = name.value.trim(), t = ta.value.trim();
          if (!n || !t) { err.textContent = 'お名前とコメントを入力してください'; return; }
          try { localStorage.setItem('cm-name', n); } catch (e) {}
          this.disabled = true;
          api({ action: 'create', page: PAGE, quote: q, prefix: state.sel.prefix, suffix: state.sel.suffix, text: t, author: n })
            .then(function (j) { state.sel = null; state.comments.push(j.comment); state.filter = 'open'; state.scope = 'page'; applyMarks(); render(); focusComment(j.comment.id, true); })
            .catch(function (e) { state.error = '送信できませんでした：' + e.message; render(); });
        } }, ['送信']),
        el('button', { class: 'btn g', onclick: function () { state.sel = null; state.error = ''; render(); } }, ['キャンセル'])
      ])
    ]);
    return wrap;
  }

  function card(c) {
    var kids = [];
    if (state.scope === 'all' && c.page !== PAGE) kids.push(el('a', { class: 'pg', onclick: function () { focusComment(c.id); } }, ['📄 ' + c.page + ' を開く']));
    kids.push(el('div', { class: 'q', title: '本文の該当箇所へ移動', onclick: function () { focusComment(c.id); } }, [c.quote.length > 160 ? c.quote.slice(0, 160) + '…' : c.quote]));
    var here = c.page === PAGE, canGo = here && (c._found || c._moved);
    if (canGo) kids.push(el('button', { class: 'go', onclick: function () { focusComment(c.id); } }, [c._found ? '📍 該当箇所を表示' : c._moved.near ? '📍 該当箇所の付近を表示' : '📍 修正後の箇所を表示']));
    kids.push(el('div', { class: 't' }, [c.text]));
    kids.push(el('div', { class: 'm' }, [c.rev && revLabel(c.rev) ? el('span', { class: 'rv' }, [revLabel(c.rev)]) : null, c.resolved && c.resolvedRev && revLabel(c.resolvedRev) ? el('span', { class: 'rv ok' }, [revLabel(c.resolvedRev) + 'で対応']) : null, c.author + '　' + fmt(c.createdAt)]));
    if (c.resolved) kids.push(el('div', { class: 'nt' }, [c.resolveNote ? '対応内容：' + c.resolveNote : '対応内容：（未記入）']));
    if (here) { var db = diffBox(c); if (db) kids.push(db); }
    if (here && !canGo) kids.push(el('div', { class: 'm' }, ['※ 該当の文章は現在のページにありません。変更内容は「修正履歴」で確認できます。']));
    (c.replies || []).forEach(function (r) {
      kids.push(el('div', { class: 'rep' }, [el('p', {}, [r.text]), el('div', { class: 'm' }, [
        r.author + '　' + fmt(r.createdAt) + (r.editedAt ? '（' + fmt(r.editedAt) + ' ' + (r.editedBy || '') + 'が編集）' : '') + '　',
        el('button', { class: 'lnk', onclick: function () {
          var n = getName(true); if (!n) return;
          var t = prompt('返信を編集', r.text); if (t === null) return; t = t.trim();
          if (!t) { alert('返信が空です'); return; }
          if (t === r.text) return;
          api({ action: 'editReply', page: c.page, id: c.id, replyId: r.id, text: t, author: n }).then(function (j) { replace(j.comment); }).catch(function (e) { alert('更新できませんでした：' + e.message); });
        } }, ['編集'])
      ])]));
    });
    var chk = el('input', { type: 'checkbox' });
    chk.checked = !!c.resolved;
    chk.addEventListener('change', function () {
      var n = getName(true); if (!n) { chk.checked = !chk.checked; return; }
      var want = chk.checked, note = '';
      if (want) {
        var v = prompt('対応内容を入力してください（任意）\n例：「◯◯」を「△△」に修正しました');
        if (v === null) { chk.checked = false; return; }
        note = v.trim();
      }
      api({ action: 'resolve', page: c.page, id: c.id, resolved: want, author: n, note: note })
        .then(function (j) { replace(j.comment); }).catch(function (e) { alert('更新できませんでした：' + e.message); load(); });
    });
    var row = el('div', { class: 'row' }, [
      el('label', { class: 'chk' }, [chk, c.resolved ? '対応済み（' + (c.resolvedBy || '') + '　' + fmt(c.resolvedAt) + '）' : '対応済みにする']),
      el('button', { class: 'lnk', onclick: function () {
        var n = getName(true); if (!n) return;
        var t = (prompt('返信を入力') || '').trim(); if (!t) return;
        api({ action: 'reply', page: c.page, id: c.id, text: t, author: n }).then(function (j) { replace(j.comment); }).catch(function (e) { alert('送信できませんでした：' + e.message); });
      } }, ['返信']),
      c.resolved ? el('button', { class: 'lnk', onclick: function () {
        var n = getName(true); if (!n) return;
        var v = prompt('対応内容を入力・修正してください', c.resolveNote || ''); if (v === null) return;
        api({ action: 'note', page: c.page, id: c.id, note: v.trim(), author: n }).then(function (j) { replace(j.comment); }).catch(function (e) { alert('更新できませんでした：' + e.message); });
      } }, ['対応内容を編集']) : null,
      el('button', { class: 'lnk del', onclick: function () {
        if (!confirm('このコメントを削除しますか？（元に戻せません）')) return;
        api({ action: 'delete', page: c.page, id: c.id }).then(function () {
          state.comments = state.comments.filter(function (x) { return x.id !== c.id; }); applyMarks(); render();
        }).catch(function (e) { alert('削除できませんでした：' + e.message); });
      } }, ['削除'])
    ]);
    kids.push(row);
    return el('div', { class: 'c' + (c.resolved ? ' done' : ''), 'data-id': c.id }, kids);
  }
  function revLabel(id) { return state.revs[id] || ''; }
  function replace(c) {
    state.comments = state.comments.map(function (x) { return x.id === c.id ? Object.assign(x, c) : x; });
    applyMarks(); render();
  }

  function render() {
    var pageList = state.comments.filter(function (c) { return c.page === PAGE; });
    var openCnt = pageList.filter(function (c) { return !c.resolved; }).length;
    var allOpen = state.comments.filter(function (c) { return !c.resolved; }).length;
    fab.textContent = state.loadError ? '⚠ コメントを読み込めません' : '💬 コメント一覧';
    if (!state.loadError && openCnt) fab.appendChild(el('b', {}, ['未対応 ' + openCnt]));
    if (!state.loadError && pageList.length > openCnt) fab.appendChild(el('b', { class: 'ok' }, ['対応済み ' + (pageList.length - openCnt)]));
    fab.style.display = state.open && window.innerWidth <= 600 ? 'none' : 'block';
    panel.className = 'panel' + (state.open ? ' on' : '');
    if (!state.open) { panel.innerHTML = ''; return; }
    var scrollTop = (panel.querySelector('.list') || {}).scrollTop || 0;
    panel.innerHTML = '';
    panel.appendChild(el('div', { class: 'hd' }, [el('h2', {}, ['コメント']), el('a', { class: 'lnk', href: 'history.html', target: '_blank' }, ['📜 修正履歴']), el('button', { class: 'x', onclick: togglePanel }, ['×'])]));
    if (state.loadError) panel.appendChild(el('div', { class: 'err', style: 'padding:10px 14px;background:#fef2f2' }, ['コメントの保存先に一時的に接続できないため、表示・送信ができません。コメントは削除されていません。復旧までお待ちください。']));
    if (state.sel) panel.appendChild(composer());
    var src = state.scope === 'page' ? pageList : state.comments;
    var tabs = el('div', { class: 'tabs' });
    [['open', '未対応'], ['done', '対応済み'], ['all', 'すべて']].forEach(function (t) {
      tabs.appendChild(el('button', { class: state.filter === t[0] ? 'on' : '', onclick: function () { state.filter = t[0]; render(); } }, [t[1]]));
    });
    tabs.appendChild(el('span', { class: 'sp' }));
    tabs.appendChild(el('button', { class: state.scope === 'page' ? 'on' : '', onclick: function () { state.scope = 'page'; render(); } }, ['このページ']));
    tabs.appendChild(el('button', { class: state.scope === 'all' ? 'on' : '', onclick: function () { state.scope = 'all'; render(); load(); } }, ['全ページ' + (allOpen ? '(' + allOpen + ')' : '')]));
    panel.appendChild(tabs);
    var shown = src.filter(function (c) { return state.filter === 'all' || (state.filter === 'open' ? !c.resolved : c.resolved); });
    var list = el('div', { class: 'list' });
    if (!shown.length) list.appendChild(el('div', { class: 'empty' }, [state.filter === 'open' ? '未対応のコメントはありません。\n文章を選択するとコメントできます。' : 'コメントはありません']));
    shown.forEach(function (c) { list.appendChild(card(c)); });
    panel.appendChild(list);
    list.scrollTop = scrollTop;
  }

  /* ---------- 読み込み ---------- */
  var busy = false;
  function load() {
    if (busy) return Promise.resolve();
    busy = true;
    var h = state.revLoaded ? Promise.resolve() : fetch('/api/history').then(function (r) { return r.json(); }).then(function (j) {
      state.revLoaded = true;
      (j.revisions || []).forEach(function (r) {
        state.revs[r.id] = r.label;
        (r.changes || []).forEach(function (p) { if (p.page === PAGE && (p.hunks || []).length) state.hist.push({ id: r.id, at: r.createdAt, hunks: p.hunks }); });
      });
      state.hist.sort(function (a, b) { return a.at - b.at; });
    }).catch(function () {});
    state.lastLoad = Date.now();
    return h.then(function () { return fetch((state.scope === 'all' ? API + '?all=1' : API + '?page=' + encodeURIComponent(PAGE)) + (Date.now() < (state.freshUntil || 0) ? '&t=' + Date.now() : '')); }).then(function (r) {
      if (!r.ok) throw new Error('load');
      return r.json();
    }).then(function (j) {
      state.loadError = false;
      state.comments = j.comments || [];
      applyMarks();
      if (!(state.sel || (document.activeElement && root.activeElement))) render();
    }).catch(function () { state.loadError = true; render(); }).then(function () { busy = false; });
  }
  function boot() {
    document.body.appendChild(host);
    render();
    load().then(function () {
      var m = /cm=([a-z0-9]+)/.exec(location.hash);
      if (m) { state.open = true; render(); setTimeout(function () { focusComment(m[1]); }, 300); }
    });
    // 読み込みは控えめに：パネルを開いている間だけ60秒ごと。閉じている間は、画面に戻ったときに（60秒以上空いていれば）1回だけ
    // 操作のない画面は読み直さない（開きっぱなしで回数を消費しないよう、最後の操作から10分で停止）
    state.lastActive = Date.now();
    ['pointerdown', 'keydown', 'scroll', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { state.lastActive = Date.now(); }, { passive: true }); });
    setInterval(function () { if (!document.hidden && state.open && Date.now() - state.lastActive < 600000) load(); }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - (state.lastLoad || 0) > 60000) load(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
