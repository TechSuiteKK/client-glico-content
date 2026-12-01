#!/usr/bin/env bash
# 記事HTMLを確認用プレビューとして Vercel に公開する（画像入りで見られるようにするため）。
#
# 使い方（リポジトリ直下で実行）:
#   bash .claude/skills/bitetsu-column/scripts/deploy-preview.sh <記事HTML> [Vercelのプロジェクト名]
#   例: bash .claude/skills/bitetsu-column/scripts/deploy-preview.sh "projects/2026-12_毎日ビテツ/articles/01_鉄分不足チェック.html"
#
# - 記事HTMLを index.html に、同じフォルダの img/ を一緒にアップロードする。
# - 検索エンジンに載らないよう noindex（meta と X-Robots-Tag）を付ける。リポジトリの記事ファイルは変更しない。
# - プロジェクト名の既定は column-draft-preview（URL: https://column-draft-preview.vercel.app/）。
#   同じ名前で公開すると上書きされる。記事を並べて見せたいときは column-draft-02 のように名前を変える（英小文字・数字・ハイフンのみ）。
# - トークンは環境変数 VERCEL_TOKEN、なければ .env の VERCEL_TOKEN を使う。チャットに貼らない。
set -euo pipefail

HTML="${1:?記事HTMLのパスを指定してください}"
NAME="${2:-column-draft-preview}"
ROOT="$(cd "$(dirname "$0")/../../../.." && pwd)"

if [ -z "${VERCEL_TOKEN:-}" ] && [ -f "$ROOT/.env" ]; then
  VERCEL_TOKEN="$(grep -E '^VERCEL_TOKEN=' "$ROOT/.env" | head -1 | cut -d= -f2- || true)"
fi
if [ -z "${VERCEL_TOKEN:-}" ]; then
  echo "VERCEL_TOKEN が設定されていません（環境変数か .env に設定）。" >&2
  exit 1
fi

WORK="$(mktemp -d)/$NAME"
mkdir -p "$WORK/img"
cp "$HTML" "$WORK/index.html"
if [ -d "$(dirname "$HTML")/img" ]; then
  cp "$(dirname "$HTML")"/img/* "$WORK/img/" 2>/dev/null || true
fi

# noindex を付ける（viewport の meta の直後に追加）
sed -i 's#<meta name="viewport" content="width=device-width, initial-scale=1">#&\n<meta name="robots" content="noindex, nofollow">#' "$WORK/index.html"
cat > "$WORK/vercel.json" <<'EOF'
{
  "headers": [
    { "source": "/(.*)", "headers": [ { "key": "X-Robots-Tag", "value": "noindex, nofollow" } ] }
  ]
}
EOF

cd "$WORK"
npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN" 2>&1 | grep -E 'Aliased|Error|error' || true
echo "公開URL: https://$NAME.vercel.app/"
