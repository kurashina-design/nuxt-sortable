<script setup lang="ts" generic="T">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef } from 'vue'
import type { Ref } from 'vue'
import { defaultRangeExtractor, useVirtualizer, useWindowVirtualizer } from '@tanstack/vue-virtual'
import type { Range, Virtualizer } from '@tanstack/vue-virtual'
import type {
  SortableListEmits,
  SortableListExposed,
  SortableListSlotProps,
  SortableVirtualListProps,
} from '../core/types'
import { captureFocus } from '../core/focus'
import { defaultAnnouncements } from '../core/keyboard'
import { isIndex } from '../core/list'
import { createVirtualSortable } from '../internal/engines-virtual'

const props = withDefaults(defineProps<SortableVirtualListProps<T>>(), {
  tag: 'div',
  itemTag: 'div',
  disabled: false,
  // Without this, Vue's boolean casting turns an absent `number | false` prop into `false`,
  // which would override the global `animation` default.
  animation: undefined,
  estimateSize: 48,
  overscan: 5,
  scrollTarget: 'self',
})
const emit = defineEmits<SortableListEmits<T>>()
defineSlots<{
  default: (props: SortableListSlotProps<T>) => unknown
  /** Drop indicator drawn on the edge of the hovered item. */
  indicator?: (props: { edge: 'before' | 'after' }) => unknown
}>()
const model = defineModel<T[]>({ required: true })

// Must match the attribute TanStack Virtual reads in `measureElement`.
const INDEX_ATTRIBUTE = 'data-index'

const scrollEl = useTemplateRef<HTMLElement>('scroll')
const listEl = useTemplateRef<HTMLElement>('list')
const horizontal = computed(() => props.axis === 'horizontal')
// Read once: the virtualizer for the window and the one for an element cannot be swapped later.
const windowScroll = props.scrollTarget === 'window'

const useVirtualSortable = createVirtualSortable({
  indexAttribute: INDEX_ATTRIBUTE,
  // With window scrolling, the engine auto-scrolls the window (it always does) and no element.
  getScrollElement: () => (windowScroll ? null : scrollEl.value),
})

const { isDragging, activeIndex, overIndex, indicator, move: moveItem } = useVirtualSortable(listEl, model, {
  handle: props.handle,
  ignore: props.ignore,
  canDrag: props.canDrag,
  disabled: () => props.disabled,
  getKey: props.getKey,
  axis: props.axis,
  activation: props.activation,
  animation: props.animation,
  engineOptions: props.engineOptions,
  keyboard: props.keyboard,
  announcements: props.announcements,
  onStart: e => emit('start', e),
  onReorder: e => emit('reorder', e),
  onEnd: e => emit('end', e),
}, {
  reveal: index => reveal(index),
})

// The item that holds keyboard focus stays rendered, so scrolling never drops the focus.
// Tracked by key, so the index follows the item when the list is reordered.
const focusedKey = ref<PropertyKey | null>(null)
const focusedIndex = computed(() => {
  const key = focusedKey.value
  return key === null ? -1 : model.value.findIndex(item => props.getKey(item) === key)
})

function rowOf(el: EventTarget | null): HTMLElement | null {
  const row = el instanceof Element ? el.closest<HTMLElement>(`[${INDEX_ATTRIBUTE}]`) : null
  return row && row.parentElement === listEl.value ? row : null
}

function onFocusin(event: FocusEvent) {
  const index = Number(rowOf(event.target)?.getAttribute(INDEX_ATTRIBUTE))
  const item = model.value[index]
  focusedKey.value = Number.isInteger(index) && item !== undefined ? props.getKey(item) : null
}

function onFocusout(event: FocusEvent) {
  if (!rowOf(event.relatedTarget))
    focusedKey.value = null
}

const renderedRow = (index: number) =>
  listEl.value?.querySelector<HTMLElement>(`:scope > [${INDEX_ATTRIBUTE}="${index}"]`) ?? null

/** Like a drop, then scrolls the moved item into view and keeps the focus on it. */
function move(from: number, to: number) {
  // `model` only changes after the parent re-renders, so validate the indices up front.
  if (from === to || !isIndex(model.value, from) || !isIndex(model.value, to))
    return
  const restoreFocus = captureFocus(renderedRow(from))
  moveItem(from, to)
  nextTick(() => {
    reveal(to)
    restoreFocus?.(renderedRow(to))
  })
}

// With window scrolling, the distance from the top (or left) of the page to the list.
const scrollMargin = ref(0)

function updateScrollMargin() {
  const el = listEl.value
  if (!windowScroll || !el)
    return
  const rect = el.getBoundingClientRect()
  scrollMargin.value = horizontal.value ? rect.left + window.scrollX : rect.top + window.scrollY
}

// The server renders no rows (there is no viewport). Render none until mounted, so hydration matches,
// even though the window virtualizer already knows the viewport during hydration.
const mounted = ref(false)
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  mounted.value = true
  if (!windowScroll)
    return
  updateScrollMargin()
  // Content above the list can change its height and move the list.
  resizeObserver = new ResizeObserver(updateScrollMargin)
  resizeObserver.observe(document.body)
})
onUnmounted(() => resizeObserver?.disconnect())

