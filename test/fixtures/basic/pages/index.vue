<script setup lang="ts">
const items = ref(['alpha', 'beta', 'gamma'])
const letters = ref(['a', 'b', 'c', 'd', 'e'])
const rows = ref(Array.from({ length: 1000 }, (_, i) => ({ id: i, label: `row-${i}` })))
</script>

<template>
  <div>
    <SortableListFromComposable v-model="items" />
    <pre data-testid="composable-state">{{ items.join(',') }}</pre>

    <SortableList
      v-model="items"
      :get-key="item => item"
      tag="ol"
      item-tag="li"
      data-testid="component"
    >
      <template #default="{ item, index }">
        {{ index }}:{{ item }}
      </template>
    </SortableList>

    <SortableList
      v-model="letters"
      :get-key="letter => letter"
      data-testid="letters"
    >
      <template #default="{ item }">
        <div
          class="letter"
          style="height: 40px"
        >
          {{ item }}
        </div>
      </template>
    </SortableList>
    <pre data-testid="letters-state">{{ letters.join(',') }}</pre>

    <SortableVirtualList
      v-model="rows"
      :get-key="row => row.id"
      :estimate-size="40"
      style="height: 200px"
      data-testid="virtual"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.label }}
        </div>
      </template>
    </SortableVirtualList>
    <pre data-testid="virtual-state">{{ rows.slice(0, 10).map(r => r.id).join(',') }}</pre>
    <pre data-testid="virtual-zero">{{ rows.findIndex(r => r.id === 0) }}</pre>
  </div>
</template>
