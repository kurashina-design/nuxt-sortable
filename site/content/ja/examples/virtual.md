---
title: "仮想リスト：10,000 行"
description: "見えている行だけを描画します。端の近くまでドラッグすると、リストがスクロールします。"
demo: virtual
category: virtual
order: 1
uses: ["SortableVirtualList", "estimate-size", "scrollToIndex()"]
---

## しくみ

- `<SortableVirtualList>` は `<SortableList>` と同じ props、イベント、スロットを持ち、`estimate-size` と `overscan` が加わります。
- コンポーネント自身がスクロールする箱です。高さを決めてください（ここでは `h-96`）。
- 行を上や下の端に向けてドラッグすると、リストがスクロールし、遠くにドロップできます。
- テンプレート参照では `scrollToIndex(index)` も使えます。`move()` は、動かした行まで自分でスクロールします。
- ドラッグ中は、行をその場で動かすかわりに、落ちる位置を線で示します。[ドロップ位置の表示](/ja/examples/virtual-indicator)を見てください。

使うには `sortable: { virtual: true }` にして、任意のパッケージを入れてください。[仮想リスト](/ja/docs/virtual-list)を見てください。
