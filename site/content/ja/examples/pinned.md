---
title: "固定する項目"
description: "ピン留めした項目はいつも先頭にあります。並べ替えられるのは、ほかの項目だけです。"
demo: pinned
category: control
order: 2
uses: ["v-model", "computed"]
---

## しくみ

- ピン留めした項目は、`<SortableList>` の上に普通のリストとして描画します。
- 並べ替える部分には、書き込みのできる `computed` をつなぎます。その setter で、並べ替えた項目の前にピン留めした項目を戻します。
- 全体の配列（`notes`）では、ピン留めした項目がいつも先頭にあります。
