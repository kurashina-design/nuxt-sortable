---
title: "イベント"
description: "ドラッグの間に、どのイベントが何を受け取って発生するかを確かめます。"
demo: events
category: state
order: 1
uses: ["@start", "@reorder", "@end"]
---

## しくみ

| イベント | いつ | 受け取る値 |
|---|---|---|
| `start` | ドラッグが始まったとき | `{ item, index }` |
| `reorder` | 順番が変わったとき。配列はもう置き換わっています。 | `{ item, oldIndex, newIndex }` |
| `end` | ドラッグが終わったとき。取り消しでは元の位置を保ち、`canceled: true` を返します。受け入れるリストで元の位置に戻したときは `canceled: false` です。 | `{ item, oldIndex, newIndex, canceled }` |

項目を元の位置にドロップすると、`end` は発生し、`reorder` は発生しません。
