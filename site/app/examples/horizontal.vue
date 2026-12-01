<script setup lang="ts">
const tabs = ref(['Overview', 'Activity', 'Files', 'Members', 'Settings'])
// Site helper: shows these variables live next to the demo.
useDemoState({ tabs })
</script>

<template>
  <SortableList
    v-model="tabs"
    :get-key="tab => tab"
    axis="horizontal"
    class="flex gap-2 overflow-x-auto pb-1"
  >
    <template #default="{ item }">
      <div class="demo-item cursor-grab whitespace-nowrap rounded-full">
        {{ item }}
      </div>
    </template>
  </SortableList>
</template>
