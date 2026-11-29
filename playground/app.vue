<script setup lang="ts">
import type { Task } from './components/TaskList.vue'

const tasks = ref<Task[]>([
  { id: 1, title: 'Write the adapter' },
  { id: 2, title: 'Write useSortable' },
  { id: 3, title: 'Write tests' },
  { id: 4, title: 'Write the README' },
  { id: 5, title: 'Release' },
])
const disabled = ref(false)
const logs = ref<string[]>([])

function log(message: string) {
  logs.value = [message, ...logs.value].slice(0, 10)
}
</script>

<template>
  <main>
    <h1>nuxt-sortable playground</h1>
    <p>
      This page is server-rendered. Drag items by the ⠿ handle, or use the arrow buttons.
    </p>
    <label>
      <input
        v-model="disabled"
        type="checkbox"
      >
      disabled
    </label>

    <h2>useSortable</h2>
    <TaskList
      v-model="tasks"
      :disabled="disabled"
      @log="log"
    />

    <h2>Array state (source of truth)</h2>
    <pre data-testid="state">{{ tasks.map(t => t.id).join(',') }}</pre>

    <ComponentDemos />

    <h2>Events</h2>
    <ul>
      <li
        v-for="(entry, i) in logs"
        :key="i"
      >
        {{ entry }}
      </li>
    </ul>
  </main>
</template>

<style>
body { font-family: system-ui, sans-serif; margin: 24px; background: #f6f6f6; }
</style>
