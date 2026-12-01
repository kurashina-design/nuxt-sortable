<script setup lang="ts">
const files = ref(Array.from({ length: 500 }, (_, i) => ({ id: i + 1, name: `photo-${String(i + 1).padStart(3, '0')}.jpg` })))
// Site helper: shows these variables live next to the demo.
useDemoState({ files })
</script>

<template>
  <SortableVirtualList
    v-model="files"
    :get-key="file => file.id"
    :estimate-size="40"
    class="h-80 rounded-lg border border-default"
  >
    <template #default="{ item, isActive }">
      <div
        class="flex h-10 cursor-grab items-center gap-2 px-3 text-sm"
        :class="isActive ? 'text-dimmed' : 'text-default'"
      >
        <UIcon
          name="i-lucide-image"
          class="size-4 text-dimmed"
        />
        {{ item.name }}
      </div>
    </template>

    <!-- Drawn on the edge of the row under the pointer: "before" or "after". -->
    <template #indicator="{ edge }">
      <div
        class="pointer-events-none absolute inset-x-2 flex items-center"
        :class="edge === 'before' ? '-top-1.5' : '-bottom-1.5'"
      >
        <span class="size-3 rounded-full border-2 border-primary bg-default" />
        <span class="h-0.5 flex-1 bg-primary" />
      </div>
    </template>
  </SortableVirtualList>
</template>
