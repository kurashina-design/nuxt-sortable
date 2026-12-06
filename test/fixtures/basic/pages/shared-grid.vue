<script setup lang="ts">
import { SortableList, SortableVirtualList } from '#components'

const query = useRoute().query
const list = query.kind === 'virtual' ? SortableVirtualList : SortableList
const axis = query.axis === 'horizontal' ? 'horizontal' : undefined
const columns = ref(query.grid ? 4 : 1)
const items = ref(Array.from({ length: 8 }, (_, id) => id))
</script>

<template>
  <button
    data-testid="columns"
    @click="columns = 2"
  >
    Two columns
  </button>
  <component
    :is="list"
    v-model="items"
    :get-key="(item: number) => item"
    :axis="axis"
    :columns="columns"
    :gap="8"
    :estimate-size="60"
    keyboard
    style="width: 440px; height: 300px"
    data-testid="list"
  >
    <template #default="{ item }">
      <div :style="axis === 'horizontal' ? { width: '60px', height: '100%' } : { height: '60px' }">
        {{ item }}
      </div>
    </template>
  </component>
  <pre data-testid="grid-data">{{ items.join(',') }}</pre>
</template>
