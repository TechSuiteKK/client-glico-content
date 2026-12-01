# CONTEXT.md — client-content-template

## このリポジトリについて

顧客ごとの記事作成リポジトリ(`client-<顧客名>-content`等)の元になるテンプレートリポジトリ。
このリポジトリ自体はcloneせず、GitHubの「Use this template」機能から新しい顧客リポジトリを作成して使う。

## ドメイン用語

- **顧客リポジトリ**: このテンプレートから作成された `client-<顧客名>-content`。Private。
- **plugin**: `claude-content-platform` Marketplace経由で有効化される機能群。デフォルトで `article-workflow` のみ有効。`wordpress-publisher`/`seo-analytics` が必要な顧客のみ `.claude/settings.json` の `enabledPlugins` に追記して有効化する。
- **CLAUDE.md**: 複製後に顧客ごとに埋める、トンマナ・NG事項・公開先情報。認証情報は書かない。

## 現在の実装状況

- 2026-08-04の開発定例の決定に従い、**入力項目を削減した**（下記「設計判断メモ」2026-08-04）。`knowledge/` は5ファイル→`顧客ナレッジ.md` 1ファイル、`keyword.csv` は10列→8列（必須はキーワードとタイトルの2列のみ）、`CLAUDE.md` は「記入必須」→「外してはいけないことだけ書く」に変更。
- 記事の入出力は `knowledge/`(恒久資料) + `projects/<案件名>/キーワード.csv`(記事別指示) を入力とし、`projects/<案件名>/articles/` に完成HTMLを保存する構成で定義済み。中間生成物は同じ案件フォルダ配下の `research/`・`drafts/`・`reports/`。出力側のパス規約は `article-workflow`(`skills/orchestration/SKILL.md`の命名規約)と一致しているが、入力シートのファイル名だけは食い違っている(下記「既知の制約」5)。
- `projects/_sample/` は列構成と記入例を示すサンプル案件。顧客リポジトリでは実案件のフォルダを別途作る(サンプルは削除して構わない)。
- 記事納品をGoogle Docs化する検証スクリプト(`scripts/google_publish.py`)は削除した。Google連携は `claude-content-platform` 側で正式実装する方針のため、テンプレートには置かない。
- WordPress公開・SEO分析まわりの認証情報連携は、`wordpress-publisher`/`seo-analytics` 本体(`claude-content-platform`側)が未実装のため未着手。
- `.env`(gitignore対象)・`.env.example`(コミット対象)には、Google連携用の3変数(`GOOGLE_SERVICE_ACCOUNT_KEY_PATH` / `GOOGLE_DRIVE_FOLDER_ID` / `GOOGLE_SHEET_ID`)のみ定義済み。テンプレート側にこれらを読むコードは無く、plugin本体の実装を待っている状態。WordPress等の変数は該当plugin実装時に追記する。

## 設計方針: 開発用副産物の非配布

`claude-content-platform` と同じ理由で、`.gitignore` に `.issues/`(`/flow:to-issues` の出力)・`.handoff/`(`/flow:handoff` の出力)・`docs/superpowers/`(SDDの仕様書・実装計画の出力)を追加している。このテンプレートを「Use this template」で複製した際、これらの開発中メタファイルが新規顧客リポジトリに引き継がれないようにするため。

`CONTEXT.md`/`ADR.md`はテンプレート自体の開発記録であり、`.gitignore` 対象にはしない(`claude-content-platform` と方針を揃える)。

## 既知の制約: knowledge/ の読まれ方

`knowledge/` の雛形は、`article-workflow` プラグインの実装に合わせて役割を分離して設計した（設計の経緯はテンプレートリポジトリ側の設計記録に残しているが、`docs/superpowers/` は開発用副産物として配布されないため顧客リポジトリには存在しない）。プラグイン側に次の制約があるため、雛形の配置を変える際はここを確認すること。

