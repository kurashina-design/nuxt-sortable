import { vi } from 'vitest'
import type { PragmaticApi } from '../../../src/runtime/adapters/pragmatic'

type Data = Record<string | symbol, unknown>

interface DraggableEntry {
  element: HTMLElement
  dragHandle?: Element
  canDrag?: (args: unknown) => boolean
  getInitialData?: (args: unknown) => Data
  onGenerateDragPreview?: (args: { nativeSetDragImage: ((el: Element, x: number, y: number) => void) | null }) => void
}

interface DropTargetEntry {
  element: HTMLElement
  canDrop?: (args: { source: { data: Data } }) => boolean
  getData?: (args: { input: unknown, element: HTMLElement }) => Data
}

interface Input {
  clientX: number
  clientY: number
}

interface Location {
  current: { dropTargets: { data: Data }[], input: Input }
}

type Edge = 'top' | 'bottom' | 'left' | 'right'

/** One pointer position during a simulated drag. `target` is the element under the pointer (`null`: outside). */
export interface DragStep {
  target: HTMLElement | null
  edge?: Edge
  input?: Partial<Input>
}

interface MonitorEntry {
  canMonitor?: (args: { source: { data: Data } }) => boolean
  onDragStart?: (args: { source: { data: Data } }) => void
  onDrag?: (args: { location: Location, source: { data: Data } }) => void
  onDrop?: (args: { location: Location, source: { data: Data } }) => void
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
  let pendingEdge: Edge = 'bottom'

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
    extractClosestEdge: ((data: Data) => (data.edge as Edge) ?? null) as PragmaticApi['extractClosestEdge'],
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
  function drag(source: HTMLElement, target: HTMLElement | null, edge: Edge = 'bottom', input?: Partial<Input>) {
    return dragPath(source, [{ target, edge, input }])
  }

  /** Simulates a drag that passes over several positions and drops at the last one. */
  function dragPath(source: HTMLElement, steps: DragStep[]) {
    const d = draggableOf(source)
    if (!d || (d.canDrag && !d.canDrag({})))
      return false
    const sourceData = { data: d.getInitialData?.({}) ?? {} }
    const active = [...monitors].filter(m => !m.canMonitor || m.canMonitor({ source: sourceData }))
    active.forEach(m => m.onDragStart?.({ source: sourceData }))
    let location: Location | undefined
    for (const step of steps) {
      pendingEdge = step.edge ?? 'bottom'
      const t = step.target ? dropTargetOf(step.target) : undefined
      const allowed = t && (!t.canDrop || t.canDrop({ source: sourceData }))
      location = {
        current: {
          dropTargets: allowed ? [{ data: t.getData?.({ input: {}, element: t.element }) ?? {} }] : [],
          input: { clientX: 0, clientY: 0, ...step.input },
        },
      }
      const current = location
      active.forEach(m => m.onDrag?.({ location: current, source: sourceData }))
    }
    const last = location!
    active.forEach(m => m.onDrop?.({ location: last, source: sourceData }))
    return true
  }

  return { api, draggables, dropTargets, monitors, autoScroll, draggableOf, dropTargetOf, drag, dragPath }
}
