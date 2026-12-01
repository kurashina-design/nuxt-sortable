<script setup lang="ts">
const steps = ref([
  { id: 1, title: 'Preheat the oven' },
  { id: 2, title: 'Mix the flour and sugar' },
  { id: 3, title: 'Add the eggs' },
  { id: 4, title: 'Bake for 30 minutes' },
])
const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ steps })
</script>

<template>
  <p class="mb-3 text-sm text-muted">
    Press <kbd>Tab</kbd> to focus an item, <kbd>Space</kbd> to pick it up, <kbd>↑</kbd> / <kbd>↓</kbd> to move it,
    and <kbd>Space</kbd> to drop it. <kbd>Escape</kbd> puts it back. Dragging still works.
  </p>

  <!-- `keyboard` makes each item focusable and announces every step to screen readers. -->
  <SortableList
    v-model="steps"
    :get-key="step => step.id"
    keyboard
    tag="ol"
    item-tag="li"
    class="space-y-2 [&>li]:rounded-lg [&>li]:outline-primary [&>li:focus-visible]:outline-2"
    @start="({ item }) => log(`start: ${item.title}`)"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.title} ${oldIndex} → ${newIndex}`)"
    @end="({ canceled }) => log(`end${canceled ? ' (canceled)' : ''}`)"
  >
    <template #default="{ item, index, isActive }">
      <div
        class="demo-item"
        :class="isActive && 'ring-2 ring-primary'"
      >
        <span class="text-muted tabular-nums">{{ index + 1 }}.</span>
        {{ item.title }}
      </div>
    </template>
  </SortableList>
</template>
