#!/usr/bin/env node
// web_searchをコマンドラインから直接呼び出すCLIラッパー。
//
// Claude Codeのサブエージェント(article-workflow pluginの`researcher`等)は
// MCPツールに構造的にアクセスできないため、Bashツール経由でこのスクリプトを
// 呼び出すことで検索を行う(ネイティブのWebSearchツールが使えない場合の代替)。
// 依存ライブラリ無し(Node.js標準のみ)。追加インストールは不要、Node 18以上が必要。
//
// 使い方: node web_search_cli.js "検索したいクエリ"

const { webSearch } = require("./_web_search_core");

async function main() {
  const query = process.argv[2];
  if (!query || process.argv.length !== 3) {
    console.error('使い方: node web_search_cli.js "検索クエリ"');
    process.exitCode = 1;
    return;
  }
  const result = await webSearch(query);
  console.log(result);
}

main();
