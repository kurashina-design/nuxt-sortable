---
title: "Moving between lists"
description: "A board whose columns exchange cards. Each column keeps its own array."
demo: between-lists
category: lists
order: 1
uses: ["group", "list-id", "can-drop", "@receive"]
---

## How it works

- Lists with the same `group` exchange items. Drag a card to another column.
- Each column keeps its own `v-model` array. On a drop, the card is removed from one array and inserted into the other, and Vue re-renders both.
- The column that gets the card emits `receive`, and the column it left emits `send`. Both carry `{ item, from, to, oldIndex, newIndex }`. `from` and `to` are `{ id, element }`, where `id` is the `list-id`.
- To save, listen to `receive`: one drop runs it once. Moves inside one column still emit `reorder`.
- `can-drop` decides whether a list accepts an item from another list. Here, "Done" accepts cards from "Doing" only.
- Give empty lists a height (here `min-h-24`), so there is room to drop.

`<SortableVirtualList>` works the same way, with a drop line in the list under the pointer. A `<SortableList>` cannot exchange items with a `<SortableVirtualList>`.
