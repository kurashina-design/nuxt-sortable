---
title: "入力欄を持つ項目"
description: "ドラッグを始めずに、項目を編集し、チェックし、削除できます。"
demo: inputs
category: control
order: 3
uses: ["ignore"]
---

## しくみ

- `ignore` は CSS セレクターです。これに合う要素（またはその中）を押しても、ドラッグは始まりません。
- ここでは `ignore="input, button, label"` にして、入力、文字の選択、チェックボックス、ボタンが使えるようにしています。
- `item.text` を編集すると、配列の中のオブジェクトが直接変わります。順番はモジュールが扱います。
