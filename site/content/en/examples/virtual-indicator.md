---
title: "Custom drop indicator"
description: "Replace the default line that shows where a dragged row will land."
demo: virtual-indicator
category: virtual
order: 3
uses: ["#indicator"]
---

## How it works

- The `indicator` slot is rendered inside the row under the pointer, with `edge`: `"before"` or `"after"`.
- Position it absolutely against that edge. The row is already `position: absolute`.
- No indicator is shown when the drop would not change the order.

`<SortableList>` accepts the slot too, for the same API, but does not use it: items move live there.
