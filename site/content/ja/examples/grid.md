---
title: "グリッド"
description: "写真の一覧のように、何行にも折り返すカードです。"
demo: grid
category: basics
order: 4
uses: ["columns", "gap", "keyboard"]
---

## しくみ

- `columns` で1行の項目数、`gap` で行と列の間隔（ピクセル）を指定します。この例では画面幅に合わせて列数が変わります。
- 配列は1次元のままです。縦グリッドでは、キーの左右で1項目、上下で1行動かします。
- スロットの `isActive` で、ドラッグ中のカードを目立たせています。

項目が数千件ある場合も、[仮想グリッド](/ja/examples/virtual-grid)で同じ `columns` と `gap` を使えます。
