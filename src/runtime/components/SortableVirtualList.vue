<script setup lang="ts" generic="T">
import { computed, useTemplateRef } from 'vue'
import { defaultRangeExtractor, useVirtualizer } from '@tanstack/vue-virtual'
import type { Range } from '@tanstack/vue-virtual'
import type {
  SortableListEmits,
  SortableListExposed,
  SortableListSlotProps,
  SortableVirtualListProps,
} from '../core/types'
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

const useVirtualSortable = createVirtualSortable({
  indexAttribute: INDEX_ATTRIBUTE,
  getScrollElement: () => scrollEl.value,
})

const { isDragging, activeIndex, overIndex, indicator, move } = useVirtualSortable(listEl, model, {
  handle: props.handle,
  ignore: props.ignore,
  canDrag: props.canDrag,
  disabled: () => props.disabled,
  getKey: props.getKey,
  axis: props.axis,
  activation: props.activation,
  animation: props.animation,
  engineOptions: props.engineOptions,
  onStart: e => emit('start', e),
  onReorder: e => emit('reorder', e),
  onEnd: e => emit('end', e),
})

const virtualizer = useVirtualizer(computed(() => ({
  count: model.value.length,
  getScrollElement: () => scrollEl.value,
  estimateSize: (index: number) => typeof props.estimateSize === 'function' ? props.estimateSize(index) : props.estimateSize,
  overscan: props.overscan,
  horizontal: horizontal.value,
  getItemKey: (index: number) => props.getKey(model.value[index] as T) as string | number,
  // Keep the dragged item rendered while it is scrolled out of view.
  rangeExtractor: (range: Range) => {
    const indexes = defaultRangeExtractor(range)
    const active = activeIndex.value
    if (active !== null && !indexes.includes(active))
      return [...indexes, active].sort((a, b) => a - b)
    return indexes
  },
})))

const sizeProp = computed(() => (horizontal.value ? 'width' : 'height'))
const crossProp = computed(() => (horizontal.value ? 'height' : 'width'))

function itemStyle(start: number) {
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
    :style="{ overflow: 'auto' }"
    :data-dragging="isDragging || undefined"
  >
    <component
      :is="tag"
      ref="list"
      class="nuxt-sortable-list"
      :style="{ position: 'relative', [sizeProp]: `${virtualizer.getTotalSize()}px`, [crossProp]: '100%' }"
    >
      <component
        :is="itemTag"
        v-for="row in virtualizer.getVirtualItems()"
        :key="row.key"
        :ref="measure"
        class="nuxt-sortable-item"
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
