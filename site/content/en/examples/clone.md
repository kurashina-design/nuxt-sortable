---
title: "Copying from a palette"
description: "Drag blocks from a palette onto a page. The palette keeps its blocks."
demo: clone
category: lists
order: 2
uses: ["clone", "can-drop", "reorder"]
---

## How it works

- `clone` makes dragging out of the palette copy the block instead of moving it. The palette's array does not change, and the page receives `clone(item)`.
- `clone` must return a copy with a **new key**. Here each copy gets a new `id`, so the page can hold several blocks of the same type.
- `:can-drop="() => false"` makes the palette accept nothing, so blocks cannot be dragged back into it.
- `receive` carries the copy. `send`, on the palette, carries the original.
- `:reorder="false"` keeps the palette in order: its blocks can be dragged out, but not moved inside it. (`disabled` would also stop dragging them out.)
