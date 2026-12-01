<script setup lang="ts">
// Site helper: renders a demo next to its live variables and events.
defineProps<{ /** Always put the variables below the demo. */ stacked?: boolean }>()
const { variables, events } = provideDemo()
const { t } = useI18n()
</script>

<template>
  <div
    class="grid gap-6"
    :class="!stacked && 'lg:grid-cols-2'"
  >
    <div class="min-w-0">
      <slot />
    </div>
    <!-- Sticky, so the values stay in view next to tall demos (e.g. a list that scrolls with the page). -->
    <div
      class="min-w-0 space-y-3 self-start"
      :class="!stacked && 'lg:sticky lg:top-(--ui-header-height) lg:pt-4'"
      aria-live="off"
    >
      <p class="flex items-center gap-1.5 text-xs font-medium text-muted">
        <UIcon
          name="i-lucide-braces"
          class="size-3.5"
        />
        {{ t('demo.state') }}
      </p>
      <!-- The demo registers its variables in its own setup, which runs after this frame renders on the client.
           Rendering them after mount keeps hydration consistent with the server. -->
      <ClientOnly>
        <DemoVariable
          v-for="(value, name) in variables"
          :key="name"
          :name="String(name)"
          :value="toValue(value)"
        />
      </ClientOnly>
      <div v-if="events.length">
        <p class="mb-1 text-xs font-medium text-muted">
          {{ t('demo.events') }}
        </p>
        <ul class="space-y-0.5 rounded-md bg-elevated/60 px-3 py-2 font-mono text-xs">
          <li
            v-for="(entry, index) in events"
            :key="events.length - index"
            :class="index === 0 && 'text-highlighted'"
          >
            {{ entry }}
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
