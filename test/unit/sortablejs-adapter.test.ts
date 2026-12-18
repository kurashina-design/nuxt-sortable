import { describe, expect, it, vi } from 'vitest'
import type Sortable from 'sortablejs'
import { createSortableJsInstance } from '../../src/runtime/adapters/sortablejs'
import type { EngineContext } from '../../src/runtime/core/engine'
import { resolveOptions } from '../../src/runtime/core/options'

/** Captures the options the adapter passes to SortableJS so tests can drive its callbacks. */
function createFakeSortable() {
  let captured: Sortable.Options = {}
  const instance = { option: vi.fn(), destroy: vi.fn() }
  const Ctor = { create: vi.fn((_el: HTMLElement, options: Sortable.Options) => {
    captured = options
    return instance
  }) } as unknown as typeof Sortable
  return { Ctor, instance, options: () => captured }
}

/** A container shaped like Vue's SSR-hydrated v-for: fragment anchors around the items. */
function createContainer() {
  const container = document.createElement('ul')
  container.innerHTML = '<!--[--><li>a</li><li>b</li><li>c</li><li>d</li><!--]-->'
  return container
}

function createContext(container: HTMLElement, overrides: Partial<EngineContext> = {}) {
  const emit = { start: vi.fn(), over: vi.fn(), drop: vi.fn(), cancel: vi.fn() }
  const ctx: EngineContext = {
    container,
    getItems: () => Array.from(container.children) as HTMLElement[],
    getIndex: el => Array.from(container.children).indexOf(el),
    getCount: () => container.children.length,
    canDrag: () => true,
    options: resolveOptions(undefined, {}, false),
    emit,
    ...overrides,
  }
  return { ctx, emit }
}

const text = (el: HTMLElement) => Array.from(el.childNodes).map(n => n.nodeType === 8 ? `<!--${(n as Comment).data}-->` : n.textContent).join('')
const sortableEvent = (fields: Partial<Sortable.SortableEvent>) => fields as Sortable.SortableEvent
const dropEvent = (to: HTMLElement, fields: Partial<Sortable.SortableEvent>) =>
  sortableEvent({ to, ...fields, ...{ originalEvent: { type: 'drop', target: to } } })

