---
title: "Styling while dragging"
description: "Style the dragged item and the whole list with reactive state, not engine CSS classes."
demo: drag-styles
category: state
order: 4
uses: ["isActive", "isDragging", "activeIndex", "overIndex"]
---

## How it works

- The slot gives `isActive` (this item is being dragged) and `isDragging` (any item is being dragged).
- The template ref exposes `isDragging`, `activeIndex` and `overIndex` for the list as a whole.
- The items also get a `data-active` attribute, and the list gets `data-dragging`, for plain CSS.

There are no engine-specific class options (such as a "ghost class"). That keeps your styles working if the engine changes.
