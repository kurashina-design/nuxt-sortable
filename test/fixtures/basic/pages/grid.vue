<script setup lang="ts">
// Heights vary within a row: each row must be as tall as its tallest item.
const tiles = ref(Array.from({ length: 300 }, (_, i) => ({ id: i, height: 40 + (i % 3) * 10 })))
</script>

<template>
  <div style="width: 440px">
    <SortableVirtualList
      v-model="tiles"
      :get-key="tile => tile.id"
      :columns="4"
      :gap="8"
      :estimate-size="60"
      keyboard
      style="height: 300px"
      data-testid="grid"
    >
      <template #default="{ item }">
        <div :style="{ height: `${item.height}px`, background: '#eee' }">
          {{ item.id }}
        </div>
      </template>
    </SortableVirtualList>
    <pre data-testid="grid-state">{{ tiles.slice(0, 8).map(t => t.id).join(',') }}</pre>
  </div>
</template>
