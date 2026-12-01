---
title: "横並びのリスト"
description: "タブやタグを1行に並べます。axis を horizontal にします。"
demo: horizontal
category: basics
order: 3
uses: ["axis"]
---

## しくみ

- `axis="horizontal"` で、項目が左から右に並んでいることをエンジンに伝えます。
- レイアウトはあなたが決めます。ここでは flex の1行にして、はみ出したら横にスクロールします。
- タブの名前は重ならないので、`get-key` は文字列そのものを返しています。
