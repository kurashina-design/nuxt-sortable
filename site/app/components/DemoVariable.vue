<script setup lang="ts">
// Site helper: one live variable of a demo, written like the source. Lines that changed light up.
const props = defineProps<{ name: string, value: unknown }>()
const { t } = useI18n()

/** Arrays longer than this show only the start, the changed rows and the end. */
const MAX_ROWS = 14

const lines = computed(() => (Array.isArray(props.value) ? props.value.map(item => formatValue(item)) : [formatValue(props.value)]))

const changes = ref(0)
const changed = ref(new Set<number>())
let timer: ReturnType<typeof setTimeout> | undefined

watch(lines, (now, before) => {
  const diff = new Set<number>()
  for (let i = 0; i < Math.max(now.length, before.length); i++) {
    if (now[i] !== before[i])
      diff.add(i)
  }
  if (!diff.size)
    return
  changes.value++
  changed.value = diff
  clearTimeout(timer)
  timer = setTimeout(() => (changed.value = new Set()), 1500)
})
onBeforeUnmount(() => clearTimeout(timer))

type Row = { index: number, text: string } | { gap: number }

const rows = computed<Row[]>(() => {
  const all = lines.value
  if (all.length <= MAX_ROWS)
    return all.map((text, index) => ({ index, text }))
  // Keep the first rows, the changed rows with a little context, and the last row.
  const keep = new Set<number>([0, 1, 2, 3, all.length - 1])
  const near = [...changed.value].sort((a, b) => a - b).slice(0, 6)
  for (const i of near) {
    for (let j = i - 1; j <= i + 1; j++) {
      if (j >= 0 && j < all.length)
        keep.add(j)
    }
  }
  const sorted = [...keep].sort((a, b) => a - b)
  const result: Row[] = []
  let previous = -1
  for (const index of sorted) {
    if (index - previous > 1)
      result.push({ gap: index - previous - 1 })
    result.push({ index, text: all[index]! })
    previous = index
  }
  return result
})
</script>

<template>
  <div class="text-xs">
    <div class="mb-1 flex items-center gap-2">
      <code class="font-semibold text-highlighted">{{ name }}</code>
      <span
        v-if="Array.isArray(value)"
        class="text-dimmed"
      >{{ t('demo.items', { count: value.length }) }}</span>
      <span
        v-if="changes"
        class="text-dimmed"
      >· {{ t('demo.changes', { count: changes }) }}</span>
    </div>
    <div
      v-if="Array.isArray(value)"
      class="overflow-x-auto rounded-md bg-elevated/60 py-2 font-mono leading-5 whitespace-nowrap"
    >
      <div class="px-3 text-dimmed">
        [
      </div>
      <template
        v-for="(row, i) in rows"
        :key="'gap' in row ? `gap-${i}` : `${row.index}-${changes}`"
      >
        <div
          v-if="'gap' in row"
          class="px-3 pl-6 text-dimmed"
        >
          // … {{ t('demo.more', { count: row.gap }) }}
        </div>
        <div
          v-else
          class="px-3 pl-6"
          :class="changed.has(row.index) && 'demo-changed'"
        >
          <span class="inline-block w-10 select-none text-dimmed">{{ row.index }}</span>{{ row.text }},
        </div>
      </template>
      <div class="px-3 text-dimmed">
        ]
      </div>
    </div>
    <div
      v-else
      :key="changes"
      class="overflow-x-auto rounded-md bg-elevated/60 px-3 py-2 font-mono leading-5 whitespace-nowrap"
      :class="{ 'demo-changed': changed.size > 0 }"
    >
      {{ lines[0] }}
    </div>
  </div>
</template>
