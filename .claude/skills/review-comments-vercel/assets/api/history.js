import { get } from '@vercel/blob';
const token = process.env.COMMENTS_BLOB_TOKEN || process.env.BLOB_READ_WRITE_TOKEN;

// 修正履歴は revisions/index.json の1ファイルだけを読む（list() は使わない）
export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' });
  try {
    const g = await get('revisions/index.json', { token, access: 'private' });
    const d = g && g.statusCode === 200 ? JSON.parse(await new Response(g.stream).text()) : { revisions: [] };
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).json({ revisions: d.revisions || [] });
  } catch (e) {
    console.error(e);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(503).json({ error: 'storage unavailable' });
  }
}
