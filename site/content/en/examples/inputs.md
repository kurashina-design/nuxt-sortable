---
title: "Inputs inside items"
description: "Edit, check and delete items without starting a drag."
demo: inputs
category: control
order: 3
uses: ["ignore"]
---

## How it works

- `ignore` is a CSS selector. A press on a matching element (or inside one) never starts a drag.
- Here `ignore="input, button, label"` keeps typing, text selection, checkboxes and buttons working.
- Editing `item.text` changes the object in your array directly. The order is still handled by the module.
