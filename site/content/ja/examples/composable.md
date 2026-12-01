---
title: "useSortable で自分のマークアップを使う"
description: "リストは自分で描画し、コンポーザブルで並べ替えを加えます。"
demo: composable
category: composable
order: 1
uses: ["useSortable", "move()"]
---

## しくみ

- `useSortable(target, list, options)` は、コンテナーの要素（テンプレート参照）と配列の ref を受け取ります。
- コンテナーの**直接の子要素**が、それぞれ配列の1項目に、同じ順番で対応している必要があります。`:key` には変わらない値を使ってください。
- `isDragging`、`activeIndex`、`overIndex`、`move(from, to)`、`start()`、`stop()` を返します。
- オプションはコンポーネントの props と同じ（camelCase）で、`onReorder` などのコールバックも渡せます。

長いリストには `<SortableVirtualList>` を使ってください。コンポーザブルは普通のリスト向けです。
