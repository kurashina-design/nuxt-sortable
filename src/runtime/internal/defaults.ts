import type { SortableDefaults } from '../core/types'
import { useRuntimeConfig } from '#imports'

/**
 * Global defaults from `nuxt.config` (`sortable.defaults`).
 * Kept apart from the engine bindings, so reading them never pulls in an engine adapter.
 */
export function getGlobalDefaults(): SortableDefaults | undefined {
  return (useRuntimeConfig().public.sortable as { defaults?: SortableDefaults } | undefined)?.defaults
}
