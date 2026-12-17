import {
  getCurrentInstance,
  getCurrentScope,
  nextTick,
  onMounted,
  onScopeDispose,
  readonly,
  ref,
  toRaw,
  toValue,
  watch,
} from 'vue'
import type { Ref } from 'vue'
import type { DropIndicatorHint, EngineAdapter, EngineInstance, EngineTransfer } from './engine'
import { announce } from './announce'
import { captureFocus } from './focus'
import { reorderAxis } from './grid'
import { announcementText, keyboardAction } from './keyboard'
import { isIndex, moveItem } from './list'
import { resolveOptions, unsupportedOptions } from './options'
import { activeDrag, findList, nextListId, registerList, setActiveDrag } from './transfer'
import type { TransferList } from './transfer'
import type {
  SortableDefaults,
  SortableTarget,
  SortableTransferEvent,
  UseSortableOptions,
  UseSortableReturn,
} from './types'

export interface CreateUseSortableConfig {
  adapter: EngineAdapter
  /** Global defaults (from runtimeConfig). Read once per `useSortable` call. */
  getDefaults?: () => SortableDefaults | undefined
  /** Emit development warnings. */
  dev?: boolean
  /**
   * Attribute holding each item's data index (virtual lists). When set, items are the container's
   * direct children that carry it. When omitted, items are mapped by their DOM position.
   */
  indexAttribute?: string
  /** Element that scrolls during a drag, for engines that auto-scroll. */
  getScrollElement?: () => HTMLElement | null | undefined
}

/** Internal hooks for the components. Not part of the public API. */
export interface UseSortableInternalOptions {
  /** Brings the item at `index` into view after a keyboard move (virtual lists scroll to it). */
  reveal?: (index: number) => void
  /** The rendered drag preview (the `#preview` slot), for engines that can use a custom drag image. */
  preview?: () => HTMLElement | null | undefined
  /** An item was pressed: a drag may start. `rect` is the item element's box. */
  onPress?: (index: number, rect: DOMRect) => void
}

/** Internal return value. Components use `indicator`; the public composable hides it. */
export interface UseSortableInternalReturn extends UseSortableReturn {
  indicator: Readonly<Ref<DropIndicatorHint | null>>
}

const warned = new Set<string>()

/**
 * Builds a `useSortable` bound to an engine adapter. Engine-agnostic: this file
 * must never import an engine.
 */