> 2026-07-28 追記: `claude-content-platform` の `article-workflow` v0.3.0再設計（[PR #5](https://github.com/TechSuiteKK/claude-content-platform/pull/5)、`main` にマージ済み）に合わせて記述を更新した。旧エージェント構成（intake/strategist/section-writer/editor/fixer）を前提にしていた記述は、新構成（researcher/reviewer-fixer の2種のみ、工程は `article-core` スキルに一本化）に基づいて書き直している。

1. **`knowledge/` を読む主体は「単一文脈で設計・執筆・組版まで行う指揮者（または執筆エージェント）」1つに統合された。** v0.2.0では執筆(section-writer)とレビュー(editor)が別主体で、`knowledge/` を読むのは指揮者だけという分離があったが、v0.3.0の `article-core/SKILL.md` 工程2(a)は「顧客リポの `CLAUDE.md`、ブリーフの `sources_customer`（`knowledge/` のファイル）を読む」を執筆担当自身に課している。書く主体と読む主体の分離に起因する不整合リスクは解消された。それでも文体・NGワード・CTA URL を `CLAUDE.md` に一本化する結論は変えない。`CLAUDE.md` は全工程が読み、指示の優先順位表でも `knowledge/` より上位にあるため、二重管理を避けて一箇所に集約するならここが唯一の置き場所になる。
2. **同一キーワード記事どうしの重複を機械チェックする手段が無い（v0.3.0でも継続）。** `reviewer-fixer` は1記事しか見ない（`article-core/SKILL.md` 8章）。`knowledge/顧客ナレッジ.md` の「6. 書き分け台帳」による事前の担当割り＝予防のみである。
3. **プラグインの優先順位表に `knowledge/` の位置づけが無い（v0.3.0でも継続）。** `input-resolution/SKILL.md` 7章の優先順位は「記事別指示 > `CLAUDE.md` > pluginルール > AI補完」の4段で、直後に「顧客リポの `knowledge/`（案件背景・表記/口調・構成設計・カテゴリ戦略・ファクトチェック等）は恒久資料として扱い、記事別指示と矛盾しない範囲で常に反映する」と補足される形になっている。2026-08-04の削減で `CLAUDE.md` から「業種・事業内容」「ターゲットキーワード・カテゴリ」を外し、`knowledge/` と主題が重なる項目をほぼ無くしたため、競合の余地はさらに小さくなった（残るのは「想定読者」1行のみ。矛盾時は `CLAUDE.md` を正とする）。
4. **プラグイン側の記述が新設計と食い違っており、追随が必要（本テンプレートでは未修正・v0.4.0でも解消せず）。** `input-resolution/SKILL.md` 7章は `knowledge/` の中身を「案件背景・表記/口調・構成設計・カテゴリ戦略・ファクトチェック」という旧6ファイル構成のまま説明している（v0.2.0の `orchestration/SKILL.md:21` の記述がそのまま持ち越されている）。YAML代替形式の例（`input-resolution/SKILL.md` 4章）にも `knowledge/01_案件背景.md` という新テンプレートには存在しないファイル名が残っている。新テンプレートは表記/口調・CTA仕様を `knowledge/` に置かず、恒久資料も `顧客ナレッジ.md` 1ファイルに集約したため、この記述はプラグイン側の更新が必要。`claude-content-platform` はこのテンプレートの変更スコープ外のため、ここに記録のみ残す（platform側へのIssue化を推奨）。

5. **記事作成シートのファイル名が `キーワード.csv` で、プラグイン側の記述(`sheet.csv`)と食い違っている。** テンプレート側はユーザー判断で `projects/<案件名>/キーワード.csv` に固定した(顧客から受領するシートの呼び名に合わせるため)。一方 `skills/orchestration/SKILL.md:22`・`commands/write-seo.md:10`・`agents/intake.md:12` はいずれも `projects/<案件>/sheet.csv` を挙げている。`SKILL.md:22` と `intake.md:12` には「または指定シート」という逃げ道があるが、`commands/write-seo.md:10` には無い。`/write-seo <案件名> <行範囲>` は案件フォルダ内の唯一のCSVとして解決されうるが、確実ではない。**`claude-content-platform` 側でファイル名を `キーワード.csv` に追随させるか、案件フォルダ内のCSVを自動検出する挙動を明記するのが恒久対応。** 別リポジトリのためここに記録のみ残す。

6. **削除した列がプラグインの列名対応表に残っている（2026-08-04時点、platform側の対応が必要）。** `input-resolution/SKILL.md` 3-1の対応表は `subkeywords`・`exclude_keywords`・`intent_requirements`・`sources_external`・`internal_links` を含み、同章は「対応列が見つからない場合は `null` 扱いとし、`open_questions` に『この項目は入力に存在しなかった』と記録する」と定めている。テンプレート側でこの5列を削除したため、**このままでは全記事の `open_questions` に「存在しなかった」が5件ずつ記録される**（本来の用途である「AIが黙って補完した箇所」のノイズになる）。対応表から5項目を外すか、「意図的に置かない列は `open_questions` に記録しない」を明記するのが恒久対応。あわせて、削除した3列の内容が「事前情報(顧客提供)」の自由記述に入る前提（切り口・使わせたくない語・同時に狙いたい語）を `sources_customer` の説明に明記してもらう必要がある。

7. **`knowledge/` の節指定・参照除外はテンプレート側で決めた規約であり、プラグインは解釈を保証していない（2026-08-04時点）。** `keyword.csv` の「事前情報(顧客提供)」列に `knowledge/顧客ナレッジ.md#3`（節を指定）や `参照しない: 3`（節を除外）と書く運用を導入したが、プラグインの `sources_customer` はファイルパス/URLの配列としてしか定義されていない（`input-resolution/SKILL.md` 5章）。現状はファイル冒頭に書いた「このファイルの使われ方」の表を読ませることで実質的に成立させている。アンカー付きパスと除外指定を正式に解釈させるには platform 側の対応が必要。

8. **複数値の区切り文字は `、` を使う。** プラグインが解釈する区切りは `、` `,` 改行の3つ（`input-resolution/SKILL.md` 3-2）で、旧テンプレートが使っていた `;` は仕様外だった（サブキーワード・除外キーワードが1つの値として渡っていた可能性がある）。2026-08-04の削減で複数値を持つ列自体が無くなったため現状は影響しないが、列を再追加する場合は `、` で書くこと。

## 設計判断メモ

- 2026-08-19(続報): **Mac用のダブルクリック起動ファイル`setup-web-search.command`を追加した。** Mac利用者にとって「ターミナルを開いてコマンドを打つ」操作は依然として敷居が高く(ユーザーからのフィードバック)、`.env.example`を手動でコピー&リネームするだけでは`.claude/settings.local.json`への利用許可設定が漏れてweb-searchが有効化されないため、代替にならないと判断した。`setup-web-search.bat`と同じ設計(`chmod +x`で実行権限を付与し、`cd "$(dirname "$0")"`でリポジトリルート基準の相対パスを解決してから`.claude/setup/do-not-open-setup-web-search.js`を呼ぶ)をシェルスクリプトで踏襲した。実行権限はgitがそのまま追跡・復元する(`git ls-files -s`で`100755`になることを確認済み)。

- 2026-08-19(続報): **`setup-web-search.js`を`.claude/setup/do-not-open-setup-web-search.js`へ移動した。** リポジトリ直下に`setup-web-search.bat`と並んで置かれていると、非エンジニアが誤って`.js`の方をダブルクリックしてしまう(Windowsでは実行されず「アプリの選択」ダイアログが出るだけで、原因が伝わりにくい)ため。決定: 実体を`.claude/setup/`配下に移し、ファイル名にも`do-not-open-`という警告を付けて二重に誤クリックを防ぐ。パス解決(`ROOT`)は`.claude/mcp/_web_search_core.js`と同じ`path.resolve(__dirname, "..", "..")`パターンに変更し、移動後も`.env`/`.claude/settings.local.json`を正しくリポジトリルート基準で参照できるようにした。

- 2026-08-19(続報): **Web検索のデフォルトモデルを`gpt-5.6`(=Sol、最上位・最高価格帯のエイリアス)から`gpt-5.6-luna`(同世代で最速・最安)に変更した。** 検索専用の用途にSol相当の高い推論性能は不要なため(出力単価はLuna $1.20/M、Sol $30/M。`gpt-5.6-luna`は`web_search`ツールにも対応済みと確認した)。決定: OpenAIには常に最新の高速モデルへ自動追従する`chat-latest`のようなエイリアスもあるが、顧客向け記事生成という性質上、挙動やコストが無断で変わるリスクを避けたく、固定モデル名を明示して必要な時だけ手動で世代アップする方針にした。`.env.example`の`OPENAI_SEARCH_MODEL`も空欄ではなく`gpt-5.6-luna`を明記し、コード側のデフォルト値と一致させた。

- 2026-08-19(続報): **`setup-web-search.bat`が開いた瞬間に閉じる不具合を修正した。** 原因は`if errorlevel 1 ( ... )`という括弧ブロックの中の`echo`文に`(LTS version)`という別の括弧が入っており、バッチの構文解析が壊れていたこと(`@echo off`でエラーメッセージも隠れるため、無言でウィンドウが閉じる症状になっていた)。決定: `if (...) (...)`ブロックをやめ、`goto`ラベルによる分岐に書き換えて括弧の入れ子問題を根本的に避けた。あわせて、ファイル一覧の説明を「`.bat`(クリックする方)→`.js`(呼ばれる実体、直接開かない)」の順に並べ替え、`.js`を直接ダブルクリックしないよう明記した(`.js`は`.bat`から呼ばれる実装本体であり削除不可。Mac/Linuxではこちらを直接ターミナルで実行する)。

- 2026-08-19(続報): **Windows用に`setup-web-search.bat`(ダブルクリック起動用ラッパー)を追加した。** `node setup-web-search.js`をターミナルから実行する操作自体が、非エンジニアのライターには依然として手間だったため。`.bat`ファイルをダブルクリックするだけで`setup-web-search.js`が実行されるようにした。日本語テキストの文字コード問題(Windowsのコンソールは既定でUTF-8以外のコードページのことが多く、`.bat`ファイル自体に日本語を書くと文字化けする恐れがある。実際、社内の別リポジトリ`client-records`の`.bat`ファイル群はこの問題を`chcp 932`+Shift-JISエンコードで回避していた)を踏まえ、`.bat`ファイル自身の表示文はASCII(英語)のみにし、`chcp 65001`でコンソールをUTF-8化した上でNode.js側(UTF-8で書かれた日本語の案内文)を実行する設計にした。
- 2026-08-19: **`setup-web-search.js`を追加し、`.env`作成と`.claude/settings.local.json`設定を自動化した。** 背景: `.env.example`→`.env`のリネームや`.claude/settings.local.json`の新規作成は、Windowsのエクスプローラーでは拡張子が隠れて`.txt`が付いてしまう等のハマりどころがあり、手作業でのミスが繰り返し起きていた(`access`での実地サポートで複数回確認)。決定: リポジトリルートに`setup-web-search.js`(Node.js標準機能のみ、依存ライブラリ無し)を置き、`node setup-web-search.js`一発で`.env`作成(既存なら何もしない)と`.claude/settings.local.json`への`enabledMcpjsonServers`/`permissions.allow`追記(冪等、既存設定は保持)を行うようにした。実際のAPIキー入力だけは自動化できないため、それは引き続き手動。
- 2026-08-18(最終報): **`.mcp.json`の`args`で`${CLAUDE_PROJECT_DIR}`展開が効かない環境があり、相対パスに変更した。** `access`リポジトリで実際に検証したところ、`web-search`サーバーがどうしても接続できず、原因は`.mcp.json`の`"args": ["${CLAUDE_PROJECT_DIR}/.claude/mcp/web_search_server.js"]`という変数展開がその環境で機能せず、`node`コマンドが実在しないパスを渡されてサーバー起動自体に失敗していたことだった(ローカルのClaude Code+DeepSeek環境での実地調査で判明)。決定: `${CLAUDE_PROJECT_DIR}`を使わず、`.mcp.json`の置かれたリポジトリルート基準の相対パス(`.claude/mcp/web_search_server.js`)に変更した。プロジェクトスコープのMCPサーバーはリポジトリルートをカレントディレクトリとして起動されるため、相対パスで問題なく解決する。あわせて、`.env`の`OPENAI_SEARCH_MODEL`に誤ってAPIキーを入れてしまうと`model_not_found`で失敗するという運用上のハマりどころも判明したため、README.mdのトラブルシューティング節に追記した。再発防止のため、横展開時に踏んだ手順を`docs/deepseek-search-rollout.md`にチェックリストとして残した(未反映の既存顧客リポジトリへ展開する際の手順書)。

- 2026-08-18(続々報): **検索の実装をPythonからNode.jsへ書き換えた。** 背景: 実際に顧客リポジトリ(`access`)で動作確認したところ、`web-search`のMCPサーバーがそもそも起動できていなかった。原因はWindows環境に`python3`コマンドが標準で存在しないケースが多いこと(`.mcp.json`が`"command": "python3"`だったため)。社内の別リポジトリ`client-records`(`tools/search-mcp/server.js`)で同種のOpenAI Responses API検索がNode.js実装(依存ライブラリ無し、MCPプロトコルも自前実装)で実際に動いている実績を確認できたため、同じ設計を踏襲した。決定: `.claude/mcp/_web_search_core.py`/`web_search_server.py`/`web_search_cli.py`を廃止し、同名の`.js`ファイルに置き換えた。MCP通信も公式`mcp` SDK(`pip install mcp`が必要だった)ではなく`client-records`と同様に自前のJSON-RPC実装にしたため、**追加インストールが完全に不要**になった(Node.js 18以上のみが前提)。`claude-content-platform`側の`researcher.md`もCLI呼び出しコマンドを`python3 ... .py`から`node ... .js`に追随させる(別PR)。
- 2026-08-18(続報): **MCP検索サーバーだけでは`researcher`サブエージェントの検索は救えないことが判明し、Bash経由のCLIを追加、`claude-content-platform`側も対応した。** 背景: 下記のMCP検索サーバー追加後、実際に`claude-content-platform`をクローンして`agents/researcher.md`を確認したところ、`tools: WebSearch, WebFetch, Read, Write, Glob`という許可リストで動いており、`/write-seo`の調査工程はこの`researcher`がWorkflow経由のサブエージェントとして担っていることが分かった。Claude Codeのサブエージェントは`tools`/`mcpServers`フロントマターにMCPツールを明記しても実行時にはアクセスできない([anthropics/claude-code#25200](https://github.com/anthropics/claude-code/issues/25200)、[#34935](https://github.com/anthropics/claude-code/issues/34935)、いずれもClosed as not planned)ため、MCPサーバーを追加しただけでは`researcher`からは届かず、DeepSeek環境での実質的な問題は未解決のままだった。決定: `.claude/mcp/_web_search_core.py`に検索ロジックを切り出し、MCPサーバー(メインの会話向け)とは別に`.claude/mcp/web_search_cli.py`(標準ライブラリのみ、Bashから直接呼べるCLI)を追加した。`claude-content-platform`側は`researcher.md`の`tools`に`Bash`を追加し、ネイティブ`WebSearch`が使えない場合はこのCLIをBash経由で使うよう指示を追記(バージョンは`article-workflow` 0.4.3→0.5.0)。残課題: `reviewer-fixer`は`WebFetch`のみで新規検索は行わないため対応不要と判断したが、今後`researcher`以外のサブエージェントが検索を必要とする設計変更が入った場合は同様の対応が要る。
- 2026-08-18: **DeepSeek等、ネイティブWeb検索非対応モデル向けにMCP検索サーバーを追加した。** 背景: `article-workflow`の`citation-rules`(執筆時にWeb検索して出典を明記する、`projects/README.md`参照)は実質的にClaude CodeのネイティブWebSearchツール(Anthropic API限定)に依存している。Claude Codeを`ANTHROPIC_BASE_URL`等でDeepSeek APIに向けて運用すると、DeepSeek側にWebSearch相当のサーバーサイド機能が無いため検索が効かなくなる。決定: 対応範囲はこのテンプレートのみとし(`claude-content-platform`本体には手を入れない)、OpenAI Responses APIの`web_search`ツールをMCPサーバー(`.claude/mcp/web_search_server.py` + `.mcp.json`)経由で公開した。MCPツールはモデル非依存でどのバックエンドからも同じツール一覧として見えるため、`citation-rules`側の実装を変更しなくても検索が使えるようになる想定。認証情報(`OPENAI_API_KEY`)は既存方針どおり`.env`に置く。残課題: `citation-rules`/`researcher`がもし`WebSearch`という固有ツール名を直接指示している(汎用的な「Web検索して」という指示ではない)場合、本対応だけでは検索が呼ばれない可能性がある。その場合は`claude-content-platform`側の追随が必要(本テンプレートの変更スコープ外のため、確認が必要ならplatform側にIssue化を推奨)。
- wordpress-publisher / seo-analytics 実装時に、必要な環境変数名・認証方式をここへ追記する(現時点では未確定)。
- 2026-08-04: **開発定例の決定に従って入力項目を削減した。** 背景は「入れるべき変数と煩雑性が想定より多い」「ナレッジが記事作成以外に使わない割に太すぎる」「全記事が同じナレッジを必ず参照するため、どの記事も同じ実績・同じ数値を並べて似通り、クライアントのクレームにつながる」という指摘。判断は次のとおり。
  - `knowledge/` 5ファイル → `顧客ナレッジ.md` 1ファイル。`README.md` も廃止し、使い方は本文冒頭に統合（ファイル数自体を減らすため）。
  - **節ごとに適用範囲を分けた。** 常に適用するのは「事業とサービス」「表記ルール」「使ってはいけない数値・表現」＝間違えると事故になる部分のみ。「書いてよい数値・実績」は `keyword.csv` で指定された記事だけが使う。「これが選択的じゃない」ことが指摘の核だったため、既定を「使わない」側に倒した。
  - 廃止した雛形: `02_読者と切り口カタログ`（読者軸・検討段階・視点軸・組み合わせの4表は決め込みすぎで、毎記事が同じ事例を引き出す）、`03_キーワード別記事マップ` の共通土台表（「前提説明は各記事200字以内、詳細は担当記事に譲る」の既定ルールに置き換え）。書き分け台帳そのものは記事の似通りを防ぐ仕組みなので、4列の1表に縮めて残した。
  - `keyword.csv` 10列 → **2列**（メインSEOキーワード／タイトル）。定例の「キーワードとタイトルさえあれば書き始められるようになっててほしい」に合わせ、サンプルもこの2列だけにした。
    - 削除: 「事前情報(外部)」（顧客提供の列に混ぜれば足りる）、「内部リンク遷移先リスト」（記事を書く前に遷移先を決めるのは順序が逆。公開後に狙っているキーワードをもとに追記する運用にする）、「除外キーワード」「サブキーワード」「検索意図・要件」（記事ごとの指定は「事前情報(顧客提供)」に文章で書けば足りる）。
    - **任意列**として `projects/README.md` に残したもの: 「事前情報(顧客提供)」（顧客のこだわり・`knowledge/` の節指定・切り口・使わせたくない語・同時に狙いたい語を文章で書く。記事の差別化はここで決まる）、「文字数」（短すぎる納品物を防ぐ下限用）、「行番号」（出力ファイル名用。無ければCSVの行位置）。**足さなくても記事は完成する**建て付けにした。
    - 書き分け台帳の記事識別子は `<案件名>#<行番号>` → **タイトル**に変更した（CSVから行番号列を外したため、行位置に依存する識別子は壊れやすい）。
    - 副作用として、カニバリ防止（除外語）と検索意図が**構造化された入力ではなくなった**。指定漏れが起きやすい箇所なので、8/11の定例で「必要な案件だけ列を足す運用で足りるか」を確認する。
  - `CLAUDE.md` は「記入必須」→「外してはいけないことだけ書く」に変更。落としたのは業種・事業内容の詳細（全記事に読ませるとノイズ）、記事の目的の分類（集客/ブランディング/SEOはゴールが重複して方向が定まらない）、ターゲットキーワード・カテゴリ（全記事がうっすらそのキーワードを狙い、記事とキーワードがちぐはぐになる）。残して厚くしたのは口調・呼称・禁則ワード・CTA（CV導線は「機械的だが入れてよい」との判断）。再追加を防ぐため、落とした項目とその理由をファイル末尾のHTMLコメントに残した。
  - 参照元（出典）は列で渡さず、執筆時のWeb検索＋記事内明記に寄せた（plugin の `citation-rules` が担当）。
  - 未確定: 節指定（`#3`）と参照除外（`参照しない: 3`）の記法は本テンプレート独自の規約で、plugin 側は未対応（上記「既知の制約」7）。8/11の定例で運用に乗るか確認し、必要なら platform 側にIssueを立てる。
- 2026-07-28: `claude-content-platform` の `article-workflow` v0.3.0再設計（PR #5）に追随し、`/write-seo-auto`→`/write-seo-batch`、`sheet.csv`→`keyword.csv`、`drafts/`・`reports/`廃止を本リポジトリの README/projects README/knowledge README に反映した（テンプレート側PR #3）。マージ前の動作検証のため、一時的に `.claude/settings.json` の `extraKnownMarketplaces.claude-content-platform.source` に `"ref": "feat/article-workflow-v0.3.0"` を追加していたが、platform側PR #5が `main` にマージされたため `ref` 行を削除し `main` 追従に戻した。

## 2026-08-28 連携記録（設定・運用ルール）

- Web検索＋画像生成・画像分析 MCP（web-search）: `.claude/mcp/` に web_search / generate_image（gpt-image-2）/ analyze_image を実装。利用には OPENAI_API_KEY が必要（環境変数 or .env）。
- 記事運用ルールを CLAUDE.md に追記:
- 納品フロー・DeepResearch・画像生成・CTA・内部リンク等の標準セクションを CLAUDE.md に導入（顧客リポジトリ作成時に案件固有のシート情報を埋める）
- Web検索＋画像生成・画像分析 MCP（web-search）をテンプレート標準に含める
