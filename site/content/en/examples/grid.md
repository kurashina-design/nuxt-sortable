---
title: "Grid"
description: "Cards that wrap into several rows, such as a photo gallery."
demo: grid
category: basics
order: 4
uses: ["columns", "gap", "keyboard"]
---

## How it works

- `columns` sets the number of items per row and `gap` sets the spacing in pixels. This example changes the column count with screen width.
- The array remains one-dimensional. In a vertical grid, left/right move one item and up/down move one row.
- `isActive` from the slot highlights the card being dragged.

Use the same `columns` and `gap` in a [virtual grid](/examples/virtual-grid) for thousands of items.
