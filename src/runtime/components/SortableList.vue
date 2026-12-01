<script setup lang="ts" generic="T">
import { computed, useTemplateRef } from 'vue'
import type { SortableListEmits, SortableListExposed, SortableListProps, SortableListSlotProps } from '../core/types'
import { defaultAnnouncements } from '../core/keyboard'
import { useSortableJs } from '../internal/engines'

const props = withDefaults(defineProps<SortableListProps<T>>(), {
  tag: 'div',
  itemTag: 'div',
  disabled: false,
  // Without this, Vue's boolean casting turns an absent `number | false` prop into `false`,
  // which would override the global `animation` default.
  animation: undefined,
})
const emit = defineEmits<SortableListEmits<T>>()
defineSlots<{
  default: (props: SortableListSlotProps<T>) => unknown
  /** Accepted for API parity with `<SortableVirtualList>`. Unused: this engine moves items live. */
  indicator?: (props: { edge: 'before' | 'after' }) => unknown
}>()
const model = defineModel<T[]>({ required: true })

const container = useTemplateRef<HTMLElement>('container')

const { isDragging, activeIndex, overIndex, move } = useSortableJs(container, model, {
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
})

// With keyboard sorting, each item is focusable and describes how to sort (a handle is focusable on its own).
const itemA11y = computed(() => (props.keyboard && !props.handle
  ? { 'tabindex': 0, 'aria-description': props.announcements?.instructions ?? defaultAnnouncements.instructions }
  : {}))

defineExpose<SortableListExposed>({ isDragging, activeIndex, overIndex, move })
</script>

<template>
  <component
    :is="tag"
    ref="container"
    class="nuxt-sortable-list"
    :data-dragging="isDragging || undefined"
  >
    <component
      :is="itemTag"
      v-for="(item, index) in model"
      :key="(getKey(item) as string | number)"
      class="nuxt-sortable-item"
      v-bind="itemA11y"
      :data-active="index === activeIndex || undefined"
    >
      <slot
        :item="item"
        :index="index"
        :is-active="index === activeIndex"
        :is-dragging="isDragging"
      />
    </component>
  </component>
</template>
