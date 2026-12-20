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
- The pointer holds the preview at its centre along the reorder axis (both axes in a grid), so the item switches when the preview's centre crosses a neighbour's centre. Across the other axis it keeps the point where the item was pressed.
- The row itself stays in the list. Style it with `isActive` (here, faded).
- `<SortableVirtualList>` has the same slot.

Both components use this best-effort slot when the browser supports a custom drag image. A regular list on touch may show its default drag image.
