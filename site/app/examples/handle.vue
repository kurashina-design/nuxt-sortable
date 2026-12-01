<script setup lang="ts">
const tasks = ref([
  { id: 1, title: 'Write the proposal' },
  { id: 2, title: 'Review the design' },
  { id: 3, title: 'Fix the login bug' },
  { id: 4, title: 'Prepare the release' },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ tasks })
</script>

<template>
  <SortableList
    v-model="tasks"
    :get-key="task => task.id"
    handle=".demo-handle"
    class="space-y-2"
  >
    <template #default="{ item }">
      <div class="demo-item">
        <UIcon
          name="i-lucide-grip-vertical"
          class="demo-handle size-4"
        />
        <span class="select-text">{{ item.title }}</span>
      </div>
    </template>
  </SortableList>
</template>
