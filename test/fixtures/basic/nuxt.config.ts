import NuxtSortable from '../../../src/module'

export default defineNuxtConfig({
  modules: [
    NuxtSortable,
  ],
  sortable: {
    defaults: {
      animation: 123,
    },
    virtual: true,
  },
})
