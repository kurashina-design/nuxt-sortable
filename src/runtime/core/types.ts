import type { MaybeRefOrGetter, Ref } from 'vue'

/**
 * Public types of `@kurashina-design/nuxt-sortable`.
 *
 * These types are part of the stable public API and MUST NOT reference any
 * drag-and-drop engine (SortableJS etc.). Engine-specific settings go through
 * `engineOptions`, which carries no compatibility guarantee.
 */

/** Layout direction of the list. When omitted, engines that can detect it do so; others assume `'vertical'`. */
export type SortableAxis = 'vertical' | 'horizontal'

/**
 * How a drag is activated. Best-effort: not every engine supports every field.
 * Unsupported fields are ignored with a one-time warning in development.
 */
export interface SortableActivation {
  /** Milliseconds the pointer must be held before a drag starts. */
  delay?: number
  /** Pixels the pointer may move during `delay` without cancelling activation. */
  tolerance?: number
  /** Pixels the pointer must move before a drag starts. */
  distance?: number
  /** Apply `delay` only for touch input. */
  touchOnly?: boolean
}

/**
 * Options that can be set globally via `nuxt.config` (`sortable.defaults`).
 * They must stay serializable, because they travel through `runtimeConfig.public`.
 */
export interface SortableDefaults {
  /** Selector matched against the container's direct children. Default: every direct child. */
  itemSelector?: string
  /** Selector of the drag handle inside each item. Default: the whole item. */
  handle?: string
  /** Selector of elements inside an item that never start a drag (e.g. inputs). */
  ignore?: string
  axis?: SortableAxis
  activation?: SortableActivation
  /** Duration of the reorder animation in milliseconds, or `false` to disable it. Best-effort. */
  animation?: number | false
}

export interface SortableStartEvent<T> {
  item: T
  index: number
}

export interface SortableReorderEvent<T> {
  item: T
  oldIndex: number
  newIndex: number
}

export interface SortableEndEvent<T> extends SortableReorderEvent<T> {
  /** `true` when the engine reported that the drag was cancelled (e.g. Escape). */
  canceled: boolean
}

/** Passed to the announcement functions. Indices are 0-based. */
export interface SortableAnnouncementEvent<T> {
  item: T
  /** Current position of the item. */
  index: number
  /** Position of the item when it was picked up. */
  oldIndex: number
  /** Number of items in the list. */
  count: number
}

/**
 * Texts for keyboard sorting, read by screen readers. Override them to translate.
 * Each function returns the message spoken after that step.
 */
export interface SortableAnnouncements<T> {
  /** How to sort with the keyboard. Set as the description of each focusable item (components only). */
  instructions?: string
  pickUp?: (event: SortableAnnouncementEvent<T>) => string
  move?: (event: SortableAnnouncementEvent<T>) => string
  drop?: (event: SortableAnnouncementEvent<T>) => string
  cancel?: (event: SortableAnnouncementEvent<T>) => string
}

export interface UseSortableOptions<T> extends SortableDefaults {
  /** Return `false` to prevent the item from being dragged. */
  canDrag?: (ctx: { item: T, index: number }) => boolean
  /** Disable sorting. Reactive. */
  disabled?: MaybeRefOrGetter<boolean>
  /**
   * Returns a stable identity for an item (like `:key` in `v-for`).
   * Optional: items fall back to their index.
   */
  getKey?: (item: T) => PropertyKey
  /** Start automatically after mount. Default: `true`. */
  immediate?: boolean
  /**
   * Sort with the keyboard: Space or Enter picks up the focused item, the arrow keys (and Home / End) move it,
   * Space or Enter drops it, and Escape cancels. Works with every engine. Default: `false`.
   *
   * Keys are handled when the item element itself (or its `handle`) has focus, so controls inside items
   * keep working. With `useSortable`, make the items (or handles) focusable yourself, e.g. `tabindex="0"`.
   */
  keyboard?: boolean
  /** Screen reader texts for keyboard sorting. Default: English. */
  announcements?: SortableAnnouncements<T>
  onStart?: (event: SortableStartEvent<T>) => void
  /** Called after the list was reordered (by a drag or by `move()`). */
  onReorder?: (event: SortableReorderEvent<T>) => void
  /** Called when a drag finishes, whether or not the order changed. */
  onEnd?: (event: SortableEndEvent<T>) => void
  /**
   * Options passed to the underlying engine as-is.
   *
   * **Engine-specific, no compatibility guarantee.** They may stop working
   * when the engine changes in a major release.
   */
  engineOptions?: Record<string, unknown>
}

