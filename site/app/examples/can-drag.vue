<script setup lang="ts">
const tasks = ref([
  { id: 1, title: 'Set up the repository', done: true },
  { id: 2, title: 'Write the first test', done: true },
  { id: 3, title: 'Add the list component', done: false },
  { id: 4, title: 'Write the docs', done: false },
  { id: 5, title: 'Publish', done: false },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ tasks })
</script>

<template>
  <!-- Finished tasks cannot be picked up. -->
  <SortableList
    v-model="tasks"
    :get-key="task => task.id"
    :can-drag="({ item }) => !item.done"
    class="space-y-2"
  >
    <template #default="{ item }">
      <div
        class="demo-item"
        :class="item.done ? 'cursor-not-allowed' : 'cursor-grab'"
        :data-locked="item.done || undefined"
      >
        <UIcon
          :name="item.done ? 'i-lucide-lock' : 'i-lucide-grip-vertical'"
          class="size-4 text-dimmed"
        />
        <span :class="item.done && 'line-through'">{{ item.title }}</span>
      </div>
    </template>
  </SortableList>
</template>
