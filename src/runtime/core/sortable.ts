import {
  getCurrentInstance,
  getCurrentScope,
  nextTick,
  onMounted,
  onScopeDispose,
  readonly,
  ref,
  toValue,
  watch,
} from 'vue'
import type { Ref } from 'vue'
import type { DropIndicatorHint, EngineAdapter, EngineInstance } from './engine'
import { isIndex, moveItem } from './list'
import { resolveOptions, unsupportedOptions } from './options'
import type { SortableDefaults, SortableTarget, UseSortableOptions, UseSortableReturn } from './types'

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
  ): UseSortableInternalReturn {
    const defaults = config.getDefaults?.()
    const isDragging = ref(false)
    const activeIndex = ref<number | null>(null)
    const overIndex = ref<number | null>(null)
    const indicator = ref<DropIndicatorHint | null>(null)

    let instance: EngineInstance | undefined
    // The element the engine is mounted (or being mounted) on.
    let container: HTMLElement | undefined
    // Incremented on every mount/teardown so a pending async mount can detect it is stale.
    let generation = 0
    // Whether the user wants the instance running (set by start(), cleared by stop()).
    let wanted = false

    const resolve = () => resolveOptions(defaults, options, toValue(options.disabled) ?? false)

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

    function reset() {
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

      if (config.dev) {
        // Only warn about options passed to this call: global defaults are meant to apply where supported.
        const own = resolveOptions(undefined, options, false)
        for (const name of unsupportedOptions(own, config.adapter.capabilities)) {
          const key = `${config.adapter.name}:${name}`
          if (warned.has(key))
            continue
          warned.add(key)
          console.warn(`[nuxt-sortable] \`${name}\` is not supported by the "${config.adapter.name}" engine and is ignored.`)
        }
      }

      let dragItem: T | undefined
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
        engineOptions: options.engineOptions,
        emit: {
          start(index) {
            dragItem = list.value[index]
            isDragging.value = true
            activeIndex.value = index
            overIndex.value = index
            if (dragItem !== undefined)
              options.onStart?.({ item: dragItem, index })
          },
          over(index, hint) {
            overIndex.value = index
            indicator.value = hint ?? null
          },
          drop(from, to) {
            const item = dragItem ?? list.value[from]
            reset()
            dragItem = undefined
            if (item === undefined)
              return
            move(from, to)
            options.onEnd?.({ item, oldIndex: from, newIndex: to, canceled: false })
          },
          cancel() {
            const item = dragItem
            const index = activeIndex.value
            reset()
            dragItem = undefined
            if (item !== undefined && index !== null)
              options.onEnd?.({ item, oldIndex: index, newIndex: index, canceled: true })
          },
        },
      }).then((created) => {
        if (id !== generation) {
          // stop() or a restart happened while the engine was loading.
          created.destroy()
          return
        }
        instance = created
      }).catch((error: unknown) => {
        if (id === generation)
          container = undefined
        console.error('[nuxt-sortable] Failed to initialize the engine.', error)
      })
    }

    function teardown() {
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

      watch(() => toValue(options.disabled), () => instance?.update(resolve()))
      // Let item-based engines re-register items after Vue re-renders.
      watch(() => list.value.length, () => nextTick(() => instance?.refresh()), { flush: 'post' })
    }

    return {
      isDragging: readonly(isDragging),
      activeIndex: readonly(activeIndex),
      overIndex: readonly(overIndex),
      indicator: readonly(indicator),
      move,
      start,
      stop,
    }
  }
}
