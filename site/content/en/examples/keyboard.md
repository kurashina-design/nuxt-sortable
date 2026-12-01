---
title: "Keyboard sorting"
description: "Pick up an item with Space, move it with the arrow keys, and hear each step with a screen reader."
demo: keyboard
category: accessibility
order: 1
uses: ["keyboard", "announcements"]
---

## How it works

- `keyboard` makes each item focusable. <kbd>Space</kbd> or <kbd>Enter</kbd> picks up the focused item, the arrow keys (and <kbd>Home</kbd> / <kbd>End</kbd>) move it, <kbd>Space</kbd> or <kbd>Enter</kbd> drops it, and <kbd>Escape</kbd> puts it back.
- The array changes with every key press, so you see the item move. `@reorder` fires once, on drop, with the start and end positions. Watch the variables and events next to the demo.
- Each step is announced through a visually hidden live region. Each item also carries the instructions as its description.
- It works the same in `<SortableVirtualList>`, where the list scrolls to the moved item. See [Page scrolling](/examples/virtual-window).

## Translating the announcements

Pass `announcements` to replace the English texts:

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

With a `handle`, the keys work on the handle: make it focusable, for example with a `<button>`.
