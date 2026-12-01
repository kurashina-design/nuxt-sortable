---
title: "ドラッグ中の見た目"
description: "ドラッグ中の項目とリスト全体の見た目を、エンジンの CSS クラスではなく、リアクティブな状態で変えます。"
demo: drag-styles
category: state
order: 4
uses: ["isActive", "isDragging", "activeIndex", "overIndex"]
---

## しくみ

- スロットは `isActive`（この項目をドラッグ中）と `isDragging`（どれかの項目をドラッグ中）を渡します。
- テンプレート参照では、リスト全体の `isDragging`、`activeIndex`、`overIndex` を使えます。
- 普通の CSS 向けに、項目には `data-active`、リストには `data-dragging` の属性も付きます。

エンジン固有のクラスのオプション（「ゴーストのクラス」など）はありません。そのため、エンジンが変わってもスタイルはそのまま使えます。
