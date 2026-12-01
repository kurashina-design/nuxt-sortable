<script setup lang="ts">
const rows = ref(Array.from({ length: 10_000 }, (_, i) => ({ id: i + 1, label: `Row ${i + 1}` })))
const list = useTemplateRef('list')
const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ rows })
</script>

<template>
  <div class="mb-3 flex flex-wrap gap-2">
    <UButton
      label="Go to row 5,000"
      size="sm"
      color="neutral"
      variant="outline"
      @click="list?.scrollToIndex(4999)"
    />
    <UButton
      label="Move the last row to the top"
      size="sm"
      color="neutral"
      variant="outline"
      @click="list?.move(rows.length - 1, 0)"
    />
  </div>

  <!-- The component is the scroll container: give it a fixed height. move() scrolls to the moved row. -->
  <SortableVirtualList
    ref="list"
    v-model="rows"
    :get-key="row => row.id"
    :estimate-size="44"
    handle=".demo-handle"
    class="h-96 rounded-lg border border-default text-primary"
    @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.label} ${oldIndex} → ${newIndex}`)"
  >
    <template #default="{ item, isActive }">
      <div
        class="flex h-11 items-center gap-3 border-b border-default px-3 text-sm text-default"
        :class="isActive && 'opacity-50'"
      >
        <UIcon
          name="i-lucide-grip-vertical"
          class="demo-handle size-4"
        />
        {{ item.label }}
      </div>
    </template>
  </SortableVirtualList>
</template>
