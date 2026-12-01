---
title: "Touch: press and hold"
description: "On phones, start a drag only after holding, so swiping still scrolls the page."
demo: touch
category: control
order: 5
uses: ["activation"]
---

## How it works

- `activation.delay` is how long the pointer must be held, in milliseconds.
- `activation.tolerance` lets the finger move a few pixels during the delay without cancelling.
- `activation.touchOnly` applies the delay only to touch input, so a mouse drags at once.

`activation` is best-effort. `<SortableVirtualList>` uses the browser's own drag gesture and ignores it, with a one-time warning in development. See [Engines and options](/docs/engines).
