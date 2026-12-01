---
title: Basic list
description: The smallest setup. Bind an array with v-model and drag any item.
demo: basic
category: basics
order: 1
uses: [v-model, get-key, "@reorder"]
---

## How it works

- `v-model` takes the array. After a drop, the module assigns a **reordered copy**, so `ref`, `defineModel()` and Pinia state all update.
- `get-key` returns a stable identity for each item. It is used as the `v-for` key. Do not use the index.
- `@reorder` fires only when the order changed, with `{ item, oldIndex, newIndex }`.
- The whole item can be dragged. To drag only by a handle, see [Drag handle](/examples/handle).
