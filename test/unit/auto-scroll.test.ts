import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAutoScroll, edgeVelocity } from '../../src/runtime/core/auto-scroll'
import { resolveOptions } from '../../src/runtime/core/options'

afterEach(() => {
  vi.restoreAllMocks()
  document.body.replaceChildren()
})

function setup(horizontal = false) {
  let scheduled: FrameRequestCallback | undefined
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    scheduled = callback
    return 1
  })
  const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    scheduled = undefined
  })
  const outer = document.createElement('div')
  const inner = document.createElement('div')
  outer.append(inner)
  document.body.append(outer)
  document.body.style.overflowX = 'visible'
  document.body.style.overflowY = 'visible'
  vi.spyOn(document, 'elementFromPoint').mockReturnValue(inner)
  for (const [element, size] of [[inner, 300], [outer, 320]] as const) {
    element.style.overflowX = 'auto'
    element.style.overflowY = 'auto'
    vi.spyOn(element, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, size, size))
    for (const property of ['clientWidth', 'clientHeight'])
      Object.defineProperty(element, property, { value: size })
    for (const property of ['clientLeft', 'clientTop'])
      Object.defineProperty(element, property, { value: 0 })
    for (const property of ['scrollLeft', 'scrollTop'])
      Object.defineProperty(element, property, { value: 0, writable: true })
    for (const property of ['scrollWidth', 'scrollHeight'])
      Object.defineProperty(element, property, { value: 1000 })
  }
  for (const property of ['clientWidth', 'clientHeight'] as const)
    vi.spyOn(document.documentElement, property, 'get').mockReturnValue(500)
  const onScroll = vi.fn()
  const scroll = createAutoScroll(document, () => resolveOptions(undefined, {
    axis: horizontal ? 'horizontal' : 'vertical',
  }, false), onScroll)
  return {
    outer, inner, scroll, cancel, onScroll,
    tick(time: number) {
      const callback = scheduled
      scheduled = undefined
      callback?.(time)
    },
  }
}

describe('shared auto-scroll', () => {
  it('uses a 48px edge capped to a fifth of the visible size and ramps over 300ms', () => {
    expect(edgeVelocity(252, 0, 300, 300)).toBe(0)
    expect(edgeVelocity(80, 0, 100, 300)).toBe(0)
    expect(edgeVelocity(90, 0, 100, 300)).toBe(450)
    expect(edgeVelocity(300, 0, 300, 0)).toBe(0)
    expect(edgeVelocity(300, 0, 300, 150)).toBe(450)
    expect(edgeVelocity(300, 0, 300, 300)).toBe(900)
    expect(edgeVelocity(0, 0, 300, 300)).toBe(-900)
  })

  it.each([15, 30, 60])('integrates elapsed time at %i frames per 300ms', (frames) => {
    const { scroll, inner, tick } = setup()
    scroll.move({ clientX: 150, clientY: 299 })
    for (let i = 0; i <= frames; i++)
      tick(i * 300 / frames)
    expect(inner.scrollTop).toBe(132)
    expect(inner.scrollLeft).toBe(0)
    scroll.stop()
  })

  it('hands off to the outer element when the inner reaches its horizontal limit, then stops', () => {
    const { scroll, inner, outer, tick, cancel, onScroll } = setup(true)
    scroll.move({ clientX: 299, clientY: 299 })
    tick(0)
    tick(100)
    expect(inner.scrollLeft).toBeGreaterThan(0)
    expect(outer.scrollLeft).toBe(0)
    inner.scrollLeft = 700
    tick(200)
    tick(500)
    expect(outer.scrollLeft).toBeGreaterThan(0)
    expect(inner.scrollTop + outer.scrollTop).toBe(0)
    scroll.stop()
    expect(cancel).toHaveBeenCalledWith(1)
    const calls = onScroll.mock.calls.length
    tick(1000)
    expect(onScroll).toHaveBeenCalledTimes(calls)
  })
})
