---
title: "ハンドル"
description: "つまみのアイコンでだけドラッグします。項目のほかの部分はクリックでき、文字も選べます。"
demo: handle
category: basics
order: 2
uses: ["handle"]
---

## しくみ

- `handle` は、各項目の中の CSS セレクターです。これに合う要素を押したときだけ、ドラッグが始まります。
- `handle` を指定しないと、項目のどこでもドラッグできます（[基本のリスト](/ja/examples/basic)）。
- ハンドルには `touch-action: none`（Tailwind では `touch-none`）を付けてください。タッチ端末で押したときに、画面がスクロールしなくなります。
