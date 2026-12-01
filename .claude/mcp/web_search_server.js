#!/usr/bin/env node
// OpenAI Responses APIのweb_searchツールをMCP経由で公開するstdioサーバー。
//
// DeepSeek等、ネイティブのWeb検索機能を持たないモデルをClaude Codeのバックエンドに
// 使っている場合でも、このMCPサーバーをツールとして接続すれば検索が行える
// (MCPツールはモデル非依存で、どのバックエンドからも同じツール一覧として見える)。
// 依存ライブラリ無し(Node.js標準のみ)。追加インストールは不要、Node 18以上が必要。
//
// セットアップ: リポジトリルートの `.env` に OPENAI_API_KEY を設定するだけ(詳細はREADME.md参照)。
//
// 注意: Claude Codeのサブエージェント(Task/Agent経由で起動されるエージェント。
// article-workflow pluginの`researcher`等)はMCPツールに構造的にアクセスできない
// (Claude Code側の制約。CONTEXT.md参照)。サブエージェントから検索したい場合は
// このMCPサーバーではなく、同じディレクトリの web_search_cli.js をBash経由で使うこと。

const readline = require("readline");
const { webSearch, analyzeImage, generateImage } = require("./_web_search_core");

const TOOL_DEFINITIONS = [
  {
    name: "web_search",
    description:
      "Web検索を行い、本文の回答と出典URLの一覧を返す。記事執筆で最新情報の確認や出典の明記が必要なときに使う。",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "検索したい内容(自然文でよい)。" },
      },
      required: ["query"],
    },
  },
  {
    name: "generate_image",
    description:
      "AI画像を生成してファイルに保存する(OpenAI gpt-image-2)。記事のアイキャッチ・挿絵・素材作成などに使う。品質は既定で high(文字崩れ対策)。",
    inputSchema: {
      type: "object",
      properties: {
        prompt: { type: "string", description: "生成したい画像の説明(日本語でOK)。" },
        outputPath: { type: "string", description: "保存先のファイルパス(省略時は作業フォルダに generated_image.png)。" },
        size: { type: "string", enum: ["1024x1024", "1024x1536", "1536x1024"], description: "サイズ(既定 1024x1024)。" },
        quality: { type: "string", enum: ["low", "medium", "high"], description: "品質(既定 high)。" },
      },
      required: ["prompt"],
    },
  },
  {
    name: "analyze_image",
    description:
      "画像ファイルを分析して内容をテキストで報告する。スクリーンショット・デザイン・図表の読み取りに使う。",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "画像ファイルの絶対パス(例: C:/Users/xxx/image.png)" },
      },
      required: ["path"],
    },
  },
];

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

async function handle(msg) {
  switch (msg.method) {
    case "initialize":
      return {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "web-search", version: "1.0.0" },
      };
    case "ping":
      return {};
    case "tools/list":
      return { tools: TOOL_DEFINITIONS };
    case "tools/call": {
      const name = msg.params?.name;
      const args = msg.params?.arguments || {};
      if (name === "web_search") {
        const query = String(args?.query || "").trim();
        if (!query) throw new Error("query が空です。検索クエリを指定してください。");
        const text = await webSearch(query);
        return { content: [{ type: "text", text }], isError: false };
      }
      if (name === "generate_image") {
        const prompt = String(args?.prompt || "").trim();
        if (!prompt) throw new Error("prompt が空です。生成したい画像の説明を指定してください。");
        const text = await generateImage({
          prompt,
          outputPath: args?.outputPath,
          size: args?.size,
          quality: args?.quality,
        });
        return { content: [{ type: "text", text }], isError: false };
      }
      if (name === "analyze_image") {
        const p = String(args?.path || "").trim();
        if (!p) throw new Error("path が空です。画像ファイルのパスを指定してください。");
        const text = await analyzeImage(p);
        return { content: [{ type: "text", text }], isError: false };
      }
      throw new Error(`unknown tool: ${name}`);
    }
    default:
      throw new Error(`unknown method: ${msg.method}`);
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", async (line) => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return;
  }
  if (msg.id === undefined) return;
  try {
    const result = await handle(msg);
    send({ jsonrpc: "2.0", id: msg.id, result });
  } catch (e) {
    send({ jsonrpc: "2.0", id: msg.id, error: { code: -32603, message: String(e?.message || e) } });
  }
});