describe('SortableJS adapter', () => {
  it('restores the DOM moved by SortableJS before emitting the drop intent', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const { ctx, emit } = createContext(container)
    createSortableJsInstance(Ctor, ctx)

    const item = container.children[0] as HTMLElement
    options().onStart!(sortableEvent({ item, oldDraggableIndex: 0 }))
    expect(emit.start).toHaveBeenCalledWith(0)

    // Simulate SortableJS moving "a" after "c" during the drag.
    container.insertBefore(item, container.children[3]!)
    expect(text(container)).toBe('<!--[-->bcad<!--]-->')

    emit.drop.mockImplementation(() => {
      // At the moment the intent is emitted, the DOM must be back in its original order.
      expect(text(container)).toBe('<!--[-->abcd<!--]-->')
    })
    options().onEnd!(dropEvent(container, { item, oldDraggableIndex: 0, newDraggableIndex: 2 }))
    expect(emit.drop).toHaveBeenCalledWith(0, 2)
  })

  it('restores the last item without moving it past the fragment end anchor', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const { ctx } = createContext(container)
    createSortableJsInstance(Ctor, ctx)

    const item = container.children[3] as HTMLElement
    options().onStart!(sortableEvent({ item, oldDraggableIndex: 3 }))
    container.insertBefore(item, container.children[0]!)
    options().onEnd!(dropEvent(container, { item, oldDraggableIndex: 3, newDraggableIndex: 0 }))
    expect(text(container)).toBe('<!--[-->abcd<!--]-->')
  })

  it('forwards prospective drop indices', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const { ctx, emit } = createContext(container)
    createSortableJsInstance(Ctor, ctx)
    const item = container.children[0] as HTMLElement
    options().onStart!(sortableEvent({ item }))
    container.insertBefore(item, container.lastChild)
    options().onChange!(sortableEvent({ item, to: container, newDraggableIndex: 3 }))
    expect(emit.over).toHaveBeenCalledWith(3)
    options().onEnd!(dropEvent(container, { item, newDraggableIndex: 3 }))
  })

  it('filters ignored elements and items rejected by canDrag', () => {
    const container = document.createElement('ul')
    container.innerHTML = '<li><input></li><li>b</li>'
    const { Ctor, options } = createFakeSortable()
    const { ctx } = createContext(container, {
      options: resolveOptions(undefined, { ignore: 'input' }, false),
      canDrag: index => index !== 1,
    })
    createSortableJsInstance(Ctor, ctx)
    const filter = options().filter as (evt: Event, item: HTMLElement) => boolean
    const [first, second] = Array.from(container.children) as HTMLElement[]

    expect(filter({ target: first!.querySelector('input') } as unknown as Event, first!)).toBe(true)
    expect(filter({ target: first } as unknown as Event, first!)).toBe(false)
    expect(filter({ target: second } as unknown as Event, second!)).toBe(true)
  })

  it('passes engineOptions through but chains reserved callbacks', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const userOnEnd = vi.fn()
    const { ctx, emit } = createContext(container, {
      engineOptions: { forceFallback: true, onEnd: userOnEnd },
    })
    createSortableJsInstance(Ctor, ctx)
    expect(options().forceFallback).toBe(true)

    const item = container.children[1] as HTMLElement
    options().onStart!(sortableEvent({ item, oldDraggableIndex: 1 }))
    options().onEnd!(dropEvent(container, { item, oldDraggableIndex: 1, newDraggableIndex: 1 }))
    expect(emit.drop).toHaveBeenCalledWith(1, 1)
    expect(userOnEnd).toHaveBeenCalledTimes(1)
  })

  it('updates SortableJS options when engine-agnostic options change', () => {
    const container = createContainer()
    const { Ctor, instance } = createFakeSortable()
    const { ctx } = createContext(container)
    const engine = createSortableJsInstance(Ctor, ctx)
    engine.update(resolveOptions(undefined, {}, true))
    expect(instance.option).toHaveBeenCalledWith('disabled', true)
  })

  it('maps `reorder` to `sort`, and ignores `sort` in engineOptions', () => {
    const container = createContainer()
    const { Ctor, instance, options } = createFakeSortable()
    const { ctx } = createContext(container, { engineOptions: { sort: false } })
    const engine = createSortableJsInstance(Ctor, ctx)
    expect(options().sort).toBe(true)
    engine.update(resolveOptions(undefined, {}, false, false))
    expect(instance.option).toHaveBeenCalledWith('sort', false)
  })

  it('cancels and restores the DOM when destroyed mid-drag', () => {
    const container = createContainer()
    const { Ctor, instance, options } = createFakeSortable()
    const { ctx, emit } = createContext(container)
    const engine = createSortableJsInstance(Ctor, ctx)
    const item = container.children[0] as HTMLElement
    options().onStart!(sortableEvent({ item, oldDraggableIndex: 0 }))
    container.appendChild(item)
    engine.destroy()
    expect(text(container)).toBe('<!--[-->abcd<!--]-->')
    expect(emit.cancel).toHaveBeenCalledTimes(1)
    expect(instance.destroy).toHaveBeenCalledTimes(1)
  })

  it('sets the custom drag image on a native drag start and chains a user setData', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const userSetData = vi.fn()
    const preview = document.createElement('div')
    const applyDragPreview = vi.fn((set: (el: Element, x: number, y: number) => void) => set(preview, 3, 4))
    createSortableJsInstance(Ctor, createContext(container, { applyDragPreview, engineOptions: { setData: userSetData } }).ctx)
    const dataTransfer = { setData: vi.fn(), setDragImage: vi.fn() } as unknown as DataTransfer
    const item = container.children[1] as HTMLElement
    options().setData!(dataTransfer, item)
    expect(dataTransfer.setData).toHaveBeenCalledWith('Text', 'b')
    expect(dataTransfer.setDragImage).toHaveBeenCalledWith(preview, 3, 4)
    expect(userSetData).toHaveBeenCalledWith(dataTransfer, item)
  })

  it('joins the group of the list and asks the module before accepting an item', () => {
    const container = createContainer()
    const { Ctor, options } = createFakeSortable()
    const canAccept = vi.fn(() => false)
    const { ctx } = createContext(container, {
      transfer: { group: 'tasks', clone: false, canAccept },
      engineOptions: { group: 'hijack' },
    })
    createSortableJsInstance(Ctor, ctx)
    const group = options().group as Sortable.GroupOptions
    expect(group.name).toBe('tasks')
    expect(group.pull).toBe(true)
    expect((group.put as () => boolean)()).toBe(false)
    expect(canAccept).toHaveBeenCalled()
  })

  it('pulls clones with `clone`, and has no group (nor the user\'s) without transfer', () => {
    const { Ctor, options } = createFakeSortable()
    createSortableJsInstance(Ctor, createContext(createContainer(), {
      transfer: { group: 'tasks', clone: true, canAccept: () => true },
    }).ctx)
    expect((options().group as Sortable.GroupOptions).pull).toBe('clone')

    const plain = createFakeSortable()
    createSortableJsInstance(plain.Ctor, createContext(createContainer(), { engineOptions: { group: 'hijack' } }).ctx)
    expect(plain.options().group).toBeUndefined()
  })

  it('puts an item dropped in another list back before reporting the target list', () => {
    const source = createContainer()
    const target = document.createElement('ul')
    target.innerHTML = '<!--[--><li>x</li><li>y</li><!--]-->'
    const { Ctor, options } = createFakeSortable()
    const { ctx, emit } = createContext(source, { transfer: { group: 'g', clone: false, canAccept: () => true } })
    createSortableJsInstance(Ctor, ctx)
    const destination = createFakeSortable()
    createSortableJsInstance(destination.Ctor, createContext(target, { transfer: ctx.transfer }).ctx)

    const item = source.children[1] as HTMLElement
    options().onStart!(sortableEvent({ item }))
    // SortableJS moves "b" between "x" and "y" of the other list.
    target.insertBefore(item, target.children[1]!)
    options().onChange!(sortableEvent({ item, to: target, newDraggableIndex: 1 }))
    expect(emit.over).toHaveBeenLastCalledWith(null)

    emit.drop.mockImplementation(() => {
      expect(text(source)).toBe('<!--[-->abcd<!--]-->')
      expect(text(target)).toBe('<!--[-->xy<!--]-->')
    })
    options().onEnd!(dropEvent(target, { item, from: source, newDraggableIndex: 1 }))
    expect(emit.drop).toHaveBeenCalledWith(1, 1, target)
  })

  it('removes the copy SortableJS leaves behind in clone mode', () => {
    const source = createContainer()
    const target = document.createElement('ul')
    const { Ctor, options } = createFakeSortable()
    const { ctx, emit } = createContext(source, { transfer: { group: 'g', clone: true, canAccept: () => true } })
    createSortableJsInstance(Ctor, ctx)
    const destination = createFakeSortable()
    createSortableJsInstance(destination.Ctor, createContext(target, { transfer: ctx.transfer }).ctx)

    const item = source.children[0] as HTMLElement
    options().onStart!(sortableEvent({ item }))
    const clone = item.cloneNode(true) as HTMLElement
    options().onClone!(sortableEvent({ item, clone }))
    // The copy takes the item's place; the item moves to the other list.
    source.insertBefore(clone, item)
    target.appendChild(item)

    options().onEnd!(dropEvent(target, { item, clone, from: source, newDraggableIndex: 0 }))
    expect(text(source)).toBe('<!--[-->abcd<!--]-->')
    expect(source.contains(clone)).toBe(false)
    expect(target.children).toHaveLength(0)
    expect(emit.drop).toHaveBeenCalledWith(0, 0, target)
  })

  it.each(['pointerup', 'mouseup', 'touchend', 'dragend', 'drop'])('stops edge scrolling on %s before SortableJS ends the drag', (type) => {
    let scheduled: FrameRequestCallback | undefined
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      scheduled = callback
      return 1
    })
    const cancel = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      scheduled = undefined
    })
    const container = createContainer()
    document.body.append(container)
    const { Ctor, options } = createFakeSortable()
    const { ctx } = createContext(container)
    createSortableJsInstance(Ctor, ctx)
    const item = container.children[0] as HTMLElement
    options().onStart!(sortableEvent({ item, oldDraggableIndex: 0 }))
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 10, clientY: 10 }))
    expect(scheduled).toBeDefined()

    document.dispatchEvent(new Event(type))
    expect(cancel).toHaveBeenCalledWith(1)
    expect(scheduled).toBeUndefined()
    container.remove()
    vi.restoreAllMocks()
  })
})
