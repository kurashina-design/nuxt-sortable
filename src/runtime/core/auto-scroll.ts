import type { ResolvedEngineOptions } from './engine'

interface Point { clientX: number, clientY: number }

/** Give a native drag engine a fresh hit after scrolling under a stationary pointer. */
export function refreshNativeDrag(document: Document, event: DragEvent) {
  const target = document.elementFromPoint(event.clientX, event.clientY)
  const DragEvent = document.defaultView?.DragEvent
  if (target && DragEvent) {
    target.dispatchEvent(new DragEvent('dragover', {
      bubbles: true,
      cancelable: true,
      composed: true,
      clientX: event.clientX,
      clientY: event.clientY,
      buttons: event.buttons,
      altKey: event.altKey,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
      dataTransfer: event.dataTransfer,
    }))
  }
}

/** Velocity in pixels per second at the current position and time in the edge zone. */
export function edgeVelocity(position: number, start: number, end: number, elapsed: number): number {
  const width = Math.min(48, (end - start) / 5)
  if (width <= 0 || position < start || position > end)
    return 0
  const depth = Math.max(0, 1 - Math.min(position - start, end - position) / width)
  return depth && elapsed > 0 ? (position - start < end - position ? -1 : 1) * 900 * depth * Math.min(1, elapsed / 300) : 0
}

export function createAutoScroll(document: Document, options: () => ResolvedEngineOptions, onScroll?: (point: Point) => void) {
  const window = document.defaultView!
  let point: Point | undefined
  let frame: number | undefined
  let previous: number | undefined
  let entered = 0
  let direction = 0
  let remainder = 0
  let target: Element | undefined

  function findTarget(position: Point, horizontal: boolean) {
    const root = document.scrollingElement
    const width = document.documentElement.clientWidth
    const height = document.documentElement.clientHeight
    const { clientX, clientY } = position
    if (clientX < 0 || clientX >= width || clientY < 0 || clientY >= height)
      return
    const coordinate = horizontal ? clientX : clientY
    const size = horizontal ? width : height
    const offset = horizontal ? 'scrollLeft' : 'scrollTop'
    const candidates: { element: Element, start: number, end: number }[] = []
    let hit = document.elementFromPoint(clientX, clientY)
    while (hit && hit !== root && hit !== document.documentElement) {
      const style = window.getComputedStyle(hit)
      if (/^(?:auto|scroll|overlay)$/.test(horizontal ? style.overflowX : style.overflowY)) {
        const rect = hit.getBoundingClientRect()
        let start = Math.max(0, horizontal ? rect.left + hit.clientLeft : rect.top + hit.clientTop)
        let end = Math.min(size, (horizontal ? rect.left + hit.clientLeft + hit.clientWidth : rect.top + hit.clientTop + hit.clientHeight))
        for (let parent = hit.parentElement; parent && parent !== root && parent !== document.documentElement; parent = parent.parentElement) {
          const parentStyle = window.getComputedStyle(parent)
          if ((horizontal ? parentStyle.overflowX : parentStyle.overflowY) !== 'visible') {
            const clip = parent.getBoundingClientRect()
            const edge = horizontal ? clip.left + parent.clientLeft : clip.top + parent.clientTop
            start = Math.max(start, edge)
            end = Math.min(end, edge + (horizontal ? parent.clientWidth : parent.clientHeight))
          }
        }
        candidates.push({ element: hit, start, end })
      }
      hit = hit.parentElement
    }
    if (root)
      candidates.push({ element: root, start: 0, end: size })
    for (const candidate of candidates) {
      const { element, start, end } = candidate
      const speed = edgeVelocity(coordinate, start, end, 300)
      const limit = horizontal ? element.scrollWidth - element.clientWidth : element.scrollHeight - element.clientHeight
      if (speed < 0 ? element[offset] > 0 : speed > 0 && element[offset] < limit)
        return { element, offset, speed } as const
    }
  }

  function tick(now: number) {
    frame = undefined
    if (!point)
      return
    const current = options()
    const next = current.disabled ? undefined : findTarget(point, current.axis === 'horizontal' && current.columns <= 1)
    if (!next) {
      direction = 0
      target = undefined
    }
    else {
      const side = Math.sign(next.speed)
      if (side !== direction || target !== next.element) {
        entered = now
        direction = side
        target = next.element
        remainder = 0
      }
      // Integrate the linear ramp over the frame so its distance is frame-rate independent.
      const rampArea = (time: number) => time < 300 ? time * time / 600 : time - 150
      const from = Math.max(0, (previous ?? now) - entered)
      remainder += next.speed * (rampArea(now - entered) - rampArea(from)) / 1000
      const pixels = Math.trunc(remainder)
      if (pixels) {
        remainder -= pixels
        const before = next.element[next.offset]
        next.element[next.offset] += pixels
        if (next.element[next.offset] !== before)
          onScroll?.(point)
      }
    }
    previous = now
    if (point && frame === undefined)
      frame = window.requestAnimationFrame(tick)
  }

  return {
    move(input: Point) {
      point = input
      frame ??= window.requestAnimationFrame(tick)
    },
    stop() {
      point = undefined
      if (frame !== undefined)
        window.cancelAnimationFrame(frame)
      frame = previous = undefined
      direction = 0
      target = undefined
    },
  }
}
