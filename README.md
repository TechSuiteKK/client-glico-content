# client-content-template

顧客ごとの記事作成リポジトリ(`client-a-content`等)の元になるテンプレートリポジトリ。

このリポジトリ自体はcloneせず、GitHubの「Use this template」機能から新しい顧客リポジトリを作成して使う。

## 管理者向け: 新規顧客リポジトリの作成手順

1. 右上：このリポジトリのGitHub上で `Use this template` → `Create a new repository` を選択する
   <img width="640" height="333" alt="image" src="https://github.com/user-attachments/assets/42102d6f-f3ff-4ef9-8cc1-df7127faf0c5" />

2. 右上：client-content-templateが選択されていることを確認
3. 真ん中：Owner で TechSuiteKK を選択（画像は権限の問題で私のアイコンになっていますが、管理者はTechSuiteKKの会社のアカウントで作成してください。）
4. リポジトリ名は一旦「client-顧客名-content」で作成してください。
5. 右下：必ず「Private」を確認（特に顧客情報が入るため要確認）
   <img width="367" height="327" alt="image" src="https://github.com/user-attachments/assets/ffd5e165-6f45-453f-b9f2-6a489f580ccf" />

6. プラグインを持った状態でリポジトリが作られる
   <img width="640" height="334" alt="image" src="https://github.com/user-attachments/assets/b4dbeebd-0406-4666-ad6b-3a2d807bc6cd" />

## ライター向け: 記事作成の始め方

1. 管理者が作成した顧客リポジトリ(`client-a-content`等)を `git clone` する
2. リポジトリのディレクトリでClaude Codeを起動する
3. `article-workflow` pluginが `claude-content-platform` マーケットプレイス経由で自動的に利用可能になる(未インストールの場合は初回起動時にインストールされる)
4. `CLAUDE.md` と `knowledge/顧客ナレッジ.md` を埋める（初回のみ。**全部埋める必要はない**）
5. 案件ごとに `projects/<案件名>/keyword.csv` を用意する（キーワードとタイトルの2列だけ）
6. リポジトリのルートで記事作成コマンドを実行する

```
/write-seo <案件名> <行番号>        # 記事1本（調査→構成→執筆→QA、構成確認あり・推奨）
/write-seo-batch <案件名> <行範囲>  # 記事複数本をWorkflowで一括生成（着手前にコスト承認あり）
```

例: `/write-seo 2026-07_夏CP 3`（1本） / `/write-seo-batch 2026-07_夏CP 3-8`（6本）

## 構成（どこに置き / どこで走らせ / どこに保存されるか）

```
CLAUDE.md              # 顧客共通情報(複製後に記入)。AIが常時参照
.claude/settings.json  # マーケットプレイス参照 + 有効化するplugin一覧
.claude/mcp/web_search_server.js  # Web検索MCPサーバー(メインの会話向け)
.claude/mcp/web_search_cli.js     # Web検索CLI(サブエージェントからBash経由で使う用)
.mcp.json              # web_search_serverの接続設定(コミット対象、顧客リポジトリにも複製される)
setup-web-search.bat   # Web検索機能の初回セットアップ(Windowsはこれをダブルクリック)
setup-web-search.command  # 同上(Macはこれをダブルクリック)
.claude/setup/do-not-open-setup-web-search.js  # ↑2つが呼び出す実体。直接開かないこと(Linuxではこちらをターミナルで実行)
.env.example           # 認証情報テンプレ(コピーして .env を作る。gitignore対象)
knowledge/             # ★恒久資料(全案件共通)= 入力その1。1ファイルに集約
└── 顧客ナレッジ.md    # 事業/表記ルール/数値実績/NG/一次情報URL/書き分け台帳
projects/              # ★案件ごとの作業場所。複数案件が並行しても混ざらない
└── <案件名>/
    ├── keyword.csv    # 記事作成シート(1行=1記事、キーワードとタイトルの2列)= 入力その2
    ├── research/      # 調査所見(自動・再利用資産)
    ├── articles/      # ★完成HTML(納品物)= 保存先
    └── REPORT.md      # バッチ実行時のみ、案件単位で1本(自動)
```

- **どこで走らせる**: 顧客リポのルートで `/write-seo`（1本）または `/write-seo-batch`（複数本）
- **どこに情報を置く**: 恒久資料は `knowledge/`、案件ごとの記事指示は `projects/<案件>/keyword.csv`
- **どこに保存される**: 完成HTMLは `projects/<案件>/articles/`、調査所見は `projects/<案件>/research/`（バッチ実行時のみ `REPORT.md` も生成）

情報の置き場所は種類ごとに決まっている。同じ情報を2か所に書かないこと。

| 情報                                                 | 置き場所                      |
| ---------------------------------------------------- | ----------------------------- |
| 文体・口調・NGワード・CTA種別/URL・公開先            | `CLAUDE.md`                   |
| 事業・表記ルール・数値実績・一次情報URL・書き分け台帳 | `knowledge/顧客ナレッジ.md`   |
| キーワード・タイトル                                 | `projects/<案件>/keyword.csv` |

**入力は最小限にする。** `keyword.csv` はキーワードとタイトルの2列だけで、これで記事は書ける。記事ごとの要望がある案件だけ「事前情報(顧客提供)」列を足す（`projects/README.md`）。`CLAUDE.md` と `knowledge/` も「書かないと事故になるもの」だけ埋める。全記事に同じ指示・同じ実績を効かせると、どの記事も似通ってクレームにつながる。

