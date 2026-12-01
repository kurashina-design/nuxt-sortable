---
title: "Events"
description: "See which events fire, and with what, during a drag."
demo: events
category: state
order: 1
uses: ["@start", "@reorder", "@end"]
---

## How it works

| Event | When | Payload |
|---|---|---|
| `start` | A drag begins. | `{ item, index }` |
| `reorder` | The order changed. The array has already been replaced. | `{ item, oldIndex, newIndex }` |
| `end` | A drag finished, whether or not the order changed. | `{ item, oldIndex, newIndex, canceled }` |

Drop an item where it started: `end` fires, `reorder` does not.
