import { createUseSortable } from '../core/sortable'
import type { CreateUseSortableConfig } from '../core/sortable'
import { pragmaticAdapter } from '../adapters/pragmatic'
import { getGlobalDefaults } from './defaults'

/**
 * Sortable bound to the Pragmatic drag and drop engine, for virtual lists.
 * Kept in its own file so the optional engine is only bundled when `<SortableVirtualList>` is enabled.
 */
export function createVirtualSortable(config: Pick<CreateUseSortableConfig, 'indexAttribute' | 'getScrollElement'>) {
  return createUseSortable({
    adapter: pragmaticAdapter,
    getDefaults: getGlobalDefaults,
    dev: import.meta.dev,
    ...config,
  })
}
