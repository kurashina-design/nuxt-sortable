<script setup lang="ts">
interface Card { id: string }

const palette = ref<Card[]>([{ id: 'p1' }, { id: 'p2' }])
const todo = ref<Card[]>([{ id: 'a' }, { id: 'b' }, { id: 'c' }])
const done = ref<Card[]>([{ id: 'x' }, { id: 'y' }, { id: 'z' }])
const empty = ref<Card[]>([])
const log = ref<string[]>([])
let copies = 0

const copy = (card: Card) => ({ id: `${card.id}-copy${++copies}` })
const record = (name: string) => (e: { item: Card, from: { id: string }, to: { id: string }, oldIndex: number, newIndex: number }) =>
  log.value.push(`${name}:${e.item.id}:${e.from.id}>${e.to.id}:${e.oldIndex}>${e.newIndex}`)
const ids = (cards: Card[]) => cards.map(c => c.id).join(',')
</script>

<template>
  <div style="display: flex; gap: 40px; align-items: flex-start">
    <SortableList
      v-model="palette"
      :get-key="card => card.id"
      group="cards"
      list-id="palette"
      :clone="copy"
      :can-drop="() => false"
      :reorder="false"
      data-testid="palette"
      style="width: 120px"
      @send="record('send')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableList>

    <SortableList
      v-model="todo"
      :get-key="card => card.id"
      group="cards"
      list-id="todo"
      data-testid="todo"
      style="width: 120px"
      @receive="record('receive')($event)"
      @send="record('send')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableList>

    <SortableList
      v-model="done"
      :get-key="card => card.id"
      group="cards"
      list-id="done"
      :can-drop="({ item }) => item.id !== 'c'"
      data-testid="done"
      style="width: 120px"
      @receive="record('receive')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableList>

    <SortableList
      v-model="empty"
      :get-key="card => card.id"
      group="cards"
      list-id="empty"
      data-testid="empty"
      style="width: 120px; min-height: 80px"
      @receive="record('receive')($event)"
    >
      <template #default="{ item }">
        <div style="height: 40px">
          {{ item.id }}
        </div>
      </template>
    </SortableList>
  </div>
  <pre data-testid="state">{{ ids(palette) }}|{{ ids(todo) }}|{{ ids(done) }}|{{ ids(empty) }}</pre>
  <pre data-testid="log">{{ log.join('\n') }}</pre>
</template>
