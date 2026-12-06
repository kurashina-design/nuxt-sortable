---
title: "Virtual list: 10,000 rows"
description: "Only the visible rows are rendered. Dragging near the edges scrolls the list."
demo: virtual
category: virtual
order: 1
uses: ["SortableVirtualList", "estimate-size", "scrollToIndex()"]
---

## How it works

- The sorting API is shared with the regular list. Virtualization adds rendering options such as `estimate-size` and `overscan`.
- The component is the scroll container. Give it a fixed height (`h-96` here).
- Drag a row toward the top or bottom edge: the list scrolls, and you can drop far away.
- The template ref also exposes `scrollToIndex(index)`. `move()` scrolls to the moved row by itself.
- While dragging, a line shows where the row will land, instead of moving rows live. See [Drop indicator](/examples/virtual-indicator).

Enable it with `sortable: { virtual: true }` and install its optional packages. See [Virtual list](/docs/virtual-list).
