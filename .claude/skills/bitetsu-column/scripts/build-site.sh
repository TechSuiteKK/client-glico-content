#!/usr/bin/env bash
# 記事一式（一覧＋記事01〜NN）を確認用サイトのフォルダに組み立て、コメント機能を組み込む。
#
# 使い方（リポジトリ直下で実行）:
#   bash .claude/skills/bitetsu-column/scripts/build-site.sh [案件フォルダ] [出力フォルダ]
#   既定: projects/2026-12_毎日ビテツ → .handoff/column-draft-2026-12
#
# - articles/index.html → index.html、articles/NN_<キーワード>.html → NN.html、articles/img/ → img/
#   （コメント機能はファイル名が英小文字・数字・-_ のページだけが対象のため、番号だけの名前にする）
# - 出力フォルダの .vercel/・.env.local・node_modules・tools は残す（Blobの接続と版の記録に使う）
# - そのあと review-comments-vercel の install.py でコメント機能を組み込む（冪等）
# デプロイ・版の記録は .claude/skills/review-comments-vercel/SKILL.md の手順で行う。
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"
PROJ="${1:-projects/2026-12_毎日ビテツ}"
OUT="${2:-.handoff/column-draft-2026-12}"
cd "$ROOT"
A="$PROJ/articles"

mkdir -p "$OUT/img"
rm -f "$OUT"/*.html
cp "$A/index.html" "$OUT/index.html"
for f in "$A"/[0-9][0-9]_*.html; do
  cp "$f" "$OUT/$(basename "$f" | cut -c1-2).html"
done
rm -rf "$OUT/img" && cp -r "$A/img" "$OUT/img"

python3 -I "$ROOT/.claude/skills/review-comments-vercel/scripts/install.py" "$OUT"
echo "組み立て完了: $OUT"
