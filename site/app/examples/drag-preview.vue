<script setup lang="ts">
const files = ref([
  { id: 1, name: 'proposal.pdf', size: '2.4 MB', icon: 'i-lucide-file-text' },
  { id: 2, name: 'budget.xlsx', size: '310 KB', icon: 'i-lucide-file-spreadsheet' },
  { id: 3, name: 'photo.jpg', size: '4.1 MB', icon: 'i-lucide-file-image' },
  { id: 4, name: 'notes.md', size: '12 KB', icon: 'i-lucide-file' },
])
const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ files })
</script>

<template>
  <SortableList
    v-model="files"
    :get-key="file => file.id"
    class="space-y-2"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.name} ${oldIndex} → ${newIndex}`)"
  >
    <template #default="{ item, isActive }">
      <div
        class="demo-item cursor-grab"
        :class="isActive && 'opacity-40'"
      >
        <UIcon
          :name="item.icon"
          class="size-5 text-muted"
        />
        <span class="flex-1">{{ item.name }}</span>
        <span class="text-xs text-muted">{{ item.size }}</span>
      </div>
    </template>

    <!-- Follows the pointer instead of a copy of the whole row. -->
    <template #preview="{ item, index }">
      <div class="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 text-sm font-medium text-inverted shadow">
        <UIcon
          :name="item.icon"
          class="size-4"
        />
        {{ item.name }}
        <span class="opacity-75">· from position {{ index + 1 }}</span>
      </div>
    </template>
  </SortableList>
</template>
