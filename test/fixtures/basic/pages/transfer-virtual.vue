<script setup lang="ts">
interface Row { id: string }

const palette = ref<Row[]>([{ id: 'p1' }, { id: 'p2' }])
const left = ref<Row[]>(Array.from({ length: 50 }, (_, i) => ({ id: `l${i}` })))
const right = ref<Row[]>([{ id: 'r0' }, { id: 'r1' }, { id: 'r2' }])
const empty = ref<Row[]>([])
const log = ref<string[]>([])
let copies = 0

const copy = (row: Row) => ({ id: `${row.id}-copy${++copies}` })
const record = (name: string) => (e: { item: Row, from: { id: string }, to: { id: string }, oldIndex: number, newIndex: number }) =>
  log.value.push(`${name}:${e.item.id}:${e.from.id}>${e.to.id}:${e.oldIndex}>${e.newIndex}`)
const ids = (rows: Row[]) => rows.map(r => r.id).join(',')
</script>

<template>
  <div style="display: flex; gap: 40px; align-items: flex-start">
    <SortableVirtualList
      v-model="palette"
      :get-key="row => row.id"
      group="rows"
      list-id="palette"
      :clone="copy"
      :can-drop="() => false"
      :reorder="false"
      :estimate-size="40"
      style="width: 120px; height: 200px"
      data-testid="palette"
      @send="record('send')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableVirtualList>

    <SortableVirtualList
      v-model="left"
      :get-key="row => row.id"
      group="rows"
      list-id="left"
      :estimate-size="40"
      style="width: 120px; height: 200px"
      data-testid="left"
      @send="record('send')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableVirtualList>

    <SortableVirtualList
      v-model="right"
      :get-key="row => row.id"
      group="rows"
      list-id="right"
      :can-drop="({ item }) => item.id !== 'l1'"
      :estimate-size="40"
      style="width: 120px; height: 200px"
      data-testid="right"
      @receive="record('receive')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableVirtualList>

    <SortableVirtualList
      v-model="empty"
      :get-key="row => row.id"
      group="rows"
      list-id="empty"
      :estimate-size="40"
      style="width: 120px; height: 200px"
      data-testid="empty"
      @receive="record('receive')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableVirtualList>
  </div>
  <pre data-testid="state">{{ ids(palette) }}|{{ ids(left.slice(0, 4)) }}|{{ left.length }}|{{ ids(right) }}|{{ ids(empty) }}</pre>
  <pre data-testid="log">{{ log.join('\n') }}</pre>
</template>
