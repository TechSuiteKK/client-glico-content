import { put, get } from '@vercel/blob';
const token = process.env.COMMENTS_BLOB_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;

// 保存形式：1ページ＝1ファイル（pages/<page>.json）。読み出しは1回、書き込みは ETag で競合を防ぐ。
const PAGE_RE = /^[a-z0-9][a-z0-9_-]{0,60}\.html$/;
const ID_RE = /^[a-z0-9]{10,24}$/;
const clip = (v, n) => String(v ?? '').slice(0, n);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
// コメント対象ページ（ページを増やしたらここに追加）
const PAGES = (process.env.COMMENT_PAGES || '__PAGES__').split(',').map((x) => x.trim()).filter(Boolean); // install.py が対象HTMLを書き込む。環境変数 COMMENT_PAGES で上書き可
const fpath = (page) => `pages/${page}.json`;
const storageErr = () => Object.assign(new Error('storage unavailable'), { code: 'STORAGE' });

async function loadPage(page) {
  let r;
  try { r = await get(fpath(page), { token, access: 'private', useCache: false }); }
  catch (e) { if (/not.?found|404/i.test(String(e.message))) return { comments: [], etag: null }; throw storageErr(); }
  if (!r) return { comments: [], etag: null };
  if (r.statusCode !== 200) throw storageErr();
  const d = JSON.parse(await new Response(r.stream).text());
  return { comments: d.comments || [], etag: String(r.blob.etag || '').replace(/^W\//, '') || null };
}

async function savePage(page, mutate) {
  for (let i = 0; i < 6; i++) {
    const { comments, etag } = await loadPage(page);
    const result = mutate(comments);
    if (result && result.error) return result;
    try {
      await put(fpath(page), JSON.stringify({ comments }), {
        token, access: 'private', addRandomSuffix: false, contentType: 'application/json',
        ...(etag ? { allowOverwrite: true, ifMatch: etag } : { allowOverwrite: false }),
      });
      return result;
    } catch (e) {
      if (/precondition|already exists|412|409|etag/i.test(String(e.message))) { await new Promise((ok) => setTimeout(ok, 150 + Math.random() * 300)); continue; }
      throw storageErr();
    }
  }
  throw storageErr();
}

async function currentRev() {
  try {
    const g = await get('meta/current-rev.json', { token, access: 'private' });
    if (!g || g.statusCode !== 200) return null;
    return JSON.parse(await new Response(g.stream).text());
  } catch { return null; }
}

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const page = req.query.page ? String(req.query.page) : '';
      if (page && !PAGE_RE.test(page)) return res.status(400).json({ error: 'bad page' });
      let pages = [page];
      if (!page) {
        pages = PAGES; // list()（Advanced Operation）を使わない
      }
      const all = (await Promise.all(pages.map((p) => loadPage(p).then((d) => d.comments)))).flat();
      all.sort((a, b) => a.createdAt - b.createdAt);
      res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
      return res.status(200).json({ comments: all });
    }
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'POST') return res.status(405).json({ error: 'method' });

    const b = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const page = String(b.page || '');
    if (!PAGE_RE.test(page)) return res.status(400).json({ error: 'bad page' });
    const author = clip(b.author, 40).trim();
    const now = Date.now();

    if (b.action === 'create') {
      const text = clip(b.text, 2000).trim();
      const quote = clip(b.quote, 600);
      if (!author || !text || !quote) return res.status(400).json({ error: '名前・コメント・引用文は必須です' });
      const rev = (await currentRev())?.id || null;
      const c = {
        id: newId(), page, quote, prefix: clip(b.prefix, 40), suffix: clip(b.suffix, 40),
        text, author, createdAt: now, resolved: false, resolvedBy: null, resolvedAt: null,
        replies: [], rev, resolveNote: '', resolvedRev: null,
      };
      await savePage(page, (list) => { list.push(c); });
      return res.status(200).json({ comment: c });
    }

    const id = String(b.id || '');
    if (!ID_RE.test(id)) return res.status(400).json({ error: 'bad id' });
    const rev = b.action === 'resolve' && b.resolved ? (await currentRev())?.id || null : null;
    const out = await savePage(page, (list) => {
      const i = list.findIndex((x) => x.id === id);
      if (i < 0) return { error: 'not found', status: 404 };
      const c = list[i];
      if (b.action === 'resolve') {
        if (!author) return { error: '名前が必要です', status: 400 };
        c.resolved = !!b.resolved; c.resolvedBy = c.resolved ? author : null; c.resolvedAt = c.resolved ? now : null;
        c.resolveNote = c.resolved ? clip(b.note, 1000).trim() : ''; c.resolvedRev = c.resolved ? rev : null;
      } else if (b.action === 'note') {
        if (!author) return { error: '名前が必要です', status: 400 };
        c.resolveNote = clip(b.note, 1000).trim();
      } else if (b.action === 'reply') {
        const text = clip(b.text, 2000).trim();
        if (!author || !text) return { error: '名前・返信は必須です', status: 400 };
        c.replies = [...(c.replies || []), { id: newId(), author, text, createdAt: now }].slice(-100);
      } else if (b.action === 'delete') {
        list.splice(i, 1); return { deleted: true };
      } else return { error: 'bad action', status: 400 };
      return { comment: c };
    });
    if (out && out.error) return res.status(out.status || 400).json({ error: out.error });
    return res.status(200).json(out.deleted ? { ok: true } : { comment: out.comment });
  } catch (e) {
    console.error(e);
    if (e.code === 'STORAGE') return res.status(503).json({ error: 'コメントの保存先に一時的に接続できません' });
    return res.status(500).json({ error: 'server error' });
  }
}
