<script setup lang="ts">
const editing = ref(true)
const items = ref([
  { id: 1, name: 'Breakfast' },
  { id: 2, name: 'Lunch' },
  { id: 3, name: 'Snack' },
  { id: 4, name: 'Dinner' },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ editing, items })
</script>

<template>
  <USwitch
    v-model="editing"
    label="Edit order"
    class="mb-4"
  />

  <SortableList
    v-model="items"
    :get-key="item => item.id"
    :disabled="!editing"
    class="space-y-2"
  >
    <template #default="{ item }">
      <div
        class="demo-item"
        :class="editing ? 'cursor-grab' : 'cursor-default'"
      >
        <UIcon
          v-if="editing"
          name="i-lucide-grip-vertical"
          class="size-4 text-dimmed"
        />
        {{ item.name }}
      </div>
    </template>
  </SortableList>
</template>
