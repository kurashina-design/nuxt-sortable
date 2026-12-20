import type { CleanupFn } from '@atlaskit/pragmatic-drag-and-drop/types'
import { createAutoScroll, refreshNativeDrag } from '../core/auto-scroll'
import type { Edge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/types'
import type { DropIndicatorHint, EngineAdapter, EngineContext, EngineInstance } from '../core/engine'
import { registerTouch } from './touch'
import { holdPoint, reorderAxis } from '../core/grid'

/**
 * Pragmatic drag and drop adapter. Together with `../adapters/sortablejs.ts`, this is the only place
 * allowed to depend on a drag-and-drop engine. Its packages are OPTIONAL peer dependencies, loaded lazily.
 *
 * Pragmatic never moves DOM nodes and identifies items by data, so it works with virtual
 * lists where only some items are rendered. Instead of moving items live, it reports a drop
 * indicator hint (`emit.over(index, hint)`).
 */

const INSTANCE = '__nuxtSortableInstance'
const INDEX = '__nuxtSortableIndex'
/** Marks the drop target that covers the whole list (the space around and between items). */
const LIST = '__nuxtSortableList'
/** The group of the list a dragged item comes from. */
const GROUP = '__nuxtSortableGroup'

/** The subset of the Pragmatic API this adapter uses. Injected so it can be tested and lazily loaded. */
export interface PragmaticApi {
  draggable: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').draggable
  dropTargetForElements: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').dropTargetForElements
  monitorForElements: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').monitorForElements
  combine: typeof import('@atlaskit/pragmatic-drag-and-drop/utils/combine').combine
  attachClosestEdge: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/attach-closest-edge').attachClosestEdge
  extractClosestEdge: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/extract-closest-edge').extractClosestEdge
  getReorderDestinationIndex: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index').getReorderDestinationIndex
}

interface Registration {
  handle: Element | null
  cleanup: CleanupFn
}

interface Destination {
  to: number
  /** Where to draw the drop line. `null` in an empty list. */
  hint: DropIndicatorHint | null
}

interface DropTarget {
  data: Record<string | symbol, unknown>
}

type Input = { clientX: number, clientY: number } | undefined

/** What a list offers to drags from other lists of its group. */
interface ForeignTarget {
  container: HTMLElement
  /** Where an item from another list would be inserted, or `null`. */
  insertion: (target: DropTarget, input: Input) => Destination | null
}

/** Mounted lists by their instance id, so a drag can find the list it is dropped on. */
const foreignTargets = new Map<object, ForeignTarget>()

export function createPragmaticInstance(api: PragmaticApi, ctx: EngineContext): EngineInstance {
  const { container, emit } = ctx
  // A unique object identifies this list, so drags from other lists are ignored.
  const instanceId = {}
  const registrations = new Map<HTMLElement, Registration>()
  let pointerTarget: Element | null = null
  let startIndex = -1
  let dragging = false
  // Last destination over an item. Kept while the pointer crosses the space between items.
  let lastDestination: Destination | null = null

  const axis = () => reorderAxis(ctx.options.axis, ctx.options.columns)
  const isOwn = (data: Record<string | symbol, unknown>) => data[INSTANCE] === instanceId
  const group = ctx.transfer?.group
  /** A drag from another list of this list's group. */
  const isSameGroup = (data: Record<string | symbol, unknown>) =>
    group !== undefined && !isOwn(data) && data[GROUP] === group
  /**
   * Whether this list accepts the item being dragged now: its own (unless `reorder` is off),
   * or one from its group.
   */
  const accepts = (data: Record<string | symbol, unknown>) =>
    !ctx.options.disabled && ((isOwn(data) && ctx.options.reorder) || (isSameGroup(data) && !!ctx.transfer?.canAccept()))
  const findHandle = (el: HTMLElement) => (ctx.options.handle ? el.querySelector(ctx.options.handle) : null)

  // Pragmatic's canDrag() does not receive the pressed element, so remember it here for `ignore`.
  const onPointerDown = (event: Event) => {
    pointerTarget = event.target instanceof Element ? event.target : null
  }
  container.addEventListener('pointerdown', onPointerDown, true)

  function canDragItem(el: HTMLElement, handle: Element | null): boolean {
    if (dragging || ctx.options.disabled)
      return false
    if (ctx.options.handle && !handle)
      return false
    const ignore = ctx.options.ignore
    if (ignore && pointerTarget) {
      const hit = pointerTarget.closest(ignore)
      if (hit && el.contains(hit))
        return false
    }
    const index = ctx.getIndex(el)
    return index !== -1 && ctx.canDrag(index)
  }

  function register(el: HTMLElement): Registration {
    const handle = findHandle(el)
    const cleanup = api.combine(
      api.draggable({
        element: el,
        dragHandle: handle ?? undefined,
        canDrag: () => canDragItem(el, handle),
        getInitialData: () => ({ [INSTANCE]: instanceId, [INDEX]: ctx.getIndex(el), [GROUP]: group }),
        onGenerateDragPreview: ({ nativeSetDragImage, location }) => {
          if (!nativeSetDragImage)
            return
          let custom = false
          ctx.applyDragPreview?.((element, x, y) => {
            custom = true
            nativeSetDragImage(element, x, y)
          })
          if (!custom) {
            // Hold the image at the item's centre on the reorder axis (see `holdPoint`).
            const rect = el.getBoundingClientRect()
            const input = location.current.input
            const { x, y } = holdPoint(rect, { x: input.clientX - rect.left, y: input.clientY - rect.top }, ctx.options)
            nativeSetDragImage(el, x, y)
          }
        },
      }),
      api.dropTargetForElements({
        element: el,
        canDrop: ({ source }) => accepts(source.data),
        getData: ({ input, element }) => api.attachClosestEdge(
          { [INSTANCE]: instanceId, [INDEX]: ctx.getIndex(el) },
          { input, element, allowedEdges: axis() === 'horizontal' ? ['left', 'right'] : ['top', 'bottom'] },
        ),
      }),
    )
    return { handle, cleanup }
  }

  /** Registers new item elements and drops registrations of removed ones. */
  function sync() {
    const current = new Set(ctx.getItems())
    for (const [el, reg] of registrations) {
      if (!current.has(el)) {
        reg.cleanup()
        registrations.delete(el)
      }
    }
    for (const el of current) {
      const existing = registrations.get(el)
      // Re-register when the handle element was re-rendered, but never the item being dragged.
      if (existing && (dragging || existing.handle === findHandle(el)))
        continue
      existing?.cleanup()
      registrations.set(el, register(el))
    }
  }

  function destinationOverItem(indexOfTarget: number, edge: Edge | null): Destination {
    const to = api.getReorderDestinationIndex({ startIndex, indexOfTarget, closestEdgeOfTarget: edge, axis: axis() })
    const before = edge === 'top' || edge === 'left'
    return { to, hint: { index: indexOfTarget, edge: before ? 'before' : 'after' } }
  }

  /** The pointer is over the list but not over an item: beyond the first or last item, or between two. */
  function destinationOverList(input: { clientX: number, clientY: number } | undefined): Destination | null {
    const last = ctx.getCount() - 1
    if (input && last >= 0) {
      // In a grid, the first and last lanes are separated along the layout axis.
      // Crossing the edge of a single item along the reorder axis doesn't leave the grid.
      const horizontal = ctx.options.axis === 'horizontal'
      const pointer = horizontal ? input.clientX : input.clientY
      const reorderHorizontal = axis() === 'horizontal'
      for (const el of ctx.getItems()) {
        const index = ctx.getIndex(el)
        if (index !== 0 && index !== last)
          continue
        const rect = el.getBoundingClientRect()
        if (index === last && pointer >= (horizontal ? rect.right : rect.bottom))
          return destinationOverItem(last, reorderHorizontal ? 'right' : 'bottom')
        if (index === 0 && pointer <= (horizontal ? rect.left : rect.top))
          return destinationOverItem(0, reorderHorizontal ? 'left' : 'top')
      }
    }
    return lastDestination
  }

  function destination(target: DropTarget | undefined, input?: { clientX: number, clientY: number }): Destination | null {
    if (!target || !isOwn(target.data))
      return null
    if (target.data[LIST])
      return destinationOverList(input)
    const indexOfTarget = target.data[INDEX]
    if (typeof indexOfTarget !== 'number' || indexOfTarget < 0)
      return null
    lastDestination = destinationOverItem(indexOfTarget, api.extractClosestEdge(target.data))
    return lastDestination
  }

  // Last insertion point of an item from another list, kept while crossing the space between items.
  let lastInsertion: Destination | null = null

  /** Where an item from another list would land: before or after the item under the pointer. */
  function insertion(target: DropTarget, input: Input): Destination | null {
    const count = ctx.getCount()
    if (target.data[LIST]) {
      if (count === 0)
        return { to: 0, hint: null }
      const horizontal = ctx.options.axis === 'horizontal'
      const pointer = input ? (horizontal ? input.clientX : input.clientY) : undefined
      for (const el of ctx.getItems()) {
        const index = ctx.getIndex(el)
        if (pointer === undefined || (index !== 0 && index !== count - 1))
          continue
        const rect = el.getBoundingClientRect()
        if (index === count - 1 && pointer >= (horizontal ? rect.right : rect.bottom))
          return (lastInsertion = { to: count, hint: { index, edge: 'after' } })
        if (index === 0 && pointer <= (horizontal ? rect.left : rect.top))
          return (lastInsertion = { to: 0, hint: { index, edge: 'before' } })
      }
      return lastInsertion
    }
    const index = target.data[INDEX]
    if (typeof index !== 'number' || index < 0)
      return null
    const edge = api.extractClosestEdge(target.data)
    const after = edge === 'bottom' || edge === 'right'
    lastInsertion = { to: after ? index + 1 : index, hint: { index, edge: after ? 'after' : 'before' } }
    return lastInsertion
  }

  /** The list (and the destination in it) under the pointer, when it is another list of the group. */
  function foreignDestination(target: DropTarget | undefined, input: Input) {
    const owner = target?.data[INSTANCE]
    if (!target || !owner || owner === instanceId)
      return null
    const list = foreignTargets.get(owner)
    const dest = list?.insertion(target, input)
    return list && dest ? { container: list.container, to: dest.to } : null
  }

  if (group !== undefined)
    foreignTargets.set(instanceId, { container, insertion })

  // Whether this list shows an indicator for a drag from another list.
  let showingForeign = false

  function begin(index: number) {
    dragging = true
    startIndex = index
    lastDestination = null
    emit.start(index)
  }

  const document = container.ownerDocument
  let nativeTracking: AbortController | undefined
  let nativeOver: DragEvent | undefined
  const autoScroll = createAutoScroll(document, () => ctx.options, () => {
    if (nativeOver)
      refreshNativeDrag(document, nativeOver)
  })
  function stopAutoScroll() {
    nativeTracking?.abort()
    nativeTracking = undefined
    nativeOver = undefined
    autoScroll.stop()
  }
  let scrollInvalidated = false
  const touch = registerTouch({
    ctx,
    pick(target) {
      pointerTarget = target
      const row = ctx.getItems().find(el => el.contains(target))
      if (!row)
        return
      const handle = findHandle(row)
      if ((!handle || handle.contains(target)) && canDragItem(row, handle))
        return row
    },
    begin,
    finish() {
      dragging = false
      lastDestination = null
    },
    clear() {
      lastInsertion = null
      emit.over(null, null)
    },
    hover(target, point, source) {
      const own = source.ctx === ctx
      if (ctx.options.disabled || (own
        ? !ctx.options.reorder
        : !group || group !== source.ctx.transfer?.group || !ctx.transfer?.canAccept()))
        return
      const row = ctx.getItems().find(el => el.contains(target))
      const { clientX, clientY, pageX, pageY } = point
      const data = row
        ? api.attachClosestEdge({ [INSTANCE]: instanceId, [INDEX]: ctx.getIndex(row) }, {
            element: row,
            input: { clientX, clientY, pageX, pageY, altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, button: 0, buttons: 1 },
            allowedEdges: axis() === 'horizontal' ? ['left', 'right'] : ['top', 'bottom'],
          })
        : { [INSTANCE]: instanceId, [LIST]: true }
      const dest = own ? destination({ data }, point) : insertion({ data }, point)
      emit.over(dest?.to ?? null, dest && (!own || dest.to !== startIndex) ? dest.hint : null)
      return dest?.to
    },
  })

  const cleanups: CleanupFn[] = [
    api.monitorForElements({
      canMonitor: ({ source }) => isOwn(source.data),
      onDragStart: ({ source, location }) => {
        scrollInvalidated = false
        nativeTracking = new AbortController()
        document.addEventListener('dragover', (event) => {
          if (event.isTrusted)
            nativeOver = event
        }, { capture: true, signal: nativeTracking.signal })
        // Stop scrolling on release even if the drop is never reported.
        for (const type of ['dragend', 'drop'])
          document.addEventListener(type, () => autoScroll.stop(), { capture: true, signal: nativeTracking.signal })
        if (location.current.input)
          autoScroll.move(location.current.input)
        begin(typeof source.data[INDEX] === 'number' ? source.data[INDEX] : -1)
      },
      onDrag: ({ location }) => {
        if (!scrollInvalidated && location.current.input)
          autoScroll.move(location.current.input)
        const dest = destination(location.current.dropTargets[0], location.current.input)
        // No indicator when dropping here would not change the order.
        emit.over(dest ? dest.to : null, dest && dest.to !== startIndex ? dest.hint : null)
      },
      onDrop: ({ location }) => {
        stopAutoScroll()
        dragging = false
        const target = location.current.dropTargets[0]
        const dest = destination(target, location.current.input)
        const foreign = dest ? null : foreignDestination(target, location.current.input)
        lastDestination = null
        if (dest)
          emit.drop(startIndex, dest.to)
        else if (foreign)
          emit.drop(startIndex, foreign.to, foreign.container)
        else
          emit.cancel()
        sync()
      },
    }),
    // Drags from other lists of the group: show where the item would land in this list.
    api.monitorForElements({
      canMonitor: ({ source }) => isSameGroup(source.data),
      onDrag: ({ location, source }) => {
        const target = location.current.dropTargets[0]
        const dest = target && isOwn(target.data) && accepts(source.data)
          ? insertion(target, location.current.input)
          : null
        if (dest) {
          showingForeign = true
          emit.over(dest.to, dest.hint)
        }
        else if (showingForeign) {
          showingForeign = false
          lastInsertion = null
          emit.over(null, null)
        }
      },
      onDrop: () => {
        lastInsertion = null
        if (showingForeign) {
          showingForeign = false
          emit.over(null, null)
        }
      },
    }),
    // The whole list is a drop target too, so dropping in the empty space after the last item
    // (or between items) does not cancel the drag. Item targets are nested inside and win.
    api.dropTargetForElements({
      element: ctx.scrollElement ?? container,
      canDrop: ({ source }) => accepts(source.data),
      getData: () => ({ [INSTANCE]: instanceId, [LIST]: true }),
    }),
  ]

  // Items appear and disappear as Vue re-renders (and as a virtual list scrolls).
  const observer = new MutationObserver(() => sync())
  observer.observe(container, { childList: true, subtree: true })
  sync()

  return {
    update(options) {
      ctx.options = options
    },
    refresh: sync,
    invalidateDrag() {
      scrollInvalidated = true
      stopAutoScroll()
      touch.invalidate()
    },
    destroy() {
      stopAutoScroll()
      touch.destroy()
      observer.disconnect()
      container.removeEventListener('pointerdown', onPointerDown, true)
      for (const reg of registrations.values())
        reg.cleanup()
      registrations.clear()
      for (const cleanup of cleanups)
        cleanup()
      foreignTargets.delete(instanceId)
      if (dragging) {
        dragging = false
        emit.cancel()
      }
    },
  }
}

export const pragmaticAdapter: EngineAdapter = {
  name: 'pragmatic-drag-and-drop',
  capabilities: {
    // Native HTML5 drag and drop: activation is controlled by the browser.
    activationDelay: false,
    engineOptions: false,
    activationTolerance: false,
    activationTouchOnly: false,
    animation: false,
    keyboard: false,
    preview: true,
    virtualization: true,
    // Between lists using this engine. Not with lists of another engine.
    transfer: true,
  },
  async mount(ctx) {
    // Loaded lazily so the engine never runs (or ships) on the server.
    const [adapter, combine, attach, extract, reorder] = await Promise.all([
      import('@atlaskit/pragmatic-drag-and-drop/element/adapter'),
      import('@atlaskit/pragmatic-drag-and-drop/utils/combine'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/attach-closest-edge'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/extract-closest-edge'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index'),
    ])
    return createPragmaticInstance({
      draggable: adapter.draggable,
      dropTargetForElements: adapter.dropTargetForElements,
      monitorForElements: adapter.monitorForElements,
      combine: combine.combine,
      attachClosestEdge: attach.attachClosestEdge,
      extractClosestEdge: extract.extractClosestEdge,
      getReorderDestinationIndex: reorder.getReorderDestinationIndex,
    }, ctx)
  },
}
