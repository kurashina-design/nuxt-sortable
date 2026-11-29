import { createUseSortable } from '../core/sortable'
import { sortableJsAdapter } from '../adapters/sortablejs'
import type { SortableDefaults } from '../core/types'
import { useRuntimeConfig } from '#imports'

/** Global defaults from `nuxt.config` (`sortable.defaults`). */
export function getGlobalDefaults(): SortableDefaults | undefined {
  return (useRuntimeConfig().public.sortable as { defaults?: SortableDefaults } | undefined)?.defaults
}

/** Sortable bound to the SortableJS engine (regular, fully rendered lists). */
export const useSortableJs = createUseSortable({
  adapter: sortableJsAdapter,
  getDefaults: getGlobalDefaults,
  dev: import.meta.dev,
})
