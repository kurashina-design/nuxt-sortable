---
title: "useSortable with your own markup"
description: "Render the list yourself and add sorting with the composable."
demo: composable
category: composable
order: 1
uses: ["useSortable", "move()"]
---

## How it works

- `useSortable(target, list, options)` takes the container element (a template ref) and the array ref.
- Each **direct child** of the container must be one array item, in the same order. Use a stable `:key`.
- It returns `isDragging`, `activeIndex`, `overIndex`, `move(from, to)`, `start()` and `stop()`.
- Options are the same as the component props, in camelCase, plus callbacks such as `onReorder`.

For long lists, use `<SortableVirtualList>` instead. The composable is for regular lists.
