import type { SortableActivation, SortableAxis } from './types'

/**
 * INTERNAL engine contract. Not part of the public API.
 *
 * Responsibilities:
 * - The engine (via its adapter) detects drags and reports *intents* through `emit`.
 * - The module owns the data: it updates the array and lets Vue re-render.
 * - If the engine moves DOM nodes during a drag, the adapter MUST restore the
 *   original DOM order before calling `emit.drop` / `emit.cancel`.
 */

/** Options after defaults are merged. Engine-agnostic. */
export interface ResolvedEngineOptions {
  itemSelector?: string
  handle?: string
  ignore?: string
  axis: SortableAxis
  columns: number
  activation: SortableActivation
  animation?: number | false
  disabled: boolean
  /** Whether items can be reordered inside the list. When `false`, drags inside the list must not change the order. */
  reorder: boolean
}

export interface EngineCapabilities {
  activationDelay: boolean
  engineOptions: boolean
  activationTolerance: boolean
  activationTouchOnly: boolean
  animation: boolean
  keyboard: boolean
  /** Can replace the image that follows the pointer during a drag (`ctx.applyDragPreview`). */
  preview: boolean
  /** Works when only part of the list is rendered (virtual scrolling). */
  virtualization: boolean
  /** Can move items between lists of the same group (`ctx.transfer`). */
  transfer: boolean
}

/** Set when the list belongs to a group: items may be dragged to and from other lists of the group. */
export interface EngineTransfer {
  group: string
  /** Items dragged out of this list are copied, not moved. */
  clone: boolean
  /** Whether this list accepts the item being dragged from another list now. Call it while hovering. */
  canAccept: () => boolean
}

/** Where an indicator-style engine would draw the drop line: before or after the item at `index`. */
export interface DropIndicatorHint {
  index: number
  edge: 'before' | 'after'
}

/**
 * All indices are DATA indices (positions in the bound array), never DOM positions.
 * Use `ctx.getIndex(element)` to translate an item element.
 */
export interface EngineEmit {
  /** A drag started on the item at `index`. */
  start: (index: number) => void
  /**
   * The prospective drop index changed (`null` when outside the list).
   * Engines that don't move DOM nodes pass a `hint` so a drop indicator can be drawn.
   */
  over: (index: number | null, hint?: DropIndicatorHint | null) => void
  /**
   * The drag finished. `from === to` means the order did not change.
   * When the item was dropped in another list, pass that list's container as `target`;
   * `to` is then the data index in that list.
   */
  drop: (from: number, to: number, target?: HTMLElement) => void
  /** The drag was cancelled; the order must not change. */
  cancel: () => void
}

export interface EngineContext {
  container: HTMLElement
  /**
   * Item elements currently in the DOM. In a virtual list this is only the rendered subset,
   * so do not use positions in this array as data indices.
   */
  getItems: () => HTMLElement[]
  /** Number of items in the data (in a virtual list, more than are rendered). */
  getCount: () => number
  /** Data index of an item element, or `-1` if it is not an item of this list. */
  getIndex: (element: HTMLElement) => number
  /** The element that scrolls during a drag (virtual lists). Engines may use it for auto-scroll. */
  scrollElement?: HTMLElement
  /** Whether the item at `index` may be dragged. */
  canDrag: (index: number) => boolean
  options: ResolvedEngineOptions
  /**
   * Replaces the drag image with the user's preview, if there is one. Call it while the drag starts,
   * with the engine's `DataTransfer.setDragImage`. Does nothing without a preview.
   */
  applyDragPreview?: (setDragImage: (element: Element, x: number, y: number) => void) => void
  /** Moving items between lists. Absent when the list has no group, or the engine lacks `transfer`. */
  transfer?: EngineTransfer
  /** Raw, engine-specific options from the user. */
  engineOptions?: Record<string, unknown>
  emit: EngineEmit
}

export interface EngineInstance {
  update: (options: ResolvedEngineOptions) => void
  /** The set of items changed (re-register items for item-based engines). */
  refresh: () => void
  /** Undo engine-owned DOM changes before Vue renders an external list update. */
  invalidateDrag?: () => void
  destroy: () => void
}

export interface EngineAdapter {
  name: string
  capabilities: EngineCapabilities
  /** May load the engine lazily; must only be called on the client. */
  mount: (ctx: EngineContext) => Promise<EngineInstance>
}
