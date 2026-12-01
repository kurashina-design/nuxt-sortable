<script setup lang="ts">
const guests = ref([
  { id: 1, name: 'Aoi' },
  { id: 2, name: 'Ken' },
  { id: 3, name: 'Mika' },
])
const name = ref('')
let nextId = 4

function add() {
  if (!name.value.trim())
    return
  guests.value = [...guests.value, { id: nextId++, name: name.value.trim() }]
  name.value = ''
}

function remove(id: number) {
  guests.value = guests.value.filter(guest => guest.id !== id)
}
// Site helper: shows these variables live next to the demo.
useDemoState({ name, guests })
</script>

<template>
  <form
    class="mb-4 flex gap-2"
    @submit.prevent="add"
  >
    <UInput
      v-model="name"
      placeholder="Guest name"
      class="flex-1"
    />
    <UButton
      type="submit"
      label="Add"
      icon="i-lucide-plus"
    />
  </form>

  <SortableList
    v-model="guests"
    :get-key="guest => guest.id"
    ignore="button"
    class="space-y-2"
  >
    <template #default="{ item, index }">
      <div class="demo-item cursor-grab">
        <span class="w-5 text-dimmed tabular-nums">{{ index + 1 }}.</span>
        <span class="flex-1">{{ item.name }}</span>
        <UButton
          icon="i-lucide-trash-2"
          color="neutral"
          variant="ghost"
          size="xs"
          :aria-label="`Remove ${item.name}`"
          @click="remove(item.id)"
        />
      </div>
    </template>
  </SortableList>

  <p
    v-if="!guests.length"
    class="text-sm text-muted"
  >
    No guests yet.
  </p>
</template>
