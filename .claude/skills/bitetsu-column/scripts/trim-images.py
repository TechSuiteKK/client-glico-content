#!/usr/bin/env python3
"""生成画像の上下にできた余白（絵や文字のない背景だけの帯）を切り取る。

使い方（リポジトリ直下で実行）:
    python3 .claude/skills/bitetsu-column/scripts/trim-images.py <画像> [<画像> ...] [--pad 40]

- 上下だけを切る（左右は切らない）。切ったあとの上下に --pad px（既定40px）の余白を残す。
- 背景だけの行 = 行の中で、その行の代表色（中央値）から大きく外れる画素がほとんどない行。
  グラデーション背景でも、絵・文字・装飾がある行は残る。
- 上書き保存する（JPEGは品質85）。切った結果のサイズを表示するので、HTMLの width/height を合わせる。
- 依存: Pillow のみ（numpy 不要）。
"""

import argparse
import sys
from statistics import median

from PIL import Image

DIFF = 20          # 代表色からこれ以上離れた画素を「絵がある」とみなす（0-255）
MIN_RATIO = 0.003  # 行の中で絵がある画素の割合がこれを超えたら「絵のある行」
STEP = 4           # 中央値・比率の計算に使う列の間引き（4なら1/4の列を見る）


def content_rows(im: Image.Image) -> list[bool]:
    w, h = im.size
    px = im.load()
    cols = range(0, w, STEP)
    n = len(cols)
    rows = []
    for y in range(h):
        line = [px[x, y] for x in cols]
        mr = median(p[0] for p in line)
        mg = median(p[1] for p in line)
        mb = median(p[2] for p in line)
        hit = 0
        for r, g, b in line:
            if abs(r - mr) > DIFF or abs(g - mg) > DIFF or abs(b - mb) > DIFF:
                hit += 1
        rows.append((hit / n) > MIN_RATIO)
    return rows


def trim(path: str, pad: int) -> str:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    rows = content_rows(im)
    idx = [i for i, v in enumerate(rows) if v]
    if not idx:
        return f"{path}: 絵のある行が見つからないため変更なし ({w}x{h})"
    top = max(0, idx[0] - pad)
    bottom = min(h, idx[-1] + 1 + pad)
    if top == 0 and bottom == h:
        return f"{path}: 余白なし ({w}x{h})"
    im.crop((0, top, w, bottom)).save(path, quality=85, optimize=True, progressive=True)
    return f"{path}: {w}x{h} → {w}x{bottom - top}（上 {top}px・下 {h - bottom}px を削除）"


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("images", nargs="+")
    ap.add_argument("--pad", type=int, default=40)
    args = ap.parse_args()
    for p in args.images:
        print(trim(p, args.pad))
    return 0


if __name__ == "__main__":
    sys.exit(main())
