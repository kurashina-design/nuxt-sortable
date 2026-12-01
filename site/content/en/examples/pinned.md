---
title: "Pinned items"
description: "Pinned items always stay on top. Only the other items are sortable."
demo: pinned
category: control
order: 2
uses: ["v-model", "computed"]
---

## How it works

- The pinned items are rendered as a plain list above `<SortableList>`.
- The sortable part binds a writable `computed`. Its setter puts the pinned items back in front of the sorted ones.
- The full array (`notes`) always keeps the pinned items first.
