<script setup lang="ts">
const playlist = ref([
  { id: 1, title: 'Intro', length: '1:12' },
  { id: 2, title: 'Daybreak', length: '3:45' },
  { id: 3, title: 'Interlude', length: '0:58' },
  { id: 4, title: 'Finale', length: '4:20' },
])

// useSortable works on markup you render yourself. Each direct child of the container is one array item.
const listEl = useTemplateRef<HTMLElement>('listEl')
const { log } = useDemoLog()
const { activeIndex, move } = useSortable(listEl, playlist, {
  handle: '.demo-handle',
  onReorder: ({ item, newIndex }) => log(`reorder: ${item.title} is now #${newIndex + 1}`),
})
// Site helper: shows these variables live next to the demo.
useDemoState({ playlist, activeIndex })
</script>

<template>
  <ul
    ref="listEl"
    class="divide-y divide-default rounded-lg border border-default"
  >
    <li
      v-for="(track, index) in playlist"
      :key="track.id"
      class="flex items-center gap-3 px-3 py-2 text-sm"
      :class="index === activeIndex && 'bg-primary/10'"
    >
      <UIcon
        name="i-lucide-grip-vertical"
        class="demo-handle size-4"
      />
      <span class="flex-1">{{ track.title }}</span>
      <span class="text-muted tabular-nums">{{ track.length }}</span>
      <UButton
        icon="i-lucide-arrow-up-to-line"
        color="neutral"
        variant="ghost"
        size="xs"
        :aria-label="`Play ${track.title} first`"
        :disabled="index === 0"
        @click="move(index, 0)"
      />
    </li>
  </ul>
</template>
