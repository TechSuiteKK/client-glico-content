#!/usr/bin/env node
// 先方指摘対応ヘルパー: Googleドキュメントの「提案（suggestions）」と「コメント」を確認・反映する。
//
// 依存: gws CLI（@googleworkspace/cli・npm グローバル）と Node 18+（fetch を使用）
//
// Usage:
//   node delivery-review.js list <documentId|URL>    提案・コメントを一覧表示
//   node delivery-review.js apply <documentId|URL>   提案の内容を本文に反映（通常編集として適用）
//
// 注意:
//   - 提案の「承認・拒否」は Google Docs API が提供していないため、apply で本文へ反映したあとの
//     クリーンアップ（提案を消す）は GoogleドキュメントのUI（「提案をすべて受け入れる」）で行う。

const { execSync } = require("child_process");

function docIdFrom(input) {
  const s = String(input).trim();
  const m = s.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (m) return m[1];
  if (/^[a-zA-Z0-9_-]{20,}$/.test(s)) return s;
  throw new Error(`ドキュメントIDを認識できません: ${input}`);
}

function gws(args) {
  return execSync(`gws ${args}`, {
    encoding: "utf8",
    shell: "C:/Program Files/Git/bin/bash.exe", // シングルクォートのJSONを正しく渡すため
    env: { ...process.env, GOOGLE_WORKSPACE_CLI_LOG: "error" },
    maxBuffer: 128 * 1024 * 1024,
  });
}

// ---------- 取得 ----------

function fetchDoc(docId) {
  const out = gws(
    `docs documents get --params '${JSON.stringify({ documentId: docId, suggestionsViewMode: "SUGGESTIONS_INLINE" })}' --format json`
  );
  return JSON.parse(out);
}

function fetchComments(docId) {
  try {
    const out = gws(
      `drive comments list --params '${JSON.stringify({ fileId: docId, fields: "comments(content,author(displayName),createdTime,quotedFileContent),nextPageToken" })}' --format json`
    );
    return JSON.parse(out).comments || [];
  } catch {
    return []; // コメント取得不可でも致命的ではない
  }
}

// 提案を「段落 + 挿入/削除」の形で収集
function collectSuggestions(doc) {
  const map = new Map((doc.suggestions || []).map((s) => [s.suggestionId, s]));
  const items = [];
  for (const el of doc.body?.content || []) {
    const para = el.paragraph;
    if (!para) continue;
    const paraText = (para.elements || [])
      .map((pe) => pe.textRun?.content || "")
      .join("");
    for (const pe of para.elements || []) {
      const tr = pe.textRun;
      if (!tr) continue;
      for (const id of tr.suggestedInsertionIds || []) {
        const s = map.get(id);
        items.push({
          kind: "insert",
          paragraph: paraText,
          at: pe.startIndex,
          insertText: s?.insertText?.text ?? "(取得不可)",
        });
      }
      for (const id of tr.suggestedDeletionIds || []) {
        const s = map.get(id);
        const range = s?.deleteContentRange?.range;
        items.push({
          kind: "delete",
          paragraph: paraText,
          at: pe.startIndex,
          deleteRange: range ? `${range.startIndex}-${range.endIndex}` : null,
          deletedText: tr.content || "",
        });
      }
    }
  }
  return items;
}

function paragraphTexts(doc) {
  const texts = [];
  for (const el of doc.body?.content || []) {
    if (el.paragraph) {
      texts.push((el.paragraph.elements || []).map((pe) => pe.textRun?.content || "").join(""));
    }
  }
  return texts;
}

// ---------- コマンド ----------

