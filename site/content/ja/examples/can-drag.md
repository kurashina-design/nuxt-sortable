---
title: "ドラッグできない項目"
description: "完了したタスクのように、つかめない項目を作ります。"
demo: can-drag
category: control
order: 1
uses: ["can-drag"]
---

## しくみ

- `can-drag` は `{ item, index }` を受け取ります。`false` を返すと、その項目はドラッグできません。
- ほかの項目は、その前後にドロップできます。そのため、その項目の位置は変わることがあります。
- 位置を固定したい項目は、リストの外に描画してください。[固定する項目](/ja/examples/pinned)を見てください。
