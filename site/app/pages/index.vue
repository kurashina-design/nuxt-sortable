<script setup lang="ts">
const { t } = useI18n()
const localePath = useLocalePath()

useSeoMeta({
  title: () => t('seo.title'),
  description: () => t('seo.description'),
  ogTitle: () => `${t('seo.title')} · nuxt-sortable`,
  ogDescription: () => t('seo.description'),
})

const features = computed(() =>
  [
    ['ssr', 'i-lucide-server'],
    ['vmodel', 'i-lucide-repeat'],
    ['virtual', 'i-lucide-rows-3'],
    ['types', 'i-lucide-braces'],
    ['engine', 'i-lucide-cog'],
    ['autoImport', 'i-lucide-sparkles'],
  ].map(([key, icon]) => ({
    title: t(`features.${key}.title`),
    description: t(`features.${key}.description`),
    icon,
  })),
)

const installs = [
  { label: 'npx nuxt', slot: 'nuxi', code: 'npx nuxt module add @kurashina-design/nuxt-sortable' },
  { label: 'npm', slot: 'npm', code: 'npm install @kurashina-design/nuxt-sortable' },
  { label: 'yarn', slot: 'yarn', code: 'yarn add @kurashina-design/nuxt-sortable' },
  { label: 'pnpm', slot: 'pnpm', code: 'pnpm add @kurashina-design/nuxt-sortable' },
]

const { data: list } = await useExampleList()
const categories = computed(() => exampleCategories
  .map(category => ({
    category,
    count: (list.value ?? []).filter(e => e.category === category).length,
  }))
  .filter(c => c.count))
</script>

<template>
  <div>
    <div class="relative overflow-hidden">
      <div
        class="hero-chevrons pointer-events-none absolute inset-0 -z-10"
        aria-hidden="true"
      />
      <UPageHero
        :title="t('hero.title')"
        :description="t('hero.description')"
        :links="[
          { label: t('hero.examples'), to: localePath('/examples'), trailingIcon: 'i-lucide-arrow-right', size: 'xl' },
          { label: t('hero.start'), to: localePath('/docs/getting-started'), color: 'neutral', variant: 'subtle', size: 'xl' },
        ]"
        orientation="horizontal"
      >
        <template #headline>
          <UBadge
            :label="t('hero.badge')"
            variant="subtle"
          />
        </template>
        <UCard variant="outline">
          <DemoFrame stacked>
            <HeroDemo />
          </DemoFrame>
        </UCard>
      </UPageHero>
    </div>

    <UPageSection
      :title="t('features.title')"
      :features="features"
    />

    <UPageSection
      :title="t('home.examples.title')"
      :description="t('home.examples.description')"
      :links="[{ label: t('home.examples.link'), to: localePath('/examples'), trailingIcon: 'i-lucide-arrow-right' }]"
    >
      <UPageGrid>
        <UPageCard
          v-for="c in categories"
          :key="c.category"
          :title="t(`examples.categories.${c.category}`)"
          :description="t(`examples.categoryDescriptions.${c.category}`)"
          :to="`${localePath('/examples')}#${c.category}`"
          variant="outline"
        >
          <template #footer>
            <span class="text-sm text-muted">{{ t('home.examples.count', { count: c.count }) }}</span>
          </template>
        </UPageCard>
      </UPageGrid>
    </UPageSection>

    <UPageSection :title="t('install.title')">
      <UTabs
        :items="installs"
        class="max-w-2xl mx-auto w-full"
      >
        <template
          v-for="item in installs"
          :key="item.slot"
          #[item.slot]
        >
          <pre class="text-sm bg-elevated rounded-md p-4 overflow-x-auto"><code>{{ item.code }}</code></pre>
        </template>
      </UTabs>
    </UPageSection>

    <UPageSection
      :title="t('brand.title')"
      :description="t('brand.description')"
    >
      <template #headline>
        <div class="flex justify-center mb-2">
          <BrandLogo class="h-8 sm:h-10" />
        </div>
      </template>
      <template #links>
        <UButton
          :label="t('brand.link')"
          to="https://github.com/kurashina-design"
          target="_blank"
          icon="i-simple-icons-github"
          color="neutral"
          variant="outline"
        />
      </template>
    </UPageSection>
  </div>
</template>
