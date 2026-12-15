/* レビュー用コメント機能：文章を選択 → コメント → 対応済みチェック */
(function () {
  'use strict';
  if (window.__cmLoaded) return;
  window.__cmLoaded = true;

  var API = '/api/comments';
  var PAGE = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(PAGE)) PAGE = 'index.html';
  var isTouch = matchMedia('(pointer:coarse)').matches;

  var state = { revs: {}, comments: [], scope: 'page', filter: 'open', open: false, sel: null, error: '' };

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
  function findOffset(full, c) {
    var q = c.quote, hits = [], i = -1;
    while ((i = full.indexOf(q, i + 1)) !== -1) hits.push(i);
    if (!hits.length) return -1;
    if (hits.length === 1) return hits[0];
    var best = hits[0], bs = -1;
    hits.forEach(function (h) {
      var s = 0, pre = full.slice(Math.max(0, h - c.prefix.length), h), suf = full.slice(h + q.length, h + q.length + c.suffix.length);
      if (c.prefix && pre === c.prefix) s += 2; else if (c.prefix && pre.slice(-8) === c.prefix.slice(-8)) s += 1;
      if (c.suffix && suf === c.suffix) s += 2; else if (c.suffix && suf.slice(0, 8) === c.suffix.slice(0, 8)) s += 1;
      if (s > bs) { bs = s; best = h; }
    });
    return best;
  }
  function applyMarks() {
    clearMarks();
    var list = state.comments.filter(function (c) { return c.page === PAGE; });
    list.forEach(function (c) {
      var idx = buildIndex(), off = findOffset(idx.full, c);
      c._found = off >= 0;
      if (off < 0) return;
      var s = locate(idx, off), e = locate(idx, off + c.quote.length - 1);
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
        m.className = c.resolved ? 'cm-hl cm-done' : 'cm-hl'; m.setAttribute('data-cid', c.id);
        mid.parentNode.insertBefore(m, mid); m.appendChild(mid);
      }
    });
  }
  var css = document.createElement('style');
  css.textContent = 'mark.cm-hl{background:#fde68a;color:inherit;cursor:pointer;border-bottom:2px solid #f59e0b;padding:0}mark.cm-hl.cm-done{background:transparent;border-bottom:2px dotted #34d399}mark.cm-hl.cm-flash{background:#93c5fd}';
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
  function togglePanel() { state.open = !state.open; render(); if (state.open && Date.now() - (state.lastLoad || 0) > 20000) load(); }
  function focusComment(id, scrollPanelOnly) {
    var c = state.comments.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    if (c.page !== PAGE) { location.href = c.page + '#cm=' + id; return; }
    var m = document.querySelector('mark.cm-hl[data-cid="' + id + '"]');
    if (m && !scrollPanelOnly) {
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
    if (c.page === PAGE && !c.resolved && c._found === false) kids.push(el('div', { class: 'm' }, ['※ 引用箇所の文章が変更されたため、本文上のハイライトはありません']));
    kids.push(el('div', { class: 't' }, [c.text]));
    kids.push(el('div', { class: 'm' }, [c.rev && revLabel(c.rev) ? el('span', { class: 'rv' }, [revLabel(c.rev)]) : null, c.resolved && c.resolvedRev && revLabel(c.resolvedRev) ? el('span', { class: 'rv ok' }, [revLabel(c.resolvedRev) + 'で対応']) : null, c.author + '　' + fmt(c.createdAt)]));
    if (c.resolved) kids.push(el('div', { class: 'nt' }, [c.resolveNote ? '対応内容：' + c.resolveNote : '対応内容：（未記入）']));
    if (c.resolved && c.page === PAGE && c._found === false) kids.push(el('div', { class: 'm' }, ['※ 本文が修正されたため、該当箇所のハイライトはありません。変更内容は「修正履歴」で確認できます。']));
    (c.replies || []).forEach(function (r) {
      kids.push(el('div', { class: 'rep' }, [el('p', {}, [r.text]), el('div', { class: 'm' }, [r.author + '　' + fmt(r.createdAt)])]));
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
    fab.textContent = state.loadError ? '⚠ コメントを読み込めません' : '💬 コメント';
    if (openCnt) fab.appendChild(el('b', {}, [String(openCnt)]));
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
      (j.revisions || []).forEach(function (r) { state.revs[r.id] = r.label; });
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
