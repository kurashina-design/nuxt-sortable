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
      engineOptions: true,
      activationTolerance: true,
      activationTouchOnly: true,
      animation: true,
      keyboard: false,
      preview: true,
      virtualization: true,
      transfer: true,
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

  it('cancel() during a pointer drag keeps the array and ends the drag as canceled on release', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, api } = mountList(adapter, { onReorder, onEnd })
    await flush()
    const { start, over, drop } = contexts[0]!.emit
    start(0)
    over(1)
    api().cancel()
    expect(api().overIndex.value).toBeNull()
    over(2)
    expect(api().overIndex.value).toBeNull()
    expect(onEnd).not.toHaveBeenCalled()
    drop(0, 2)
    expect(ids(list)).toEqual([1, 2, 3])
    expect(api().isDragging.value).toBe(false)
    expect(onReorder).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ item: { id: 1 }, oldIndex: 0, newIndex: 0, canceled: true })
  })

  it('rejects stale drops before the Vue watcher runs even if the source item stayed put', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, api } = mountList(adapter, { onReorder, onEnd })
    await flush()
    const { start, drop } = contexts[0]!.emit
    start(0)
    list.value = [list.value[0]!, { id: 4 }, { id: 5 }]
    drop(0, 2)
    expect(ids(list)).toEqual([1, 4, 5])
    expect(api().isDragging.value).toBe(false)
    expect(onReorder).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledExactlyOnceWith({ item: { id: 1 }, oldIndex: 0, newIndex: 0, canceled: true })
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

  it('keeps the order of a list with `reorder: false`, but move() still works', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const onReorder = vi.fn()
    const onEnd = vi.fn()
    const { list, api } = mountList(adapter, { reorder: false, onReorder, onEnd })
    await flush()
    expect(contexts[0]!.options.reorder).toBe(false)
    const before = list.value
    // Engines never report such a drop; the core keeps the order even if one does.
    contexts[0]!.emit.start(0)
    contexts[0]!.emit.drop(0, 2)
    expect(list.value).toBe(before)
    expect(onReorder).not.toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 0, canceled: true })
    // move() is for code, not for the user's drags.
    api().move(0, 2)
    expect(ids(list)).toEqual([2, 3, 1])
    expect(onReorder).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 2 })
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

  it('uses columns for keyboard sorting in caller-rendered markup', async () => {
    const { list, item, press } = setup({ columns: 2 })
    await flush()
    const first = item(0)
    await press(first, ' ')
    await press(first, 'ArrowDown')
    expect(ids(list)).toEqual([2, 3, 1])
    await press(first, 'ArrowLeft')
    await press(first, 'Enter')
    expect(ids(list)).toEqual([2, 1, 3])
  })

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

  it.each(['api', 'disabled', 'reorder', 'unmount', 'replace'] as const)(
    'cancels a keyboard preview once on %s without committing',
    async (reason) => {
      const disabled = ref(false)
      const reorder = ref(true)
      const onEnd = vi.fn()
      const onReorder = vi.fn()
      const { list, item, press, api, app } = setup({ disabled, reorder, onEnd, onReorder })
      await flush()
      await press(item(0), ' ')
      await press(item(0), 'ArrowDown')
      expect(ids(list)).toEqual([2, 1, 3])
      if (reason === 'api')
        api().cancel()
      if (reason === 'disabled')
        disabled.value = true
      if (reason === 'reorder')
        reorder.value = false
      if (reason === 'unmount')
        app.unmount()
      if (reason === 'replace')
        list.value = [{ id: 9 }, { id: 8 }, { id: 7 }]
      await nextTick()
      expect(api().isDragging.value).toBe(false)
      expect(api().activeIndex.value).toBeNull()
      expect(api().overIndex.value).toBeNull()
      api().cancel()
      if (reason !== 'unmount')
        await press(item(0), 'Escape')
      expect(ids(list)).toEqual(reason === 'replace' ? [9, 8, 7] : [1, 2, 3])
      expect(onEnd).toHaveBeenCalledTimes(1)
      expect(onEnd).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 0, canceled: true })
      expect(onReorder).not.toHaveBeenCalled()
    },
  )

  it('scans regular rows a bounded number of times when restoring focus at the end', async () => {
    const { root, item, list, press } = setup({ itemSelector: 'li' })
    list.value = Array.from({ length: 100 }, (_, id) => ({ id }))
    await flush()
    item(0).tabIndex = 0
    item(0).focus()
    await press(item(0), ' ')
    const reads = vi.spyOn(root.querySelector('ul')!, 'children', 'get')
    try {
      await press(item(0), 'End')
      expect(reads.mock.calls.length).toBeLessThan(6)
      expect(document.activeElement).toBe(item(99))
      expect(list.value[99]?.id).toBe(0)
    }
    finally {
      reads.mockRestore()
    }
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

  it('does not pick up items of a list with `reorder: false`', async () => {
    const onStart = vi.fn()
    const reorder = ref(false)
    const { list, item, press } = setup({ onStart, reorder })
    await flush()
    await press(item(0), ' ')
    await press(item(0), 'ArrowDown')
    expect(onStart).not.toHaveBeenCalled()
    expect(ids(list)).toEqual([1, 2, 3])
    reorder.value = true
    await press(item(0), ' ')
    expect(onStart).toHaveBeenCalledTimes(1)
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

/** The contexts of the lists `.a` and `.b` (the inner list mounts first). */
function byList(contexts: EngineContext[]): [EngineContext, EngineContext] {
  const find = (name: string) => contexts.find(c => c.container.classList.contains(name))!
  return [find('a'), find('b')]
}

/** Two lists in one component, each with its own options. */
function mountTwoLists(adapter: EngineAdapter, a: UseSortableOptions<Item>, b: UseSortableOptions<Item>) {
  const useSortable = createUseSortable({ adapter })
  const left = ref<Item[]>([{ id: 1 }, { id: 2 }, { id: 3 }])
  const right = ref<Item[]>([{ id: 10 }, { id: 20 }])
  const show = ref(true)
  const Comp = defineComponent({
    setup() {
      const elA = ref<HTMLElement | null>(null)
      const elB = ref<HTMLElement | null>(null)
      useSortable(elA, left as Ref<Item[]>, a)
      const Right = defineComponent({
        setup() {
          useSortable(elB, right as Ref<Item[]>, b)
          return () => h('ul', { ref: elB, class: 'b' }, right.value.map(item => h('li', { key: item.id }, String(item.id))))
        },
      })
      return () => h('div', [
        h('ul', { ref: elA, class: 'a' }, left.value.map(item => h('li', { key: item.id }, String(item.id)))),
        show.value ? h(Right) : null,
      ])
    },
  })
  const root = document.createElement('div')
  createApp(Comp).mount(root)
  return { left, right, root, show }
}

describe('useSortable: moving between lists', () => {
  it('moves an item to another list of the group and reports it to both lists', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const a = { group: 'g', listId: 'a', onSend: vi.fn(), onEnd: vi.fn(), onReorder: vi.fn() }
    const b = { group: 'g', listId: 'b', onReceive: vi.fn(), onReorder: vi.fn() }
    const { left, right, root } = mountTwoLists(adapter, a, b)
    await flush()
    const [ctxA, ctxB] = byList(contexts)
    expect(ctxA.transfer?.group).toBe('g')

    ctxA.emit.start(0)
    expect(ctxB.transfer!.canAccept()).toBe(true)
    // A list never "accepts" its own item: that is a reorder.
    expect(ctxA.transfer!.canAccept()).toBe(false)

    const before = right.value
    ctxA.emit.drop(0, 1, ctxB.container)
    expect(ids(left)).toEqual([2, 3])
    expect(ids(right)).toEqual([10, 1, 20])
    expect(right.value).not.toBe(before)

    const handles = { from: { id: 'a', element: ctxA.container }, to: { id: 'b', element: ctxB.container } }
    expect(a.onSend).toHaveBeenCalledWith({ item: { id: 1 }, ...handles, oldIndex: 0, newIndex: 1 })
    expect(b.onReceive).toHaveBeenCalledWith({ item: { id: 1 }, ...handles, oldIndex: 0, newIndex: 1 })
    expect(a.onEnd).toHaveBeenCalledWith({ item: { id: 1 }, oldIndex: 0, newIndex: 1, canceled: false })
    expect(a.onReorder).not.toHaveBeenCalled()
    expect(b.onReorder).not.toHaveBeenCalled()

    await nextTick()
    expect(domIds(root.querySelector('.b') as HTMLElement)).toEqual([10, 1, 20])
    // The drag is over: nothing is accepted any more.
    expect(ctxB.transfer!.canAccept()).toBe(false)
  })

  it('copies the item with `clone` and keeps it in the source list', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const a = { group: 'g', clone: (item: Item) => ({ id: item.id * 100 }), onSend: vi.fn() }
    const b = { group: 'g', onReceive: vi.fn() }
    const { left, right } = mountTwoLists(adapter, a, b)
    await flush()
    const [ctxA, ctxB] = byList(contexts)
    expect(ctxA.transfer!.clone).toBe(true)
    expect(ctxB.transfer!.clone).toBe(false)

    ctxA.emit.start(1)
    ctxA.emit.drop(1, 2, ctxB.container)
    expect(ids(left)).toEqual([1, 2, 3])
    expect(ids(right)).toEqual([10, 20, 200])
    expect(a.onSend.mock.calls[0]![0].item).toEqual({ id: 2 })
    expect(b.onReceive.mock.calls[0]![0].item).toEqual({ id: 200 })
    // Generated ids when `listId` is omitted.
    expect(b.onReceive.mock.calls[0]![0].from.id).toMatch(/^nuxt-sortable-\d+$/)
  })

  it('respects `canDrop` and does not move a refused item', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const canDrop = vi.fn(({ item }: { item: Item }) => item.id !== 1)
    const { left, right } = mountTwoLists(adapter, { group: 'g', listId: 'a' }, { group: 'g', canDrop })
    await flush()
    const [ctxA, ctxB] = byList(contexts)

    ctxA.emit.start(0)
    expect(ctxB.transfer!.canAccept()).toBe(false)
    expect(canDrop).toHaveBeenCalledWith({ item: { id: 1 }, from: { id: 'a', element: ctxA.container } })
    ctxA.emit.drop(0, 0, ctxB.container)
    expect(ids(left)).toEqual([1, 2, 3])
    expect(ids(right)).toEqual([10, 20])

    ctxA.emit.start(1)
    expect(ctxB.transfer!.canAccept()).toBe(true)
  })

  it('ignores lists without a group, of another group, and out-of-range indices', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const { left, right } = mountTwoLists(adapter, { group: 'g' }, { group: 'other' })
    await flush()
    const [ctxA, ctxB] = byList(contexts)
    ctxA.emit.start(0)
    expect(ctxB.transfer!.canAccept()).toBe(false)
    ctxA.emit.drop(0, 0, ctxB.container)
    ctxA.emit.start(0)
    ctxA.emit.drop(0, 99, ctxB.container)
    expect(ids(left)).toEqual([1, 2, 3])
    expect(ids(right)).toEqual([10, 20])

    const plain = createFakeAdapter()
    mountTwoLists(plain.adapter, {}, {})
    await flush()
    expect(plain.contexts.map(c => c.transfer)).toEqual([undefined, undefined])
  })

  it('forgets a list when it unmounts', async () => {
    const { adapter, contexts } = createFakeAdapter()
    const { left, right, show } = mountTwoLists(adapter, { group: 'g' }, { group: 'g' })
    await flush()
    const [ctxA, ctxB] = byList(contexts)
    show.value = false
    await nextTick()
    ctxA.emit.start(0)
    ctxA.emit.drop(0, 0, ctxB.container)
    expect(ids(left)).toEqual([1, 2, 3])
    expect(ids(right)).toEqual([10, 20])
  })

  it('warns once when the engine cannot move items between lists', async () => {
    const { adapter } = createFakeAdapter()
    adapter.name = 'no-transfer'
    adapter.capabilities = { ...adapter.capabilities, transfer: false }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const useSortable = createUseSortable({ adapter, dev: true })
    const Comp = defineComponent({
      setup() {
        const el = ref<HTMLElement | null>(null)
        useSortable(el, ref<Item[]>([]), { group: 'g' })
        useSortable(el, ref<Item[]>([]), { group: 'g' })
        return () => h('ul', { ref: el })
      },
    })
    createApp(Comp).mount(document.createElement('div'))
    await flush()
    expect(warn.mock.calls.filter(([m]) => String(m).includes('`group`'))).toHaveLength(1)
    warn.mockRestore()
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
