---
title: "Grid"
description: "Cards that wrap into several rows, such as a photo gallery."
demo: grid
category: basics
order: 4
uses: ["isActive"]
---

## How it works

- Leave `axis` unset. The engine follows the actual layout, so items can move across rows.
- The array stays one-dimensional. The grid is only CSS (`grid-cols-*`).
- `isActive` from the slot highlights the card being dragged.

`<SortableVirtualList>` does not support grids. See [Virtual list](/examples/virtual).
