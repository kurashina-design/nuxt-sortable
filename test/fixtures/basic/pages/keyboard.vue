<script setup lang="ts">
const letters = ref(['a', 'b', 'c', 'd'])
const rows = ref(Array.from({ length: 500 }, (_, i) => ({ id: i, label: `row-${i}` })))
</script>

<template>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px">
    <section>
      <SortableList
        v-model="letters"
        :get-key="letter => letter"
        keyboard
        data-testid="kb-list"
      >
        <template #default="{ item }">
          <div style="height: 30px">
            {{ item }}
          </div>
        </template>
      </SortableList>
      <pre data-testid="kb-list-state">{{ letters.join(',') }}</pre>
    </section>

    <section>
      <SortableVirtualList
        v-model="rows"
        :get-key="row => row.id"
        :estimate-size="40"
        keyboard
        style="height: 200px"
        data-testid="kb-virtual"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.label }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="kb-virtual-state">{{ rows.at(-1)?.label }}</pre>
    </section>
  </div>
</template>