function cmdList(docId) {
  const doc = fetchDoc(docId);
  const items = collectSuggestions(doc);
  const comments = fetchComments(docId);

  console.log("=".repeat(60));
  console.log(`📄 ドキュメント: ${doc.title || docId}`);
  console.log(`提案: ${items.length}件 / コメント: ${comments.length}件`);
  console.log("=".repeat(60));

  if (!items.length && !comments.length) {
    console.log("提案・コメントはありません。");
    return;
  }

  if (items.length) {
    console.log("\n【提案（修正モード）】");
    items.forEach((it, i) => {
      console.log(`\n${i + 1}. ${it.kind === "insert" ? "🟢 挿入提案" : "🔴 削除提案"}`);
      if (it.kind === "insert") {
        console.log(`   挿入内容: ${JSON.stringify(it.insertText)}`);
      } else {
        console.log(`   削除するテキスト: ${JSON.stringify(it.deletedText)}`);
      }
      console.log(`   対象段落: ${JSON.stringify(it.paragraph.substring(0, 80))}${it.paragraph.length > 80 ? "…" : ""}`);
    });
  }

  if (comments.length) {
    console.log("\n【コメント（指摘メモ）】");
    comments.forEach((c, i) => {
      const author = c.author?.displayName || "不明";
      const time = c.createdTime || "";
      console.log(`\n${i + 1}. ${author} (${time})`);
      if (c.quotedFileContent?.content) {
        console.log(`   対象テキスト: ${JSON.stringify(c.quotedFileContent.content.substring(0, 80))}`);
      }
      console.log(`   コメント: ${c.content}`);
    });
  }

  console.log("\n→ 反映する場合: node delivery-review.js apply <ドキュメントID>");
}

function cmdApply(docId) {
  const doc = fetchDoc(docId);
  const items = collectSuggestions(doc);
  if (!items.length) {
    console.log("提案はありません。");
    return;
  }

  // 後ろのインデックスから順に適用（インデックスずれ防止）
  const sorted = [...items].sort((a, b) => b.at - a.at);
  const requests = [];
  for (const it of sorted) {
    if (it.kind === "insert" && it.insertText && it.insertText !== "(取得不可)") {
      requests.push({
        insertText: { location: { index: it.at }, text: it.insertText },
      });
    } else if (it.kind === "delete" && it.deleteRange) {
      const [start, end] = it.deleteRange.split("-").map(Number);
      if (Number.isFinite(start) && Number.isFinite(end)) {
        requests.push({
          deleteContentRange: { range: { startIndex: start, endIndex: end } },
        });
      }
    }
  }
  if (!requests.length) {
    console.log("適用できる提案がありません（挿入位置・削除範囲を特定できず）。");
    return;
  }

  const out = gws(
    `docs documents batchUpdate --params '${JSON.stringify({ documentId: docId })}' --json '${JSON.stringify({ requests })}' --format json`
  );
  const res = JSON.parse(out);
  const applied = res.replies ? res.replies.length : requests.length;
  console.log(`✅ 提案${requests.length}件を本文に反映しました（${applied}件処理）。`);
  console.log("\n※ ドキュメントには提案が残っています。クリーンアップは:");
  console.log("   Googleドキュメントを開いて『提案をすべて受け入れる』をクリックしてください。");
  console.log("   （Google Docs APIは提案の承認・拒否を提供していないため、この操作だけはUIで行う必要があります）");
}

// ---------- main ----------

(async () => {
  const [cmd, input] = process.argv.slice(2);
  if (!cmd || !input) {
    console.log("Usage: node delivery-review.js <list|apply> <documentId|URL>");
    process.exit(1);
  }
  let docId;
  try {
    docId = docIdFrom(input);
  } catch (e) {
    console.log(`✗ ${e.message}`);
    process.exit(1);
  }
  try {
    if (cmd === "list") cmdList(docId);
    else if (cmd === "apply") cmdApply(docId);
    else {
      console.log(`不明なコマンド: ${cmd}`);
      console.log("Usage: node delivery-review.js <list|apply> <documentId|URL>");
      process.exit(1);
    }
  } catch (e) {
    console.log(`✗ エラー: ${e.message}`);
    process.exit(1);
  }
})();
