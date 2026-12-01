import type { CleanupFn } from '@atlaskit/pragmatic-drag-and-drop/types'
import type { Edge } from '@atlaskit/pragmatic-drag-and-drop-hitbox/types'
import type { DropIndicatorHint, EngineAdapter, EngineContext, EngineInstance } from '../core/engine'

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

/** The subset of the Pragmatic API this adapter uses. Injected so it can be tested and lazily loaded. */
export interface PragmaticApi {
  draggable: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').draggable
  dropTargetForElements: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').dropTargetForElements
  monitorForElements: typeof import('@atlaskit/pragmatic-drag-and-drop/element/adapter').monitorForElements
  combine: typeof import('@atlaskit/pragmatic-drag-and-drop/utils/combine').combine
  attachClosestEdge: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/attach-closest-edge').attachClosestEdge
  extractClosestEdge: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/extract-closest-edge').extractClosestEdge
  getReorderDestinationIndex: typeof import('@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index').getReorderDestinationIndex
  autoScrollForElements: typeof import('@atlaskit/pragmatic-drag-and-drop-auto-scroll/element').autoScrollForElements
  autoScrollWindowForElements: typeof import('@atlaskit/pragmatic-drag-and-drop-auto-scroll/element').autoScrollWindowForElements
}

interface Registration {
  handle: Element | null
  cleanup: CleanupFn
}

interface Destination {
  to: number
  hint: DropIndicatorHint
}

interface DropTarget {
  data: Record<string | symbol, unknown>
}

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

  const axis = () => (ctx.options.axis === 'horizontal' ? 'horizontal' : 'vertical')
  const isOwn = (data: Record<string | symbol, unknown>) => data[INSTANCE] === instanceId
  const findHandle = (el: HTMLElement) => (ctx.options.handle ? el.querySelector(ctx.options.handle) : null)

  // Pragmatic's canDrag() does not receive the pressed element, so remember it here for `ignore`.
  const onPointerDown = (event: Event) => {
    pointerTarget = event.target instanceof Element ? event.target : null
  }
  container.addEventListener('pointerdown', onPointerDown, true)

  function canDragItem(el: HTMLElement, handle: Element | null): boolean {
    if (ctx.options.disabled)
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
        getInitialData: () => ({ [INSTANCE]: instanceId, [INDEX]: ctx.getIndex(el) }),
        onGenerateDragPreview: ({ nativeSetDragImage }) => {
          if (nativeSetDragImage)
            ctx.applyDragPreview?.((element, x, y) => nativeSetDragImage(element, x, y))
        },
      }),
      api.dropTargetForElements({
        element: el,
        canDrop: ({ source }) => isOwn(source.data),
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
      const horizontal = axis() === 'horizontal'
      const pointer = horizontal ? input.clientX : input.clientY
      for (const el of ctx.getItems()) {
        const index = ctx.getIndex(el)
        if (index !== 0 && index !== last)
          continue
        const rect = el.getBoundingClientRect()
        if (index === last && pointer >= (horizontal ? rect.right : rect.bottom))
          return destinationOverItem(last, horizontal ? 'right' : 'bottom')
        if (index === 0 && pointer <= (horizontal ? rect.left : rect.top))
          return destinationOverItem(0, horizontal ? 'left' : 'top')
      }
    }
    return lastDestination
  }

  function destination(target: DropTarget | undefined, input?: { clientX: number, clientY: number }): Destination | null {
    if (!target)
      return null
    if (target.data[LIST])
      return destinationOverList(input)
    const indexOfTarget = target.data[INDEX]
    if (typeof indexOfTarget !== 'number' || indexOfTarget < 0)
      return null
    lastDestination = destinationOverItem(indexOfTarget, api.extractClosestEdge(target.data))
    return lastDestination
  }

  const cleanups: CleanupFn[] = [
    api.monitorForElements({
      canMonitor: ({ source }) => isOwn(source.data),
      onDragStart: ({ source }) => {
        dragging = true
        startIndex = typeof source.data[INDEX] === 'number' ? source.data[INDEX] : -1
        lastDestination = null
        emit.start(startIndex)
      },
      onDrag: ({ location }) => {
        const dest = destination(location.current.dropTargets[0], location.current.input)
        // No indicator when dropping here would not change the order.
        emit.over(dest ? dest.to : null, dest && dest.to !== startIndex ? dest.hint : null)
      },
      onDrop: ({ location }) => {
        dragging = false
        const dest = destination(location.current.dropTargets[0], location.current.input)
        lastDestination = null
        if (dest)
          emit.drop(startIndex, dest.to)
        else
          emit.cancel()
        sync()
      },
    }),
    // The whole list is a drop target too, so dropping in the empty space after the last item
    // (or between items) does not cancel the drag. Item targets are nested inside and win.
    api.dropTargetForElements({
      element: ctx.scrollElement ?? container,
      canDrop: ({ source }) => isOwn(source.data),
      getData: () => ({ [INSTANCE]: instanceId, [LIST]: true }),
    }),
    api.autoScrollWindowForElements({ canScroll: ({ source }) => isOwn(source.data) }),
  ]
  if (ctx.scrollElement)
    cleanups.push(api.autoScrollForElements({ element: ctx.scrollElement, canScroll: ({ source }) => isOwn(source.data) }))

  // Items appear and disappear as Vue re-renders (and as a virtual list scrolls).
  const observer = new MutationObserver(() => sync())
  observer.observe(container, { childList: true, subtree: true })
  sync()

  return {
    update(options) {
      ctx.options = options
    },
    refresh: sync,
    destroy() {
      observer.disconnect()
      container.removeEventListener('pointerdown', onPointerDown, true)
      for (const reg of registrations.values())
        reg.cleanup()
      registrations.clear()
      for (const cleanup of cleanups)
        cleanup()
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
    activationTolerance: false,
    activationDistance: false,
    activationTouchOnly: false,
    animation: false,
    keyboard: false,
    preview: true,
    virtualization: true,
    // Not yet: moving items between virtual lists comes later.
    transfer: false,
  },
  async mount(ctx) {
    // Loaded lazily so the engine never runs (or ships) on the server.
    const [adapter, combine, attach, extract, reorder, autoScroll] = await Promise.all([
      import('@atlaskit/pragmatic-drag-and-drop/element/adapter'),
      import('@atlaskit/pragmatic-drag-and-drop/utils/combine'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/attach-closest-edge'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge/extract-closest-edge'),
      import('@atlaskit/pragmatic-drag-and-drop-hitbox/util/get-reorder-destination-index'),
      import('@atlaskit/pragmatic-drag-and-drop-auto-scroll/element'),
    ])
    return createPragmaticInstance({
      draggable: adapter.draggable,
      dropTargetForElements: adapter.dropTargetForElements,
      monitorForElements: adapter.monitorForElements,
      combine: combine.combine,
      attachClosestEdge: attach.attachClosestEdge,
      extractClosestEdge: extract.extractClosestEdge,
      getReorderDestinationIndex: reorder.getReorderDestinationIndex,
      autoScrollForElements: autoScroll.autoScrollForElements,
      autoScrollWindowForElements: autoScroll.autoScrollWindowForElements,
    }, ctx)
  },
}
