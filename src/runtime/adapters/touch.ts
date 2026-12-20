import type { EngineContext } from '../core/engine'
import { createAutoScroll } from '../core/auto-scroll'
import { holdPoint } from '../core/grid'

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

/** Class of the copy that follows the finger during a touch drag. */
export const TOUCH_PREVIEW_CLASS = 'nuxt-sortable-touch-preview'

/**
 * Touch drags get no browser drag image, so show a copy under the finger instead: the `#preview` slot if the
 * list has one, otherwise the row itself. It lives on `<body>`, like the `#preview` slot, and never takes input.
 */
function createPreview(ctx: EngineContext, row: HTMLElement, press: Touch) {
  let source: Element = row
  let rect = row.getBoundingClientRect()
  // Held at the row's centre on the reorder axis, like the browser's drag image (see `holdPoint`).
  let offset = holdPoint(rect, { x: press.clientX - rect.left, y: press.clientY - rect.top }, ctx.options)
  let sized = true
  ctx.applyDragPreview?.((element, x, y) => {
    source = element
    rect = element.getBoundingClientRect()
    offset = { x, y }
    sized = false
  })
  const preview = source.cloneNode(true) as HTMLElement
  for (const el of [preview, ...preview.querySelectorAll('[id]')])
    el.removeAttribute('id')
  preview.classList.add(TOUCH_PREVIEW_CLASS)
  preview.setAttribute('aria-hidden', 'true')
  preview.inert = true
  preview.style.cssText = [
    'position:fixed', 'left:0', 'top:0', 'margin:0', 'box-sizing:border-box',
    `width:${rect.width}px`, sized ? `height:${rect.height}px` : '',
    'pointer-events:none', 'z-index:2147483647', 'opacity:0.85', 'will-change:transform',
  ].filter(Boolean).join(';')
  const place = (to: Touch) => {
    preview.style.transform = `translate(${to.clientX - offset.x}px, ${to.clientY - offset.y}px)`
  }
  place(press)
  row.ownerDocument.body.appendChild(preview)
  return { place, remove: () => preview.remove() }
}

/** Touch drags, in place of native drag and drop (which some browsers start on a long press). */
export function registerTouch(source: TouchList) {
  const { ctx } = source
  const root = ctx.scrollElement ?? ctx.container
  const doc = root.ownerDocument
  const listeners = new AbortController()
  const { signal } = listeners
  let pending: { point: Touch, row: HTMLElement, index: number, time: number } | undefined
  let active = false
  let current: TouchList | undefined
  let latest: Touch | undefined
  let invalidated = false
  const autoScroll = createAutoScroll(doc, () => ctx.options, () => {
    if (latest)
      track(latest)
  })
  let preview: ReturnType<typeof createPreview> | undefined

  function track(point: Touch) {
    const hit = underFinger(doc, point)
    if (current && current !== hit?.list)
      current.clear()
    current = hit?.list
    if (!hit)
      return
    const to = hit.list.hover(hit.hit, point, source)
    if (to === undefined)
      return
    return { to, target: hit.list.ctx.container }
  }

  function end(point?: Touch) {
    const press = pending
    pending = undefined
    if (!press || !active)
      return
    active = false
    doc.getSelection()?.removeAllRanges()
    preview?.remove()
    preview = undefined
    autoScroll.stop()
    latest = undefined
    const dest = point && !invalidated && !ctx.options.disabled ? track(point) : undefined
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
      invalidated = false
      // A long press that the browser did not turn into a native drag selects text (iOS Safari).
      doc.getSelection()?.removeAllRanges()
      // Copy the row before the drag starts, so the copy never shows the dragging state.
      preview = createPreview(ctx, pending.row, pending.point)
      source.begin(pending.index)
    }
    if (event.cancelable)
      event.preventDefault()
    preview?.place(point)
    if (!invalidated) {
      latest = point
      autoScroll.move(point)
      track(point)
    }
  }, { passive: false, signal })

  ctx.container.addEventListener('touchend', (event) => {
    if (pending && event.changedTouches[0]?.identifier === pending.point.identifier)
      end(event.changedTouches[0])
  }, { signal })
  ctx.container.addEventListener('touchcancel', () => end(), { signal })
  // A touch press always uses this fallback, even where the browser would start a native drag on a long
  // press (Android Chrome). The browser places its own drag image there (centred on the finger, ignoring
  // the position the list asks for), while the copy here is held like the image of a mouse drag.
  ctx.container.addEventListener('dragstart', (event) => {
    if (active || pending)
      event.preventDefault()
  }, { capture: true, signal })
  lists.set(root, source)
  return {
    invalidate() {
      invalidated = true
      autoScroll.stop()
      current?.clear()
    },
    destroy() {
      listeners.abort()
      lists.delete(root)
      end()
    },
  }
}
