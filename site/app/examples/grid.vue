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
const columns = ref(4)
onMounted(() => {
  const query = window.matchMedia('(min-width: 640px)')
  const update = () => {
    columns.value = query.matches ? 4 : 2
  }
  update()
  query.addEventListener('change', update)
  onBeforeUnmount(() => query.removeEventListener('change', update))
})
// Site helper: shows these variables live next to the demo.
useDemoState({ columns, photos })
</script>

<template>
  <SortableList
    v-model="photos"
    :get-key="photo => photo.id"
    :columns="columns"
    :gap="8"
    keyboard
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
