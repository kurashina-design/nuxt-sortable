---
title: "サーバーに保存する"
description: "ドロップするたびに保存し、失敗したら元に戻します。"
demo: save
category: state
order: 2
uses: ["@reorder", "@start", "disabled"]
---

## しくみ

- `@start` で、ドラッグ前の配列のコピーを取っておきます。
- `@reorder` で新しい順番を送ります。位置ではなく id を送ると、クライアントが何を読み込んでいたかにサーバーが左右されません。
- 送信に失敗したら、コピーを代入し直します。Vue が元の順番を描き直します。
- 保存している間は `disabled` にして、次のドラッグが前の送信と重ならないようにします。

「Make the next save fail」をオンにすると、元に戻す動きを試せます。
