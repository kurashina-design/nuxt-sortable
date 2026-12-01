---
title: "グリッド"
description: "写真の一覧のように、何行にも折り返すカードです。"
demo: grid
category: basics
order: 4
uses: ["isActive"]
---

## しくみ

- `axis` は指定しません。エンジンが実際のレイアウトに合わせるので、行をまたいで動かせます。
- 配列は1次元のままです。グリッドは CSS（`grid-cols-*`）だけで作っています。
- スロットの `isActive` で、ドラッグ中のカードを目立たせています。

項目が数千件あるときは、`<SortableVirtualList>` の `columns` を使ってください。[仮想グリッド](/ja/examples/virtual-grid)を見てください。
