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

This regular-list demo requests a touch-only delay using `activation`. Support varies by option and input. The virtual list uses the browser’s native gesture. See the [support table](/docs/engines).
