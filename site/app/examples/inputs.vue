<script setup lang="ts">
const todos = ref([
  { id: 1, text: 'Buy milk', done: false },
  { id: 2, text: 'Call the dentist', done: true },
  { id: 3, text: 'Water the plants', done: false },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ todos })
</script>

<template>
  <!-- Pressing on these elements never starts a drag, so you can type, select text and click. -->
  <SortableList
    v-model="todos"
    :get-key="todo => todo.id"
    ignore="input, button, label"
    class="space-y-2"
  >
    <template #default="{ item }">
      <div class="demo-item cursor-grab">
        <UIcon
          name="i-lucide-grip-vertical"
          class="size-4 text-dimmed"
        />
        <input
          v-model="item.done"
          type="checkbox"
          :aria-label="`Done: ${item.text}`"
        >
        <input
          v-model="item.text"
          class="min-w-0 flex-1 rounded border border-default bg-transparent px-2 py-1"
          :aria-label="`Task ${item.id}`"
        >
        <UButton
          icon="i-lucide-x"
          color="neutral"
          variant="ghost"
          size="xs"
          aria-label="Remove"
          @click="todos = todos.filter(t => t.id !== item.id)"
        />
      </div>
    </template>
  </SortableList>
</template>
