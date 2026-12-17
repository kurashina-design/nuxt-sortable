<script setup lang="ts" generic="T">
import { computed, nextTick, onMounted, onUnmounted, ref, useTemplateRef, watch } from 'vue'
import type { Ref } from 'vue'
import { defaultRangeExtractor, useVirtualizer, useWindowVirtualizer } from '@tanstack/vue-virtual'
import type { Range, Virtualizer } from '@tanstack/vue-virtual'
import type {
  SortableListEmits,
  SortableListExposed,
  SortableListPreviewSlotProps,
  SortableListSlotProps,
  SortableVirtualListProps,
} from '../core/types'
import { captureFocus } from '../core/focus'
import { gridColumns } from '../core/grid'
import { defaultAnnouncements } from '../core/keyboard'
import { isIndex } from '../core/list'
import { createVirtualSortable } from '../internal/engines-virtual'
import { getGlobalDefaults } from '../internal/defaults'

const props = withDefaults(defineProps<SortableVirtualListProps<T>>(), {
  tag: 'div',
  itemTag: 'div',
  disabled: false,
  reorder: true,
  // Without this, Vue's boolean casting turns an absent `number | false` prop into `false`,
  // which would override the global `animation` default.
  animation: undefined,
  estimateSize: 48,
  overscan: 5,
  scrollTarget: 'self',
  columns: 1,
  gap: 0,
})
const emit = defineEmits<SortableListEmits<T>>()
const slots = defineSlots<{
  default: (props: SortableListSlotProps<T>) => unknown
  /** Replaces the image that follows the pointer while dragging. */
  preview?: (props: SortableListPreviewSlotProps<T>) => unknown
  /** Drop indicator drawn on the edge of the hovered item. */
  indicator?: (props: { edge: 'before' | 'after' }) => unknown
}>()
const model = defineModel<T[]>({ required: true })

// Must match the attribute TanStack Virtual reads in `measureElement`.
const INDEX_ATTRIBUTE = 'data-index'

const scrollEl = useTemplateRef<HTMLElement>('scroll')
const listEl = useTemplateRef<HTMLElement>('list')
const defaults = getGlobalDefaults()
const axis = computed(() => props.axis ?? defaults?.axis ?? 'vertical')
const horizontal = computed(() => axis.value === 'horizontal')
const columns = computed(() => gridColumns(props.columns))
// A grid virtualizes one lane of items at a time.
const grid = computed(() => columns.value > 1)
const rowOf = (index: number) => (grid.value ? Math.floor(index / columns.value) : index)
// Read once: the virtualizer for the window and the one for an element cannot be swapped later.
const windowScroll = props.scrollTarget === 'window'

// The `#preview` slot replaces the image that follows the pointer while dragging. It is rendered off screen
// for the pressed item, so it is ready when the drag starts, and has the item's width.
const previewIndex = ref<number | null>(null)
const previewWidth = ref(0)
const previewEl = useTemplateRef<HTMLElement>('preview')
const previewItem = computed(() => (previewIndex.value === null ? undefined : model.value[previewIndex.value]))
const previewStyle = computed(() => ({
  position: 'fixed' as const,
  top: '-10000px',
  left: '-10000px',
  width: `${previewWidth.value}px`,
  pointerEvents: 'none' as const,
  zIndex: 2147483647,
}))

const useVirtualSortable = createVirtualSortable({
  indexAttribute: INDEX_ATTRIBUTE,
  // With window scrolling, the engine auto-scrolls the window (it always does) and no element.
  getScrollElement: () => (windowScroll ? null : scrollEl.value),
})

const { isDragging, activeIndex, overIndex, indicator, cancel, move: moveItem } = useVirtualSortable(listEl, model, {
  handle: props.handle,
  ignore: props.ignore,
  canDrag: props.canDrag,
  disabled: () => props.disabled,
  reorder: () => props.reorder,
  getKey: props.getKey,
  get axis() { return axis.value },
  get columns() { return columns.value },
  activation: props.activation,
  animation: props.animation,
  engineOptions: props.engineOptions,
  keyboard: props.keyboard,
  announcements: props.announcements,
  group: props.group,
  listId: props.listId,
  clone: props.clone,
  canDrop: props.canDrop,
  onStart: e => emit('start', e),
  onReorder: e => emit('reorder', e),
  onEnd: e => emit('end', e),
  onReceive: e => emit('receive', e),
  onSend: e => emit('send', e),
}, {
  reveal: index => reveal(index),
  preview: slots.preview ? () => previewEl.value : undefined,
  onPress: slots.preview
    ? (index, rect) => {
        previewIndex.value = index
        previewWidth.value = rect.width
      }
    : undefined,
})

