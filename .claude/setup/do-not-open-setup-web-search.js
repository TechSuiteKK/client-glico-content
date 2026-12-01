#!/usr/bin/env node
// Web検索機能(.claude/mcp/)のセットアップスクリプト。
//
// .env(未作成なら.env.exampleからコピー)と、
// .claude/settings.local.json(web-searchの利用許可)を用意する。
// 実際のAPIキーの入力だけは自動化できないため、実行後に.envを編集すること。
//
// リポジトリ直下に setup-web-search.bat と並べて置くと、非エンジニアが
// 誤ってこちらの.jsを直接ダブルクリックしてしまう(Windowsでは実行されず
// 「アプリの選択」ダイアログが出るだけで原因が伝わりにくい)ため、
// .claude/setup/ に隠し、ファイル名にも警告を入れている。
// 通常は setup-web-search.bat がこのファイルを呼び出す。
// Mac/Linuxで直接実行する場合: node .claude/setup/do-not-open-setup-web-search.js
// 依存ライブラリ無し(Node.js標準のみ)。何度実行しても安全(冪等)。

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..", "..");
const ENV_PATH = path.join(ROOT, ".env");
const ENV_EXAMPLE_PATH = path.join(ROOT, ".env.example");
const SETTINGS_LOCAL_PATH = path.join(ROOT, ".claude", "settings.local.json");

function setupEnv() {
  if (fs.existsSync(ENV_PATH)) {
    console.log("✓ .env は既に存在します(スキップ)");
    return;
  }
  if (!fs.existsSync(ENV_EXAMPLE_PATH)) {
    console.log("✗ .env.example が見つかりません。手動で .env を作成してください。");
    return;
  }
  fs.copyFileSync(ENV_EXAMPLE_PATH, ENV_PATH);
  console.log("✓ .env.example から .env を作成しました。");
}

function pushUnique(arr, item) {
  if (!Array.isArray(arr)) arr = [];
  if (!arr.includes(item)) arr.push(item);
  return arr;
}

function setupSettingsLocal() {
  let settings = {};
  if (fs.existsSync(SETTINGS_LOCAL_PATH)) {
    try {
      settings = JSON.parse(fs.readFileSync(SETTINGS_LOCAL_PATH, "utf-8"));
    } catch {
      console.log("✗ 既存の .claude/settings.local.json を読み込めませんでした(JSON構文エラー)。手動で確認してください。");
      return;
    }
  }

  settings.enabledMcpjsonServers = pushUnique(settings.enabledMcpjsonServers, "web-search");
  settings.permissions = settings.permissions || {};
  settings.permissions.allow = pushUnique(settings.permissions.allow, "mcp__web-search__*");

  fs.mkdirSync(path.dirname(SETTINGS_LOCAL_PATH), { recursive: true });
  fs.writeFileSync(SETTINGS_LOCAL_PATH, JSON.stringify(settings, null, 2) + "\n", "utf-8");
  console.log("✓ .claude/settings.local.json に web-search の利用許可を設定しました。");
}

function main() {
  console.log("Web検索機能のセットアップを開始します...\n");
  setupEnv();
  setupSettingsLocal();
  console.log("\n次の手順:");
  console.log("1. .env を開き、OPENAI_API_KEY に実際のAPIキーを設定して保存する");
  console.log("2. Claude Codeを完全に終了してから再起動する");
  console.log("3. /mcp で web-search が connected になっているか確認する");
}

main();
