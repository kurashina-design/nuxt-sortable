import { describe, expect, it, vi } from 'vitest'
import { createPragmaticInstance } from '../../src/runtime/adapters/pragmatic'
import type { EngineContext } from '../../src/runtime/core/engine'
import { resolveOptions } from '../../src/runtime/core/options'
import type { UseSortableOptions } from '../../src/runtime/core/types'
import { createFakePragmatic } from './helpers/fake-pragmatic'

/**
 * A virtual-list-like container: only rows 10..13 of a longer list are rendered,
 * and their data index lives in `data-index` (DOM position != data index).
 */
function createVirtualContainer(indexes = [10, 11, 12, 13]) {
  const container = document.createElement('div')
  container.innerHTML = indexes.map(i => `<div data-index="${i}"><span class="handle">⠿</span><input> row ${i}</div>`).join('')
  document.body.appendChild(container)
  return container
}

function createContext(container: HTMLElement, options: UseSortableOptions<unknown> = {}, overrides: Partial<EngineContext> = {}) {
  const emit = { start: vi.fn(), over: vi.fn(), drop: vi.fn(), cancel: vi.fn() }
  const ctx: EngineContext = {
    container,
    getItems: () => Array.from(container.querySelectorAll<HTMLElement>(':scope > [data-index]')),
    getIndex: el => (el.parentElement === container ? Number(el.dataset.index) : -1),
    // Rows 10..13 are rendered; the data has more rows after them.
    getCount: () => 20,
    canDrag: () => true,
    options: resolveOptions(undefined, options, false),
    emit,
    ...overrides,
  }
  return { ctx, emit }
}

const row = (container: HTMLElement, index: number) => container.querySelector<HTMLElement>(`[data-index="${index}"]`)!
const flushObserver = () => new Promise(resolve => setTimeout(resolve, 0))

