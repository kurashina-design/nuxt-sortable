---
title: "Drag handle"
description: "Drag only by the grip icon, so the rest of the item can be clicked and its text selected."
demo: handle
category: basics
order: 2
uses: ["handle"]
---

## How it works

- `handle` is a CSS selector inside each item. Only a press on a matching element starts a drag.
- Without `handle`, the whole item is draggable ([Basic list](/examples/basic)).
- Give the handle `touch-action: none` (`touch-none` in Tailwind), so touch devices do not scroll when you press it.
