---
title: "Switch between regular and virtual lists"
description: "Try both components with one playlist and compare the live and committed order."
demo: shared-api
category: state
order: 6
uses: ["keyboard", "cancel()", "@reorder"]
---

## Try it

1. Focus a handle, press **Space** and move down one row. Only `tracks` changes.
2. Press **Esc** to restore the original order. Move again and press **Space** to commit. One `reorder` event updates `committed`.
3. Turn on Virtual scrolling and repeat. The committed order carries over.

## How it works

Both components share the same `v-model`, handle and event handlers. Clicking the switch during a keyboard move calls `cancel()` before replacing the component.

The song titles here are unique and fixed. Use a stable ID for `get-key` when titles can repeat or change. See [Virtual list](/docs/virtual-list) for setup.
