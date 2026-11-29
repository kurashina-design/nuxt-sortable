export default defineNuxtConfig({
  modules: ['@kurashina-design/nuxt-sortable'],
  devtools: { enabled: true },
  devServer: { port: 4500 },
  compatibilityDate: 'latest',
  sortable: {
    defaults: {
      animation: 150,
    },
    virtual: true,
  },
})
