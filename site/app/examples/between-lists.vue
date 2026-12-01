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

// Cards reach "Done" only from "Doing". The other columns accept every card.
function canDrop(column: Column) {
  return column === 'done' ? ({ from }: { from: { id: string } }) => from.id === 'doing' : undefined
}

const { log } = useDemoLog()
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
      v-for="column in columns"
      :key="column.key"
      class="rounded-lg bg-elevated/60 p-2"
    >
      <h3 class="mb-2 px-1 text-sm font-medium">
        {{ column.title }}
      </h3>
      <!-- Lists with the same group exchange cards. Each column keeps its own array. -->
      <SortableList
        v-model="board[column.key]"
        :get-key="card => card.id"
        group="board"
        :list-id="column.key"
        :can-drop="canDrop(column.key)"
        class="min-h-24 space-y-2"
        @receive="({ item, from, to, newIndex }) => log(`receive: ${item.title} ${from.id} → ${to.id} at ${newIndex}`)"
        @reorder="({ item, oldIndex, newIndex }) => log(`reorder: ${item.title} ${oldIndex} → ${newIndex}`)"
      >
        <template #default="{ item, isActive }">
          <div
            class="demo-item cursor-grab"
            :class="isActive && 'opacity-40'"
          >
            {{ item.title }}
          </div>
        </template>
      </SortableList>
    </section>
  </div>
</template>
