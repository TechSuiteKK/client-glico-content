#!/usr/bin/env python3
"""生成画像の上下にできた余白（絵や文字のない背景だけの帯）を切り取る。

使い方（リポジトリ直下で実行）:
    python3 .claude/skills/bitetsu-column/scripts/trim-images.py <画像> [<画像> ...] [--pad 40]

- 上下だけを切る（左右は切らない）。切ったあとの上下に --pad px（既定40px）の余白を残す。
- 背景だけの行 = 行の中で、その行の代表色（中央値）から大きく外れる画素がほとんどない行。
  グラデーション背景でも、絵・文字・装飾がある行は残る。
- 上書き保存する（JPEGは品質85）。切った結果のサイズを表示するので、HTMLの width/height を合わせる。
- 依存: Pillow, numpy
"""

import argparse
import sys

import numpy as np
from PIL import Image

DIFF = 20          # 代表色からこれ以上離れた画素を「絵がある」とみなす（0-255）
MIN_RATIO = 0.003  # 行の中で絵がある画素の割合がこれを超えたら「絵のある行」


def content_rows(arr: np.ndarray) -> np.ndarray:
    median = np.median(arr, axis=1, keepdims=True)
    diff = np.abs(arr - median).max(axis=2)
    return (diff > DIFF).mean(axis=1) > MIN_RATIO


def trim(path: str, pad: int) -> str:
    im = Image.open(path).convert("RGB")
    w, h = im.size
    rows = content_rows(np.asarray(im, dtype=np.int16))
    idx = np.where(rows)[0]
    if idx.size == 0:
        return f"{path}: 絵のある行が見つからないため変更なし ({w}x{h})"
    top = max(0, int(idx[0]) - pad)
    bottom = min(h, int(idx[-1]) + 1 + pad)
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
