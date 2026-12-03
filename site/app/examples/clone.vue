<script setup lang="ts">
interface Block { id: string, type: string, icon: string }

const palette = ref<Block[]>([
  { id: 'heading', type: 'Heading', icon: 'i-lucide-heading' },
  { id: 'text', type: 'Text', icon: 'i-lucide-text' },
  { id: 'image', type: 'Image', icon: 'i-lucide-image' },
])
const page = ref<Block[]>([
  { id: 'block-1', type: 'Heading', icon: 'i-lucide-heading' },
])

let next = 2
// The copy needs its own key: the palette keeps the original.
const copy = (block: Block): Block => ({ ...block, id: `block-${next++}` })

const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ page })
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-[10rem_1fr]">
    <section class="rounded-lg bg-elevated/60 p-2">
      <h3 class="mb-2 px-1 text-sm font-medium">
        Blocks
      </h3>
      <!-- `clone` copies what is dragged out. `can-drop` returning false makes the palette accept nothing,
           and `reorder` false keeps its order. -->
      <SortableList
        v-model="palette"
        :get-key="block => block.id"
        group="page"
        :clone="copy"
        :can-drop="() => false"
        :reorder="false"
        class="space-y-2"
      >
        <template #default="{ item }">
          <div class="demo-item cursor-grab">
            <UIcon
              :name="item.icon"
              class="size-4 text-muted"
            />
            {{ item.type }}
          </div>
        </template>
      </SortableList>
    </section>
    <section class="rounded-lg bg-elevated/60 p-2">
      <h3 class="mb-2 px-1 text-sm font-medium">
        Page
      </h3>
      <SortableList
        v-model="page"
        :get-key="block => block.id"
        group="page"
        class="min-h-24 space-y-2"
        @receive="({ item, newIndex }) => log(`receive: ${item.id} (${item.type}) at ${newIndex}`)"
      >
        <template #default="{ item }">
          <div class="demo-item cursor-grab">
            <UIcon
              :name="item.icon"
              class="size-4 text-muted"
            />
            <span class="flex-1">{{ item.type }}</span>
            <span class="text-xs text-muted">{{ item.id }}</span>
          </div>
        </template>
      </SortableList>
    </section>
  </div>
</template>
