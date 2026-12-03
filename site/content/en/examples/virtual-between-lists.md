---
title: "Virtual lists: between lists"
description: "Plan a sprint from a backlog of 1,000 tasks. Both lists are virtual and share a group."
demo: virtual-between-lists
category: virtual
order: 6
uses: ["group", "list-id", "@receive"]
---

## How it works

- The same props and events as with `<SortableList>`: `group`, `list-id`, `clone`, `can-drop`, `receive` and `send`. See [Moving between lists](/examples/between-lists).
- The list under the pointer draws the drop line, even when the item comes from another list. Rows are never moved while dragging.
- Each list auto-scrolls when the pointer is near its edge, so a row can be dropped anywhere in a long list.
- Dropping in the empty space below the last row adds the item at the end. An empty list takes it as its first item.
- A `<SortableVirtualList>` exchanges items only with other `<SortableVirtualList>`s, not with a `<SortableList>`.
