---
name: review-comments-vercel
description: 【トリガー語＝「コメント機能を付けて」「レビュー用コメント」「先方確認用のテストサイトにコメント」「モックにコメント機能」】Vercelに置いた静的HTMLのモック／テストサイトに、文章を選択してコメント → 返信 → 対応済みチェック（対応内容つき）ができる共同レビュー機能と、版ごとの修正履歴ページを追加する。保存先は Vercel Blob（非公開）。無料枠を使い切らない読み書き設計込み。
---

# 共同レビュー用コメント機能（Vercel）

静的HTMLのテストサイトに、先方と共同レビューする機能を足す。URLは変えない。

## できること
- 本文を選択 →「💬 選択した文章にコメント」→ 名前とコメントを送信。該当の文章が黄色くハイライトされる（複数要素にまたがる選択も可。同じ文章が複数あれば前後30文字で特定）
- 返信、削除、対応済みチェック（誰がいつ・どの版で・対応内容）。対応済みは緑の点線で残る
- パネルで「未対応／対応済み／すべて」「このページ／全ページ」を切り替え。スマホは下からのシート
- 修正履歴ページ `history.html`：版（第N原稿）ごとに、本文の修正前→修正後（自動差分）と、その版で対応したコメントを並べる
- 保存先に接続できないときは「⚠ コメントを読み込めません」と出す（空表示にしない）

## 前提
- 対象：フォルダ直下に `*.html` がある静的サイト。ファイル名は英小文字・数字・`-` `_` のみ（それ以外はコメント対象外）
- Vercelのトークン（`VERCEL_TOKEN`）はユーザーから受け取る。**ファイル・コミット・回答本文に書かない**。環境変数でだけ渡す
- 長期・多人数のレビュー、または同じVercelアカウントで複数案件を回すなら、**Proのアカウント**で運用する（下の「利用上限」）

## 手順
1. **組み込み**（HTMLフォルダに対して。何度実行しても重複しない）
   ```bash
   python3 -I <このスキルのフォルダ>/scripts/install.py <HTMLフォルダ>
   ```
   入るもの：`comments.js`、`history.html`、`api/comments.js`（対象ページ一覧を自動で書き込む）、`api/history.js`、`tools/snapshot.mjs`、`tools/backup.mjs`、`package.json`、`.vercelignore`（`.env*`・`node_modules`・`tools` を除外）、`vercel.json`（noindex）。各HTMLの `</body>` 前に `<script src="comments.js" defer></script>`。
   **HTMLを後から追加したら、もう一度 install.py を実行**（対象ページ一覧を更新するため）。

2. **プロジェクトを確定して初回デプロイ**（URL指定があれば、プロジェクト名＝サブドメイン名）
   ```bash
   cd <HTMLフォルダ> && rm -rf .vercel
   export VERCEL_TOKEN='（ユーザーから受け取った値）'
   npx --yes vercel@latest deploy --prod --yes --name <プロジェクト名> --token "$VERCEL_TOKEN"
   ```
   `.vercel/` が残っていると別プロジェクトに出る。

3. **Blobストアを作成して接続**（アカウントへの変更なので、初めての案件ではユーザーに一言伝えてから）
   ```bash
   npx --yes vercel@latest blob create-store <プロジェクト名>-comments --access private --region hnd1 --yes \
     --environment production --environment preview --environment development --token "$VERCEL_TOKEN"
   npx --yes vercel@latest env pull .env.local --yes --token "$VERCEL_TOKEN"
   npm install --silent
   ```

4. **最初の版を記録**（`revisions/index.json` と `meta/current-rev.json` も作られる。これが無いと履歴ページが空）
   ```bash
   node tools/snapshot.mjs . --label "第1原稿"
   ```

5. **本番デプロイ → 動作確認**
   ```bash
   npx --yes vercel@latest deploy --prod --yes --token "$VERCEL_TOKEN"
   U=https://<プロジェクト>.vercel.app/api
   curl -s "$U/comments?page=index.html"        # {"comments":[]}
   curl -s "$U/history"                          # 第1原稿が返る
   curl -s -X POST $U/comments -H 'Content-Type: application/json' \
     -d '{"action":"create","page":"index.html","quote":"テスト","text":"確認","author":"確認"}'
   # 返ってきた id で resolve → delete まで通し、テストコメントは必ず削除する
   ```
   ブラウザ確認は Playwright。`file://` ではAPIが動かないので本番URLか `page.route` の仮オリジンで。開いた直後のAPI呼び出しが2回（`/api/history`・`/api/comments?page=`）であることも確認する。

6. **回答に書くこと**：公開URL、使い方、下の「注意」、ストア名・プロジェクト名。トークンは「作業後に無効化・再発行を推奨」とだけ書く。

