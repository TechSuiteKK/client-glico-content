#!/usr/bin/env python3
"""コラム記事を先方確認用モック（glico-mockup-html.vercel.app）の「読みもの」配下に組み込む。

使い方（リポジトリ直下で）:
  python3 -I .claude/skills/bitetsu-column/scripts/build-mockup.py <モックのフォルダ> [案件フォルダ]
  既定の案件フォルダ: projects/2026-12_毎日ビテツ

モックのフォルダは、Vercel の最新本番デプロイのソース一式（with-bitetsu-corner.html などがある場所）。
やること（何度実行しても同じ結果）:
  - articles/NN_<キーワード>.html → column-NN.html（記事01だけは既存の column-iron-checklist.html を使う）
  - 記事内のリンク・画像パスをモックに合わせる（読みもの＝with-bitetsu-corner.html、画像＝img/column/）
  - articles/img/ の画像 → img/column/（記事01の画像は既存の img/column/title.jpg・h2-N.jpg を使う）
  - articles/index.html の一覧カードを with-bitetsu-corner.html に反映（リンク先をモックのファイル名に）
  - 最後に review-comments-vercel の install.py を実行（コメント対象ページ一覧の更新・scriptタグ挿入）
"""
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]


def page_name(nn):
    return "column-iron-checklist.html" if nn == "01" else f"column-{nn}.html"


def fix_article(s):
    s = s.replace('href="index.html"', 'href="with-bitetsu-corner.html"')
    s = re.sub(r'src="img/(\d\d_[a-z0-9-]+\.jpg)"', r'src="img/column/\1"', s)
    s = re.sub(r'src="img/(bitetsu-[a-z-]+\.(?:jpg|png))"', r'src="img/column/\1"', s)
    return s


def main(mock, proj):
    mock, A = Path(mock).resolve(), ROOT / proj / "articles"
    if not (mock / "with-bitetsu-corner.html").exists():
        sys.exit(f"with-bitetsu-corner.html がありません: {mock}")
    (mock / "img" / "column").mkdir(parents=True, exist_ok=True)
    for img in sorted((A / "img").iterdir()):
        if re.fullmatch(r"(0[2-9]|[1-9]\d)_[a-z0-9-]+\.jpg", img.name):
            shutil.copy(img, mock / "img" / "column" / img.name)
    for f in sorted(A.glob("[0-9][0-9]_*.html")):
        nn = f.name[:2]
        if nn == "01":
            continue  # 記事01は既存の column-iron-checklist.html（本文は同一）
        (mock / page_name(nn)).write_text(fix_article(f.read_text(encoding="utf-8")), encoding="utf-8")

    # 一覧カード（<div class="bl-item"> の行）だけを差し替える。それ以外の行はモックのまま
    cards = [l for l in (A / "index.html").read_text(encoding="utf-8").split("\n") if l.startswith('<div class="bl-item">')]
    cards = [re.sub(r'href="(\d\d)\.html"', lambda x: f'href="{page_name(x.group(1))}"', l) for l in cards]
    cards = [l.replace('src="img/01_title.jpg"', 'src="img/column/title.jpg"') for l in cards]
    cards = [re.sub(r'src="img/(\d\d_title\.jpg)"', r'src="img/column/\1"', l) for l in cards]
    corner_p = mock / "with-bitetsu-corner.html"
    L = corner_p.read_text(encoding="utf-8").split("\n")
    pos = [i for i, l in enumerate(L) if l.startswith('<div class="bl-item">')]
    if not cards or not pos or pos != list(range(pos[0], pos[-1] + 1)):
        sys.exit("一覧カード（bl-item の行）が見つからないか、連続していません")
    L[pos[0]: pos[-1] + 1] = cards
    corner_p.write_text("\n".join(L), encoding="utf-8")

    subprocess.run([sys.executable, "-I", str(ROOT / ".claude/skills/review-comments-vercel/scripts/install.py"), str(mock)], check=True)
    print("組み込み完了:", mock)


if __name__ == "__main__":
    if len(sys.argv) not in (2, 3):
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2] if len(sys.argv) == 3 else "projects/2026-12_毎日ビテツ")
