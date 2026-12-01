<script setup lang="ts">
const photos = ref([
  { id: 1, label: 'Sunrise', color: 'bg-amber-400' },
  { id: 2, label: 'Forest', color: 'bg-emerald-500' },
  { id: 3, label: 'Ocean', color: 'bg-sky-500' },
  { id: 4, label: 'Desert', color: 'bg-orange-400' },
  { id: 5, label: 'Night', color: 'bg-indigo-600' },
  { id: 6, label: 'Snow', color: 'bg-slate-300' },
  { id: 7, label: 'Blossom', color: 'bg-pink-400' },
  { id: 8, label: 'Meadow', color: 'bg-lime-500' },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ photos })
</script>

<template>
  <!-- No axis: items wrap into rows, and the engine follows the layout. -->
  <SortableList
    v-model="photos"
    :get-key="photo => photo.id"
    class="grid grid-cols-2 gap-3 sm:grid-cols-4"
  >
    <template #default="{ item, isActive }">
      <div
        class="flex aspect-square cursor-grab items-end rounded-lg p-2 text-sm font-medium text-white shadow-sm"
        :class="[item.color, isActive && 'ring-4 ring-primary']"
      >
        {{ item.label }}
      </div>
    </template>
  </SortableList>
</template>
