---
title: "リストをまたぐ移動"
description: "列の間でカードをやり取りするボードです。それぞれの列は自分の配列を持ちます。"
demo: between-lists
category: lists
order: 1
uses: ["group", "list-id", "can-drop", "@receive"]
---

## しくみ

- 同じ `group` のリストは、項目をやり取りします。カードをほかの列にドラッグしてください。
- それぞれの列は、自分の `v-model` の配列を持ちます。ドロップすると、カードが一方の配列から消えて、もう一方の配列に入り、Vue が両方を描画し直します。
- カードを受け取った列は `receive` を、カードが出ていった列は `send` を出します。どちらも `{ item, from, to, oldIndex, newIndex }` を渡します。`from` と `to` は `{ id, element }` で、`id` は `list-id` です。
- 保存するときは `receive` を使います。1 回のドロップで 1 回だけ呼ばれます。1 つの列の中での移動では、これまでどおり `reorder` が出ます。
- `can-drop` は、ほかのリストからの項目を受け入れるかどうかを決めます。ここでは「Done」は「Doing」からのカードだけを受け入れます。
- 空のリストには高さを付けてください（ここでは `min-h-24`）。高さがないと、落とす場所がありません。

`<SortableVirtualList>` でも同じように使えます。落ちる位置の線は、ポインターの下のリストに出ます。`<SortableList>` と `<SortableVirtualList>` の間では、項目はやり取りできません。