export function createUseSortable(config: CreateUseSortableConfig) {
  return function useSortable<T>(
    target: SortableTarget,
    list: Ref<T[]>,
    options: UseSortableOptions<T> = {},
    internal: UseSortableInternalOptions = {},
  ): UseSortableInternalReturn {
    const defaults = config.getDefaults?.()
    const isDragging = ref(false)
    const activeIndex = ref<number | null>(null)
    const overIndex = ref<number | null>(null)
    const indicator = ref<DropIndicatorHint | null>(null)

    let instance: EngineInstance | undefined
    let pointerList: T[] | undefined
    let pointerInvalidated = false
    // The element the engine is mounted (or being mounted) on.
    let container: HTMLElement | undefined
    // Incremented on every mount/teardown so a pending async mount can detect it is stale.
    let generation = 0
    // Whether the user wants the instance running (set by start(), cleared by stop()).
    let wanted = false

    const resolve = () => resolveOptions(
      defaults,
      options,
      toValue(options.disabled) ?? false,
      toValue(options.reorder) ?? true,
    )

    function resolveContainer(): HTMLElement | undefined {
      if (typeof target === 'string')
        return document.querySelector<HTMLElement>(target) ?? undefined
      return toValue(target) ?? undefined
    }

    function getItems(el: HTMLElement): HTMLElement[] {
      const selector = resolve().itemSelector
      const attr = config.indexAttribute
      return Array.from(el.children).filter((child): child is HTMLElement =>
        child instanceof HTMLElement
        && (!attr || child.hasAttribute(attr))
        && (!selector || child.matches(selector)),
      )
    }

    function getIndex(el: HTMLElement, item: HTMLElement): number {
      if (config.indexAttribute) {
        if (item.parentElement !== el)
          return -1
        const value = Number(item.getAttribute(config.indexAttribute))
        return Number.isInteger(value) ? value : -1
      }
      return getItems(el).indexOf(item)
    }

    // Keyboard sorting state: the picked-up item, where it started, and the order to restore on cancel.
    let held: { item: T, from: number, index: number, original: T[], expected: T[] } | null = null
    let removeKeyboard: (() => void) | undefined
    let removePress: (() => void) | undefined

    function itemAt(el: HTMLElement, index: number): HTMLElement | undefined {
      const items = getItems(el)
      // Only virtual rows carry data indices. Regular rows are already in order.
      return config.indexAttribute ? items.find(item => getIndex(el, item) === index) : items[index]
    }

    /** The item whose element (or handle) is the event target, or `null`. */
    function focusedItem(el: HTMLElement, target: EventTarget | null): { element: HTMLElement, index: number } | null {
      if (!(target instanceof HTMLElement))
        return null
      let node: HTMLElement | null = target
      while (node && node.parentElement !== el)
        node = node.parentElement
      if (!node)
        return null
      const index = getIndex(el, node)
      if (index === -1)
        return null
      const handle = resolve().handle
      const onHandle = !!handle && target.matches(handle)
      return target === node || onHandle ? { element: node, index } : null
    }

    function speak(kind: 'pickUp' | 'move' | 'drop' | 'cancel', index: number) {
      if (!held)
        return
      announce(announcementText(options.announcements, kind, {
        item: held.item,
        index,
        oldIndex: held.from,
        count: list.value.length,
      }))
    }

    /** Moves the held item live, keeping the focus on it. */
    function keyboardMove(el: HTMLElement, to: number, kind: 'move' | 'cancel' = 'move') {
      if (!held)
        return
      const from = held.index
      const restoreFocus = captureFocus(itemAt(el, from))
      const next = kind === 'cancel' ? held.original : moveItem(list.value, from, to)
      held.expected = next
      held.index = to
      activeIndex.value = to
      overIndex.value = to
      list.value = next
      nextTick(() => {
        if (container !== el)
          return
        internal.reveal?.(to)
        restoreFocus?.(itemAt(el, to))
      })
    }

    function onKeydown(el: HTMLElement, event: KeyboardEvent) {
      const { axis, columns } = resolve()
      const action = keyboardAction(event, held !== null, reorderAxis(axis, columns), columns)
      if (!action)
        return
      if (!held) {
        const found = focusedItem(el, event.target)
        // Keyboard moves stay inside the list, so a list that is not reordered has nothing to do.
        const resolved = resolve()
        if (!found || resolved.disabled || !resolved.reorder || isDragging.value)
          return
        const item = list.value[found.index]
        if (item === undefined || (options.canDrag && !options.canDrag({ item, index: found.index })))
          return
        event.preventDefault()
        held = { item, from: found.index, index: found.index, original: list.value, expected: list.value }
        isDragging.value = true
        activeIndex.value = found.index
        overIndex.value = found.index
        options.onStart?.({ item, index: found.index })
        speak('pickUp', found.index)
        return
      }
      if (action.type === 'move') {
        event.preventDefault()
        const to = Math.max(0, Math.min(action.to(held.index, list.value.length), list.value.length - 1))
        if (to !== held.index)
          keyboardMove(el, to)
        speak('move', to)
        return
      }
      if (action.type === 'cancel') {
        event.preventDefault()
        cancelKeyboard()
        return
      }
      if (action.type === 'pickUp')
        return
      if (action.preventDefault)
        event.preventDefault()
      speak('drop', held.index)
      finishKeyboard(false)
    }

    // Ref assignments can wrap an array in a proxy. Only roll back our own preview.
    function hasExternalOrder() {
      return held && toRaw(list.value) !== toRaw(held.expected)
    }

    function cancelKeyboard() {
      if (!held)
        return
      if (!hasExternalOrder()) {
        const from = held.from
        if (container && held.index !== from)
          keyboardMove(container, from, 'cancel')
        speak('cancel', from)
      }
      finishKeyboard(true)
    }

    // Engines cannot abort a pointer drag in progress, so it continues until release and then ends as canceled.
    function invalidatePointer() {
      if (!pointerList || pointerInvalidated)
        return
      pointerInvalidated = true
      // Restore any temporary DOM moves before Vue reconciles a replacement.
      instance?.invalidateDrag?.()
      overIndex.value = null
      indicator.value = null
    }

    /** Cancel the sort in progress, whatever the input. */
    function cancel() {
      cancelKeyboard()
      invalidatePointer()
    }

    function finishKeyboard(canceled: boolean) {
      if (!held)
        return
      const { item, from, index } = held
      held = null
      reset()
      const newIndex = canceled ? from : index
      if (!canceled && from !== index)
        options.onReorder?.({ item, oldIndex: from, newIndex })
      options.onEnd?.({ item, oldIndex: from, newIndex, canceled })
    }

    // Where the pointer pressed the item, relative to the item: the drag preview is held at the same point.
    let pressOffset = { x: 0, y: 0 }

    function attachPress(el: HTMLElement) {
      const listener = (event: PointerEvent) => {
        if (!(event.target instanceof Element))
          return
        let node: Element | null = event.target
        while (node && node.parentElement !== el)
          node = node.parentElement
        if (!(node instanceof HTMLElement))
          return
        const index = getIndex(el, node)
        if (index === -1)
          return
        const rect = node.getBoundingClientRect()
        pressOffset = { x: event.clientX - rect.left, y: event.clientY - rect.top }
        internal.onPress?.(index, rect)
      }
      el.addEventListener('pointerdown', listener, true)
      return () => el.removeEventListener('pointerdown', listener, true)
    }

    function applyDragPreview(setDragImage: (element: Element, x: number, y: number) => void) {
      const preview = internal.preview?.()
      if (!preview)
        return
      // Some browsers only take a snapshot of an element inside the viewport. Show it for this frame only:
      // it is moved back before the next paint, so it is never seen.
      const style = preview.style.cssText
      preview.style.top = '0px'
      preview.style.left = '0px'
      const rect = preview.getBoundingClientRect()
      const x = Math.min(Math.max(pressOffset.x, 0), rect.width)
      const y = Math.min(Math.max(pressOffset.y, 0), rect.height)
      setDragImage(preview, x, y)
      requestAnimationFrame(() => {
        preview.style.cssText = style
      })
    }

    // Moving items between lists of the same group: this list's entry in the registry, while mounted.
    let transferList: TransferList | undefined
    let unregister: (() => void) | undefined

    function createTransferList(el: HTMLElement, group: string): TransferList {
      return {
        handle: { id: options.listId ?? nextListId(), element: el },
        group,
        accepts: (item, from) => (options.canDrop ? options.canDrop({ item: item as T, from }) : true),
        count: () => list.value.length,
        insert(item, index) {
          const next = list.value.slice()
          next.splice(index, 0, item as T)
          list.value = next
        },
        received: event => options.onReceive?.(event as SortableTransferEvent<T>),
      }
    }

    function createEngineTransfer(entry: TransferList): EngineTransfer {
      return {
        group: entry.group,
        clone: !!options.clone,
        canAccept() {
          const drag = activeDrag()
          return !!drag && drag.source !== entry && drag.source.group === entry.group
            && entry.accepts(drag.item, drag.source.handle)
        },
      }
    }

    /** Moves (or copies, with `clone`) the item at `from` to index `to` of the list on `target`. */
    function transferTo(target: HTMLElement, from: number, to: number, item: T): boolean {
      const source = transferList
      const dest = findList(target)
      if (!source || !dest || dest === source || dest.group !== source.group)
        return false
      if (!isIndex(list.value, from) || !Number.isInteger(to) || to < 0 || to > dest.count())
        return false
      if (!dest.accepts(item, source.handle))
        return false
      const added = options.clone ? options.clone(item) : item
      // Assign new arrays so `defineModel` refs emit `update:modelValue`.
      if (!options.clone)
        list.value = list.value.filter((_, index) => index !== from)
      dest.insert(added, to)
      const event = { from: source.handle, to: dest.handle, oldIndex: from, newIndex: to }
      options.onSend?.({ item, ...event })
      dest.received({ item: added, ...event })
      return true
    }

    function attachKeyboard(el: HTMLElement) {
      const listener = (event: KeyboardEvent) => onKeydown(el, event)
      el.addEventListener('keydown', listener)
      return () => el.removeEventListener('keydown', listener)
    }

    function clearActiveDrag() {
      if (transferList && activeDrag()?.source === transferList)
        setActiveDrag(null)
    }

    function reset() {
      pointerList = undefined
      pointerInvalidated = false
      isDragging.value = false
      activeIndex.value = null
      overIndex.value = null
      indicator.value = null
    }

    function move(from: number, to: number) {
      const current = list.value
      if (!isIndex(current, from) || !isIndex(current, to) || from === to)
        return
      const item = current[from] as T
      // Assign a new array so `defineModel` refs emit `update:modelValue`.
      list.value = moveItem(current, from, to)
      options.onReorder?.({ item, oldIndex: from, newIndex: to })
    }

    function start() {
      wanted = true
      mount()
    }

    function mount() {
      // `container` is set while mounting too, so a pending mount is not started twice.
      if (typeof window === 'undefined' || container)
        return
      const el = resolveContainer()
      if (!el)
        return
      container = el
      const id = ++generation
      const resolved = resolve()
      // Keyboard sorting needs no engine: it only moves items in the array.
      if (options.keyboard)
        removeKeyboard = attachKeyboard(el)
      if (internal.onPress)
        removePress = attachPress(el)
      let transfer: EngineTransfer | undefined
      if (options.group && config.adapter.capabilities.transfer) {
        transferList = createTransferList(el, options.group)
        unregister = registerList(el, transferList)
        transfer = createEngineTransfer(transferList)
      }

      if (config.dev) {
        // Only warn about options passed to this call: global defaults are meant to apply where supported.
        const own = resolveOptions(undefined, options, false)
        for (const name of unsupportedOptions(own, config.adapter.capabilities, options.engineOptions)) {
          const key = `${config.adapter.name}:${name}`
          if (warned.has(key))
            continue
          warned.add(key)
          console.warn(`[nuxt-sortable] \`${name}\` is not supported by the "${config.adapter.name}" engine and is ignored.`)
        }
        const transferKey = `${config.adapter.name}:group`
        if (options.group && !config.adapter.capabilities.transfer && !warned.has(transferKey)) {
          warned.add(transferKey)
          console.warn(`[nuxt-sortable] \`group\` is not supported by the "${config.adapter.name}" engine yet. Items stay in their list.`)
        }
      }

      let dragItem: T | undefined
      function cancelPointer() {
        const item = dragItem
        const index = activeIndex.value
        reset()
        dragItem = undefined
        clearActiveDrag()
        if (item !== undefined && index !== null)
          options.onEnd?.({ item, oldIndex: index, newIndex: index, canceled: true })
      }
      config.adapter.mount({
        container: el,
        getItems: () => getItems(el),
        getIndex: item => getIndex(el, item),
        getCount: () => list.value.length,
        scrollElement: config.getScrollElement?.() ?? undefined,
        canDrag: (index) => {
          const item = list.value[index]
          if (item === undefined)
            return false
          return options.canDrag ? options.canDrag({ item, index }) : true
        },
        options: resolved,
        applyDragPreview: internal.preview ? applyDragPreview : undefined,
        transfer,
        engineOptions: options.engineOptions,
        emit: {
          start(index) {
            pointerList = list.value
            dragItem = list.value[index]
            isDragging.value = true
            activeIndex.value = index
            overIndex.value = resolve().reorder ? index : null
            if (dragItem !== undefined && transferList)
              setActiveDrag({ source: transferList, item: dragItem })
            if (dragItem !== undefined)
              options.onStart?.({ item: dragItem, index })
          },
          over(index, hint) {
            if (pointerInvalidated)
              return
            overIndex.value = index
            indicator.value = hint ?? null
          },
          drop(from, to, target) {
            const stale = pointerList && (pointerInvalidated || pointerList !== list.value
              || from !== activeIndex.value || !Object.is(dragItem, list.value[from]))
            if (stale || resolve().disabled) {
              cancelPointer()
              return
            }
            const item = dragItem ?? list.value[from]
            reset()
            dragItem = undefined
            clearActiveDrag()
            if (item === undefined)
              return
            if (target && target !== el) {
              const moved = transferTo(target, from, to, item)
              options.onEnd?.({ item, oldIndex: from, newIndex: moved ? to : from, canceled: !moved })
              return
            }
            // A prop change can invalidate a drop between hover and release.
            const canceled = !resolve().reorder || !isIndex(list.value, from) || !isIndex(list.value, to)
            if (!canceled)
              move(from, to)
            options.onEnd?.({ item, oldIndex: from, newIndex: canceled ? from : to, canceled })
          },
          cancel: cancelPointer,
        },
      }).then((created) => {
        if (id !== generation) {
          // stop() or a restart happened while the engine was loading.
          created.destroy()
          return
        }
        instance = created
        const current = resolve()
        if (current.columns !== resolved.columns || current.axis !== resolved.axis
          || current.disabled !== resolved.disabled || current.reorder !== resolved.reorder)
          created.update(current)
      }).catch((error: unknown) => {
        if (id === generation)
          container = undefined
        console.error('[nuxt-sortable] Failed to initialize the engine.', error)
      })
    }

    function teardown() {
      cancelKeyboard()
      removeKeyboard?.()
      removeKeyboard = undefined
      removePress?.()
      removePress = undefined
      unregister?.()
      unregister = undefined
      transferList = undefined
      generation++
      instance?.destroy()
      instance = undefined
      container = undefined
      reset()
    }

    function stop() {
      wanted = false
      teardown()
    }

    if (getCurrentInstance()) {
      onMounted(() => {
        if (options.immediate !== false)
          start()
      })
    }
    if (getCurrentScope()) {
      onScopeDispose(stop)

      // Restart when the container element changes (e.g. v-if).
      if (typeof target !== 'string') {
        watch(() => toValue(target), (el) => {
          if (!wanted || el === container)
            return
          teardown()
          if (el)
            mount()
        }, { flush: 'post' })
      }

      watch(
        () => [toValue(options.disabled), toValue(options.reorder), options.axis, options.columns],
        () => {
          const current = resolve()
          if (current.disabled || !current.reorder)
            cancelKeyboard()
          instance?.update(current)
        },
      )
      // An external replacement (e.g. Undo) wins over a keyboard preview.
      watch(list, () => {
        invalidatePointer()
        if (hasExternalOrder())
          finishKeyboard(true)
      })
      // Let item-based engines re-register items after Vue re-renders.
      watch(() => list.value.length, () => nextTick(() => instance?.refresh()), { flush: 'post' })
    }

    return {
      isDragging: readonly(isDragging),
      activeIndex: readonly(activeIndex),
      overIndex: readonly(overIndex),
      indicator: readonly(indicator),
      move,
      cancel,
      start,
      stop,
    }
  }
}
