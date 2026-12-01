<script setup lang="ts">
const { t } = useI18n()
const steps = ref([
  { id: 1, icon: 'i-lucide-download', title: 'Install the module' },
  { id: 2, icon: 'i-lucide-list', title: 'Bind an array with v-model' },
  { id: 3, icon: 'i-lucide-hand', title: 'Drag to reorder' },
  { id: 4, icon: 'i-lucide-save', title: 'Save the new order' },
])
useDemoState({ steps })
</script>

<template>
  <div>
    <p class="mb-3 text-sm text-muted">
      {{ t('hero.demoHint') }}
    </p>
    <SortableList
      v-model="steps"
      :get-key="step => step.id"
      class="space-y-2"
    >
      <template #default="{ item }">
        <div class="demo-item cursor-grab">
          <UIcon
            :name="item.icon"
            class="size-4 text-primary"
          />
          {{ item.title }}
        </div>
      </template>
    </SortableList>
  </div>
</template>
