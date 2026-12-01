---
title: "Virtual grid: 2,000 photos"
description: "A virtual list laid out in columns. Items are reordered with the left and right edges."
demo: virtual-grid
category: virtual
order: 5
uses: ["columns", "gap", "keyboard"]
---

## How it works

- `:columns="4"` lays the items out row by row. The array stays one-dimensional: item 5 is the first of the second row.
- Only the rows in view are rendered. Each row is as tall as its tallest item, and `estimate-size` is the first guess of the row height.
- `gap` is the space between rows and between columns, in pixels. The drop line is drawn in the middle of it.
- While dragging, a vertical line shows where the photo will land, before or after the photo under the pointer.
- `columns` is reactive. Here it follows the screen width. Narrow the window to see 2 columns.
- With `keyboard`, <kbd>←</kbd> / <kbd>→</kbd> move by one photo and <kbd>↑</kbd> / <kbd>↓</kbd> by a row.

For a short grid, `<SortableList>` with CSS grid classes is simpler. See [Grid](/examples/grid).
