<script setup lang="ts">
interface Row {
  id: number
  label: string
}

const small = ref<Row[]>(Array.from({ length: 6 }, (_, i) => ({ id: i + 1, label: `Item ${i + 1}` })))
const big = ref<Row[]>(Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, label: `Row ${i + 1}` })))
const lastEvent = ref('')

function onReorder(e: { item: Row, oldIndex: number, newIndex: number }) {
  lastEvent.value = `reorder: ${e.item.label} ${e.oldIndex} → ${e.newIndex}`
}
</script>

<template>
  <section class="demos">
    <div>
      <h2>&lt;SortableList&gt; (SortableJS)</h2>
      <SortableList
        v-model="small"
        :get-key="row => row.id"
        handle=".handle"
        data-testid="sortable-list"
        @reorder="onReorder"
      >
        <template #default="{ item, isActive }">
          <div
            class="row"
            :class="{ active: isActive }"
          >
            <span class="handle">⠿</span> {{ item.label }}
          </div>
        </template>
      </SortableList>
      <pre data-testid="small-state">{{ small.map(r => r.id).join(',') }}</pre>
    </div>

    <div>
      <h2>&lt;SortableVirtualList&gt; (10,000 rows)</h2>
      <SortableVirtualList
        v-model="big"
        :get-key="row => row.id"
        :estimate-size="40"
        handle=".handle"
        class="virtual"
        data-testid="virtual-list"
        @reorder="onReorder"
      >
        <template #default="{ item, isActive }">
          <div
            class="row"
            :class="{ active: isActive }"
          >
            <span class="handle">⠿</span> {{ item.label }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="big-state">{{ big.slice(0, 8).map(r => r.id).join(',') }} …</pre>
    </div>
    <p>{{ lastEvent }}</p>
  </section>
</template>

<style scoped>
.demos { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 24px; max-width: 900px; }
.virtual { height: 320px; border: 1px solid #ccc; border-radius: 6px; background: #fff; color: #2563eb; }
.row { display: flex; gap: 8px; align-items: center; height: 40px; padding: 0 8px; box-sizing: border-box; border-bottom: 1px solid #eee; background: #fff; color: #222; }
.row.active { opacity: 0.4; }
.handle { cursor: grab; user-select: none; }
</style>
