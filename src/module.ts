import { addComponent, addImports, createResolver, defineNuxtModule, tryResolveModule } from '@nuxt/kit'
import type { SortableDefaults } from './runtime/core/types'

export type {
  SortableActivation,
  SortableAnnouncementEvent,
  SortableAnnouncements,
  SortableAxis,
  SortableDefaults,
  SortableEndEvent,
  SortableListEmits,
  SortableListExposed,
  SortableListHandle,
  SortableListPreviewSlotProps,
  SortableListProps,
  SortableListSlotProps,
  SortableReorderEvent,
  SortableStartEvent,
  SortableTarget,
  SortableTransferEvent,
  SortableVirtualListProps,
  UseSortableOptions,
  UseSortableReturn,
} from './runtime/core/types'

/** Optional peer dependencies required by `<SortableVirtualList>`. */
const VIRTUAL_DEPENDENCIES = [
  '@atlaskit/pragmatic-drag-and-drop',
  '@atlaskit/pragmatic-drag-and-drop-hitbox',
  '@atlaskit/pragmatic-drag-and-drop-auto-scroll',
  '@tanstack/vue-virtual',
]

/**
 * Options for `@kurashina-design/nuxt-sortable`, set under the `sortable` key in `nuxt.config`.
 */
export interface ModuleOptions {
  /** Global defaults applied to every `useSortable` call. Per-call options win. */
  defaults?: SortableDefaults
  /** Register `useSortable` as an auto-import. Default: `true`. */
  autoImport?: boolean
  /** Register `<SortableList>`. Default: `true`. */
  components?: boolean
  /**
   * Register `<SortableVirtualList>`. Default: `false`.
   * Requires the optional dependencies `@atlaskit/pragmatic-drag-and-drop`,
   * `@atlaskit/pragmatic-drag-and-drop-hitbox`, `@atlaskit/pragmatic-drag-and-drop-auto-scroll`
   * and `@tanstack/vue-virtual`.
   */
  virtual?: boolean
}

declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    sortable: { defaults: SortableDefaults }
  }
}

export default defineNuxtModule<ModuleOptions>({
  meta: {
    name: '@kurashina-design/nuxt-sortable',
    configKey: 'sortable',
    compatibility: {
      nuxt: '>=4.0.0',
    },
  },
  defaults: {
    defaults: {},
    autoImport: true,
    components: true,
    virtual: false,
  },
  async setup(options, nuxt) {
    const resolver = createResolver(import.meta.url)

    const existing = nuxt.options.runtimeConfig.public.sortable as { defaults?: SortableDefaults } | undefined
    nuxt.options.runtimeConfig.public.sortable = {
      defaults: { ...options.defaults, ...existing?.defaults },
    }

    if (options.autoImport !== false) {
      addImports({
        name: 'useSortable',
        from: resolver.resolve('./runtime/composables/useSortable'),
      })
    }

    if (options.components !== false) {
      addComponent({
        name: 'SortableList',
        filePath: resolver.resolve('./runtime/components/SortableList.vue'),
      })
    }

    if (options.virtual) {
      const missing: string[] = []
      for (const id of VIRTUAL_DEPENDENCIES) {
        if (!await tryResolveModule(id, [...nuxt.options.modulesDir, import.meta.url]))
          missing.push(id)
      }
      if (missing.length) {
        // Fail the build: an app that uses <SortableVirtualList> would otherwise break only at runtime.
        throw new Error(
          `[nuxt-sortable] \`sortable.virtual\` is enabled but these packages are not installed: ${missing.join(', ')}.\n`
          + `Install them with: npx nypm add ${missing.join(' ')}`,
        )
      }
      addComponent({
        name: 'SortableVirtualList',
        filePath: resolver.resolve('./runtime/components/SortableVirtualList.vue'),
      })
    }
  },
})
