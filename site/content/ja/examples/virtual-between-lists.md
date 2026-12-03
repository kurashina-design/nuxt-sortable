---
title: "仮想リスト：リストをまたぐ"
description: "1,000 件のバックログからスプリントを組みます。どちらのリストも仮想リストで、同じ group です。"
demo: virtual-between-lists
category: virtual
order: 6
uses: ["group", "list-id", "@receive"]
---

## しくみ

- `<SortableList>` と同じ props とイベントを使います：`group`、`list-id`、`clone`、`can-drop`、`receive`、`send`。[リストをまたぐ移動](/ja/examples/between-lists)を見てください。
- 落ちる位置の線は、ポインターの下のリストに出ます。ほかのリストから来た項目でも同じです。ドラッグ中に行は動きません。
- ポインターがリストの端に近づくと、そのリストが自動でスクロールします。長いリストのどこにでも落とせます。
- 最後の行の下の空いたところに落とすと、項目は最後に入ります。空のリストでは、最初の項目になります。
- `<SortableVirtualList>` が項目をやり取りできるのは、ほかの `<SortableVirtualList>` だけです。`<SortableList>` とはやり取りできません。
