---
title: "タッチ：長押しで開始"
description: "通常リストでタッチ時の長押しを指定する例です。"
demo: touch
category: control
order: 5
uses: ["activation"]
---

## しくみ

- `activation.delay` は、押し続ける時間（ミリ秒）です。
- `activation.tolerance` は、待っている間に指が動いても取り消さない距離（ピクセル）です。
- `activation.touchOnly` を付けると、待ち時間はタッチのときだけになり、マウスではすぐにドラッグできます。

この通常リストでは `activation` でタッチ時の待ち時間を指定します。対応は設定項目や入力方式によって異なり、仮想リストではブラウザー標準の操作が使われます。[対応表](/ja/docs/engines)を参照してください。
