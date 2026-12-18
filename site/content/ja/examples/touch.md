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

仮想リストでは `activation` の待ち時間を指定できません。ブラウザーの標準ドラッグが始まらない場合はタッチ位置で移動先を判定します。[通常リストと仮想リストを切り替える](/ja/examples/shared-api)例で、ハンドルでの操作を比較できます。[対応表](/ja/docs/engines)も参照してください。
