---
title: "Rows with different heights"
description: "Messages with different lengths. Each row is measured after it renders."
demo: virtual-sizes
category: virtual
order: 2
uses: ["estimate-size"]
---

## How it works

- `estimate-size` is only a first guess, in pixels. Each rendered row is measured, and positions are corrected.
- A guess close to the average height keeps the scrollbar steady.
- `estimate-size` also accepts a function `(index) => number`, when you know the size per row.
