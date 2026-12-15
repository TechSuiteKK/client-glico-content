#!/usr/bin/env python3
"""静的HTMLフォルダに「選択→コメント→対応済みチェック」機能を組み込む。

使い方:  python3 -I install.py <HTMLフォルダ>
やること（冪等）:
  - comments.js / history.html / api/comments.js / api/history.js / tools/snapshot.mjs をコピー
  - 各 *.html の </body> 直前に <script src="comments.js" defer></script> を挿入
  - package.json（@vercel/blob）/ .vercelignore を無ければ作成
  - vercel.json に X-Robots-Tag: noindex を追加（既存設定は保持）
トークン・環境変数は一切書かない。
"""
import json, re, shutil, sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets"
TAG = '<script src="comments.js" defer></script>'


def main(target):
    t = Path(target).resolve()
    if not t.is_dir():
        sys.exit(f"フォルダがありません: {t}")
    (t / "api").mkdir(exist_ok=True)
    shutil.copy(ASSETS / "comments.js", t / "comments.js")
    shutil.copy(ASSETS / "api" / "history.js", t / "api" / "history.js")
    pages = sorted(p.name for p in t.glob("*.html") if p.name != "history.html")
    bad = [p for p in pages if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,60}\.html", p)]
    if bad:
        print("注意：英小文字・数字・-_ 以外のファイル名はコメント対象外になります:", ", ".join(bad))
    api = (ASSETS / "api" / "comments.js").read_text(encoding="utf-8").replace("__PAGES__", ",".join(p for p in pages if p not in bad))
    (t / "api" / "comments.js").write_text(api, encoding="utf-8")
    shutil.copy(ASSETS / "history.html", t / "history.html")
    (t / "tools").mkdir(exist_ok=True)
    for f in ("snapshot.mjs", "backup.mjs"):
        shutil.copy(ASSETS / "tools" / f, t / "tools" / f)

    n = 0
    for p in sorted(t.glob("*.html")):
        s = p.read_text(encoding="utf-8")
        if "comments.js" in s or p.name == "history.html":
            continue
        if s.count("</body>") != 1:
            print(f"スキップ（</body>が1つではない）: {p.name}")
            continue
        p.write_text(s.replace("</body>", TAG + "\n</body>"), encoding="utf-8")
        n += 1

    pj = t / "package.json"
    if pj.exists():
        d = json.loads(pj.read_text(encoding="utf-8"))
    else:
        d = {"name": t.name.lower().replace(" ", "-"), "private": True}
    d["type"] = "module"
    d.setdefault("dependencies", {}).setdefault("@vercel/blob", "latest")
    pj.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")

    vi = t / ".vercelignore"
    have = vi.read_text().split() if vi.exists() else []
    vi.write_text("\n".join(have + [x for x in (".env*", "node_modules", "tools") if x not in have]) + "\n")

    vj = t / "vercel.json"
    v = json.loads(vj.read_text(encoding="utf-8")) if vj.exists() else {}
    hs = v.setdefault("headers", [])
    if not any("X-Robots-Tag" in json.dumps(h) for h in hs):
        hs.append({"source": "/(.*)", "headers": [{"key": "X-Robots-Tag", "value": "noindex, nofollow"}]})
    vj.write_text(json.dumps(v, ensure_ascii=False), encoding="utf-8")
    print(f"完了: {n}ページに組み込み。次は SKILL.md の「Blobストア作成→デプロイ」へ。")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
