<script setup lang="ts">
interface Card { id: number, title: string }
type Column = 'todo' | 'doing' | 'done'

const board = ref<Record<Column, Card[]>>({
  todo: [{ id: 1, title: 'Write specs' }, { id: 2, title: 'Pick a name' }],
  doing: [{ id: 3, title: 'Build the API' }],
  done: [{ id: 4, title: 'Kick-off' }],
})
const columns: { key: Column, title: string }[] = [
  { key: 'todo', title: 'To do' },
  { key: 'doing', title: 'Doing' },
  { key: 'done', title: 'Done' },
]

// Dragging between lists is not supported yet. Until then, move cards between arrays yourself.
function moveCard(card: Card, from: Column, to: Column) {
  board.value[from] = board.value[from].filter(c => c.id !== card.id)
  board.value[to] = [card, ...board.value[to]]
}
// Site helper: shows these variables live next to the demo.
useDemoState({
  'board.todo': () => board.value.todo,
  'board.doing': () => board.value.doing,
  'board.done': () => board.value.done,
})
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-3">
    <section
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="rounded-lg bg-elevated/60 p-2"
    >
      <h3 class="mb-2 px-1 text-sm font-medium">
        {{ column.title }}
      </h3>
      <!-- Each column is sortable on its own. -->
      <SortableList
        v-model="board[column.key]"
        :get-key="card => card.id"
        ignore="button"
        class="min-h-10 space-y-2"
      >
        <template #default="{ item }">
          <div class="demo-item cursor-grab">
            <span class="flex-1">{{ item.title }}</span>
            <UButton
              v-if="columnIndex > 0"
              icon="i-lucide-arrow-left"
              color="neutral"
              variant="ghost"
              size="xs"
              :aria-label="`Move ${item.title} to ${columns[columnIndex - 1]!.title}`"
              @click="moveCard(item, column.key, columns[columnIndex - 1]!.key)"
            />
            <UButton
              v-if="columnIndex < columns.length - 1"
              icon="i-lucide-arrow-right"
              color="neutral"
              variant="ghost"
              size="xs"
              :aria-label="`Move ${item.title} to ${columns[columnIndex + 1]!.title}`"
              @click="moveCard(item, column.key, columns[columnIndex + 1]!.key)"
            />
          </div>
        </template>
      </SortableList>
    </section>
  </div>
</template>
