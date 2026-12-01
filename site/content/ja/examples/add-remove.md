---
title: "項目の追加と削除"
description: "配列は自由に変えられます。リストはそれに合わせて変わり、ドラッグも使えます。"
demo: add-remove
category: state
order: 3
uses: ["v-model", "get-key", "ignore"]
---

## しくみ

- 項目の追加と削除は、新しい配列を代入しても、配列を直接変えても動きます。
- 新しい項目には、重ならない新しいキーが要ります。ここではカウンターで id を付けています。
- `ignore="button"` で、削除のボタンをクリックできるようにしています。
