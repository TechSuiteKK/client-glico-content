"use strict";

// OpenAI Responses APIのweb_searchを呼び出す共通ロジック。
//
// web_search_server.js(MCP経由、メインの会話向け)と
// web_search_cli.js(Bash経由、サブエージェント向け)の両方から使われる。
// 依存ライブラリ無し(Node.js標準のみ、Node 18以上が必要。fetchを使うため)。

const fs = require("fs");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "..", "..");
const OPENAI_RESPONSES_URL = "https://api.openai.com/v1/responses";
const DEFAULT_MODEL = "gpt-5.6-luna";

function loadDotenv(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, "utf-8").split("\n");
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || !line.includes("=")) continue;
    const idx = line.indexOf("=");
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    if (key && !(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadDotenv(path.join(REPO_ROOT, ".env"));

async function webSearch(query) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return "[web_search error] OPENAI_API_KEY が設定されていません。.env に追記してください。";
  }

  const model = process.env.OPENAI_SEARCH_MODEL || DEFAULT_MODEL;
  const body = {
    model,
    input:
      "Web検索を行い、次のクエリについて最新かつ正確な情報を調べてください。" +
      "検索結果に基づく事実のみを述べ、参照した情報源を明確にしてください。\n\n" +
      `クエリ: ${query}`,
    tools: [{ type: "web_search" }],
    tool_choice: "required",
  };

  let resp;
  try {
    resp = await fetch(OPENAI_RESPONSES_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch (e) {
    return `[web_search error] OpenAI APIに接続できませんでした: ${String(e.message || e)}`;
  }

  let data;
  try {
    data = await resp.json();
  } catch {
    return `[web_search error] OpenAI APIのレスポンスを解釈できませんでした (status=${resp.status})`;
  }

  if (!resp.ok) {
    return `[web_search error] OpenAI APIが${resp.status}を返しました: ${JSON.stringify(data).slice(0, 500)}`;
  }

  return formatResponse(data);
}

function formatResponse(data) {
  const outputs = data?.output || [];
  for (const item of outputs) {
    if (item?.type !== "message") continue;
    for (const content of item.content || []) {
      if (content?.type !== "output_text") continue;
      const text = content.text || "";
      const seen = new Set();
      const citations = [];
      for (const annotation of content.annotations || []) {
        if (annotation?.type !== "url_citation") continue;
        const url = annotation.url;
        if (!url || seen.has(url)) continue;
        seen.add(url);
        const title = annotation.title || url;
        citations.push(`- [${title}](${url})`);
      }
      if (citations.length > 0) {
        return `${text}\n\n出典:\n${citations.join("\n")}`;
      }
      return text;
    }
  }
  return "[web_search error] 検索結果を取得できませんでした(想定外のレスポンス形式)。";
}

// ---------- 画像分析 (OpenAI Vision / chat completions) ----------
const OPENAI_CHAT_URL = "https://api.openai.com/v1/chat/completions";
const OPENAI_IMAGES_URL = "https://api.openai.com/v1/images/generations";

function mimeFor(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".bmp": "image/bmp",
  };
  return map[ext] || "image/png";
}

// 画像ファイルを分析して日本語でテキスト報告する
async function analyzeImage(filePath) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return "[analyze_image error] OPENAI_API_KEY が設定されていません。.env に追記してください。";
  }

  let data;
  try {
    data = fs.readFileSync(filePath);
  } catch (e) {
    return `[analyze_image error] 画像ファイルを開けません: ${filePath} (${String(e.message || e)})`;
  }

  const mediaType = mimeFor(filePath);
  const b64 = data.toString("base64");
  const model = process.env.OPENAI_VISION_MODEL || "gpt-5.6-luna";
  const prompt =
    "この画像を詳しく分析してください。画像内の文字・数値・表・レイアウト・重要な要素・状態を" +
    "すべて読み取り、できるだけ詳細に日本語でテキスト報告してください。";

  const body = {
    model,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: prompt },
          { type: "image_url", image_url: { url: `data:${mediaType};base64,${b64}`, detail: "high" } },
        ],
      },
    ],
    max_completion_tokens: 128000,
  };

  let resp;
  try {
    resp = await fetch(OPENAI_CHAT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
  } catch (e) {
    return `[analyze_image error] 画像分析APIへの接続に失敗しました: ${String(e.message || e)}`;
  }

  let json;
  try {
    json = await resp.json();
  } catch {
    return `[analyze_image error] 画像分析APIのレスポンスを解釈できませんでした (status=${resp.status})`;
  }

  if (!resp.ok) {
    return `[analyze_image error] 画像分析API失敗 (status=${resp.status}): ${JSON.stringify(json).slice(0, 500)}`;
  }

  const text = json?.choices?.[0]?.message?.content || "";
  return `[画像分析結果]\n${text || "(画像分析結果が空でした)"}`;
}

// OpenAI Images API（gpt-image-2）で画像を生成し、ファイル保存（quality既定は high＝文字崩れ対策）
async function generateImage({ prompt, outputPath, size = "1024x1024", quality = "high" }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return "[generate_image error] OPENAI_API_KEY が設定されていません。.env に追記してください。";
  }

  const body = {
    model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
    prompt,
    n: 1,
    size,
    quality,
    output_format: "png",
  };

  let resp;
  try {
    resp = await fetch(OPENAI_IMAGES_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify(body),
    });
  } catch (e) {
    return `[generate_image error] 画像生成APIへの接続に失敗しました: ${String(e.message || e)}`;
  }

  let json;
  try {
    json = await resp.json();
  } catch {
    return `[generate_image error] 画像生成APIのレスポンスを解釈できませんでした (status=${resp.status})`;
  }

  if (!resp.ok) {
    return `[generate_image error] 画像生成API失敗 (status=${resp.status}): ${JSON.stringify(json).slice(0, 500)}`;
  }

  const b64 = json?.data?.[0]?.b64_json;
  if (!b64) {
    return "[generate_image error] 画像生成APIが画像を返しませんでした。";
  }

  const target = outputPath || path.join(process.cwd(), "generated_image.png");
  try {
    fs.writeFileSync(target, Buffer.from(b64, "base64"));
  } catch (e) {
    return `[generate_image error] 画像ファイルを保存できません: ${target} (${String(e.message || e)})`;
  }

  return `[画像生成完了]\n保存先: ${target}`;
}

module.exports = { webSearch, analyzeImage, generateImage };
