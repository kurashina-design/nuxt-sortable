<script setup lang="ts">
const posts = ref(Array.from({ length: 300 }, (_, i) => ({ id: i + 1, title: `Post ${i + 1}` })))
const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ posts })
</script>

<template>
  <p class="mb-3 text-sm text-muted">
    This list has no scroll box of its own: scroll the page. Drag a post to the bottom of the window and the page scrolls.
  </p>

  <!-- scroll-target="window": the list takes its full height and scrolls with the page. -->
  <SortableVirtualList
    v-model="posts"
    :get-key="post => post.id"
    :estimate-size="44"
    scroll-target="window"
    keyboard
    class="rounded-lg border border-default text-primary"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.title} ${oldIndex} → ${newIndex}`)"
  >
    <template #default="{ item, isActive }">
      <div
        class="flex h-11 cursor-grab items-center gap-3 border-b border-default px-3 text-sm text-default"
        :class="isActive && 'opacity-50'"
      >
        <UIcon
          name="i-lucide-grip-vertical"
          class="size-4 text-dimmed"
        />
        {{ item.title }}
      </div>
    </template>
  </SortableVirtualList>
</template>
