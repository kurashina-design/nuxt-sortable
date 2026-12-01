<script setup lang="ts">
const colors = ref(['Red', 'Orange', 'Yellow', 'Green', 'Blue'])
const { log } = useDemoLog(8)
// Site helper: shows these variables live next to the demo.
useDemoState({ colors })
</script>

<template>
  <SortableList
    v-model="colors"
    :get-key="color => color"
    class="space-y-2"
    @start="({ item, index }) => log(`start    ${item} at ${index}`)"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder  ${item} ${oldIndex} → ${newIndex}`)"
    @end="({ item, oldIndex, newIndex, canceled }) => log(`end      ${item} ${oldIndex} → ${newIndex}${canceled ? ' (canceled)' : ''}`)"
  >
    <template #default="{ item }">
      <div class="demo-item cursor-grab">
        {{ item }}
      </div>
    </template>
  </SortableList>
</template>
