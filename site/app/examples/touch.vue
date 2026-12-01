<script setup lang="ts">
const songs = ref([
  { id: 1, title: 'Morning Light' },
  { id: 2, title: 'City Rain' },
  { id: 3, title: 'Long Road Home' },
  { id: 4, title: 'Paper Boats' },
  { id: 5, title: 'Northern Sky' },
  { id: 6, title: 'Last Train' },
])

const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ songs })
</script>

<template>
  <!--
    On touch screens, a drag starts after holding for 300 ms, so a quick swipe still scrolls the page.
    A mouse starts dragging at once (touchOnly).
  -->
  <SortableList
    v-model="songs"
    :get-key="song => song.id"
    :activation="{ delay: 300, tolerance: 5, touchOnly: true }"
    class="space-y-2"
    @start="({ item }) => log(`start: ${item.title}`)"
  >
    <template #default="{ item, isActive }">
      <div
        class="demo-item cursor-grab transition-transform"
        :class="isActive && 'scale-[1.02] shadow-md'"
      >
        <UIcon
          name="i-lucide-music"
          class="size-4 text-dimmed"
        />
        {{ item.title }}
      </div>
    </template>
  </SortableList>
</template>
