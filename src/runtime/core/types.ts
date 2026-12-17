import type { MaybeRefOrGetter, Ref } from 'vue'

/**
 * Public types of `@kurashina-design/nuxt-sortable`.
 *
 * These types are part of the stable public API and MUST NOT reference any
 * drag-and-drop engine (SortableJS etc.). Engine-specific settings go through
 * `engineOptions`, which carries no compatibility guarantee.
 */

/** Layout direction of the list. Default: `'vertical'`. */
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
  /**
   * True when no list accepted the drop: outside every list, Escape, a refused drop,
   * or a drop within a list with `reorder: false`. On cancellation, `newIndex === oldIndex`.
   * A pointer cancellation leaves the array untouched. A keyboard cancellation restores
   * the order at pickup. Dropping back at the original position in an accepting list is not a cancellation.
   */
  canceled: boolean
}

/** Identifies a list in `receive` and `send` events. */
export interface SortableListHandle {
  /** The `listId` of the list, or a generated id when it has none. */
  id: string
  /** The list element. */
  element: HTMLElement
}

/** An item moved (or was copied) from one list to another list in the same `group`. */
export interface SortableTransferEvent<T> {
  /** In `send`, the dragged item. In `receive`, the item added to the list: the copy made by `clone`, if any. */
  item: T
  from: SortableListHandle
  to: SortableListHandle
  /** Index of the item in the list it came from. */
  oldIndex: number
  /** Index of the item in the list it went to. */
  newIndex: number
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
  /** Items per grid lane. Affects drag and keyboard sorting; provide your own layout. Default: `1`. */
  columns?: number
  /** Return `false` to prevent the item from being dragged. */
  canDrag?: (ctx: { item: T, index: number }) => boolean
  /** Disable sorting: items cannot be dragged, and the list accepts no items from other lists. Reactive. */
  disabled?: MaybeRefOrGetter<boolean>
  /**
   * Whether items can be reordered inside this list. With `false`, items can still be dragged to other lists
   * of the `group` (for example a palette with `clone`), but a drag inside the list changes nothing.
   * `move()` still works. Reactive. Default: `true`.
   */
  reorder?: MaybeRefOrGetter<boolean>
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
  /**
   * Lists with the same `group` exchange items by dragging. Each list keeps its own array: on a drop, the item
   * is removed from one array and inserted into the other. Lists in a group should hold the same item type.
   * Moving or copying between a regular and a virtual list is unsupported in this version.
   */
  group?: string
  /** Identifies this list in `receive` and `send` events (`from.id`, `to.id`). Default: a generated id. */
  listId?: string
  /**
   * Dragging an item to another list copies it instead of moving it: this list keeps the item,
   * and the other list receives `clone(item)`. Return a copy with a new key.
   */
  clone?: (item: T) => T
  /** Whether this list accepts an item dragged from another list of its `group`. Default: always. */
  canDrop?: (ctx: { item: T, from: SortableListHandle }) => boolean
  onStart?: (event: SortableStartEvent<T>) => void
  /** Called after the list was reordered (by a drag or by `move()`). */
  onReorder?: (event: SortableReorderEvent<T>) => void
  /**
   * Called when a drag finishes, whether or not the order changed. For a drag to another list,
   * it is called on the list the drag started in, and `newIndex` is the index in the other list.
   */
  onEnd?: (event: SortableEndEvent<T>) => void
  /** Called on this list when it received an item from another list (its array is already updated). */
  onReceive?: (event: SortableTransferEvent<T>) => void
  /** Called on this list when one of its items was dragged to another list (also with `clone`). */
  onSend?: (event: SortableTransferEvent<T>) => void
  /**
   * Advanced engine-specific options. Module-owned settings and callbacks are protected.
   * Using this option voids the module's guarantees for events, v-model and consistent behavior.
   * Settings may stop working silently if the engine changes.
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
  /** Where the dragged item would land in this list. Resets to null when it cannot land here or the drag ends. */
  overIndex: Readonly<Ref<number | null>>
  /**
   * Cancel the sort in progress. A keyboard sort ends at once and restores the order from pickup.
   * A pointer drag cannot be stopped mid-gesture: it continues until release and then ends as canceled.
   * Either way `reorder`, `send` and `receive` do not fire and `end` reports `canceled: true`.
   */
  cancel: () => void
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
  /** Whether items can be reordered inside this list (see `UseSortableOptions.reorder`). Default: `true`. */
  reorder?: boolean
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
  /**
   * Lists with the same `group` exchange items by dragging.
   * Moving or copying between a regular and a virtual list is unsupported in this version.
   */
  group?: string
  /** Identifies this list in `receive` and `send` events. Default: a generated id. */
  listId?: string
  /** Dragging an item to another list copies it: return a copy with a new key. */
  clone?: (item: T) => T
  /** Whether this list accepts an item from another list of its `group`. Default: always. */
  canDrop?: (ctx: { item: T, from: SortableListHandle }) => boolean
  /** Advanced escape hatch with no behavior guarantee. Currently ignored by `<SortableVirtualList>`. */
  engineOptions?: Record<string, unknown>
  /**
   * Items per grid lane. Above `1`, a vertical list uses this many columns and a horizontal
   * list uses this many rows. Reactive. Default: `1`.
   */
  columns?: number
  /** Space between items in pixels, along both axes. Default: `0`. */
  gap?: number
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
}

/** Events shared by both components. */
export interface SortableListEmits<T> {
  start: [event: SortableStartEvent<T>]
  /** Persist same-list changes here. Keyboard moves update v-model before commit and Escape restores it. */
  reorder: [event: SortableReorderEvent<T>]
  end: [event: SortableEndEvent<T>]
  receive: [event: SortableTransferEvent<T>]
  send: [event: SortableTransferEvent<T>]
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
export type SortableListExposed = Pick<UseSortableReturn, 'isDragging' | 'activeIndex' | 'overIndex' | 'move' | 'cancel'>
