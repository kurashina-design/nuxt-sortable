import type Sortable from 'sortablejs'
import { createAutoScroll, refreshNativeDrag } from '../core/auto-scroll'
import type { EngineAdapter, EngineContext, EngineInstance, ResolvedEngineOptions } from '../core/engine'
import { holdPoint, reorderAxis } from '../core/grid'

/**
 * SortableJS adapter. This is the ONLY file allowed to depend on `sortablejs`.
 *
 * SortableJS moves the dragged element in the DOM during a drag. To keep Vue's
 * virtual DOM in sync, the element is put back where it was before the drop
 * intent is emitted; the module then updates the array and Vue re-renders.
 */

type SortableOptions = Sortable.Options
type SortableEvent = Sortable.SortableEvent & { originalEvent?: Event }

const lists = new WeakMap<Element, EngineContext>()
const updateDrag = new WeakMap<HTMLElement, () => void>()

function listAt(element: EventTarget | null): EngineContext | undefined {
  for (let node = element instanceof Element ? element : null; node; node = node.parentElement) {
    const list = lists.get(node)
    if (list)
      return list
  }
}

function hitTest(document: Document, event: Event): EventTarget | null {
  if (event.type === 'dragover' || event.type === 'drop')
    return event.target
  const touch = (event as TouchEvent).changedTouches?.[0]
  const point = touch ?? (event as MouseEvent)
  return document.elementFromPoint(point.clientX, point.clientY)
}

/** Callbacks the adapter relies on. User `engineOptions` with these names are chained, never replace them. */
const RESERVED_CALLBACKS = ['onChoose', 'onStart', 'onEnd', 'onChange', 'onClone', 'setData', 'onMove'] as const

/**
 * Options the module owns for transfers, reordering and edge scrolling.
 */
const SCROLL_OPTIONS = ['scroll', 'scrollSensitivity', 'scrollSpeed', 'bubbleScroll', 'forceAutoScrollFallback'] as const
const SWAP_OPTIONS = ['swapThreshold', 'invertSwap', 'invertedSwapThreshold'] as const
const OWNED_OPTIONS = ['group', 'sort', 'fallbackOffset', ...SCROLL_OPTIONS, ...SWAP_OPTIONS] as const
let warnedScrollOptions = false
let warnedSwapOptions = false

