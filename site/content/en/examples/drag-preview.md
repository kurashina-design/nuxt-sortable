---
title: "Custom drag preview"
description: "Replace the image that follows the pointer while dragging, for example with a compact chip."
demo: drag-preview
category: state
order: 5
uses: ["#preview"]
---

## How it works

- The `#preview` slot receives `{ item, index }` of the pressed item. Its content follows the pointer instead of a copy of the row.
- The preview is rendered off screen as soon as an item is pressed, and it has the width of that item. The browser takes a snapshot of it when the drag starts, so it is a still image: it does not update during the drag.
- The pointer holds the preview at the point where the item was pressed, kept inside the preview.
- The row itself stays in the list. Style it with `isActive` (here, faded).
- `<SortableVirtualList>` has the same slot.

This is best-effort. With SortableJS (`<SortableList>`, `useSortable`), touch screens show SortableJS's own copy of the item instead. The browser may also make the image a little transparent.
