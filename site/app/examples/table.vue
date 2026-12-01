<script setup lang="ts">
const players = ref([
  { id: 1, name: 'Aiko', team: 'Red', score: 42 },
  { id: 2, name: 'Ben', team: 'Blue', score: 37 },
  { id: 3, name: 'Chen', team: 'Red', score: 35 },
  { id: 4, name: 'Dana', team: 'Green', score: 29 },
  { id: 5, name: 'Emil', team: 'Blue', score: 21 },
])
// Site helper: shows these variables live next to the demo.
useDemoState({ players })
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="text-muted">
        <tr>
          <th class="w-10 p-2" />
          <th class="p-2">
            Rank
          </th>
          <th class="p-2">
            Name
          </th>
          <th class="p-2">
            Team
          </th>
          <th class="p-2 text-right">
            Score
          </th>
        </tr>
      </thead>
      <!-- The list renders <tbody>, and each item renders <tr>. -->
      <SortableList
        v-model="players"
        :get-key="player => player.id"
        tag="tbody"
        item-tag="tr"
        handle=".demo-handle"
        class="[&>tr]:border-t [&>tr]:border-default [&>tr[data-active]]:bg-primary/10"
      >
        <template #default="{ item, index }">
          <td class="p-2">
            <UIcon
              name="i-lucide-grip-vertical"
              class="demo-handle size-4"
            />
          </td>
          <td class="p-2 tabular-nums">
            {{ index + 1 }}
          </td>
          <td class="p-2">
            {{ item.name }}
          </td>
          <td class="p-2">
            {{ item.team }}
          </td>
          <td class="p-2 text-right tabular-nums">
            {{ item.score }}
          </td>
        </template>
      </SortableList>
    </table>
  </div>
</template>
