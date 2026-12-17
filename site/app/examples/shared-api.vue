<script setup lang="ts">
import { SortableList, SortableVirtualList } from '#components'

const { locale } = useI18n()
const ja = computed(() => locale.value === 'ja')
const virtual = ref(false)
const list = useTemplateRef<{ cancel: () => void }>('list')
const tracks = ref(['Morning Light', 'City Rain', 'Long Road Home', 'Paper Boats', 'Northern Sky', 'Last Train'])
const committed = ref([...tracks.value])
const { log } = useDemoLog()

function switchList(enabled: boolean) {
  list.value?.cancel()
  virtual.value = enabled
}

function commit({ item, oldIndex, newIndex }: { item: string, oldIndex: number, newIndex: number }) {
  committed.value = [...tracks.value]
  log(`reorder · ${item} · ${oldIndex} → ${newIndex}`)
}

function finish({ canceled }: { canceled: boolean }) {
  log(`end · canceled=${canceled}`)
}

useDemoState({ tracks, committed })
</script>

<template>
  <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
    <USwitch
      :model-value="virtual"
      :label="ja ? '仮想スクロール' : 'Virtual scrolling'"
      @update:model-value="switchList"
    />
    <code class="text-xs text-muted">{{ virtual ? 'SortableVirtualList' : 'SortableList' }}</code>
  </div>
  <p class="mb-3 text-sm text-muted">
    {{ ja ? 'ハンドルをドラッグするか、Space で選択して ↑ ↓ で移動。Space で確定、Esc で取り消します。' : 'Drag a handle or press Space to pick up, ↑ or ↓ to move, Space to drop and Esc to cancel.' }}
  </p>
  <component
    :is="virtual ? SortableVirtualList : SortableList"
    ref="list"
    v-model="tracks"
    :get-key="(title: string) => title"
    handle=".track-handle"
    keyboard
    class="h-56 overflow-auto rounded-lg border border-default"
    @start="log('start')"
    @reorder="commit"
    @end="finish"
  >
    <template #default="{ item, index, isActive }">
      <div
        class="flex h-12 items-center gap-2 border-b border-default px-2 text-sm"
        :class="isActive && 'bg-primary/10'"
      >
        <button
          type="button"
          class="track-handle grid size-10 shrink-0 touch-none cursor-grab place-items-center rounded focus-visible:outline-2 focus-visible:outline-primary"
          :aria-label="ja ? `${item} を移動` : `Move ${item}`"
        >
          <UIcon
            name="i-lucide-grip-vertical"
            class="size-5 pointer-events-none"
          />
        </button>
        <span class="text-muted tabular-nums">{{ index + 1 }}</span>
        <span class="truncate">{{ item }}</span>
      </div>
    </template>
  </component>
</template>
