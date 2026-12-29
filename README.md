# nuxt-sortable

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![License][license-src]][license-href]
[![Nuxt][nuxt-src]][nuxt-href]

Sortable lists for Nuxt. SSR-safe, auto-imported, fully typed, and engine-agnostic. Includes a virtual-scroll list for very long lists.

An alternative to Vue.Draggable / vue.draggable.next, built for Nuxt.

- [✨ Release Notes](/CHANGELOG.md)

## Features

- **SSR-safe**: no `<ClientOnly>` needed. Drag engines are only loaded and created on the client after mount, and destroyed on unmount.
- **Components and a composable**: `<SortableList>`, `<SortableVirtualList>` and `useSortable`, all auto-imported.
- **Virtual scrolling**: `<SortableVirtualList>` sorts lists with tens of thousands of items and auto-scrolls while dragging. It is opt-in.
- **Between lists**: lists with the same `group` exchange or copy items and each keeps its own array. Moving or copying between regular and virtual lists is unsupported in this version.
- **Keyboard sorting**: pick up, move and drop items with the keyboard, with screen reader announcements. Opt-in with `keyboard`.
- **One sorting API**: use the same props, slots, events, methods and `v-model` with either list. The same supported actions produce the same results. Virtual lists add scroll controls, and presentation and best-effort support can vary.
- **Works with `v-model`**: the bound array is replaced with a reordered copy, so `defineModel()` and `v-model` just work.
- **Vue stays in charge of the DOM**: engines only report *what moved where*. The module updates your array, and Vue re-renders.

## Requirements

- Nuxt `>= 4.0.0`

## Installation

```bash
npx nuxt module add @kurashina-design/nuxt-sortable
```

Or install it manually:

```bash
npm install @kurashina-design/nuxt-sortable
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@kurashina-design/nuxt-sortable'],
})
```

## Usage

```vue
<script setup lang="ts">
const tasks = ref([
  { id: 1, title: 'Write code' },
  { id: 2, title: 'Write tests' },
  { id: 3, title: 'Ship it' },
])
</script>

<template>
  <SortableList
    v-model="tasks"
    :get-key="task => task.id"
    @reorder="({ item, oldIndex, newIndex }) => save(item, newIndex)"
  >
    <template #default="{ item }">
      <div>{{ item.title }}</div>
    </template>
  </SortableList>
</template>
```

## Documentation and examples

**[nuxt-sortable.kurashina.jp](https://nuxt-sortable.kurashina.jp)** (English and Japanese)

- [Examples](https://nuxt-sortable.kurashina.jp/examples): live demos with their full source. Handles, grids, tables, inputs, saving to a server, keyboard reordering, virtual lists with 10,000 rows, and more.
- [Components](https://nuxt-sortable.kurashina.jp/docs/components): props, events, slots and exposed methods of `<SortableList>` and `<SortableVirtualList>`.
- [useSortable](https://nuxt-sortable.kurashina.jp/docs/composable): the composable for your own markup.
- [Virtual list](https://nuxt-sortable.kurashina.jp/docs/virtual-list): setup of the opt-in `<SortableVirtualList>`.
- [Engines and options](https://nuxt-sortable.kurashina.jp/docs/engines): support for best-effort options.
- [Scope and limitations](https://nuxt-sortable.kurashina.jp/docs/limitations): what is supported, planned and out of scope.
- [Migrating from vuedraggable](https://nuxt-sortable.kurashina.jp/docs/migration): props, slots and events of vuedraggable mapped to `<SortableList>`.

The site's source is in [`site/`](./site).

## Feedback

nuxt-sortable is getting ready for 1.0. If you have tried it, please [share your feedback](https://github.com/kurashina-design/nuxt-sortable/discussions/15): what you used it for, what was confusing, and what is missing. Reports from real Android devices are especially helpful. Japanese is welcome.

## Contribution

See [CONTRIBUTING.md](./CONTRIBUTING.md).

<details>
  <summary>Local development</summary>

  ```bash
  corepack enable
  yarn install
  yarn dev:prepare
  yarn dev          # playground at http://localhost:4500
  yarn site:dev     # documentation site at http://localhost:4510
  yarn lint
  yarn test
  yarn test:types
  ```

</details>

## License

[MIT](./LICENSE)

<!-- Badges -->
[npm-version-src]: https://img.shields.io/npm/v/@kurashina-design/nuxt-sortable/latest.svg?style=flat&colorA=020420&colorB=00DC82
[npm-version-href]: https://npmjs.com/package/@kurashina-design/nuxt-sortable

[npm-downloads-src]: https://img.shields.io/npm/dm/@kurashina-design/nuxt-sortable.svg?style=flat&colorA=020420&colorB=00DC82
[npm-downloads-href]: https://npm.chart.dev/@kurashina-design/nuxt-sortable

[license-src]: https://img.shields.io/npm/l/@kurashina-design/nuxt-sortable.svg?style=flat&colorA=020420&colorB=00DC82
[license-href]: https://npmjs.com/package/@kurashina-design/nuxt-sortable

[nuxt-src]: https://img.shields.io/badge/Nuxt-020420?logo=nuxt
[nuxt-href]: https://nuxt.com
