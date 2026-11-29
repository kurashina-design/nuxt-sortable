# nuxt-sortable

[![npm version][npm-version-src]][npm-version-href]
[![npm downloads][npm-downloads-src]][npm-downloads-href]
[![License][license-src]][license-href]
[![Nuxt][nuxt-src]][nuxt-href]

Sortable lists for Nuxt. SSR-safe, auto-imported, fully typed, and engine-agnostic. Includes a virtual-scroll list for very long lists.

A maintained alternative to the abandoned Vue.Draggable / vue.draggable.next, built for Nuxt.

- [✨ Release Notes](/CHANGELOG.md)

## Features

- **SSR-safe**: no `<ClientOnly>` needed. Drag engines are only loaded and created on the client after mount, and destroyed on unmount.
- **Components and a composable**: `<SortableList>`, `<SortableVirtualList>` and `useSortable`, all auto-imported.
- **Virtual scrolling**: `<SortableVirtualList>` sorts lists with tens of thousands of items and auto-scrolls while dragging. It is opt-in.
- **One API**: both components share the same props, events, slots and exposed methods.
- **Works with `v-model`**: the bound array is replaced with a reordered copy, so `defineModel()` and `v-model` just work.
- **Vue stays in charge of the DOM**: engines only report *what moved where*. The module updates your array, and Vue re-renders.
- **Engine-agnostic API**: options, events and types never expose the underlying engine. Engines can be replaced in a future major version without redesigning your code.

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

## `<SortableList>`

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
    handle=".handle"
    @reorder="({ item, oldIndex, newIndex }) => save(item, newIndex)"
  >
    <template #default="{ item, isActive }">
      <div :class="{ dragging: isActive }">
        <span class="handle">⠿</span> {{ item.title }}
      </div>
    </template>
  </SortableList>
</template>
```

## `<SortableVirtualList>`

For long lists. Only the visible items are rendered. Give the component a fixed height (it is the scroll container).

1. Install the optional dependencies:

   ```bash
   npm install @atlaskit/pragmatic-drag-and-drop @atlaskit/pragmatic-drag-and-drop-hitbox @atlaskit/pragmatic-drag-and-drop-auto-scroll @tanstack/vue-virtual
   ```

2. Enable it:

   ```ts
   // nuxt.config.ts
   export default defineNuxtConfig({
     modules: ['@kurashina-design/nuxt-sortable'],
     sortable: {
       virtual: true,
     },
   })
   ```

3. Use it like `<SortableList>`:

   ```vue
   <SortableVirtualList
     v-model="rows"
     :get-key="row => row.id"
     :estimate-size="40"
     handle=".handle"
     style="height: 480px"
   >
     <template #default="{ item }">
       <div><span class="handle">⠿</span> {{ item.label }}</div>
     </template>
   </SortableVirtualList>
   ```

While dragging, a drop indicator line shows where the item will land, instead of moving items live. Customize it with the `indicator` slot:

```vue
<template #indicator="{ edge }">
  <div :class="['my-indicator', edge]" />
</template>
```

When `virtual` is not enabled, the optional packages are never imported or bundled.

### Component API

Both components accept the same props, emit the same events, and expose the same methods.

| Prop | Type | Description |
|---|---|---|
| `v-model` | `T[]` | **Required.** The array to sort. |
| `get-key` | `(item: T) => PropertyKey` | **Required.** A stable identity for each item, used as the `v-for` key. |
| `tag` / `item-tag` | `string` | Tags of the list and of each item wrapper. Default: `'div'`. |
| `handle` | `string` | Drag handle selector inside each item. Default: the whole item. |
| `ignore` | `string` | Elements inside an item that never start a drag (e.g. `'input, button'`). |
| `can-drag` | `({ item, index }) => boolean` | Return `false` to make an item non-draggable. |
| `disabled` | `boolean` | Disable sorting. |
| `axis` | `'vertical' \| 'horizontal'` | Layout direction. |
| `activation` | `{ delay?, tolerance?, distance?, touchOnly? }` | When a drag starts. *Best-effort*. |
| `animation` | `number \| false` | Reorder animation in ms. *Best-effort*. |
| `engine-options` | `Record<string, unknown>` | ⚠️ See [Engine-specific options](#engine-specific-options). |
| `estimate-size` | `number \| (index) => number` | `<SortableVirtualList>` only. Estimated item size in px. Default: `48`. |
| `overscan` | `number` | `<SortableVirtualList>` only. Items rendered outside the viewport. Default: `5`. |

| Event | Payload |
|---|---|
| `start` | `{ item, index }` |
| `reorder` | `{ item, oldIndex, newIndex }`. The array was reordered. |
| `end` | `{ item, oldIndex, newIndex, canceled }`. A drag finished, whether or not the order changed. |

| Slot | Props |
|---|---|
| `default` | `{ item, index, isActive, isDragging }` |
| `indicator` | `{ edge: 'before' \| 'after' }`. Used by `<SortableVirtualList>`. `<SortableList>` accepts it but moves items live. |

Exposed via template ref: `isDragging`, `activeIndex`, `overIndex`, `move(from, to)`. `<SortableVirtualList>` also exposes `scrollToIndex(index)`.

## `useSortable(target, list, options?)`

A lower-level composable for regular (non-virtual) lists, when you want to render the list yourself.

```vue
<script setup lang="ts">
const tasks = defineModel<Task[]>({ required: true })
const listEl = useTemplateRef<HTMLElement>('list')
const { activeIndex, move } = useSortable(listEl, tasks, { handle: '.handle' })
</script>

