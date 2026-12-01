---
title: "Horizontal list"
description: "Tabs or tags in one row. Set axis to horizontal."
demo: horizontal
category: basics
order: 3
uses: ["axis"]
---

## How it works

- `axis="horizontal"` tells the engine that items are laid out left to right.
- The layout itself is yours: here a flex row that scrolls horizontally when it overflows.
- `get-key` returns the string itself, because the tab names are unique.