## 同じキーワードで複数記事を書き分ける

同一のメインSEOキーワードに対して、切り口（読者層・検討段階・視点）を変えた複数記事を作れる。記事どうしの内容がかぶらないよう、担当を先に決めておく。

`knowledge/顧客ナレッジ.md` の「6. 書き分け台帳」に1記事1行で、**担当する結論**と**踏み込まない範囲（譲り先）**を書く。CSVは2列のままでよい（台帳側でタイトルごとに担当を宣言する）。

「踏み込まない範囲」が空だと、同じキーワードの記事が同じ内容になる。ここが書き分けの要になる。1記事しか作らないキーワードは台帳を書かなくてよい。

## Web検索機能について(DeepSeek等を使う場合)

Claude Codeのバックエンドを`ANTHROPIC_BASE_URL`等でDeepSeekのような別モデルに切り替えている場合、Claude CodeのネイティブWebSearchツール(Anthropic API限定の機能)は使えない。`article-workflow`の`citation-rules`(執筆時にWeb検索して出典を明記する挙動)を成立させるため、モデルに依存しないOpenAI Responses API経由のWeb検索を2つの形で同梱している。

- `.mcp.json` + `.claude/mcp/web_search_server.js`: メインの会話で直接検索したい場合に使うMCPサーバー。
- `.claude/mcp/web_search_cli.js`: `article-workflow`の`researcher`のようなサブエージェントから`Bash`経由で呼び出すためのCLI。Claude Codeのサブエージェントは現状MCPツールに構造的にアクセスできない([anthropics/claude-code#25200](https://github.com/anthropics/claude-code/issues/25200)、[#34935](https://github.com/anthropics/claude-code/issues/34935))ため、サブエージェント側の検索はこちらが担う(`claude-content-platform`側の`researcher`がこのCLIを呼ぶよう対応済み)。

どちらも同じロジック(`.claude/mcp/_web_search_core.js`)を使っており、Node.js標準機能のみで動く(**追加のインストールは不要**。Node.js 18以上が必要)。

初回セットアップ:

1. Node.js 18以上がインストールされていることを確認する(多くの環境で追加作業は不要)
2. セットアップを実行する(`.env`の作成と`.claude/settings.local.json`への利用許可設定を自動で行う。何度実行しても安全)
   - **Windows**: `setup-web-search.bat` をダブルクリックする
   - **Mac**: `setup-web-search.command` をダブルクリックする
   - **Linux(またはターミナルから実行したい場合)**: リポジトリルートで `node .claude/setup/do-not-open-setup-web-search.js` を実行する
3. 作成された`.env`を開き、OpenAIのAPIキーを取得して`OPENAI_API_KEY`に設定する(`OPENAI_SEARCH_MODEL`は`gpt-5.6-luna`が既定で入っている。検索専用なので高性能なモデルは不要。変更は任意)

Anthropicに直結してネイティブWebSearchが使える環境でも、これらは共存して問題ない。

Windows環境では、以前は同様の仕組みをPythonで実装していたが、`python3`コマンドが標準で存在しないことが多く動かないケースがあったため、Node.js実装に切り替えている(`node`コマンドはWindows/Mac/Linuxいずれでも安定して使える)。

### うまく動かないときに確認すること

- **`.env`の`OPENAI_SEARCH_MODEL`にAPIキーを書いていないか。** 有効なモデル名(既定値`gpt-5.6-luna`)のみを入れる。誤ってAPIキーを入れると`400 model_not_found`で毎回失敗する。
- **`/mcp`で`web-search`が`connected`になっているか。** なっていない場合は、Claude Codeを一度完全に終了してから再起動する(`.mcp.json`はセッション開始時に読み込まれるため、新しい会話を始めるだけでは反映されないことがある)。
- **`.mcp.json`の`args`が相対パス(`.claude/mcp/web_search_server.js`)になっているか。** 環境によっては`${CLAUDE_PROJECT_DIR}`のような変数展開が効かず、サーバー起動そのものに失敗することがある。その場合は相対パスに変更すること(このリポジトリの既定は相対パス)。

このテンプレートより前に作られた既存の顧客リポジトリへこの機能を後から入れる場合は`docs/deepseek-search-rollout.md`の手順書を参照。

## pluginについて

このテンプレートはデフォルトで `article-workflow`(調査→構成→執筆→QA)のみを有効化している。

`wordpress-publisher`(WordPress公開)や `seo-analytics`(SEO分析)が必要な顧客リポジトリでは、`.claude/settings.json` の `enabledPlugins` に以下のように追記する。

```json
"enabledPlugins": {
  "article-workflow@claude-content-platform": true,
  "wordpress-publisher@claude-content-platform": true,
  "seo-analytics@claude-content-platform": true
}
```

plugin本体の更新は `claude-content-platform` リポジトリ側で一元管理されており、`autoUpdate: true` により各顧客リポジトリ側で追従作業を行う必要はない。更新を固定したい場合は `extraKnownMarketplaces` 側の `autoUpdate` を `false` にする。

WordPress等の認証情報は `.claude/settings.json` に書かず、`.env`(gitignore対象)で管理する。
