# review-comments-vercel

Vercelの静的HTMLテストサイトに、先方と共同レビューする機能を足すスキルです。

- 文章を選択 → コメント → 返信 → 対応済みチェック（対応内容を記入）
- 版（第1原稿・第2原稿…）ごとの修正履歴ページ（修正前→修正後を自動差分）
- 保存先は Vercel Blob（非公開）。無料枠を使い切らない読み書き設計込み

## 入れ方
- Claude Code：このフォルダごと `~/.claude/skills/` かプロジェクトの `.claude/skills/` に置く
- Claude（claude.ai）：設定 → スキル → このフォルダをzipにしてアップロード

## 使い方
Claudeに「このVercelのモックにコメント機能を付けて」と頼み、HTMLフォルダとVercelトークンを渡す。手順は SKILL.md。
長期・多人数のレビューは、VercelのProアカウントで運用してください（SKILL.md「利用上限」）。

## 必要なもの
Node.js（npx）、Python 3、Vercelのアカウントとトークン
