<script setup lang="ts">
export interface Task {
  id: number
  title: string
}

const props = defineProps<{ disabled?: boolean }>()
const tasks = defineModel<Task[]>({ required: true })
const emit = defineEmits<{ log: [message: string] }>()

const listEl = useTemplateRef<HTMLElement>('list')

const { isDragging, activeIndex, overIndex, move } = useSortable(listEl, tasks, {
  handle: '.handle',
  ignore: 'input',
  disabled: () => props.disabled,
  getKey: task => task.id,
  onStart: ({ item, index }) => emit('log', `start: "${item.title}" at ${index}`),
  onReorder: ({ item, oldIndex, newIndex }) => emit('log', `reorder: "${item.title}" ${oldIndex} → ${newIndex}`),
  onEnd: ({ oldIndex, newIndex, canceled }) => emit('log', `end: ${oldIndex} → ${newIndex}${canceled ? ' (canceled)' : ''}`),
})
</script>

<template>
  <div>
    <p class="status">
      dragging: {{ isDragging }} / active: {{ activeIndex }} / over: {{ overIndex }}
    </p>
    <ul
      ref="list"
      class="list"
      data-testid="task-list"
    >
      <li
        v-for="(task, index) in tasks"
        :key="task.id"
        :class="{ active: index === activeIndex }"
        class="item"
      >
        <span
          class="handle"
          aria-hidden="true"
        >⠿</span>
        <input
          v-model="task.title"
          :aria-label="`Title of task ${task.id}`"
        >
        <button
          type="button"
          :disabled="index === 0"
          :aria-label="`Move ${task.title} up`"
          @click="move(index, index - 1)"
        >
          ↑
        </button>
        <button
          type="button"
          :disabled="index === tasks.length - 1"
          :aria-label="`Move ${task.title} down`"
          @click="move(index, index + 1)"
        >
          ↓
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.list { list-style: none; padding: 0; max-width: 420px; }
.item { display: flex; gap: 8px; align-items: center; padding: 8px; margin: 4px 0; border: 1px solid #ccc; border-radius: 6px; background: #fff; }
.item.active { opacity: 0.4; }
.handle { cursor: grab; user-select: none; padding: 0 4px; }
.status { font-family: monospace; font-size: 12px; color: #555; }
input { flex: 1; }
</style>
