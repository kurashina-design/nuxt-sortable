<script setup lang="ts">
// Edge cases of <SortableVirtualList>, each in a small list that fits the viewport.
const short = ref(['a', 'b', 'c'])

// Rows of different heights (dynamic measurement).
const sized = ref(Array.from({ length: 30 }, (_, i) => ({ id: i, height: 30 + (i % 3) * 20 })))

const horizontal = ref(Array.from({ length: 50 }, (_, i) => i))

const focusable = ref(Array.from({ length: 500 }, (_, i) => ({ id: i, label: `row-${i}` })))
const focusList = useTemplateRef('focusList')
</script>

<template>
  <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 8px">
    <section>
      <SortableVirtualList
        v-model="short"
        :get-key="item => item"
        :estimate-size="40"
        style="height: 200px; border: 1px solid"
        data-testid="short"
      >
        <template #default="{ item }">
          <div style="height: 40px">
            {{ item }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="short-state">{{ short.join(',') }}</pre>
    </section>

    <section>
      <SortableVirtualList
        v-model="sized"
        :get-key="row => row.id"
        :estimate-size="40"
        style="height: 240px"
        data-testid="sized"
      >
        <template #default="{ item }">
          <div :style="{ height: `${item.height}px` }">
            {{ item.id }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="sized-state">{{ sized.slice(0, 5).map(r => r.id).join(',') }}</pre>
    </section>

    <section>
      <SortableVirtualList
        v-model="horizontal"
        :get-key="n => n"
        axis="horizontal"
        :estimate-size="60"
        style="width: 400px; height: 50px"
        data-testid="horizontal"
      >
        <template #default="{ item }">
          <div style="width: 60px; height: 40px">
            {{ item }}
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="horizontal-state">{{ horizontal.slice(0, 5).join(',') }}</pre>
    </section>

    <section>
      <SortableVirtualList
        ref="focusList"
        v-model="focusable"
        :get-key="row => row.id"
        :estimate-size="40"
        style="height: 200px"
        data-testid="focus"
      >
        <template #default="{ item, index }">
          <div style="height: 40px">
            {{ item.label }}
            <button
              type="button"
              class="to-end"
              @click="focusList?.move(index, focusable.length - 1)"
            >
              to end
            </button>
          </div>
        </template>
      </SortableVirtualList>
      <pre data-testid="focus-state">{{ focusable.at(-1)?.label }}</pre>
    </section>
  </div>
</template>
