<script setup lang="ts">
interface Chapter { id: number, title: string }

const chapters = ref<Chapter[]>([
  { id: 1, title: 'Introduction' },
  { id: 2, title: 'Installation' },
  { id: 3, title: 'Configuration' },
  { id: 4, title: 'Deployment' },
  { id: 5, title: 'FAQ' },
])

const failNext = ref(false)
const status = ref<'idle' | 'saving' | 'saved' | 'failed'>('idle')
let before: Chapter[] = []

function remember() {
  before = [...chapters.value]
}

// Stand-in for your API, e.g. $fetch('/api/chapters/order', { method: 'PUT', body: { ids } }).
async function saveOrder(ids: number[]) {
  const shouldFail = failNext.value
  failNext.value = false
  await new Promise(resolve => setTimeout(resolve, 600))
  if (shouldFail)
    throw new Error(`Could not save ${ids.join(', ')}`)
}

async function onReorder() {
  status.value = 'saving'
  try {
    await saveOrder(chapters.value.map(chapter => chapter.id))
    status.value = 'saved'
  }
  catch {
    // Roll back to the order from before the drag.
    chapters.value = before
    status.value = 'failed'
  }
}
// Site helper: shows these variables live next to the demo.
useDemoState({ status, failNext, chapters })
</script>

<template>
  <div class="mb-4 flex flex-wrap items-center gap-4">
    <USwitch
      v-model="failNext"
      :disabled="status === 'saving'"
      label="Make the next save fail"
    />
    <UBadge
      v-if="status !== 'idle'"
      :label="status"
      :color="status === 'failed' ? 'error' : status === 'saved' ? 'success' : 'neutral'"
      variant="subtle"
    />
  </div>

  <SortableList
    v-model="chapters"
    :get-key="chapter => chapter.id"
    :disabled="status === 'saving'"
    class="space-y-2"
    keyboard
    @start="remember"
    @reorder="onReorder"
  >
    <template #default="{ item, index }">
      <div class="demo-item cursor-grab">
        <span class="w-5 text-dimmed tabular-nums">{{ index + 1 }}.</span>
        {{ item.title }}
      </div>
    </template>
  </SortableList>
</template>
