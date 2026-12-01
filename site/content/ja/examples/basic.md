---
title: 基本のリスト
description: いちばん小さな使い方です。配列を v-model でつなぎ、どの項目でもドラッグできます。
demo: basic
category: basics
order: 1
uses: [v-model, get-key, "@reorder"]
---

## しくみ

- `v-model` に配列を渡します。ドロップすると、モジュールは**並べ替えた配列のコピー**を代入します。そのため `ref`、`defineModel()`、Pinia の状態のどれでも更新されます。
- `get-key` は、各項目を見分ける変わらない値を返します。`v-for` のキーに使われます。インデックスは使わないでください。
- `@reorder` は、順番が変わったときだけ発生し、`{ item, oldIndex, newIndex }` を受け取ります。
- 項目のどこをつかんでもドラッグできます。ハンドルでだけつかみたいときは、[ハンドル](/ja/examples/handle)を見てください。
