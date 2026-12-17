---
title: "Touch: press and hold"
description: "Request a touch-only hold delay in a regular list."
demo: touch
category: control
order: 5
uses: ["activation"]
---

## How it works

- `activation.delay` is how long the pointer must be held, in milliseconds.
- `activation.tolerance` lets the finger move a few pixels during the delay without cancelling.
- `activation.touchOnly` applies the delay only to touch input, so a mouse drags at once.

Virtual lists do not use the `activation` delay. If native dragging does not start, they use the touch position to locate the drop. Compare handles in [Switch between regular and virtual lists](/examples/shared-api) or see the [support table](/docs/engines).
