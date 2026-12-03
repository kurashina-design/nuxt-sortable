<script setup lang="ts">
interface Task { id: number, title: string }

const backlog = ref<Task[]>(Array.from({ length: 1000 }, (_, i) => ({ id: i + 1, title: `Task ${i + 1}` })))
const sprint = ref<Task[]>([])
const { log } = useDemoLog()
// Site helper: shows these variables live next to the demo.
useDemoState({ sprint, 'backlog.length': () => backlog.value.length })
</script>

<template>
  <div class="grid gap-3 sm:grid-cols-2">
    <section>
      <h3 class="mb-2 px-1 text-sm font-medium">
        Backlog
      </h3>
      <!-- Both lists are virtual and share a group. Each scroll container needs a fixed height. -->
      <SortableVirtualList
        v-model="backlog"
        :get-key="task => task.id"
        :estimate-size="44"
        group="planning"
        list-id="backlog"
        class="h-80 rounded-lg border border-default"
      >
        <template #default="{ item, isActive }">
          <div
            class="flex h-11 cursor-grab items-center border-b border-default px-3 text-sm"
            :class="isActive && 'opacity-50'"
          >
            {{ item.title }}
          </div>
        </template>
      </SortableVirtualList>
    </section>
    <section>
      <h3 class="mb-2 px-1 text-sm font-medium">
        Sprint
      </h3>
      <SortableVirtualList
        v-model="sprint"
        :get-key="task => task.id"
        :estimate-size="44"
        group="planning"
        list-id="sprint"
        class="h-80 rounded-lg border border-default"
        @receive="({ item, from, newIndex }) => log(`receive: ${item.title} from ${from.id} at ${newIndex}`)"
      >
        <template #default="{ item, isActive }">
          <div
            class="flex h-11 cursor-grab items-center border-b border-default px-3 text-sm"
            :class="isActive && 'opacity-50'"
          >
            {{ item.title }}
          </div>
        </template>
      </SortableVirtualList>
    </section>
  </div>
</template>
