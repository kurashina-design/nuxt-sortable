import { describe, expect, it, vi } from 'vitest'
import type Sortable from 'sortablejs'
import { createSortableJsInstance } from '../../src/runtime/adapters/sortablejs'
import { createPragmaticInstance } from '../../src/runtime/adapters/pragmatic'
import type { EngineContext } from '../../src/runtime/core/engine'
import { resolveOptions } from '../../src/runtime/core/options'
import { createFakePragmatic } from './helpers/fake-pragmatic'

/**
 * The engine contract every adapter must satisfy, run against each adapter.
 * Each driver simulates its engine the way the real library reports a drag.
 */
interface Driver {
  name: string
  mount: (ctx: EngineContext) => void
  /** Drag the item at data index `from` so that it lands at data index `to`. */
  dragTo: (container: HTMLElement, from: number, to: number) => void
  dropOutside: (container: HTMLElement, from: number) => void
}

function sortableJsDriver(): Driver {
  let options: Sortable.Options = {}
  const Ctor = { create: (_el: HTMLElement, o: Sortable.Options) => {
    options = o
    return { option: vi.fn(), destroy: vi.fn() }
  } } as unknown as typeof Sortable
  return {
    name: 'sortablejs',
    mount: ctx => createSortableJsInstance(Ctor, ctx),
    dragTo(container, from, to) {
      const item = container.children[from] as HTMLElement
      options.onStart!({ item, oldDraggableIndex: from } as Sortable.SortableEvent)
      // SortableJS moves the node live during the drag.
      const others = Array.from(container.children).filter(c => c !== item)
      container.insertBefore(item, others[to] ?? null)
      options.onChange!({ item, newDraggableIndex: to } as Sortable.SortableEvent)
      const drop = { item, to: container, newDraggableIndex: to, originalEvent: { type: 'drop', target: container } }
      options.onEnd!(drop as unknown as Sortable.SortableEvent)
    },
    dropOutside(container, from) {
      const item = container.children[from] as HTMLElement
      options.onStart!({ item, oldDraggableIndex: from } as Sortable.SortableEvent)
      const end = { item, to: container, newDraggableIndex: from, originalEvent: { type: 'dragend' } }
      options.onEnd!(end as unknown as Sortable.SortableEvent)
    },
  }
}

function pragmaticDriver(): Driver {
  const fake = createFakePragmatic()
  return {
    name: 'pragmatic-drag-and-drop',
    mount: ctx => createPragmaticInstance(fake.api, ctx),
    dragTo(container, from, to) {
      const items = Array.from(container.children) as HTMLElement[]
      // Moving forward lands after the target; moving backward lands before it.
      fake.drag(items[from]!, items[to]!, from < to ? 'bottom' : 'top')
    },
    dropOutside(container, from) {
      fake.drag(container.children[from] as HTMLElement, null)
    },
  }
}

function setup(driver: Driver) {
  const container = document.createElement('ul')
  container.innerHTML = '<li>a</li><li>b</li><li>c</li><li>d</li>'
  document.body.appendChild(container)
  const emit = { start: vi.fn(), over: vi.fn(), drop: vi.fn(), cancel: vi.fn() }
  driver.mount({
    container,
    getItems: () => Array.from(container.children) as HTMLElement[],
    getIndex: el => Array.from(container.children).indexOf(el),
    getCount: () => container.children.length,
    canDrag: () => true,
    options: resolveOptions(undefined, {}, false),
    emit,
  })
  return { container, emit, order: () => Array.from(container.children).map(c => c.textContent).join('') }
}

describe.each([sortableJsDriver, pragmaticDriver])('engine contract: %o', (createDriver) => {
  it.each([[0, 2], [3, 0], [1, 3], [2, 1]])('drag %i → %i emits start and drop with data indices', (from, to) => {
    const driver = createDriver()
    const { container, emit, order } = setup(driver)
    driver.dragTo(container, from, to)
    expect(emit.start).toHaveBeenCalledWith(from)
    expect(emit.drop).toHaveBeenCalledWith(from, to)
    // The DOM is untouched (or restored) when the intent is reported: Vue owns re-rendering.
    expect(order()).toBe('abcd')
  })

  it('does not change the order when dropped outside', () => {
    const driver = createDriver()
    const { container, emit, order } = setup(driver)
    driver.dropOutside(container, 1)
    expect(emit.drop).not.toHaveBeenCalled()
    expect(emit.cancel).toHaveBeenCalledTimes(1)
    expect(order()).toBe('abcd')
  })
})
