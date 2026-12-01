---
title: "キーボードで並べ替え"
description: "Space で項目を持ち上げ、矢印キーで動かします。スクリーンリーダーは各操作を読み上げます。"
demo: keyboard
category: accessibility
order: 1
uses: ["keyboard", "announcements"]
---

## しくみ

- `keyboard` を付けると、各項目にフォーカスできるようになります。<kbd>Space</kbd> か <kbd>Enter</kbd> でフォーカスのある項目を持ち上げ、矢印キー（と <kbd>Home</kbd> / <kbd>End</kbd>）で動かし、<kbd>Space</kbd> か <kbd>Enter</kbd> で置きます。<kbd>Escape</kbd> で元に戻します。
- キーを押すたびに配列が変わるので、項目が動くのが見えます。`@reorder` は置いたときに一度だけ、最初と最後の位置を添えて発生します。デモの横の変数とイベントを見てください。
- 各操作は、画面には出ない領域（live region）で読み上げます。操作のしかたは、各項目の説明（aria-description）にも入ります。
- `<SortableVirtualList>` でも同じように使えます。動かした項目まで、リストが自動でスクロールします。[ページと一緒にスクロール](/ja/examples/virtual-window)を見てください。

## 読み上げる文を翻訳する

`announcements` を渡すと、英語の文を置き換えられます。

```vue
<SortableList
  v-model="steps"
  :get-key="step => step.id"
  keyboard
  :announcements="{
    instructions: 'Space で持ち上げ、矢印キーで動かし、Space で置きます。',
    pickUp: ({ index, count }) => `${count} 件中 ${index + 1} 番目を持ち上げました。`,
    move: ({ index, count }) => `${count} 件中 ${index + 1} 番目に動かしました。`,
    drop: ({ index, count }) => `${count} 件中 ${index + 1} 番目に置きました。`,
    cancel: ({ oldIndex }) => `取り消しました。${oldIndex + 1} 番目に戻しました。`,
  }"
/>
```

`handle` を指定したときは、ハンドルでキーを受け付けます。ハンドルにフォーカスできるようにしてください（たとえば `<button>` にする）。
