<script setup lang="ts">
const words = ['Lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit', 'sed', 'do', 'eiusmod', 'tempor']

// Messages with different lengths. Each row is measured after it renders.
const messages = ref(Array.from({ length: 2_000 }, (_, i) => ({
  id: i + 1,
  author: ['Aoi', 'Ken', 'Mika', 'Sora'][i % 4]!,
  text: Array.from({ length: 4 + ((i * 7) % 40) }, (_, j) => words[(i + j) % words.length]).join(' '),
})))
// Site helper: shows these variables live next to the demo.
useDemoState({ messages })
</script>

<template>
  <SortableVirtualList
    v-model="messages"
    :get-key="message => message.id"
    :estimate-size="72"
    class="h-96 rounded-lg border border-default text-primary"
  >
    <template #default="{ item }">
      <div class="cursor-grab border-b border-default px-3 py-2 text-sm text-default">
        <p class="font-medium">
          #{{ item.id }} {{ item.author }}
        </p>
        <p class="text-muted">
          {{ item.text }}
        </p>
      </div>
    </template>
  </SortableVirtualList>
</template>
