<script setup lang="ts" generic="T">
import { computed, onMounted, ref, useTemplateRef } from 'vue'
import type {
  SortableListEmits,
  SortableListExposed,
  SortableListPreviewSlotProps,
  SortableListProps,
  SortableListSlotProps,
} from '../core/types'
import { defaultAnnouncements } from '../core/keyboard'
import { gridColumns } from '../core/grid'
import { getGlobalDefaults } from '../internal/defaults'
import { useSortableJs } from '../internal/engines'

const props = withDefaults(defineProps<SortableListProps<T>>(), {
  tag: 'div',
  itemTag: 'div',
  disabled: false,
  reorder: true,
  columns: 1,
  gap: 0,
  // Without this, Vue's boolean casting turns an absent `number | false` prop into `false`,
  // which would override the global `animation` default.
  animation: undefined,
})
const emit = defineEmits<SortableListEmits<T>>()
const slots = defineSlots<{
  default: (props: SortableListSlotProps<T>) => unknown
  /** Replaces the image that follows the pointer while dragging. Best-effort: not used on touch screens. */
  preview?: (props: SortableListPreviewSlotProps<T>) => unknown
  /** Accepted for API parity with `<SortableVirtualList>`. Unused: this engine moves items live. */
  indicator?: (props: { edge: 'before' | 'after' }) => unknown
}>()
const model = defineModel<T[]>({ required: true })

const container = useTemplateRef<HTMLElement>('container')
const defaults = getGlobalDefaults()
const axis = computed(() => props.axis ?? defaults?.axis ?? 'vertical')
const columns = computed(() => gridColumns(props.columns))
const gridStyle = computed(() => {
  if (columns.value <= 1)
    return undefined
  const lanes = `repeat(${columns.value}, minmax(0, 1fr))`
  const horizontal = axis.value === 'horizontal'
  return {
    display: 'grid',
    gap: `${props.gap}px`,
    ...(horizontal
      ? { gridTemplateRows: lanes, gridAutoFlow: 'column', gridAutoColumns: 'max-content', justifyItems: 'start' }
      : { gridTemplateColumns: lanes, gridAutoRows: 'max-content', alignItems: 'start' }),
  }
})

// The `#preview` slot replaces the image that follows the pointer while dragging. It is rendered off screen
// for the pressed item, so it is ready when the drag starts, and has the item's width.
const previewIndex = ref<number | null>(null)
const previewWidth = ref(0)
const previewEl = useTemplateRef<HTMLElement>('preview')
const previewItem = computed(() => (previewIndex.value === null ? undefined : model.value[previewIndex.value]))
// The teleported preview is client-only, so it is rendered after mount (hydration stays consistent).
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})
const previewStyle = computed(() => ({
  position: 'fixed' as const,
  top: '-10000px',
  left: '-10000px',
  width: `${previewWidth.value}px`,
  pointerEvents: 'none' as const,
  zIndex: 2147483647,
}))

const { isDragging, activeIndex, overIndex, move, cancel } = useSortableJs(container, model, {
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
  preview: slots.preview ? () => previewEl.value : undefined,
  onPress: slots.preview
    ? (index, rect) => {
        previewIndex.value = index
        previewWidth.value = rect.width
      }
    : undefined,
})

// With keyboard sorting, each item is focusable and describes how to sort (a handle is focusable on its own).
const itemA11y = computed(() => (props.keyboard && !props.handle
  ? { 'tabindex': 0, 'aria-description': props.announcements?.instructions ?? defaultAnnouncements.instructions }
  : {}))

defineExpose<SortableListExposed>({ isDragging, activeIndex, overIndex, move, cancel })
</script>

<template>
  <component
    :is="tag"
    ref="container"
    class="nuxt-sortable-list"
    :style="gridStyle"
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
    <!-- Comment anchors only: the list keeps element children for items alone. -->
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
  </component>
</template>
