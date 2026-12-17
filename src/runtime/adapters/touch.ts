import type { EngineContext } from '../core/engine'

interface TouchList {
  ctx: EngineContext
  pick: (target: Element) => HTMLElement | undefined
  begin: (index: number) => void
  finish: () => void
  hover: (target: Element, point: Touch, source: TouchList) => number | undefined
  clear: () => void
}

// Touch events stay on the pressed element, even when it leaves the viewport.
const lists = new WeakMap<Element, TouchList>()

function underFinger(document: Document, point: Touch) {
  const hit = document.elementFromPoint(point.clientX, point.clientY)
  for (let el = hit; el && hit; el = el.parentElement) {
    const list = lists.get(el)
    if (list)
      return { list, hit }
  }
}

/** Fallback when the browser does not initiate native drag and drop. */
export function registerTouch(source: TouchList) {
  const { ctx } = source
  const root = ctx.scrollElement ?? ctx.container
  const doc = root.ownerDocument
  const listeners = new AbortController()
  const { signal } = listeners
  let pending: { point: Touch, row: HTMLElement, index: number, time: number } | undefined
  let active = false
  let current: TouchList | undefined
  let frame = 0

  function track(point: Touch) {
    cancelAnimationFrame(frame)
    const hit = underFinger(doc, point)
    if (current && current !== hit?.list)
      current.clear()
    current = hit?.list
    if (!hit)
      return
    const to = hit.list.hover(hit.hit, point, source)
    if (to === undefined)
      return
    const { options, scrollElement } = hit.list.ctx
    const scroller = scrollElement ?? doc.scrollingElement
    if (scroller) {
      const rect = scrollElement?.getBoundingClientRect()
      const x = options.axis === 'horizontal'
      const pos = x ? point.clientX : point.clientY
      const start = x ? rect?.left : rect?.top
      const end = x ? rect?.right : rect?.bottom
      const size = x ? doc.documentElement.clientWidth : doc.documentElement.clientHeight
      const step = pos < Math.max(0, start ?? 0) + 28 ? -8 : pos > Math.min(size, end ?? size) - 28 ? 8 : 0
      if (step) {
        frame = requestAnimationFrame(() => {
          const key = x ? 'scrollLeft' : 'scrollTop'
          const before = scroller[key]
          scroller[key] += step
          if (before !== scroller[key])
            track(point)
        })
      }
    }
    return { to, target: hit.list.ctx.container }
  }

  function end(point?: Touch) {
    const press = pending
    pending = undefined
    if (!press || !active)
      return
    active = false
    const dest = point && !ctx.options.disabled ? track(point) : undefined
    cancelAnimationFrame(frame)
    current?.clear()
    current = undefined
    source.finish()
    if (!dest)
      ctx.emit.cancel()
    else if (dest.target === ctx.container)
      ctx.emit.drop(press.index, dest.to)
    else
      ctx.emit.drop(press.index, dest.to, dest.target)
  }

  ctx.container.addEventListener('touchstart', (event) => {
    end()
    if (event.touches.length !== 1 || !(event.target instanceof Element))
      return
    const row = source.pick(event.target)
    if (row)
      pending = { point: event.touches[0]!, row, index: ctx.getIndex(row), time: event.timeStamp }
  }, { passive: true, signal })

  ctx.container.addEventListener('touchmove', (event) => {
    if (!pending)
      return
    const point = event.touches[0]
    if (!point || event.touches.length !== 1 || point.identifier !== pending.point.identifier || ctx.options.disabled)
      return end()
    if (!active) {
      if (Math.hypot(point.clientX - pending.point.clientX, point.clientY - pending.point.clientY) < 5)
        return
      // A quick swipe on a list without handles must still scroll.
      if ((!ctx.options.handle && event.timeStamp - pending.time < 250)
        || ctx.getIndex(pending.row) !== pending.index || !ctx.canDrag(pending.index))
        return end()
      active = true
      source.begin(pending.index)
    }
    if (event.cancelable)
      event.preventDefault()
    track(point)
  }, { passive: false, signal })

  ctx.container.addEventListener('touchend', (event) => {
    if (pending && event.changedTouches[0]?.identifier === pending.point.identifier)
      end(event.changedTouches[0])
  }, { signal })
  ctx.container.addEventListener('touchcancel', () => end(), { signal })
  ctx.container.addEventListener('dragstart', (event) => {
    if (active)
      event.preventDefault()
    else
      pending = undefined
  }, { capture: true, signal })
  lists.set(root, source)
  return () => {
    listeners.abort()
    lists.delete(root)
    end()
  }
}
