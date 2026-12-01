<script setup lang="ts">
import { hasExample } from '~/examples'

const route = useRoute()
const { t } = useI18n()
const { examples } = useCollections()
const path = computed(() => route.path.replace(/\/$/, ''))

const { data: page } = await useAsyncData(
  () => `example-${path.value}`,
  () => queryCollection(examples.value).path(path.value).first(),
)
if (!page.value || !hasExample(page.value.demo)) {
  throw createError({ statusCode: 404, statusMessage: t('notFound'), fatal: true })
}

const { data: surround } = await useAsyncData(
  () => `example-surround-${path.value}`,
  async () => {
    const list = await queryCollection(examples.value).select('path', 'title', 'description', 'category', 'order').all()
    list.sort((a, b) => exampleCategories.indexOf(a.category) - exampleCategories.indexOf(b.category) || a.order - b.order)
    const index = list.findIndex(e => e.path === path.value)
    return [list[index - 1] ?? null, list[index + 1] ?? null]
  },
)

const { examplesNavigation } = await useSiteNavigation()

useSeoMeta({
  title: () => page.value?.title,
  description: () => page.value?.description,
  ogTitle: () => page.value?.title,
  ogDescription: () => page.value?.description,
})
</script>

<template>
  <UContainer v-if="page">
    <UPage>
      <template #left>
        <UPageAside>
          <UContentNavigation
            :navigation="examplesNavigation"
            highlight
            :ui="navigationUi"
          />
        </UPageAside>
      </template>

      <UPageHeader
        :title="page.title"
        :description="page.description"
        :headline="t(`examples.categories.${page.category}`)"
      >
        <template
          v-if="page.uses?.length"
          #links
        >
          <div class="flex flex-wrap gap-1.5">
            <UBadge
              v-for="use in page.uses"
              :key="use"
              :label="use"
              color="neutral"
              variant="subtle"
              class="font-mono"
            />
          </div>
        </template>
      </UPageHeader>

      <UPageBody>
        <ExamplePreview :name="page.demo" />
        <ContentRenderer :value="page" />
        <USeparator />
        <UContentSurround :surround="(surround ?? []) as any" />
      </UPageBody>
    </UPage>
  </UContainer>
</template>
