<script setup lang="ts">
const letters = ref(['a', 'b', 'c', 'd'])
const rows = ref(Array.from({ length: 100 }, (_, i) => ({ id: i, label: `row-${i}` })))
</script>

<template>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px">
    <section>
      <SortableList
        v-model="letters"
        :get-key="letter => letter"
        data-testid="preview-list"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item }}
          </div>
        </template>
        <template #preview="{ item, index }">
          <div style="height: 20px">
            Moving {{ item }} from {{ index }}
          </div>
        </template>
      </SortableList>
      <pre data-testid="preview-list-state">{{ letters.join(',') }}</pre>
    </section>

    <section>
      <SortableVirtualList
        v-model="rows"
        :get-key="row => row.id"
        :estimate-size="40"
        style="height: 200px"
        data-testid="preview-virtual"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.label }}
          </div>
        </template>
        <template #preview="{ item }">
          <div style="height: 20px">
            Moving {{ item.label }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="preview-virtual-state">{{ rows.slice(0, 4).map(r => r.id).join(',') }}</pre>
    </section>
  </div>
</template>
