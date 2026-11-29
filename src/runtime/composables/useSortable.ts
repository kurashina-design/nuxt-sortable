import type { Ref } from 'vue'
import type { SortableTarget, UseSortableOptions, UseSortableReturn } from '../core/types'
import { useSortableJs } from '../internal/engines'

/**
 * Makes the children of `target` sortable and keeps `list` in sync.
 *
 * SSR-safe: on the server it does nothing; the engine is created after mount
 * and destroyed on unmount.
 *
 * @example
 * const items = defineModel<Item[]>({ required: true })
 * const el = useTemplateRef('list')
 * useSortable(el, items, { handle: '.handle' })
 */
export function useSortable<T>(
  target: SortableTarget,
  list: Ref<T[]>,
  options?: UseSortableOptions<T>,
): UseSortableReturn {
  const { indicator: _indicator, ...api } = useSortableJs(target, list, options)
  return api
}
