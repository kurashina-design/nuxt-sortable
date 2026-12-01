---
title: "Non-draggable items"
description: "Some items cannot be picked up, for example finished tasks."
demo: can-drag
category: control
order: 1
uses: ["can-drag"]
---

## How it works

- `can-drag` receives `{ item, index }`. Return `false` to stop that item from being dragged.
- Other items can still be dropped around it, so its position can change.
- To keep items at a fixed position, render them outside the list. See [Pinned items](/examples/pinned).
