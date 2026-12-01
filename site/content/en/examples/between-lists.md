---
title: "Moving between lists (not yet)"
description: "A board where each column is sortable. Moving cards across columns uses buttons for now."
demo: between-lists
category: limits
order: 1
uses: ["move between arrays"]
---

## Status

Dragging items **between lists** (for example a kanban board) is planned, but not supported yet. Each `<SortableList>` sorts only its own array.

Until then, move items between arrays yourself, as the arrow buttons do here. The lists follow their arrays, so the cards appear in the other column at once.

## Also not supported

| Feature | Status |
|---|---|
| Dragging between lists, cloning | Planned |
| `v-sortable` directive | Planned |
| Multi-select dragging, swapping | Planned |
| Nested lists (trees) | Out of scope for now |
| Grids in `<SortableVirtualList>` | Not supported |

If you need one of these, please open an issue with your use case.
