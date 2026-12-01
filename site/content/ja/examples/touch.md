---
title: "タッチ：長押しで開始"
description: "スマートフォンでは、長押ししてからドラッグが始まります。スワイプでのスクロールはそのまま使えます。"
demo: touch
category: control
order: 5
uses: ["activation"]
---

## しくみ

- `activation.delay` は、押し続ける時間（ミリ秒）です。
- `activation.tolerance` は、待っている間に指が動いても取り消さない距離（ピクセル）です。
- `activation.touchOnly` を付けると、待ち時間はタッチのときだけになり、マウスではすぐにドラッグできます。

`activation` はベストエフォートです。`<SortableVirtualList>` はブラウザー自身のドラッグの操作を使うので、これを無視し、開発中に一度だけ警告を出します。[エンジンとオプション](/ja/docs/engines)を見てください。
