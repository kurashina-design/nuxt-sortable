import { describe, expect, it, vi } from 'vitest'
import { createApp, createSSRApp, defineComponent, h, nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { createUseSortable } from '../../src/runtime/core/sortable'
import type { EngineAdapter, EngineContext } from '../../src/runtime/core/engine'
import type { UseSortableOptions, UseSortableReturn } from '../../src/runtime/core/types'

interface Item { id: number }

/** An engine adapter that lets tests emit intents directly. */
function createFakeAdapter() {
  const contexts: EngineContext[] = []
  const destroy = vi.fn()
  const adapter: EngineAdapter = {
    name: 'fake',
    capabilities: {
      activationDelay: true,
      activationTolerance: true,
      activationDistance: true,
      activationTouchOnly: true,
      animation: true,
      keyboard: false,
      preview: true,
      virtualization: true,
    },
    mount: vi.fn(async (ctx: EngineContext) => {
      contexts.push(ctx)
      return { update: vi.fn(), refresh: vi.fn(), destroy }
    }),
  }
  return { adapter, contexts, destroy }
}

function mountList(adapter: EngineAdapter, options: UseSortableOptions<Item> = {}) {
  const useSortable = createUseSortable({ adapter })
  const list = ref<Item[]>([{ id: 1 }, { id: 2 }, { id: 3 }])
  let api!: UseSortableReturn
  const Comp = defineComponent({
    setup() {
      const el = ref<HTMLElement | null>(null)
      api = useSortable(el, list as Ref<Item[]>, options)
      return () => h('ul', { ref: el }, list.value.map(item => h('li', { key: item.id }, String(item.id))))
    },
  })
  const root = document.createElement('div')
  const app = createApp(Comp)
  app.mount(root)
  return { list, root, app, api: () => api }
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))
const ids = (list: Ref<Item[]>) => list.value.map(i => i.id)
const domIds = (root: HTMLElement) => Array.from(root.querySelectorAll('li')).map(li => Number(li.textContent))

describe('useSortable (engine-agnostic core)', () => {
  it('mounts the engine on the client with the container and its items', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const { root } = mountList(adapter)
    await flush()
    expect(adapter.mount).toHaveBeenCalledTimes(1)
    expect(contexts[0]!.container).toBe(root.querySelector('ul'))
    expect(contexts[0]!.getItems()).toHaveLength(3)
  })

  it('updates the array with a new reference on drop and re-renders the DOM', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onStart = vi.fn()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, root, api } = mountList(adapter, { onStart, onReorder, onEnd })
    await flush()
    const before = list.value

    contexts[0]!.emit.start(0)
    expect(api().isDragging.value).toBe(true)
    expect(api().activeIndex.value).toBe(0)
    contexts[0]!.emit.over(2)
    expect(api().overIndex.value).toBe(2)
    contexts[0]!.emit.drop(0, 2)
    await nextTick()

    expect(ids(list)).toEqual([2, 3, 1])
    expect(list.value).not.toBe(before)
    expect(domIds(root)).toEqual([2, 3, 1])
    expect(api().isDragging.value).toBe(false)
    expect(onStart).toHaveBeenCalledWith({ item: { id: 1 }, index: 0 })
    expect(onReorder).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 2 })
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 2, canceled: false })
  })

  it('does not change the array when dropped at the same index', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list } = mountList(adapter, { onReorder, onEnd })
    await flush()
    const before = list.value
    contexts[0]!.emit.start(1)
    contexts[0]!.emit.drop(1, 1)
    expect(list.value).toBe(before)
    expect(onReorder).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 2 }, oldIndex: 1, newIndex: 1, canceled: false })
  })

  it('reports cancelled drags without changing the array', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onEnd = vi.fn()
    const { list } = mountList(adapter, { onEnd })
    await flush()
    contexts[0]!.emit.start(2)
    contexts[0]!.emit.cancel()
    expect(ids(list)).toEqual([1, 2, 3])
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 3 }, oldIndex: 2, newIndex: 2, canceled: true })
  })

  it('moves items programmatically with move()', async () => {
    const { adapter } = createFakeAdapter()
    const onReorder = vi.fn()
    const { list, api } = mountList(adapter, { onReorder })
    api().move(2, 0)
    expect(ids(list)).toEqual([3, 1, 2])
    expect(onReorder).toHaveBeenCalledWith({ item: { id: 3 }, oldIndex: 2, newIndex: 0 })
    api().move(0, 99)
    expect(ids(list)).toEqual([3, 1, 2])
  })

  it('passes canDrag through to the engine', async () => {
    const { adapter, contexts } = createFakeAdapter()
    mountList(adapter, { canDrag: ({ item }) => item.id !== 2 })
    await flush()
    expect(contexts[0]!.canDrag(0)).toBe(true)
    expect(contexts[0]!.canDrag(1)).toBe(false)
    expect(contexts[0]!.canDrag(99)).toBe(false)
  })

  it('destroys the engine on unmount', async () => {
    const { adapter, destroy } = createFakeAdapter()
    const { app } = mountList(adapter)
    await flush()
    app.unmount()
    expect(destroy).toHaveBeenCalledTimes(1)
  })

  it('does not touch the engine during SSR', async () => {
    const { adapter } = createFakeAdapter()
    const useSortable = createUseSortable({ adapter })
    const list = ref<Item[]>([{ id: 1 }, { id: 2 }])
    const Comp = defineComponent({
      setup() {
        const el = ref<HTMLElement | null>(null)
        useSortable(el, list, {})
        return () => h('ul', { ref: el }, list.value.map(item => h('li', { key: item.id }, String(item.id))))
      },
    })
    const html = await renderToString(createSSRApp(Comp))
    expect(html).toContain('<li>1</li>')
    expect(adapter.mount).not.toHaveBeenCalled()
  })
})