const virtualizerOptions = computed(() => ({
  count: model.value.length,
  estimateSize: (index: number) => typeof props.estimateSize === 'function' ? props.estimateSize(index) : props.estimateSize,
  overscan: props.overscan,
  horizontal: horizontal.value,
  scrollMargin: scrollMargin.value,
  getItemKey: (index: number) => props.getKey(model.value[index] as T) as string | number,
  // Keep the dragged item and the focused item rendered while they are scrolled out of view.
  rangeExtractor: (range: Range) => {
    const indexes = defaultRangeExtractor(range)
    const extra = [activeIndex.value ?? -1, focusedIndex.value]
      .filter(index => index >= 0 && index < range.count && !indexes.includes(index))
    return extra.length ? [...new Set([...indexes, ...extra])].sort((a, b) => a - b) : indexes
  },
}))

const virtualizer = (windowScroll
  ? useWindowVirtualizer(virtualizerOptions)
  : useVirtualizer(computed(() => ({ ...virtualizerOptions.value, getScrollElement: () => scrollEl.value })))
) as Ref<Virtualizer<Element | Window, Element>>

/**
 * Scrolls just enough to show the item at `index`. Unlike `scrollToIndex(index, { align: 'auto' })`,
 * this never scrolls past the list: for the last item, TanStack aligns to the end of the scroll range,
 * which with `scrollTarget: 'window'` is the bottom of the page.
 */
function reveal(index: number) {
  const v = virtualizer.value
  const item = v.measurementsCache[index]
  if (!item || !v.scrollRect)
    return
  const current = v.scrollOffset ?? 0
  const viewport = horizontal.value ? v.scrollRect.width : v.scrollRect.height
  if (item.start < current)
    v.scrollToOffset(item.start)
  else if (item.end > current + viewport)
    v.scrollToOffset(item.end - viewport)
}

const virtualRows = computed(() => (mounted.value ? virtualizer.value.getVirtualItems() : []))

const sizeProp = computed(() => (horizontal.value ? 'width' : 'height'))
const crossProp = computed(() => (horizontal.value ? 'height' : 'width'))

function itemStyle(start: number) {
  // Item positions include the scroll margin; the list element starts at it.
  start -= scrollMargin.value
  return {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    [crossProp.value]: '100%',
    transform: horizontal.value ? `translateX(${start}px)` : `translateY(${start}px)`,
  }
}

function indicatorStyle(edge: 'before' | 'after') {
  const side = horizontal.value ? (edge === 'before' ? 'left' : 'right') : (edge === 'before' ? 'top' : 'bottom')
  return {
    position: 'absolute' as const,
    pointerEvents: 'none' as const,
    background: 'currentColor',
    [side]: '-1px',
    ...(horizontal.value ? { top: 0, bottom: 0, width: '2px' } : { left: 0, right: 0, height: '2px' }),
  }
}

function measure(el: unknown) {
  virtualizer.value.measureElement(el instanceof Element ? el : null)
}

// With keyboard sorting, each item is focusable and describes how to sort (a handle is focusable on its own).
const itemA11y = computed(() => (props.keyboard && !props.handle
  ? { 'tabindex': 0, 'aria-description': props.announcements?.instructions ?? defaultAnnouncements.instructions }
  : {}))

defineExpose<SortableListExposed & { scrollToIndex: (index: number) => void }>({
  isDragging,
  activeIndex,
  overIndex,
  move,
  scrollToIndex: index => virtualizer.value.scrollToIndex(index),
})
</script>

<template>
  <div
    ref="scroll"
    class="nuxt-sortable-virtual"
    :style="windowScroll ? undefined : { overflow: 'auto' }"
    :data-dragging="isDragging || undefined"
  >
    <component
      :is="tag"
      ref="list"
      class="nuxt-sortable-list"
      :style="{ position: 'relative', [sizeProp]: `${virtualizer.getTotalSize()}px`, [crossProp]: '100%' }"
      @focusin="onFocusin"
      @focusout="onFocusout"
    >
      <component
        :is="itemTag"
        v-for="row in virtualRows"
        :key="row.key"
        :ref="measure"
        class="nuxt-sortable-item"
        v-bind="itemA11y"
        :data-index="row.index"
        :data-active="row.index === activeIndex || undefined"
        :style="itemStyle(row.start)"
      >
        <slot
          :item="model[row.index] as T"
          :index="row.index"
          :is-active="row.index === activeIndex"
          :is-dragging="isDragging"
        />
        <template v-if="indicator && indicator.index === row.index">
          <slot
            name="indicator"
            :edge="indicator.edge"
          >
            <div
              class="nuxt-sortable-indicator"
              :data-edge="indicator.edge"
              :style="indicatorStyle(indicator.edge)"
            />
          </slot>
        </template>
      </component>
    </component>
  </div>
</template>
