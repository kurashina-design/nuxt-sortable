---
title: "高さが行ごとに違う"
description: "長さの違うメッセージです。各行は描画された後に測られます。"
demo: virtual-sizes
category: virtual
order: 2
uses: ["estimate-size"]
---

## しくみ

- `estimate-size` は最初の見積もり（ピクセル）にすぎません。描画された行は測られ、位置が直されます。
- 平均の高さに近い値にすると、スクロールバーが安定します。
- 行ごとの大きさが分かっているときは、`estimate-size` に関数 `(index) => number` も渡せます。
