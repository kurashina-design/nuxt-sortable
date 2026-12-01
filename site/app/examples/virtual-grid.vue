<script setup lang="ts">
const photos = ref(Array.from({ length: 2000 }, (_, i) => ({ id: i + 1, hue: (i * 37) % 360 })))

// `columns` is reactive: 2 columns on narrow screens, 4 on wider ones.
const wide = ref(true)
onMounted(() => {
  const query = window.matchMedia('(min-width: 640px)')
  wide.value = query.matches
  query.addEventListener('change', event => (wide.value = event.matches))
})
const columns = computed(() => (wide.value ? 4 : 2))

const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ columns, photos })
</script>

<template>
  <!-- Square tiles: their height follows the column width, and each row is measured. -->
  <SortableVirtualList
    v-model="photos"
    :get-key="photo => photo.id"
    :columns="columns"
    :gap="8"
    :estimate-size="120"
    keyboard
    class="h-96 rounded-lg border border-default p-2 text-primary"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: photo ${item.id} ${oldIndex} → ${newIndex}`)"
  >
    <template #default="{ item, isActive }">
      <div
        class="flex aspect-square cursor-grab items-end rounded-md p-2 text-xs font-medium text-white"
        :class="isActive && 'opacity-50'"
        :style="{ background: `hsl(${item.hue} 65% 50%)` }"
      >
        {{ item.id }}
      </div>
    </template>
  </SortableVirtualList>
</template>
