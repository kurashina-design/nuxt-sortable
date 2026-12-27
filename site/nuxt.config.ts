const baseURL = process.env.NUXT_APP_BASE_URL || '/'
const siteOrigin = process.env.SITE_ORIGIN || 'https://nuxt-sortable.kurashina.jp'

export default defineNuxtConfig({
  // The module comes from this repository (Yarn workspace), so the site always shows the current code.
  modules: ['@nuxt/ui', '@nuxt/content', '@nuxtjs/i18n', '@kurashina-design/nuxt-sortable'],
  devtools: { enabled: false },

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/svg+xml', href: `${baseURL}favicon.svg` }],
    },
  },

  css: ['~/assets/css/main.css'],

  content: {
    experimental: { sqliteConnector: 'native' },
    build: {
      markdown: {
        highlight: {
          theme: { default: 'github-light', dark: 'github-dark' },
          langs: ['vue', 'ts', 'js', 'json', 'bash', 'html', 'css'],
        },
      },
    },
  },

  // Runtime highlighting for the example sources rendered with <MDC>.
  mdc: {
    highlight: {
      // MDC highlights through this route. During `nuxt generate` the result is stored in the page payload.
      noApiRoute: false,
      theme: { default: 'github-light', dark: 'github-dark' },
      langs: ['vue', 'ts', 'js', 'json', 'bash', 'html', 'css'],
    },
  },

  ui: {
    fonts: false,
  },

  // A fixed port in this project's band avoids clashes with other local projects.
  devServer: { port: 4510 },

  compatibilityDate: '2026-11-01',

  nitro: {
    prerender: {
      crawlLinks: true,
      routes: ['/', '/ja', '/search/en.json', '/search/ja.json'],
      failOnError: true,
    },
  },

  i18n: {
    baseUrl: siteOrigin,
    defaultLocale: 'en',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: false,
    locales: [
      { code: 'en', language: 'en', name: 'English', file: 'en.json' },
      { code: 'ja', language: 'ja', name: '日本語', file: 'ja.json' },
    ],
  },

  icon: {
    serverBundle: { collections: ['lucide', 'simple-icons'] },
    clientBundle: { scan: true },
  },
  seoFiles: { origin: siteOrigin, exclude: [] },

  sortable: {
    defaults: { animation: 150 },
    virtual: true,
  },
})
