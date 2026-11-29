import { vi } from 'vitest'
import type { PragmaticApi } from '../../../src/runtime/adapters/pragmatic'

type Data = Record<string | symbol, unknown>

interface DraggableEntry {
  element: HTMLElement
  dragHandle?: Element
  canDrag?: (args: unknown) => boolean
  getInitialData?: (args: unknown) => Data
}

interface DropTargetEntry {
  element: HTMLElement
  canDrop?: (args: { source: { data: Data } }) => boolean
  getData?: (args: { input: unknown, element: HTMLElement }) => Data
}

interface MonitorEntry {
  canMonitor?: (args: { source: { data: Data } }) => boolean
  onDragStart?: (args: { source: { data: Data } }) => void
  onDrag?: (args: { location: { current: { dropTargets: { data: Data }[] } } }) => void
  onDrop?: (args: { location: { current: { dropTargets: { data: Data }[] } } }) => void
}

/**
 * A minimal stand-in for Pragmatic drag and drop. It records registrations and lets tests
 * simulate a drag as the real engine would report it. The edge is carried in the data under `edge`.
 */
export function createFakePragmatic() {
  const draggables = new Set<DraggableEntry>()
  const dropTargets = new Set<DropTargetEntry>()
  const monitors = new Set<MonitorEntry>()
  const autoScroll = vi.fn()
  let pendingEdge: 'top' | 'bottom' | 'left' | 'right' = 'bottom'

  const register = <T>(set: Set<T>, entry: T) => {
    set.add(entry)
    return () => {
      set.delete(entry)
    }
  }

  const api: PragmaticApi = {
    draggable: (args => register(draggables, args as unknown as DraggableEntry)) as PragmaticApi['draggable'],
    dropTargetForElements: (args => register(dropTargets, args as unknown as DropTargetEntry)) as PragmaticApi['dropTargetForElements'],
    monitorForElements: (args => register(monitors, args as unknown as MonitorEntry)) as PragmaticApi['monitorForElements'],
    combine: ((...fns: (() => void)[]) => () => fns.forEach(fn => fn())) as PragmaticApi['combine'],
    attachClosestEdge: ((data: Data) => ({ ...data, edge: pendingEdge })) as PragmaticApi['attachClosestEdge'],
    extractClosestEdge: ((data: Data) => (data.edge as 'top' | 'bottom' | 'left' | 'right') ?? null) as PragmaticApi['extractClosestEdge'],
    // Same algorithm as @atlaskit/pragmatic-drag-and-drop-hitbox.
    getReorderDestinationIndex: (({ startIndex, indexOfTarget, closestEdgeOfTarget, axis }) => {
      if (startIndex === -1 || indexOfTarget === -1 || closestEdgeOfTarget == null)
        return startIndex
      if (startIndex === indexOfTarget)
        return startIndex
      const isGoingAfter = (axis === 'vertical' && closestEdgeOfTarget === 'bottom') || (axis === 'horizontal' && closestEdgeOfTarget === 'right')
      const isMovingForward = startIndex < indexOfTarget
      if (isMovingForward)
        return isGoingAfter ? indexOfTarget : indexOfTarget - 1
      return isGoingAfter ? indexOfTarget + 1 : indexOfTarget
    }) as PragmaticApi['getReorderDestinationIndex'],
    autoScrollForElements: ((args: unknown) => {
      autoScroll(args)
      return () => {}
    }) as PragmaticApi['autoScrollForElements'],
    autoScrollWindowForElements: (() => () => {}) as PragmaticApi['autoScrollWindowForElements'],
  }

  const draggableOf = (el: Element) => [...draggables].find(d => d.element === el)
  const dropTargetOf = (el: Element) => [...dropTargets].find(d => d.element === el)

  /** Simulates the engine's lifecycle for a drag from `source` to `target` (or outside when `null`). */
  function drag(source: HTMLElement, target: HTMLElement | null, edge: typeof pendingEdge = 'bottom') {
    const d = draggableOf(source)
    if (!d || (d.canDrag && !d.canDrag({})))
      return false
    const sourceData = { data: d.getInitialData?.({}) ?? {} }
    const active = [...monitors].filter(m => !m.canMonitor || m.canMonitor({ source: sourceData }))
    active.forEach(m => m.onDragStart?.({ source: sourceData }))
    pendingEdge = edge
    const t = target ? dropTargetOf(target) : undefined
    const allowed = t && (!t.canDrop || t.canDrop({ source: sourceData }))
    const location = { current: { dropTargets: allowed ? [{ data: t.getData?.({ input: {}, element: t.element }) ?? {} }] : [] } }
    active.forEach(m => m.onDrag?.({ location }))
    active.forEach(m => m.onDrop?.({ location }))
    return true
  }

  return { api, draggables, dropTargets, monitors, autoScroll, draggableOf, dropTargetOf, drag }
}