/** The container: an element ref/getter, or a CSS selector resolved after mount. */
export type SortableTarget = MaybeRefOrGetter<HTMLElement | null | undefined> | string

export interface UseSortableReturn {
  /** `true` while a drag is in progress. */
  isDragging: Readonly<Ref<boolean>>
  /** Index of the dragged item, or `null`. */
  activeIndex: Readonly<Ref<number | null>>
  /** Index where the dragged item would land if dropped now, or `null`. */
  overIndex: Readonly<Ref<number | null>>
  /** Move an item programmatically (e.g. from an accessible "move up" button). */
  move: (from: number, to: number) => void
  /** Create the engine instance (called automatically unless `immediate: false`). */
  start: () => void
  /** Destroy the engine instance. */
  stop: () => void
}

/** Props shared by `<SortableList>` and `<SortableVirtualList>`. */
export interface SortableListProps<T> {
  /** Stable identity of an item, used as the `v-for` key. Required. */
  getKey: (item: T) => PropertyKey
  /** Tag of the list element. Default: `'div'`. */
  tag?: string
  /** Tag of each item wrapper. Default: `'div'`. */
  itemTag?: string
  handle?: string
  ignore?: string
  canDrag?: (ctx: { item: T, index: number }) => boolean
  disabled?: boolean
  axis?: SortableAxis
  activation?: SortableActivation
  animation?: number | false
  /**
   * Sort with the keyboard (see `UseSortableOptions.keyboard`). Each item becomes focusable,
   * unless `handle` is set: then make the handle focusable (e.g. a `<button>`). Default: `false`.
   */
  keyboard?: boolean
  /** Screen reader texts for keyboard sorting. Default: English. */
  announcements?: SortableAnnouncements<T>
  /** Engine-specific, no compatibility guarantee. */
  engineOptions?: Record<string, unknown>
}

/** Props of `<SortableVirtualList>`: the shared props plus virtualization settings. */
export interface SortableVirtualListProps<T> extends SortableListProps<T> {
  /** Estimated item size in px (height, or width when `axis` is `'horizontal'`). Default: `48`. */
  estimateSize?: number | ((index: number) => number)
  /** Number of items rendered outside the visible area. Default: `5`. */
  overscan?: number
  /**
   * What scrolls the list. Read once, when the component is created.
   * - `'self'` (default): the component is the scroll container. Give it a fixed height (or width).
   * - `'window'`: the list grows to its full size and scrolls with the page.
   */
  scrollTarget?: 'self' | 'window'
  /**
   * Number of columns. Above `1`, items are laid out in a grid, row by row, and are reordered left/right
   * (top/bottom with `axis: 'horizontal'`, where the columns become rows). Reactive. Default: `1`.
   * In a grid, `estimateSize` is the estimated row height, and each row is as tall as its tallest item.
   */
  columns?: number
  /** Space between items in pixels (between rows and between columns). Default: `0`. */
  gap?: number
}

/** Events shared by both components. */
export interface SortableListEmits<T> {
  start: [event: SortableStartEvent<T>]
  reorder: [event: SortableReorderEvent<T>]
  end: [event: SortableEndEvent<T>]
}

/** Default slot props shared by both components. */
export interface SortableListSlotProps<T> {
  item: T
  index: number
  /** `true` for the item being dragged. */
  isActive: boolean
  isDragging: boolean
}

/** Props of the `#preview` slot: the item being dragged. */
export interface SortableListPreviewSlotProps<T> {
  item: T
  index: number
}

/** Instance API exposed by both components (via template ref). */
export type SortableListExposed = Pick<UseSortableReturn, 'isDragging' | 'activeIndex' | 'overIndex' | 'move'>
