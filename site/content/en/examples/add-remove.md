---
title: "Add and remove items"
description: "Change the array freely. The list follows, and dragging keeps working."
demo: add-remove
category: state
order: 3
uses: ["v-model", "get-key", "ignore"]
---

## How it works

- Add and remove items by assigning a new array, or by mutating it. Both work.
- New items need a new, unique key. Here a counter gives each guest an id.
- `ignore="button"` keeps the delete buttons clickable.
