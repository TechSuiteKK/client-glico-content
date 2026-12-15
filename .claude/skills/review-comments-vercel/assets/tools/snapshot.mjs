// 版（第N原稿）を記録し、前の版との本文の差分を Vercel Blob に蓄積する。
// 使い方: node tools/snapshot.mjs . --label "第2原稿" [--force] [--dry-run]
// 事前に: vercel env pull .env.local（BLOB_READ_WRITE_TOKEN を取得。.env.local はデプロイされない）
import { put, list, get } from '@vercel/blob';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const dir = path.resolve(args.find((a) => !a.startsWith('--') && a !== args[args.indexOf('--label') + 1]) || '.');
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const FORCE = args.includes('--force'), DRY = args.includes('--dry-run');

if (process.env.COMMENTS_BLOB_TOKEN) process.env.BLOB_READ_WRITE_TOKEN = process.env.COMMENTS_BLOB_TOKEN;
if (!process.env.BLOB_READ_WRITE_TOKEN) {
  for (const f of ['.env.local', '.env']) {
    const p = path.join(dir, f);
    if (!fs.existsSync(p)) continue;
    for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
      const m = /^(?:COMMENTS_BLOB_TOKEN|BLOB_READ_WRITE_TOKEN)=(.*)$/.exec(l.trim());
      if (m) process.env.BLOB_READ_WRITE_TOKEN = m[1].replace(/^["']|["']$/g, '');
    }
  }
}
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error('BLOB_READ_WRITE_TOKEN がありません（vercel env pull .env.local）'); process.exit(1); }

const ent = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' };
function lines(html) {
  const title = (/<title>([\s\S]*?)<\/title>/.exec(html) || [])[1] || '';
  let b = html.replace(/<head[\s\S]*?<\/head>/i, '').replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, '');
  b = b.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|ul|ol|tr|td|th|h[1-6]|section|nav|summary|details|dt|dd|dl|table|main|header|footer|button|a)>/gi, '\n');
  b = b.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ent[m]);
  return { title: title.trim(), lines: b.split('\n').map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean) };
}
function diff(a, b) { // 行単位LCS → 変更ブロック
  const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0, j = 0, near = '', cur = null;
  const flush = () => { if (cur) { out.push(cur); cur = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { flush(); near = a[i]; i++; j++; }
    else {
      if (!cur) cur = { near: near.slice(0, 40), before: [], after: [] };
      if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) cur.after.push(b[j++]); else cur.before.push(a[i++]);
    }
  }
  flush(); return out;
}
async function readJson(p) { const g = await get(p, { access: 'private', useCache: false }); return g && g.statusCode === 200 ? JSON.parse(await new Response(g.stream).text()) : null; }
async function write(p, d) { await put(p, JSON.stringify(d), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json' }); }

const pages = fs.readdirSync(dir).filter((f) => /\.html$/.test(f) && f !== 'history.html').sort();
const snap = {}; for (const f of pages) snap[f] = lines(fs.readFileSync(path.join(dir, f), 'utf8'));

const revs = (await list({ prefix: 'revisions/', limit: 1000 })).blobs.map((x) => x.pathname).filter((p) => /\/\d{4}\.json$/.test(p)).sort();
const prevId = revs.length ? path.basename(revs[revs.length - 1], '.json') : null;
const prevSnap = prevId ? await readJson(`snapshots/${prevId}.json`) : null;
const n = revs.length + 1, id = String(n).padStart(4, '0');
const label = opt('--label') || `第${n}原稿`;

const changes = [];
if (prevSnap) {
  for (const f of new Set([...Object.keys(snap), ...Object.keys(prevSnap)])) {
    const a = prevSnap[f], b = snap[f];
    if (!a) changes.push({ page: f, title: b.title, added: true, hunks: [] });
    else if (!b) changes.push({ page: f, title: a.title, removed: true, hunks: [] });
    else { const h = diff(a.lines, b.lines); if (h.length) changes.push({ page: f, title: b.title, hunks: h }); }
  }
}
const cnt = changes.reduce((s, c) => s + c.hunks.length, 0);
console.log(`${label}（${id}）: ${prevSnap ? `前の版からの変更 ${changes.length}ページ・${cnt}か所` : 'ベースライン（最初の版）'}`);
changes.forEach((c) => console.log(' -', c.page, c.added ? '新規' : c.removed ? '削除' : c.hunks.length + 'か所'));
if (prevSnap && !changes.length && !FORCE) { console.log('変更がないため記録しません（--force で強制）'); process.exit(0); }
if (DRY) { console.log('--dry-run: 保存しません'); process.exit(0); }
await write(`snapshots/${id}.json`, snap);
await write(`revisions/${id}.json`, { id, label, createdAt: Date.now(), baseline: !prevSnap, changes });
const all = [];
for (const r of [...revs, `revisions/${id}.json`]) { const j = await readJson(r); if (j) all.push(j); }
await write('revisions/index.json', { revisions: all });
await write('meta/current-rev.json', { id, label });
console.log('保存しました');
