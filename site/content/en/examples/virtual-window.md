---
title: "Page scrolling"
description: "A virtual list with no scroll box of its own: it grows to its full height and scrolls with the page."
demo: virtual-window
category: virtual
order: 4
uses: ["scroll-target", "keyboard"]
---

## How it works

- `scroll-target="window"` makes the list as tall as all its rows together. Only the rows in the window are rendered.
- Drag a post to the top or bottom of the window: the page scrolls, and you can drop far away.
- Content above the list may change its height: the list measures where it starts.
- `keyboard` works here too. When a moved post leaves the window, the page scrolls to it and the focus stays on it.

`scroll-target` is read once, when the list is created. The default is `'self'`: the list is its own scroll container.
