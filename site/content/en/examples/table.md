---
title: "Table rows"
description: "Reorder the rows of a table while keeping valid table markup."
demo: table
category: basics
order: 5
uses: ["tag", "item-tag", "handle"]
---

## How it works

- `tag="tbody"` makes the list render a `<tbody>`, and `item-tag="tr"` makes each item a `<tr>`.
- The slot renders the `<td>` cells, so the HTML stays a valid table.
- The rank column comes from the slot's `index`, so it always matches the array order.

This example uses a regular list. Virtualizing native HTML table rows is unsupported in this version.
