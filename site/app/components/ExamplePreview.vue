<script setup lang="ts">
import { loadExample, loadExampleSource } from '~/examples'

const props = defineProps<{ name: string }>()
const { t } = useI18n()

const demo = computed(() => loadExample(props.name))
const { data: source } = await useAsyncData(`example-source-${props.name}`, () => loadExampleSource(props.name))
const markdown = computed(() => `\`\`\`vue [${props.name}.vue]\n${source.value ?? ''}\n\`\`\``)
</script>

<template>
  <div class="space-y-6">
    <UCard
      :ui="{ root: 'overflow-visible', body: 'p-4 sm:p-6' }"
      variant="outline"
    >
      <template #header>
        <div class="flex items-center gap-2 text-sm font-medium">
          <UIcon
            name="i-lucide-mouse-pointer-2"
            class="size-4 text-primary"
          />
          {{ t('examples.tryIt') }}
        </div>
      </template>
      <DemoFrame>
        <component :is="demo" />
      </DemoFrame>
    </UCard>

    <div>
      <h2 class="mb-2 flex items-center gap-2 text-sm font-medium text-muted">
        <UIcon
          name="i-lucide-code"
          class="size-4"
        />
        {{ t('examples.source') }}
      </h2>
      <MDC
        v-if="source"
        :value="markdown"
        :cache-key="`example-md-${name}`"
      />
    </div>
  </div>
</template>
