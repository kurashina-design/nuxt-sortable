import type Sortable from 'sortablejs'
import type { EngineAdapter, EngineContext, EngineInstance, ResolvedEngineOptions } from '../core/engine'

/**
 * SortableJS adapter. This is the ONLY file allowed to depend on `sortablejs`.
 *
 * SortableJS moves the dragged element in the DOM during a drag. To keep Vue's
 * virtual DOM in sync, the element is put back where it was before the drop
 * intent is emitted; the module then updates the array and Vue re-renders.
 */

type SortableOptions = Sortable.Options

/** Callbacks the adapter relies on. User `engineOptions` with these names are chained, never replace them. */
const RESERVED_CALLBACKS = ['onStart', 'onEnd', 'onChange', 'onClone', 'setData'] as const

/**
 * Options the module owns. User `engineOptions` with these names are ignored: SortableJS would move
 * elements between lists without the module updating the arrays, and `sort` is the `reorder` option.
 */
const OWNED_OPTIONS = ['group', 'sort'] as const

export function toSortableOptions(options: ResolvedEngineOptions): SortableOptions {
  const a = options.activation
  const result: SortableOptions = {
    disabled: options.disabled,
    // Items can still be dragged to other lists of the group.
    sort: options.reorder,
    // Our `itemSelector` always targets direct children.
    draggable: options.itemSelector ? `>${options.itemSelector}` : '>*',
    animation: options.animation === false ? 0 : (options.animation ?? 0),
    // Keep native behaviour (focus, text selection) on ignored elements.
    preventOnFilter: false,
  }
  if (options.handle)
    result.handle = options.handle
  if (options.axis)
    result.direction = options.axis
  if (a.delay !== undefined)
    result.delay = a.delay
  if (a.touchOnly !== undefined)
    result.delayOnTouchOnly = a.touchOnly
  if (a.tolerance !== undefined)
    result.touchStartThreshold = a.tolerance
  return result
}

export function createSortableJsInstance(SortableCtor: typeof Sortable, ctx: EngineContext): EngineInstance {
  const { container, emit } = ctx
  const user = (ctx.engineOptions ?? {}) as Partial<SortableOptions> & Record<string, unknown>

  let dragged: HTMLElement | null = null
  let originalNext: Node | null = null
  let startIndex = -1
  // In clone mode, SortableJS leaves a copy of the dragged element in this list when it moves to another.
  let cloned: HTMLElement | null = null

  function removeClone() {
    if (cloned && cloned !== dragged)
      cloned.remove()
    cloned = null
  }

  /** Put the dragged element back to its pre-drag position. */
  function restoreDom() {
    if (!dragged)
      return
    if (dragged.parentNode !== container || dragged.nextSibling !== originalNext)
      container.insertBefore(dragged, originalNext)
  }

  function isIgnored(evt: Event | TouchEvent, item: HTMLElement): boolean {
    const ignore = ctx.options.ignore
    const origin = evt.target
    if (ignore && origin instanceof Element) {
      const hit = origin.closest(ignore)
      if (hit && item.contains(hit))
        return true
    }
    const index = ctx.getIndex(item)
    return index === -1 || !ctx.canDrag(index)
  }

  const transfer = ctx.transfer
  const own: SortableOptions = {
    ...toSortableOptions(ctx.options),
    filter: (evt, item) => isIgnored(evt, item),
    // Without a group, SortableJS keeps items in their list (each instance gets a unique group).
    ...(transfer
      ? { group: { name: transfer.group, pull: transfer.clone ? 'clone' : true, put: () => transfer.canAccept() } }
      : {}),
    // Called on native drag start only (not in SortableJS's fallback mode, used for touch).
    setData(dataTransfer, dragEl) {
      // SortableJS's default.
      dataTransfer.setData('Text', dragEl.textContent ?? '')
      ctx.applyDragPreview?.((element, x, y) => dataTransfer.setDragImage(element, x, y))
      ;(user.setData as SortableOptions['setData'])?.(dataTransfer, dragEl)
    },
    onClone(evt) {
      cloned = evt.clone
      ;(user.onClone as SortableOptions['onClone'])?.(evt)
    },
    onStart(evt) {
      dragged = evt.item
      originalNext = evt.item.nextSibling
      // SortableJS only runs on fully rendered lists, so DOM order equals data order.
      startIndex = ctx.getIndex(evt.item)
      emit.start(startIndex)
      ;(user.onStart as SortableOptions['onStart'])?.(evt)
    },
    onChange(evt) {
      // While the item is over another list, it has no position in this one.
      const inThisList = !evt.to || evt.to === container
      emit.over(inThisList ? (evt.newDraggableIndex ?? null) : null)
      ;(user.onChange as SortableOptions['onChange'])?.(evt)
    },
    onEnd(evt) {
      // `newDraggableIndex` is the position in the list where the item was dropped.
      const target = evt.to && evt.to !== container ? evt.to : undefined
      cloned ??= evt.clone ?? null
      removeClone()
      restoreDom()
      const to = evt.newDraggableIndex ?? startIndex
      dragged = null
      originalNext = null
      if (target)
        emit.drop(startIndex, to, target)
      else
        emit.drop(startIndex, to)
      ;(user.onEnd as SortableOptions['onEnd'])?.(evt)
    },
  }

  const passthrough = Object.fromEntries(
    Object.entries(user).filter(([key]) =>
      !(RESERVED_CALLBACKS as readonly string[]).includes(key) && !(OWNED_OPTIONS as readonly string[]).includes(key)),
  )
  const sortable = SortableCtor.create(container, { ...passthrough, ...own })

  return {
    update(options) {
      ctx.options = options
      for (const [key, value] of Object.entries(toSortableOptions(options)))
        sortable.option(key as keyof SortableOptions, value as never)
    },
    refresh() {
      // SortableJS discovers items from the container on each drag; nothing to do.
    },
    destroy() {
      if (dragged) {
        removeClone()
        restoreDom()
        dragged = null
        emit.cancel()
      }
      sortable.destroy()
    },
  }
}

export const sortableJsAdapter: EngineAdapter = {
  name: 'sortablejs',
  capabilities: {
    activationDelay: true,
    activationTolerance: true,
    activationDistance: false,
    activationTouchOnly: true,
    animation: true,
    // Native drags only: SortableJS draws its own copy of the item on touch screens.
    preview: true,
    keyboard: false,
    virtualization: false,
    transfer: true,
  },
  async mount(ctx) {
    // Loaded lazily so the engine never runs (or ships) on the server.
    const { default: SortableCtor } = await import('sortablejs')
    return createSortableJsInstance(SortableCtor, ctx)
  },
}
