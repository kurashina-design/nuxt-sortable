<script setup lang="ts">
const fruits = ref([
  { id: 1, name: 'Apple' },
  { id: 2, name: 'Banana' },
  { id: 3, name: 'Cherry' },
  { id: 4, name: 'Grape' },
  { id: 5, name: 'Lemon' },
])

const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ fruits })
</script>

<template>
  <SortableList
    v-model="fruits"
    :get-key="fruit => fruit.id"
    class="space-y-2"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.name} ${oldIndex} → ${newIndex}`)"
  >
    <template #default="{ item }">
      <div class="demo-item cursor-grab">
        {{ item.name }}
      </div>
    </template>
  </SortableList>
</template>