describe('keyboard sorting', () => {
  function setup(options: UseSortableOptions<Item> = {}) {
    const { adapter } = createFakeAdapter()
    const mounted = mountList(adapter, { keyboard: true, ...options })
    document.body.appendChild(mounted.root)
    const item = (index: number) => mounted.root.querySelectorAll('li')[index] as HTMLElement
    const press = async (target: HTMLElement, key: string) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await nextTick()
      await nextTick()
    }
    const spoken = () => document.querySelector('.nuxt-sortable-live-region')?.textContent?.trim()
    return { ...mounted, item, press, spoken }
  }

  it('picks up with Space, moves with the arrow keys, and drops with Enter', async () => {
    const onStart = vi.fn()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, root, item, press, spoken, api } = setup({ onStart, onReorder, onEnd })
    await flush()

    await press(item(0), ' ')
    expect(api().isDragging.value).toBe(true)
    expect(onStart).toHaveBeenCalledWith({ item: { id: 1 }, index: 0 })
    expect(spoken()).toBe('Picked up the item at position 1 of 3.')

    await press(item(0), 'ArrowDown')
    expect(ids(list)).toEqual([2, 1, 3])
    expect(api().activeIndex.value).toBe(1)
    expect(spoken()).toBe('Moved to position 2 of 3.')
    await press(item(1), 'ArrowDown')
    expect(ids(list)).toEqual([2, 3, 1])
    expect(domIds(root)).toEqual([2, 3, 1])
    // The live moves do not emit reorder: it is emitted once, on drop.
    expect(onReorder).not.toHaveBeenCalled()

    await press(item(2), 'Enter')
    expect(api().isDragging.value).toBe(false)
    expect(onReorder).toHaveBeenCalledTimes(1)
    expect(onReorder).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 2 })
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 2, canceled: false })
    expect(spoken()).toBe('Dropped at position 3 of 3, from position 1.')
  })

  it('restores the original order on Escape', async () => {
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, item, press, spoken } = setup({ onReorder, onEnd })
    await flush()
    const original = list.value
    await press(item(2), 'Enter')
    await press(item(2), 'Home')
    expect(ids(list)).toEqual([3, 1, 2])
    await press(item(0), 'Escape')
    expect(list.value).toBe(original)
    expect(onReorder).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 3 }, oldIndex: 2, newIndex: 2, canceled: true })
    expect(spoken()).toBe('Cancelled. The item returned to position 3 of 3.')
  })

  it('keeps the focus on the moved item', async () => {
    const { item, press } = setup()
    await flush()
    item(0).tabIndex = 0
    item(0).focus()
    await press(item(0), ' ')
    await press(item(0), 'End')
    expect(document.activeElement).toBe(item(2))
    expect(document.activeElement?.textContent).toBe('1')
  })

  it('ignores keys from elements inside an item, items that cannot be dragged, and a disabled list', async () => {
    const onStart = vi.fn()
    const disabled = ref(false)
    const { item, press } = setup({ onStart, canDrag: ({ index }) => index !== 1, disabled })
    await flush()
    const button = document.createElement('button')
    item(0).appendChild(button)
    await press(button, ' ')
    await press(item(1), ' ')
    disabled.value = true
    await press(item(0), ' ')
    expect(onStart).not.toHaveBeenCalled()
  })

  it('is off unless enabled', async () => {
    const { adapter } = createFakeAdapter()
    const onStart = vi.fn()
    const { root } = mountList(adapter, { onStart })
    await flush()
    root.querySelector('li')!.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
    expect(onStart).not.toHaveBeenCalled()
  })

  it('uses custom announcements', async () => {
    const { item, press, spoken } = setup({
      announcements: { pickUp: ({ item, count }) => `${item.id} を持ち上げました（全 ${count} 件）` },
    })
    await flush()
    await press(item(1), ' ')
    expect(spoken()).toBe('2 を持ち上げました（全 3 件）')
  })
})

describe('keyboardAction in a grid', async () => {
  const { keyboardAction } = await import('../../src/runtime/core/keyboard')
  const key = (k: string) => new KeyboardEvent('keydown', { key: k })
  const target = (k: string, index: number, axis: 'vertical' | 'horizontal' = 'horizontal') => {
    const action = keyboardAction(key(k), true, axis, 4)
    return action?.type === 'move' ? action.to(index, 10) : null
  }

  it('moves by one along the reorder axis and by a row across it', () => {
    expect(target('ArrowRight', 1)).toBe(2)
    expect(target('ArrowLeft', 1)).toBe(0)
    expect(target('ArrowDown', 1)).toBe(5)
    expect(target('ArrowUp', 5)).toBe(1)
  })

  it('stays put when there is no row above or below', () => {
    expect(target('ArrowUp', 2)).toBe(2)
    expect(target('ArrowDown', 7)).toBe(7)
  })

  it('swaps the roles of the arrows in a horizontal grid', () => {
    expect(target('ArrowDown', 1, 'vertical')).toBe(2)
    expect(target('ArrowRight', 1, 'vertical')).toBe(5)
  })
})
