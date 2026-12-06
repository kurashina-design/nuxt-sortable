import type { SortableAxis } from './types'

/** The number of items along the cross axis, shared by layout, pointer and keyboard sorting. */
export function gridColumns(columns: number | undefined): number {
  return columns !== undefined && Number.isFinite(columns) ? Math.max(1, Math.floor(columns)) : 1
}

/** Grids reorder across each row, or down each column in a horizontal list. */
export function reorderAxis(axis: SortableAxis, columns: number): SortableAxis {
  if (columns <= 1)
    return axis
  return axis === 'vertical' ? 'horizontal' : 'vertical'
}
