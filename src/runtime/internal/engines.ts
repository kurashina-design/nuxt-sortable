import { createUseSortable } from '../core/sortable'
import { sortableJsAdapter } from '../adapters/sortablejs'
import { getGlobalDefaults } from './defaults'

/** Sortable bound to the SortableJS engine (regular, fully rendered lists). */
export const useSortableJs = createUseSortable({
  adapter: sortableJsAdapter,
  getDefaults: getGlobalDefaults,
  dev: import.meta.dev,
})
