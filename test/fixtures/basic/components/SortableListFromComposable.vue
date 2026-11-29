<script setup lang="ts">
const items = defineModel<string[]>({ required: true })
const listEl = useTemplateRef<HTMLElement>('list')
// `useSortable` is auto-imported by the module.
const { isDragging } = useSortable(listEl, items)
</script>

<template>
  <ul
    ref="list"
    data-testid="composable"
    :data-dragging="isDragging"
  >
    <li
      v-for="item in items"
      :key="item"
    >
      {{ item }}
    </li>
  </ul>
</template>
