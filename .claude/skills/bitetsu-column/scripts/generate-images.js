#!/usr/bin/env node
// 記事用画像を OpenAI Images API（gpt-image-2）でまとめて生成し、JPEGで保存する。
//
// 使い方（リポジトリ直下で実行）:
//   node .claude/skills/bitetsu-column/scripts/generate-images.js <prompts.json> <出力フォルダ> [id ...]
//
// prompts.json の形式:
//   { "style": "全画像に共通で付ける指示",
//     "items": [ { "id": "01_title", "size": "1536x1024", "prompt": "..." }, ... ] }
//   → <出力フォルダ>/<id>.jpg に保存。id を指定するとその画像だけ作り直す。
//
// APIキーは .env の OPENAI_API_KEY を読む（環境変数があればそちらを優先）。
// クラウド環境（HTTPS_PROXY経由でキーが注入される）では、Node標準fetchがプロキシを
// 使うよう NODE_USE_ENV_PROXY=1 を付けて自分自身を起動し直す。
// 依存ライブラリ無し（Node.js 18以上。プロキシ経由は 22.21以上）。

"use strict";

const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

if ((process.env.HTTPS_PROXY || process.env.https_proxy) && !process.env.NODE_USE_ENV_PROXY) {
  const r = spawnSync(process.execPath, process.argv.slice(1), {
    stdio: "inherit",
    env: { ...process.env, NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1" },
  });
  process.exit(r.status ?? 1);
}

const REPO_ROOT = path.resolve(__dirname, "..", "..", "..", "..");
const IMAGES_URL = "https://api.openai.com/v1/images/generations";

function loadDotenv(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const raw of fs.readFileSync(filePath, "utf-8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const i = line.indexOf("=");
    const k = line.slice(0, i).trim();
    if (k && !(k in process.env)) process.env[k] = line.slice(i + 1).trim();
  }
}

async function generate(item, style, outDir, apiKey) {
  const started = Date.now();
  const body = {
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
    prompt: style ? `${item.prompt}\n${style}` : item.prompt,
    n: 1,
    size: item.size || "1536x1024",
    quality: item.quality || "high",
    output_format: "jpeg",
    output_compression: 85,
  };
  const resp = await fetch(IMAGES_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });
  const json = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(`status=${resp.status} ${JSON.stringify(json).slice(0, 300)}`);
  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) throw new Error("画像が返りませんでした");
  const target = path.join(outDir, `${item.id}.jpg`);
  fs.writeFileSync(target, Buffer.from(b64, "base64"));
  return `${item.id}: OK (${Math.round((Date.now() - started) / 1000)}s) → ${path.relative(REPO_ROOT, target)}`;
}

async function main() {
  const [promptsPath, outDir, ...ids] = process.argv.slice(2);
  if (!promptsPath || !outDir) {
    console.error("使い方: node generate-images.js <prompts.json> <出力フォルダ> [id ...]");
    process.exit(1);
  }
  loadDotenv(path.join(REPO_ROOT, ".env"));
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    console.error("OPENAI_API_KEY が設定されていません（.env を確認）。");
    process.exit(1);
  }
  const cfg = JSON.parse(fs.readFileSync(promptsPath, "utf-8"));
  const items = cfg.items.filter((it) => ids.length === 0 || ids.includes(it.id));
  if (items.length === 0) {
    console.error("対象の画像がありません（id を確認）。");
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const results = await Promise.allSettled(items.map((it) => generate(it, cfg.style, outDir, apiKey)));
  let failed = 0;
  results.forEach((r, i) => {
    if (r.status === "fulfilled") console.log(r.value);
    else {
      failed++;
      console.log(`${items[i].id}: 失敗 ${r.reason.message}`);
    }
  });
  process.exit(failed ? 1 : 0);
}

main();