describe('Pragmatic adapter', () => {
  it('shows a copy under the finger during a touch drag and removes it on release', () => {
    const container = createVirtualContainer()
    const custom = document.createElement('div')
    custom.innerHTML = '<b id="title">custom preview</b>'
    document.body.appendChild(custom)
    const cases: Array<[string, Partial<EngineContext>]> = [
      ['row', {}],
      ['custom', { applyDragPreview: setDragImage => setDragImage(custom, 4, 6) }],
    ]
    const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => null })
    try {
      for (const [name, overrides] of cases) {
        const { ctx, emit } = createContext(container, { handle: '.handle' }, overrides)
        const instance = createPragmaticInstance(createFakePragmatic().api, ctx)
        const handle = row(container, 11).querySelector('.handle')!
        const touch = (type: string, clientY: number) => {
          const event = new Event(type, { bubbles: true, cancelable: true })
          const point = { identifier: 1, clientX: 100, clientY }
          Object.assign(event, { touches: type === 'touchend' ? [] : [point], changedTouches: [point] })
          handle.dispatchEvent(event)
        }
        const copies = () => document.querySelectorAll<HTMLElement>('.nuxt-sortable-touch-preview')
        touch('touchstart', 80)
        expect(copies(), name).toHaveLength(0)
        touch('touchmove', 120)
        expect(emit.start, name).toHaveBeenCalledOnce()
        expect(copies(), name).toHaveLength(1)
        const copy = copies()[0]!
        expect(copy.parentElement, name).toBe(document.body)
        expect(copy.getAttribute('aria-hidden'), name).toBe('true')
        expect(copy.style.pointerEvents, name).toBe('none')
        expect(copy.querySelector('[id]'), name).toBeNull()
        expect(copy.textContent, name).toContain(name === 'row' ? 'row 11' : 'custom preview')
        touch('touchmove', 150)
        // happy-dom lays nothing out, so the row has no size: it is held at its centre, (0, 0). The slot keeps
        // the point the list gives it (4px, 6px).
        expect(copy.style.transform, name).toBe(name === 'row' ? 'translate(100px, 150px)' : 'translate(96px, 144px)')
        touch('touchend', 150)
        expect(copies(), name).toHaveLength(0)
        instance.destroy()
      }
    }
    finally {
      if (original)
        Object.defineProperty(document, 'elementFromPoint', original)
      else
        Reflect.deleteProperty(document, 'elementFromPoint')
      container.remove()
      custom.remove()
    }
  })

  it('limits touch drags to the handle and cancels on interruption or teardown', () => {
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container, { handle: '.handle', ignore: 'input' })
    const instance = createPragmaticInstance(createFakePragmatic().api, ctx)
    const first = row(container, 10)
    const handle = first.querySelector('.handle')!
    const point = { identifier: 1, clientX: 100, clientY: 120 }
    const touch = (target: Element, type: string, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.assign(event, { touches: [{ ...point, clientY: y }], changedTouches: [point] })
      target.dispatchEvent(event)
    }
    const drag = (target: Element) => {
      touch(target, 'touchstart', 80)
      touch(target, 'touchmove', 120)
    }
    const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => null })
    try {
      drag(first.querySelector('input')!)
      drag(first)
      touch(handle, 'touchstart', 80)
      touch(handle, 'touchend', 80)
      expect(emit.start).not.toHaveBeenCalled()
      drag(handle)
      touch(handle, 'touchcancel', 120)
      expect(emit.start).toHaveBeenCalledExactlyOnceWith(10)
      expect(emit.cancel).toHaveBeenCalledTimes(1)
      drag(handle)
      instance.destroy()
      drag(handle)
      expect(emit.start).toHaveBeenCalledTimes(2)
      expect(emit.cancel).toHaveBeenCalledTimes(2)
      expect(emit.drop).not.toHaveBeenCalled()
    }
    finally {
      if (original)
        Object.defineProperty(document, 'elementFromPoint', original)
      else
        Reflect.deleteProperty(document, 'elementFromPoint')
      container.remove()
    }
  })

  it('keeps a touch press on the fallback when the browser starts a native drag on a long press', () => {
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container, { handle: '.handle' })
    const instance = createPragmaticInstance(createFakePragmatic().api, ctx)
    const handle = row(container, 10).querySelector('.handle')!
    const point = { identifier: 1, clientX: 100, clientY: 80 }
    const touch = (type: string, y: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true })
      Object.assign(event, { touches: [{ ...point, clientY: y }], changedTouches: [point] })
      handle.dispatchEvent(event)
    }
    const dragstart = () => {
      const event = new Event('dragstart', { bubbles: true, cancelable: true })
      handle.dispatchEvent(event)
      return event.defaultPrevented
    }
    const original = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: () => null })
    try {
      // A mouse drag (no touch press) keeps the native drag.
      expect(dragstart()).toBe(false)
      touch('touchstart', 80)
      // Long press: the browser starts a native drag before the finger moves.
      expect(dragstart()).toBe(true)
      touch('touchmove', 120)
      expect(emit.start).toHaveBeenCalledExactlyOnceWith(10)
      expect(dragstart()).toBe(true)
      touch('touchcancel', 120)
      expect(emit.cancel).toHaveBeenCalledTimes(1)
      expect(dragstart()).toBe(false)
    }
    finally {
      instance.destroy()
      if (original)
        Object.defineProperty(document, 'elementFromPoint', original)
      else
        Reflect.deleteProperty(document, 'elementFromPoint')
      container.remove()
    }
  })

  it('registers every rendered item as a draggable and a drop target, plus the list itself', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    createPragmaticInstance(fake.api, createContext(container).ctx)
    expect(fake.draggables.size).toBe(4)
    expect(fake.dropTargets.size).toBe(5)
    expect(fake.dropTargetOf(container)).toBeDefined()
  })

  it('reports data indices (not DOM positions) and never moves DOM nodes', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    const html = container.innerHTML

    fake.drag(row(container, 10), row(container, 12), 'bottom')
    expect(emit.start).toHaveBeenCalledWith(10)
    expect(emit.over).toHaveBeenLastCalledWith(12, { index: 12, edge: 'after' })
    expect(emit.drop).toHaveBeenCalledWith(10, 12)
    expect(container.innerHTML).toBe(html)
  })

  it('maps the closest edge to a destination index', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    fake.drag(row(container, 13), row(container, 11), 'top')
    expect(emit.drop).toHaveBeenLastCalledWith(13, 11)
    fake.drag(row(container, 10), row(container, 12), 'top')
    expect(emit.drop).toHaveBeenLastCalledWith(10, 11)
  })

  it('uses left/right edges on the horizontal axis', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container, { axis: 'horizontal' })
    createPragmaticInstance(fake.api, ctx)
    fake.drag(row(container, 10), row(container, 12), 'right')
    expect(emit.drop).toHaveBeenLastCalledWith(10, 12)
    expect(emit.over).toHaveBeenLastCalledWith(12, { index: 12, edge: 'after' })
  })

  it('hides the indicator when the drop would not change the order', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    fake.drag(row(container, 11), row(container, 12), 'top')
    expect(emit.over).toHaveBeenLastCalledWith(11, null)
    expect(emit.drop).toHaveBeenLastCalledWith(11, 11)
  })

  it('cancels when dropped outside the list', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    fake.drag(row(container, 10), null)
    expect(emit.over).toHaveBeenLastCalledWith(null, null)
    expect(emit.cancel).toHaveBeenCalledTimes(1)
    expect(emit.drop).not.toHaveBeenCalled()
  })

  it('drops after the last item when released in the empty space below it', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container, {}, { getCount: () => 14 })
    createPragmaticInstance(fake.api, ctx)
    row(container, 13).getBoundingClientRect = () => ({ top: 60, bottom: 80, left: 0, right: 100 }) as DOMRect

    fake.drag(row(container, 10), container, 'bottom', { clientY: 150 })
    expect(emit.over).toHaveBeenLastCalledWith(13, { index: 13, edge: 'after' })
    expect(emit.drop).toHaveBeenLastCalledWith(10, 13)
    expect(emit.cancel).not.toHaveBeenCalled()
  })

  it('drops before the first item when released in the space before it (horizontal)', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer([0, 1, 2])
    const { ctx, emit } = createContext(container, { axis: 'horizontal' }, { getCount: () => 3 })
    createPragmaticInstance(fake.api, ctx)
    row(container, 0).getBoundingClientRect = () => ({ top: 0, bottom: 20, left: 40, right: 80 }) as DOMRect

    fake.drag(row(container, 2), container, 'left', { clientX: 10 })
    expect(emit.drop).toHaveBeenLastCalledWith(2, 0)
  })

  it('keeps the last destination while the pointer crosses the space between items', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    fake.dragPath(row(container, 10), [
      { target: row(container, 12), edge: 'bottom' },
      { target: container, input: { clientY: 5 } },
    ])
    expect(emit.over).toHaveBeenLastCalledWith(12, { index: 12, edge: 'after' })
    expect(emit.drop).toHaveBeenLastCalledWith(10, 12)
  })

  it('cancels when released over the list before reaching any item', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx, emit } = createContext(container)
    createPragmaticInstance(fake.api, ctx)
    fake.drag(row(container, 10), container, 'bottom', { clientY: 5 })
    expect(emit.cancel).toHaveBeenCalledTimes(1)
  })

  it('ignores drags that belong to another list', () => {
    const fake = createFakePragmatic()
    const a = createVirtualContainer([0, 1])
    const b = createVirtualContainer([0, 1])
    const ctxA = createContext(a)
    const ctxB = createContext(b)
    createPragmaticInstance(fake.api, ctxA.ctx)
    createPragmaticInstance(fake.api, ctxB.ctx)
    fake.drag(row(a, 0), row(b, 1))
    expect(ctxA.emit.start).toHaveBeenCalledTimes(1)
    expect(ctxB.emit.start).not.toHaveBeenCalled()
    expect(ctxA.emit.cancel).toHaveBeenCalledTimes(1)
  })

  it('respects disabled, canDrag, handle and ignore', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const { ctx } = createContext(container, { handle: '.handle', ignore: 'input' }, { canDrag: index => index !== 11 })
    const engine = createPragmaticInstance(fake.api, ctx)
    const canDrag = (index: number) => fake.draggableOf(row(container, index))!.canDrag!({})

    expect(fake.draggableOf(row(container, 10))!.dragHandle).toBe(row(container, 10).querySelector('.handle'))
    expect(canDrag(10)).toBe(true)
    expect(canDrag(11)).toBe(false)

    row(container, 12).querySelector('input')!.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(canDrag(12)).toBe(false)
    row(container, 12).dispatchEvent(new Event('pointerdown', { bubbles: true }))
    expect(canDrag(12)).toBe(true)

    engine.update(resolveOptions(undefined, { handle: '.handle', ignore: 'input' }, true))
    expect(canDrag(10)).toBe(false)
  })

  it('registers rows that are rendered later (e.g. while scrolling)', async () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer([0, 1])
    createPragmaticInstance(fake.api, createContext(container).ctx)
    container.firstElementChild!.remove()
    container.insertAdjacentHTML('beforeend', '<div data-index="2">row 2</div><div data-index="3">row 3</div>')
    await flushObserver()
    expect(fake.draggables.size).toBe(3)
    expect(fake.draggableOf(row(container, 3))).toBeDefined()
  })

  it('cleans up everything on destroy', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const engine = createPragmaticInstance(fake.api, createContext(container).ctx)
    engine.destroy()
    expect(fake.draggables.size).toBe(0)
    expect(fake.dropTargets.size).toBe(0)
    expect(fake.monitors.size).toBe(0)
  })

  it('sets the custom drag image when the engine generates the preview', () => {
    const fake = createFakePragmatic()
    const container = createVirtualContainer()
    const preview = document.createElement('div')
    const applyDragPreview = vi.fn((set: (el: Element, x: number, y: number) => void) => set(preview, 1, 2))
    createPragmaticInstance(fake.api, createContext(container, {}, { applyDragPreview }).ctx)
    const nativeSetDragImage = vi.fn()
    fake.draggableOf(row(container, 10))!.onGenerateDragPreview!({ nativeSetDragImage })
    expect(nativeSetDragImage).toHaveBeenCalledWith(preview, 1, 2)
  })

  describe('between lists', () => {
    const transfer = (group = 'g', canAccept = () => true) => ({ transfer: { group, clone: false, canAccept } })

    function twoLists(b: number[] = [0, 1], options: { groupB?: string, canAccept?: () => boolean } = {}) {
      const fake = createFakePragmatic()
      const a = createVirtualContainer([0, 1, 2])
      const listB = createVirtualContainer(b)
      const ctxA = createContext(a, {}, { getCount: () => 3, ...transfer() })
      const ctxB = createContext(listB, {}, { getCount: () => b.length, ...transfer(options.groupB, options.canAccept) })
      createPragmaticInstance(fake.api, ctxA.ctx)
      createPragmaticInstance(fake.api, ctxB.ctx)
      return { fake, a, b: listB, ctxA, ctxB }
    }

    it('drops an item before or after an item of another list of the group', () => {
      const { fake, a, b, ctxA, ctxB } = twoLists()
      fake.drag(row(a, 0), row(b, 1), 'bottom')
      expect(ctxA.emit.drop).toHaveBeenCalledWith(0, 2, b)
      // The other list shows where the item would land, and clears it on drop.
      expect(ctxB.emit.over).toHaveBeenCalledWith(2, { index: 1, edge: 'after' })
      expect(ctxB.emit.over).toHaveBeenLastCalledWith(null, null)
      // The source list has no position for it.
      expect(ctxA.emit.over).toHaveBeenLastCalledWith(null, null)
      expect(ctxB.emit.start).not.toHaveBeenCalled()

      fake.drag(row(a, 2), row(b, 0), 'top')
      expect(ctxA.emit.drop).toHaveBeenLastCalledWith(2, 0, b)
    })

    it('drops into an empty list, and after the last item from the space below it', () => {
      const empty = twoLists([])
      empty.fake.drag(row(empty.a, 1), empty.b)
      expect(empty.ctxA.emit.drop).toHaveBeenCalledWith(1, 0, empty.b)

      const { fake, a, b, ctxA } = twoLists([0, 1])
      fake.drag(row(a, 1), b, 'bottom', { clientY: 1000 })
      expect(ctxA.emit.drop).toHaveBeenCalledWith(1, 2, b)
    })

    it('with `reorder: false`, refuses its own items but still drops them into other lists', () => {
      const fake = createFakePragmatic()
      const a = createVirtualContainer([0, 1, 2])
      const b = createVirtualContainer([0, 1])
      const ctxA = createContext(a, {}, { getCount: () => 3, options: resolveOptions(undefined, {}, false, false), ...transfer() })
      const ctxB = createContext(b, {}, { getCount: () => 2, ...transfer() })
      createPragmaticInstance(fake.api, ctxA.ctx)
      createPragmaticInstance(fake.api, ctxB.ctx)

      fake.drag(row(a, 0), row(a, 2), 'bottom')
      expect(ctxA.emit.cancel).toHaveBeenCalledTimes(1)
      expect(ctxA.emit.drop).not.toHaveBeenCalled()
      // No drop line in its own list.
      expect(ctxA.emit.over).not.toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ index: 2 }))

      fake.drag(row(a, 0), row(b, 1), 'bottom')
      expect(ctxA.emit.drop).toHaveBeenCalledWith(0, 2, b)
    })

    it('cancels when the other list refuses the item or is in another group', () => {
      const refused = twoLists([0, 1], { canAccept: () => false })
      refused.fake.drag(row(refused.a, 0), row(refused.b, 1))
      expect(refused.ctxA.emit.cancel).toHaveBeenCalledTimes(1)
      expect(refused.ctxA.emit.drop).not.toHaveBeenCalled()
      expect(refused.ctxB.emit.over).not.toHaveBeenCalled()

      const other = twoLists([0, 1], { groupB: 'other' })
      other.fake.drag(row(other.a, 0), row(other.b, 1))
      expect(other.ctxA.emit.cancel).toHaveBeenCalledTimes(1)
      expect(other.ctxB.emit.over).not.toHaveBeenCalled()
    })
  })
})
