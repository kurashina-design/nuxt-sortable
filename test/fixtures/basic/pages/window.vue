<script setup lang="ts">
const rows = ref(Array.from({ length: 1000 }, (_, i) => ({ id: i, label: `row-${i}` })))
</script>

<template>
  <div>
    <header style="height: 300px">
      Content above the list
    </header>
    <SortableVirtualList
      v-model="rows"
      :get-key="row => row.id"
      :estimate-size="40"
      scroll-target="window"
      keyboard
      data-testid="window"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.label }}
        </div>
      </template>
    </SortableVirtualList>
    <footer style="height: 1500px">
      Content below the list
    </footer>
    <pre
      data-testid="window-state"
      style="position: fixed; top: 0; right: 0; margin: 0"
    >{{ rows.slice(0, 5).map(r => r.id).join(',') }}</pre>
  </div>
</template>