<template>
  <ul ref="list">
    <li v-for="(task, index) in tasks" :key="task.id" :class="{ dragging: index === activeIndex }">
      <span class="handle">⠿</span> {{ task.title }}
      <button @click="move(index, index - 1)">Move up</button>
    </li>
  </ul>
</template>
```

Each direct child of the container must correspond to one array item, in the same order. Use a stable `:key`, not the index.

Options are the component props above (camelCase), plus:

| Option | Type | Description |
|---|---|---|
| `itemSelector` | `string` | Only direct children that match are sortable. Default: all direct children. |
| `getKey` | `(item) => PropertyKey` | Optional for the composable. |
| `immediate` | `boolean` | Start after mount. Default: `true`. If `false`, call `start()` yourself. |
| `onStart` / `onReorder` / `onEnd` | callbacks | Same payloads as the component events. |

Returns `isDragging`, `activeIndex`, `overIndex`, `move(from, to)`, `start()`, `stop()`.

## Global defaults

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  modules: ['@kurashina-design/nuxt-sortable'],
  sortable: {
    defaults: {
      animation: 150,
      handle: '.handle',
    },
    // autoImport: false,   // don't auto-import useSortable
    // components: false,   // don't register <SortableList>
    // virtual: true,       // register <SortableVirtualList>
  },
})
```

Defaults are exposed through `runtimeConfig.public.sortable` and apply wherever the engine supports them. Options passed directly take precedence.

## Best-effort options

Some options depend on what the engine can do. When you pass an unsupported option directly, it is ignored with a one-time warning in development.

| Option | `<SortableList>` / `useSortable` | `<SortableVirtualList>` |
|---|---|---|
| `activation.delay` | ✅ | ❌ (browser-controlled) |
| `activation.tolerance` | ✅ | ❌ |
| `activation.touchOnly` | ✅ | ❌ |
| `activation.distance` | ❌ | ❌ |
| `animation` | ✅ | ❌ (uses a drop indicator) |

## Engine-specific options

`<SortableList>` and `useSortable` currently use [SortableJS](https://github.com/SortableJS/Sortable). `<SortableVirtualList>` uses [Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop) with [TanStack Virtual](https://tanstack.com/virtual). `engineOptions` is passed to SortableJS as-is:

```vue
<SortableList v-model="items" :get-key="i => i.id" :engine-options="{ forceFallback: true }" />
```

> [!WARNING]
> `engineOptions` is **engine-specific and not covered by semver**. It may stop working when an engine changes. Replacing an engine is always a major release with a migration guide.

## Scope and limitations

Supported today:

- Reordering within a single list, with `v-model`
- Virtual scrolling (`<SortableVirtualList>`, vertical or horizontal)

Not supported yet (planned):

- Moving items between lists, cloning
- `v-sortable` directive
- Multi-drag, swap

Out of scope for now:

- **Deeply nested structures** (trees).
- **Keyboard dragging**: neither engine supports it. Use `move()` for accessible alternatives, such as move up/down buttons.
- **Server-rendered rows in `<SortableVirtualList>`**: the server renders the scroll container at its full size, and rows appear after hydration.

## Contribution

See [CONTRIBUTING.md](./CONTRIBUTING.md).

<details>
  <summary>Local development</summary>

  ```bash
  corepack enable
  yarn install
  yarn dev:prepare
  yarn dev          # playground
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
