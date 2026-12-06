---
title: "表の行"
description: "表の行を並べ替えます。HTML は正しい表のままです。"
demo: table
category: basics
order: 5
uses: ["tag", "item-tag", "handle"]
---

## しくみ

- `tag="tbody"` でリストが `<tbody>` を、`item-tag="tr"` で各項目が `<tr>` を描画します。
- スロットでは `<td>` のセルを描画するので、HTML は正しい表のままです。
- 順位の列はスロットの `index` から作るので、いつも配列の順番と一致します。

この例は通常リスト向けです。この版では HTML の表の行の仮想化には未対応です。
