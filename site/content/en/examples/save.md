---
title: "Save the order to a server"
description: "Save after each drop, and roll back when the request fails."
demo: save
category: state
order: 2
uses: ["@reorder", "@start", "disabled"]
---

## How it works

- `@start` keeps a copy of the array from before the drag.
- `@reorder` sends the new order. Send the ids, not the indices, so the server does not depend on what the client had loaded.
- If the request fails, assign the copy back. Vue re-renders the old order.
- `disabled` is on while saving, so a second drag cannot overlap the first request.

Turn on "Make the next save fail" to try the rollback.

Keyboard moves update the array before the user commits. Save on `@reorder`. The failure switch resets after one save attempt.