## 第2原稿以降（履歴を残す）
1. コメントに沿ってHTMLを修正
2. **デプロイ前に**版を記録（前の版との本文差分が保存される）
   ```bash
   node tools/snapshot.mjs . --label "第2原稿" --dry-run   # 変更ページ・か所数を確認
   node tools/snapshot.mjs . --label "第2原稿"
   ```
   本文に変更がなければ記録されない（`--force` で強制）。画像・色・レイアウトだけの変更は差分に出ないので、対応内容に書いてもらう。
3. `vercel deploy --prod`（コメントはBlobにあるので、デプロイしても消えない）
4. 先方は対応済みチェック時に「対応内容」を記入。先方には `history.html` を案内

## 利用上限（必読：2026-12 に無料枠を使い切り、コメントが4日読めなくなった事故あり）
Vercel Blob の Hobby（無料）枠は**直近30日の合計**で判定（月初リセットではない）。超えると30日経つまで**中身が読めない**（一覧は見えるが読み出し・コピーは403）。追加課金はない。Proは止まらず従量（基本20ドルに20ドル分のクレジット込み）。

| 種類 | Hobby上限/30日 | 数えられる操作 |
|---|---|---|
| Advanced | **2,000回** | put（保存）、list（一覧）、copy、**管理画面でのファイル閲覧** |
| Simple | 10,000回 | キャッシュMISSの読み出し（get）、head |
| 転送 | 10GB | 読み出したデータ量 |
| 削除 | 無料（ただし本実装の削除は「1ファイルを保存し直す」ので Advanced 1回） | |

設計の約束（変えないこと）
- **画面からの通信で list() を使わない**。コメントは `pages/<page>.json` の1ファイル、修正履歴は `revisions/index.json`、版番号は `meta/current-rev.json` を get するだけ。list() はローカルの `snapshot.mjs`・`backup.mjs` だけ
- 1ページのコメントを1ファイルにまとめる（件数分の読み出しをしない）。書き込みは ETag の `ifMatch` で競合を防ぐ（get の ETag は `W/` が付くことがあるので外す）
- 画面からの読み直しは、**パネルを開いている間だけ60秒ごと**。最後の操作から10分で停止。閉じている間は自動で読まない（タブに戻ったとき60秒以上空いていれば1回だけ）
- GETはCDNで共有：コメント `s-maxage=20`、履歴 `s-maxage=3600`。書いた本人の画面だけ60秒間 `&t=` 付きで最新を読む
- 消費の目安：ページを開く0〜2回（Simple）、パネル表示中1分1回、コメント・チェック1件で Simple 2回＋Advanced 1回。3人×毎日5回閲覧×月100件コメントで Simple 3,000〜4,000・Advanced 約200

旧方式（20秒ごとに list＋全件 get を全画面で実行）は、1画面1時間で Advanced 約360回・Simple 数千回を消費した。**ポーリングの間隔を縮めたり、list を画面側に戻したりしない。**

止まったときの復旧
- 状態確認：`curl -H "Authorization: Bearer $VERCEL_TOKEN" "https://api.vercel.com/v1/storage/stores/<store_id>?teamId=<team>"` の `status` が `limits-exceeded-suspended` なら停止中
- 中身を取り出す方法は、そのアカウントをProにするか、30日待つかだけ（キャッシュ経由・URL直アクセス・コピーはすべて不可）
- 平時から `node tools/backup.mjs` でバックアップを取っておく（list を1回使うので日次程度に）
- 別ストアへ切り替えるときは、プロジェクトの環境変数 `COMMENTS_BLOB_TOKEN` に新ストアのトークンを入れる（`BLOB_READ_WRITE_TOKEN` より優先される）

## 注意（ユーザーへ必ず伝える）
- **認証なし**：URLを知っていれば誰でもコメント・削除できる。名前は自己申告。必要ならVercelのパスワード保護
- **管理画面でBlobのファイルを開かない**（Advanced Operation に数えられる）。コメントはモックのパネルか `history.html` で見る
- 引用した文章を直すとハイライトは消える（コメントはパネルに残る）
- 本番サイトには入れない。外すときは各HTMLの `<script src="comments.js">` を消す

## 構成（assets/）
- `comments.js` … 画面側（Shadow DOMでUIを隔離。ページはURLのファイル名で識別）
- `history.html` … 修正履歴ページ
- `api/comments.js` … `GET ?page=` / `GET ?all=1` / `POST`（create・resolve・note・reply・delete）
- `api/history.js` … 修正履歴（`revisions/index.json` を読むだけ）
- `tools/snapshot.mjs` … 版の記録（ローカル実行）
- `tools/backup.mjs` … コメント・履歴のJSONバックアップ（ローカル実行）
- `scripts/install.py` … 組み込み
