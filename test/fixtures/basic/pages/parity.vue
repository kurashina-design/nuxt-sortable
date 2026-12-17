<script setup lang="ts">
// The same lists with both components, to check that every engine behaves the same.
interface Item { id: string }

const route = useRoute()
const virtual = route.query.engine === 'virtual'
const regularOptions = route.query.engine === 'fallback' ? { forceFallback: true } : undefined

const a = ref<Item[]>([{ id: 'a0' }, { id: 'a1' }, { id: 'a2' }, { id: 'a3' }])
const b = ref<Item[]>([{ id: 'b0' }, { id: 'b1' }])
const p = ref<Item[]>([{ id: 'p0' }, { id: 'p1' }])
const log = ref<string[]>([])
let copies = 0

const copy = (item: Item) => ({ id: `${item.id}-copy${++copies}` })
const refuseA3 = ({ item }: { item: Item }) => item.id !== 'a3'
const ids = (items: Item[]) => items.map(i => i.id).join(',')

type Payload = Record<string, unknown> & { item: Item, from?: { id: string }, to?: { id: string } }
function record(list: string, name: string) {
  return (e: Payload) => {
    const parts = Object.entries(e).map(([key, value]) => {
      if (key === 'item')
        return `item=${(value as Item).id}`
      if (key === 'from' || key === 'to')
        return `${key}=${(value as { id: string }).id}`
      return `${key}=${String(value)}`
    })
    log.value.push(`${list}.${name}(${parts.join(' ')})`)
  }
}
const on = (list: string) => ({
  onStart: record(list, 'start'),
  onReorder: record(list, 'reorder'),
  onEnd: record(list, 'end'),
  onSend: record(list, 'send'),
  onReceive: record(list, 'receive'),
})

// The prospective drop index of list "a" while dragging, as exposed to users.
const listA = ref<{ overIndex: number | null, activeIndex: number | null, isDragging: boolean } | null>(null)
const listB = ref<typeof listA.value>(null)
const listP = ref<typeof listA.value>(null)
const over = computed(() => [listA.value, listB.value, listP.value].map(list => list?.overIndex ?? null))

const shared = { getKey: (item: Item) => item.id, group: 'g' }
</script>

<template>
  <div style="display: flex; gap: 60px; align-items: flex-start; padding: 40px">
    <template v-if="virtual">
      <SortableVirtualList
        ref="listA"
        v-model="a"
        v-bind="{ ...shared, ...on('a') }"
        list-id="a"
        :estimate-size="40"
        style="width: 120px; height: 200px"
        data-testid="a"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableVirtualList>
      <SortableVirtualList
        ref="listB"
        v-model="b"
        v-bind="{ ...shared, ...on('b') }"
        list-id="b"
        :can-drop="refuseA3"
        :estimate-size="40"
        style="width: 120px; height: 200px"
        data-testid="b"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableVirtualList>
      <SortableVirtualList
        ref="listP"
        v-model="p"
        v-bind="{ ...shared, ...on('p') }"
        list-id="p"
        :clone="copy"
        :can-drop="() => false"
        :reorder="false"
        :estimate-size="40"
        style="width: 120px; height: 200px"
        data-testid="p"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableVirtualList>
    </template>
    <template v-else>
      <SortableList
        ref="listA"
        v-model="a"
        :engine-options="regularOptions"
        v-bind="{ ...shared, ...on('a') }"
        list-id="a"
        style="width: 120px; min-height: 200px"
        data-testid="a"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableList>
      <SortableList
        ref="listB"
        v-model="b"
        :engine-options="regularOptions"
        v-bind="{ ...shared, ...on('b') }"
        list-id="b"
        :can-drop="refuseA3"
        style="width: 120px; min-height: 200px"
        data-testid="b"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableList>
      <SortableList
        ref="listP"
        v-model="p"
        :engine-options="regularOptions"
        v-bind="{ ...shared, ...on('p') }"
        list-id="p"
        :clone="copy"
        :can-drop="() => false"
        :reorder="false"
        style="width: 120px; min-height: 200px"
        data-testid="p"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item.id }}
          </div>
        </template>
      </SortableList>
    </template>
  </div>
  <pre data-testid="state">{{ ids(a) }}|{{ ids(b) }}|{{ ids(p) }}</pre>
  <pre data-testid="log">{{ log.join('\n') }}</pre>
  <pre data-testid="over">{{ JSON.stringify(over) }}</pre>
  <button
    data-testid="refresh"
    @click="a = [...a].reverse()"
  >
    Simulate a server update
  </button>
</template>
