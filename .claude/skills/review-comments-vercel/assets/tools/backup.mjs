// コメント・修正履歴を丸ごとJSONに書き出す（ローカル実行）。
// 使い方: node tools/backup.mjs backup.json   ※ .env.local の BLOB_READ_WRITE_TOKEN を使う
// 注意: list() を1回使う（Advanced Operation 1回）。日次程度にとどめる。
import { list, get } from '@vercel/blob';
import fs from 'node:fs';
const token = /BLOB_READ_WRITE_TOKEN="?([^"\n]+)/.exec(fs.readFileSync('.env.local', 'utf8'))[1];
const out = {};
for (const b of (await list({ token, limit: 1000 })).blobs) {
  if (b.pathname.startsWith('snapshots/')) continue;
  const g = await get(b.pathname, { token, access: 'private', useCache: false });
  out[b.pathname] = JSON.parse(await new Response(g.stream).text());
}
fs.writeFileSync(process.argv[2] || `comments-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(out, null, 1));
console.log('saved', Object.keys(out).length, 'files');
