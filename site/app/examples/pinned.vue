<script setup lang="ts">
interface Note { id: number, title: string, pinned: boolean }

const notes = ref<Note[]>([
  { id: 1, title: 'Welcome', pinned: true },
  { id: 2, title: 'House rules', pinned: true },
  { id: 3, title: 'Shopping list', pinned: false },
  { id: 4, title: 'Trip ideas', pinned: false },
  { id: 5, title: 'Recipes', pinned: false },
])

// Pinned notes stay on top and are not sortable. Only the rest is bound to the list.
const pinned = computed(() => notes.value.filter(note => note.pinned))
const others = computed({
  get: () => notes.value.filter(note => !note.pinned),
  set: sorted => (notes.value = [...pinned.value, ...sorted]),
})
// Site helper: shows these variables live next to the demo.
useDemoState({ notes, others })
</script>

<template>
  <div class="space-y-2">
    <div
      v-for="note in pinned"
      :key="note.id"
      class="demo-item"
      data-locked
    >
      <UIcon
        name="i-lucide-pin"
        class="size-4 text-primary"
      />
      {{ note.title }}
    </div>
  </div>

  <SortableList
    v-model="others"
    :get-key="note => note.id"
    class="mt-2 space-y-2"
  >
    <template #default="{ item }">
      <div class="demo-item cursor-grab">
        <UIcon
          name="i-lucide-grip-vertical"
          class="size-4 text-dimmed"
        />
        {{ item.title }}
      </div>
    </template>
  </SortableList>
</template>
