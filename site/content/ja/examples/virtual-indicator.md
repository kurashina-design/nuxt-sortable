---
title: "ドロップ位置の表示を変える"
description: "ドラッグした行が落ちる位置を示す線を、自分のデザインに置き換えます。"
demo: virtual-indicator
category: virtual
order: 3
uses: ["#indicator"]
---

## しくみ

- `indicator` スロットは、ポインターの下の行の中に描画され、`edge`（`"before"` か `"after"`）を受け取ります。
- その辺に合わせて、絶対位置で置いてください。行はもう `position: absolute` です。
- ドロップしても順番が変わらないときは、表示しません。

`<SortableList>` も同じ API にするためにこのスロットを受け付けますが、使いません。そちらでは項目がその場で動きます。
