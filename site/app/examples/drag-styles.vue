<script setup lang="ts">
const cards = ref([
  { id: 1, title: 'Design review' },
  { id: 2, title: 'Sprint planning' },
  { id: 3, title: 'Customer call' },
  { id: 4, title: 'Retrospective' },
])
const list = useTemplateRef('list')
// Site helper: shows these variables live next to the demo.
useDemoState({
  'list.isDragging': () => list.value?.isDragging ?? false,
  'list.activeIndex': () => list.value?.activeIndex ?? null,
  'list.overIndex': () => list.value?.overIndex ?? null,
  cards,
})
</script>

<template>
  <!-- The list exposes reactive state, so styles never depend on engine-specific CSS classes. -->
  <div
    class="rounded-lg p-2 transition-colors"
    :class="list?.isDragging && 'bg-primary/5 outline-2 outline-dashed outline-primary/40'"
  >
    <SortableList
      ref="list"
      v-model="cards"
      :get-key="card => card.id"
      class="space-y-2"
    >
      <template #default="{ item, isActive, isDragging }">
        <div
          class="demo-item cursor-grab transition"
          :class="[
            isActive && 'rotate-1 border-primary shadow-lg',
            isDragging && !isActive && 'opacity-60',
          ]"
        >
          {{ item.title }}
        </div>
      </template>
    </SortableList>
  </div>
</template>