export function toSortableOptions(options: ResolvedEngineOptions): SortableOptions {
  const a = options.activation
  const result: SortableOptions = {
    disabled: options.disabled,
    scroll: false,
    swapThreshold: 1,
    invertSwap: true,
    invertedSwapThreshold: 1,
    // Items can still be dragged to other lists of the group.
    sort: options.reorder,
    // Our `itemSelector` always targets direct children.
    draggable: options.itemSelector ? `>${options.itemSelector}` : '>*',
    animation: options.animation === false ? 0 : (options.animation ?? 0),
    // Keep native behaviour (focus, text selection) on ignored elements.
    preventOnFilter: false,
    direction: reorderAxis(options.axis, options.columns),
  }
  if (options.handle)
    result.handle = options.handle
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
  if (import.meta.dev && !warnedScrollOptions && SCROLL_OPTIONS.some(key => Object.hasOwn(user, key))) {
    warnedScrollOptions = true
    console.warn('[nuxt-sortable] Scroll settings in engineOptions are ignored because the module manages auto-scroll.')
  }
  if (import.meta.dev && !warnedSwapOptions && SWAP_OPTIONS.some(key => Object.hasOwn(user, key))) {
    warnedSwapOptions = true
    console.warn('[nuxt-sortable] Swap settings in engineOptions are ignored because the module manages the drop position.')
  }
  const document = container.ownerDocument
  let nativeOver: DragEvent | undefined
  const autoScroll = createAutoScroll(document, () => ctx.options, () => {
    if (nativeOver)
      refreshNativeDrag(document, nativeOver)
  })

  let dragged: HTMLElement | null = null
  // Where the pointer pressed the dragged item, relative to its top-left corner.
  let grab = { x: 0, y: 0 }
  let originalNext: Node | null = null
  let startIndex = -1
  let hovered: EngineContext | undefined
  let shown: EngineContext | undefined
  let escaped = false
  let invalidated = false
  let tracking: AbortController | undefined
  // In clone mode, SortableJS leaves a copy of the dragged element in this list when it moves to another.
  let cloned: HTMLElement | null = null

  function accepts(list: EngineContext | undefined): list is EngineContext {
    if (!list || list.options.disabled)
      return false
    if (list === ctx)
      return ctx.options.reorder
    return !!transfer && list.transfer?.group === transfer.group && list.transfer.canAccept()
  }

  function showOver(list?: EngineContext, index?: number) {
    if (shown && shown !== list)
      shown.emit.over(null)
    shown = list
    if (list && index !== undefined)
      list.emit.over(index)
  }

  function refreshOver() {
    if (!escaped && dragged && accepts(hovered) && dragged.parentElement === hovered.container) {
      const index = hovered.getIndex(dragged)
      if (index >= 0) {
        showOver(hovered, index)
        return
      }
    }
    showOver()
  }

  function trackDrag() {
    tracking = new AbortController()
    const listener = { capture: true, signal: tracking.signal, passive: true }
    const track = (event: Event) => {
      if (event.type === 'dragover' && event.isTrusted)
        nativeOver = event as DragEvent
      hovered = listAt(hitTest(document, event))
      refreshOver()
      if (!escaped)
        autoScroll.move((event as TouchEvent).changedTouches?.[0] ?? event as MouseEvent)
    }
    for (const type of ['dragover', 'pointermove', 'mousemove', 'touchmove'])
      document.addEventListener(type, track, listener)
    // Stop scrolling on release even if SortableJS never reports the end of the drag.
    for (const type of ['pointerup', 'mouseup', 'touchend', 'touchcancel', 'dragend', 'drop'])
      document.addEventListener(type, () => autoScroll.stop(), listener)
    document.addEventListener('dragleave', (event) => {
      if (!event.relatedTarget && (event.target === document.documentElement || event.target === document.body)) {
        hovered = undefined
        refreshOver()
      }
    }, listener)
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        escaped = true
        stopTracking()
      }
    }, listener)
  }

  function stopTracking() {
    autoScroll.stop()
    nativeOver = undefined
    tracking?.abort()
    tracking = undefined
    if (dragged)
      updateDrag.delete(dragged)
    hovered = undefined
    showOver()
  }

  function removeClone() {
    if (cloned && cloned !== dragged)
      cloned.remove()
    cloned = null
  }

  /** Put the dragged element back to its pre-drag position. */
  function restoreDom() {
    if (!dragged || invalidated)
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
      let custom = false
      ctx.applyDragPreview?.((element, x, y) => {
        custom = true
        dataTransfer.setDragImage(element, x, y)
      })
      if (!custom) {
        const { x, y } = holdPoint(dragEl.getBoundingClientRect(), grab, ctx.options)
        dataTransfer.setDragImage(dragEl, x, y)
      }
      ;(user.setData as SortableOptions['setData'])?.(dataTransfer, dragEl)
    },
    onChoose(evt) {
      // Hold the image that follows the pointer at the item's centre on the reorder axis (see `holdPoint`).
      const press = (evt as SortableEvent).originalEvent
      const point = (press as TouchEvent | undefined)?.touches?.[0] ?? press as MouseEvent | undefined
      const rect = evt.item.getBoundingClientRect()
      grab = point ? { x: point.clientX - rect.left, y: point.clientY - rect.top } : { x: rect.width / 2, y: rect.height / 2 }
      const hold = holdPoint(rect, grab, ctx.options)
      // SortableJS's own copy on touch screens: shift it by the difference.
      sortable.option('fallbackOffset', { x: grab.x - hold.x, y: grab.y - hold.y })
      ;(user.onChoose as SortableOptions['onChoose'])?.(evt)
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
      escaped = false
      invalidated = false
      hovered = shown = ctx
      updateDrag.set(evt.item, refreshOver)
      trackDrag()
      const start = (evt as SortableEvent).originalEvent
      if (start)
        autoScroll.move((start as TouchEvent).changedTouches?.[0] ?? start as MouseEvent)
      emit.start(startIndex)
      ;(user.onStart as SortableOptions['onStart'])?.(evt)
    },
    onMove(evt, originalEvent) {
      if (invalidated)
        return false
      return user.onMove?.call(this, evt, originalEvent)
    },
    onChange(evt) {
      // This callback belongs to the list that received the DOM node, which may not be its source.
      updateDrag.get(evt.item)?.()
      ;(user.onChange as SortableOptions['onChange'])?.(evt)
    },
    onEnd(evt: SortableEvent) {
      // The engine reports the last DOM position even after a rejected drop or a native dragend.
      const release = evt.originalEvent
      const target = release && ['drop', 'pointerup', 'mouseup', 'touchend'].includes(release.type)
        ? listAt(hitTest(container.ownerDocument, release))
        : undefined
      const accepted = !escaped && accepts(target) && target.container === evt.to
      const to = evt.newDraggableIndex ?? startIndex
      stopTracking()
      cloned ??= evt.clone ?? null
      removeClone()
      restoreDom()
      dragged = null
      originalNext = null
      if (!accepted)
        emit.cancel()
      else if (target.container !== container)
        emit.drop(startIndex, to, target.container)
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
  lists.set(container, ctx)

  return {
    update(options) {
      ctx.options = options
      for (const [key, value] of Object.entries(toSortableOptions(options)))
        sortable.option(key as keyof SortableOptions, value as never)
    },
    invalidateDrag() {
      if (!dragged || invalidated)
        return
      restoreDom()
      invalidated = true
      escaped = true
      stopTracking()
    },
    refresh() {
      // SortableJS discovers items from the container on each drag; nothing to do.
    },
    destroy() {
      lists.delete(container)
      if (dragged) {
        stopTracking()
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
    engineOptions: true,
    activationTolerance: true,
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