// The item that holds keyboard focus stays rendered, so scrolling never drops the focus.
// Tracked by key, so the index follows the item when the list is reordered.
const focusedKey = ref<PropertyKey | null>(null)
const focusedIndex = computed(() => {
  const key = focusedKey.value
  return key === null ? -1 : model.value.findIndex(item => props.getKey(item) === key)
})

function itemElementOf(el: EventTarget | null): HTMLElement | null {
  const row = el instanceof Element ? el.closest<HTMLElement>(`[${INDEX_ATTRIBUTE}]`) : null
  return row && row.parentElement === listEl.value ? row : null
}

function onFocusin(event: FocusEvent) {
  const index = Number(itemElementOf(event.target)?.getAttribute(INDEX_ATTRIBUTE))
  const item = model.value[index]
  focusedKey.value = Number.isInteger(index) && item !== undefined ? props.getKey(item) : null
}

function onFocusout(event: FocusEvent) {
  if (!itemElementOf(event.relatedTarget))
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

// In a grid the virtualizer counts rows, not items.
const virtualizerOptions = computed(() => ({
  count: grid.value ? Math.ceil(model.value.length / columns.value) : model.value.length,
  estimateSize: (index: number) => {
    const first = grid.value ? index * columns.value : index
    return typeof props.estimateSize === 'function' ? props.estimateSize(first) : props.estimateSize
  },
  overscan: props.overscan,
  horizontal: horizontal.value,
  gap: props.gap,
  scrollMargin: scrollMargin.value,
  getItemKey: (index: number) => (grid.value ? index : props.getKey(model.value[index] as T) as string | number),
  // Keep the dragged item and the focused item rendered while they are scrolled out of view.
  rangeExtractor: (range: Range) => {
    const indexes = defaultRangeExtractor(range)
    const extra = [activeIndex.value ?? -1, focusedIndex.value]
      .filter(index => index >= 0)
      .map(rowOf)
      .filter(index => index < range.count && !indexes.includes(index))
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
  const item = v.measurementsCache[rowOf(index)]
  if (!item || !v.scrollRect)
    return
  const current = v.scrollOffset ?? 0
  const viewport = horizontal.value ? v.scrollRect.width : v.scrollRect.height
  if (item.start < current)
    v.scrollToOffset(item.start)
  else if (item.end > current + viewport)
    v.scrollToOffset(item.end - viewport)
}

interface RenderedItem {
  index: number
  key: string | number
  /** Offset along the scroll axis, including the scroll margin. */
  start: number
  /** Column (or row in a horizontal grid). Always 0 outside a grid. */
  lane: number
  /** Virtualized row. The item index outside a grid. */
  row: number
}

const renderedItems = computed<RenderedItem[]>(() => {
  if (!mounted.value)
    return []
  const rows = virtualizer.value.getVirtualItems()
  if (!grid.value)
    return rows.map(row => ({ index: row.index, key: row.key as string | number, start: row.start, lane: 0, row: row.index }))
  const items: RenderedItem[] = []
  for (const row of rows) {
    for (let lane = 0; lane < columns.value; lane++) {
      const index = row.index * columns.value + lane
      if (index >= model.value.length)
        break
      items.push({ index, key: props.getKey(model.value[index] as T) as string | number, start: row.start, lane, row: row.index })
    }
  }
  return items
})

const sizeProp = computed(() => (horizontal.value ? 'width' : 'height'))
const crossProp = computed(() => (horizontal.value ? 'height' : 'width'))

function itemStyle(item: RenderedItem) {
  // Item positions include the scroll margin; the list element starts at it.
  const start = item.start - scrollMargin.value
  const cols = columns.value
  // Each lane gets an equal share of the cross size, minus the gaps between lanes.
  const share = `((100% - ${props.gap * (cols - 1)}px) / ${cols})`
  return {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    [crossProp.value]: grid.value ? `calc(${share})` : '100%',
    ...(grid.value && { [horizontal.value ? 'top' : 'left']: `calc(${item.lane} * (${share} + ${props.gap}px))` }),
    transform: horizontal.value ? `translateX(${start}px)` : `translateY(${start}px)`,
  }
}

function indicatorStyle(edge: 'before' | 'after') {
  // The line runs across the axis items are reordered on: in a vertical grid it is vertical.
  const vertical = grid.value ? !horizontal.value : horizontal.value
  const side = vertical ? (edge === 'before' ? 'left' : 'right') : (edge === 'before' ? 'top' : 'bottom')
  return {
    position: 'absolute' as const,
    pointerEvents: 'none' as const,
    background: 'currentColor',
    // Centred in the gap between two items.
    [side]: `${-1 - props.gap / 2}px`,
    ...(vertical ? { top: 0, bottom: 0, width: '2px' } : { left: 0, right: 0, height: '2px' }),
  }
}

// In a grid, a row is as tall as its tallest item. TanStack measures one element per virtual item,
// so the rows are measured here instead.
const ROW_ATTRIBUTE = 'data-row'
let rowObserver: ResizeObserver | undefined

function measureRows(rows: Iterable<number>) {
  const list = listEl.value
  if (!list)
    return
  for (const row of rows) {
    let size = 0
    for (const el of list.querySelectorAll<HTMLElement>(`:scope > [${ROW_ATTRIBUTE}="${row}"]`)) {
      const rect = el.getBoundingClientRect()
      size = Math.max(size, horizontal.value ? rect.width : rect.height)
    }
    if (size > 0)
      virtualizer.value.resizeItem(row, size)
  }
}

function measure(el: unknown) {
  if (!grid.value) {
    virtualizer.value.measureElement(el instanceof Element ? el : null)
    return
  }
  if (!(el instanceof HTMLElement))
    return
  rowObserver ??= new ResizeObserver((entries) => {
    const rows = new Set<number>()
    for (const entry of entries) {
      if (!entry.target.isConnected) {
        rowObserver?.unobserve(entry.target)
        continue
      }
      rows.add(Number(entry.target.getAttribute(ROW_ATTRIBUTE)))
    }
    measureRows(rows)
  })
  rowObserver.observe(el)
}

// Reordering moves items between rows, which can change a row's tallest item without any resize.
watch([model, columns], () => {
  if (grid.value)
    nextTick(() => measureRows(new Set(renderedItems.value.map(item => item.row))))
}, { flush: 'post' })
onUnmounted(() => rowObserver?.disconnect())

// With keyboard sorting, each item is focusable and describes how to sort (a handle is focusable on its own).
const itemA11y = computed(() => (props.keyboard && !props.handle
  ? { 'tabindex': 0, 'aria-description': props.announcements?.instructions ?? defaultAnnouncements.instructions }
  : {}))

defineExpose<SortableListExposed & { scrollToIndex: (index: number) => void }>({
  isDragging,
  activeIndex,
  overIndex,
  move,
  cancel,
  scrollToIndex: index => virtualizer.value.scrollToIndex(rowOf(index)),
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
        v-for="row in renderedItems"
        :key="row.key"
        :ref="measure"
        class="nuxt-sortable-item"
        v-bind="itemA11y"
        :data-index="row.index"
        :data-row="grid ? row.row : undefined"
        :data-active="row.index === activeIndex || undefined"
        :style="itemStyle(row)"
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
    <Teleport
      v-if="mounted && $slots.preview"
      to="body"
    >
      <div
        ref="preview"
        class="nuxt-sortable-preview"
        aria-hidden="true"
        :style="previewStyle"
      >
        <slot
          v-if="previewItem !== undefined"
          name="preview"
          :item="previewItem"
          :index="previewIndex!"
        />
      </div>
    </Teleport>
  </div>
</template>
