<script setup lang="ts">
import { en, ja } from '@nuxt/ui/locale'

const { locale, t } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const route = useRoute()
const head = useLocaleHead()
// Pages redirects to the address with a trailing slash, so that one is canonical, as in sitemap.xml.
function withSlash<T>(url: T) {
  return typeof url === 'string' && !url.endsWith('/') ? `${url}/` : url
}

const otherLocale = computed(() => (locale.value === 'ja' ? 'en' : 'ja'))
const repository = 'https://github.com/kurashina-design/nuxt-sortable'

useHead(() => ({
  htmlAttrs: { lang: head.value.htmlAttrs?.lang },
  link: head.value.link?.map(l => ({ ...l, href: withSlash(l.href) })),
  meta: head.value.meta?.map(m => (m.property === 'og:url' ? { ...m, content: withSlash(m.content) } : m)),
  titleTemplate: (title?: string) => (title && title !== 'nuxt-sortable' ? `${title} · nuxt-sortable` : 'nuxt-sortable'),
}))

const items = computed(() => [
  { label: t('nav.docs'), to: localePath('/docs/getting-started'), active: route.path.includes('/docs/') },
  { label: t('nav.examples'), to: localePath('/examples'), active: route.path.includes('/examples') },
])

const { docsNavigation, examplesNavigation } = await useSiteNavigation()

const searchNavigation = computed(() => [
  { title: t('nav.docs'), path: '/docs', children: docsNavigation.value },
  { title: t('nav.examples'), path: '/examples', children: examplesNavigation.value.flatMap(group => group.children ?? []) },
])
</script>

<template>
  <UApp :locale="locale === 'ja' ? ja : en">
    <UHeader :to="localePath('/')">
      <template #title>
        <span class="flex items-center gap-2">
          <AppLogo class="size-6" />
          <span>nuxt-sortable</span>
        </span>
      </template>

      <UNavigationMenu :items="items" />

      <template #right>
        <UContentSearchButton
          :collapsed="false"
          class="hidden w-44 lg:flex"
        />
        <UContentSearchButton class="lg:hidden" />
        <UButton
          :to="switchLocalePath(otherLocale)"
          :locale="false"
          :aria-label="t('nav.languageLabel')"
          :lang="otherLocale"
          icon="i-lucide-languages"
          color="neutral"
          variant="ghost"
        >
          <span class="hidden sm:inline">{{ t('nav.language') }}</span>
        </UButton>
        <UColorModeButton />
        <UButton
          :to="repository"
          target="_blank"
          icon="i-simple-icons-github"
          :aria-label="t('nav.github')"
          color="neutral"
          variant="ghost"
          class="hidden sm:inline-flex"
        />
      </template>

      <template #body>
        <UNavigationMenu
          :items="items"
          orientation="vertical"
          class="-mx-2.5"
        />
        <USeparator class="my-4" />
        <UContentNavigation
          :navigation="route.path.includes('/examples') ? examplesNavigation : docsNavigation"
          highlight
          :ui="navigationUi"
        />
      </template>
    </UHeader>

    <ClientOnly>
      <SiteSearch :navigation="searchNavigation" />
    </ClientOnly>

    <UMain>
      <NuxtPage />
    </UMain>

    <SiteFooter />
  </UApp>
</template>
