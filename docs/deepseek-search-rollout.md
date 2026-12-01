# Web検索機能の横展開手順(DeepSeek環境向け)

2026-08-18以降にこのテンプレートから作成された顧客リポジトリには、Web検索機能(`.claude/mcp/`一式 + `.mcp.json`)が最初から入っている。**このドキュメントは、それより前に作成済みの既存顧客リポジトリへ後から反映する場合の手順書。**(`access`リポジトリへの反映で実際に使い、動作確認済み。)

## 1. 背景

Claude Codeの推論バックエンドをDeepSeek API等にしている環境では、ネイティブの`WebSearch`ツールが「発火したように見えるが実際には検索せず、それらしい内容を作文するだけ」という症状が出る(DeepSeekがAnthropicのネイティブ`web_search`サーバーツールを実装していないため)。OpenAI Responses APIを呼ぶ独自実装をMCPツールとして用意することで、バックエンドに依存せず実際にWeb検索できるようにする。

## 2. 展開チェックリスト

- [ ] `.claude/mcp/_web_search_core.js` / `web_search_server.js` / `web_search_cli.js` と `.claude/setup/do-not-open-setup-web-search.js` / `setup-web-search.bat` / `setup-web-search.command` をこのテンプレートの最新版からコピーする(`.command`は実行権限(`chmod +x`)を忘れずに付与し、`git add`後に`git ls-files -s`で`100755`になっているか確認する)
- [ ] `.mcp.json`をリポジトリルートに配置する。**`args`は相対パス(`.claude/mcp/web_search_server.js`)にすること。** `${CLAUDE_PROJECT_DIR}`のような変数展開は環境によって効かず、サーバー起動に失敗することがある(`access`で実際に踏んだ)
- [ ] `.env.example`に`OPENAI_API_KEY`(空欄)/`OPENAI_SEARCH_MODEL`(`gpt-5.6-luna`を明記)を追記する
- [ ] `.gitignore`に`node_modules/`を追加する(無ければ)
- [ ] README.md/CONTEXT.mdに経緯を追記する(既存の記述を参考に)
- [ ] 顧客リポジトリ側で`setup-web-search.bat`(Windows)または`setup-web-search.command`(Mac)をダブルクリック、もしくは`node .claude/setup/do-not-open-setup-web-search.js`を実行(Linux)してもらう(`.env`の作成と`.claude/settings.local.json`の設定を自動化。何度実行しても安全)
- [ ] 顧客リポジトリ側の`.env`に実際の`OPENAI_API_KEY`を設定してもらう。**`OPENAI_SEARCH_MODEL`にAPIキーを書き間違えないよう注意喚起する**(`model_not_found`で毎回失敗する既知のハマりどころ)
- [ ] `node .claude/mcp/web_search_cli.js "テストクエリ"`をリポジトリルートで実行し、出典URL付きの結果が返ることを確認する
- [ ] Claude Codeを完全終了→再起動してから(新しい会話を始めるだけでは`.mcp.json`が再読み込みされないことがある)、`/mcp`で`web-search`が`connected`になっていることを確認する

## 3. よくあるハマりどころ

| 症状 | 原因 | 対処 |
|---|---|---|
| `web-search`が`/mcp`に出てこない、繋がらない | `.mcp.json`の`args`が`${CLAUDE_PROJECT_DIR}/...`のままで、その環境では変数展開が効いていない | 相対パス(`.claude/mcp/web_search_server.js`)に変更する |
| `[web_search error] ... model_not_found` | `.env`の`OPENAI_SEARCH_MODEL`にAPIキーを書いてしまっている | `OPENAI_SEARCH_MODEL`には有効なモデル名のみを書く(既定値`gpt-5.6-luna`) |
| ネイティブ`WebSearch`は動くのに中身が空虚・作文っぽい | DeepSeek等がAnthropicのネイティブ`web_search`を実装していないため、それらしい文章を生成しているだけ | 想定内の挙動。`web-search`(独自実装)が使われているか確認する。UIで「web-search: web searchを使用しました」のようにサーバー名付きで表示されていれば独自実装が発火している |
| `researcher`サブエージェントが検索してくれない | サブエージェントはMCPツールに構造的にアクセスできない([anthropics/claude-code#25200](https://github.com/anthropics/claude-code/issues/25200)) | `claude-content-platform`(`article-workflow` 0.5.1以降)が対応済み。`.claude/mcp/web_search_cli.js`をBash経由で呼ぶフォールバックが`researcher.md`に入っている |

## 4. 動作確認コマンド

```bash
# CLI単体テスト(サブエージェント経路)
node .claude/mcp/web_search_cli.js "検索クエリ"

# MCPサーバーのハンドシェイク確認
printf '%s\n' \
'{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}' \
'{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}' \
| node .claude/mcp/web_search_server.js
```

`tools/list`の結果に`web_search`が含まれていればサーバー自体は正常。
