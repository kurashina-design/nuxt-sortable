// @ts-check
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'

// Run `npx @eslint/config-inspector` to inspect the resolved config interactively
export default createConfigForNuxt({
  features: {
    // Rules for module authors
    tooling: true,
    // Rules for formatting
    stylistic: true,
  },
  dirs: {
    src: [
      './playground',
      './site/app',
    ],
  },
})
  .append({
    // Each example is a single-file demo named after its page (e.g. `grid.vue`). Fixture pages are
    // named after their route. are named after their route.
    files: ['site/app/examples/**/*.vue', 'test/fixtures/**/pages/**/*.vue'],
    rules: {
      'vue/multi-word-component-names': 'off',
    },
  })
